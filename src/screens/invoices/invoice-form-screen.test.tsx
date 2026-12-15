import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent, screen, waitFor } from '@testing-library/react-native';

import { api, NotFoundError } from '@/lib/api';
import { dayKey } from '@/lib/appointments/schedule';
import { addDaysToApiDate } from '@/lib/invoices/invoice-form';
import { formatDateInput } from '@/lib/i18n/date-input';
import { appointment, clinic, invoice, patient, service } from '@/test/fixtures';
import { t } from '@/test/i18n';
import { resetAuth, routerMock } from '@/test/mocks';
import { renderWithProviders, setWindowWidth } from '@/test/render';

import { EditInvoiceScreen, NewInvoiceScreen } from './invoice-form-screen';

jest.mock('expo-router', () => jest.requireActual('@/test/router-module'));
jest.mock('@/lib/auth/auth-context', () => jest.requireActual('@/test/auth-module'));

const filling = service({ id: 's1', name: 'Filling', prices: { ALL: 5000, EUR: 45 } });
const cleaning = service({ id: 's2', name: 'Cleaning', prices: { ALL: 3000, EUR: 30 } });

beforeEach(() => {
  resetAuth();
  setWindowWidth(1280);
  jest.spyOn(api.clinic, 'get').mockResolvedValue({ ...clinic, defaultCurrency: 'ALL', invoice: { ...clinic.invoice, validityDays: 30 } });
  jest.spyOn(api.services, 'list').mockResolvedValue([filling, cleaning]);
  jest.spyOn(api.patients, 'get').mockResolvedValue(patient());
});

const field = (label: string): ReturnType<typeof screen.getByLabelText> => screen.getByLabelText(new RegExp(`^${label}`));
const fields = (label: string): ReturnType<typeof screen.getAllByLabelText> => screen.getAllByLabelText(new RegExp(`^${label}`));

async function addFromPriceList(name: string): Promise<void> {
  await fireEvent.press(screen.getByRole('button', { name: t('invoices.addFromPriceList') }));
  await fireEvent.press(await screen.findByRole('button', { name: new RegExp(`^${name},`) }));
  await fireEvent.press(screen.getByRole('button', { name: t('common.close') }));
}

describe('NewInvoiceScreen', () => {
  it('starts today for the chosen patient, in the clinic’s currency, valid for its period', async () => {
    await renderWithProviders(<NewInvoiceScreen patientId="p1" />);
    const today = dayKey(new Date());
    expect(await screen.findByDisplayValue(formatDateInput(today, 'dd/MM/yyyy'))).toBeOnTheScreen();
    expect(screen.getByDisplayValue(formatDateInput(addDaysToApiDate(today, 30), 'dd/MM/yyyy'))).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: /Ana Berisha$/ })).toBeOnTheScreen();
    expect(screen.getByRole('radio', { name: 'ALL' })).toBeChecked();
    expect(screen.getByText(t('invoices.linesEmpty'))).toBeOnTheScreen();
  });

  it('adds price-list lines in the invoice currency and re-prices them when it changes, restoring typed prices on the way back', async () => {
    await renderWithProviders(<NewInvoiceScreen patientId="p1" />);
    await screen.findByRole('button', { name: /Ana Berisha$/ });
    await addFromPriceList('Filling');
    await addFromPriceList('Cleaning');
    expect(fields(t('invoices.unitPrice')).map((input) => input.props.value)).toEqual(['5000', '3000']);

    await fireEvent.changeText(fields(t('invoices.unitPrice'))[1]!, '2500');
    await fireEvent.press(screen.getByRole('radio', { name: 'EUR' }));
    expect(fields(t('invoices.unitPrice')).map((input) => input.props.value)).toEqual(['45', '30']);
    await fireEvent.press(screen.getByRole('radio', { name: 'ALL' }));
    expect(fields(t('invoices.unitPrice')).map((input) => input.props.value)).toEqual(['5000', '2500']);
    expect(screen.getByLabelText(new RegExp(`^${t('invoices.grandTotal')}: `))).toBeOnTheScreen();
  });

  it('shows the totals as the lines change', async () => {
    await renderWithProviders(<NewInvoiceScreen patientId="p1" />);
    await screen.findByRole('button', { name: /Ana Berisha$/ });
    await addFromPriceList('Filling');
    await fireEvent.changeText(field(t('invoices.qty')), '2');
    await fireEvent.changeText(fields(`${t('invoices.discountField')} \\(`)[0]!, '1000');
    const total = screen.getByLabelText(new RegExp(`^${t('invoices.grandTotal')}: `));
    expect(total.props.accessibilityLabel.replace(/\D/g, '')).toBe('8000');
    const discounts = screen.getByLabelText(new RegExp(`^${t('invoices.discountTotal')}: `));
    expect(discounts.props.accessibilityLabel.replace(/\D/g, '')).toBe('2000');
  });

  it('takes the discount as an amount or a percentage, and shows the other one locked', async () => {
    await renderWithProviders(<NewInvoiceScreen patientId="p1" />);
    await screen.findByRole('button', { name: /Ana Berisha$/ });
    await addFromPriceList('Filling');
    const label = `${t('invoices.discountField')} \\(`;
    const discounts = (): { value: string; editable: boolean }[] =>
      fields(label).map((input) => ({ value: input.props.value, editable: input.props.editable }));
    const type = (index: number, text: string): Promise<void> => fireEvent.changeText(fields(label)[index]!, text);

    await type(1, '20');
    expect(discounts()).toEqual([{ value: '1000', editable: false }, { value: '20', editable: true }]);
    await type(1, '');
    expect(discounts()).toEqual([{ value: '0', editable: true }, { value: '', editable: true }]);
    await type(0, '1700');
    expect(discounts()).toEqual([{ value: '1700', editable: true }, { value: '34', editable: false }]);
  });

  it('asks for a patient and a line before saving, with a toast', async () => {
    const create = jest.spyOn(api.invoices, 'create');
    await renderWithProviders(<NewInvoiceScreen />);
    await fireEvent.press(await screen.findByRole('button', { name: t('common.save') }));
    expect(await screen.findByText(t('validation.noLines'))).toBeOnTheScreen();
    expect(screen.getByText(t('common.required'))).toBeOnTheScreen();
    expect(screen.getAllByText(t('common.fixErrors')).length).toBeGreaterThan(0);
    expect(create).not.toHaveBeenCalled();
  });

  it('creates the pro-forma, confirms it with its number and opens it', async () => {
    const create = jest.spyOn(api.invoices, 'create').mockResolvedValue(invoice({ id: 'i9', number: 'PF-2026-0009' }));
    await renderWithProviders(<NewInvoiceScreen patientId="p1" />);
    await screen.findByRole('button', { name: /Ana Berisha$/ });
    await fireEvent.press(screen.getByRole('button', { name: t('invoices.addFreeLine') }));
    await fireEvent.changeText(field(t('invoices.description')), 'Night guard');
    await fireEvent.changeText(field(t('invoices.addTooth')), '11-21 ');
    await fireEvent.changeText(field(t('invoices.unitPrice')), '8000');
    await fireEvent.changeText(field(t('invoices.notes')), 'Ready in a week.');
    await fireEvent.press(screen.getByRole('button', { name: t('common.save') }));

    await waitFor(() =>
      expect(create).toHaveBeenCalledWith(
        expect.objectContaining({
          patientId: 'p1',
          currency: 'ALL',
          status: 'issued',
          notes: 'Ready in a week.',
          language: 'en',
          paymentMethod: 'cash',
          showDueDate: false,
          items: [{ serviceId: null, description: 'Night guard', tooth: '11, 21', qty: 2, unitPrice: 8000, discount: 0 }],
        }),
      ),
    );
    expect(await screen.findByText(t('invoices.created', { number: 'PF-2026-0009' }))).toBeOnTheScreen();
    expect(routerMock.replace).toHaveBeenCalledWith({ pathname: '/invoices/[id]', params: { id: 'i9' } });
  });

  it('turns typed tooth numbers into named chips, five at a time, and removes them', async () => {
    await renderWithProviders(<NewInvoiceScreen patientId="p1" />);
    await screen.findByRole('button', { name: /Ana Berisha$/ });
    await addFromPriceList('Filling');
    const teeth = (): ReturnType<typeof field> => field(t('invoices.addTooth'));
    await fireEvent.changeText(teeth(), '1');
    expect(teeth().props.value).toBe('1');
    await fireEvent.changeText(teeth(), '16');
    expect(teeth().props.value).toBe('');
    expect(screen.getByText(/^16 · First molar, upper right/)).toBeOnTheScreen();
    await fireEvent.changeText(teeth(), '99');
    expect(screen.getByText(t('invoices.toothInvalid', { number: '99' }))).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: t('invoices.removeTooth', { number: '16' }) }));
    expect(screen.queryByText(/^16 · /)).not.toBeOnTheScreen();
  });

  it('sets the quantity from the teeth, and keeps a typed one until the teeth change', async () => {
    await renderWithProviders(<NewInvoiceScreen patientId="p1" />);
    await screen.findByRole('button', { name: /Ana Berisha$/ });
    await addFromPriceList('Filling');
    const qty = (): string => field(t('invoices.qty')).props.value;
    await fireEvent.changeText(field(t('invoices.addTooth')), '16 26 36 ');
    expect(qty()).toBe('3');
    await fireEvent.press(screen.getByRole('button', { name: t('invoices.removeTooth', { number: '26' }) }));
    expect(qty()).toBe('2');
    await fireEvent.changeText(field(t('invoices.qty')), '5');
    expect(qty()).toBe('5');
    await fireEvent.press(screen.getByRole('button', { name: t('invoices.removeTooth', { number: '16' }) }));
    await fireEvent.press(screen.getByRole('button', { name: t('invoices.removeTooth', { number: '36' }) }));
    expect(qty()).toBe('1');
  });

  it('saves the PDF options and renames the treatments in the chosen language', async () => {
    jest.spyOn(api.services, 'list').mockResolvedValue([{ ...filling, translations: { en: null, it: 'Otturazione', sq: null } }]);
    const create = jest.spyOn(api.invoices, 'create').mockResolvedValue(invoice());
    await renderWithProviders(<NewInvoiceScreen patientId="p1" />);
    await screen.findByRole('button', { name: /Ana Berisha$/ });
    await addFromPriceList('Filling');
    await fireEvent.press(screen.getByRole('button', { name: new RegExp(`^${t('invoices.pdfLanguage')}`) }));
    await fireEvent.press(screen.getByRole('button', { name: t('languages.it') }));
    expect(screen.getByDisplayValue('Otturazione')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('checkbox', { name: t('invoices.paidInCash') }));
    await fireEvent.press(screen.getByRole('checkbox', { name: t('invoices.showDueDate') }));
    await fireEvent.press(screen.getByRole('button', { name: t('common.save') }));
    await waitFor(() =>
      expect(create).toHaveBeenCalledWith(
        expect.objectContaining({ language: 'it', paymentMethod: 'bank', showDueDate: true }),
      ),
    );
  });

  it('keeps the form and says why when saving fails', async () => {
    jest.spyOn(api.invoices, 'create').mockRejectedValue(new Error('boom'));
    await renderWithProviders(<NewInvoiceScreen patientId="p1" />);
    await screen.findByRole('button', { name: /Ana Berisha$/ });
    await addFromPriceList('Filling');
    await fireEvent.press(screen.getByRole('button', { name: t('common.save') }));
    expect((await screen.findAllByText(new RegExp(`^${t('invoices.saveFailed')}`))).length).toBeGreaterThan(0);
    expect(routerMock.replace).not.toHaveBeenCalled();
  });

  it('starts from an appointment: its patient and its price-list treatments', async () => {
    jest.spyOn(api.appointments, 'getWithPatient').mockResolvedValue(
      appointment({ reasons: [{ serviceId: 's2', label: 'Cleaning' }, { serviceId: null, label: 'Check-up' }] }),
    );
    await renderWithProviders(<NewInvoiceScreen appointmentId="a1" />);
    expect(await screen.findByDisplayValue('Cleaning')).toBeOnTheScreen();
    expect(fields(t('invoices.description'))).toHaveLength(1);
    expect(screen.getByRole('button', { name: /Ana Berisha$/ })).toBeOnTheScreen();
    expect(screen.getByText(new RegExp(t('invoices.fromAppointment', { date: '11/11/2026' }).slice(0, 20)))).toBeOnTheScreen();
  });

  it("remembers the visit it was made from, so the visit can open the pro-forma", async () => {
    jest.spyOn(api.appointments, "getWithPatient").mockResolvedValue(appointment({ reasons: [{ serviceId: "s2", label: "Cleaning" }] }));
    const create = jest.spyOn(api.invoices, "create").mockResolvedValue(invoice({ id: "i3" }));
    await renderWithProviders(<NewInvoiceScreen appointmentId="a1" />);
    await screen.findByDisplayValue("Cleaning");
    await fireEvent.press(screen.getByRole("button", { name: t("common.save") }));
    await waitFor(() => expect(create).toHaveBeenCalledWith(expect.objectContaining({ appointmentId: "a1" })));
  });

  it('duplicates an invoice with its lines and currency', async () => {
    jest.spyOn(api.invoices, 'get').mockResolvedValue(invoice({ currency: 'EUR' }));
    await renderWithProviders(<NewInvoiceScreen fromInvoiceId="i1" />);
    expect(await screen.findByDisplayValue('Root canal treatment')).toBeOnTheScreen();
    expect(screen.getByDisplayValue('Zirconia crown')).toBeOnTheScreen();
    expect(screen.getByRole('radio', { name: 'EUR' })).toBeChecked();
    expect(screen.getByText(t('invoices.copyOf', { number: 'PF-2026-0001' }))).toBeOnTheScreen();

    const create = jest.spyOn(api.invoices, 'create').mockResolvedValue(invoice({ id: 'i2', duplicateOf: 'i1' }));
    await fireEvent.press(screen.getByRole('button', { name: t('common.save') }));
    await waitFor(() => expect(create).toHaveBeenCalledWith(expect.objectContaining({ duplicateOf: 'i1' })));
  });
});

describe('EditInvoiceScreen', () => {
  it('loads the saved lines and replaces the invoice', async () => {
    jest.spyOn(api.invoices, 'get').mockResolvedValue(invoice());
    const replace = jest.spyOn(api.invoices, 'replace').mockResolvedValue(invoice({ notes: 'Changed' }));
    await renderWithProviders(<EditInvoiceScreen id="i1" />);
    expect(await screen.findByText('PF-2026-0001')).toBeOnTheScreen();
    expect(screen.getByDisplayValue('08/12/2026')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: t('common.save') })).toBeDisabled();

    await fireEvent.changeText(field(t('invoices.notes')), 'Changed');
    await fireEvent.press(screen.getByRole('button', { name: t('common.save') }));
    await waitFor(() =>
      expect(replace).toHaveBeenCalledWith(
        'i1',
        expect.objectContaining({ patientId: 'p1', issueDate: '2026-12-08', validUntil: '2027-01-07', notes: 'Changed' }),
      ),
    );
    expect(await screen.findByText(t('invoices.updated'))).toBeOnTheScreen();
    expect(routerMock.back).toHaveBeenCalled();
  });

  it('moves “valid until” along with the issue date', async () => {
    jest.spyOn(api.invoices, 'get').mockResolvedValue(invoice());
    await renderWithProviders(<EditInvoiceScreen id="i1" />);
    await fireEvent.changeText(await screen.findByDisplayValue('08/12/2026'), '10/12/2026');
    expect(screen.getByDisplayValue('09/01/2027')).toBeOnTheScreen();
  });

  it('says so when the invoice no longer exists', async () => {
    jest.spyOn(api.invoices, 'get').mockRejectedValue(new NotFoundError('gone'));
    await renderWithProviders(<EditInvoiceScreen id="nope" />);
    expect(await screen.findByText(t('invoices.notFound'))).toBeOnTheScreen();
  });
});

