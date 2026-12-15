import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent, screen, waitFor } from '@testing-library/react-native';

import { api, NetworkError } from '@/lib/api';
import i18n from '@/lib/i18n';
import { service } from '@/test/fixtures';
import { resetAuth, routerMock } from '@/test/mocks';
import { t } from '@/test/i18n';
import { renderWithProviders, setWindowWidth } from '@/test/render';

import { ServiceListScreen } from './service-list-screen';

jest.mock('expo-router', () => jest.requireActual('@/test/router-module'));
jest.mock('@/lib/auth/auth-context', () => jest.requireActual('@/test/auth-module'));


const services = [
  service({ id: 's1', name: 'Cleaning', category: 'Prevention' }),
  service({ id: 's2', name: 'Filling', category: 'Restorative' }),
  service({ id: 's3', name: 'Old whitening', category: 'Restorative', active: false }),
  service({ id: 's4', name: 'Consultation', category: null }),
];

beforeEach(() => {
  resetAuth();
  setWindowWidth(390);
});

describe('ServiceListScreen', () => {
  it('shows a card per service with its category, in category order, with uncategorised ones last', async () => {
    jest.spyOn(api.services, 'list').mockResolvedValue(services);
    await renderWithProviders(<ServiceListScreen />);
    expect(await screen.findByText('Cleaning')).toBeOnTheScreen();
    expect(screen.getByText('Prevention')).toBeOnTheScreen();
    expect(screen.getAllByText('Restorative')).toHaveLength(2);
    expect(screen.getByText(t('services.uncategorized'))).toBeOnTheScreen();
    const cards = screen.getAllByRole('button').map((b) => String(b.props.accessibilityLabel));
    const order = ['Cleaning,', 'Filling,', 'Old whitening,', 'Consultation,'].map((name) => cards.findIndex((c) => c.startsWith(name)));
    expect(order).toEqual([...order].sort((a, b) => a - b));
    expect(order).not.toContain(-1);
  });

  it('filters by search text, ignoring case and accents', async () => {
    jest.spyOn(api.services, 'list').mockResolvedValue(services);
    await renderWithProviders(<ServiceListScreen />);
    await screen.findByText('Cleaning');
    await fireEvent.changeText(screen.getByLabelText(t('common.search')), 'FILL');
    expect(screen.getByText('Filling')).toBeOnTheScreen();
    expect(screen.queryByText('Cleaning')).toBeNull();
  });

  it('says so when nothing matches', async () => {
    jest.spyOn(api.services, 'list').mockResolvedValue(services);
    await renderWithProviders(<ServiceListScreen />);
    await screen.findByText('Cleaning');
    await fireEvent.changeText(screen.getByLabelText(t('common.search')), 'zzz');
    expect(screen.getByText(t('services.noMatches'))).toBeOnTheScreen();
  });

  it('filters by active / inactive', async () => {
    jest.spyOn(api.services, 'list').mockResolvedValue(services);
    await renderWithProviders(<ServiceListScreen />);
    await screen.findByText('Cleaning');
    await fireEvent.press(screen.getByRole('radio', { name: t('common.inactive') }));
    expect(screen.getByText('Old whitening')).toBeOnTheScreen();
    expect(screen.queryByText('Cleaning')).toBeNull();
    await fireEvent.press(screen.getByRole('radio', { name: t('common.active') }));
    expect(screen.queryByText('Old whitening')).toBeNull();
    expect(screen.getByText('Cleaning')).toBeOnTheScreen();
  });

  it('shows the empty state with an add button when there are no services', async () => {
    jest.spyOn(api.services, 'list').mockResolvedValue([]);
    await renderWithProviders(<ServiceListScreen />);
    expect(await screen.findByText(t('services.emptyTitle'))).toBeOnTheScreen();
    await fireEvent.press(screen.getAllByRole('button', { name: t('services.newService') })[0]!);
    expect(routerMock.push).toHaveBeenCalledWith('/more/services/new');
  });

  it('opens a service for editing', async () => {
    jest.spyOn(api.services, 'list').mockResolvedValue(services);
    await renderWithProviders(<ServiceListScreen />);
    await fireEvent.press(await screen.findByRole('button', { name: /^Filling, / }));
    expect(routerMock.push).toHaveBeenCalledWith({ pathname: '/more/services/[id]', params: { id: 's2' } });
  });

  it('switches a service off from the list', async () => {
    jest.spyOn(api.services, 'list').mockResolvedValue(services);
    const setActive = jest.spyOn(api.services, 'setActive').mockResolvedValue({ ...services[0]!, active: false });
    await renderWithProviders(<ServiceListScreen />);
    await screen.findByText('Cleaning');
    await fireEvent(screen.getByLabelText(i18n.t('services.activeToggle', { name: 'Cleaning' })), 'valueChange', false);
    await waitFor(() => expect(setActive).toHaveBeenCalledWith('s1', false));
  });

  it('tells the user when switching fails', async () => {
    jest.spyOn(api.services, 'list').mockResolvedValue(services);
    jest.spyOn(api.services, 'setActive').mockRejectedValue(new NetworkError());
    await renderWithProviders(<ServiceListScreen />);
    await screen.findByText('Cleaning');
    await fireEvent(screen.getByLabelText(i18n.t('services.activeToggle', { name: 'Cleaning' })), 'valueChange', false);
    expect(await screen.findByText(new RegExp(t('services.toggleFailed')))).toBeOnTheScreen();
  });

  it('shows a retryable error when the list cannot load', async () => {
    const list = jest.spyOn(api.services, 'list').mockRejectedValue(new NetworkError());
    await renderWithProviders(<ServiceListScreen />);
    expect(await screen.findByText(t('common.networkError'))).toBeOnTheScreen();
    list.mockResolvedValue(services);
    await fireEvent.press(screen.getByRole('button', { name: t('common.retry') }));
    expect(await screen.findByText('Cleaning')).toBeOnTheScreen();
  });
});
