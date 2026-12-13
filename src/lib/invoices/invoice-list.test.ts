import { describe, expect, it } from 'vitest';

import { invoiceListQuery } from './invoice-list';

const all = { q: '', status: 'all', currency: 'all' } as const;

describe('invoiceListQuery', () => {
  it('lists newest first, one page at a time, without filters', () => {
    expect(invoiceListQuery(all, '2026-12-13', 2, 20)).toEqual({
      q: undefined,
      currency: undefined,
      _sort: 'issueDate,number',
      _order: 'desc,desc',
      _page: 2,
      _limit: 20,
    });
  });

  it('passes search and currency to the server', () => {
    expect(invoiceListQuery({ ...all, q: '  Berisha ', currency: 'EUR' }, '2026-12-13', 1, 20)).toMatchObject({
      q: 'Berisha',
      currency: 'EUR',
    });
  });

  it('tells still-valid issued invoices from expired ones by date', () => {
    expect(invoiceListQuery({ ...all, status: 'issued' }, '2026-12-13', 1, 20)).toMatchObject({
      status: 'issued',
      validUntil_gte: '2026-12-13',
    });
    expect(invoiceListQuery({ ...all, status: 'expired' }, '2026-12-13', 1, 20)).toMatchObject({
      status: 'issued',
      validUntil_lte: '2026-12-12',
    });
  });

  it('filters the other statuses as stored', () => {
    expect(invoiceListQuery({ ...all, status: 'accepted' }, '2026-12-13', 1, 20)).toMatchObject({ status: 'accepted' });
    expect(invoiceListQuery({ ...all, status: 'accepted' }, '2026-12-13', 1, 20)).not.toHaveProperty('validUntil_gte');
  });
});
