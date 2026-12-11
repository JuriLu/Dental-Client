import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, use, useEffect, useState, type PropsWithChildren } from 'react';

import { ApiError, setAuthToken, setUnauthorizedHandler } from '@/lib/api/client';
import { authApi } from '@/lib/api/endpoints';
import { queryClient } from '@/lib/api/query-client';
import { restoreLanguage, setLanguage } from '@/lib/i18n';
import type { Language, Preferences, User } from '@/types/api';

import { tokenStorage } from './token-storage';

const USER_CACHE_KEY = 'manadent.user';

type AuthStatus = 'loading' | 'signedOut' | 'signedIn';

type AuthContextValue = {
  status: AuthStatus;
  user: User | null;
  /** Set when the session ended on its own (expired token), so the login screen can say why. */
  sessionExpired: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  updatePreferences: (patch: Partial<Preferences>) => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

async function applyUser(user: User) {
  await AsyncStorage.setItem(USER_CACHE_KEY, JSON.stringify(user));
  await setLanguage(user.preferences.language);
}

export function AuthProvider({ children }: PropsWithChildren) {
  const [status, setStatus] = useState<AuthStatus>('loading');
  const [user, setUser] = useState<User | null>(null);
  const [sessionExpired, setSessionExpired] = useState(false);

  async function clearSession() {
    setAuthToken(null);
    await Promise.all([tokenStorage.clear(), AsyncStorage.removeItem(USER_CACHE_KEY)]);
    queryClient.clear();
    setUser(null);
    setStatus('signedOut');
  }

  // Restore the session once on launch: cached user first (works offline), then refresh from the API.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      await restoreLanguage();
      const token = await tokenStorage.get();
      if (!token) {
        if (!cancelled) setStatus('signedOut');
        return;
      }
      setAuthToken(token);
      const cached = await AsyncStorage.getItem(USER_CACHE_KEY);
      if (cached && !cancelled) {
        const cachedUser = JSON.parse(cached) as User;
        setUser(cachedUser);
        await setLanguage(cachedUser.preferences.language);
        setStatus('signedIn');
      }
      try {
        const fresh = await authApi.me();
        if (cancelled) return;
        await applyUser(fresh);
        setUser(fresh);
        setStatus('signedIn');
      } catch (error) {
        if (cancelled) return;
        if (error instanceof ApiError && error.status === 401) {
          await clearSession();
        } else if (!cached) {
          // Server unreachable and nothing cached: we can't show anything useful, go to login.
          await clearSession();
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      setSessionExpired(true);
      void clearSession();
    });
    return () => setUnauthorizedHandler(null);
  }, []);

  async function signIn(email: string, password: string) {
    const { token, user: signedIn } = await authApi.login(email.trim(), password);
    setAuthToken(token);
    await tokenStorage.set(token);
    await applyUser(signedIn);
    setSessionExpired(false);
    setUser(signedIn);
    setStatus('signedIn');
  }

  async function signOut() {
    // Fire and forget: the mock server has nothing to revoke, and we sign out locally regardless.
    authApi.logout().catch(() => undefined);
    await clearSession();
  }

  async function updatePreferences(patch: Partial<Preferences>) {
    const previous = user;
    // Optimistic: switch language immediately so the UI responds on tap.
    if (patch.language) await setLanguage(patch.language as Language);
    try {
      const updated = await authApi.updateMe({ preferences: patch });
      await applyUser(updated);
      setUser(updated);
    } catch (error) {
      if (previous) await setLanguage(previous.preferences.language);
      throw error;
    }
  }

  return (
    <AuthContext value={{ status, user, sessionExpired, signIn, signOut, updatePreferences }}>
      {children}
    </AuthContext>
  );
}

export function useAuth() {
  const value = use(AuthContext);
  if (!value) throw new Error('useAuth must be used inside <AuthProvider>');
  return value;
}
