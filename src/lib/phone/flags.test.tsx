import { describe, expect, it } from '@jest/globals';

import { flags } from './flags';
import { phoneCountry } from './phone';

describe('flags', () => {
  it('is keyed by two-letter country codes', () => {
    expect(Object.keys(flags).filter((code) => !/^[A-Z]{2}$/.test(code))).toEqual([]);
  });

  it.each(['+355 68 535 4596', '+39 312 345 6789', '+44 20 7946 0958', '+1 202 555 0143'])('has a flag for %s', (number) => {
    const country = phoneCountry(number);
    expect(country).not.toBeNull();
    expect(flags[country as string]).toBeDefined();
  });
});
