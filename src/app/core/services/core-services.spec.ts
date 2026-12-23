import { TestBed } from '@angular/core/testing';
import { AuditService } from './audit.service';
import { ClockService } from './clock.service';
import { FeeCalculatorService } from './fee-calculator.service';
import { RedactionService } from './redaction.service';
import { RegistryStoreService } from './registry-store.service';
import { RulesEngineService } from './rules-engine.service';
import { SessionService } from './session.service';
import { TitleSnapshotService } from './title-snapshot.service';
import { WorkflowService } from './workflow.service';

describe('TDIS core services', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        AuditService,
        ClockService,
        FeeCalculatorService,
        RedactionService,
        RegistryStoreService,
        RulesEngineService,
        SessionService,
        TitleSnapshotService,
        WorkflowService,
      ],
    });
  });

  it('evaluates the ready transfer across all nine gates', () => {
    const workflow = TestBed.inject(WorkflowService);
    const dealing = TestBed.inject(RegistryStoreService)
      .dealings()
      .find((record) => record.dealing_id === 'DEAL-DEMO-READY');

    if (!dealing) {
      throw new Error('Ready demonstration dealing is missing.');
    }
    const result = workflow.evaluate(dealing);
    expect(result.gates).toHaveLength(9);
    expect(result.canRegister).toBe(true);
    expect(result.blockers).toEqual([]);
  });

  it('loads expanded mapped parcels with linked titles, proprietors, and registration dealings', () => {
    const store = TestBed.inject(RegistryStoreService);
    const expandedParcels = store
      .parcels()
      .filter((parcel) => parcel.parcel_id.startsWith('PAR-DEMO-ADD-'));

    expect(expandedParcels).toHaveLength(24);
    for (const parcel of expandedParcels) {
      const title = store.titles().find((record) => record.title_id === parcel.title_id);
      const proprietor = store
        .registeredProprietors()
        .find((record) => record.title_id === parcel.title_id && record.valid_to === null);

      expect(title).toBeDefined();
      expect(proprietor).toBeDefined();
      expect(proprietor?.acquisition_dealing_id).toBeTruthy();
      expect(
        store
          .dealings()
          .some(
            (dealing) =>
              dealing.dealing_id === proprietor?.acquisition_dealing_id &&
              dealing.title_ids.includes(parcel.title_id) &&
              dealing.status === 'Registered',
          ),
      ).toBe(true);
      expect(parcel.geometry_ref).toMatch(/^parcel:(suva|nadi|labasa):\d+$/);
    }

    expect(new Set(store.dealings().map((dealing) => dealing.dealing_id)).size).toBe(
      store.dealings().length,
    );
  });

  it('requires explicit gated approval and appends the title register on registration', () => {
    const store = TestBed.inject(RegistryStoreService);
    const session = TestBed.inject(SessionService);
    const workflow = TestBed.inject(WorkflowService);
    session.switchRole('DEPUTY_REGISTRAR');

    expect(() => workflow.transition('DEAL-DEMO-READY', 'Approved', 'Bypass attempt')).toThrow(
      /gated approval/i,
    );
    workflow.approveDealing('DEAL-DEMO-READY');
    const registered = workflow.registerDealing('DEAL-DEMO-READY');
    const revisions = store.titles().filter((title) => title.title_id === 'TTL-DEMO-FREEHOLD');

    expect(registered.status).toBe('Registered');
    expect(registered.memorial_no).toBe('MEM-2026-00001');
    expect(revisions).toHaveLength(2);
    expect(revisions[0].valid_to).toBe(registered.registration_datetime);
    expect(revisions[1].valid_to).toBeNull();
    expect(
      store
        .registeredProprietors()
        .some(
          (row) =>
            row.title_id === 'TTL-DEMO-FREEHOLD' &&
            row.party_id === 'PTY-DEMO-002' &&
            row.valid_to === null,
        ),
    ).toBe(true);
  });

  it('returns a public status projection without internal remarks or party contacts', () => {
    const view = TestBed.inject(RedactionService).publicStatus('LDG-2026-000101');

    expect(view?.tracking_reference).toBe('LDG-2026-000101');
    expect(view).not.toHaveProperty('officer_id');
    expect(view).not.toHaveProperty('remark');
    expect(view).not.toHaveProperty('phone');
    expect(view).not.toHaveProperty('email');
  });

  it('keeps blocked consent and CGT scenarios blocked and redacts title details', () => {
    const store = TestBed.inject(RegistryStoreService);
    const workflow = TestBed.inject(WorkflowService);
    const redaction = TestBed.inject(RedactionService);
    const missingCgt = store
      .dealings()
      .find((record) => record.dealing_id === 'DEAL-DEMO-MISSING-CGT');
    const awaitingItaukeiConsent = store
      .dealings()
      .find((record) => record.dealing_id === 'DEAL-DEMO-ITAUKEI');
    if (!missingCgt || !awaitingItaukeiConsent) {
      throw new Error('Blocked showcase dealings are missing.');
    }

    expect(workflow.evaluate(missingCgt).gates[3].passed).toBe(false);
    expect(workflow.evaluate(awaitingItaukeiConsent).gates[4].passed).toBe(false);
    const publicTitle = redaction.publicTitle('TTL-DEMO-FREEHOLD', '2026-12-23T09:00:00+12:00');
    expect(publicTitle?.registered_proprietors[0]?.address_for_service).toBe(
      'On record (redacted)',
    );
    expect(publicTitle?.registered_proprietors[0]).not.toHaveProperty('tax_id_number');
    expect(publicTitle?.interests[0]).not.toHaveProperty('amount_secured_cents');
  });

  it('sorts historical interests by registration time and formats fee quotes in cents', () => {
    const snapshot = TestBed.inject(TitleSnapshotService).atDate(
      'TTL-DEMO-FREEHOLD',
      '2026-12-23T09:00:00+12:00',
    );
    const dealing = TestBed.inject(RegistryStoreService)
      .dealings()
      .find((record) => record.dealing_id === 'DEAL-DEMO-READY');
    if (!dealing) {
      throw new Error('Ready demonstration dealing is missing.');
    }
    const quote = TestBed.inject(FeeCalculatorService).quote(dealing);

    expect(snapshot?.interests.map((interest) => interest.priority_no)).toEqual([1, 2]);
    expect(quote.total_cents).toBe(15_000);
    expect(quote.currency).toBe('FJD');
  });

  it('issues and reverses a cashier receipt without deleting its original rows', () => {
    const store = TestBed.inject(RegistryStoreService);
    const session = TestBed.inject(SessionService);
    const fees = TestBed.inject(FeeCalculatorService);
    session.switchRole('CASHIER');

    const receipt = fees.issueReceipt('DEAL-DEMO-MISSING-CGT', 'Cash');
    const originalCount = store.feeRecords().length;
    fees.reverseReceipt(receipt, 'Synthetic demonstration correction');

    expect(store.feeRecords()).toHaveLength(originalCount);
    expect(
      store
        .feeRecords()
        .every(
          (record) =>
            record.receipt_no !== receipt ||
            record.reversal_reason === 'Synthetic demonstration correction',
        ),
    ).toBe(true);
  });
});
