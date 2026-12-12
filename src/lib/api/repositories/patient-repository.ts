import type { Appointment, Invoice, Patient, PatientInput, PatientStatus } from '@/types/api';

import type { Page } from '../http-client';

import { CrudRepository } from './crud-repository';

export type PatientQuery = {
  /** Full-text search over name, phone, code, … */
  q?: string;
  status?: PatientStatus;
  _sort?: string;
  _order?: 'asc' | 'desc';
  _page?: number;
  _limit?: number;
};

/** The patient register (`/patients`). */
export class PatientRepository extends CrudRepository<Patient, PatientInput, PatientQuery> {
  protected override readonly path: string = '/patients';

  /** One page of patients plus the total, for the infinite list. */
  public listPage(query: PatientQuery, signal?: AbortSignal): Promise<Page<Patient>> {
    return this.http.requestPage<Patient>(this.path, { query, signal });
  }

  /** Patients are deactivated, not deleted, once they have history. */
  public setStatus(id: string, status: PatientStatus): Promise<Patient> {
    return this.update(id, { status });
  }

  public appointments(id: string, signal?: AbortSignal): Promise<Appointment[]> {
    return this.http.request<Appointment[]>(`${this.itemPath(id)}/appointments`, {
      query: { _sort: 'start', _order: 'desc' },
      signal,
    });
  }

  public invoices(id: string, signal?: AbortSignal): Promise<Invoice[]> {
    return this.http.request<Invoice[]>(`${this.itemPath(id)}/invoices`, {
      query: { _sort: 'issueDate', _order: 'desc' },
      signal,
    });
  }
}
