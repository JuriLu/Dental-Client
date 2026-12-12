import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent, screen, waitFor } from '@testing-library/react-native';

import { api, NetworkError, NotFoundError, ValidationError } from '@/lib/api';
import * as confirm from '@/lib/confirm';
import { service } from '@/test/fixtures';
import { resetAuth, routerMock } from '@/test/mocks';
import { t } from '@/test/i18n';
import { renderWithProviders, setWindowWidth } from '@/test/render';

import { EditServiceScreen, NewServiceScreen } from './service-form-screen';

jest.mock('expo-router', () => jest.requireActual('@/test/router-module'));
jest.mock('@/lib/auth/auth-context', () => jest.requireActual('@/test/auth-module'));

const existing = service({ id: 's1', name: 'Cleaning', category: 'Prevention', prices: { ALL: 3000, EUR: 30 } });

beforeEach(() => {
  resetAuth();
  setWindowWidth(390);
  routerMock.canGoBack.mockReturnValue(true);
  jest.spyOn(api.services, 'list').mockResolvedValue([existing]);
});

async function typeInto(label: string, value: string): Promise<void> {
  await fireEvent.changeText(screen.getByLabelText(label), value);
}

describe('NewServiceScreen', () => {
  it('requires a name and both prices', async () => {
    const create = jest.spyOn(api.services, 'create');
    await renderWithProviders(<NewServiceScreen />);
    await fireEvent.press(screen.getByRole('button', { name: t('common.save') }));
    expect((await screen.findAllByText(t('common.required'))).length).toBe(3);
    expect(screen.getAllByText(t('common.fixErrors'))).toHaveLength(2); // save bar + toast
    expect(create).not.toHaveBeenCalled();
  });

  it('creates the service with parsed prices and goes back', async () => {
    const create = jest.spyOn(api.services, 'create').mockResolvedValue(existing);
    await renderWithProviders(<NewServiceScreen />);
    await typeInto(t('services.name'), '  Whitening ');
    await typeInto(t('services.priceALL'), '8000');
    await typeInto(t('services.priceEUR'), '80,50');
    await typeInto(t('languages.it'), ' Sbiancamento ');
    await fireEvent.press(screen.getByRole('button', { name: t('common.save') }));
    await waitFor(() =>
      expect(create).toHaveBeenCalledWith({ name: 'Whitening', translations: { en: null, it: 'Sbiancamento', sq: null }, category: null, prices: { ALL: 8000, EUR: 80.5 }, active: true }),
    );
    await waitFor(() => expect(routerMock.back).toHaveBeenCalled());
  });

  it('rejects a fractional lek price', async () => {
    await renderWithProviders(<NewServiceScreen />);
    await typeInto(t('services.name'), 'X');
    await typeInto(t('services.priceALL'), '12.5');
    await typeInto(t('services.priceEUR'), '1');
    await fireEvent.press(screen.getByRole('button', { name: t('common.save') }));
    expect(await screen.findByText(t('validation.wholeNumber'))).toBeOnTheScreen();
  });

  it('suggests existing categories as chips', async () => {
    await renderWithProviders(<NewServiceScreen />);
    await fireEvent.press(await screen.findByRole('button', { name: 'Prevention' }));
    expect(screen.getByLabelText(t('services.category')).props.value).toBe('Prevention');
  });

  it('shows the server’s field errors under the fields', async () => {
    jest.spyOn(api.services, 'create').mockRejectedValue(new ValidationError('bad', { name: 'Name already exists' }));
    await renderWithProviders(<NewServiceScreen />);
    await typeInto(t('services.name'), 'Cleaning');
    await typeInto(t('services.priceALL'), '1');
    await typeInto(t('services.priceEUR'), '1');
    await fireEvent.press(screen.getByRole('button', { name: t('common.save') }));
    expect(await screen.findByText('Name already exists')).toBeOnTheScreen();
    expect(routerMock.back).not.toHaveBeenCalled();
  });

  it('shows a general failure in the save bar and stays', async () => {
    jest.spyOn(api.services, 'create').mockRejectedValue(new NetworkError());
    await renderWithProviders(<NewServiceScreen />);
    await typeInto(t('services.name'), 'X');
    await typeInto(t('services.priceALL'), '1');
    await typeInto(t('services.priceEUR'), '1');
    await fireEvent.press(screen.getByRole('button', { name: t('common.save') }));
    expect(await screen.findAllByText(new RegExp(t('services.saveFailed')))).toHaveLength(2); // save bar + toast
    expect(routerMock.back).not.toHaveBeenCalled();
  });

  it('has no delete button', async () => {
    await renderWithProviders(<NewServiceScreen />);
    expect(screen.queryByRole('button', { name: t('common.delete') })).toBeNull();
  });

  it('opens the list when there is nothing to go back to (deep link)', async () => {
    routerMock.canGoBack.mockReturnValue(false);
    jest.spyOn(api.services, 'create').mockResolvedValue(existing);
    await renderWithProviders(<NewServiceScreen />);
    await typeInto(t('services.name'), 'X');
    await typeInto(t('services.priceALL'), '1');
    await typeInto(t('services.priceEUR'), '1');
    await fireEvent.press(screen.getByRole('button', { name: t('common.save') }));
    await waitFor(() => expect(routerMock.replace).toHaveBeenCalledWith('/more/services'));
  });
});

describe('EditServiceScreen', () => {
  it('fills the form with the service and keeps Save disabled until something changes', async () => {
    jest.spyOn(api.services, 'get').mockResolvedValue(existing);
    await renderWithProviders(<EditServiceScreen id="s1" />);
    expect((await screen.findByLabelText(t('services.name'))).props.value).toBe('Cleaning');
    expect(screen.getByLabelText(t('services.priceALL')).props.value).toBe('3000');
    expect(screen.getByRole('button', { name: t('common.save') })).toBeDisabled();
    await typeInto(t('services.name'), 'Deep cleaning');
    expect(screen.getByText(t('common.unsavedChanges'))).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: t('common.save') })).toBeEnabled();
  });

  it('saves changes with replace', async () => {
    jest.spyOn(api.services, 'get').mockResolvedValue(existing);
    const replace = jest.spyOn(api.services, 'replace').mockResolvedValue(existing);
    await renderWithProviders(<EditServiceScreen id="s1" />);
    await screen.findByLabelText(t('services.name'));
    await typeInto(t('services.name'), 'Deep cleaning');
    await fireEvent.press(screen.getByRole('button', { name: t('common.save') }));
    await waitFor(() =>
      expect(replace).toHaveBeenCalledWith('s1', { name: 'Deep cleaning', translations: { en: null, it: null, sq: null }, category: 'Prevention', prices: { ALL: 3000, EUR: 30 }, active: true }),
    );
  });

  it('deletes after confirmation', async () => {
    jest.spyOn(api.services, 'get').mockResolvedValue(existing);
    const remove = jest.spyOn(api.services, 'remove').mockResolvedValue(undefined);
    jest.spyOn(confirm, 'confirmAsync').mockResolvedValue(true);
    await renderWithProviders(<EditServiceScreen id="s1" />);
    await fireEvent.press(await screen.findByRole('button', { name: t('common.delete') }));
    await waitFor(() => expect(remove).toHaveBeenCalledWith('s1'));
    await waitFor(() => expect(routerMock.back).toHaveBeenCalled());
  });

  it('does not delete when the user cancels', async () => {
    jest.spyOn(api.services, 'get').mockResolvedValue(existing);
    const remove = jest.spyOn(api.services, 'remove');
    jest.spyOn(confirm, 'confirmAsync').mockResolvedValue(false);
    await renderWithProviders(<EditServiceScreen id="s1" />);
    await fireEvent.press(await screen.findByRole('button', { name: t('common.delete') }));
    await waitFor(() => expect(confirm.confirmAsync).toHaveBeenCalled());
    expect(remove).not.toHaveBeenCalled();
  });

  it('reports a failed delete', async () => {
    jest.spyOn(api.services, 'get').mockResolvedValue(existing);
    jest.spyOn(api.services, 'remove').mockRejectedValue(new NetworkError());
    jest.spyOn(confirm, 'confirmAsync').mockResolvedValue(true);
    await renderWithProviders(<EditServiceScreen id="s1" />);
    await fireEvent.press(await screen.findByRole('button', { name: t('common.delete') }));
    expect(await screen.findAllByText(new RegExp(t('services.deleteFailed')))).toHaveLength(2); // save bar + toast
  });

  it('says the service no longer exists on a 404', async () => {
    jest.spyOn(api.services, 'get').mockRejectedValue(new NotFoundError('gone'));
    await renderWithProviders(<EditServiceScreen id="missing" />);
    expect(await screen.findByText(t('services.notFound'))).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: t('common.back') }));
    expect(routerMock.back).toHaveBeenCalled();
  });

  it('shows a retryable error for other failures', async () => {
    jest.spyOn(api.services, 'get').mockRejectedValue(new NetworkError());
    await renderWithProviders(<EditServiceScreen id="s1" />);
    expect(await screen.findByText(t('common.networkError'))).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: t('common.retry') })).toBeOnTheScreen();
  });
});
