import type { Invoice } from '@/types/api';

export type InvoiceGroupData = { invoice: Invoice; duplicates: Invoice[] };

/**
 * The list with every duplicate moved under its original, in the order given. A duplicate whose original is not in the
 * list (filtered out, on a later page, or deleted) stands on its own.
 */
export function groupDuplicates(invoices: readonly Invoice[]): InvoiceGroupData[] {
  const originals = new Map(invoices.filter((i) => !i.duplicateOf).map((i): [string, InvoiceGroupData] => [i.id, { invoice: i, duplicates: [] }]));
  return invoices.flatMap((invoice) => {
    const parent = invoice.duplicateOf ? originals.get(invoice.duplicateOf) : undefined;
    if (parent) {
      parent.duplicates.push(invoice);
      return [];
    }
    return [originals.get(invoice.id) ?? { invoice, duplicates: [] }];
  });
}
