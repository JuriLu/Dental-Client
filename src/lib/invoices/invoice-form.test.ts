import { describe, expect, it } from 'vitest';

import { invoice, messages, patientSummary, service } from '@/test/fixtures';

import {
  addDaysToApiDate,
  createInvoiceSchema,
  discountSource,
  duplicateFormValues,
  formTotals,
  freeLine,
  invoiceToFormValues,
  linesFromReasons,
  newInvoiceFormValues,
  renameLines,
  repriceLines,
  serviceLine,
  unitDiscount,
  wholePercent,
  type InvoiceFormValues,
  type InvoiceLineValues,
} from './invoice-form';

const DMY = 'dd/MM/yyyy';
const filling = service({ id: 's1', name: 'Filling', prices: { ALL: 5000, EUR: 45.5 }, translations: { en: null, it: 'Otturazione', sq: null } });
const cleaning = service({ id: 's2', name: 'Cleaning', prices: { ALL: 3000, EUR: 30 } });

function line(overrides: Partial<InvoiceLineValues>): InvoiceLineValues {
  return { ...freeLine(), description: 'Line', unitPrice: '1000', ...overrides };
}

function values(overrides: Partial<InvoiceFormValues> = {}): InvoiceFormValues {
  return {
    patient: patientSummary,
    currency: 'ALL',
    issueDate: '13/12/2026',
    validUntil: '12/01/2027',
    status: 'issued',
    notes: '',
    language: 'en',
    paidInCash: true,
    showDueDate: true,
    lines: [line({})],
    ...overrides,
  };
}

const schema = createInvoiceSchema(messages, DMY);

function errorsOf(v: InvoiceFormValues): Record<string, string> {
  const result = schema.safeParse(v);
  if (result.success) return {};
  return Object.fromEntries(result.error.issues.map((issue) => [issue.path.join('.'), issue.message]));
}

describe('invoice lines', () => {
  it('takes a service’s name in the UI language and its price in the invoice currency', () => {
    expect(serviceLine(filling, 'EUR', 'it')).toMatchObject({
      serviceId: 's1',
      description: 'Otturazione',
      qty: '1',
      unitPrice: '45.5',
      discount: '0',
    });
    expect(serviceLine(filling, 'ALL', 'en').description).toBe('Filling');
  });

  it('gives every line its own key', () => {
    expect(freeLine().key).not.toBe(freeLine().key);
  });

  it('never carries an amount from one currency into another', () => {
    const fromList = serviceLine(filling, 'ALL', 'en');
    const typed = { ...serviceLine(cleaning, 'ALL', 'en'), unitPrice: '2500', discount: '500' };
    const free = line({ unitPrice: '700' });
    const euro = repriceLines([fromList, typed, free], [filling, cleaning], 'ALL', 'EUR');
    expect(euro.map((l) => [l.unitPrice, l.discount])).toEqual([['45.5', '0'], ['30', '0'], ['', '0']]);
    // Switching back restores what was there.
    const lek = repriceLines(euro, [filling, cleaning], 'EUR', 'ALL');
    expect(lek.map((l) => [l.unitPrice, l.discount])).toEqual([['5000', '0'], ['2500', '500'], ['700', '0']]);
  });

  it('empties the price of a line whose service was deleted', () => {
    const orphan = serviceLine(filling, 'ALL', 'en');
    expect(repriceLines([orphan], [], 'ALL', 'EUR')[0]?.unitPrice).toBe('');
  });

  it('renames price-list lines with the language, keeping typed text', () => {
    const lines = [serviceLine(filling, 'ALL', 'en'), line({ description: 'My own text' })];
    expect(renameLines(lines, [filling], 'it').map((l) => l.description)).toEqual(['Otturazione', 'My own text']);
  });

  it('turns an appointment’s price-list reasons into lines, skipping free text', () => {
    const lines = linesFromReasons(
      [
        { serviceId: 's2', label: 'Cleaning' },
        { serviceId: null, label: 'Check-up' },
        { serviceId: 'gone', label: 'Deleted service' },
      ],
      [filling, cleaning],
      'ALL',
      'en',
    );
    expect(lines.map((l) => [l.description, l.unitPrice])).toEqual([['Cleaning', '3000']]);
  });

  it('totals the lines live, counting what is not a number yet as 0', () => {
    const lines = [line({ qty: '2', unitPrice: '12,50', discount: '5' }), line({ unitPrice: 'abc' })];
    expect(formTotals(lines, 'EUR')).toEqual({ subtotal: 25, discountTotal: 10, total: 15 });
  });

  it('works out the discount field the owner did not fill in', () => {
    const none = line({ unitPrice: '4000' });
    expect(discountSource(none)).toBeNull();
    const amount = line({ unitPrice: '4000', discount: '1333' });
    expect([discountSource(amount), wholePercent(amount, 'ALL')]).toEqual(['amount', 33]);
    const percent = line({ unitPrice: '1533', discountPercent: '15' });
    expect([discountSource(percent), unitDiscount(percent, 'ALL')]).toEqual(['percent', 230]);
    expect(unitDiscount(line({ unitPrice: '12,50', discountPercent: '12,5' }), 'EUR')).toBe(1.56);
    expect(discountSource(line({ discountPercent: 'x' }))).toBe('percent');
    expect(wholePercent(line({ unitPrice: '', discount: '5' }), 'ALL')).toBe(0);
  });
});

describe('invoice form values', () => {
  it('starts a new pro-forma today, valid for the clinic’s period', () => {
    expect(newInvoiceFormValues({ dateFormat: DMY, today: '2026-12-13', validityDays: 30, currency: 'EUR', language: 'it' })).toEqual({
      language: 'it',
      paidInCash: true,
      showDueDate: false,
      patient: null,
      currency: 'EUR',
      issueDate: '13/12/2026',
      validUntil: '12/01/2027',
      status: 'issued',
      notes: '',
      lines: [],
    });
  });

  it('adds days across month and year ends', () => {
    expect(addDaysToApiDate('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDaysToApiDate('2026-03-01', -1)).toBe('2026-02-28');
  });

  it('loads a saved invoice with its own prices and PDF options', () => {
    const v = invoiceToFormValues(invoice(), DMY, 'sq');
    expect(v).toMatchObject({ language: 'sq', paidInCash: false, showDueDate: true });
    expect(invoiceToFormValues(invoice({ language: 'it', paymentMethod: 'cash' }), DMY, 'sq')).toMatchObject({ language: 'it', paidInCash: true });
    expect(v.patient).toMatchObject({ id: 'p1', code: 'P-0001', firstName: 'Ana', lastName: 'Berisha' });
    expect(v.issueDate).toBe('08/12/2026');
    expect(v.lines.map((l) => [l.description, l.tooth, l.unitPrice, l.discount])).toEqual([
      ['Root canal treatment', '36', '15000', '1500'],
      ['Zirconia crown', '36', '30000', '0'],
    ]);
  });

  it('duplicates an invoice with today’s dates and the original lines', () => {
    const v = duplicateFormValues(invoice({ currency: 'EUR' }), { dateFormat: DMY, today: '2026-12-13', validityDays: 10, language: 'en' });
    expect(v).toMatchObject({ currency: 'EUR', issueDate: '13/12/2026', validUntil: '23/12/2026', status: 'issued', notes: 'Treatment in two sessions.' });
    expect(v.lines).toHaveLength(2);
  });
});

describe('createInvoiceSchema', () => {
  it('produces the API body, with numbers parsed and empty texts as null', () => {
    const result = schema.parse(
      values({
        currency: 'EUR',
        notes: '  ',
        lines: [line({ serviceId: 's1', description: ' Filling ', tooth: ' 36 ', qty: '2', unitPrice: '45,50', discount: '1.5' })],
      }),
    );
    expect(result).toEqual({
      patientId: 'p1',
      currency: 'EUR',
      issueDate: '2026-12-13',
      validUntil: '2027-01-12',
      status: 'issued',
      notes: null,
      language: 'en',
      paymentMethod: 'cash',
      showDueDate: true,
      items: [{ serviceId: 's1', description: 'Filling', tooth: '36', qty: 2, unitPrice: 45.5, discount: 1.5 }],
    });
  });

  it('sends a percentage as the amount it comes to', () => {
    const item = schema.parse(values({ currency: 'ALL', lines: [line({ qty: '2', unitPrice: '4000', discountPercent: '50' })] })).items[0];
    expect(item).toEqual(expect.objectContaining({ qty: 2, unitPrice: 4000, discount: 2000 }));
    expect(item).not.toHaveProperty('discountPercent');
  });

  it('treats an empty discount as none', () => {
    expect(schema.parse(values({ lines: [line({ discount: '' })] })).items[0]?.discount).toBe(0);
  });

  it('asks for a patient and at least one line', () => {
    expect(errorsOf(values({ patient: null, lines: [] }))).toEqual({ patient: 'required', lines: 'noLines' });
  });

  it('keeps the payment and date choices', () => {
    expect(schema.parse(values({ paidInCash: false, showDueDate: false }))).toMatchObject({ paymentMethod: 'bank', showDueDate: false });
  });

  it('checks each line', () => {
    expect(errorsOf(values({ lines: [line({ description: ' ', qty: '0', unitPrice: '', tooth: 'x'.repeat(251) })] }))).toEqual({
      'lines.0.description': 'required',
      'lines.0.tooth': 'max 250',
      'lines.0.qty': 'positive',
      'lines.0.unitPrice': 'required',
    });
  });

  it('wants whole lek but allows euro cents', () => {
    expect(errorsOf(values({ lines: [line({ unitPrice: '10.5' })] }))).toEqual({ 'lines.0.unitPrice': 'wholeNumber' });
    expect(errorsOf(values({ currency: 'EUR', lines: [line({ unitPrice: '10.5' })] }))).toEqual({});
    expect(errorsOf(values({ lines: [line({ qty: 'two' })] }))).toEqual({ 'lines.0.qty': 'number' });
  });

  it('refuses a discount larger than the unit price', () => {
    expect(errorsOf(values({ lines: [line({ qty: '2', unitPrice: '100', discount: '101' })] }))).toEqual({
      'lines.0.discount': 'discountTooHigh',
    });
    expect(errorsOf(values({ lines: [line({ qty: '2', unitPrice: '100', discount: '100' })] }))).toEqual({});
    expect(errorsOf(values({ lines: [line({ unitPrice: '100', discountPercent: '101' })] }))).toEqual({
      'lines.0.discountPercent': 'discountTooHigh',
    });
    expect(errorsOf(values({ lines: [line({ unitPrice: '100', discountPercent: 'x' })] }))).toHaveProperty(['lines.0.discountPercent']);
  });

  it('checks the dates, in the user’s format, valid-until not before the issue date', () => {
    expect(errorsOf(values({ issueDate: '', validUntil: '2026-12-01' }))).toEqual({
      issueDate: 'required',
      validUntil: 'anyDate DD/MM/YYYY',
    });
    expect(errorsOf(values({ issueDate: '13/12/2026', validUntil: '12/12/2026' }))).toEqual({ validUntil: 'validUntil' });
    expect(errorsOf(values({ validUntil: '13/12/2026' }))).toEqual({});
  });
});
