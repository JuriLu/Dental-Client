import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, renderHook, type RenderHookResult, type RenderResult } from '@testing-library/react-native';
import type { JSX, ReactElement, ReactNode } from 'react';
import { Dimensions } from 'react-native';

import { ToastHost } from '@/components/toast-host';

/** A query client that never retries and never caches between tests. */
export function createTestQueryClient(): QueryClient {
  return new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: Infinity }, mutations: { retry: false, gcTime: Infinity } } });
}

type Providers = { queryClient?: QueryClient };

function wrapperFor({ queryClient = createTestQueryClient() }: Providers): (props: { children: ReactNode }) => JSX.Element {
  return function Wrapper({ children }: { children: ReactNode }): JSX.Element {
    return (
      <QueryClientProvider client={queryClient}>
        {children}
        <ToastHost />
      </QueryClientProvider>
    );
  };
}

/** Render a component inside the providers every screen expects (React Query), with the toasts drawn. */
export function renderWithProviders(ui: ReactElement, providers: Providers = {}): Promise<RenderResult> {
  return render(ui, { wrapper: wrapperFor(providers) });
}

/** renderHook with the same providers. */
export function renderHookWithProviders<Result, Props>(
  hook: (props: Props) => Result,
  providers: Providers = {},
): Promise<RenderHookResult<Result, Props>> {
  return renderHook(hook, { wrapper: wrapperFor(providers) });
}

/** Resize the (mocked) window, e.g. 390 = phone, 900 = tablet, 1280 = desktop. */
export function setWindowWidth(width: number): void {
  Dimensions.set({ window: { width, height: 800, scale: 1, fontScale: 1 } });
}
