import type { Appointment, AppointmentInput, AppointmentStatus, AppointmentWithPatient } from '@/types/api';

import { CrudRepository } from './crud-repository';

export type AppointmentQuery = {
  start_gte?: string;
  start_lte?: string;
  patientId?: string;
  status?: AppointmentStatus;
  _sort?: string;
  _order?: 'asc' | 'desc';
  _expand?: 'patient';
};

/** The schedule (`/appointments`). */
export class AppointmentRepository extends CrudRepository<Appointment, AppointmentInput, AppointmentQuery> {
  protected override readonly path: string = '/appointments';

  /** Appointments starting in `[from, to)`, oldest first, each with its patient. */
  public between(from: Date, to: Date, signal?: AbortSignal): Promise<AppointmentWithPatient[]> {
    return this.http.request<AppointmentWithPatient[]>(this.path, {
      // The server only has inclusive bounds; 1 ms before `to` makes the end exclusive.
      query: { start_gte: from.toISOString(), start_lte: new Date(to.getTime() - 1).toISOString(), _sort: 'start', _expand: 'patient' },
      signal,
    });
  }

  public getWithPatient(id: string, signal?: AbortSignal): Promise<AppointmentWithPatient> {
    return this.http.request<AppointmentWithPatient>(this.itemPath(id), { query: { _expand: 'patient' }, signal });
  }

  public setStatus(id: string, status: AppointmentStatus): Promise<Appointment> {
    return this.update(id, { status });
  }
}
