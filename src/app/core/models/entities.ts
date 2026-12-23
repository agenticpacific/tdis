import type {
  AccessClassification,
  AuditAction,
  Authority,
  CaveatRemovalReason,
  CaveatStatus,
  ConsentOutcome,
  DealingStatus,
  DealingType,
  DeliveryStatus,
  DeedType,
  DocumentLinkedEntityType,
  DocumentRole,
  DocumentType,
  EstateType,
  FeeBasis,
  InterestStatus,
  InterestType,
  MigrationSourceSystem,
  NotificationChannel,
  Office,
  OwnershipType,
  PartyRole,
  PartyType,
  PaymentMethod,
  ParcelStatus,
  PlanType,
  ProprietorCapacity,
  ReconciliationStatus,
  Role,
  SearchType,
  TenureType,
  TitleStatus,
} from './enums';

export interface Party {
  party_id: string;
  party_type: PartyType;
  registered_name: string;
  former_names: string[];
  tax_id_number: string;
  id_type?: string;
  id_number?: string;
  date_of_birth?: string;
  occupation?: string;
  nationality?: string;
  service_address: string;
  postal_address?: string;
  phone?: string;
  email?: string;
  roles: PartyRole[];
}

export interface Parcel {
  parcel_id: string;
  title_id: string;
  lot_number: string;
  dp_number: string;
  parish_district: string;
  province_division?: string;
  area_hectares?: number;
  tenure_type: TenureType;
  term_start?: string;
  term_end?: string;
  status: ParcelStatus;
  geometry_ref?: string;
}

export interface DepositedPlan {
  dp_id: string;
  dp_number: string;
  plan_type: PlanType;
  lodging_date: string;
  approved_by: 'Director of Lands' | 'Director of Town and Country Planning';
  approval_date: string;
  approval_ref: string;
  registered_surveyor: string;
  surveyor_licence_no: string;
  lots_created: string[];
  lots_amalgamated: string[];
  calculations_worksheet_doc_id: string;
  easement_flag: boolean;
  plan_image_doc_ids: string[];
  fee_per_lot_cents: number;
  fee_per_plan_cents: number;
}

export interface Title {
  title_id: string;
  title_number: string;
  ct_serial_volume_folio?: string;
  estate_type: EstateType;
  tenure_type: TenureType;
  land_description: string;
  first_registration_date: string;
  current_status: TitleStatus;
  duplicate_ct_issued: boolean;
  duplicate_ct_issue_date?: string;
  duplicate_ct_issued_to?: string;
  ct_image_doc_ids: string[];
  last_amended: string;
  encumbrance_summary?: string;
  valid_from: string;
  valid_to: string | null;
  version_no: number;
}

export interface RegisteredProprietor {
  rp_id: string;
  title_id: string;
  party_id: string;
  name_as_registered: string;
  address_for_service: string;
  ownership_type: OwnershipType;
  share_fraction?: string;
  capacity: ProprietorCapacity;
  acquisition_date: string;
  acquisition_dealing_id: string;
  consent_required?: boolean;
  valid_from: string;
  valid_to: string | null;
}

export interface LeaseTerms {
  term_start?: string;
  term_end?: string;
  rent_cents?: number;
  purpose?: string;
  covenants?: string[];
}

export interface Interest {
  interest_id: string;
  title_id: string;
  interest_type: InterestType;
  benefited_title_ids: string[];
  burdened_title_ids: string[];
  holder_party_id: string;
  created_by_dealing_id: string;
  instrument_date: string;
  registration_datetime: string;
  priority_no: number;
  terms?: LeaseTerms | Record<string, string | number | boolean>;
  amount_secured_cents?: number;
  currency?: 'FJD';
  discharge_dealing_id?: string;
  discharge_date?: string;
  status: InterestStatus;
  endorsement_text: string;
  valid_from: string;
  valid_to: string | null;
}

export interface Dealing {
  dealing_id: string;
  dealing_no: string;
  dealing_type: DealingType;
  title_ids: string[];
  lodgement_id: string;
  lodgement_datetime: string;
  lodgement_slip_no: string;
  tracking_reference: string;
  instrument_date: string;
  execution_date: string;
  execution_witness_qualified: boolean;
  lta_correctness_clause_signed: boolean;
  solicitor_witnessed: boolean;
  lodger_party_id: string;
  solicitor_firm?: string;
  party_ids: string[];
  consideration_amount_cents?: number;
  duty_paid_ref?: string;
  stamp_ref?: string;
  status: DealingStatus;
  assigned_officer_id?: string;
  registration_datetime?: string;
  memorial_no?: string;
  endorsement_text?: string;
  rejection_reason?: string;
  query_note?: string;
  fee_calculated_cents?: number;
  receipt_no?: string;
  document_ids: string[];
  duplicate_ct_returned?: boolean;
  land_sales_act_applies?: boolean;
  easement_certificate_attached?: boolean;
  gazette_ad_cuttings_days?: number;
  rectification_type?: 'error' | 'omission' | 'mis-survey';
}

export interface Consent {
  consent_id: string;
  dealing_id: string;
  authority: Authority;
  consent_reference: string;
  consent_date?: string;
  cgt_clearance_cert_no?: string;
  cgt_clearance_date?: string;
  outcome: ConsentOutcome;
  blocks_registration: boolean;
  note?: string;
}

export interface CaveatPartySnapshot {
  name: string;
  local_address: string;
  occupation: string;
  tin: string;
}

export interface Caveat {
  caveat_id: string;
  caveat_no: string;
  title_id: string;
  caveator_party_id: string;
  caveatee_party_id: string;
  caveator_snapshot: CaveatPartySnapshot;
  caveatee_snapshot: CaveatPartySnapshot;
  nature_of_claim: string;
  grounds: string;
  lodged_datetime: string;
  priority_no: number;
  lapse_date?: string;
  removal_reason?: CaveatRemovalReason;
  court_order_ref?: string;
  status: CaveatStatus;
  valid_from: string;
  valid_to: string | null;
}

export interface SearchItem {
  query_text: string;
  remarks?: string;
}

export interface SearchHandoffSignature {
  officer_id: string;
  officer_name: string;
  role: Role;
  timestamp: string;
}

export interface SearchHandoffSignatures {
  cso_assigned?: SearchHandoffSignature;
  search_received_from_doc_ctrl?: SearchHandoffSignature;
  search_handed_to_cashier?: SearchHandoffSignature;
  doc_ctrl_received_from_search?: SearchHandoffSignature;
}

export interface Search {
  search_id: string;
  search_ref: string;
  search_type: SearchType;
  time_in: string;
  requested_by_name: string;
  firm_or_company?: string;
  address: string;
  contact_number: string;
  email: string;
  district?: string;
  items: SearchItem[];
  search_scope: string;
  results_summary?: string;
  search_officer_id?: string;
  date_requested: string;
  date_completed?: string;
  certified_copy_ref?: string;
  cost_cents: number;
  payment_method?: PaymentMethod;
  delivery_method?: 'Email' | 'Post' | 'Collection';
  comments?: string;
  handoff_signatures: SearchHandoffSignatures;
}

export interface Deed {
  deed_id: string;
  deed_type: DeedType;
  grantor_party_ids: string[];
  grantee_party_ids: string[];
  trust_details?: string;
  execution_date: string;
  registration_date?: string;
  registration_no: string;
  book_page: string;
  status: 'Registered' | 'Rejected' | 'Withdrawn';
}

export interface CharitableTrust {
  trust_id: string;
  trust_name: string;
  registration_no: string;
  trustees: string[];
  objects: string;
  registered_date: string;
  status: string;
}

export interface ReligiousBody {
  body_id: string;
  body_name: string;
  registration_no: string;
  address: string;
  date_registered: string;
  status: string;
}

export interface FeeRecord {
  fee_id: string;
  dealing_id?: string;
  search_id?: string;
  fee_code: string;
  description: string;
  basis: FeeBasis;
  quantity: number;
  base_amount_cents: number;
  tax_rate_bps: number;
  tax_amount_cents: number;
  total_cents: number;
  currency: 'FJD';
  payment_method?: PaymentMethod;
  receipt_no?: string;
  cashier_id?: string;
  receipt_date?: string;
  reversal_reason?: string;
  reversed_receipt_no?: string;
  financial_year: string;
  period: string;
}

export interface ChainOfCustodyEntry {
  holder_id: string;
  holder_name: string;
  role: Role;
  action: string;
  timestamp: string;
}

export interface Document {
  document_id: string;
  linked_entity_type: DocumentLinkedEntityType;
  linked_entity_id: string;
  doc_type: DocumentType;
  doc_role: DocumentRole;
  filename: string;
  page_count?: number;
  scan_date?: string;
  dpi?: number;
  colour_mode?: 'Colour' | 'Greyscale' | 'Monochrome';
  file_ref: string;
  file_hash: string;
  ocr_text_preview?: string;
  ocr_confidence?: number;
  retention_class: string;
  disposition_date?: string;
  access_classification: AccessClassification;
  chain_of_custody: ChainOfCustodyEntry[];
}

export interface StatusEvent {
  event_id: string;
  dealing_id: string;
  from_status?: DealingStatus;
  to_status: DealingStatus;
  officer_id: string;
  timestamp: string;
  remark: string;
  tracking_reference: string;
  notification_channel: NotificationChannel;
  notification_sent_at?: string;
  delivery_status?: DeliveryStatus;
  sla_due?: string;
  breach_flag?: boolean;
}

export interface MigrationRecord {
  migration_id: string;
  source_system: MigrationSourceSystem;
  source_ref: string;
  title_no?: string;
  dealing_no?: string;
  deed_no?: string;
  scan_batch_id?: string;
  image_ref?: string;
  index_confidence?: number;
  verified_by?: string;
  verification_date?: string;
  exception_reason?: string;
  reconciliation_status: ReconciliationStatus;
  cutover_date?: string;
  migrated_by?: string;
}

export interface AuditLog {
  audit_id: string;
  entity: string;
  entity_id: string;
  action: AuditAction;
  field?: string;
  old_value?: string;
  new_value?: string;
  officer_id: string;
  role: Role;
  timestamp: string;
  ip_masked: string;
}

export interface User {
  user_id: string;
  name: string;
  role: Role;
  office: Office;
  permissions: string[];
  active: boolean;
}

export interface TdisSpatialProperties {
  layer: 'parcel' | 'foreshore_lease' | 'itaukei_lease_to_state' | 'tenure_overview';
  hub: 'suva' | 'nadi' | 'labasa' | 'national';
  oid: number;
  tenure: TenureType;
  lot?: string;
  plan?: string;
  titleRef?: string;
  landName?: string;
  landType?: string;
  areaHa?: number;
  areaM2?: number;
  purpose?: string;
  province?: string;
  island?: string;
  dtcpRef?: string;
  verified?: boolean;
  fileHeader?: string;
  description?: string;
  status?: string;
  leaseNo?: string;
  dateIssued?: string;
  fileStatus?: string;
  syntheticApplicant?: true;
  synthetic?: true;
  ref?: string;
}

export interface FeeScheduleLine {
  fee_code: string;
  description: string;
  basis: FeeBasis;
  amount_cents?: number;
  consideration_bands?: Array<{
    up_to_cents: number | null;
    amount_cents: number;
  }>;
  tax_rate_bps: number;
  effective_from: string;
}
