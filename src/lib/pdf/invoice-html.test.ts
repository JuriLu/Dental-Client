import { describe, expect, it } from 'vitest';

import { invoice } from '@/test/fixtures';
import type { Invoice } from '@/types/api';

import { invoiceContent, type InvoiceContentOptions, type InvoicePdfLabels } from './invoice-content';
import { escapeHtml, invoiceHtml } from './invoice-html';

/** Each label is its own key in capitals, so the test can find where it was printed. */
const labels = new Proxy({} as InvoicePdfLabels, {
  get: (_target, key) => (key === 'paymentDue' ? 'PAY BY %DATE%' : String(key).toUpperCase()),
});
const options: InvoiceContentOptions = { labels, language: 'en', dateFormat: 'dd/MM/yyyy' };
const render = (value: Invoice, extra: Partial<InvoiceContentOptions> = {}): string =>
  invoiceHtml(invoiceContent(value, { ...options, ...extra }));
const digits = (text: string): string => text.replace(/\D/g, '');

describe('escapeHtml', () => {
  it('escapes markup and keeps line breaks', () => {
    expect(escapeHtml(`<b>"Tom" & 'Jerry'</b>\nnext`)).toBe('&lt;b&gt;&quot;Tom&quot; &amp; &#39;Jerry&#39;&lt;/b&gt;<br>next');
  });
});

describe('invoiceHtml', () => {
  it('prints the number, dates, patient, clinic and the translated labels', () => {
    const html = render(invoice());
    expect(html).toContain('<title>PF-2026-0001</title>');
    expect(html).toContain('TITLE');
    expect(html).toContain('ISSUEDATE: <span class="strong">08/12/2026');
    expect(html).toContain('PAY BY 07/01/2027');
    expect(html).toContain('Ana Berisha');
    expect(html).toContain('P-0001');
    expect(html).toContain('ManaDent');
    expect(html).toContain('TAXID: L00000000A');
    expect(html).toContain('IBAN AL00');
    expect(html).toContain('This is a pro-forma invoice and is not a fiscal document.');
    expect(html).toContain('lang="en"');
  });

  it('prints each line and the totals in the invoice currency', () => {
    const html = render(invoice());
    expect(html).toContain('Root canal treatment');
    expect(html).toContain('Zirconia crown');
    const amounts = [...html.matchAll(/<td class="num[^"]*">([^<]*)<\/td>/g)].map((m) => digits(m[1] ?? ''));
    expect(amounts).toEqual(expect.arrayContaining(['15000', '13500', '30000', '45000', '1500', '43500']));
    expect(html).toContain('ALL');
  });

  it('shows the tooth and discount columns only when a line uses them', () => {
    const plain = invoice({
      items: [{ serviceId: null, description: 'Check-up', tooth: null, qty: 1, unitPrice: 20, discount: 0, lineTotal: 20 }],
      currency: 'EUR',
      subtotal: 20,
      discountTotal: 0,
      total: 20,
    });
    const html = render(plain);
    expect(html).not.toContain('<th>TOOTH</th>');
    expect(html).not.toContain('>DISCOUNT<');
    expect(html).not.toContain('DISCOUNTTOTAL');
    expect(render(invoice())).toContain('<th>TOOTH</th>');
  });

  it('escapes everything typed by people', () => {
    const html = render(
      invoice({ notes: '<script>alert(1)</script>', patientSnapshot: { ...invoice().patientSnapshot, firstName: 'A&B' } }),
    );
    expect(html).not.toContain('<script>');
    expect(html).toContain('&lt;script&gt;');
    expect(html).toContain('A&amp;B Berisha');
  });

  it('prints the logo and signature of the snapshot, refusing anything but images and web addresses', () => {
    const png = 'data:image/png;base64,QUJD';
    const html = render(invoice({ clinicSnapshot: { ...invoice().clinicSnapshot, logoUrl: png, dentistSignatureUrl: png, dentistLicenseNo: 'L-77' } }));
    expect(html.match(/<img src="data:image\/png;base64,QUJD"/g)).toHaveLength(2);
    expect(html).toContain('L-77');
    const evil = render(invoice({ clinicSnapshot: { ...invoice().clinicSnapshot, logoUrl: 'javascript:alert(1)' } }));
    expect(evil).not.toContain('<img');
  });

  it('leaves out empty sections', () => {
    const bare = invoice({ notes: null, clinicSnapshot: { ...invoice().clinicSnapshot, bankDetails: null, footerNote: null, taxId: null } });
    const html = render(bare);
    expect(html).not.toContain('NOTES');
    expect(html).not.toContain('BANKDETAILS');
    expect(html).not.toContain('<footer');
    expect(html).not.toContain('TAXID');
  });

  it('says "valid until" for a draft and the payment deadline once issued, or neither when hidden', () => {
    const draft = render(invoice({ status: 'draft' }));
    expect(draft).toContain('VALIDUNTIL: <span class="strong">07/01/2027');
    expect(draft).not.toContain('PAY BY');
    for (const status of ['issued', 'accepted'] as const) {
      const html = render(invoice({ status }));
      expect(html).toContain('PAY BY 07/01/2027');
      expect(html).not.toContain('VALIDUNTIL');
    }
    for (const status of ['draft', 'issued'] as const) {
      expect(render(invoice({ status, showDueDate: false }))).not.toContain('07/01/2027');
    }
  });

  it('prints nothing about payment when paid in cash', () => {
    const cash = render(invoice({ paymentMethod: 'cash' }));
    expect(cash).not.toContain('PAYMENTMETHOD');
    expect(cash).not.toContain('IBAN AL00');
    const bank = render(invoice({ paymentMethod: 'bank' }));
    expect(bank).toContain('PAYMENTMETHOD');
    expect(bank).toContain('IBAN AL00');
  });

  it('translates the standard footer and keeps the clinic’s own', () => {
    const standard = invoice().clinicSnapshot.footerNote ?? '';
    expect(render(invoice(), { standardFooters: [standard] })).toContain('DISCLAIMER');
    const own = invoice({ clinicSnapshot: { ...invoice().clinicSnapshot, footerNote: 'Thank you!' } });
    expect(render(own, { standardFooters: [standard] })).toContain('Thank you!');
  });

  it('puts five teeth on a line', () => {
    const items = invoice().items.map((item) => ({ ...item, tooth: '11, 12, 13, 14, 15, 16' }));
    expect(render(invoice({ items }))).toContain('11, 12, 13, 14, 15<br>16');
  });
});
