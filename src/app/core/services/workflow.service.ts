import { Service, inject } from '@angular/core';
import type {
  Caveat,
  Dealing,
  DealingStatus,
  Document,
  Interest,
  RegisteredProprietor,
  StatusEvent,
} from '../models';
import { AuditService } from './audit.service';
import { ClockService } from './clock.service';
import { RegistryStoreService } from './registry-store.service';
import { RulesEngineService } from './rules-engine.service';
import { SessionService } from './session.service';

const REASON_REQUIRED = new Set(['Rejected', 'Returned', 'Cancelled']);

const RETURN_TO_EXAMINATION = new Set(['Queries raised', 'Awaiting consent', 'Awaiting payment']);

@Service()
export class WorkflowService {
  private readonly store = inject(RegistryStoreService);
  private readonly session = inject(SessionService);
  private readonly clock = inject(ClockService);
  private readonly audit = inject(AuditService);
  private readonly rules = inject(RulesEngineService);
  private sequence = 1;
  private memorialSequence = 1;

  transition(dealingId: string, nextStatus: DealingStatus, remark: string): void {
    const dealing = this.requireDealing(dealingId);
    const role = this.session.role();
    if (nextStatus === 'Approved' || nextStatus === 'Registered') {
      throw new Error('Use the gated approval or registration action.');
    }
    if (!this.isTransitionAllowed(dealing.status, nextStatus, role)) {
      throw new Error(
        `${role} cannot transition a dealing from ${dealing.status} to ${nextStatus}.`,
      );
    }
    if (REASON_REQUIRED.has(nextStatus) && !remark.trim()) {
      throw new Error(`A reason is required to set status ${nextStatus}.`);
    }

    this.commitTransition(dealing, nextStatus, remark);
  }

  approveDealing(dealingId: string): void {
    const dealing = this.requireDealing(dealingId);
    if (!['DEPUTY_REGISTRAR', 'REGISTRAR'].includes(this.session.role())) {
      throw new Error('Only a Deputy Registrar or Registrar can approve dealings.');
    }
    if (!['Under examination', 'Awaiting payment'].includes(dealing.status)) {
      throw new Error('The dealing must be under examination before approval.');
    }
    const evaluation = this.evaluate(dealing);
    if (!evaluation.canApprove) {
      throw new Error(`Approval blocked: ${evaluation.blockers.join(' ')}`);
    }
    this.commitTransition(dealing, 'Approved', 'Approved by authorised officer.');
  }

  registerDealing(dealingId: string): Dealing {
    const dealing = this.requireDealing(dealingId);
    if (!['DEPUTY_REGISTRAR', 'REGISTRAR'].includes(this.session.role())) {
      throw new Error('Only a Deputy Registrar or Registrar can register dealings.');
    }
    if (dealing.status !== 'Approved') {
      throw new Error('A dealing must be approved before registration.');
    }
    const evaluation = this.evaluate(dealing);
    if (!evaluation.canRegister) {
      throw new Error(`Registration blocked: ${evaluation.blockers.join(' ')}`);
    }

    const registrationTime = this.clock.nowIso();
    const memorialNo = `MEM-2026-${String(this.memorialSequence).padStart(5, '0')}`;
    this.memorialSequence += 1;
    const endorsementText = `Registered at ${registrationTime}; memorial ${memorialNo}.`;
    const registered: Dealing = {
      ...dealing,
      status: 'Registered',
      registration_datetime: registrationTime,
      memorial_no: memorialNo,
      endorsement_text: endorsementText,
      duplicate_ct_returned: true,
    };

    this.validateRegisterMutation(dealing);
    const revisedTitles = this.store
      .titles()
      .map((title) =>
        dealing.title_ids.includes(title.title_id)
          ? { ...title, valid_to: registrationTime }
          : title,
      );
    const appendedTitles = this.store
      .titles()
      .filter((title) => dealing.title_ids.includes(title.title_id))
      .map((title) => ({
        ...title,
        last_amended: registrationTime,
        valid_from: registrationTime,
        valid_to: null,
        version_no: title.version_no + 1,
      }));
    this.store.titles.set([...revisedTitles, ...appendedTitles]);

    this.applyRegisterMutation(dealing, registrationTime);
    this.store.dealings.update((dealings) =>
      dealings.map((record) => (record.dealing_id === dealingId ? registered : record)),
    );
    this.store.documents.update((documents) => [
      ...documents,
      this.createPrintDocument(dealingId, 'Memorial endorsement', memorialNo),
      this.createPrintDocument(dealingId, 'Duplicate CT note', memorialNo),
    ]);
    this.appendStatusEvents(dealing, 'Registered', endorsementText);
    this.audit.record('REGISTER', 'Dealing', dealingId, {
      field: 'memorial_no',
      new_value: memorialNo,
    });
    return registered;
  }

  evaluate(dealing: Dealing) {
    return this.rules.evaluateDealing(dealing, {
      parties: this.store.parties(),
      documents: this.store.documents(),
      titles: this.store.titles(),
      parcels: this.store.parcels(),
      consents: this.store.consents(),
      interests: this.store.interests(),
      caveats: this.store.caveats(),
      feeRecords: this.store.feeRecords(),
    });
  }

  private isTransitionAllowed(from: DealingStatus, to: DealingStatus, role: string): boolean {
    if (to === 'Registered' || from === 'Registered') {
      return false;
    }
    if (from === 'Received' && to === 'Under examination') {
      return ['CSO', 'DEPUTY_REGISTRAR', 'REGISTRAR'].includes(role);
    }
    if (from === 'Received' && to === 'Returned') {
      return ['CSO', 'DOC_CONTROL'].includes(role);
    }
    if (from === 'Received' && to === 'Cancelled') {
      return role === 'REGISTRAR';
    }
    if (
      from === 'Under examination' &&
      ['Queries raised', 'Awaiting consent', 'Awaiting payment', 'Rejected'].includes(to)
    ) {
      return (
        ['DEPUTY_REGISTRAR', 'REGISTRAR'].includes(role) ||
        (to === 'Awaiting payment' && role === 'CASHIER')
      );
    }
    if (RETURN_TO_EXAMINATION.has(from) && to === 'Under examination') {
      return ['CSO', 'CASHIER', 'DEPUTY_REGISTRAR', 'REGISTRAR'].includes(role);
    }
    return false;
  }

  private commitTransition(dealing: Dealing, nextStatus: DealingStatus, remark: string): void {
    this.store.dealings.update((dealings) =>
      dealings.map((record) =>
        record.dealing_id === dealing.dealing_id
          ? {
              ...record,
              status: nextStatus,
              ...(nextStatus === 'Rejected' ? { rejection_reason: remark } : {}),
              ...(nextStatus === 'Queries raised' ? { query_note: remark } : {}),
            }
          : record,
      ),
    );
    this.appendStatusEvents(dealing, nextStatus, remark);
    this.audit.record('TRANSITION', 'Dealing', dealing.dealing_id, {
      field: 'status',
      old_value: dealing.status,
      new_value: nextStatus,
    });
  }

  private appendStatusEvents(dealing: Dealing, toStatus: DealingStatus, remark: string): void {
    const user = this.session.activeUser();
    const timestamp = this.clock.nowIso();
    const slaDue = new Date(Date.parse(timestamp) + 3 * 24 * 60 * 60 * 1000)
      .toISOString()
      .replace('.000Z', 'Z');
    const channels = ['SMS', 'Email'] as const;
    const events: StatusEvent[] = channels.map((channel) => ({
      event_id: `EVT-DEMO-${String(this.sequence++).padStart(4, '0')}`,
      dealing_id: dealing.dealing_id,
      from_status: dealing.status,
      to_status: toStatus,
      officer_id: user.user_id,
      timestamp,
      remark,
      tracking_reference: dealing.tracking_reference,
      notification_channel: channel,
      notification_sent_at: timestamp,
      delivery_status: 'Queued',
      sla_due: slaDue,
      breach_flag: false,
    }));
    this.store.statusEvents.update((current) => [...current, ...events]);
  }

  private applyRegisterMutation(dealing: Dealing, at: string): void {
    if (
      [
        'Transfer (freehold)',
        'Transfer of lease',
        'Transfer by mortgagee sale',
        'Partial transfer',
        'Partition transfer',
      ].includes(dealing.dealing_type)
    ) {
      const transfereeId = [...dealing.party_ids]
        .reverse()
        .find((partyId) => partyId !== dealing.lodger_party_id);
      const transferee = this.store.parties().find((party) => party.party_id === transfereeId);
      if (!transferee || !transfereeId) {
        throw new Error('A registered transferee is required.');
      }

      const existing = this.store.registeredProprietors();
      const closed = existing.map((row) =>
        dealing.title_ids.includes(row.title_id) && row.valid_to === null
          ? { ...row, valid_to: at }
          : row,
      );
      const newRows: RegisteredProprietor[] = dealing.title_ids.map((titleId, index) => ({
        rp_id: `RP-DEMO-REG-${String(this.sequence + index).padStart(4, '0')}`,
        title_id: titleId,
        party_id: transferee.party_id,
        name_as_registered: transferee.registered_name,
        address_for_service: transferee.service_address,
        ownership_type: 'Sole',
        capacity: 'Individual',
        acquisition_date: at.slice(0, 10),
        acquisition_dealing_id: dealing.dealing_id,
        valid_from: at,
        valid_to: null,
      }));
      this.sequence += newRows.length;
      this.store.registeredProprietors.set([...closed, ...newRows]);
    }

    if (
      ['Mortgage', 'Charge', 'Lease (State/iTaukei/HA/MCL/freehold)'].includes(dealing.dealing_type)
    ) {
      const holderId = dealing.party_ids.at(-1);
      if (!holderId) {
        throw new Error('A registered interest holder is required.');
      }
      const interestType =
        dealing.dealing_type === 'Mortgage'
          ? 'Mortgage'
          : dealing.dealing_type === 'Charge'
            ? 'Charge'
            : 'Lease';
      for (const titleId of dealing.title_ids) {
        const prior = this.store.interests().filter((interest) => interest.title_id === titleId);
        const row: Interest = {
          interest_id: `INT-DEMO-REG-${String(this.sequence++).padStart(4, '0')}`,
          title_id: titleId,
          interest_type: interestType,
          benefited_title_ids: [],
          burdened_title_ids: [titleId],
          holder_party_id: holderId,
          created_by_dealing_id: dealing.dealing_id,
          instrument_date: dealing.instrument_date,
          registration_datetime: at,
          priority_no: Math.max(0, ...prior.map((interest) => interest.priority_no)) + 1,
          amount_secured_cents: dealing.consideration_amount_cents,
          currency: 'FJD',
          status: 'Registered',
          endorsement_text: `Registered under memorial ${dealing.memorial_no}.`,
          valid_from: at,
          valid_to: null,
        };
        this.store.interests.update((current) => [...current, row]);
      }
    }

    if (dealing.dealing_type === 'Discharge of mortgage') {
      this.store.interests.update((interests) =>
        interests.map((interest) =>
          dealing.title_ids.includes(interest.title_id) &&
          interest.interest_type === 'Mortgage' &&
          interest.status === 'Registered' &&
          interest.valid_to === null
            ? {
                ...interest,
                status: 'Discharged',
                discharge_dealing_id: dealing.dealing_id,
                discharge_date: at,
                valid_to: at,
              }
            : interest,
        ),
      );
    }

    if (dealing.dealing_type === 'Caveat') {
      this.appendCaveat(dealing, at);
    }
    if (
      ['Removal of caveat', 'Withdrawal of caveat', 'Removal of caveat by court order'].includes(
        dealing.dealing_type,
      )
    ) {
      const status = dealing.dealing_type === 'Withdrawal of caveat' ? 'Withdrawn' : 'Removed';
      this.store.caveats.update((caveats) =>
        caveats.map((caveat) =>
          dealing.title_ids.includes(caveat.title_id) &&
          caveat.status === 'Registered' &&
          caveat.valid_to === null
            ? { ...caveat, status, valid_to: at }
            : caveat,
        ),
      );
    }
  }

  private appendCaveat(dealing: Dealing, at: string): void {
    const caveatorId = dealing.party_ids[0];
    const caveateeId = dealing.party_ids[1];
    const caveator = this.store.parties().find((party) => party.party_id === caveatorId);
    const caveatee = this.store.parties().find((party) => party.party_id === caveateeId);
    if (!caveator || !caveatee) {
      throw new Error('Caveator and caveatee records are required.');
    }

    for (const titleId of dealing.title_ids) {
      const prior = this.store.caveats().filter((caveat) => caveat.title_id === titleId);
      const priority = Math.max(0, ...prior.map((caveat) => caveat.priority_no)) + 1;
      const caveat: Caveat = {
        caveat_id: `CAV-DEMO-REG-${String(this.sequence++).padStart(4, '0')}`,
        caveat_no: `CAV-2026-${String(this.sequence).padStart(4, '0')}`,
        title_id: titleId,
        caveator_party_id: caveator.party_id,
        caveatee_party_id: caveatee.party_id,
        caveator_snapshot: {
          name: caveator.registered_name,
          local_address: caveator.service_address,
          occupation: caveator.occupation ?? 'Not stated',
          tin: caveator.tax_id_number,
        },
        caveatee_snapshot: {
          name: caveatee.registered_name,
          local_address: caveatee.service_address,
          occupation: caveatee.occupation ?? 'Not stated',
          tin: caveatee.tax_id_number,
        },
        nature_of_claim: 'Synthetic demonstration claim',
        grounds: 'Demonstration record only',
        lodged_datetime: at,
        priority_no: priority,
        status: 'Registered',
        valid_from: at,
        valid_to: null,
      };
      this.store.caveats.update((current) => [...current, caveat]);
    }
  }

  private createPrintDocument(
    dealingId: string,
    type: Document['doc_type'],
    memorialNo: string,
  ): Document {
    return {
      document_id: `DOC-${memorialNo}-${type.replaceAll(' ', '-').toUpperCase()}`,
      linked_entity_type: 'Dealing',
      linked_entity_id: dealingId,
      doc_type: type,
      doc_role: 'Copy',
      filename: `${memorialNo.toLowerCase()}-${type.replaceAll(' ', '-')}.pdf`,
      file_ref: `demo/print/${memorialNo.toLowerCase()}.pdf`,
      file_hash: 'd'.repeat(64),
      retention_class: 'Permanent registry record',
      access_classification: 'Internal',
      chain_of_custody: [],
    };
  }

  private validateRegisterMutation(dealing: Dealing): void {
    if (
      [
        'Transfer (freehold)',
        'Transfer of lease',
        'Transfer by mortgagee sale',
        'Partial transfer',
        'Partition transfer',
      ].includes(dealing.dealing_type)
    ) {
      const transfereeId = [...dealing.party_ids]
        .reverse()
        .find((partyId) => partyId !== dealing.lodger_party_id);
      if (!transfereeId || !this.store.parties().some((party) => party.party_id === transfereeId)) {
        throw new Error('A registered transferee is required.');
      }
    }

    if (
      ['Mortgage', 'Charge', 'Lease (State/iTaukei/HA/MCL/freehold)'].includes(
        dealing.dealing_type,
      ) &&
      dealing.party_ids.length === 0
    ) {
      throw new Error('A registered interest holder is required.');
    }

    if (
      dealing.dealing_type === 'Caveat' &&
      (!dealing.party_ids[0] ||
        !dealing.party_ids[1] ||
        !this.store.parties().some((party) => party.party_id === dealing.party_ids[0]) ||
        !this.store.parties().some((party) => party.party_id === dealing.party_ids[1]))
    ) {
      throw new Error('Caveator and caveatee records are required.');
    }
  }

  private requireDealing(dealingId: string): Dealing {
    const dealing = this.store.dealings().find((record) => record.dealing_id === dealingId);
    if (!dealing) {
      throw new Error(`Unknown dealing: ${dealingId}`);
    }
    return dealing;
  }
}
