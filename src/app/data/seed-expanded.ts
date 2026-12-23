import type {
  AuditLog,
  Caveat,
  CharitableTrust,
  Consent,
  Dealing,
  Deed,
  DepositedPlan,
  Document,
  FeeRecord,
  Interest,
  MigrationRecord,
  Parcel,
  Party,
  RegisteredProprietor,
  ReligiousBody,
  Search,
  StatusEvent,
  Title,
} from '../core/models';
import { DEED_TYPES } from '../core/models';

type ParcelSeed = {
  hub: 'suva' | 'nadi' | 'labasa';
  oid: number;
  lot: string;
  plan: string;
  tenure: 'Freehold' | 'State' | 'iTaukei';
  areaHa: number;
};

const PARCEL_SEEDS: ParcelSeed[] = [
  { hub: 'suva', oid: 17756, lot: '18', plan: 'DP 3114', tenure: 'Freehold', areaHa: 0.0061 },
  { hub: 'suva', oid: 17758, lot: '5', plan: 'DP 9592', tenure: 'Freehold', areaHa: 0.0495 },
  { hub: 'suva', oid: 17773, lot: '2', plan: 'SO 3433', tenure: 'State', areaHa: 0.0937 },
  { hub: 'suva', oid: 17774, lot: '2', plan: 'SO 259', tenure: 'State', areaHa: 0.521 },
  { hub: 'suva', oid: 17775, lot: '60', plan: 'S 968', tenure: 'State', areaHa: 0.2352 },
  { hub: 'suva', oid: 17776, lot: '94', plan: 'S 968', tenure: 'State', areaHa: 0.2403 },
  { hub: 'suva', oid: 17777, lot: '1', plan: 'S 1230', tenure: 'State', areaHa: 0.6417 },
  { hub: 'suva', oid: 17778, lot: '2', plan: 'S 1230', tenure: 'State', areaHa: 0.2514 },
  { hub: 'nadi', oid: 17601, lot: '1', plan: 'SO 7022', tenure: 'iTaukei', areaHa: 2.7355 },
  { hub: 'nadi', oid: 71708, lot: '1', plan: 'SO 4419', tenure: 'iTaukei', areaHa: 0.2052 },
  { hub: 'nadi', oid: 71712, lot: '1', plan: 'SO 1018', tenure: 'iTaukei', areaHa: 18.093 },
  { hub: 'nadi', oid: 71713, lot: '2', plan: 'SO 1018', tenure: 'iTaukei', areaHa: 14.9304 },
  { hub: 'nadi', oid: 71721, lot: '8', plan: 'ND 5133', tenure: 'State', areaHa: 4.2897 },
  { hub: 'nadi', oid: 71722, lot: '5', plan: 'SO 3831', tenure: 'State', areaHa: 0.7898 },
  { hub: 'nadi', oid: 71723, lot: '12', plan: 'ND 5133', tenure: 'State', areaHa: 0.9738 },
  { hub: 'nadi', oid: 71724, lot: '1', plan: 'SO 4607', tenure: 'State', areaHa: 0.11 },
  { hub: 'labasa', oid: 9, lot: '2', plan: 'SO 3272', tenure: 'State', areaHa: 8.7503 },
  { hub: 'labasa', oid: 28, lot: '14', plan: 'DP 7090', tenure: 'State', areaHa: 0.0379 },
  { hub: 'labasa', oid: 29, lot: '1', plan: 'DP 7094', tenure: 'State', areaHa: 0.06 },
  { hub: 'labasa', oid: 30, lot: '2', plan: 'DP 7094', tenure: 'State', areaHa: 0.0545 },
  { hub: 'labasa', oid: 31, lot: '3', plan: 'DP 7094', tenure: 'State', areaHa: 0.0476 },
  { hub: 'labasa', oid: 32, lot: '4', plan: 'DP 7094', tenure: 'State', areaHa: 0.041 },
  { hub: 'labasa', oid: 33, lot: '5', plan: 'DP 7094', tenure: 'State', areaHa: 0.0406 },
  { hub: 'labasa', oid: 34, lot: '7', plan: 'DP 7094', tenure: 'State', areaHa: 0.043 },
];

const FIJI_PERSON_NAMES = [
  'Savenaca Drodrolagi',
  'Elenoa Vunibola',
  'Kini Vakaruru',
  'Salote Nawaqavuka',
  'Iliesa Naqoro',
  'Litia Tawake',
  'Joeli Vakalalabure',
  'Kelera Vatulagi',
  'Timoci Delaivuna',
  'Seru Waqaliva',
  'Banuve Soro',
  'Anaqele Qalivakabau',
  'Kavita Ram',
  'Rajesh Chand',
  'Rekha Prasad',
  'Vinod Naidu',
  'Shalini Prasad',
  'Devan Maharaj',
  'Asha Kumar',
  'Nilesh Pillay',
  'Roshni Singh',
  'Amit Narayan',
  'Pooja Devi',
  'Sunil Lal',
];

const FIJI_COMPANY_NAMES = [
  'Viti Pacific Holdings Limited',
  'Navua Agri Estates Limited',
  'Coral Coast Finance Limited',
  'Nadi Orchard Holdings Limited',
  'Labasa Commercial Properties Limited',
  'Rakiraki Pacific Finance Limited',
];

const PLACE_NAMES: Record<ParcelSeed['hub'], string> = {
  suva: 'Suva',
  nadi: 'Nadi',
  labasa: 'Labasa',
};

function itemAt<T>(items: T[], index: number, label: string): T {
  const item = items[index];
  if (!item) {
    throw new RangeError(`Missing ${label} seed at index ${index}.`);
  }
  return item;
}

function padded(value: number, width = 3): string {
  return String(value).padStart(width, '0');
}

function timestamp(day: number, hour = 9, minute = 0): string {
  return `2026-12-${padded(day, 2)}T${padded(hour, 2)}:${padded(minute, 2)}:00+12:00`;
}

function ownerRegisteredAt(index: number): string {
  return `${2018 + (index % 6)}-01-15T09:00:00+12:00`;
}

const registeredInterestTitleIndexes = [0, 3, 7, 11, 13, 16, 19, 21];

export const expandedPeople: Party[] = FIJI_PERSON_NAMES.map((registered_name, index) => {
  const id = index + 5;
  const hub = itemAt(PARCEL_SEEDS, index, 'parcel').hub;
  const place = PLACE_NAMES[hub];
  return {
    party_id: `PTY-DEMO-${padded(id)}`,
    party_type: 'Natural person',
    registered_name,
    former_names: [],
    tax_id_number: `99-${padded(1000 + id, 5)}-${(id % 9) + 1}`,
    occupation: ['Farmer', 'Accountant', 'Shopkeeper', 'Teacher'][index % 4] ?? 'Landholder',
    nationality: 'Fijian',
    service_address: `${['Riverside', 'Nakorovou', 'Vunimoli', 'Wainibuku'][index % 4]} Road, ${place}, Fiji`,
    postal_address: `Private Bag ${padded(200 + id, 4)}, ${place}, Fiji`,
    phone: `+679 700 ${padded(10 + index, 4)}`,
    email: `${registered_name.toLowerCase().replaceAll(' ', '.')}@example`,
    roles: ['Proprietor', 'Transferor', 'Transferee'],
  };
});

export const expandedCompanies: Party[] = FIJI_COMPANY_NAMES.map((registered_name, index) => {
  const id = index + 29;
  const place =
    PLACE_NAMES[(['suva', 'nadi', 'suva', 'nadi', 'labasa', 'labasa'] as const)[index] ?? 'suva'];
  return {
    party_id: `PTY-DEMO-${padded(id)}`,
    party_type: 'Company',
    registered_name,
    former_names: [],
    tax_id_number: `99-${padded(2000 + id, 5)}-${(id % 9) + 1}`,
    service_address: `Harbour Business Centre, ${place}, Fiji`,
    postal_address: `Private Bag ${padded(300 + id, 4)}, ${place}, Fiji`,
    phone: `+679 700 ${padded(40 + index, 4)}`,
    email: `registry${padded(index + 1, 2)}@example`,
    roles: ['Mortgagee', 'Lessor'],
  };
});

export const expandedParties: Party[] = [...expandedPeople, ...expandedCompanies];

export const expandedTitles: Title[] = PARCEL_SEEDS.map((parcel, index) => {
  const party = itemAt(expandedPeople, index, 'party');
  const titleId = `TTL-DEMO-ADD-${padded(index + 1)}`;
  const titleNumber =
    parcel.tenure === 'Freehold' ? `CT ${30_001 + index}` : `CL ${40_001 + index}`;
  return {
    title_id: titleId,
    title_number: titleNumber,
    ct_serial_volume_folio: `VOL ${12 + (index % 8)} / FOLIO ${30_001 + index}`,
    estate_type: parcel.tenure === 'Freehold' ? 'Fee simple' : 'Leasehold',
    tenure_type: parcel.tenure === 'State' ? 'State lease' : parcel.tenure,
    land_description: `Lot ${parcel.lot} on ${parcel.plan}, ${PLACE_NAMES[parcel.hub]} District (fictional folio linked to mapped parcel)`,
    first_registration_date: `${2012 + (index % 12)}-0${(index % 8) + 1}-15`,
    current_status: 'Active',
    duplicate_ct_issued: index % 4 !== 0,
    ...(index % 4 !== 0
      ? {
          duplicate_ct_issue_date: '2021-06-15',
          duplicate_ct_issued_to: party.party_id,
        }
      : {}),
    ct_image_doc_ids: [`DOC-DEMO-ADD-TITLE-${padded(index + 1)}`],
    last_amended: '2026-12-01T10:00:00+12:00',
    encumbrance_summary: registeredInterestTitleIndexes.includes(index)
      ? 'Illustrative registered interest'
      : 'No additional seeded encumbrance',
    valid_from: ownerRegisteredAt(index),
    valid_to: null,
    version_no: 1,
  };
});

export const expandedParcels: Parcel[] = PARCEL_SEEDS.map((parcel, index) => ({
  parcel_id: `PAR-DEMO-ADD-${padded(index + 1)}`,
  title_id: itemAt(expandedTitles, index, 'title').title_id,
  lot_number: parcel.lot,
  dp_number: parcel.plan,
  parish_district: PLACE_NAMES[parcel.hub],
  province_division:
    parcel.hub === 'suva'
      ? 'Central Division'
      : parcel.hub === 'nadi'
        ? 'Western Division'
        : 'Northern Division',
  area_hectares: parcel.areaHa,
  tenure_type: parcel.tenure,
  status: 'Active',
  geometry_ref: `parcel:${parcel.hub}:${parcel.oid}`,
}));

export const expandedRegisteredProprietors: RegisteredProprietor[] = PARCEL_SEEDS.map(
  (parcel, index) => {
    const party = itemAt(expandedPeople, index, 'proprietor');
    return {
      rp_id: `RP-DEMO-ADD-${padded(index + 1)}`,
      title_id: itemAt(expandedTitles, index, 'title').title_id,
      party_id: party.party_id,
      name_as_registered: party.registered_name,
      address_for_service: party.service_address,
      ownership_type: 'Sole',
      capacity: 'Individual',
      acquisition_date: `${2018 + (index % 6)}-01-15`,
      acquisition_dealing_id: `DEAL-DEMO-ADD-OWNER-${padded(index + 1)}`,
      valid_from: ownerRegisteredAt(index),
      valid_to: null,
    };
  },
);

export const expandedOwnerDealings: Dealing[] = PARCEL_SEEDS.map((parcel, index) => {
  const transferor = itemAt(expandedPeople, (index + 1) % expandedPeople.length, 'transferor');
  const transferee = itemAt(expandedPeople, index, 'transferee');
  const registeredAt = ownerRegisteredAt(index);
  const dealingId = `DEAL-DEMO-ADD-OWNER-${padded(index + 1)}`;
  const documentIds = [
    `DOC-DEMO-ADD-OWNER-${padded(index + 1)}-TRANSFER`,
    `DOC-DEMO-ADD-OWNER-${padded(index + 1)}-DUP-CT`,
  ];
  return {
    dealing_id: dealingId,
    dealing_no: `DLG-2026-${padded(2501 + index, 6)}`,
    dealing_type: parcel.tenure === 'Freehold' ? 'Transfer (freehold)' : 'Transfer of lease',
    title_ids: [itemAt(expandedTitles, index, 'title').title_id],
    lodgement_id: `LDG-DEMO-ADD-OWNER-${padded(index + 1)}`,
    lodgement_datetime: registeredAt.replace('T09:00:00', 'T08:30:00'),
    lodgement_slip_no: `SLP-2026-${padded(2501 + index, 6)}`,
    tracking_reference: `LDG-2026-${padded(2501 + index, 6)}`,
    instrument_date: registeredAt.slice(0, 10),
    execution_date: registeredAt.slice(0, 10),
    execution_witness_qualified: true,
    lta_correctness_clause_signed: true,
    solicitor_witnessed: true,
    lodger_party_id: transferor.party_id,
    solicitor_firm: 'Qalivakabau Legal Chambers',
    party_ids: [transferor.party_id, transferee.party_id],
    consideration_amount_cents: 12_500_000 + index * 75_000,
    status: 'Registered',
    assigned_officer_id: 'USR-DEMO-DEPUTY',
    registration_datetime: registeredAt,
    memorial_no: `MEM-${registeredAt.slice(0, 4)}-${padded(2501 + index, 5)}`,
    endorsement_text: 'Synthetic historical proprietor registration.',
    fee_calculated_cents: 15_000,
    receipt_no: `RCP-2026-${padded(301 + index, 4)}`,
    document_ids: documentIds,
    duplicate_ct_returned: true,
  };
});

export const expandedRegisteredDealings: Dealing[] = registeredInterestTitleIndexes.map(
  (titleIndex, index) => {
    const title = itemAt(expandedTitles, titleIndex, 'title');
    const owner = itemAt(expandedPeople, titleIndex, 'owner');
    const lender = itemAt(expandedCompanies, index % expandedCompanies.length, 'company');
    const registeredAt = timestamp(22, 8, index);
    const receiptNo = `RCP-2026-${padded(201 + index, 4)}`;
    const isMortgage = title.tenure_type === 'Freehold';
    const documentIds = [
      `DOC-DEMO-ADD-REG-${padded(index + 1)}-INSTRUMENT`,
      `DOC-DEMO-ADD-REG-${padded(index + 1)}-DUP-CT`,
    ];
    return {
      dealing_id: `DEAL-DEMO-ADD-REG-${padded(index + 1)}`,
      dealing_no: `DLG-2026-${padded(2001 + index, 6)}`,
      dealing_type: isMortgage ? 'Mortgage' : 'Lease (State/iTaukei/HA/MCL/freehold)',
      title_ids: [title.title_id],
      lodgement_id: `LDG-DEMO-ADD-REG-${padded(index + 1)}`,
      lodgement_datetime: timestamp(20, 8, index),
      lodgement_slip_no: `SLP-2026-${padded(2001 + index, 6)}`,
      tracking_reference: `LDG-2026-${padded(2001 + index, 6)}`,
      instrument_date: '2026-12-18',
      execution_date: '2026-12-18',
      execution_witness_qualified: true,
      lta_correctness_clause_signed: true,
      solicitor_witnessed: true,
      lodger_party_id: owner.party_id,
      solicitor_firm: 'Qalivakabau Legal Chambers',
      party_ids: [owner.party_id, lender.party_id],
      consideration_amount_cents: 8_500_000 + index * 100_000,
      status: 'Registered',
      assigned_officer_id: 'USR-DEMO-DEPUTY',
      registration_datetime: registeredAt,
      memorial_no: `MEM-2026-${padded(2001 + index, 5)}`,
      endorsement_text: `Synthetic registered ${isMortgage ? 'mortgage' : 'lease'} memorial.`,
      fee_calculated_cents: 2500,
      receipt_no: receiptNo,
      document_ids: documentIds,
      duplicate_ct_returned: true,
    };
  },
);

export const expandedInterests: Interest[] = registeredInterestTitleIndexes.map(
  (titleIndex, index) => {
    const title = itemAt(expandedTitles, titleIndex, 'title');
    const lender = itemAt(expandedCompanies, index % expandedCompanies.length, 'company');
    const dealing = itemAt(expandedRegisteredDealings, index, 'registered dealing');
    const registeredAt = dealing.registration_datetime;
    if (!registeredAt) {
      throw new Error(`Missing registration time for ${dealing.dealing_id}.`);
    }
    const isMortgage = title.tenure_type === 'Freehold';
    return {
      interest_id: `INT-DEMO-ADD-${padded(index + 1)}`,
      title_id: title.title_id,
      interest_type: isMortgage ? 'Mortgage' : 'Lease',
      benefited_title_ids: [],
      burdened_title_ids: [title.title_id],
      holder_party_id: lender.party_id,
      created_by_dealing_id: dealing.dealing_id,
      instrument_date: dealing.instrument_date,
      registration_datetime: registeredAt,
      priority_no: 1,
      ...(isMortgage
        ? { amount_secured_cents: 8_500_000 + index * 100_000, currency: 'FJD' as const }
        : {
            terms: {
              term_start: '2026-12-22',
              term_end: '2046-12-21',
              rent_cents: 125_000 + index * 2500,
              purpose: 'Synthetic demonstration lease',
            },
          }),
      status: 'Registered',
      endorsement_text: `Synthetic memorial ${dealing.memorial_no}.`,
      valid_from: registeredAt,
      valid_to: null,
    };
  },
);

export const expandedCaveats: Caveat[] = [2, 6, 10, 14, 18, 22].map((titleIndex, index) => {
  const owner = itemAt(expandedPeople, titleIndex, 'caveatee');
  const caveator = itemAt(expandedPeople, (titleIndex + 7) % expandedPeople.length, 'caveator');
  const lodgedAt = timestamp(17 + index, 10);
  return {
    caveat_id: `CAV-DEMO-ADD-${padded(index + 1)}`,
    caveat_no: `CAV-2026-${padded(1001 + index, 4)}`,
    title_id: itemAt(expandedTitles, titleIndex, 'title').title_id,
    caveator_party_id: caveator.party_id,
    caveatee_party_id: owner.party_id,
    caveator_snapshot: {
      name: caveator.registered_name,
      local_address: caveator.service_address,
      occupation: caveator.occupation ?? 'Landholder',
      tin: caveator.tax_id_number,
    },
    caveatee_snapshot: {
      name: owner.registered_name,
      local_address: owner.service_address,
      occupation: owner.occupation ?? 'Landholder',
      tin: owner.tax_id_number,
    },
    nature_of_claim: 'Synthetic family and beneficial-interest claim.',
    grounds: 'Fictional demonstration record; no legal effect.',
    lodged_datetime: lodgedAt,
    priority_no: 1,
    lapse_date: '2027-12-22',
    status: 'Registered',
    valid_from: lodgedAt,
    valid_to: null,
  };
});

const activeStatuses = [
  'Received',
  'Under examination',
  'Awaiting consent',
  'Queries raised',
  'Awaiting payment',
] as const;

export const expandedActiveDealings: Dealing[] = PARCEL_SEEDS.map((parcel, index) => {
  const title = itemAt(expandedTitles, index, 'title');
  const transferor = itemAt(expandedPeople, index, 'transferor');
  const transferee = itemAt(expandedPeople, (index + 1) % expandedPeople.length, 'transferee');
  const status = itemAt([...activeStatuses], index % activeStatuses.length, 'dealing status');
  const dealingId = `DEAL-DEMO-ADD-ACTIVE-${padded(index + 1)}`;
  const receiptNo =
    index % activeStatuses.length === 1 ? `RCP-2026-${padded(101 + index, 4)}` : undefined;
  const isFreehold = parcel.tenure === 'Freehold';
  return {
    dealing_id: dealingId,
    dealing_no: `DLG-2026-${padded(1001 + index, 6)}`,
    dealing_type: isFreehold ? 'Transfer (freehold)' : 'Transfer of lease',
    title_ids: [title.title_id],
    lodgement_id: `LDG-DEMO-ADD-${padded(index + 1)}`,
    lodgement_datetime: timestamp(12 + (index % 10), 9, index),
    lodgement_slip_no: `SLP-2026-${padded(1001 + index, 6)}`,
    tracking_reference: `LDG-2026-${padded(1001 + index, 6)}`,
    instrument_date: '2026-12-10',
    execution_date: '2026-12-10',
    execution_witness_qualified: index % 7 !== 0,
    lta_correctness_clause_signed: index % 6 !== 0,
    solicitor_witnessed: true,
    lodger_party_id: transferor.party_id,
    solicitor_firm: 'Qalivakabau Legal Chambers',
    party_ids: [transferor.party_id, transferee.party_id],
    consideration_amount_cents: 25_000_000 + index * 125_000,
    status,
    assigned_officer_id:
      status === 'Received'
        ? 'USR-DEMO-CSO'
        : status === 'Awaiting payment'
          ? 'USR-DEMO-CASHIER'
          : 'USR-DEMO-DEPUTY',
    ...(receiptNo ? { fee_calculated_cents: 15_000, receipt_no: receiptNo } : {}),
    document_ids: [
      `DOC-DEMO-ADD-ACTIVE-${padded(index + 1)}-TRANSFER`,
      `DOC-DEMO-ADD-ACTIVE-${padded(index + 1)}-DUP-CT`,
      `DOC-DEMO-ADD-ACTIVE-${padded(index + 1)}-CGT`,
    ],
    duplicate_ct_returned: false,
    land_sales_act_applies: parcel.tenure === 'State' && index % 2 === 0,
  };
});

export const expandedDealings: Dealing[] = [
  ...expandedOwnerDealings,
  ...expandedRegisteredDealings,
  ...expandedActiveDealings,
];

function makeDocument(
  documentId: string,
  entityType: Document['linked_entity_type'],
  entityId: string,
  documentType: Document['doc_type'],
  role: Document['doc_role'],
  access: Document['access_classification'],
  index: number,
): Document {
  return {
    document_id: documentId,
    linked_entity_type: entityType,
    linked_entity_id: entityId,
    doc_type: documentType,
    doc_role: role,
    filename: `sample-${documentId.toLowerCase()}.pdf`,
    page_count: 2 + (index % 5),
    scan_date: '2026-12-20',
    dpi: 300,
    colour_mode: 'Greyscale',
    file_ref: `demo/records/${documentId.toLowerCase()}.pdf`,
    file_hash: (index % 2 === 0 ? 'a' : 'b').repeat(64),
    ocr_text_preview: 'Fictional prototype record; no real person or transaction.',
    ocr_confidence: 0.94 + (index % 5) / 100,
    retention_class: 'Permanent registry record',
    access_classification: access,
    chain_of_custody: [],
  };
}

const expandedTitleDocuments: Document[] = expandedTitles.map((title, index) =>
  makeDocument(
    title.ct_image_doc_ids[0] ?? `DOC-DEMO-ADD-TITLE-${padded(index + 1)}`,
    'Title',
    title.title_id,
    'Duplicate CT',
    'Duplicate',
    'Restricted',
    index,
  ),
);

const expandedRegisteredDocuments: Document[] = expandedRegisteredDealings.flatMap(
  (dealing, index) => [
    makeDocument(
      dealing.document_ids[0] ?? `DOC-DEMO-ADD-REG-${padded(index + 1)}-INSTRUMENT`,
      'Dealing',
      dealing.dealing_id,
      dealing.dealing_type.startsWith('Transfer')
        ? 'Transfer'
        : dealing.dealing_type === 'Mortgage'
          ? 'Mortgage'
          : dealing.dealing_type.startsWith('Lease')
            ? 'Lease'
            : 'Memorial endorsement',
      'Original',
      'Internal',
      index,
    ),
    makeDocument(
      dealing.document_ids[1] ?? `DOC-DEMO-ADD-REG-${padded(index + 1)}-DUP-CT`,
      'Dealing',
      dealing.dealing_id,
      'Duplicate CT',
      'Duplicate',
      'Restricted',
      index + 1,
    ),
  ],
);

const expandedOwnerDocuments: Document[] = expandedOwnerDealings.flatMap((dealing, index) => [
  makeDocument(
    dealing.document_ids[0] ?? `DOC-DEMO-ADD-OWNER-${padded(index + 1)}-TRANSFER`,
    'Dealing',
    dealing.dealing_id,
    'Transfer',
    'Original',
    'Internal',
    index,
  ),
  makeDocument(
    dealing.document_ids[1] ?? `DOC-DEMO-ADD-OWNER-${padded(index + 1)}-DUP-CT`,
    'Dealing',
    dealing.dealing_id,
    'Duplicate CT',
    'Duplicate',
    'Restricted',
    index + 1,
  ),
]);

const expandedActiveDocuments: Document[] = expandedActiveDealings.flatMap((dealing, index) => {
  const [transferId, duplicateId, cgtId] = dealing.document_ids;
  if (!transferId || !duplicateId || !cgtId) {
    throw new Error(`Missing evidence identifiers for ${dealing.dealing_id}.`);
  }
  return [
    makeDocument(
      transferId,
      'Dealing',
      dealing.dealing_id,
      'Transfer',
      'Original',
      'Internal',
      index,
    ),
    makeDocument(
      duplicateId,
      'Dealing',
      dealing.dealing_id,
      'Duplicate CT',
      'Duplicate',
      'Restricted',
      index + 1,
    ),
    makeDocument(
      cgtId,
      'Dealing',
      dealing.dealing_id,
      'CGT certificate',
      'Original',
      'Restricted',
      index + 2,
    ),
  ];
});

export const expandedConsents: Consent[] = expandedActiveDealings.flatMap((dealing, index) => {
  const parcel = itemAt(PARCEL_SEEDS, index, 'parcel');
  const awaitingConsent = dealing.status === 'Awaiting consent';
  const consents: Consent[] = [
    {
      consent_id: `CON-DEMO-ADD-FRCS-${padded(index + 1)}`,
      dealing_id: dealing.dealing_id,
      authority: 'FRCS',
      consent_reference: `DEMO-CGT-ADD-${padded(index + 1)}`,
      cgt_clearance_cert_no: `DEMO-CGT-ADD-${padded(index + 1)}`,
      cgt_clearance_date: '2026-12-10',
      outcome: index % 4 === 0 || !awaitingConsent ? 'Granted' : 'Pending',
      blocks_registration: true,
    },
  ];
  if (parcel.tenure === 'iTaukei' || parcel.tenure === 'State') {
    consents.push({
      consent_id: `CON-DEMO-ADD-TENURE-${padded(index + 1)}`,
      dealing_id: dealing.dealing_id,
      authority: parcel.tenure === 'iTaukei' ? 'iTLTB' : 'Director of Lands',
      consent_reference: `DEMO-CONSENT-ADD-${padded(index + 1)}`,
      outcome: awaitingConsent ? 'Pending' : 'Granted',
      blocks_registration: true,
    });
  }
  return consents;
});

const expandedPlanDocuments: Document[] = Array.from({ length: 12 }, (_, index) => {
  const planId = `DP-DEMO-ADD-${padded(index + 1)}`;
  return makeDocument(
    `DOC-DEMO-ADD-PLAN-${padded(index + 1)}`,
    'DepositedPlan',
    planId,
    'Plan',
    'Original',
    'Internal',
    index,
  );
});

export const expandedDocuments: Document[] = [
  ...expandedTitleDocuments,
  ...expandedOwnerDocuments,
  ...expandedRegisteredDocuments,
  ...expandedActiveDocuments,
  ...expandedPlanDocuments,
];

export const expandedStatusEvents: StatusEvent[] = expandedDealings.flatMap((dealing, index) => {
  const officerId = dealing.assigned_officer_id ?? 'USR-DEMO-CSO';
  const received: StatusEvent = {
    event_id: `EVT-DEMO-ADD-${padded(index + 1)}-RECEIVED`,
    dealing_id: dealing.dealing_id,
    to_status: 'Received',
    officer_id: 'USR-DEMO-CSO',
    timestamp: dealing.lodgement_datetime,
    remark: 'Fictional counter lodgement received.',
    tracking_reference: dealing.tracking_reference,
    notification_channel: 'SMS',
    notification_sent_at: dealing.lodgement_datetime,
    delivery_status: 'Delivered',
    sla_due: '2026-12-30T17:00:00+12:00',
    breach_flag: false,
  };
  const current: StatusEvent = {
    event_id: `EVT-DEMO-ADD-${padded(index + 1)}-STATUS`,
    dealing_id: dealing.dealing_id,
    from_status: 'Received',
    to_status: dealing.status,
    officer_id: officerId,
    timestamp: dealing.registration_datetime ?? timestamp(22, 10, index),
    remark:
      dealing.status === 'Registered'
        ? 'Fictional historical registration recorded.'
        : `Fictional dealing is ${dealing.status.toLowerCase()}.`,
    tracking_reference: dealing.tracking_reference,
    notification_channel: 'Email',
    notification_sent_at: dealing.registration_datetime ?? timestamp(22, 10, index),
    delivery_status: dealing.status === 'Registered' ? 'Delivered' : 'Queued',
    sla_due: '2026-12-30T17:00:00+12:00',
    breach_flag: false,
  };
  return dealing.status === 'Received' ? [received] : [received, current];
});

const receiptedDealings = expandedDealings.filter((dealing) => dealing.receipt_no);

export const expandedFeeRecords: FeeRecord[] = receiptedDealings.flatMap((dealing, index) => {
  const receiptNo = dealing.receipt_no;
  if (!receiptNo) {
    return [];
  }
  const isTransfer =
    dealing.dealing_type === 'Transfer (freehold)' || dealing.dealing_type === 'Transfer of lease';
  const lineAmounts = isTransfer ? [12_500, 2500] : [2500];
  return lineAmounts.map((amount, lineIndex) => ({
    fee_id: `${receiptNo}-${padded(lineIndex + 1, 2)}`,
    dealing_id: dealing.dealing_id,
    fee_code: isTransfer && lineIndex === 0 ? 'TRANSFER-BAND' : 'DEAL-FLAT',
    description:
      isTransfer && lineIndex === 0
        ? 'Illustrative transfer consideration fee'
        : 'Illustrative flat dealing fee',
    basis: isTransfer && lineIndex === 0 ? 'consideration_band' : 'flat',
    quantity: 1,
    base_amount_cents: amount,
    tax_rate_bps: 0,
    tax_amount_cents: 0,
    total_cents: amount,
    currency: 'FJD',
    payment_method: 'Cash',
    receipt_no: receiptNo,
    cashier_id: 'USR-DEMO-CASHIER',
    receipt_date: timestamp(22, 11, index),
    financial_year: 'FY2026/27',
    period: '2026-12',
  }));
});

export const expandedSearches: Search[] = Array.from({ length: 20 }, (_, index) => {
  const title = itemAt(expandedTitles, index % expandedTitles.length, 'title');
  const parcel = itemAt(PARCEL_SEEDS, index % PARCEL_SEEDS.length, 'parcel');
  const requester = itemAt(expandedPeople, (index + 6) % expandedPeople.length, 'requester');
  const isBusiness = index % 2 === 0;
  const rowCount = isBusiness ? 8 : 4;
  const items = Array.from({ length: rowCount }, (_, itemIndex) => ({
    query_text:
      [
        title.title_number,
        `Lot ${parcel.lot}, ${parcel.plan}`,
        requester.registered_name,
        `Dealing DLG-2026-${padded(1001 + index, 6)}`,
        `District ${PLACE_NAMES[parcel.hub]}`,
        'Registered interest',
        'Duplicate CT status',
        'Caveat register',
      ][itemIndex] ?? title.title_number,
    remarks: itemIndex === 0 ? 'Synthetic sample search item.' : undefined,
  }));
  const signature =
    index % 3 === 0
      ? {
          cso_assigned: {
            officer_id: 'USR-DEMO-CSO',
            officer_name: 'Asenaca Vunibola',
            role: 'CSO' as const,
            timestamp: timestamp(22, 9, index),
          },
        }
      : {};
  return {
    search_id: `SRCH-DEMO-ADD-${padded(index + 1)}`,
    search_ref: `${isBusiness ? 'BUS' : 'PUB'}-2026-${padded(1001 + index, 4)}`,
    search_type: isBusiness ? 'Business search' : 'Public search',
    time_in: `09:${padded(index, 2)}`,
    requested_by_name: requester.registered_name,
    ...(isBusiness ? { firm_or_company: 'Qalivakabau Legal Chambers' } : {}),
    address: requester.service_address,
    contact_number: requester.phone ?? '+679 700 0000',
    email: requester.email ?? 'search@example',
    district: PLACE_NAMES[parcel.hub],
    items,
    search_scope: 'Fictional demonstration search against synthetic title records.',
    results_summary: `Illustrative ${isBusiness ? 'business' : 'public'} search result for ${title.title_number}.`,
    search_officer_id: 'USR-DEMO-SEARCH',
    date_requested: '2026-12-22',
    ...(index % 2 === 1 ? { date_completed: '2026-12-22' } : {}),
    cost_cents: isBusiness ? 2500 : 1500,
    ...(index % 2 === 1 ? { payment_method: 'Cash' as const } : {}),
    delivery_method: index % 3 === 0 ? 'Collection' : 'Email',
    handoff_signatures: signature,
  };
});

export const expandedDeeds: Deed[] = Array.from({ length: 8 }, (_, index) => ({
  deed_id: `DEED-DEMO-ADD-${padded(index + 1)}`,
  deed_type: itemAt([...DEED_TYPES], index % DEED_TYPES.length, 'deed type'),
  grantor_party_ids: [itemAt(expandedPeople, index, 'grantor').party_id],
  grantee_party_ids: [
    itemAt(expandedCompanies, index % expandedCompanies.length, 'grantee').party_id,
  ],
  trust_details: `Fictional deed example ${padded(index + 1)}.`,
  execution_date: `2026-0${(index % 8) + 1}-12`,
  registration_date: `2026-0${(index % 8) + 1}-20`,
  registration_no: `DEMO-REG-ADD-${padded(index + 1)}`,
  book_page: `BOOK ${20 + index} / PAGE ${100 + index}`,
  status: 'Registered',
}));

const TRUST_NAMES = [
  'Wainimakutu Community Trust',
  'Nakorovou Land Stewardship Trust',
  'Vunilagi Education Trust',
  'Draunibota Community Trust',
  'Naseakula Family Trust',
  'Nakorotubu Coastal Trust',
  'Nadi Valley Enterprise Trust',
  'Viti Highlands Conservation Trust',
];

export const expandedCharitableTrusts: CharitableTrust[] = TRUST_NAMES.map((trust_name, index) => ({
  trust_id: `TRUST-DEMO-ADD-${padded(index + 1)}`,
  trust_name,
  registration_no: `DEMO-CHARITY-ADD-${padded(index + 1)}`,
  trustees: [
    itemAt(expandedPeople, index, 'trustee').registered_name,
    itemAt(expandedPeople, index + 8, 'trustee').registered_name,
  ],
  objects: 'Fictional charitable-purpose register demonstration.',
  registered_date: `2025-0${(index % 8) + 1}-10`,
  status: index % 4 === 0 ? 'Under review' : 'Registered',
}));

const RELIGIOUS_BODY_NAMES = [
  'Namatakula Community Fellowship',
  'Vunimoli Worship Assembly',
  'Nakorovou Faith Centre',
  'Wainibuku Fellowship',
  'Labasa Valley Assembly',
  'Nadi Coast Community Church',
  'Draunibota Worship Society',
  'Viti Highlands Fellowship',
];

export const expandedReligiousBodies: ReligiousBody[] = RELIGIOUS_BODY_NAMES.map(
  (body_name, index) => ({
    body_id: `REL-DEMO-ADD-${padded(index + 1)}`,
    body_name,
    registration_no: `DEMO-REL-ADD-${padded(index + 1)}`,
    address: `${['Nakorovou', 'Vunimoli', 'Wainibuku', 'Draunibota'][index % 4]} Road, ${PLACE_NAMES[(['suva', 'nadi', 'labasa'] as const)[index % 3] ?? 'suva']}, Fiji`,
    date_registered: `2025-0${(index % 8) + 1}-18`,
    status: index % 5 === 0 ? 'Pending review' : 'Registered',
  }),
);

export const expandedDepositedPlans: DepositedPlan[] = Array.from({ length: 12 }, (_, index) => {
  const parcel = itemAt(PARCEL_SEEDS, index % PARCEL_SEEDS.length, 'parcel');
  return {
    dp_id: `DP-DEMO-ADD-${padded(index + 1)}`,
    dp_number: `DP ${8001 + index}`,
    plan_type: ['Deposited plan', 'Partition', 'Amalgamation', 'Easement certificate'][
      index % 4
    ] as DepositedPlan['plan_type'],
    lodging_date: '2026-09-10',
    approved_by: index % 2 === 0 ? 'Director of Lands' : 'Director of Town and Country Planning',
    approval_date: '2026-10-15',
    approval_ref: `DEMO-PLAN-APPROVAL-${padded(index + 1)}`,
    registered_surveyor: itemAt(expandedPeople, index + 4, 'surveyor').registered_name,
    surveyor_licence_no: `DEMO-LIC-${padded(index + 101, 4)}`,
    lots_created: [parcel.lot, String(Number(parcel.lot) + 1)],
    lots_amalgamated: index % 3 === 0 ? [parcel.lot] : [],
    calculations_worksheet_doc_id: `DOC-DEMO-ADD-CALC-${padded(index + 1)}`,
    easement_flag: index % 3 === 0,
    plan_image_doc_ids: [`DOC-DEMO-ADD-PLAN-${padded(index + 1)}`],
    fee_per_lot_cents: 1200,
    fee_per_plan_cents: 5000,
  };
});

export const expandedMigrationRecords: MigrationRecord[] = Array.from(
  { length: 24 },
  (_, index) => {
    const title = itemAt(expandedTitles, index % expandedTitles.length, 'title');
    const sources = ['TDRS_SQL2000', 'MSDOS_PRE2005', 'DIGITISATION_SERVER'] as const;
    const statuses = ['Pending', 'Matched', 'Exception', 'Verified', 'Signed off'] as const;
    const status = itemAt([...statuses], index % statuses.length, 'migration status');
    return {
      migration_id: `MIG-DEMO-ADD-${padded(index + 1)}`,
      source_system: itemAt([...sources], index % sources.length, 'migration source'),
      source_ref: `FICTIONAL-SOURCE-${padded(index + 2001, 5)}`,
      title_no: title.title_number,
      ...(index % 3 === 0 ? { dealing_no: `DLG-2026-${padded(1001 + index, 6)}` } : {}),
      ...(index % 4 === 0 ? { deed_no: `DEMO-DEED-${padded(index + 2001, 5)}` } : {}),
      scan_batch_id: `DEMO-BATCH-${padded(index + 301, 4)}`,
      image_ref: `demo/migration/${padded(index + 1)}.pdf`,
      index_confidence: 0.72 + (index % 25) / 100,
      ...(status === 'Verified' || status === 'Signed off'
        ? {
            verified_by: 'USR-DEMO-DOC',
            verification_date: '2026-12-20',
          }
        : {}),
      ...(status === 'Exception'
        ? { exception_reason: 'Fictional OCR or reconciliation exception for demonstration.' }
        : {}),
      reconciliation_status: status,
      ...(status === 'Signed off'
        ? { cutover_date: '2026-12-22', migrated_by: 'USR-DEMO-DOC' }
        : {}),
    };
  },
);

export const expandedAuditLog: AuditLog[] = Array.from({ length: 32 }, (_, index) => {
  const roles = [
    'CSO',
    'SEARCH_OFFICER',
    'DOC_CONTROL',
    'CASHIER',
    'DEPUTY_REGISTRAR',
    'REGISTRAR',
  ] as const;
  const actions = ['READ', 'CREATE', 'SEARCH', 'TRANSITION', 'RECEIPT', 'ROLE_SWITCH'] as const;
  const role = itemAt([...roles], index % roles.length, 'audit role');
  const action = itemAt([...actions], index % actions.length, 'audit action');
  return {
    audit_id: `AUD-DEMO-ADD-${padded(index + 1)}`,
    entity: index % 2 === 0 ? 'Dealing' : 'Title',
    entity_id:
      index % 2 === 0
        ? itemAt(expandedActiveDealings, index % expandedActiveDealings.length, 'dealing')
            .dealing_id
        : itemAt(expandedTitles, index % expandedTitles.length, 'title').title_id,
    action,
    field: action === 'TRANSITION' ? 'status' : 'record',
    ...(action === 'TRANSITION' ? { old_value: 'Received', new_value: 'Under examination' } : {}),
    officer_id:
      role === 'SEARCH_OFFICER'
        ? 'USR-DEMO-SEARCH'
        : role === 'DOC_CONTROL'
          ? 'USR-DEMO-DOC'
          : role === 'DEPUTY_REGISTRAR'
            ? 'USR-DEMO-DEPUTY'
            : `USR-DEMO-${role}`,
    role,
    timestamp: timestamp(20 + (index % 4), 9, index),
    ip_masked: '10.20.x.x',
  };
});

export const expandedCensus = {
  additionalParties: expandedParties.length,
  titles: expandedTitles.length,
  parcels: expandedParcels.length,
  registeredProprietors: expandedRegisteredProprietors.length,
  registeredInterests: expandedInterests.length,
  activeDealings: expandedActiveDealings.length,
  registeredDealings: expandedOwnerDealings.length + expandedRegisteredDealings.length,
  searches: expandedSearches.length,
  secondaryRegisters:
    expandedDeeds.length +
    expandedCharitableTrusts.length +
    expandedReligiousBodies.length +
    expandedDepositedPlans.length,
  migrationRecords: expandedMigrationRecords.length,
};
