import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
  type UseInfiniteQueryResult,
  type UseMutationResult,
  type UseQueryResult,
} from '@tanstack/react-query';

import { api, type PatientQuery } from '@/lib/api';
import { deleteAll, type BulkResult } from '@/lib/selection/delete-all';
import { queryKeys } from '@/lib/api/query-client';
import type { Appointment, Invoice, Patient, PatientInput, PatientStatus } from '@/types/api';

export const PATIENTS_PAGE_SIZE = 20;

export type PatientFilters = { q: string; status: PatientStatus | 'all' };

/** The patients loaded so far (all pages, in order) and the size of the whole list. */
export type PatientList = { patients: Patient[]; total: number | null };

/** Search and status are applied by the server; sorted by last name, then first name. */
export function usePatients(filters: PatientFilters): UseInfiniteQueryResult<PatientList, Error> {
  const q = filters.q.trim();
  return useInfiniteQuery({
    queryKey: queryKeys.patients.list({ q, status: filters.status }),
    initialPageParam: 1,
    queryFn: ({ pageParam, signal }) => {
      const query: PatientQuery = {
        q: q || undefined,
        status: filters.status === 'all' ? undefined : filters.status,
        _sort: 'lastName,firstName',
        _page: pageParam,
        _limit: PATIENTS_PAGE_SIZE,
      };
      return api.patients.listPage(query, signal);
    },
    getNextPageParam: (last, pages) => {
      const loaded = pages.reduce((sum, page) => sum + page.items.length, 0);
      const more = last.total === null ? last.items.length === PATIENTS_PAGE_SIZE : loaded < last.total;
      return more ? pages.length + 1 : undefined;
    },
    select: (data): PatientList => ({
      patients: data.pages.flatMap((page) => page.items),
      total: data.pages.at(-1)?.total ?? null,
    }),
  });
}

export function usePatient(id: string): UseQueryResult<Patient, Error> {
  return useQuery({
    queryKey: queryKeys.patients.detail(id),
    queryFn: ({ signal }) => api.patients.get(id, signal),
    enabled: id !== '',
  });
}

export function usePatientAppointments(id: string): UseQueryResult<Appointment[], Error> {
  return useQuery({
    queryKey: queryKeys.patients.appointments(id),
    queryFn: ({ signal }) => api.patients.appointments(id, signal),
  });
}

export function usePatientInvoices(id: string): UseQueryResult<Invoice[], Error> {
  return useQuery({
    queryKey: queryKeys.patients.invoices(id),
    queryFn: ({ signal }) => api.patients.invoices(id, signal),
  });
}

export type SavePatientVariables = { id?: string; input: PatientInput };

/** Creates (no id) or replaces (id) a patient, then refreshes every patient query. */
export function useSavePatient(): UseMutationResult<Patient, Error, SavePatientVariables> {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: SavePatientVariables) =>
      id ? api.patients.replace(id, input) : api.patients.create(input),
    onSuccess: (patient) => {
      queryClient.setQueryData(queryKeys.patients.detail(patient.id), patient);
      return queryClient.invalidateQueries({ queryKey: queryKeys.patients.all });
    },
  });
}

type StatusVariables = { id: string; status: PatientStatus };

export function useSetPatientStatus(): UseMutationResult<Patient, Error, StatusVariables> {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status }: StatusVariables) => api.patients.setStatus(id, status),
    onSuccess: (patient) => {
      queryClient.setQueryData(queryKeys.patients.detail(patient.id), patient);
      return queryClient.invalidateQueries({ queryKey: queryKeys.patients.all });
    },
  });
}

/** Fails with a ConflictError (409) when the patient has appointments or invoices. */
/** Deletes several patients at once; the ones the server refuses (they have history) are reported, not thrown. */
export function useDeletePatients(): UseMutationResult<BulkResult<string>, Error, string[]> {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (ids: string[]) => deleteAll(ids, (id) => api.patients.remove(id)),
    onSuccess: ({ deleted }) => {
      for (const id of deleted) queryClient.removeQueries({ queryKey: queryKeys.patients.detail(id) });
      return queryClient.invalidateQueries({ queryKey: queryKeys.patients.all });
    },
  });
}

/** Fails with a ConflictError (409) when the patient has appointments or invoices. */
export function useDeletePatient(): UseMutationResult<void, Error, string> {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.patients.remove(id),
    onSuccess: (_result, id) => {
      queryClient.removeQueries({ queryKey: queryKeys.patients.detail(id) });
      return queryClient.invalidateQueries({ queryKey: queryKeys.patients.all });
    },
  });
}
