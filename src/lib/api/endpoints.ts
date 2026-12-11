import type { Dashboard, LoginResponse, Preferences, User } from '@/types/api';

import { apiRequest } from './client';

export const authApi = {
  login: (email: string, password: string) =>
    apiRequest<LoginResponse>('/auth/login', { method: 'POST', body: { email, password } }),
  logout: () => apiRequest<void>('/auth/logout', { method: 'POST' }),
  me: () => apiRequest<User>('/me'),
  updateMe: (patch: Partial<Pick<User, 'firstName' | 'lastName' | 'email'>> & { preferences?: Partial<Preferences> }) =>
    apiRequest<User>('/me', { method: 'PATCH', body: patch }),
};

export const dashboardApi = {
  get: (date?: string) => apiRequest<Dashboard>('/dashboard', { query: { date } }),
};
