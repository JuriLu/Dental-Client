import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { Linking } from 'react-native';

import { api, NetworkError, NotFoundError } from '@/lib/api';
import { confirmAsync } from '@/lib/confirm';
import { appointment, invoice, plainAppointment } from '@/test/fixtures';
import { t } from '@/test/i18n';
import { resetAuth, routerMock } from '@/test/mocks';
import { renderWithProviders } from '@/test/render';

import { AppointmentDetailScreen } from './appointment-detail-screen';

jest.mock('expo-router', () => jest.requireActual('@/test/router-module'));
jest.mock('@/lib/auth/auth-context', () => jest.requireActual('@/test/auth-module'));
jest.mock('@/lib/confirm', () => ({ confirmAsync: jest.fn() }));

const confirm = jest.mocked(confirmAsync);

beforeEach(() => {
  resetAuth();
  jest.spyOn(api.invoices, 'list').mockResolvedValue([]);
  confirm.mockResolvedValue(true);
});

async function open(overrides: Parameters<typeof appointment>[0] = {}): Promise<void> {
  jest.spyOn(api.appointments, 'getWithPatient').mockResolvedValue(appointment({ status: 'scheduled', ...overrides }));
  await renderWithProviders(<AppointmentDetailScreen id="a1" />);
  await screen.findByText('Ana Berisha');
}

describe('AppointmentDetailScreen', () => {
  it('shows who, when and why', async () => {
    await open();
    expect(screen.getByText('Check-up')).toBeOnTheScreen();
    expect(screen.getByText(/09:30–10:00/)).toBeOnTheScreen();
    expect(screen.getByRole('radio', { name: t('status.scheduled') })).toBeChecked();
  });

  it('offers a pro-forma only once the visit is completed', async () => {
    await open();
    expect(screen.queryByRole('button', { name: t('patients.newProforma') })).toBeNull();
  });

  it('starts a pro-forma from a completed visit that has none', async () => {
    await open({ status: 'completed' });
    await fireEvent.press(await screen.findByRole('button', { name: t('patients.newProforma') }));
    expect(routerMock.push).toHaveBeenCalledWith({ pathname: '/invoices/new', params: { appointmentId: 'a1' } }, { withAnchor: true });
    expect(screen.queryByRole('button', { name: t('invoices.openProforma') })).toBeNull();
  });

  it('opens the pro-forma already made from the visit instead', async () => {
    const list = jest.spyOn(api.invoices, 'list').mockResolvedValue([invoice({ id: 'i7', appointmentId: 'a1' })]);
    await open({ status: 'completed' });
    await fireEvent.press(await screen.findByRole('button', { name: t('invoices.openProforma') }));
    expect(list).toHaveBeenCalledWith({ appointmentId: 'a1', _limit: 1 }, expect.anything());
    expect(routerMock.push).toHaveBeenCalledWith({ pathname: '/invoices/[id]', params: { id: 'i7' } }, { withAnchor: true });
    expect(screen.queryByRole('button', { name: t('patients.newProforma') })).toBeNull();
  });

  it('ignores a pro-forma that belongs to another visit', async () => {
    jest.spyOn(api.invoices, 'list').mockResolvedValue([invoice({ id: 'i8', appointmentId: 'other' })]);
    await open({ status: 'completed' });
    expect(await screen.findByRole('button', { name: t('patients.newProforma') })).toBeOnTheScreen();
  });

  it('does not offer "New pro-forma" before it is known whether there is one', async () => {
    jest.spyOn(api.invoices, 'list').mockReturnValue(new Promise(() => undefined));
    await open({ status: 'completed' });
    expect(screen.queryByRole('button', { name: t('patients.newProforma') })).toBeNull();
  });

  it('changes the status in one tap and confirms it', async () => {
    const setStatus = jest.spyOn(api.appointments, 'setStatus').mockResolvedValue(plainAppointment({ status: 'completed' }));
    await open();
    await fireEvent.press(screen.getByRole('radio', { name: t('status.completed') }));
    await waitFor(() => expect(setStatus).toHaveBeenCalledWith('a1', 'completed'));
    expect(await screen.findByText(t('appointments.statusChanged', { status: t('status.completed') }))).toBeOnTheScreen();
  });

  it('says so when the status cannot be changed', async () => {
    jest.spyOn(api.appointments, 'setStatus').mockRejectedValue(new NetworkError());
    await open();
    await fireEvent.press(screen.getByRole('radio', { name: t('status.cancelled') }));
    expect(await screen.findByRole('alert')).toHaveTextContent(new RegExp(t('appointments.statusFailed')));
  });

  it('opens the patient and the edit form', async () => {
    await open();
    await fireEvent.press(screen.getByRole('button', { name: t('appointments.openPatient') }));
    expect(routerMock.push).toHaveBeenCalledWith({ pathname: '/patients/[id]', params: { id: 'p1' } }, { withAnchor: true });
    await fireEvent.press(screen.getByRole('button', { name: t('common.edit') }));
    expect(routerMock.push).toHaveBeenCalledWith({ pathname: '/appointments/[id]/edit', params: { id: 'a1' } });
  });

  it('deletes after confirmation, confirms it and goes back', async () => {
    const remove = jest.spyOn(api.appointments, 'remove').mockResolvedValue(undefined);
    await open();
    await fireEvent.press(screen.getByRole('button', { name: t('common.delete') }));
    await waitFor(() => expect(remove).toHaveBeenCalledWith('a1'));
    expect(await screen.findByText(t('appointments.deleted'))).toBeOnTheScreen();
    expect(routerMock.back).toHaveBeenCalled();
  });

  it('keeps it when the confirmation is declined', async () => {
    const remove = jest.spyOn(api.appointments, 'remove');
    confirm.mockResolvedValue(false);
    await open();
    await fireEvent.press(screen.getByRole('button', { name: t('common.delete') }));
    expect(remove).not.toHaveBeenCalled();
  });

  it('shows a not-found state', async () => {
    jest.spyOn(api.appointments, 'getWithPatient').mockRejectedValue(new NotFoundError('gone'));
    await renderWithProviders(<AppointmentDetailScreen id="zz" />);
    expect(await screen.findByText(t('appointments.notFound'))).toBeOnTheScreen();
  });
});

describe('AppointmentDetailScreen failures', () => {
  it('offers a retry when it cannot load', async () => {
    const get = jest.spyOn(api.appointments, 'getWithPatient').mockRejectedValue(new NetworkError());
    await renderWithProviders(<AppointmentDetailScreen id="a1" />);
    const retry = await screen.findByRole('button', { name: t('common.retry') });
    get.mockResolvedValue(appointment());
    await fireEvent.press(retry);
    expect(await screen.findByText('Ana Berisha')).toBeOnTheScreen();
  });

  it('says when deleting fails and stays', async () => {
    jest.spyOn(api.appointments, 'remove').mockRejectedValue(new NetworkError());
    await open();
    await fireEvent.press(screen.getByRole('button', { name: t('common.delete') }));
    expect(await screen.findByRole('alert')).toHaveTextContent(new RegExp(t('appointments.deleteFailed')));
    expect(routerMock.back).not.toHaveBeenCalled();
  });

  it('says when a call cannot be started', async () => {
    const openURL = jest.spyOn(Linking, 'openURL').mockRejectedValue(new Error('no handler'));
    await open();
    await fireEvent.press(screen.getByRole('button', { name: t('patients.call') }));
    expect(openURL).toHaveBeenCalledWith('tel:+355691111111');
    expect(await screen.findByRole('alert')).toHaveTextContent(t('patients.contactFailed'));
  });
});
