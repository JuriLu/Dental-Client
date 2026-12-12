import { describe, expect, it } from 'vitest';

import { DATE_FORMATS, DEFAULT_DATE_FORMAT, isDateFormat } from './date-formats';

describe('date formats', () => {
  it('defaults to day/month/year', () => {
    expect(DEFAULT_DATE_FORMAT).toBe('dd/MM/yyyy');
  });

  it('recognises only the offered formats', () => {
    for (const format of DATE_FORMATS) expect(isDateFormat(format)).toBe(true);
    for (const other of ['d/M/yy', '', null, undefined, 3]) expect(isDateFormat(other)).toBe(false);
  });
});
