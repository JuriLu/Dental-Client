import type { Dashboard } from '@/types/api';

import type { HttpClient } from '../http-client';

export class DashboardRepository {
  public constructor(private readonly http: HttpClient) {}

  /** @param date `YYYY-MM-DD`; defaults to today on the server. */
  public get(date?: string, signal?: AbortSignal): Promise<Dashboard> {
    return this.http.request<Dashboard>('/dashboard', { query: { date }, signal });
  }
}
