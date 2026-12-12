import { describe, expect, it } from 'vitest';

import { ageOn, dialableNumber, fullName, phoneUrl, smsUrl, whatsappUrl } from './patient-utils';

describe('fullName', () => {
  it('joins first and last name', () => {
    expect(fullName({ firstName: 'Ana', lastName: 'Berisha' })).toBe('Ana Berisha');
  });
  it('trims when a part is empty', () => {
    expect(fullName({ firstName: 'Ana', lastName: '' })).toBe('Ana');
  });
});

describe('ageOn', () => {
  const now = new Date(2026, 11, 11);

  it('counts whole years, birthday included', () => {
    expect(ageOn('1990-12-11', now)).toBe(36);
    expect(ageOn('1990-12-12', now)).toBe(35);
    expect(ageOn('2026-12-11', now)).toBe(0);
  });

  it('has no age without a usable birth date', () => {
    expect(ageOn(null, now)).toBeNull();
    expect(ageOn('', now)).toBeNull();
    expect(ageOn('garbage', now)).toBeNull();
    expect(ageOn('2027-01-01', now)).toBeNull();
  });
});

describe('contact links', () => {
  it('keeps a leading + and drops spaces and punctuation', () => {
    expect(dialableNumber('+355 69 111-1111')).toBe('+355691111111');
    expect(dialableNumber('(069) 111 1111')).toBe('0691111111');
  });

  it('builds tel, sms and WhatsApp links', () => {
    expect(phoneUrl('+355 69 111 1111')).toBe('tel:+355691111111');
    expect(smsUrl('+355 69 111 1111')).toBe('sms:+355691111111');
    expect(whatsappUrl('+355 69 111 1111')).toBe('https://wa.me/355691111111');
  });

  it('treats 00 as the international prefix for WhatsApp', () => {
    expect(whatsappUrl('00355 69 111 1111')).toBe('https://wa.me/355691111111');
  });
});
