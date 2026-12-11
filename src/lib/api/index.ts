/**
 * The app's single API entry point. Screens and hooks use `api.*`; nothing else creates clients.
 * Base URL comes from EXPO_PUBLIC_API_URL — see .env.example.
 */
import { FetchHttpClient } from './fetch-http-client';
import type { HttpClient } from './http-client';
import { AuthRepository } from './repositories/auth-repository';
import { ClinicRepository } from './repositories/clinic-repository';
import { DashboardRepository } from './repositories/dashboard-repository';
import { ServiceRepository } from './repositories/service-repository';

export const API_URL: string = process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:3001/api';

export const httpClient: HttpClient = new FetchHttpClient({ baseUrl: API_URL });

export const api = {
  auth: new AuthRepository(httpClient),
  clinic: new ClinicRepository(httpClient),
  dashboard: new DashboardRepository(httpClient),
  services: new ServiceRepository(httpClient),
} as const;

export * from './errors';
export type { HttpClient, QueryParams, RequestOptions } from './http-client';
export type { ServiceQuery } from './repositories/service-repository';
