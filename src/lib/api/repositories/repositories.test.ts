import { describe, expect, it, vi } from 'vitest';

import { clinic } from '@/test/fixtures';
import type { ServiceInput } from '@/types/api';

import type { HttpClient, Page, RequestOptions } from '../http-client';
import { AuthRepository } from './auth-repository';
import { ClinicRepository } from './clinic-repository';
import { DashboardRepository } from './dashboard-repository';
import { PatientRepository } from './patient-repository';
import { ServiceRepository } from './service-repository';

/** An HttpClient that records calls instead of sending them. */
function fakeHttp(): HttpClient & { calls: [string, RequestOptions | undefined][] } {
  const calls: [string, RequestOptions | undefined][] = [];
  return {
    calls,
    async request<T>(path: string, options?: RequestOptions): Promise<T> {
      calls.push([path, options]);
      return {} as T;
    },
    async requestPage<T>(path: string, options?: RequestOptions): Promise<Page<T>> {
      calls.push([path, options]);
      return { items: [], total: 0 };
    },
    setAuthToken: vi.fn(),
    setUnauthorizedHandler: vi.fn(),
  };
}

const input: ServiceInput = { name: 'Filling', category: null, prices: { ALL: 5000, EUR: 45 }, active: true };

describe('ServiceRepository (CrudRepository)', () => {
  it('maps every CRUD call to the right method and path', async () => {
    const http = fakeHttp();
    const repo = new ServiceRepository(http);
    await repo.list({ _sort: 'name' });
    await repo.get('s 1');
    await repo.create(input);
    await repo.replace('s1', input);
    await repo.setActive('s1', false);
    await repo.remove('s1');

    expect(http.calls.map(([path, options]) => [options?.method ?? 'GET', path])).toEqual([
      ['GET', '/services'],
      ['GET', '/services/s%201'], // ids are URL-encoded
      ['POST', '/services'],
      ['PUT', '/services/s1'],
      ['PATCH', '/services/s1'],
      ['DELETE', '/services/s1'],
    ]);
    expect(http.calls[0]![1]?.query).toEqual({ _sort: 'name' });
    expect(http.calls[4]![1]?.body).toEqual({ active: false });
  });
});

describe('PatientRepository', () => {
  it('uses the paged request for list pages, and the documented sub-resources', async () => {
    const http = fakeHttp();
    const repo = new PatientRepository(http);
    await repo.listPage({ q: 'ana', _page: 2 });
    await repo.setStatus('p1', 'inactive');
    await repo.appointments('p1');
    await repo.invoices('p1');
    expect(http.calls).toEqual([
      ['/patients', { query: { q: 'ana', _page: 2 }, signal: undefined }],
      ['/patients/p1', { method: 'PATCH', body: { status: 'inactive' } }],
      ['/patients/p1/appointments', { query: { _sort: 'start', _order: 'desc' }, signal: undefined }],
      ['/patients/p1/invoices', { query: { _sort: 'issueDate', _order: 'desc' }, signal: undefined }],
    ]);
  });
});

describe('ClinicRepository', () => {
  it('reads and replaces the single /clinic resource', async () => {
    const http = fakeHttp();
    const repo = new ClinicRepository(http);
    await repo.get();
    const { updatedAt: _ignored, ...body } = clinic;
    await repo.replace(body);
    expect(http.calls[0]![0]).toBe('/clinic');
    expect(http.calls[1]).toEqual(['/clinic', { method: 'PUT', body }]);
  });
});

describe('AuthRepository and DashboardRepository', () => {
  it('use the documented endpoints', async () => {
    const http = fakeHttp();
    await new AuthRepository(http).login('a@b.c', 'pw');
    await new AuthRepository(http).updateMe({ preferences: { language: 'sq' } });
    await new DashboardRepository(http).get('2026-12-11');
    expect(http.calls).toEqual([
      ['/auth/login', { method: 'POST', body: { email: 'a@b.c', password: 'pw' } }],
      ['/me', { method: 'PATCH', body: { preferences: { language: 'sq' } } }],
      ['/dashboard', { query: { date: '2026-12-11' }, signal: undefined }],
    ]);
  });
});
