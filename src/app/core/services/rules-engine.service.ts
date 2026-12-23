import { Service } from '@angular/core';
import type { Authority, Dealing, DocumentRole, DocumentType } from '../models';
import type {
  NineRuleGates,
  RuleEvaluationContext,
  RuleGateResult,
  RulesEvaluation,
} from '../models/rules';
import { isFijiLocalAddress, isValidMockTin } from '../../shared/utils/validators';

const GATE_NAMES = [
  'Mandatory document set',
  'Execution formalities',
  'TIN validation',
  'CGT clearance',
  'Tenure consent chain',
  'Fee and receipt',
  'Title registrable state',
  'Conflicts and caveats',
  'Duplicate CT handling',
] as const;

const CGT_DEALINGS = new Set([
  'Transfer (freehold)',
  'Transfer of lease',
  'Transfer by mortgagee sale',
  'Transmission by death',
  'Transfer of estate',
  'Partial transfer',
  'Partition transfer',
]);

const CAVEAT_RELEASE_DEALINGS = new Set([
  'Removal of caveat',
  'Withdrawal of caveat',
  'Removal of caveat by court order',
]);

function documentExists(
  documents: RuleEvaluationContext['documents'],
  type: DocumentType,
  role: DocumentRole,
): boolean {
  return documents.some((document) => document.doc_type === type && document.doc_role === role);
}

function gate(gateNo: number, passed: boolean, blocker: string, anchor?: string): RuleGateResult {
  return {
    gate: gateNo,
    name: GATE_NAMES[gateNo - 1],
    passed,
    ...(passed ? {} : { blocker }),
    ...(anchor ? { anchor } : {}),
  };
}

@Service()
export class RulesEngineService {
  evaluateDealing(dealing: Dealing, context: RuleEvaluationContext): RulesEvaluation {
    const dealingDocuments = context.documents.filter(
      (document) =>
        dealing.document_ids.includes(document.document_id) &&
        document.linked_entity_id === dealing.dealing_id,
    );
    const dealingConsents = context.consents.filter(
      (consent) => consent.dealing_id === dealing.dealing_id,
    );
    const titles = context.titles.filter(
      (title) => dealing.title_ids.includes(title.title_id) && title.valid_to === null,
    );
    const parties = dealing.party_ids.map((partyId) =>
      context.parties.find((party) => party.party_id === partyId),
    );
    const requiredDocuments = this.requiredDocuments(dealing);
    const documentsPass = requiredDocuments.every(([type, role]) =>
      documentExists(dealingDocuments, type, role),
    );

    const executionPass =
      dealing.execution_witness_qualified &&
      dealing.lta_correctness_clause_signed &&
      (!['Transmission by death', 'Vesting order'].includes(dealing.dealing_type) ||
        dealing.solicitor_witnessed);

    const partiesPass =
      parties.length > 0 &&
      parties.every((party) => party !== undefined && isValidMockTin(party.tax_id_number)) &&
      (dealing.dealing_type !== 'Caveat' ||
        parties.every(
          (party) =>
            party !== undefined &&
            Boolean(party.occupation?.trim()) &&
            isFijiLocalAddress(party.service_address),
        ));

    const cgtRequired = CGT_DEALINGS.has(dealing.dealing_type);
    const cgtPass =
      !cgtRequired ||
      dealingConsents.some(
        (consent) =>
          consent.authority === 'FRCS' &&
          consent.outcome === 'Granted' &&
          Boolean(consent.cgt_clearance_cert_no?.trim()),
      );

    const requiredAuthorities = new Set<Authority>(
      titles.flatMap((title) => {
        switch (title.tenure_type) {
          case 'iTaukei':
            return ['iTLTB'] as const;
          case 'State':
          case 'State lease':
          case 'Crown lease':
            return ['Director of Lands'] as const;
          case 'Housing Authority sublease':
            return ['Housing Authority'] as const;
          case 'Methodist Church Lease':
            return ['Methodist Church Lease Committee'] as const;
          default:
            return [];
        }
      }),
    );
    if (dealing.land_sales_act_applies) {
      requiredAuthorities.add('Minister for Lands');
    }
    const blockedConsent = dealingConsents.some(
      (consent) => consent.blocks_registration && consent.outcome !== 'Granted',
    );
    const consentPass =
      !blockedConsent &&
      [...requiredAuthorities].every((authority) =>
        dealingConsents.some(
          (consent) => consent.authority === authority && consent.outcome === 'Granted',
        ),
      );

    const exemptFromFee = ['Judgment', 'Court order', 'Vesting order'].includes(
      dealing.dealing_type,
    );
    const matchingFee = context.feeRecords.find((fee) => fee.receipt_no === dealing.receipt_no);
    const feePass =
      exemptFromFee ||
      (Number.isSafeInteger(dealing.fee_calculated_cents) &&
        (dealing.fee_calculated_cents ?? 0) > 0 &&
        Boolean(dealing.receipt_no) &&
        matchingFee?.reversal_reason === undefined);

    const titlesPass =
      titles.length === dealing.title_ids.length &&
      titles.every(
        (title) =>
          title.current_status === 'Active' ||
          (title.current_status === 'Provisional' && dealing.dealing_type === 'New CT'),
      );

    const activeCaveat = context.caveats.some(
      (caveat) =>
        dealing.title_ids.includes(caveat.title_id) &&
        caveat.status === 'Registered' &&
        (caveat.valid_to === null || caveat.valid_to === undefined),
    );
    const missingMortgage =
      dealing.dealing_type === 'Discharge of mortgage' &&
      !context.interests.some(
        (interest) =>
          dealing.title_ids.includes(interest.title_id) &&
          interest.interest_type === 'Mortgage' &&
          interest.status === 'Registered' &&
          interest.valid_to === null,
      );
    const conflictsPass =
      (!activeCaveat || CAVEAT_RELEASE_DEALINGS.has(dealing.dealing_type)) && !missingMortgage;

    const duplicateCtPass =
      context.duplicateCtWaived === true ||
      !this.requiresDuplicateCt(dealing) ||
      documentExists(dealingDocuments, 'Duplicate CT', 'Duplicate');

    const gates: NineRuleGates = [
      gate(
        1,
        documentsPass,
        'Required original or duplicate documents are missing.',
        'MoJ SOP ss.1–10',
      ),
      gate(
        2,
        executionPass,
        'Qualified witness, LTA correctness clause, or solicitor witness is missing.',
        'LTA (indicative) ss.11(3)–(4), 129',
      ),
      gate(
        3,
        partiesPass,
        'A party is missing a valid-format TIN or required caveat details.',
        'MoJ SOP (indicative)',
      ),
      gate(4, cgtPass, 'Granted FRCS CGT clearance is required.', 'LTA (indicative) / MoJ SOP'),
      gate(
        5,
        consentPass,
        'A required tenure consent is pending, refused, or absent.',
        'LTA (indicative) s.21',
      ),
      gate(
        6,
        feePass,
        'A positive fee and unreversed receipt are required.',
        'Illustrative fee schedule',
      ),
      gate(
        7,
        titlesPass,
        'An affected title is not in a registrable state.',
        'LTA (indicative) s.38',
      ),
      gate(
        8,
        conflictsPass,
        'An active caveat or dealing conflict blocks registration.',
        'LTA (indicative) Part XVII',
      ),
      gate(
        9,
        duplicateCtPass,
        'A duplicate Certificate of Title is required.',
        'LTA (indicative) s.25',
      ),
    ];
    const blockers = gates.flatMap((result) => (result.blocker ? [result.blocker] : []));
    const canRegister = blockers.length === 0;
    return { gates, canApprove: canRegister, canRegister, blockers };
  }

  private requiredDocuments(dealing: Dealing): Array<[DocumentType, DocumentRole]> {
    switch (dealing.dealing_type) {
      case 'Transfer (freehold)':
      case 'Transfer of lease':
        return [
          ['Transfer', 'Original'],
          ['Duplicate CT', 'Duplicate'],
        ];
      case 'Transfer by mortgagee sale':
        return [
          ['Transfer', 'Duplicate'],
          ['Duplicate CT', 'Duplicate'],
          ['Mortgage', 'Duplicate'],
          ['Statutory declaration', 'Original'],
        ];
      case 'Transmission by death':
        return [
          ['Probate', 'Original'],
          ['Letters of administration', 'Copy'],
        ];
      case 'Mortgage':
        return [
          ['Mortgage', 'Original'],
          ['Duplicate CT', 'Duplicate'],
        ];
      case 'Caveat':
        return [['Caveat', 'Original']];
      case 'Provisional title/lease':
        return [
          ['Statutory declaration', 'Original'],
          ['Certified true copy', 'Certified true copy'],
          ['Newspaper cutting', 'Cutting'],
          ['Gazette cutting', 'Cutting'],
        ];
      case 'Partial transfer':
      case 'Partition transfer':
        return [
          ['Transfer', 'Original'],
          ['Plan', 'Original'],
          ...(dealing.easement_certificate_attached
            ? ([['Easement certificate', 'Original']] as [DocumentType, DocumentRole][])
            : []),
        ];
      case 'Vesting order':
        return [
          ['Court order', 'Duplicate'],
          ['Plan', 'Original'],
          ['Duplicate CT', 'Duplicate'],
        ];
      default:
        return [];
    }
  }

  private requiresDuplicateCt(dealing: Dealing): boolean {
    return [
      'Transfer (freehold)',
      'Transfer of lease',
      'Transfer by mortgagee sale',
      'Mortgage',
      'Discharge of mortgage',
      'Partial transfer',
      'Partition transfer',
      'Vesting order',
    ].includes(dealing.dealing_type);
  }
}
