import type {
  Caveat,
  Consent,
  Dealing,
  Document,
  FeeRecord,
  Interest,
  Parcel,
  Party,
  Title,
} from './entities';
import type { InterestType, TenureType, TitleStatus } from './enums';

export interface RuleGateResult {
  gate: number;
  name: string;
  passed: boolean;
  blocker?: string;
  anchor?: string;
}

export type NineRuleGates = [
  RuleGateResult,
  RuleGateResult,
  RuleGateResult,
  RuleGateResult,
  RuleGateResult,
  RuleGateResult,
  RuleGateResult,
  RuleGateResult,
  RuleGateResult,
];

export interface RulesEvaluation {
  gates: NineRuleGates;
  canApprove: boolean;
  canRegister: boolean;
  blockers: string[];
}

export interface RuleEvaluationContext {
  parties: Party[];
  documents: Document[];
  titles: Title[];
  parcels: Parcel[];
  consents: Consent[];
  interests: Interest[];
  caveats: Caveat[];
  feeRecords: FeeRecord[];
  duplicateCtWaived?: boolean;
}

export interface FeeLine {
  fee_code: string;
  description: string;
  quantity: number;
  unit_amount_cents: number;
  amount_cents: number;
  tax_rate_bps: number;
  tax_amount_cents: number;
  total_cents: number;
}

export interface FeeQuote {
  lines: FeeLine[];
  subtotal_cents: number;
  tax_cents: number;
  total_cents: number;
  currency: 'FJD';
  illustrative: true;
}

export interface RedactedTitleView {
  title_number: string;
  tenure_type: TenureType;
  estate_type: string;
  land_description: string;
  current_status: TitleStatus;
  registered_proprietors: Array<{
    name_as_registered: string;
    address_for_service: 'On record (redacted)';
  }>;
  interests: Array<{
    interest_type: InterestType;
    registration_datetime: string;
    priority_no: number;
    status: string;
  }>;
  active_caveat_numbers: string[];
}
