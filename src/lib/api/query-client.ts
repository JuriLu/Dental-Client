import { QueryClient } from '@tanstack/react-query';

import { ApiError } from './errors';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      // Retry network hiccups, never 4xx (validation/auth/not found won't fix themselves).
      retry: (failureCount, error) =>
        failureCount < 2 && !(error instanceof ApiError && error.status >= 400 && error.status < 500),
    },
  },
});

/** Every React Query key in one place, so invalidation can't drift from the queries. */
export const queryKeys = {
  dashboard: (date?: string) => ['dashboard', date ?? 'today'] as const,
  clinic: ['clinic'] as const,
  services: {
    all: ['services'] as const,
    list: () => ['services', 'list'] as const,
    detail: (id: string) => ['services', 'detail', id] as const,
  },
} as const;
