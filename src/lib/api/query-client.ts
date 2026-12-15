import { QueryClient } from '@tanstack/react-query';

import { ApiError } from './errors';

export const queryClient: QueryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      // Another device may change the data: look again on return, and regularly while the app is in front.
      refetchOnWindowFocus: 'always',
      refetchInterval: 15_000,
      // Retry network hiccups, never 4xx (validation/auth/not found won't fix themselves).
      retry: (failureCount, error) => failureCount < 2 && !(error instanceof ApiError && error.isClientError),
    },
  },
});

/** Every React Query key in one place, so invalidation can't drift from the queries. */
export const queryKeys = {
  dashboard: (date?: string) => ['dashboard', date ?? 'today'] as const,
  clinic: ['clinic'] as const,
  appointments: {
    all: ['appointments'] as const,
    range: (from: string, to: string) => ['appointments', 'range', from, to] as const,
    detail: (id: string) => ['appointments', 'detail', id] as const,
  },
  patients: {
    all: ['patients'] as const,
    list: (filters: { q: string; status: string }) => ['patients', 'list', filters] as const,
    detail: (id: string) => ['patients', 'detail', id] as const,
    appointments: (id: string) => ['patients', 'detail', id, 'appointments'] as const,
    invoices: (id: string) => ['patients', 'detail', id, 'invoices'] as const,
  },
  invoices: {
    all: ['invoices'] as const,
    list: (filters: { q: string; status: string; currency: string }) => ['invoices', 'list', filters] as const,
    detail: (id: string) => ['invoices', 'detail', id] as const,
    ofAppointment: (appointmentId: string) => ['invoices', 'appointment', appointmentId] as const,
  },
  services: {
    all: ['services'] as const,
    list: () => ['services', 'list'] as const,
    detail: (id: string) => ['services', 'detail', id] as const,
  },
} as const;
