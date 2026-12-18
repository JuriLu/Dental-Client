/**
 * The app's single API entry point. Screens and hooks use `api.*`; nothing else creates clients.
 * Base URL comes from EXPO_PUBLIC_API_URL — see .env.example.
 */
import Constants from 'expo-constants';
import { Platform } from 'react-native';

import i18n from '@/lib/i18n';
import { toast } from '@/lib/toast/toast-center';

import { FetchHttpClient } from './fetch-http-client';
import { requireSecureApiUrl } from './require-secure-api-url';
import { createServerStartingNotice } from './server-starting-notice';
import type { HttpClient } from './http-client';
import { AppointmentRepository } from './repositories/appointment-repository';
import { AuthRepository } from './repositories/auth-repository';
import { ClinicRepository } from './repositories/clinic-repository';
import { DashboardRepository } from './repositories/dashboard-repository';
import { InvoiceRepository } from './repositories/invoice-repository';
import { PatientRepository } from './repositories/patient-repository';
import { ServiceRepository } from './repositories/service-repository';
import { resolveApiUrl } from './resolve-api-url';

export const API_URL: string = requireSecureApiUrl(
  resolveApiUrl(
    process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:3002/api',
    // Only set while developing, and only meaningful on a device.
    Platform.OS === 'web' ? undefined : Constants.expoConfig?.hostUri,
  ),
  __DEV__,
);

const serverStartingNotice = createServerStartingNotice(toast, () => i18n.t('common.serverStarting'));

export const httpClient: HttpClient = new FetchHttpClient({ baseUrl: API_URL, onSlowChange: serverStartingNotice });

export const api = {
  appointments: new AppointmentRepository(httpClient),
  auth: new AuthRepository(httpClient),
  clinic: new ClinicRepository(httpClient),
  dashboard: new DashboardRepository(httpClient),
  invoices: new InvoiceRepository(httpClient),
  patients: new PatientRepository(httpClient),
  services: new ServiceRepository(httpClient),
} as const;

export * from './errors';
export type { HttpClient, Page, QueryParams, RequestOptions } from './http-client';
export type { AppointmentQuery } from './repositories/appointment-repository';
export type { InvoiceQuery } from './repositories/invoice-repository';
export type { PatientQuery } from './repositories/patient-repository';
export type { ServiceQuery } from './repositories/service-repository';
