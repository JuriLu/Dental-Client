import { describe, expect, it } from 'vitest';

import { messages } from '@/test/fixtures';

import { amountText, numberToText, optionalEmail, optionalText, parseDecimal, timeText } from './fields';

describe('parseDecimal', () => {
  it.each([
    ['1500', 0, 1500],
    [' 42 ', 0, 42],
    ['12.5', 2, 12.5],
    ['12,50', 2, 12.5], // Italian / Albanian decimal comma
    ['0', 2, 0],
  ])('reads %j with %i decimals as %d', (text, decimals, expected) => {
    expect(parseDecimal(text, decimals)).toBe(expected);
  });

  it.each([
    ['', 2],
    ['abc', 2],
    ['-5', 2],
    ['1.500', 2], // ambiguous thousands separator: three decimals → rejected
    ['12.5', 0], // whole numbers only
    ['1 500', 0],
    ['1e3', 0],
  ])('rejects %j with %i decimals', (text, decimals) => {
    expect(parseDecimal(text, decimals)).toBeNull();
  });
});

describe('numberToText', () => {
  it('writes numbers back as form text', () => {
    expect(numberToText(12.5)).toBe('12.5');
    expect(numberToText(0)).toBe('0');
    expect(numberToText(null)).toBe('');
  });
});

describe('field schemas', () => {
  it('optionalText trims and turns blank into null', () => {
    expect(optionalText().parse('  Tirana ')).toBe('Tirana');
    expect(optionalText().parse('   ')).toBeNull();
  });

  it('optionalEmail allows empty, rejects malformed', () => {
    expect(optionalEmail(messages).parse('')).toBeNull();
    expect(optionalEmail(messages).parse(' a@b.al ')).toBe('a@b.al');
    expect(optionalEmail(messages).safeParse('not-an-email').error?.issues[0]?.message).toBe('email');
  });

  it('amountText reports the first rule that fails', () => {
    const price = amountText(messages, 2, { min: 0, max: 100 });
    expect(price.parse('99,99')).toBe(99.99);
    expect(price.safeParse('').error?.issues[0]?.message).toBe('required');
    expect(price.safeParse('x').error?.issues[0]?.message).toBe('number');
    expect(price.safeParse('101').error?.issues[0]?.message).toBe('max 100');
    expect(amountText(messages, 0).safeParse('1.5').error?.issues[0]?.message).toBe('wholeNumber');
  });

  it('timeText accepts 24-hour HH:MM only', () => {
    expect(timeText(messages).parse('08:30')).toBe('08:30');
    for (const bad of ['8:30', '24:00', '12:60', '0830']) {
      expect(timeText(messages).safeParse(bad).success).toBe(false);
    }
  });
});
