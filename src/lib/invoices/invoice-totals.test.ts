import { describe, expect, it } from 'vitest';

import { invoiceTotals, lineTotal, round2 } from './invoice-totals';

describe('invoice totals', () => {
  it('computes a line as qty × (price − discount), rounded to cents', () => {
    expect(lineTotal({ qty: 2, unitPrice: 12.5, discount: 5 })).toBe(15);
    expect(lineTotal({ qty: 3, unitPrice: 0.1, discount: 0 })).toBe(0.3);
    expect(round2(1.005)).toBe(1.01);
  });

  it('sums subtotal and discounts like the server', () => {
    expect(
      invoiceTotals([
        { qty: 1, unitPrice: 15000, discount: 1500 },
        { qty: 2, unitPrice: 4000, discount: 2000 },
      ]),
    ).toEqual({ subtotal: 23000, discountTotal: 5500, total: 17500 });
  });

  it('is zero for no lines', () => {
    expect(invoiceTotals([])).toEqual({ subtotal: 0, discountTotal: 0, total: 0 });
  });
});
