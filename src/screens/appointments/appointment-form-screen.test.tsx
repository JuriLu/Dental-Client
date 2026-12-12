import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent, screen, waitFor } from '@testing-library/react-native';

import { api, NetworkError, NotFoundError } from '@/lib/api';
import { appointment, clinic, patient, patientSummary, plainAppointment, service } from '@/test/fixtures';
import { t } from '@/test/i18n';
import { resetAuth, routerMock } from '@/test/mocks';
import { renderWithProviders, setWindowWidth } from '@/test/render';

import { EditAppointmentScreen, NewAppointmentScreen } from './appointment-form-screen';

jest.mock('expo-router', () => jest.requireActual('@/test/router-module'));
jest.mock('@/lib/auth/auth-context', () => jest.requireActual('@/test/auth-module'));

const local = (h: number, m: number): string => new Date(2026, 11, 16, h, m).toISOString();

beforeEach(() => {
  resetAuth();
  setWindowWidth(1280);
  jest.spyOn(api.clinic, 'get').mockResolvedValue({ ...clinic, defaultAppointmentMinutes: 45 });
  jest.spyOn(api.services, 'list').mockResolvedValue([]);
  jest.spyOn(api.appointments, 'between').mockResolvedValue([]);
});

async function fill(label: string, value: string): Promise<void> {
  await fireEvent.changeText(screen.getByLabelText(new RegExp(`^${label}`)), value);
}

describe('NewAppointmentScreen', () => {
  it('starts at the chosen time with the clinic’s default length, for the chosen patient', async () => {
    jest.spyOn(api.patients, 'get').mockResolvedValue(patient({ id: 'p1' }));
    await renderWithProviders(<NewAppointmentScreen date="2026-12-16" time="10:00" patientId="p1" />);
    expect(await screen.findByDisplayValue('10:00')).toBeOnTheScreen();
    expect(screen.getByDisplayValue('10:45')).toBeOnTheScreen();
    expect(screen.getByDisplayValue('16/12/2026')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: /Ana Berisha$/ })).toBeOnTheScreen();
  });

  it('moves the end with the start, and sets it from a length chip', async () => {
    await renderWithProviders(<NewAppointmentScreen date="2026-12-16" time="10:00" />);
    await screen.findByDisplayValue('10:00');
    await fill(t('appointments.start'), '11:00');
    expect(screen.getByDisplayValue('11:45')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: t('appointments.duration', { minutes: 90 }) }));
    expect(screen.getByDisplayValue('12:30')).toBeOnTheScreen();
  });

  it('takes the times from the clock, the end following the start', async () => {
    await renderWithProviders(<NewAppointmentScreen date="2026-12-16" time="10:00" />);
    await screen.findByDisplayValue('10:00');
    await fireEvent.press(screen.getByRole('button', { name: `${t('common.openClock')}: ${t('appointments.start')}` }));
    await fireEvent.press(screen.getByRole('button', { name: '14' }));
    await fireEvent.press(screen.getByRole('button', { name: ':30' }));
    await fireEvent.press(screen.getByRole('button', { name: t('common.ok') }));
    expect(screen.getByDisplayValue('14:30')).toBeOnTheScreen();
    expect(screen.getByDisplayValue('15:15')).toBeOnTheScreen();
  });

  it('asks for a patient and a reason, with a toast', async () => {
    const create = jest.spyOn(api.appointments, 'create');
    await renderWithProviders(<NewAppointmentScreen date="2026-12-16" time="10:00" />);
    await fireEvent.press(await screen.findByRole('button', { name: t('common.save') }));
    expect(await screen.findAllByText(t('common.required'))).toHaveLength(2);
    expect(screen.getByRole('alert')).toHaveTextContent(t('common.fixErrors'));
    expect(create).not.toHaveBeenCalled();
  });

  it('books a new patient, confirms it and opens the appointment', async () => {
    jest.spyOn(api.patients, 'create').mockResolvedValue(patient({ id: 'p9' }));
    const create = jest.spyOn(api.appointments, 'create').mockResolvedValue(plainAppointment({ id: 'a9', patientId: 'p9' }));
    await renderWithProviders(<NewAppointmentScreen date="2026-12-16" time="10:00" />);
    await fireEvent.press(await screen.findByRole('radio', { name: t('appointments.newPatient') }));
    await fill(t('patients.firstName'), 'Ana');
    await fill(t('patients.lastName'), 'Kola');
    await fill(t('patients.phone'), '0685354596');
    await fill(t('appointments.reason'), 'Check-up,');
    await fireEvent.press(screen.getByRole('button', { name: t('common.save') }));
    await waitFor(() =>
      expect(create).toHaveBeenCalledWith(
        expect.objectContaining({ patientId: 'p9', start: local(10, 0), end: local(10, 45), reasons: [{ serviceId: null, label: 'Check-up' }] }),
      ),
    );
    expect(await screen.findByText(t('appointments.createdWithPatient'))).toBeOnTheScreen();
    expect(routerMock.replace).toHaveBeenCalledWith({ pathname: '/appointments/[id]', params: { id: 'a9' } });
  });

  it('warns about a double booking', async () => {
    jest.spyOn(api.appointments, 'between').mockResolvedValue([
      appointment({ id: 'other', start: local(10, 15), end: local(11, 0), patient: { ...patientSummary, lastName: 'Rossi' } }),
    ]);
    await renderWithProviders(<NewAppointmentScreen date="2026-12-16" time="10:00" />);
    expect(await screen.findByText(t('appointments.overlapTitle'))).toBeOnTheScreen();
  });

  it('reports a failed save in a toast and stays', async () => {
    jest.spyOn(api.patients, 'get').mockResolvedValue(patient({ id: 'p1' }));
    jest.spyOn(api.appointments, 'create').mockRejectedValue(new NetworkError());
    await renderWithProviders(<NewAppointmentScreen date="2026-12-16" time="10:00" patientId="p1" />);
    await screen.findByDisplayValue('10:00');
    await fill(t('appointments.reason'), 'Check-up,');
    await fireEvent.press(screen.getByRole('button', { name: t('common.save') }));
    expect(await screen.findByRole('alert')).toHaveTextContent(new RegExp(t('appointments.saveFailed')));
    expect(routerMock.replace).not.toHaveBeenCalled();
  });
});

describe('reasons', () => {
  it('adds services from the suggestions in the UI language, and typed text, as a numbered list from three', async () => {
    jest.spyOn(api.patients, 'get').mockResolvedValue(patient({ id: 'p1' }));
    jest.spyOn(api.services, 'list').mockResolvedValue([
      service({ id: 's1', name: 'Cleaning' }),
      service({ id: 's2', name: 'Panoramic X-ray' }),
    ]);
    const create = jest.spyOn(api.appointments, 'create').mockResolvedValue(plainAppointment({ id: 'a9' }));
    await renderWithProviders(<NewAppointmentScreen date="2026-12-16" time="10:00" patientId="p1" />);
    await fireEvent.press(await screen.findByRole('button', { name: t('common.addItem', { name: 'Cleaning' }) }));
    await fireEvent.press(screen.getByRole('button', { name: t('common.addItem', { name: 'Panoramic X-ray' }) }));
    await fill(t('appointments.reason'), 'cleaning, Tooth 36,');
    expect(screen.getByText('3')).toBeOnTheScreen(); // numbered once there are three
    await fireEvent.press(screen.getByRole('button', { name: t('common.save') }));
    await waitFor(() =>
      expect(create).toHaveBeenCalledWith(
        expect.objectContaining({
          reasons: [
            { serviceId: 's1', label: 'Cleaning' },
            { serviceId: 's2', label: 'Panoramic X-ray' },
            { serviceId: null, label: 'Tooth 36' },
          ],
        }),
      ),
    );
  });
});

describe('EditAppointmentScreen', () => {
  it('is prefilled, saves with replace, confirms and goes back', async () => {
    jest.spyOn(api.appointments, 'getWithPatient').mockResolvedValue(appointment({ id: 'a1', start: local(9, 30), end: local(10, 0) }));
    const replace = jest.spyOn(api.appointments, 'replace').mockResolvedValue(plainAppointment());
    await renderWithProviders(<EditAppointmentScreen id="a1" />);
    expect(await screen.findByText('Check-up')).toBeOnTheScreen();
    expect(screen.queryByRole('radio', { name: t('appointments.newPatient') })).toBeNull();
    await fill(t('appointments.reason'), 'Filling,');
    await fireEvent.press(screen.getByRole('button', { name: t('common.save') }));
    await waitFor(() => expect(replace).toHaveBeenCalledWith('a1', expect.objectContaining({ reasons: [{ serviceId: null, label: 'Check-up' }, { serviceId: null, label: 'Filling' }], patientId: 'p1' })));
    expect(await screen.findByText(t('appointments.updated'))).toBeOnTheScreen();
    expect(routerMock.back).toHaveBeenCalled();
  });
});

describe('EditAppointmentScreen without the appointment', () => {
  it('says it is gone and leads back to the calendar', async () => {
    jest.spyOn(api.appointments, 'getWithPatient').mockRejectedValue(new NotFoundError('gone'));
    await renderWithProviders(<EditAppointmentScreen id="zz" />);
    await fireEvent.press(await screen.findByRole('button', { name: t('common.back') }));
    expect(routerMock.replace).toHaveBeenCalledWith('/appointments');
  });

  it('offers a retry after a network failure', async () => {
    const get = jest.spyOn(api.appointments, 'getWithPatient').mockRejectedValue(new NetworkError());
    await renderWithProviders(<EditAppointmentScreen id="a1" />);
    const retry = await screen.findByRole('button', { name: t('common.retry') });
    get.mockResolvedValue(appointment());
    await fireEvent.press(retry);
    expect(await screen.findByText('Check-up')).toBeOnTheScreen();
  });
});
