import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent, screen, waitFor } from '@testing-library/react-native';

import { api, ConflictError, NetworkError } from '@/lib/api';
import { confirmAsync } from '@/lib/confirm';
import { patient } from '@/test/fixtures';
import { t } from '@/test/i18n';
import { resetAuth, routerMock } from '@/test/mocks';
import { renderWithProviders, setWindowWidth } from '@/test/render';

import { PatientListScreen } from './patient-list-screen';

jest.mock('expo-router', () => jest.requireActual('@/test/router-module'));
jest.mock('@/lib/confirm', () => ({ confirmAsync: jest.fn() }));
jest.mock('@/lib/auth/auth-context', () => jest.requireActual('@/test/auth-module'));

const ana = patient({ id: 'p1', firstName: 'Ana', lastName: 'Berisha' });
const bora = patient({ id: 'p2', code: 'P-0002', firstName: 'Bora', lastName: 'Kola', allergies: { has: true, details: 'Latex' } });

beforeEach(() => {
  jest.mocked(confirmAsync).mockResolvedValue(true);
  resetAuth();
  setWindowWidth(390);
});

describe('PatientListScreen', () => {
  it('shows the patients straight away, with the total', async () => {
    jest.spyOn(api.patients, 'listPage').mockResolvedValue({ items: [ana, bora], total: 2 });
    await renderWithProviders(<PatientListScreen />);
    expect(await screen.findByText('Ana Berisha')).toBeOnTheScreen();
    expect(screen.getByText('Bora Kola')).toBeOnTheScreen();
    expect(screen.getByText(t('patients.total', { count: 2 }))).toBeOnTheScreen();
  });

  it('opens a patient and the new-patient form', async () => {
    jest.spyOn(api.patients, 'listPage').mockResolvedValue({ items: [ana], total: 1 });
    await renderWithProviders(<PatientListScreen />);
    await fireEvent.press(await screen.findByRole('button', { name: /Ana Berisha/ }));
    expect(routerMock.push).toHaveBeenCalledWith({ pathname: '/patients/[id]', params: { id: 'p1' } });
    await fireEvent.press(screen.getByRole('button', { name: t('patients.newPatient') }));
    expect(routerMock.push).toHaveBeenCalledWith('/patients/new');
  });

  it('searches on the server once typing pauses', async () => {
    const listPage = jest.spyOn(api.patients, 'listPage').mockResolvedValue({ items: [ana], total: 1 });
    await renderWithProviders(<PatientListScreen />);
    await screen.findByText('Ana Berisha');
    await fireEvent.changeText(screen.getByLabelText(t('common.search')), 'kola');
    await waitFor(() => expect(listPage).toHaveBeenLastCalledWith(expect.objectContaining({ q: 'kola' }), expect.anything()));
  });

  it('filters by status on the server', async () => {
    const listPage = jest.spyOn(api.patients, 'listPage').mockResolvedValue({ items: [ana], total: 1 });
    await renderWithProviders(<PatientListScreen />);
    await screen.findByText('Ana Berisha');
    await fireEvent.press(screen.getByRole('radio', { name: t('common.inactive') }));
    await waitFor(() => expect(listPage).toHaveBeenLastCalledWith(expect.objectContaining({ status: 'inactive' }), expect.anything()));
  });

  it('offers to add the first patient when there are none', async () => {
    jest.spyOn(api.patients, 'listPage').mockResolvedValue({ items: [], total: 0 });
    await renderWithProviders(<PatientListScreen />);
    expect(await screen.findByText(t('patients.emptyTitle'))).toBeOnTheScreen();
  });

  it('says so when a search finds nothing', async () => {
    jest.spyOn(api.patients, 'listPage').mockResolvedValue({ items: [], total: 0 });
    await renderWithProviders(<PatientListScreen />);
    await fireEvent.press(screen.getByRole('radio', { name: t('common.inactive') }));
    expect(await screen.findByText(t('patients.noMatches'))).toBeOnTheScreen();
  });

  it('shows an error with a retry when loading fails', async () => {
    const listPage = jest.spyOn(api.patients, 'listPage').mockRejectedValueOnce(new NetworkError());
    await renderWithProviders(<PatientListScreen />);
    listPage.mockResolvedValue({ items: [ana], total: 1 });
    await fireEvent.press(await screen.findByRole('button', { name: t('common.retry') }));
    expect(await screen.findByText('Ana Berisha')).toBeOnTheScreen();
  });

  it('offers "load more" while the server has more', async () => {
    const listPage = jest.spyOn(api.patients, 'listPage').mockResolvedValueOnce({ items: [ana], total: 2 });
    await renderWithProviders(<PatientListScreen />);
    listPage.mockResolvedValueOnce({ items: [bora], total: 2 });
    await fireEvent.press(await screen.findByRole('button', { name: t('patients.loadMore') }));
    expect(await screen.findByText('Bora Kola')).toBeOnTheScreen();
    await waitFor(() => expect(screen.queryByRole('button', { name: t('patients.loadMore') })).toBeNull());
  });

  it('shows table columns on a wide screen', async () => {
    setWindowWidth(1280);
    jest.spyOn(api.patients, 'listPage').mockResolvedValue({ items: [ana], total: 1 });
    await renderWithProviders(<PatientListScreen />);
    await screen.findByText('Ana Berisha');
    expect(screen.getByText(t('patients.colContact'))).toBeOnTheScreen();
  });

  it('selects several patients and deletes them together', async () => {
    jest.spyOn(api.patients, 'listPage').mockResolvedValue({ items: [ana, bora], total: 2 });
    const remove = jest.spyOn(api.patients, 'remove').mockResolvedValue(undefined);
    await renderWithProviders(<PatientListScreen />);
    await screen.findByText('Ana Berisha');
    await fireEvent.press(screen.getByRole('button', { name: t('common.select') }));
    await fireEvent.press(screen.getByRole('checkbox', { name: /Ana Berisha/ }));
    await fireEvent.press(screen.getByRole('checkbox', { name: /Bora Kola/ }));
    expect(routerMock.push).not.toHaveBeenCalled();
    await fireEvent.press(screen.getByRole('button', { name: t('common.deleteSelected', { count: 2 }) }));
    await waitFor(() => expect(remove).toHaveBeenCalledTimes(2));
    expect(remove).toHaveBeenCalledWith('p1');
    expect(remove).toHaveBeenCalledWith('p2');
  });

  it('keeps going when one patient cannot be deleted', async () => {
    jest.spyOn(api.patients, 'listPage').mockResolvedValue({ items: [ana, bora], total: 2 });
    const remove = jest.spyOn(api.patients, 'remove').mockImplementation(async (id: string) => {
      if (id === 'p1') throw new ConflictError('has history');
    });
    await renderWithProviders(<PatientListScreen />);
    await screen.findByText('Ana Berisha');
    await fireEvent.press(screen.getByRole('button', { name: t('common.select') }));
    await fireEvent.press(screen.getByRole('checkbox', { name: /Ana Berisha/ }));
    await fireEvent.press(screen.getByRole('checkbox', { name: /Bora Kola/ }));
    await fireEvent.press(screen.getByRole('button', { name: t('common.deleteSelected', { count: 2 }) }));
    await waitFor(() => expect(remove).toHaveBeenCalledTimes(2));
  });

  it('deletes nothing when the question is declined', async () => {
    jest.mocked(confirmAsync).mockResolvedValue(false);
    jest.spyOn(api.patients, 'listPage').mockResolvedValue({ items: [ana], total: 2 });
    const remove = jest.spyOn(api.patients, 'remove').mockResolvedValue(undefined);
    await renderWithProviders(<PatientListScreen />);
    await screen.findByText('Ana Berisha');
    await fireEvent.press(screen.getByRole('button', { name: t('common.select') }));
    await fireEvent.press(screen.getByRole('checkbox', { name: /Ana Berisha/ }));
    await fireEvent.press(screen.getByRole('button', { name: t('common.deleteSelected', { count: 1 }) }));
    expect(remove).not.toHaveBeenCalled();
  });

  it('starts selecting when a row is pressed and held', async () => {
    jest.spyOn(api.patients, 'listPage').mockResolvedValue({ items: [ana, bora], total: 2 });
    await renderWithProviders(<PatientListScreen />);
    await fireEvent(await screen.findByRole('button', { name: /Ana Berisha/ }), 'longPress');
    expect(screen.getByRole('checkbox', { name: /Ana Berisha/ })).toBeChecked();
    expect(screen.getByRole('checkbox', { name: /Bora Kola/ })).not.toBeChecked();
    expect(screen.getByRole('button', { name: t('common.deleteSelected', { count: 1 }) })).toBeOnTheScreen();
  });
});
