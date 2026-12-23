export const PARTY_TYPES = [
  'Natural person',
  'Company',
  'Incorporated land trust',
  "Chief's executive",
  'Minister',
  'Statutory body',
  'Deceased estate',
  'Trust',
  'Other',
] as const;
export type PartyType = (typeof PARTY_TYPES)[number];

export const PARTY_ROLES = [
  'Proprietor',
  'Lessee',
  'Mortgagor',
  'Mortgagee',
  'Caveator',
  'Caveatee',
  'Lessor',
  'Grantee',
  'Transferor',
  'Transferee',
  'Lodger',
  'Beneficiary',
  'Trustee',
  'Executor',
] as const;
export type PartyRole = (typeof PARTY_ROLES)[number];

export const TENURE_TYPES = [
  'Freehold',
  'iTaukei',
  'State',
  'State lease',
  'Crown lease',
  'Housing Authority sublease',
  'Methodist Church Lease',
  'Customary',
  'Communal',
  'Foreshore',
  'Other',
] as const;
export type TenureType = (typeof TENURE_TYPES)[number];

export const ESTATE_TYPES = ['Fee simple', 'Leasehold', 'Other'] as const;
export type EstateType = (typeof ESTATE_TYPES)[number];

export const TITLE_STATUSES = [
  'Active',
  'Cancelled',
  'Superseded',
  'Converted',
  'Provisional',
] as const;
export type TitleStatus = (typeof TITLE_STATUSES)[number];

export const PARCEL_STATUSES = [
  'Active',
  'Cancelled',
  'Amalgamated',
  'Subdivided',
  'Superseded',
] as const;
export type ParcelStatus = (typeof PARCEL_STATUSES)[number];

export const DEALING_TYPES = [
  'Transfer (freehold)',
  'Transfer of lease',
  'Transfer by mortgagee sale',
  'Transmission by death',
  'Transfer of estate',
  'Mortgage',
  'Variation of mortgage',
  'Discharge of mortgage',
  'Charge',
  'Release of charge',
  'Caveat',
  'Removal of caveat',
  'Withdrawal of caveat',
  'Removal of caveat by court order',
  'Lease (State/iTaukei/HA/MCL/freehold)',
  'Re-entry',
  'Surrender',
  'Judgment',
  'Court order',
  'Deposited plan',
  'Vesting order',
  'Partial transfer',
  'Partition transfer',
  'New CT',
  'Provisional title/lease',
  'Duplicate CT',
  'Search',
  'Certified copy',
] as const;
export type DealingType = (typeof DEALING_TYPES)[number];

export const DEALING_STATUSES = [
  'Received',
  'Under examination',
  'Queries raised',
  'Awaiting consent',
  'Awaiting payment',
  'Approved',
  'Registered',
  'Rejected',
  'Returned',
  'Cancelled',
] as const;
export type DealingStatus = (typeof DEALING_STATUSES)[number];

export const INTEREST_TYPES = [
  'Estate in fee',
  'Lease',
  'Mortgage',
  'Charge',
  'Caveat',
  'Easement',
  'Restrictive covenant',
  'Right of way',
  'Profits a prendre',
  'Life interest',
  'Trust',
  'Judgment',
  'Court order',
  'Vesting',
] as const;
export type InterestType = (typeof INTEREST_TYPES)[number];

export const INTEREST_STATUSES = [
  'Registered',
  'Lapsed',
  'Removed',
  'Discharged',
  'Expired',
] as const;
export type InterestStatus = (typeof INTEREST_STATUSES)[number];

export const AUTHORITIES = [
  'iTLTB',
  'Director of Lands',
  'Housing Authority',
  'Methodist Church Lease Committee',
  'Minister for Lands',
  'FRCS',
] as const;
export type Authority = (typeof AUTHORITIES)[number];

export const CONSENT_OUTCOMES = ['Granted', 'Refused', 'Pending'] as const;
export type ConsentOutcome = (typeof CONSENT_OUTCOMES)[number];

export const OWNERSHIP_TYPES = ['Sole', 'Joint tenants', 'Tenants in common'] as const;
export type OwnershipType = (typeof OWNERSHIP_TYPES)[number];

export const PROPRIETOR_CAPACITIES = [
  'Individual',
  'Trustee',
  'Company officer',
  'Chief',
  'Minister',
  'Public officer',
] as const;
export type ProprietorCapacity = (typeof PROPRIETOR_CAPACITIES)[number];

export const CAVEAT_STATUSES = ['Registered', 'Lapsed', 'Removed', 'Withdrawn'] as const;
export type CaveatStatus = (typeof CAVEAT_STATUSES)[number];

export const CAVEAT_REMOVAL_REASONS = ['Court order', 'Withdrawal', 'Removal', 'Lapse'] as const;
export type CaveatRemovalReason = (typeof CAVEAT_REMOVAL_REASONS)[number];

export const SEARCH_TYPES = [
  'Business search',
  'Public search',
  'Certified true copy',
  'Register inspection',
] as const;
export type SearchType = (typeof SEARCH_TYPES)[number];

export const PAYMENT_METHODS = ['Cash', 'Cheque', 'EFT', 'Card', 'Mobile money'] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

export const FEE_BASES = ['flat', 'per_lot', 'per_plan', 'consideration_band'] as const;
export type FeeBasis = (typeof FEE_BASES)[number];

export const DOCUMENT_LINKED_ENTITY_TYPES = [
  'Title',
  'Dealing',
  'Deed',
  'DepositedPlan',
  'Search',
  'Caveat',
] as const;
export type DocumentLinkedEntityType = (typeof DOCUMENT_LINKED_ENTITY_TYPES)[number];

export const DOCUMENT_TYPES = [
  'Transfer',
  'Mortgage',
  'Lease',
  'Caveat',
  'Statutory declaration',
  'Probate',
  'Letters of administration',
  'Court order',
  'Consent',
  'CGT certificate',
  'Plan',
  'Diagram',
  'Map',
  'Newspaper cutting',
  'Gazette cutting',
  'Photograph',
  'ID',
  'Receipt',
  'Duplicate CT',
  'Certified true copy',
  'Calculation worksheet',
  'Easement certificate',
  'Memorial endorsement',
  'Duplicate CT note',
] as const;
export type DocumentType = (typeof DOCUMENT_TYPES)[number];

export const DOCUMENT_ROLES = [
  'Original',
  'Duplicate',
  'Certified true copy',
  'Copy',
  'Cutting',
] as const;
export type DocumentRole = (typeof DOCUMENT_ROLES)[number];

export const ACCESS_CLASSIFICATIONS = ['Public', 'Internal', 'Restricted'] as const;
export type AccessClassification = (typeof ACCESS_CLASSIFICATIONS)[number];

export const NOTIFICATION_CHANNELS = ['SMS', 'Email', 'None'] as const;
export type NotificationChannel = (typeof NOTIFICATION_CHANNELS)[number];

export const DELIVERY_STATUSES = ['Queued', 'Sent', 'Delivered', 'Failed'] as const;
export type DeliveryStatus = (typeof DELIVERY_STATUSES)[number];

export const MIGRATION_SOURCE_SYSTEMS = [
  'TDRS_SQL2000',
  'MSDOS_PRE2005',
  'DIGITISATION_SERVER',
] as const;
export type MigrationSourceSystem = (typeof MIGRATION_SOURCE_SYSTEMS)[number];

export const RECONCILIATION_STATUSES = [
  'Pending',
  'Matched',
  'Exception',
  'Verified',
  'Signed off',
] as const;
export type ReconciliationStatus = (typeof RECONCILIATION_STATUSES)[number];

export const AUDIT_ACTIONS = [
  'READ',
  'CREATE',
  'TRANSITION',
  'REGISTER',
  'RECEIPT',
  'REVERSE',
  'SEARCH',
  'REDACT_VIEW',
  'ROLE_SWITCH',
] as const;
export type AuditAction = (typeof AUDIT_ACTIONS)[number];

export const ROLES = [
  'CSO',
  'SEARCH_OFFICER',
  'DOC_CONTROL',
  'CASHIER',
  'DEPUTY_REGISTRAR',
  'REGISTRAR',
] as const;
export type Role = (typeof ROLES)[number];

export const OFFICES = ['Suva HQ', 'Lautoka/Nadi District', 'Labasa District'] as const;
export type Office = (typeof OFFICES)[number];

export const PLAN_TYPES = [
  'Deposited plan',
  'Strata plan',
  'Amalgamation',
  'Partition',
  'Easement certificate',
] as const;
export type PlanType = (typeof PLAN_TYPES)[number];

export const DEED_TYPES = [
  'Deed of transfer',
  'Deed of gift',
  'Deed of settlement',
  'Deed of trust',
  'Power of attorney',
  'Lease',
  'Variation',
  'Discharge of trust deed',
  'Surrender of trust deed',
] as const;
export type DeedType = (typeof DEED_TYPES)[number];
