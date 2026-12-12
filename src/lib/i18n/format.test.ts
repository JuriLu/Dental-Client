import { describe, expect, it } from 'vitest';

import { DATE_FORMATS, DEFAULT_DATE_FORMAT, isDateFormat } from './date-formats';
import { formatDate, formatMoney } from './format';

const digits = (text: string): string => text.replace(/\D/g, '');

describe('formatMoney', () => {
  it('shows lek without decimals and euro with cents, in every language', () => {
    for (const language of ['en', 'it', 'sq'] as const) {
      expect(digits(formatMoney(1500, 'ALL', language))).toBe('1500');
      expect(digits(formatMoney(12.5, 'EUR', language))).toBe('1250');
      expect(formatMoney(12.5, 'EUR', language)).toContain('€');
    }
  });

  it('uses the decimal separator of the language', () => {
    expect(formatMoney(12.5, 'EUR', 'en')).toContain('12.50');
    expect(formatMoney(12.5, 'EUR', 'it')).toContain('12,50');
    expect(formatMoney(12.5, 'EUR', 'sq')).toContain('12,50');
  });
});

describe('formatDate', () => {
  // Local-time constructor: the result does not depend on the machine's time zone.
  const date = new Date(2026, 11, 11, 9, 5);

  it('translates month and day names', () => {
    expect(formatDate(date, 'EEEE d MMMM', 'en')).toBe('Friday 11 December');
    expect(formatDate(date, 'EEEE d MMMM', 'it')).toBe('venerdì 11 dicembre');
    expect(formatDate(date, 'd MMMM', 'sq')).toBe('11 Dhjetor'); // date-fns capitalises Albanian months
  });

  it('formats every date format offered in Preferences', () => {
    expect(DATE_FORMATS.map((pattern) => formatDate(date, pattern, 'en'))).toEqual([
      '11/12/2026',
      '11.12.2026',
      '2026-12-11',
      '12/11/2026',
    ]);
  });

  it('accepts ISO strings', () => {
    expect(formatDate('2026-12-11T09:05:00', 'HH:mm', 'en')).toBe('09:05');
  });
});

describe('date formats', () => {
  it('recognises only the offered patterns', () => {
    expect(isDateFormat(DEFAULT_DATE_FORMAT)).toBe(true);
    expect(isDateFormat('d/M/yy')).toBe(false);
    expect(isDateFormat(undefined)).toBe(false);
  });
});
