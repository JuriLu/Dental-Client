import type { InvoiceQuery } from '@/lib/api';
import type { Currency, InvoiceStatus } from '@/types/api';

import { addDaysToApiDate } from './invoice-form';

export type InvoiceFilters = {
  q: string;
  /** "expired" = issued and past its validity date (the server does not store it). */
  status: InvoiceStatus | 'all';
  currency: Currency | 'all';
};

/**
 * The server query for one page of the invoice list, newest first.
 * @param today `yyyy-MM-dd`, local: decides which issued invoices count as expired.
 */
export function invoiceListQuery(filters: InvoiceFilters, today: string, page: number, limit: number): InvoiceQuery {
  const query: InvoiceQuery = {
    q: filters.q.trim() || undefined,
    currency: filters.currency === 'all' ? undefined : filters.currency,
    _sort: 'issueDate,number',
    _order: 'desc,desc',
    _page: page,
    _limit: limit,
  };
  switch (filters.status) {
    case 'all':
      return query;
    case 'issued':
      return { ...query, status: 'issued', validUntil_gte: today };
    case 'expired':
      return { ...query, status: 'issued', validUntil_lte: addDaysToApiDate(today, -1) };
    default:
      return { ...query, status: filters.status };
  }
}
