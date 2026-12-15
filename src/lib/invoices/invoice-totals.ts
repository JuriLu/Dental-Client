/**
 * Invoice arithmetic, the same as the server's (../Dental-Server/server.js `computeTotals`), so the builder can show
 * live totals. The server's numbers are the ones saved; these only preview them.
 */

export type LineAmounts = { qty: number; unitPrice: number; discount: number };

export type InvoiceTotals = { subtotal: number; discountTotal: number; total: number };

/** Rounds to cents, avoiding binary leftovers such as 0.1 + 0.2 = 0.30000000000000004. */
export function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

/** qty × (unit price − discount): the discount is off every unit. */
export function lineTotal({ qty, unitPrice, discount }: LineAmounts): number {
  return round2(qty * (unitPrice - discount));
}

/** Subtotal before discounts, the sum of the discounts, and what the patient pays. */
export function invoiceTotals(lines: readonly LineAmounts[]): InvoiceTotals {
  const subtotal = round2(lines.reduce((sum, line) => sum + line.qty * line.unitPrice, 0));
  const discountTotal = round2(lines.reduce((sum, line) => sum + line.qty * line.discount, 0));
  return { subtotal, discountTotal, total: round2(subtotal - discountTotal) };
}
