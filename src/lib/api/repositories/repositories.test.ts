import { describe, expect, it, vi } from 'vitest';

import { clinic } from '@/test/fixtures';
import type { ServiceInput } from '@/types/api';

import type { HttpClient, Page, RequestOptions } from '../http-client';
import { AppointmentRepository } from './appointment-repository';
import { AuthRepository } from './auth-repository';
import { ClinicRepository } from './clinic-repository';
import { DashboardRepository } from './dashboard-repository';
import { InvoiceRepository } from './invoice-repository';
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

const input: ServiceInput = { name: 'Filling', translations: { en: null, it: null, sq: null }, category: null, prices: { ALL: 5000, EUR: 45 }, active: true };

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

describe('AppointmentRepository', () => {
  it('asks for a range with patients, end exclusive, and patches the status', async () => {
    const http = fakeHttp();
    const repo = new AppointmentRepository(http);
    const from = new Date(Date.UTC(2026, 11, 14));
    const to = new Date(Date.UTC(2026, 11, 21));
    await repo.between(from, to);
    await repo.getWithPatient('a1');
    await repo.setStatus('a1', 'completed');
    expect(http.calls).toEqual([
      [
        '/appointments',
        {
          query: { start_gte: '2026-12-14T00:00:00.000Z', start_lte: '2026-12-20T23:59:59.999Z', _sort: 'start', _expand: 'patient' },
          signal: undefined,
        },
      ],
      ['/appointments/a1', { query: { _expand: 'patient' }, signal: undefined }],
      ['/appointments/a1', { method: 'PATCH', body: { status: 'completed' } }],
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

describe('the remaining calls', () => {
  it('signs out, reads the profile, and asks for today’s dashboard without a date', async () => {
    const http = fakeHttp();
    await new AuthRepository(http).logout();
    await new AuthRepository(http).me();
    await new DashboardRepository(http).get();
    expect(http.calls).toEqual([
      ['/auth/logout', { method: 'POST' }],
      ['/me', { signal: undefined }],
      ['/dashboard', { query: { date: undefined }, signal: undefined }],
    ]);
  });
});

describe('InvoiceRepository', () => {
  it('pages the list and changes the status with a PATCH', async () => {
    const http = fakeHttp();
    const repo = new InvoiceRepository(http);
    await repo.listPage({ status: 'issued', _page: 2 });
    await repo.setStatus('i1', 'accepted');
    await repo.remove('i1');
    expect(http.calls.map(([path, options]) => [options?.method ?? 'GET', path])).toEqual([
      ['GET', '/invoices'],
      ['PATCH', '/invoices/i1'],
      ['DELETE', '/invoices/i1'],
    ]);
    expect(http.calls[0]![1]?.query).toEqual({ status: 'issued', _page: 2 });
    expect(http.calls[1]![1]?.body).toEqual({ status: 'accepted' });
  });
});
