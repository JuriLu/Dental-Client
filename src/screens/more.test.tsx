import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent, screen, waitFor } from '@testing-library/react-native';

import * as confirm from '@/lib/confirm';
import { api } from '@/lib/api';
import i18n from '@/lib/i18n';
import { clinic } from '@/test/fixtures';
import { t } from '@/test/i18n';
import { authState, resetAuth, routerMock } from '@/test/mocks';
import { renderWithProviders, setWindowWidth } from '@/test/render';

import { MoreScreen } from './more';

jest.mock('expo-router', () => jest.requireActual('@/test/router-module'));
jest.mock('@/lib/auth/auth-context', () => jest.requireActual('@/test/auth-module'));

beforeEach(() => {
  resetAuth();
  setWindowWidth(390);
  jest.spyOn(api.clinic, 'get').mockResolvedValue(clinic);
});

describe('MoreScreen', () => {
  it('shows the clinic and the developer credit on phones', async () => {
    await renderWithProviders(<MoreScreen />);
    expect(await screen.findByText(clinic.name)).toBeOnTheScreen();
    expect(screen.getByText(i18n.t('common.developedBy', { name: 'Jurgen Lubonja', year: '2026' }))).toBeOnTheScreen();
  });

  it('shows who is signed in', async () => {
    await renderWithProviders(<MoreScreen />);
    expect(screen.getByText('Juri Admin')).toBeOnTheScreen();
    expect(screen.getByText(i18n.t('more.signedInAs', { email: 'admin@manadent.example' }))).toBeOnTheScreen();
  });

  it.each([
    ['more.clinicProfile', '/more/clinic'],
    ['more.services', '/more/services'],
    ['more.preferences', '/more/preferences'],
  ] as const)('opens %s', async (titleKey, href) => {
    await renderWithProviders(<MoreScreen />);
    await fireEvent.press(screen.getByRole('button', { name: new RegExp(t(titleKey)) }));
    expect(routerMock.push).toHaveBeenCalledWith(href);
  });

  it('signs out after the user confirms', async () => {
    jest.spyOn(confirm, 'confirmAsync').mockResolvedValue(true);
    await renderWithProviders(<MoreScreen />);
    await fireEvent.press(screen.getByRole('button', { name: t('common.signOut') }));
    await waitFor(() => expect(authState.signOut).toHaveBeenCalledTimes(1));
  });

  it('stays signed in when the user cancels', async () => {
    jest.spyOn(confirm, 'confirmAsync').mockResolvedValue(false);
    await renderWithProviders(<MoreScreen />);
    await fireEvent.press(screen.getByRole('button', { name: t('common.signOut') }));
    await waitFor(() => expect(confirm.confirmAsync).toHaveBeenCalled());
    expect(authState.signOut).not.toHaveBeenCalled();
  });
});
