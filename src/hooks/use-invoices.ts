import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
  type UseInfiniteQueryResult,
  type UseMutationResult,
  type UseQueryResult,
} from '@tanstack/react-query';

import { api } from '@/lib/api';
import { queryKeys } from '@/lib/api/query-client';
import { dayKey } from '@/lib/appointments/schedule';
import { invoiceListQuery, type InvoiceFilters } from '@/lib/invoices/invoice-list';
import type { Invoice, InvoiceInput, InvoiceStatus, Language } from '@/types/api';

export const INVOICES_PAGE_SIZE = 20;

/** The invoices loaded so far (all pages, in order) and the size of the whole list. */
export type InvoiceList = { invoices: Invoice[]; total: number | null };

/** Search, status and currency are applied by the server; newest first. */
export function useInvoices(filters: InvoiceFilters): UseInfiniteQueryResult<InvoiceList, Error> {
  const q = filters.q.trim();
  return useInfiniteQuery({
    queryKey: queryKeys.invoices.list({ q, status: filters.status, currency: filters.currency }),
    initialPageParam: 1,
    queryFn: ({ pageParam, signal }) =>
      api.invoices.listPage(invoiceListQuery({ ...filters, q }, dayKey(new Date()), pageParam, INVOICES_PAGE_SIZE), signal),
    getNextPageParam: (last, pages) => {
      const loaded = pages.reduce((sum, page) => sum + page.items.length, 0);
      const more = last.total === null ? last.items.length === INVOICES_PAGE_SIZE : loaded < last.total;
      return more ? pages.length + 1 : undefined;
    },
    select: (data): InvoiceList => ({
      invoices: data.pages.flatMap((page) => page.items),
      total: data.pages.at(-1)?.total ?? null,
    }),
  });
}

/** One invoice; `id` may be empty while the caller does not need one (nothing is fetched). */
export function useInvoice(id: string): UseQueryResult<Invoice, Error> {
  return useQuery({
    queryKey: queryKeys.invoices.detail(id),
    queryFn: ({ signal }) => api.invoices.get(id, signal),
    enabled: id !== '',
  });
}

/** Every list that shows invoices: the global list and the patients' Invoices tabs. */
function refreshInvoices(queryClient: QueryClient, ...patientIds: (string | undefined)[]): Promise<void> {
  return Promise.all([
    queryClient.invalidateQueries({ queryKey: queryKeys.invoices.all }),
    ...[...new Set(patientIds)].map((id) =>
      id ? queryClient.invalidateQueries({ queryKey: queryKeys.patients.invoices(id) }) : undefined,
    ),
  ]).then(() => undefined);
}

export type SaveInvoiceVariables = {
  id?: string;
  input: InvoiceInput;
  /** When editing: the patient it belonged to before, whose list must drop it if the patient changed. */
  previousPatientId?: string;
};

/** Creates (no id) or replaces (id) a pro-forma. The server numbers and totals it. */
export function useSaveInvoice(): UseMutationResult<Invoice, Error, SaveInvoiceVariables> {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: SaveInvoiceVariables) => (id ? api.invoices.replace(id, input) : api.invoices.create(input)),
    onSuccess: (invoice, { previousPatientId }) => {
      queryClient.setQueryData(queryKeys.invoices.detail(invoice.id), invoice);
      // A new number was used: the clinic's "next number" moved on.
      void queryClient.invalidateQueries({ queryKey: queryKeys.clinic });
      return refreshInvoices(queryClient, invoice.patientId, previousPatientId);
    },
  });
}

type StatusVariables = { id: string; status: InvoiceStatus };

/** Changes the status at once on screen; puts it back if the server refuses. */
export function useSetInvoiceStatus(): UseMutationResult<Invoice, Error, StatusVariables, Invoice | undefined> {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status }: StatusVariables) => api.invoices.setStatus(id, status),
    onMutate: async ({ id, status }) => {
      const key = queryKeys.invoices.detail(id);
      await queryClient.cancelQueries({ queryKey: key });
      const previous = queryClient.getQueryData<Invoice>(key);
      if (previous) queryClient.setQueryData(key, { ...previous, status });
      return previous;
    },
    onError: (_error, { id }, previous) => {
      if (previous) queryClient.setQueryData(queryKeys.invoices.detail(id), previous);
    },
    onSuccess: (invoice) => queryClient.setQueryData(queryKeys.invoices.detail(invoice.id), invoice),
    onSettled: (invoice) => refreshInvoices(queryClient, invoice?.patientId),
  });
}

/** Saves the language the pro-forma is written in. */
export function useSetInvoiceLanguage(): UseMutationResult<Invoice, Error, { id: string; language: Language }> {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, language }) => api.invoices.setLanguage(id, language),
    onSuccess: (invoice) => {
      queryClient.setQueryData(queryKeys.invoices.detail(invoice.id), invoice);
      return refreshInvoices(queryClient, invoice.patientId);
    },
  });
}

export function useDeleteInvoice(): UseMutationResult<void, Error, { id: string; patientId: string }> {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id }) => api.invoices.remove(id),
    onSuccess: (_result, { id, patientId }) => {
      queryClient.removeQueries({ queryKey: queryKeys.invoices.detail(id) });
      return refreshInvoices(queryClient, patientId);
    },
  });
}
