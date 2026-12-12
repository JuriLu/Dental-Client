import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent, screen, waitFor } from '@testing-library/react-native';

import { api, NetworkError, NotFoundError } from '@/lib/api';
import { patient } from '@/test/fixtures';
import { t } from '@/test/i18n';
import { resetAuth, routerMock } from '@/test/mocks';
import { renderWithProviders, setWindowWidth } from '@/test/render';

import { EditPatientScreen, NewPatientScreen } from './patient-form-screen';

jest.mock('expo-router', () => jest.requireActual('@/test/router-module'));
jest.mock('@/lib/auth/auth-context', () => jest.requireActual('@/test/auth-module'));

beforeEach(() => {
  resetAuth();
});

async function fill(label: string, value: string): Promise<void> {
  await fireEvent.changeText(screen.getByLabelText(new RegExp(`^${label}`)), value);
}

describe('NewPatientScreen on a wide screen', () => {
  beforeEach(() => setWindowWidth(1280));

  it('shows every section on one page', async () => {
    await renderWithProviders(<NewPatientScreen />);
    expect(screen.getByText(t('patients.sectionBasic'))).toBeOnTheScreen();
    expect(screen.getByText(t('patients.emergencyContact'))).toBeOnTheScreen();
    expect(screen.getByText(t('patients.sectionAdditional'))).toBeOnTheScreen();
  });

  it('asks for the required fields before saving', async () => {
    const create = jest.spyOn(api.patients, 'create');
    await renderWithProviders(<NewPatientScreen />);
    await fireEvent.press(screen.getByRole('button', { name: t('common.save') }));
    expect(await screen.findAllByText(t('common.required'))).toHaveLength(3);
    expect(create).not.toHaveBeenCalled();
  });

  it('saves and opens the new patient', async () => {
    const create = jest.spyOn(api.patients, 'create').mockResolvedValue(patient({ id: 'p9' }));
    await renderWithProviders(<NewPatientScreen />);
    await fill(t('patients.firstName'), 'Ana');
    await fill(t('patients.lastName'), 'Berisha');
    await fill(t('patients.phone'), '+355 69 111 1111');
    await fireEvent.press(screen.getByRole('button', { name: t('common.save') }));
    await waitFor(() => expect(create).toHaveBeenCalledWith(expect.objectContaining({ firstName: 'Ana', lastName: 'Berisha', phone: '+355 69 111 1111', status: 'active' })));
    await waitFor(() => expect(routerMock.replace).toHaveBeenCalledWith({ pathname: '/patients/[id]', params: { id: 'p9' } }));
  });
});

describe('NewPatientScreen on a phone', () => {
  beforeEach(() => setWindowWidth(390));

  it('walks through three steps and validates the first before moving on', async () => {
    await renderWithProviders(<NewPatientScreen />);
    expect(screen.getByText(t('common.step', { current: 1, total: 3 }))).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: t('common.next') }));
    expect(screen.getByText(t('patients.sectionBasic'))).toBeOnTheScreen();
    expect(await screen.findAllByText(t('common.required'))).toHaveLength(3);

    await fill(t('patients.firstName'), 'Ana');
    await fill(t('patients.lastName'), 'Berisha');
    await fill(t('patients.phone'), '+355 69 111 1111');
    await fireEvent.press(screen.getByRole('button', { name: t('common.next') }));
    expect(await screen.findByText(t('common.step', { current: 2, total: 3 }))).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: t('common.next') }));
    expect(await screen.findByText(t('common.step', { current: 3, total: 3 }))).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: t('common.back') }));
    expect(await screen.findByText(t('common.step', { current: 2, total: 3 }))).toBeOnTheScreen();
  });
});

describe('EditPatientScreen', () => {
  beforeEach(() => setWindowWidth(1280));

  it('is prefilled, and saves with replace then goes back', async () => {
    jest.spyOn(api.patients, 'get').mockResolvedValue(patient({ id: 'p1' }));
    const replace = jest.spyOn(api.patients, 'replace').mockResolvedValue(patient({ id: 'p1', city: 'Durrës' }));
    await renderWithProviders(<EditPatientScreen id="p1" />);
    expect(await screen.findByDisplayValue('Ana')).toBeOnTheScreen();
    expect(screen.getByDisplayValue('11/12/1990')).toBeOnTheScreen();
    await fill(t('patients.city'), 'Durrës');
    await fireEvent.press(screen.getByRole('button', { name: t('common.save') }));
    await waitFor(() => expect(replace).toHaveBeenCalledWith('p1', expect.objectContaining({ city: 'Durrës', birthDate: '1990-12-11' })));
    await waitFor(() => expect(routerMock.back).toHaveBeenCalled());
  });

  it('shows not-found for an unknown patient', async () => {
    jest.spyOn(api.patients, 'get').mockRejectedValue(new NotFoundError('nope'));
    await renderWithProviders(<EditPatientScreen id="zzz" />);
    expect(await screen.findByText(t('patients.notFound'))).toBeOnTheScreen();
  });
});

describe('EditPatientScreen when loading fails', () => {
  it('offers a retry after a network failure', async () => {
    const get = jest.spyOn(api.patients, 'get').mockRejectedValue(new NetworkError());
    await renderWithProviders(<EditPatientScreen id="p1" />);
    const retry = await screen.findByRole('button', { name: t('common.retry') });
    get.mockResolvedValue(patient());
    await fireEvent.press(retry);
    expect(await screen.findByDisplayValue('Berisha')).toBeOnTheScreen();
  });
});
