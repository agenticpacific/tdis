import { Service, inject } from '@angular/core';
import type { Dealing, FeeLine, FeeQuote, FeeRecord } from '../models';
import type { PaymentMethod } from '../models';
import { AuditService } from './audit.service';
import { ClockService } from './clock.service';
import { RegistryStoreService } from './registry-store.service';
import { SessionService } from './session.service';

const PER_LOT_DEALINGS = new Set([
  'New CT',
  'Partial transfer',
  'Partition transfer',
  'Deposited plan',
]);
const CONSIDERATION_DEALINGS = new Set([
  'Transfer (freehold)',
  'Transfer of lease',
  'Transfer by mortgagee sale',
  'Partial transfer',
  'Partition transfer',
]);

@Service()
export class FeeCalculatorService {
  private readonly store = inject(RegistryStoreService);
  private readonly clock = inject(ClockService);
  private readonly session = inject(SessionService);
  private readonly audit = inject(AuditService);

  quote(dealing: Dealing, quantity = 1): FeeQuote {
    if (!Number.isSafeInteger(quantity) || quantity < 1) {
      throw new RangeError('Fee quantity must be a positive integer.');
    }

    const applicableEntries = this.store.feeSchedule().filter((entry) => {
      if (entry.basis === 'per_lot') {
        return PER_LOT_DEALINGS.has(dealing.dealing_type);
      }
      if (entry.basis === 'per_plan') {
        return dealing.dealing_type === 'Deposited plan';
      }
      if (entry.basis === 'consideration_band') {
        return CONSIDERATION_DEALINGS.has(dealing.dealing_type);
      }
      return true;
    });
    const lines: FeeLine[] = applicableEntries.map((entry) => {
      let unitAmount = entry.amount_cents ?? 0;
      if (entry.basis === 'consideration_band') {
        const consideration = dealing.consideration_amount_cents ?? 0;
        const band = entry.consideration_bands?.find(
          (candidate) => candidate.up_to_cents === null || consideration <= candidate.up_to_cents,
        );
        unitAmount = band?.amount_cents ?? 0;
      }
      const lineQuantity =
        entry.basis === 'flat' || entry.basis === 'consideration_band' ? 1 : quantity;
      const amount = unitAmount * lineQuantity;
      const tax = Math.round((amount * entry.tax_rate_bps) / 10_000);
      return {
        fee_code: entry.fee_code,
        description: entry.description,
        quantity: lineQuantity,
        unit_amount_cents: unitAmount,
        amount_cents: amount,
        tax_rate_bps: entry.tax_rate_bps,
        tax_amount_cents: tax,
        total_cents: amount + tax,
      };
    });
    const subtotal = lines.reduce((sum, line) => sum + line.amount_cents, 0);
    const tax = lines.reduce((sum, line) => sum + line.tax_amount_cents, 0);
    return {
      lines,
      subtotal_cents: subtotal,
      tax_cents: tax,
      total_cents: subtotal + tax,
      currency: 'FJD',
      illustrative: true,
    };
  }

  issueReceipt(dealingId: string, method: PaymentMethod): string {
    if (this.session.role() !== 'CASHIER' && this.session.role() !== 'REGISTRAR') {
      throw new Error('Only the Cashier or Registrar can issue a receipt.');
    }

    const dealing = this.store.dealings().find((record) => record.dealing_id === dealingId);
    if (!dealing) {
      throw new Error(`Unknown dealing: ${dealingId}`);
    }

    const quote = this.quote(dealing);
    if (quote.total_cents <= 0) {
      throw new Error('A positive fee quote is required before receipting.');
    }
    const receiptNo = this.nextReceiptNumber();
    const user = this.session.activeUser();
    const receiptDate = this.clock.nowIso();
    const records: FeeRecord[] = quote.lines.map((line, index) => ({
      fee_id: `${receiptNo}-${String(index + 1).padStart(2, '0')}`,
      dealing_id: dealingId,
      fee_code: line.fee_code,
      description: line.description,
      basis:
        this.store.feeSchedule().find((entry) => entry.fee_code === line.fee_code)?.basis ?? 'flat',
      quantity: line.quantity,
      base_amount_cents: line.amount_cents,
      tax_rate_bps: line.tax_rate_bps,
      tax_amount_cents: line.tax_amount_cents,
      total_cents: line.total_cents,
      currency: 'FJD',
      payment_method: method,
      receipt_no: receiptNo,
      cashier_id: user.user_id,
      receipt_date: receiptDate,
      financial_year: 'FY2026/27',
      period: receiptDate.slice(0, 7),
    }));

    this.store.feeRecords.update((current) => [...current, ...records]);
    this.store.dealings.update((current) =>
      current.map((record) =>
        record.dealing_id === dealingId
          ? {
              ...record,
              fee_calculated_cents: quote.total_cents,
              receipt_no: receiptNo,
            }
          : record,
      ),
    );
    this.audit.record('RECEIPT', 'Dealing', dealingId, {
      field: 'receipt_no',
      new_value: receiptNo,
    });
    return receiptNo;
  }

  reverseReceipt(receiptNo: string, reason: string): void {
    if (this.session.role() !== 'CASHIER' && this.session.role() !== 'REGISTRAR') {
      throw new Error('Only the Cashier or Registrar can reverse a receipt.');
    }
    if (!reason.trim()) {
      throw new Error('A reversal reason is required.');
    }

    const original = this.store.feeRecords().filter((record) => record.receipt_no === receiptNo);
    if (original.length === 0) {
      throw new Error(`Unknown receipt: ${receiptNo}`);
    }
    if (original.some((record) => record.reversal_reason)) {
      throw new Error(`Receipt already reversed: ${receiptNo}`);
    }

    const reversalReceiptNo = this.nextReceiptNumber();
    this.store.feeRecords.update((records) =>
      records.map((record) =>
        record.receipt_no === receiptNo
          ? {
              ...record,
              reversal_reason: reason.trim(),
              reversed_receipt_no: reversalReceiptNo,
            }
          : record,
      ),
    );
    this.audit.record('REVERSE', 'FeeRecord', receiptNo, {
      field: 'reversal_reason',
      new_value: reason.trim(),
    });
  }

  private nextReceiptNumber(): string {
    const numbers = [
      ...this.store.feeRecords().map((record) => record.receipt_no),
      ...this.store.dealings().map((dealing) => dealing.receipt_no),
    ].flatMap((receipt) => {
      const match = receipt?.match(/^RCP-\d{4}-(\d+)$/);
      return match ? [Number(match[1])] : [];
    });
    const next = Math.max(0, ...numbers) + 1;
    return `RCP-2026-${String(next).padStart(4, '0')}`;
  }
}
