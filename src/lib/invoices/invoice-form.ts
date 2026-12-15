import { addDays } from 'date-fns/addDays';
import { format } from 'date-fns/format';
import { z } from 'zod';

import { formatDateInput, parseDateInput } from '@/lib/i18n/date-input';
import { PRICE_DECIMALS } from '@/lib/services/service-form';
import { serviceName } from '@/lib/services/service-name';
import { numberToText, parseDecimal } from '@/lib/validation/fields';
import type { ValidationMessages } from '@/lib/validation/messages';
import {
  INVOICE_STATUSES,
  type AppointmentReason,
  type Currency,
  type Invoice,
  type InvoiceInput,
  type InvoiceStatus,
  type Language,
  type PatientSummary,
  type Service,
} from '@/types/api';

import { localizedDescription } from './line-names';
import { invoiceTotals, type InvoiceTotals, type LineAmounts } from './invoice-totals';

/** One line as the builder edits it: numbers are the text typed. */
export type InvoiceLineValues = {
  /** Stable React key; not sent. */
  key: string;
  serviceId: string | null;
  description: string;
  tooth: string;
  qty: string;
  unitPrice: string;
  /** Off one unit, in the invoice currency. Ignored while `discountPercent` is filled in. */
  discount: string;
  /** Off one unit, as a percentage. Not sent: the amount it comes to is. */
  discountPercent: string;
  /** What the line cost in a currency it was switched away from, so switching back restores it. */
  priced?: Partial<Record<Currency, LinePrice>>;
};

export type LinePrice = Pick<InvoiceLineValues, 'unitPrice' | 'discount' | 'discountPercent'>;

export type InvoiceFormValues = {
  patient: PatientSummary | null;
  currency: Currency;
  /** In the user's date format. */
  issueDate: string;
  validUntil: string;
  status: InvoiceStatus;
  notes: string;
  /** Of the PDF and the treatment names. */
  language: Language;
  paidInCash: boolean;
  showDueDate: boolean;
  lines: InvoiceLineValues[];
};

const QTY_DECIMALS = 2;
const PERCENT_DECIMALS = 2;
const TOOTH_MAX = 250; // room for every tooth

let nextKey = 0;
function lineKey(): string {
  nextKey += 1;
  return `line-${nextKey}`;
}

/** An empty free-text line (quantity 1). */
export function freeLine(): InvoiceLineValues {
  return { key: lineKey(), serviceId: null, description: '', tooth: '', qty: '1', unitPrice: '', discount: '0', discountPercent: '' };
}

/** A line for `service`, named in `language` and priced in `currency`. */
export function serviceLine(service: Service, currency: Currency, language: Language): InvoiceLineValues {
  return {
    ...freeLine(),
    serviceId: service.id,
    description: serviceName(service, language),
    unitPrice: numberToText(service.prices[currency]),
  };
}

/**
 * The lines after changing the currency. An amount in one currency is never carried into another: a line gets what it
 * cost in that currency before, else the price-list price of its service (with no discount), else an empty price for
 * the owner to fill in.
 */
export function repriceLines(
  lines: readonly InvoiceLineValues[],
  services: readonly Service[],
  from: Currency,
  to: Currency,
): InvoiceLineValues[] {
  if (from === to) return [...lines];
  const byId = new Map(services.map((s) => [s.id, s]));
  return lines.map((line) => {
    const service = line.serviceId ? byId.get(line.serviceId) : undefined;
    const price = line.priced?.[to] ?? { unitPrice: service ? numberToText(service.prices[to]) : '', discount: '0', discountPercent: '' };
    const { unitPrice, discount, discountPercent } = line;
    return { ...line, ...price, priced: { ...line.priced, [from]: { unitPrice, discount, discountPercent } } };
  });
}

/** The lines with their price-list names in `language`; text the owner wrote is kept. */
export function renameLines(
  lines: readonly InvoiceLineValues[],
  services: readonly Service[],
  language: Language,
): InvoiceLineValues[] {
  return lines.map((line) => ({ ...line, description: localizedDescription(line, services, language) }));
}

/** Lines for the price-list services among an appointment's reasons (free-text reasons have no price to take). */
export function linesFromReasons(
  reasons: readonly AppointmentReason[],
  services: readonly Service[],
  currency: Currency,
  language: Language,
): InvoiceLineValues[] {
  const byId = new Map(services.map((s) => [s.id, s]));
  return reasons.flatMap((reason) => {
    const service = reason.serviceId ? byId.get(reason.serviceId) : undefined;
    return service ? [serviceLine(service, currency, language)] : [];
  });
}

/** The discount field the owner filled in; the other one only shows what it comes to. `null` while there is no discount. */
export type DiscountSource = 'amount' | 'percent' | null;

type DiscountFields = Pick<InvoiceLineValues, 'discount' | 'discountPercent'>;

/** Text that is not a number counts as filled in, so its field stays open for correcting. */
export function discountSource({ discount, discountPercent }: DiscountFields): DiscountSource {
  const filledIn = (text: string): boolean => text.trim() !== '' && parseDecimal(text, PERCENT_DECIMALS) !== 0;
  if (filledIn(discountPercent)) return 'percent';
  return filledIn(discount) ? 'amount' : null;
}

/** What one unit is discounted by, in the currency; anything not (yet) a valid number counts as 0. */
export function unitDiscount(line: LinePrice, currency: Currency): number {
  const decimals = PRICE_DECIMALS[currency];
  if (discountSource(line) !== 'percent') return parseDecimal(line.discount || '0', decimals) ?? 0;
  const percent = parseDecimal(line.discountPercent, PERCENT_DECIMALS) ?? 0;
  const price = parseDecimal(line.unitPrice, decimals) ?? 0;
  const scale = 10 ** decimals;
  return Math.round((price * percent * scale) / 100) / scale;
}

/** The line's discount as a whole percentage of its unit price. */
export function wholePercent(line: LinePrice, currency: Currency): number {
  const price = parseDecimal(line.unitPrice, PRICE_DECIMALS[currency]) ?? 0;
  return price > 0 ? Math.round((unitDiscount(line, currency) / price) * 100) : 0;
}

/** A line's numbers, with anything not (yet) a valid number counted as 0. For the live totals. */
export function lineAmounts(line: LinePrice & Pick<InvoiceLineValues, 'qty'>, currency: Currency): LineAmounts {
  return {
    qty: parseDecimal(line.qty, QTY_DECIMALS) ?? 0,
    unitPrice: parseDecimal(line.unitPrice, PRICE_DECIMALS[currency]) ?? 0,
    discount: unitDiscount(line, currency),
  };
}

/** Live totals of the builder. */
export function formTotals(lines: readonly InvoiceLineValues[], currency: Currency): InvoiceTotals {
  return invoiceTotals(lines.map((line) => lineAmounts(line, currency)));
}

/** `yyyy-MM-dd` plus `days`. */
export function addDaysToApiDate(apiDate: string, days: number): string {
  const [year = 2000, month = 1, day = 1] = apiDate.split('-').map(Number);
  return format(addDays(new Date(year, month - 1, day), days), 'yyyy-MM-dd');
}

/** The patient an invoice belongs to, as the picker shows it (from the invoice's frozen copy). */
export function invoicePatient(invoice: Pick<Invoice, 'patientId' | 'patientSnapshot'>): PatientSummary {
  const { code, firstName, lastName, phone } = invoice.patientSnapshot;
  return { id: invoice.patientId, code, firstName, lastName, phone, photoUrl: null, allergies: { has: false, details: null } };
}

function savedLines(invoice: Invoice): InvoiceLineValues[] {
  return invoice.items.map((item) => ({
    key: lineKey(),
    serviceId: item.serviceId,
    description: item.description,
    tooth: item.tooth ?? '',
    qty: numberToText(item.qty),
    unitPrice: numberToText(item.unitPrice),
    discount: numberToText(item.discount),
    discountPercent: '',
  }));
}

type NewInvoiceDefaults = {
  dateFormat: string;
  /** `yyyy-MM-dd` */
  today: string;
  validityDays: number;
  currency: Currency;
  language: Language;
  patient?: PatientSummary | null;
  lines?: InvoiceLineValues[];
  notes?: string | null;
};

/** A new pro-forma dated today, valid for the clinic's validity period. */
export function newInvoiceFormValues(defaults: NewInvoiceDefaults): InvoiceFormValues {
  return {
    patient: defaults.patient ?? null,
    currency: defaults.currency,
    issueDate: formatDateInput(defaults.today, defaults.dateFormat),
    validUntil: formatDateInput(addDaysToApiDate(defaults.today, defaults.validityDays), defaults.dateFormat),
    status: 'issued',
    notes: defaults.notes ?? '',
    language: defaults.language,
    paidInCash: true,
    showDueDate: false,
    lines: defaults.lines ?? [],
  };
}

/** Form values for editing `invoice` as it was saved; `appLanguage` is used when it has none of its own. */
export function invoiceToFormValues(invoice: Invoice, dateFormat: string, appLanguage: Language): InvoiceFormValues {
  return {
    patient: invoicePatient(invoice),
    currency: invoice.currency,
    issueDate: formatDateInput(invoice.issueDate, dateFormat),
    validUntil: formatDateInput(invoice.validUntil, dateFormat),
    status: invoice.status,
    notes: invoice.notes ?? '',
    language: invoice.language ?? appLanguage,
    paidInCash: invoice.paymentMethod !== 'bank',
    showDueDate: invoice.showDueDate ?? false,
    lines: savedLines(invoice),
  };
}

/** A copy of `invoice` as a new pro-forma: same patient, currency, lines, notes and PDF options; new dates and number. */
export function duplicateFormValues(invoice: Invoice, defaults: Omit<NewInvoiceDefaults, 'currency' | 'patient' | 'lines' | 'notes'>): InvoiceFormValues {
  const values = newInvoiceFormValues({
    ...defaults,
    language: invoice.language ?? defaults.language,
    currency: invoice.currency,
    patient: invoicePatient(invoice),
    lines: savedLines(invoice),
    notes: invoice.notes,
  });
  return { ...values, paidInCash: invoice.paymentMethod !== 'bank', showDueDate: invoice.showDueDate ?? false };
}

/** Validates the builder and turns it into the `POST/PUT /invoices` body. */
export function createInvoiceSchema(m: ValidationMessages, dateFormat: string): z.ZodType<InvoiceInput, InvoiceFormValues> {
  const text = z.string().trim();
  const line = z.object({
    key: z.string(),
    serviceId: z.string().nullable(),
    description: text,
    tooth: text,
    qty: text,
    unitPrice: text,
    discount: text,
    discountPercent: text,
    priced: z.custom<InvoiceLineValues['priced']>().optional(),
  });
  return z
    .object({
      patient: z.custom<PatientSummary | null>(),
      currency: z.enum(['ALL', 'EUR']),
      issueDate: text,
      validUntil: text,
      status: z.enum(INVOICE_STATUSES),
      notes: text,
      language: z.enum(['en', 'it', 'sq']),
      paidInCash: z.boolean(),
      showDueDate: z.boolean(),
      lines: z.array(line),
    })
    .superRefine((v, ctx) => {
      const issue = (path: (string | number)[], message: string): void => {
        ctx.addIssue({ code: 'custom', path, message });
      };
      if (!v.patient) issue(['patient'], m.required);

      const shown = dateFormat.toUpperCase();
      const issued = parseDateInput(v.issueDate, dateFormat);
      const valid = parseDateInput(v.validUntil, dateFormat);
      if (!issued) issue(['issueDate'], v.issueDate ? m.anyDate(shown) : m.required);
      if (!valid) issue(['validUntil'], v.validUntil ? m.anyDate(shown) : m.required);
      if (issued && valid && valid < issued) issue(['validUntil'], m.validUntil);

      if (v.lines.length === 0) issue(['lines'], m.noLines);
      const decimals = PRICE_DECIMALS[v.currency];
      v.lines.forEach((l, i) => {
        if (!l.description) issue(['lines', i, 'description'], m.required);
        if (l.tooth.length > TOOTH_MAX) issue(['lines', i, 'tooth'], m.max(TOOTH_MAX));
        const qty = parseDecimal(l.qty, QTY_DECIMALS);
        if (!l.qty) issue(['lines', i, 'qty'], m.required);
        else if (qty === null) issue(['lines', i, 'qty'], m.number);
        else if (qty <= 0) issue(['lines', i, 'qty'], m.positive);
        const price = parseDecimal(l.unitPrice, decimals);
        if (!l.unitPrice) issue(['lines', i, 'unitPrice'], m.required);
        else if (price === null) issue(['lines', i, 'unitPrice'], decimals === 0 ? m.wholeNumber : m.number);
        if (discountSource(l) === 'percent') {
          const percent = parseDecimal(l.discountPercent, PERCENT_DECIMALS);
          if (percent === null) issue(['lines', i, 'discountPercent'], m.number);
          else if (percent > 100) issue(['lines', i, 'discountPercent'], m.discountTooHigh);
          return;
        }
        const discount = parseDecimal(l.discount || '0', decimals);
        if (discount === null) issue(['lines', i, 'discount'], decimals === 0 ? m.wholeNumber : m.number);
        else if (price !== null && discount > price) issue(['lines', i, 'discount'], m.discountTooHigh);
      });
    })
    .transform((v): InvoiceInput => {
      // Valid here: superRefine stopped anything else.
      return {
        patientId: v.patient?.id ?? '',
        currency: v.currency,
        issueDate: parseDateInput(v.issueDate, dateFormat) ?? '',
        validUntil: parseDateInput(v.validUntil, dateFormat) ?? '',
        status: v.status,
        notes: v.notes || null,
        language: v.language,
        paymentMethod: v.paidInCash ? 'cash' : 'bank',
        showDueDate: v.showDueDate,
        items: v.lines.map((l) => ({
          serviceId: l.serviceId,
          description: l.description,
          tooth: l.tooth || null,
          ...lineAmounts(l, v.currency),
        })),
      };
    }) as unknown as z.ZodType<InvoiceInput, InvoiceFormValues>; // zod infers `patient` too loosely through z.custom
}
