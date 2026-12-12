import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent, screen, waitFor } from '@testing-library/react-native';

import { api, NetworkError } from '@/lib/api';
import { dayKey } from '@/lib/appointments/schedule';
import { appointment, clinic } from '@/test/fixtures';
import { t } from '@/test/i18n';
import { resetAuth, routerMock } from '@/test/mocks';
import { renderWithProviders, setWindowWidth } from '@/test/render';

import { AppointmentCalendarScreen } from './appointment-calendar-screen';

jest.mock('expo-router', () => jest.requireActual('@/test/router-module'));
jest.mock('@/lib/auth/auth-context', () => jest.requireActual('@/test/auth-module'));

const now = new Date();
const at = (hour: number, minute = 0): string => new Date(now.getFullYear(), now.getMonth(), now.getDate(), hour, minute).toISOString();
const today = appointment({ id: 'a1', start: at(10), end: at(10, 30) });

beforeEach(() => {
  resetAuth();
  jest.spyOn(api.clinic, 'get').mockResolvedValue(clinic);
});

describe('AppointmentCalendarScreen', () => {
  it('opens on today as a day on phones, and opens an appointment', async () => {
    setWindowWidth(390);
    const between = jest.spyOn(api.appointments, 'between').mockResolvedValue([today]);
    await renderWithProviders(<AppointmentCalendarScreen />);
    const block = await screen.findByRole('button', { name: /^10:00–10:30, Ana Berisha/ });
    const [from, to] = between.mock.calls[0]!;
    expect(dayKey(from)).toBe(dayKey(now));
    expect(to.getTime() - from.getTime()).toBeGreaterThanOrEqual(23 * 3600_000);
    await fireEvent.press(block);
    expect(routerMock.push).toHaveBeenCalledWith({ pathname: '/appointments/[id]', params: { id: 'a1' } });
  });

  it('books a free time with one tap', async () => {
    setWindowWidth(390);
    jest.spyOn(api.appointments, 'between').mockResolvedValue([]);
    await renderWithProviders(<AppointmentCalendarScreen />);
    expect(await screen.findByText(new RegExp(t('appointments.emptyDay')))).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: / 11:30$/ }));
    expect(routerMock.push).toHaveBeenCalledWith({ pathname: '/appointments/new', params: { date: dayKey(now), time: '11:30' } });
  });

  it('shows the week on wide screens and moves between weeks', async () => {
    setWindowWidth(1280);
    const between = jest.spyOn(api.appointments, 'between').mockResolvedValue([today]);
    await renderWithProviders(<AppointmentCalendarScreen />);
    await screen.findByRole('button', { name: /^10:00–10:30/ });
    const [from, to] = between.mock.calls[0]!;
    expect(Math.round((to.getTime() - from.getTime()) / 86_400_000)).toBe(7);
    await fireEvent.press(screen.getByRole('button', { name: t('appointments.next') }));
    await waitFor(() => expect(between).toHaveBeenCalledTimes(2));
    expect(between.mock.calls[1]![0].getTime()).toBeGreaterThan(from.getTime());
  });

  it('switches to the month, and from a day there to that day', async () => {
    setWindowWidth(1280);
    jest.spyOn(api.appointments, 'between').mockResolvedValue([today]);
    await renderWithProviders(<AppointmentCalendarScreen />);
    await fireEvent.press(screen.getByRole('radio', { name: t('appointments.viewMonth') }));
    const cell = await screen.findByRole('button', { name: new RegExp(`, 1$`) });
    await fireEvent.press(cell);
    expect(screen.getByRole('radio', { name: t('appointments.viewDay') })).toBeChecked();
  });

  it('lists the booked days', async () => {
    setWindowWidth(390);
    jest.spyOn(api.appointments, 'between').mockResolvedValue([today]);
    await renderWithProviders(<AppointmentCalendarScreen />);
    await fireEvent.press(screen.getByRole('radio', { name: t('appointments.viewList') }));
    expect(await screen.findByRole('button', { name: /^10:00, Ana Berisha/ })).toBeOnTheScreen();
  });

  it('shows a retryable error', async () => {
    setWindowWidth(390);
    const between = jest.spyOn(api.appointments, 'between').mockRejectedValueOnce(new NetworkError());
    await renderWithProviders(<AppointmentCalendarScreen />);
    between.mockResolvedValue([today]);
    await fireEvent.press(await screen.findByRole('button', { name: t('common.retry') }));
    expect(await screen.findByRole('button', { name: /^10:00–10:30/ })).toBeOnTheScreen();
  });
});
