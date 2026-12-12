import {
  useMutation,
  useQuery,
  useQueryClient,
  type UseMutationResult,
  type UseQueryResult,
} from '@tanstack/react-query';

import { api } from '@/lib/api';
import { queryKeys } from '@/lib/api/query-client';
import type { Service, ServiceInput } from '@/types/api';

/** The whole price list, A→Z. Filtering happens on the device (see lib/services/service-list.ts). */
export function useServices(): UseQueryResult<Service[], Error> {
  return useQuery({
    queryKey: queryKeys.services.list(),
    queryFn: ({ signal }) => api.services.list({ _sort: 'name', _order: 'asc' }, signal),
  });
}

/** One service; shows the copy from the list cache instantly while it refreshes. */
export function useService(id: string): UseQueryResult<Service, Error> {
  const queryClient = useQueryClient();
  return useQuery<Service, Error, Service, ReturnType<typeof queryKeys.services.detail>>({
    queryKey: queryKeys.services.detail(id),
    queryFn: ({ signal }) => api.services.get(id, signal),
    placeholderData: () =>
      queryClient.getQueryData<Service[]>(queryKeys.services.list())?.find((service) => service.id === id),
  });
}

export type SaveServiceVariables = { id?: string; input: ServiceInput };

/** Creates (no id) or replaces (id) a service, then refreshes every services query. */
export function useSaveService(): UseMutationResult<Service, Error, SaveServiceVariables> {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: SaveServiceVariables) =>
      id ? api.services.replace(id, input) : api.services.create(input),
    onSuccess: (service) => {
      queryClient.setQueryData(queryKeys.services.detail(service.id), service);
      return queryClient.invalidateQueries({ queryKey: queryKeys.services.all });
    },
  });
}

export function useDeleteService(): UseMutationResult<void, Error, string> {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.services.remove(id),
    onSuccess: (_result, id) => {
      queryClient.removeQueries({ queryKey: queryKeys.services.detail(id) });
      return queryClient.invalidateQueries({ queryKey: queryKeys.services.list() });
    },
  });
}

type ToggleVariables = { id: string; active: boolean };
type ToggleContext = { previous: Service[] | undefined };

/** Flips `active` from the list. Optimistic: the switch moves at once and rolls back on failure. */
export function useToggleService(): UseMutationResult<Service, Error, ToggleVariables, ToggleContext> {
  const queryClient = useQueryClient();
  const listKey = queryKeys.services.list();
  return useMutation({
    mutationFn: ({ id, active }: ToggleVariables) => api.services.setActive(id, active),
    onMutate: async ({ id, active }) => {
      await queryClient.cancelQueries({ queryKey: listKey });
      const previous = queryClient.getQueryData<Service[]>(listKey);
      queryClient.setQueryData<Service[]>(listKey, (list) =>
        list?.map((service) => (service.id === id ? { ...service, active } : service)),
      );
      return { previous };
    },
    onError: (_error, _variables, context) => {
      if (context?.previous) queryClient.setQueryData(listKey, context.previous);
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: queryKeys.services.all }),
  });
}
