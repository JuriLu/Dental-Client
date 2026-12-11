/** Stands in for the auth context module: jest.mock('@/lib/auth/auth-context', () => jest.requireActual('@/test/auth-module')). */
import { authModule } from './mocks';

export const useAuth = authModule.useAuth;
export const AuthProvider = authModule.AuthProvider;
