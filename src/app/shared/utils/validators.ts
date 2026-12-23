const MOCK_TIN_PATTERN = /^\d{2}-\d{5}-\d$/;
const FIJI_ADDRESS_TERMS = [
  'fiji',
  'suva',
  'nadi',
  'lautoka',
  'labasa',
  'ba',
  'sigatoka',
  'levuka',
  'savusavu',
  'navua',
  'tavua',
];

export function isValidMockTin(value: string): boolean {
  return MOCK_TIN_PATTERN.test(value);
}

export function isFijiLocalAddress(value: string): boolean {
  const normalized = value.trim().toLowerCase();
  return FIJI_ADDRESS_TERMS.some((term) =>
    new RegExp(`(^|[^a-z])${term}([^a-z]|$)`).test(normalized),
  );
}

export function hasLtaCorrectnessClause(value: string): boolean {
  return /correct for the purposes of the\s+LTA/i.test(value);
}
