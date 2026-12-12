import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import type { JSX, ReactNode } from 'react';

import { api, NetworkError, UnauthorizedError } from '@/lib/api';
import i18n from '@/lib/i18n';
import { user } from '@/test/fixtures';

import { AuthProvider, useAuth } from './auth-context';
import { tokenStorage } from './token-storage';

function wrapper({ children }: { children: ReactNode }): JSX.Element {
  return <AuthProvider>{children}</AuthProvider>;
}

function stubStorage(token: string | null): { set: jest.Mock; clear: jest.Mock } {
  const set = jest.fn(async () => undefined);
  const clear = jest.fn(async () => undefined);
  jest.spyOn(tokenStorage, 'get').mockResolvedValue(token);
  jest.spyOn(tokenStorage, 'set').mockImplementation(set);
  jest.spyOn(tokenStorage, 'clear').mockImplementation(clear);
  return { set, clear };
}

beforeEach(async () => {
  await AsyncStorage.clear();
});
afterEach(async () => {
  await i18n.changeLanguage('en');
});

describe('useAuth', () => {
  it('throws outside the provider', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => undefined);
    await expect(renderHook(() => useAuth())).rejects.toThrow('inside <AuthProvider>');
  });
});

describe('AuthProvider start-up', () => {
  it('is signed out when there is no stored token', async () => {
    stubStorage(null);
    const { result } = await renderHook(() => useAuth(), { wrapper });
    await waitFor(() => expect(result.current.status).toBe('signedOut'));
    expect(result.current.user).toBeNull();
  });

  it('signs in from a stored token and refreshes the user', async () => {
    stubStorage('tok');
    jest.spyOn(api.auth, 'me').mockResolvedValue(user);
    const { result } = await renderHook(() => useAuth(), { wrapper });
    await waitFor(() => expect(result.current.status).toBe('signedIn'));
    expect(result.current.user).toEqual(user);
  });

  it('signs out when the server says the token is no longer valid', async () => {
    const { clear } = stubStorage('old');
    jest.spyOn(api.auth, 'me').mockRejectedValue(new UnauthorizedError('expired'));
    const { result } = await renderHook(() => useAuth(), { wrapper });
    await waitFor(() => expect(result.current.status).toBe('signedOut'));
    expect(clear).toHaveBeenCalled();
  });

  it('keeps the cached user when the server is unreachable', async () => {
    stubStorage('tok');
    await AsyncStorage.setItem('manadent.user', JSON.stringify(user));
    jest.spyOn(api.auth, 'me').mockRejectedValue(new NetworkError());
    const { result } = await renderHook(() => useAuth(), { wrapper });
    await waitFor(() => expect(result.current.status).toBe('signedIn'));
    expect(result.current.user).toEqual(user);
  });

  it('goes to sign-in when offline with nothing cached', async () => {
    stubStorage('tok');
    jest.spyOn(api.auth, 'me').mockRejectedValue(new NetworkError());
    const { result } = await renderHook(() => useAuth(), { wrapper });
    await waitFor(() => expect(result.current.status).toBe('signedOut'));
  });
});

describe('AuthProvider actions', () => {
  async function signedOut(): Promise<ReturnType<typeof renderHook<ReturnType<typeof useAuth>, unknown>>> {
    stubStorage(null);
    const hook = await renderHook(() => useAuth(), { wrapper });
    await waitFor(() => expect(hook.result.current.status).toBe('signedOut'));
    return hook;
  }

  it('signIn trims the email, stores the token and applies the user language', async () => {
    const hook = await signedOut();
    const login = jest.spyOn(api.auth, 'login').mockResolvedValue({
      token: 'new-token',
      user: { ...user, preferences: { ...user.preferences, language: 'it' } },
    });
    await act(async () => {
      await hook.result.current.signIn('  admin@manadent.example ', 'pw');
    });
    expect(login).toHaveBeenCalledWith('admin@manadent.example', 'pw');
    expect(tokenStorage.set).toHaveBeenCalledWith('new-token');
    expect(hook.result.current.status).toBe('signedIn');
    expect(i18n.language).toBe('it');
  });

  it('signIn passes a rejection on and stays signed out', async () => {
    const hook = await signedOut();
    jest.spyOn(api.auth, 'login').mockRejectedValue(new UnauthorizedError('bad'));
    await act(async () => {
      await expect(hook.result.current.signIn('a@b.c', 'x')).rejects.toBeInstanceOf(UnauthorizedError);
    });
    expect(hook.result.current.status).toBe('signedOut');
  });

  it('signOut clears the stored token and the user', async () => {
    const hook = await signedOut();
    jest.spyOn(api.auth, 'login').mockResolvedValue({ token: 't', user });
    jest.spyOn(api.auth, 'logout').mockResolvedValue(undefined);
    await act(async () => {
      await hook.result.current.signIn('a@b.c', 'x');
    });
    await act(async () => {
      await hook.result.current.signOut();
    });
    expect(tokenStorage.clear).toHaveBeenCalled();
    expect(hook.result.current.status).toBe('signedOut');
    expect(hook.result.current.user).toBeNull();
  });

  it('updatePreferences saves via the API and updates the user', async () => {
    const hook = await signedOut();
    jest.spyOn(api.auth, 'login').mockResolvedValue({ token: 't', user });
    await act(async () => {
      await hook.result.current.signIn('a@b.c', 'x');
    });
    const updated = { ...user, preferences: { ...user.preferences, weekStartsOn: 0 as const } };
    const updateMe = jest.spyOn(api.auth, 'updateMe').mockResolvedValue(updated);
    await act(async () => {
      await hook.result.current.updatePreferences({ weekStartsOn: 0 });
    });
    expect(updateMe).toHaveBeenCalledWith({ preferences: { weekStartsOn: 0 } });
    expect(hook.result.current.user?.preferences.weekStartsOn).toBe(0);
  });

  it('updatePreferences puts the language back when saving fails', async () => {
    const hook = await signedOut();
    jest.spyOn(api.auth, 'login').mockResolvedValue({ token: 't', user });
    await act(async () => {
      await hook.result.current.signIn('a@b.c', 'x');
    });
    jest.spyOn(api.auth, 'updateMe').mockRejectedValue(new NetworkError());
    await act(async () => {
      await expect(hook.result.current.updatePreferences({ language: 'sq' })).rejects.toBeInstanceOf(NetworkError);
    });
    expect(i18n.language).toBe('en');
  });
});
