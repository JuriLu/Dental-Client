import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { Linking } from 'react-native';

import { api, ConflictError, NotFoundError } from '@/lib/api';
import { confirmAsync } from '@/lib/confirm';
import { toast } from '@/lib/toast/toast-center';
import { invoice, patient, plainAppointment, service } from '@/test/fixtures';
import { t } from '@/test/i18n';
import { resetAuth, routerMock } from '@/test/mocks';
import { renderWithProviders, setWindowWidth } from '@/test/render';

import { PatientDetailScreen } from './patient-detail-screen';

jest.mock('expo-router', () => jest.requireActual('@/test/router-module'));
jest.mock('@/lib/auth/auth-context', () => jest.requireActual('@/test/auth-module'));
jest.mock('@/lib/confirm', () => ({ confirmAsync: jest.fn() }));

const confirm = jest.mocked(confirmAsync);
const ana = patient({ id: 'p1', allergies: { has: true, details: 'Penicillin' } });

beforeEach(() => {
  resetAuth();
  setWindowWidth(390);
  confirm.mockResolvedValue(true);
  jest.spyOn(api.patients, 'appointments').mockResolvedValue([]);
  jest.spyOn(api.patients, 'invoices').mockResolvedValue([]);
});

async function open(p = ana): Promise<void> {
  jest.spyOn(api.patients, 'get').mockResolvedValue(p);
  await renderWithProviders(<PatientDetailScreen id={p.id} />);
  await screen.findByText('Ana Berisha');
}

describe('PatientDetailScreen', () => {
  it('shows who the patient is, with the allergy alert', async () => {
    await open();
    expect(screen.getByText(/P-0001/)).toBeOnTheScreen();
    expect(screen.getByText(t('patients.allergyAlert', { details: 'Penicillin' }))).toBeOnTheScreen();
  });

  it('has no allergy alert without allergies', async () => {
    await open(patient({ id: 'p1' }));
    expect(screen.queryByText(t('patients.allergyAlertNoDetails'))).toBeNull();
  });

  it('lists the contact details on the info tab', async () => {
    await open();
    expect(screen.getByLabelText(`${t('patients.phone')}: +355 69 111 1111`)).toBeOnTheScreen();
    expect(screen.getByLabelText(`${t('patients.email')}: ana@example.test`)).toBeOnTheScreen();
  });

  it('calls, texts and opens WhatsApp', async () => {
    const openURL = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined as never);
    await open();
    await fireEvent.press(screen.getByRole('button', { name: t('patients.call') }));
    expect(openURL).toHaveBeenLastCalledWith('tel:+355691111111');
    await fireEvent.press(screen.getByRole('button', { name: t('patients.sms') }));
    expect(openURL).toHaveBeenLastCalledWith('sms:+355691111111');
    await fireEvent.press(screen.getByRole('button', { name: t('patients.whatsapp') }));
    expect(openURL).toHaveBeenLastCalledWith('https://wa.me/355691111111');
  });

  it('says so when the link cannot be opened', async () => {
    jest.spyOn(Linking, 'openURL').mockRejectedValue(new Error('no app'));
    await open();
    await fireEvent.press(screen.getByRole('button', { name: t('patients.call') }));
    expect(await screen.findByText(t('patients.contactFailed'))).toBeOnTheScreen();
  });

  it('books an appointment, or starts a pro-forma, for the patient', async () => {
    await open();
    await fireEvent.press(screen.getByRole('button', { name: t('patients.schedule') }));
    expect(routerMock.push).toHaveBeenCalledWith({ pathname: '/appointments/new', params: { patientId: 'p1' } }, { withAnchor: true });
    await fireEvent.press(screen.getByRole('button', { name: t('patients.newProforma') }));
    expect(routerMock.push).toHaveBeenCalledWith({ pathname: '/invoices/new', params: { patientId: 'p1' } }, { withAnchor: true });
  });

  it('opens the edit form', async () => {
    await open();
    await fireEvent.press(screen.getByRole('button', { name: t('common.edit') }));
    expect(routerMock.push).toHaveBeenCalledWith({ pathname: '/patients/[id]/edit', params: { id: 'p1' } });
  });

  it('shows the empty history on the other tabs', async () => {
    await open();
    await fireEvent.press(screen.getByRole('radio', { name: t('patients.tabAppointments') }));
    expect(await screen.findByText(t('patients.noAppointments'))).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('radio', { name: t('patients.tabInvoices') }));
    expect(await screen.findByText(t('patients.noInvoices'))).toBeOnTheScreen();
  });

  it('lists the patient’s pro-formas and opens one', async () => {
    jest.spyOn(api.patients, 'invoices').mockResolvedValue([invoice()]);
    await open();
    await fireEvent.press(screen.getByRole('radio', { name: t('patients.tabInvoices') }));
    await fireEvent.press(await screen.findByRole('button', { name: /^PF-2026-0001, / }));
    expect(routerMock.push).toHaveBeenCalledWith({ pathname: '/invoices/[id]', params: { id: 'i1' } }, { withAnchor: true });
  });

  it('shows completed visits as cards in the history, newest first, opening the appointment', async () => {
    jest.spyOn(api.services, 'list').mockResolvedValue([
      service({ id: 's1', name: 'Cleaning', translations: { en: null, it: 'Pulizia', sq: 'Pastrim' } }),
    ]);
    jest.spyOn(api.patients, 'appointments').mockResolvedValue([
      plainAppointment({ id: 'old', status: 'completed', start: new Date(2026, 0, 5, 9).toISOString(), end: new Date(2026, 0, 5, 9, 30).toISOString() }),
      plainAppointment({ id: 'gone', status: 'cancelled', start: new Date(2026, 2, 1, 9).toISOString() }),
      plainAppointment({
        id: 'new',
        status: 'completed',
        start: new Date(2026, 1, 9, 10).toISOString(),
        end: new Date(2026, 1, 9, 11).toISOString(),
        reasons: [{ serviceId: 's1', label: 'Cleaning' }, { serviceId: null, label: 'Tooth 36' }],
        notes: 'All good',
      }),
    ]);
    await open();
    await fireEvent.press(screen.getByRole('radio', { name: t('patients.tabHistory') }));
    expect(await screen.findByText('All good')).toBeOnTheScreen();
    expect(await screen.findByText('Cleaning')).toBeOnTheScreen();
    const cards = screen.getAllByRole('button', { name: /2026,/ });
    expect(cards).toHaveLength(2);
    expect(cards[0]).toHaveAccessibleName(/Cleaning, Tooth 36$/);
    await fireEvent.press(cards[0]!);
    expect(routerMock.push).toHaveBeenCalledWith({ pathname: '/appointments/[id]', params: { id: 'new' } }, { withAnchor: true });
  });

  it('says so when there are no completed visits yet', async () => {
    await open();
    await fireEvent.press(screen.getByRole('radio', { name: t('patients.tabHistory') }));
    expect(await screen.findByText(t('patients.noHistory'))).toBeOnTheScreen();
  });

  it('deactivates an active patient', async () => {
    const setStatus = jest.spyOn(api.patients, 'setStatus').mockResolvedValue({ ...ana, status: 'inactive' });
    await open();
    await fireEvent.press(screen.getByRole('button', { name: t('patients.deactivate') }));
    await waitFor(() => expect(setStatus).toHaveBeenCalledWith('p1', 'inactive'));
  });

  it('deletes after confirmation and goes back to the list', async () => {
    const remove = jest.spyOn(api.patients, 'remove').mockResolvedValue(undefined);
    await open();
    await fireEvent.press(screen.getByRole('button', { name: t('common.delete') }));
    await waitFor(() => expect(remove).toHaveBeenCalledWith('p1'));
    expect(routerMock.replace).toHaveBeenCalledWith('/patients');
  });

  it('does not delete when the confirmation is declined', async () => {
    const remove = jest.spyOn(api.patients, 'remove').mockResolvedValue(undefined);
    confirm.mockResolvedValue(false);
    await open();
    await fireEvent.press(screen.getByRole('button', { name: t('common.delete') }));
    expect(remove).not.toHaveBeenCalled();
  });

  it('tells with a toast why a patient with history cannot be deleted', async () => {
    const error = jest.spyOn(toast, 'error');
    jest.spyOn(api.patients, 'remove').mockRejectedValue(new ConflictError('has history'));
    await open();
    await fireEvent.press(screen.getByRole('button', { name: t('common.delete') }));
    await waitFor(() => expect(error).toHaveBeenCalledWith(t('patients.deleteBlocked')));
    expect(routerMock.replace).not.toHaveBeenCalled();
  });

  it('shows a not-found state for an unknown patient', async () => {
    jest.spyOn(api.patients, 'get').mockRejectedValue(new NotFoundError('nope'));
    await renderWithProviders(<PatientDetailScreen id="zzz" />);
    expect(await screen.findByText(t('patients.notFound'))).toBeOnTheScreen();
  });
});
