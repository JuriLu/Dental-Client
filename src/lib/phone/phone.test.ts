import { describe, expect, it } from 'vitest';

import { formatPhoneInput, normalizePhone, phoneCountry } from './phone';

describe('normalizePhone', () => {
  it.each([
    ['+355685354596', '+355 68 535 4596'],
    ['068 535 4596', '+355 68 535 4596'],
    ['+39 3331234567', '+39 333 123 4567'],
  ])('spaces %s as %s', (input, expected) => {
    expect(normalizePhone(input)).toBe(expected);
  });

  it.each(['', '123', '+355 69 1', 'call me', '+999 123 4567'])('rejects %j', (input) => {
    expect(normalizePhone(input)).toBeNull();
  });
});

describe('phoneCountry', () => {
  it('reads the country from the dialling code', () => {
    expect(phoneCountry('+355 68')).toBe('AL');
    expect(phoneCountry('+39 333 123 4567')).toBe('IT');
  });

  it('assumes Albania without a +, and nothing for an empty field', () => {
    expect(phoneCountry('068')).toBe('AL');
    expect(phoneCountry('')).toBeNull();
  });
});

describe('formatPhoneInput', () => {
  it('groups digits as they are typed', () => {
    let value = '';
    for (const key of '+355685354596') value = formatPhoneInput(value + key, value);
    expect(value).toBe('+355 68 535 4596');
  });

  it('leaves deletions alone', () => {
    expect(formatPhoneInput('+355 68 535 ', '+355 68 535 4')).toBe('+355 68 535 ');
  });
});
