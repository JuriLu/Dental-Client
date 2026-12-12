import {
  useMutation,
  useQuery,
  useQueryClient,
  type UseMutationResult,
  type UseQueryResult,
} from '@tanstack/react-query';

import { api } from '@/lib/api';
import { queryKeys } from '@/lib/api/query-client';
import type { Clinic, ClinicInput } from '@/types/api';

export function useClinic(): UseQueryResult<Clinic, Error> {
  return useQuery({ queryKey: queryKeys.clinic, queryFn: ({ signal }) => api.clinic.get(signal) });
}

/** Saves the whole profile; the response becomes the cached clinic, so every screen sees it at once. */
export function useSaveClinic(): UseMutationResult<Clinic, Error, ClinicInput> {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: ClinicInput) => api.clinic.replace(input),
    onSuccess: (clinic) => queryClient.setQueryData(queryKeys.clinic, clinic),
  });
}
