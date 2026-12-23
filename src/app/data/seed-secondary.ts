import type {
  CharitableTrust,
  Deed,
  DepositedPlan,
  MigrationRecord,
  ReligiousBody,
} from '../core/models';

export const seedDeeds: Deed[] = [
  {
    deed_id: 'DEED-DEMO-001',
    deed_type: 'Deed of trust',
    grantor_party_ids: ['PTY-DEMO-001'],
    grantee_party_ids: ['PTY-DEMO-003'],
    trust_details: 'Synthetic demonstration deed record.',
    execution_date: '2026-03-02',
    registration_date: '2026-03-10',
    registration_no: 'DEMO-REG-001',
    book_page: 'DEMO-BOOK / DEMO-PAGE',
    status: 'Registered',
  },
];

export const seedCharitableTrusts: CharitableTrust[] = [
  {
    trust_id: 'TRUST-DEMO-001',
    trust_name: 'Wainimakutu Community Trust',
    registration_no: 'DEMO-CHARITY-001',
    trustees: ['Taito Vakaloloma', 'Sushila Prasad'],
    objects: 'Synthetic charitable-purpose demonstration.',
    registered_date: '2025-08-01',
    status: 'Registered',
  },
];

export const seedReligiousBodies: ReligiousBody[] = [
  {
    body_id: 'REL-DEMO-001',
    body_name: 'Namatakula Community Fellowship',
    registration_no: 'DEMO-REL-001',
    address: 'Nakorovou Road, Suva, Fiji',
    date_registered: '2025-09-10',
    status: 'Registered',
  },
];

export const seedDepositedPlans: DepositedPlan[] = [
  {
    dp_id: 'DP-DEMO-2403',
    dp_number: 'DP 2403',
    plan_type: 'Easement certificate',
    lodging_date: '2024-01-15',
    approved_by: 'Director of Lands',
    approval_date: '2024-02-01',
    approval_ref: 'DEMO-APPROVAL-2403',
    registered_surveyor: 'Viliame Tawake',
    surveyor_licence_no: 'DEMO-LIC-001',
    lots_created: ['1'],
    lots_amalgamated: [],
    calculations_worksheet_doc_id: 'DOC-DEMO-CALC-2403',
    easement_flag: true,
    plan_image_doc_ids: ['DOC-DEMO-PLAN-2403'],
    fee_per_lot_cents: 1200,
    fee_per_plan_cents: 5000,
  },
];

export const seedMigrationRecords: MigrationRecord[] = [
  {
    migration_id: 'MIG-DEMO-001',
    source_system: 'DIGITISATION_SERVER',
    source_ref: 'DEMO-SCAN-INDEX-001',
    title_no: 'CT 2106',
    scan_batch_id: 'DEMO-BATCH-001',
    image_ref: 'demo/scans/ct-2106.pdf',
    index_confidence: 0.72,
    exception_reason: 'Synthetic low-confidence OCR sample; human QA required.',
    reconciliation_status: 'Exception',
  },
  {
    migration_id: 'MIG-DEMO-002',
    source_system: 'TDRS_SQL2000',
    source_ref: 'DEMO-TDRS-001',
    title_no: 'CT 2106',
    dealing_no: 'DLG-DEMO-HIST-001',
    index_confidence: 0.99,
    verified_by: 'USR-DEMO-DOC',
    verification_date: '2026-12-10',
    reconciliation_status: 'Matched',
  },
  {
    migration_id: 'MIG-DEMO-003',
    source_system: 'MSDOS_PRE2005',
    source_ref: 'DEMO-MSDOS-001',
    deed_no: 'DEMO-DEED-001',
    index_confidence: 0.81,
    reconciliation_status: 'Pending',
  },
];
