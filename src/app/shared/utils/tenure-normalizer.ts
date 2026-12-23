import type { TenureType } from '../../core/models/enums';

const TENURE_ALIASES: Readonly<Record<string, TenureType>> = {
  freehold: 'Freehold',
  'freehold land': 'Freehold',
  'private freehold': 'Freehold',
  'private freehold land': 'Freehold',
  f: 'Freehold',
  freehld: 'Freehold',
  frehold: 'Freehold',
  frewhold: 'Freehold',
  state: 'State',
  'state land': 'State',
  'state freehold land': 'State',
  'state land without title': 'State',
  'state schedule a': 'State',
  crown: 'State',
  itaukei: 'iTaukei',
  'itaukei land': 'iTaukei',
  it: 'iTaukei',
  'state foreshore': 'Foreshore',
  'state foreshore land': 'Foreshore',
  foreshore: 'Foreshore',
};

export function normalizeTenure(value: string | null | undefined): TenureType {
  const normalized = value?.trim().toLowerCase() ?? '';
  return TENURE_ALIASES[normalized] ?? 'Other';
}
