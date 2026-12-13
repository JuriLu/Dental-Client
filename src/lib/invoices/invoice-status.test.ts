import { describe, expect, it } from 'vitest';

import { invoiceFileName, shownStatus } from './invoice-status';

describe('shownStatus', () => {
  it('shows an issued pro-forma past its validity as expired', () => {
    expect(shownStatus({ status: 'issued', validUntil: '2026-12-12' }, '2026-12-13')).toBe('expired');
  });

  it('keeps it issued up to and including the last valid day', () => {
    expect(shownStatus({ status: 'issued', validUntil: '2026-12-13' }, '2026-12-13')).toBe('issued');
  });

  it('never expires drafts or accepted ones', () => {
    expect(shownStatus({ status: 'accepted', validUntil: '2020-01-01' }, '2026-12-13')).toBe('accepted');
    expect(shownStatus({ status: 'draft', validUntil: '2020-01-01' }, '2026-12-13')).toBe('draft');
  });
});

describe('invoiceFileName', () => {
  it('names the PDF after the number, without characters a file system may refuse', () => {
    expect(invoiceFileName('PF-2026-0001')).toBe('PF-2026-0001.pdf');
    expect(invoiceFileName('PF/2026 #1')).toBe('PF-2026-1.pdf');
  });
});
