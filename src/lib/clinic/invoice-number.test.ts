import { describe, expect, it } from 'vitest';

import { formatInvoiceNumber } from './invoice-number';

describe('formatInvoiceNumber', () => {
  it('pads the sequence to four digits', () => {
    expect(formatInvoiceNumber('PF', 2026, 7)).toBe('PF-2026-0007');
    expect(formatInvoiceNumber('INV', 2027, 12345)).toBe('INV-2027-12345');
  });
});
