import { describe, expect, it } from 'vitest';

import { NetworkError, ValidationError } from './errors';
import { queryClient, queryKeys } from './query-client';

type Retry = (failureCount: number, error: Error) => boolean;

describe('queryClient', () => {
  const retry = queryClient.getDefaultOptions().queries?.retry as Retry; // set as a function in query-client.ts

  it('retries a network failure twice', () => {
    expect(retry(0, new NetworkError())).toBe(true);
    expect(retry(1, new NetworkError())).toBe(true);
    expect(retry(2, new NetworkError())).toBe(false);
  });

  it('never retries a request the server refused', () => {
    expect(retry(0, new ValidationError('m'))).toBe(false);
  });

  it('keeps data fresh for half a minute', () => {
    expect(queryClient.getDefaultOptions().queries?.staleTime).toBe(30_000);
  });
});

describe('queryKeys', () => {
  it('nests each resource under a prefix that invalidates all of it', () => {
    const startsWith = (key: readonly unknown[], prefix: readonly unknown[]): void => {
      expect(key.slice(0, prefix.length)).toEqual(prefix);
    };
    startsWith(queryKeys.appointments.range('a', 'b'), queryKeys.appointments.all);
    startsWith(queryKeys.appointments.detail('1'), queryKeys.appointments.all);
    startsWith(queryKeys.patients.list({ q: '', status: 'all' }), queryKeys.patients.all);
    startsWith(queryKeys.patients.appointments('1'), queryKeys.patients.detail('1'));
    startsWith(queryKeys.patients.invoices('1'), queryKeys.patients.detail('1'));
    startsWith(queryKeys.services.list(), queryKeys.services.all);
    startsWith(queryKeys.services.detail('1'), queryKeys.services.all);
  });

  it('names the dashboard of today when no date is given', () => {
    expect(queryKeys.dashboard()).toEqual(['dashboard', 'today']);
    expect(queryKeys.dashboard('2026-12-12')).toEqual(['dashboard', '2026-12-12']);
  });
});
