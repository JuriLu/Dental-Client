import { formatDate, formatMoney } from '@/lib/i18n/format';
import { inRows, parseTeeth } from '@/lib/teeth/tooth';
import type { Invoice, Language } from '@/types/api';

/** Every word printed on the PDF, in the invoice's language (built by `useInvoicePdf`). */
export type InvoicePdfLabels = {
  title: string;
  number: string;
  issueDate: string;
  validUntil: string;
  /** The formal payment deadline sentence, with `%DATE%` where the date goes. */
  paymentDue: string;
  billTo: string;
  patientCode: string;
  phone: string;
  email: string;
  idNumber: string;
  taxId: string;
  description: string;
  tooth: string;
  qty: string;
  unitPrice: string;
  discount: string;
  amount: string;
  subtotal: string;
  discountTotal: string;
  total: string;
  /** "All amounts in EUR." */
  amountsIn: string;
  notes: string;
  paymentMethod: string;
  bankTransfer: string;
  bankDetails: string;
  dentist: string;
  licenseNo: string;
  signature: string;
  /** The standard "not a fiscal document" footer. */
  disclaimer: string;
};

export type InvoiceContentOptions = {
  labels: InvoicePdfLabels;
  language: Language;
  /** The user's date pattern, e.g. `dd/MM/yyyy`. */
  dateFormat: string;
  /** The standard footer in every language: a clinic footer equal to one of these is printed translated. */
  standardFooters?: readonly string[];
};

export type LabelledText = { label: string; value: string };

export type InvoiceColumn = { label: string; align: 'left' | 'right'; kind: 'index' | 'text' | 'amount' };

/** What the pro-forma says, already worded and formatted. The HTML and pdfmake renderers only lay it out. */
export type InvoiceContent = {
  language: Language;
  title: string;
  number: string;
  numberLine: string;
  /** Under the number: issue date and, for a draft, "valid until". */
  dates: LabelledText[];
  /** For issued and accepted pro-formas: the last day to pay. */
  dueSentence: string | null;
  clinic: { name: string; logoUrl: string | null; lines: string[] };
  patient: { heading: string; name: string; details: LabelledText[]; address: string | null };
  dentist: { heading: string; name: string; details: LabelledText[] };
  columns: InvoiceColumn[];
  rows: string[][];
  subtotals: LabelledText[];
  total: LabelledText;
  amountsIn: string;
  notes: LabelledText | null;
  /** Null when the pro-forma is paid in cash: nothing about payment is printed. */
  payment: { method: LabelledText; bank: LabelledText | null } | null;
  signature: { imageUrl: string | null; caption: string };
  footer: string | null;
};

/** Only data URLs and web addresses are used as images, so nothing else can be injected. */
function imageUrl(url: string | null): string | null {
  return url && /^(data:image\/[\w+.-]+;base64,[\w+/=]+|https?:\/\/[^\s"'<>]+)$/.test(url) ? url : null;
}

/** The rows with a value. */
function filled(rows: readonly [string, string | null | undefined][]): LabelledText[] {
  return rows.flatMap(([label, value]) => (value ? [{ label, value }] : []));
}

/**
 * The content of the pro-forma. Uses only the invoice's own data (its lines and frozen snapshots), so an old invoice
 * prints the same numbers and clinic details however prices and settings changed since.
 */
export function invoiceContent(invoice: Invoice, options: InvoiceContentOptions): InvoiceContent {
  const { labels: l, language, dateFormat, standardFooters = [] } = options;
  const money = (amount: number): string => formatMoney(amount, invoice.currency, language);
  const date = (value: string): string => formatDate(`${value}T00:00:00`, dateFormat, language);
  const clinic = invoice.clinicSnapshot;
  const patient = invoice.patientSnapshot;
  const showTooth = invoice.items.some((item) => item.tooth);
  const showDiscount = invoice.items.some((item) => item.discount > 0);
  const draft = invoice.status === 'draft';

  const columns: InvoiceColumn[] = [
    { label: '#', align: 'right', kind: 'index' },
    { label: l.description, align: 'left', kind: 'text' },
    ...(showTooth ? [{ label: l.tooth, align: 'left', kind: 'text' } as const] : []),
    { label: l.qty, align: 'right', kind: 'amount' },
    { label: l.unitPrice, align: 'right', kind: 'amount' },
    ...(showDiscount ? [{ label: l.discount, align: 'right', kind: 'amount' } as const] : []),
    { label: l.amount, align: 'right', kind: 'amount' },
  ];

  const rows = invoice.items.map((item, index) => [
    String(index + 1),
    item.description,
    ...(showTooth ? [inRows(parseTeeth(item.tooth ?? '')).map((row) => row.join(', ')).join('\n')] : []),
    String(item.qty),
    money(item.unitPrice),
    ...(showDiscount ? [item.discount > 0 ? `−${money(item.discount)}` : ''] : []),
    money(item.lineTotal),
  ]);

  const footerNote = clinic.footerNote?.trim() ?? '';

  return {
    language,
    title: l.title,
    number: invoice.number,
    numberLine: `${l.number} ${invoice.number}`,
    dates: [
      { label: l.issueDate, value: date(invoice.issueDate) },
      ...(draft && invoice.showDueDate ? [{ label: l.validUntil, value: date(invoice.validUntil) }] : []),
    ],
    dueSentence: !draft && invoice.showDueDate ? l.paymentDue.replace('%DATE%', date(invoice.validUntil)) : null,
    clinic: {
      name: clinic.name,
      logoUrl: imageUrl(clinic.logoUrl),
      lines: [
        [clinic.address, clinic.city, clinic.country].filter(Boolean).join(', '),
        [clinic.phone, clinic.email].filter(Boolean).join(' · '),
        clinic.taxId ? `${l.taxId}: ${clinic.taxId}` : '',
      ].filter(Boolean),
    },
    patient: {
      heading: l.billTo,
      name: `${patient.firstName} ${patient.lastName}`,
      details: filled([
        [l.patientCode, patient.code],
        [l.phone, patient.phone],
        [l.email, patient.email],
        [l.idNumber, patient.idNumber],
      ]),
      address: [patient.address, patient.city].filter(Boolean).join(', ') || null,
    },
    dentist: { heading: l.dentist, name: clinic.dentistName, details: filled([[l.licenseNo, clinic.dentistLicenseNo]]) },
    columns,
    rows,
    subtotals: [
      { label: l.subtotal, value: money(invoice.subtotal) },
      ...(invoice.discountTotal > 0 ? [{ label: l.discountTotal, value: `−${money(invoice.discountTotal)}` }] : []),
    ],
    total: { label: l.total, value: money(invoice.total) },
    amountsIn: l.amountsIn,
    notes: invoice.notes ? { label: l.notes, value: invoice.notes } : null,
    payment:
      invoice.paymentMethod === 'bank'
        ? {
            method: { label: l.paymentMethod, value: l.bankTransfer },
            bank: clinic.bankDetails ? { label: l.bankDetails, value: clinic.bankDetails } : null,
          }
        : null,
    signature: { imageUrl: imageUrl(clinic.dentistSignatureUrl), caption: `${l.signature} · ${clinic.dentistName}` },
    footer: footerNote ? (standardFooters.includes(footerNote) ? l.disclaimer : footerNote) : null,
  };
}
