import { describe, expect, it } from 'vitest';
import { formatFjd, formatFijiTimestamp, formatTitleText, maskTin } from './formatters';
import { normalizeTenure } from './tenure-normalizer';
import { hasLtaCorrectnessClause, isFijiLocalAddress, isValidMockTin } from './validators';

describe('TDIS utilities', () => {
  it('normalizes known tenure variants and treats unknown values as Other', () => {
    expect(normalizeTenure('  PRIVATE FREEHOLD LAND ')).toBe('Freehold');
    expect(normalizeTenure('State Schedule A')).toBe('State');
    expect(normalizeTenure('iTaukei land')).toBe('iTaukei');
    expect(normalizeTenure('unclassified')).toBe('Other');
    expect(normalizeTenure(undefined)).toBe('Other');
  });

  it('formats integer cents and masks only valid-format TINs', () => {
    expect(formatFjd(125000)).toBe('FJD 1,250.00');
    expect(maskTin('99-12345-6')).toBe('XX-XXXXX-X');
    expect(maskTin('not-a-tin')).toBe('Invalid TIN');
    expect(() => formatFjd(1.25)).toThrow(RangeError);
  });

  it('formats title text while preserving domain acronyms and names', () => {
    expect(formatTitleText('GIS title and tenure explorer')).toBe('GIS Title and Tenure Explorer');
    expect(formatTitleText('Lease (State/iTaukei/HA/MCL/freehold)')).toBe(
      'Lease (State/iTaukei/HA/MCL/Freehold)',
    );
    expect(formatTitleText('SOP-004 business search')).toBe('SOP-004 Business Search');
  });

  it('formats timestamps in Fiji time and validates the demo input formats', () => {
    expect(formatFijiTimestamp('2026-12-23T00:00:00Z')).toContain('23 Dec 2026');
    expect(() => formatFijiTimestamp('invalid')).toThrow(RangeError);
    expect(isValidMockTin('99-12345-6')).toBe(true);
    expect(isValidMockTin('99-1234-6')).toBe(false);
    expect(isFijiLocalAddress('Example Road, Suva')).toBe(true);
    expect(isFijiLocalAddress('Example Road, London')).toBe(false);
    expect(hasLtaCorrectnessClause('Correct for the purposes of the LTA')).toBe(true);
    expect(hasLtaCorrectnessClause('LTA clause omitted')).toBe(false);
  });
});
