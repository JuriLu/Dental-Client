import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import * as confirm from '@/lib/confirm';
import i18n from '@/lib/i18n';
import { t } from '@/test/i18n';
import { authState, resetAuth, routerMock } from '@/test/mocks';

import { MoreScreen } from './more';

jest.mock('expo-router', () => jest.requireActual('@/test/router-module'));
jest.mock('@/lib/auth/auth-context', () => jest.requireActual('@/test/auth-module'));


beforeEach(() => resetAuth());

describe('MoreScreen', () => {
  it('shows who is signed in', async () => {
    await render(<MoreScreen />);
    expect(screen.getByText('Juri Admin')).toBeOnTheScreen();
    expect(screen.getByText(i18n.t('more.signedInAs', { email: 'admin@manadent.example' }))).toBeOnTheScreen();
  });

  it.each([
    ['more.clinicProfile', '/more/clinic'],
    ['more.services', '/more/services'],
    ['more.preferences', '/more/preferences'],
  ] as const)('opens %s', async (titleKey, href) => {
    await render(<MoreScreen />);
    await fireEvent.press(screen.getByRole('button', { name: new RegExp(t(titleKey)) }));
    expect(routerMock.push).toHaveBeenCalledWith(href);
  });

  it('signs out after the user confirms', async () => {
    jest.spyOn(confirm, 'confirmAsync').mockResolvedValue(true);
    await render(<MoreScreen />);
    await fireEvent.press(screen.getByRole('button', { name: t('common.signOut') }));
    await waitFor(() => expect(authState.signOut).toHaveBeenCalledTimes(1));
  });

  it('stays signed in when the user cancels', async () => {
    jest.spyOn(confirm, 'confirmAsync').mockResolvedValue(false);
    await render(<MoreScreen />);
    await fireEvent.press(screen.getByRole('button', { name: t('common.signOut') }));
    await waitFor(() => expect(confirm.confirmAsync).toHaveBeenCalled());
    expect(authState.signOut).not.toHaveBeenCalled();
  });
});
