import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent, screen, waitFor } from '@testing-library/react-native';

import { api, NetworkError } from '@/lib/api';
import i18n from '@/lib/i18n';
import { appointment, dashboard, patientSummary } from '@/test/fixtures';
import { resetAuth, routerMock } from '@/test/mocks';
import { t } from '@/test/i18n';
import { renderWithProviders, setWindowWidth } from '@/test/render';

import { HomeScreen } from './index';

jest.mock('expo-router', () => jest.requireActual('@/test/router-module'));
jest.mock('@/lib/auth/auth-context', () => jest.requireActual('@/test/auth-module'));


beforeEach(() => {
  resetAuth();
  setWindowWidth(390);
});

describe('HomeScreen', () => {
  it("lists today's and upcoming appointments and the patient totals", async () => {
    jest.spyOn(api.dashboard, 'get').mockResolvedValue(dashboard());
    await renderWithProviders(<HomeScreen />);
    expect(await screen.findByText(t('home.nextPatient'))).toBeOnTheScreen();
    expect(screen.getAllByText('Ana Berisha').length).toBeGreaterThan(0);
    expect(screen.getByText('Cleaning')).toBeOnTheScreen();
    expect(screen.getByText('120')).toBeOnTheScreen();
    expect(screen.getByText('100')).toBeOnTheScreen();
  });

  it('says so when there is nothing today or coming up', async () => {
    jest.spyOn(api.dashboard, 'get').mockResolvedValue(dashboard({ nextAppointment: null, today: [], upcoming: [] }));
    await renderWithProviders(<HomeScreen />);
    expect(await screen.findByText(t('home.noAppointmentsToday'))).toBeOnTheScreen();
    expect(screen.getByText(t('home.noUpcoming'))).toBeOnTheScreen();
  });

  it('warns about the next patient’s allergies', async () => {
    const allergic = appointment({ patient: { ...patientSummary, allergies: { has: true, details: 'Penicillin' } } });
    jest.spyOn(api.dashboard, 'get').mockResolvedValue(dashboard({ nextAppointment: allergic, today: [allergic] }));
    await renderWithProviders(<HomeScreen />);
    expect(await screen.findByText(i18n.t('home.allergyAlert', { details: 'Penicillin' }))).toBeOnTheScreen();
  });

  it('shows a retryable error when the dashboard cannot load', async () => {
    const get = jest.spyOn(api.dashboard, 'get').mockRejectedValue(new NetworkError());
    await renderWithProviders(<HomeScreen />);
    expect(await screen.findByText(t('common.networkError'))).toBeOnTheScreen();
    get.mockResolvedValue(dashboard());
    await fireEvent.press(screen.getByRole('button', { name: t('common.retry') }));
    await waitFor(() => expect(screen.queryByText(t('common.networkError'))).toBeNull());
  });

  it('opens the sections from the quick actions', async () => {
    jest.spyOn(api.dashboard, 'get').mockResolvedValue(dashboard());
    await renderWithProviders(<HomeScreen />);
    await fireEvent.press(await screen.findByRole('button', { name: t('home.newPatient') }));
    expect(routerMock.navigate).toHaveBeenCalledWith('/patients/new', { withAnchor: true });
    await fireEvent.press(screen.getByRole('button', { name: t('home.newAppointment') }));
    expect(routerMock.navigate).toHaveBeenCalledWith('/appointments/new', { withAnchor: true });
    await fireEvent.press(screen.getByRole('button', { name: t('home.newInvoice') }));
    expect(routerMock.navigate).toHaveBeenCalledWith('/invoices/new', { withAnchor: true });
  });

  it('opens an appointment from the lists and from the next-patient card', async () => {
    jest.spyOn(api.dashboard, 'get').mockResolvedValue(dashboard());
    await renderWithProviders(<HomeScreen />);
    await fireEvent.press(await screen.findByRole('button', { name: new RegExp(`^${t('home.nextPatient')}`) }));
    expect(routerMock.push).toHaveBeenCalledWith({ pathname: '/appointments/[id]', params: { id: expect.any(String) } }, { withAnchor: true });
    await fireEvent.press(screen.getAllByRole('button', { name: /^09:30, Ana Berisha/ })[0]!);
    expect(routerMock.push).toHaveBeenCalledTimes(2);
  });

  it('puts the hero inside the page on wide screens', async () => {
    setWindowWidth(1280);
    jest.spyOn(api.dashboard, 'get').mockResolvedValue(dashboard());
    await renderWithProviders(<HomeScreen />);
    expect(await screen.findByText(t('home.nextPatient'))).toBeOnTheScreen();
  });
});
