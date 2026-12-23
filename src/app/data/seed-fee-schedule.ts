import type { FeeScheduleLine } from '../core/models';

export const seedFeeSchedule: FeeScheduleLine[] = [
  {
    fee_code: 'DEAL-FLAT',
    description: 'Illustrative flat dealing fee',
    basis: 'flat',
    amount_cents: 2500,
    tax_rate_bps: 0,
    effective_from: '2026-01-01',
  },
  {
    fee_code: 'PLAN-LOT',
    description: 'Illustrative deposited plan fee per lot',
    basis: 'per_lot',
    amount_cents: 1200,
    tax_rate_bps: 0,
    effective_from: '2026-01-01',
  },
  {
    fee_code: 'PLAN-BASE',
    description: 'Illustrative deposited plan base fee',
    basis: 'per_plan',
    amount_cents: 5000,
    tax_rate_bps: 0,
    effective_from: '2026-01-01',
  },
  {
    fee_code: 'TRANSFER-BAND',
    description: 'Illustrative transfer consideration fee',
    basis: 'consideration_band',
    consideration_bands: [
      { up_to_cents: 10_000_000, amount_cents: 5000 },
      { up_to_cents: 50_000_000, amount_cents: 12_500 },
      { up_to_cents: 100_000_000, amount_cents: 25_000 },
      { up_to_cents: null, amount_cents: 50_000 },
    ],
    tax_rate_bps: 0,
    effective_from: '2026-01-01',
  },
];
