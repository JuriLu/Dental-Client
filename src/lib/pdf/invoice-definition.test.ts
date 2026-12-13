import { describe, expect, it } from 'vitest';

import { invoice } from '@/test/fixtures';

import { invoiceContent, type InvoicePdfLabels } from './invoice-content';
import { invoiceDefinition } from './invoice-definition';

const labels = new Proxy({} as InvoicePdfLabels, { get: (_target, key) => String(key) });
const text = (value: Parameters<typeof invoiceContent>[0]): string =>
  JSON.stringify(invoiceDefinition(invoiceContent(value, { labels, language: 'en', dateFormat: 'dd/MM/yyyy' })));

describe('invoiceDefinition', () => {
  it('describes an A4 document with the number, lines and totals', () => {
    const definition = text(invoice());
    expect(definition).toContain('"pageSize":"A4"');
    expect(definition).toContain('PF-2026-0001');
    expect(definition).toContain('Zirconia crown');
    expect(definition).toContain('IBAN AL00');
  });

  it('embeds only PNG and JPEG images', () => {
    const withImages = (url: string): string =>
      text(invoice({ clinicSnapshot: { ...invoice().clinicSnapshot, logoUrl: url, dentistSignatureUrl: url } }));
    expect(withImages('data:image/png;base64,QUJD').match(/"image":/g)).toHaveLength(2);
    expect(withImages('data:image/webp;base64,QUJD')).not.toContain('"image":');
    expect(withImages('https://example.test/logo.png')).not.toContain('"image":');
  });

  it('leaves payment details out when paid in cash', () => {
    expect(text(invoice({ paymentMethod: 'cash' }))).not.toContain('IBAN AL00');
  });
});
