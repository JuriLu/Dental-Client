import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import { NetworkError, UnauthorizedError } from '@/lib/api';
import i18n from '@/lib/i18n';
import { t } from '@/test/i18n';
import { authState, resetAuth } from '@/test/mocks';

import { LoginScreen } from './login';

jest.mock('@/lib/auth/auth-context', () => jest.requireActual('@/test/auth-module'));


beforeEach(() => resetAuth({ status: 'signedOut', user: null }));
afterEach(async () => {
  await i18n.changeLanguage('en');
});

async function fill(email: string, password: string): Promise<void> {
  await fireEvent.changeText(screen.getByLabelText(t('auth.email')), email);
  await fireEvent.changeText(screen.getByLabelText(t('auth.password')), password);
}

describe('LoginScreen', () => {
  it('asks for both fields instead of submitting an empty form', async () => {
    await render(<LoginScreen />);
    await fireEvent.press(screen.getByRole('button', { name: t('auth.submit') }));
    expect(await screen.findAllByText(t('common.required'))).toHaveLength(2);
    expect(authState.signIn).not.toHaveBeenCalled();
  });

  it('rejects a malformed email', async () => {
    await render(<LoginScreen />);
    await fill('not-an-email', 'pw');
    await fireEvent.press(screen.getByRole('button', { name: t('auth.submit') }));
    expect(await screen.findByText(t('auth.invalidEmail'))).toBeOnTheScreen();
    expect(authState.signIn).not.toHaveBeenCalled();
  });

  it('signs in with the typed credentials', async () => {
    await render(<LoginScreen />);
    await fill('admin@manadent.example', 'secret');
    await fireEvent.press(screen.getByRole('button', { name: t('auth.submit') }));
    await waitFor(() => expect(authState.signIn).toHaveBeenCalledWith('admin@manadent.example', 'secret'));
  });

  it('explains wrong credentials', async () => {
    authState.signIn = jest.fn(async () => {
      throw new UnauthorizedError('bad');
    });
    await render(<LoginScreen />);
    await fill('admin@manadent.example', 'wrong');
    await fireEvent.press(screen.getByRole('button', { name: t('auth.submit') }));
    expect(await screen.findByText(t('auth.invalidCredentials'))).toBeOnTheScreen();
  });

  it('explains a network failure', async () => {
    authState.signIn = jest.fn(async () => {
      throw new NetworkError();
    });
    await render(<LoginScreen />);
    await fill('admin@manadent.example', 'pw');
    await fireEvent.press(screen.getByRole('button', { name: t('auth.submit') }));
    expect(await screen.findByText(t('common.networkError'))).toBeOnTheScreen();
  });

  it('tells the user when the session expired', async () => {
    resetAuth({ status: 'signedOut', user: null, sessionExpired: true });
    await render(<LoginScreen />);
    expect(screen.getByText(t('auth.sessionExpired'))).toBeOnTheScreen();
  });

  it('switches the language from the chips', async () => {
    await render(<LoginScreen />);
    await fireEvent.press(screen.getByRole('radio', { name: t('languages.it') }));
    await waitFor(() => expect(i18n.language).toBe('it'));
  });
});
