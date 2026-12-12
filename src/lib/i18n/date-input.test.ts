import { describe, expect, it } from 'vitest';

import { formatDateInput, parseDateInput } from './date-input';

describe('parseDateInput', () => {
  it.each([
    ['11/12/1990', 'dd/MM/yyyy', '1990-12-11'],
    ['11.12.1990', 'dd.MM.yyyy', '1990-12-11'],
    ['1990-12-11', 'yyyy-MM-dd', '1990-12-11'],
    ['12/11/1990', 'MM/dd/yyyy', '1990-12-11'],
    ['  11/12/1990  ', 'dd/MM/yyyy', '1990-12-11'],
    ['29/02/2000', 'dd/MM/yyyy', '2000-02-29'],
  ])('reads %s as %s', (text, pattern, expected) => {
    expect(parseDateInput(text, pattern)).toBe(expected);
  });

  it.each([
    ['', 'dd/MM/yyyy'],
    ['31/02/1990', 'dd/MM/yyyy'],
    ['29/02/1999', 'dd/MM/yyyy'],
    ['1/2/1990', 'dd/MM/yyyy'],
    ['11/12/90', 'dd/MM/yyyy'],
    ['11-12-1990', 'dd/MM/yyyy'],
    ['13/13/1990', 'MM/dd/yyyy'],
    ['not a date', 'dd/MM/yyyy'],
  ])('rejects %j in %s', (text, pattern) => {
    expect(parseDateInput(text, pattern)).toBeNull();
  });
});

describe('formatDateInput', () => {
  it('shows an API date in the chosen format', () => {
    expect(formatDateInput('1990-12-11', 'dd/MM/yyyy')).toBe('11/12/1990');
    expect(formatDateInput('1990-12-11', 'MM/dd/yyyy')).toBe('12/11/1990');
  });

  it('gives an empty string for nothing or garbage', () => {
    expect(formatDateInput(null, 'dd/MM/yyyy')).toBe('');
    expect(formatDateInput(undefined, 'dd/MM/yyyy')).toBe('');
    expect(formatDateInput('11/12/1990', 'dd/MM/yyyy')).toBe('');
  });

  it('round-trips with parseDateInput', () => {
    for (const pattern of ['dd/MM/yyyy', 'dd.MM.yyyy', 'yyyy-MM-dd', 'MM/dd/yyyy']) {
      expect(parseDateInput(formatDateInput('2001-02-03', pattern), pattern)).toBe('2001-02-03');
    }
  });
});
