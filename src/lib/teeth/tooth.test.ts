import { describe, expect, it } from 'vitest';

import { inRows, joinTeeth, parseTeeth, toothInfo } from './tooth';

describe('toothInfo', () => {
  it('reads permanent and baby teeth', () => {
    expect(toothInfo('16')).toEqual({ position: 'upperRight', index: 6, primary: false });
    expect(toothInfo('38')).toEqual({ position: 'lowerLeft', index: 8, primary: false });
    expect(toothInfo('64')).toEqual({ position: 'upperLeft', index: 4, primary: true });
    expect(toothInfo('85')).toEqual({ position: 'lowerRight', index: 5, primary: true });
  });

  it('refuses numbers that are not teeth', () => {
    for (const code of ['', '1', '19', '56', '90', '161', 'ab']) expect(toothInfo(code)).toBeNull();
  });
});

describe('tooth lists', () => {
  it('splits and joins the saved text', () => {
    expect(parseTeeth(' 16, 26;36 ')).toEqual(['16', '26', '36']);
    expect(joinTeeth(['16', '26', '16'])).toBe('16, 26');
  });

  it('puts five on a row', () => {
    expect(inRows(['1', '2', '3', '4', '5', '6']).map((row) => row.length)).toEqual([5, 1]);
  });
});
