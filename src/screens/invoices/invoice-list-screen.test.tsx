import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent, screen, waitFor } from '@testing-library/react-native';

import { api } from '@/lib/api';
import { confirmAsync } from '@/lib/confirm';
import { invoice } from '@/test/fixtures';
import { t } from '@/test/i18n';
import { resetAuth, routerMock } from '@/test/mocks';
import { renderWithProviders, setWindowWidth } from '@/test/render';

import { InvoiceListScreen } from './invoice-list-screen';

jest.mock('expo-router', () => jest.requireActual('@/test/router-module'));
jest.mock('@/lib/confirm', () => ({ confirmAsync: jest.fn() }));
jest.mock('@/lib/auth/auth-context', () => jest.requireActual('@/test/auth-module'));

const second = invoice({
  id: 'i2',
  number: 'PF-2026-0002',
  currency: 'EUR',
  total: 210,
  status: 'accepted',
  patientSnapshot: { ...invoice().patientSnapshot, firstName: 'Laura', lastName: 'Bianchi' },
});

beforeEach(() => {
  jest.mocked(confirmAsync).mockResolvedValue(true);
  resetAuth();
});

describe('InvoiceListScreen', () => {
  it.each([
    ['phones', 390],
    ['wide screens', 1280],
  ])('lists the invoices, newest first, and opens one (%s)', async (_label, width) => {
    setWindowWidth(width);
    const listPage = jest.spyOn(api.invoices, 'listPage').mockResolvedValue({ items: [invoice(), second], total: 2 });
    await renderWithProviders(<InvoiceListScreen />);
    expect(await screen.findByText('Laura Bianchi')).toBeOnTheScreen();
    expect(screen.getByText(t('invoices.total', { count: 2 }))).toBeOnTheScreen();
    expect(listPage).toHaveBeenCalledWith(expect.objectContaining({ _sort: 'issueDate,number', _order: 'desc,desc', _page: 1 }), expect.anything());
    await fireEvent.press(screen.getByRole('button', { name: /^PF-2026-0002, Laura Bianchi/ }));
    expect(routerMock.push).toHaveBeenCalledWith({ pathname: '/invoices/[id]', params: { id: 'i2' } });
  });

  it.each([
    ['phones', 390],
    ['wide screens', 1280],
  ])('folds duplicates under their original until asked (%s)', async (_label, width) => {
    setWindowWidth(width);
    const copy = invoice({ id: 'i3', number: 'PF-2026-0003', duplicateOf: 'i1' });
    jest.spyOn(api.invoices, 'listPage').mockResolvedValue({ items: [copy, invoice()], total: 2 });
    await renderWithProviders(<InvoiceListScreen />);
    const show = await screen.findByRole('button', { name: t('invoices.showDuplicates', { number: 'PF-2026-0001', count: 1 }) });
    expect(screen.queryByText(t('invoices.duplicated'))).not.toBeOnTheScreen();
    await fireEvent.press(show);
    expect(screen.getByText(t('invoices.duplicated'))).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: /^PF-2026-0003,/ }));
    expect(routerMock.push).toHaveBeenCalledWith({ pathname: '/invoices/[id]', params: { id: 'i3' } });
    await fireEvent.press(screen.getByRole('button', { name: t('invoices.hideDuplicates', { number: 'PF-2026-0001' }) }));
    expect(screen.queryByText(t('invoices.duplicated'))).not.toBeOnTheScreen();
  });

  it('filters by status and currency on the server', async () => {
    setWindowWidth(1280);
    const listPage = jest.spyOn(api.invoices, 'listPage').mockResolvedValue({ items: [], total: 0 });
    await renderWithProviders(<InvoiceListScreen />);
    await waitFor(() => expect(listPage).toHaveBeenCalled());
    await fireEvent.press(screen.getByRole('button', { name: t('invoiceStatus.expired') }));
    await waitFor(() => expect(listPage).toHaveBeenLastCalledWith(expect.objectContaining({ status: 'issued', validUntil_lte: expect.any(String) }), expect.anything()));
    await fireEvent.press(screen.getByRole('radio', { name: 'EUR' }));
    await waitFor(() => expect(listPage).toHaveBeenLastCalledWith(expect.objectContaining({ currency: 'EUR' }), expect.anything()));
    expect(await screen.findByText(t('invoices.noMatches'))).toBeOnTheScreen();
  });

  it('invites to create the first one when there are none', async () => {
    setWindowWidth(390);
    jest.spyOn(api.invoices, 'listPage').mockResolvedValue({ items: [], total: 0 });
    await renderWithProviders(<InvoiceListScreen />);
    expect(await screen.findByText(t('invoices.emptyTitle'))).toBeOnTheScreen();
    await fireEvent.press(screen.getAllByRole('button', { name: t('invoices.newInvoice') })[0]!);
    expect(routerMock.push).toHaveBeenCalledWith('/invoices/new');
  });

  it('offers a retry when the list cannot load', async () => {
    setWindowWidth(390);
    jest.spyOn(api.invoices, 'listPage').mockRejectedValueOnce(new Error('down')).mockResolvedValue({ items: [invoice()], total: 1 });
    await renderWithProviders(<InvoiceListScreen />);
    await fireEvent.press(await screen.findByRole('button', { name: t('common.retry') }));
    expect(await screen.findByText('Ana Berisha')).toBeOnTheScreen();
  });

  it('selects pro-formas and deletes them together', async () => {
    setWindowWidth(390);
    jest.spyOn(api.invoices, 'listPage').mockResolvedValue({ items: [invoice(), second], total: 2 });
    const remove = jest.spyOn(api.invoices, 'remove').mockResolvedValue(undefined);
    await renderWithProviders(<InvoiceListScreen />);
    await screen.findByText('Laura Bianchi');
    await fireEvent.press(screen.getByRole('button', { name: t('common.select') }));
    await fireEvent.press(screen.getByRole('checkbox', { name: /^PF-2026-0002/ }));
    expect(routerMock.push).not.toHaveBeenCalled();
    await fireEvent.press(screen.getByRole('button', { name: t('common.deleteSelected', { count: 1 }) }));
    await waitFor(() => expect(remove).toHaveBeenCalledWith('i2'));
    expect(remove).toHaveBeenCalledTimes(1);
  });

  it('starts selecting when a pro-forma is pressed and held', async () => {
    setWindowWidth(390);
    jest.spyOn(api.invoices, 'listPage').mockResolvedValue({ items: [invoice(), second], total: 2 });
    await renderWithProviders(<InvoiceListScreen />);
    await fireEvent(await screen.findByRole('button', { name: /^PF-2026-0002/ }), 'longPress');
    expect(screen.getByRole('checkbox', { name: /^PF-2026-0002/ })).toBeChecked();
    expect(screen.getByRole('button', { name: t('common.deleteSelected', { count: 1 }) })).toBeOnTheScreen();
  });
});
