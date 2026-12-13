import { useTranslation } from 'react-i18next';

import { useServices } from '@/hooks/use-services';
import { LANGUAGES } from '@/lib/i18n';
import { useFormatters } from '@/lib/i18n/use-formatters';
import { invoiceFileName } from '@/lib/invoices/invoice-status';
import { localizedDescription } from '@/lib/invoices/line-names';
import { invoiceContent, type InvoiceContent, type InvoicePdfLabels } from '@/lib/pdf/invoice-content';
import { invoiceDefinition } from '@/lib/pdf/invoice-definition';
import { invoiceHtml } from '@/lib/pdf/invoice-html';
import { pdfExporter } from '@/lib/pdf/pdf-exporter';
import type { PdfDocument } from '@/lib/pdf/pdf-exporter.types';
import type { Invoice, Service } from '@/types/api';

export type InvoicePdf = {
  /** What `send` does on this platform: the share sheet (Android) or a file download (web). */
  sendKind: 'share' | 'download';
  preview: (invoice: Invoice) => Promise<void>;
  send: (invoice: Invoice) => Promise<void>;
};

/**
 * The pro-forma as a PDF, written in the invoice's own language (the app's when it has none). Failures are thrown for
 * the screen to report.
 */
export function useInvoicePdf(): InvoicePdf {
  const { i18n } = useTranslation();
  const { language: appLanguage, dateFormat } = useFormatters();
  const services = useServices();

  function content(invoice: Invoice, priceList: readonly Service[]): InvoiceContent {
    const language = invoice.language ?? appLanguage;
    const t = i18n.getFixedT(language);
    const labels: InvoicePdfLabels = {
      title: t('pdf.title'),
      number: t('pdf.number'),
      issueDate: t('pdf.issueDate'),
      validUntil: t('pdf.validUntil'),
      paymentDue: t('pdf.paymentDue', { date: '%DATE%' }),
      billTo: t('pdf.billTo'),
      patientCode: t('pdf.patientCode'),
      phone: t('pdf.phone'),
      email: t('pdf.email'),
      idNumber: t('pdf.idNumber'),
      taxId: t('pdf.taxId'),
      description: t('pdf.description'),
      tooth: t('pdf.tooth'),
      qty: t('pdf.qty'),
      unitPrice: t('pdf.unitPrice'),
      discount: t('pdf.discount'),
      amount: t('pdf.amount'),
      subtotal: t('pdf.subtotal'),
      discountTotal: t('pdf.discountTotal'),
      total: t('pdf.total'),
      amountsIn: t('pdf.amountsIn', { currency: invoice.currency }),
      notes: t('pdf.notes'),
      paymentMethod: t('pdf.paymentMethod'),
      bankTransfer: t('pdf.bankTransfer'),
      bankDetails: t('pdf.bankDetails'),
      dentist: t('pdf.dentist'),
      licenseNo: t('pdf.licenseNo'),
      signature: t('pdf.signature'),
      disclaimer: t('pdf.disclaimer'),
    };
    const items = invoice.items.map((item) => ({ ...item, description: localizedDescription(item, priceList, language) }));
    const standardFooters = LANGUAGES.map((l): string => i18n.getFixedT(l)('pdf.disclaimer'));
    return invoiceContent({ ...invoice, items }, { labels, language, dateFormat, standardFooters });
  }

  async function document(invoice: Invoice): Promise<PdfDocument> {
    // The price list translates the treatment names; wait for it rather than print them untranslated.
    const priceList = services.data ?? (await services.refetch()).data ?? [];
    return {
      html: () => invoiceHtml(content(invoice, priceList)),
      definition: () => invoiceDefinition(content(invoice, priceList)),
      fileName: invoiceFileName(invoice.number),
      dialogTitle: invoice.number,
    };
  }

  return {
    sendKind: pdfExporter.sendKind,
    // With the price list already loaded nothing is awaited before the exporter, so a preview tab may still be opened.
    preview: async (invoice) => pdfExporter.preview(await document(invoice)),
    send: async (invoice) => pdfExporter.send(await document(invoice)),
  };
}
