/**
 * Hand-written stand-ins for the two modules every screen reaches into: expo-router and the auth context.
 * A test file wires them in with
 *   jest.mock('expo-router', () => jest.requireActual('@/test/router-module'));
 *   jest.mock('@/lib/auth/auth-context', () => jest.requireActual('@/test/auth-module'));
 */
import { jest } from '@jest/globals';

import type { AuthContextValue } from '@/lib/auth/auth-context';
import type { Href } from 'expo-router';

import { user } from './fixtures';

type RouterMock = {
  push: jest.Mock<(href: Href, options?: { withAnchor?: boolean }) => void>;
  navigate: jest.Mock<(href: Href, options?: { withAnchor?: boolean }) => void>;
  replace: jest.Mock<(href: Href) => void>;
  dismissTo: jest.Mock<(href: Href) => void>;
  back: jest.Mock<() => void>;
  canGoBack: jest.Mock<() => boolean>;
};

export const routerMock: RouterMock = {
  push: jest.fn(),
  navigate: jest.fn(),
  replace: jest.fn(),
  dismissTo: jest.fn(),
  back: jest.fn(),
  canGoBack: jest.fn(() => true),
};

let params: Record<string, string> = {};
export function setSearchParams(next: Record<string, string>): void {
  params = next;
}

export const expoRouterModule = {
  router: routerMock,
  useLocalSearchParams: (): Record<string, string> => params,
  usePathname: (): string => '/',
};

export const authState: AuthContextValue = {
  status: 'signedIn',
  user,
  sessionExpired: false,
  signIn: jest.fn(async () => undefined),
  signOut: jest.fn(async () => undefined),
  updatePreferences: jest.fn(async () => undefined),
};

/** Put the auth mock back to "Juri is signed in" (call from beforeEach). */
export function resetAuth(overrides: Partial<AuthContextValue> = {}): void {
  Object.assign(authState, {
    status: 'signedIn',
    user,
    sessionExpired: false,
    signIn: jest.fn(async () => undefined),
    signOut: jest.fn(async () => undefined),
    updatePreferences: jest.fn(async () => undefined),
    ...overrides,
  });
}

export const authModule = {
  useAuth: (): AuthContextValue => authState,
  AuthProvider: ({ children }: { children: unknown }): unknown => children,
};
