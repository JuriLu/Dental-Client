import type { Clinic, ClinicInput } from '@/types/api';

import type { HttpClient } from '../http-client';

/** The clinic profile and settings: a single resource (`/clinic`), not a collection. */
export class ClinicRepository {
  private readonly path: string = '/clinic';

  public constructor(private readonly http: HttpClient) {}

  public get(signal?: AbortSignal): Promise<Clinic> {
    return this.http.request<Clinic>(this.path, { signal });
  }

  /** Replaces the whole profile (PUT), so nested objects never merge half-way. */
  public replace(input: ClinicInput): Promise<Clinic> {
    return this.http.request<Clinic>(this.path, { method: 'PUT', body: input });
  }
}
