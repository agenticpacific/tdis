import type { Role } from '../../core/models';

const ROLE_LABELS: Record<Role, string> = {
  CSO: 'Customer Service Officer',
  SEARCH_OFFICER: 'Search Officer',
  DOC_CONTROL: 'Document Control Officer',
  CASHIER: 'Cashier',
  DEPUTY_REGISTRAR: 'Deputy Registrar',
  REGISTRAR: 'Registrar of Titles',
};

const TITLE_CASE_EXCEPTIONS: Record<string, string> = {
  cgt: 'CGT',
  ct: 'CT',
  gis: 'GIS',
  ha: 'HA',
  itaukei: 'iTaukei',
  itltb: 'iTLTB',
  lta: 'LTA',
  mcl: 'MCL',
  'sop-004': 'SOP-004',
};

const LOWERCASE_TITLE_WORDS = new Set([
  'a',
  'an',
  'and',
  'at',
  'by',
  'for',
  'in',
  'of',
  'on',
  'the',
  'to',
]);

export function formatRoleLabel(role: Role): string {
  return ROLE_LABELS[role];
}

export function formatTitleText(value: string): string {
  return value
    .split(/(\s+|[()/])/)
    .map((word, index) => {
      if (!word || /^\s+$/.test(word) || /^[()/]$/.test(word)) {
        return word;
      }

      const lower = word.toLowerCase();
      const exception = TITLE_CASE_EXCEPTIONS[lower];
      if (exception) {
        return exception;
      }
      if (index > 0 && LOWERCASE_TITLE_WORDS.has(lower)) {
        return lower;
      }
      return `${word.charAt(0).toUpperCase()}${word.slice(1).toLowerCase()}`;
    })
    .join('');
}

export function formatFjd(cents: number): string {
  if (!Number.isSafeInteger(cents)) {
    throw new RangeError('FJD amounts must be safe integer cents.');
  }

  const formattedAmount = new Intl.NumberFormat('en-FJ', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(cents / 100);
  return `FJD ${formattedAmount}`;
}

export function formatFijiTimestamp(isoTimestamp: string): string {
  const date = new Date(isoTimestamp);
  if (Number.isNaN(date.getTime())) {
    throw new RangeError('Timestamp must be a valid ISO-8601 date.');
  }

  return new Intl.DateTimeFormat('en-FJ', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'Pacific/Fiji',
  }).format(date);
}

export function maskTin(tin: string): string {
  return /^\d{2}-\d{5}-\d$/.test(tin) ? 'XX-XXXXX-X' : 'Invalid TIN';
}
