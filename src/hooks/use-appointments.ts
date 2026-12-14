import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
  type UseMutationResult,
  type UseQueryResult,
} from '@tanstack/react-query';

import { api } from '@/lib/api';
import { queryKeys } from '@/lib/api/query-client';
import type { AppointmentFormOutput } from '@/lib/appointments/appointment-form';
import type { Range } from '@/lib/appointments/schedule';
import type { Appointment, AppointmentStatus, AppointmentWithPatient } from '@/types/api';

/** Appointments in a range, with their patients. Keeps showing the previous range while the next loads. */
export function useAppointments(range: Range | null): UseQueryResult<AppointmentWithPatient[], Error> {
  const from = range?.from.toISOString() ?? '';
  const to = range?.to.toISOString() ?? '';
  return useQuery({
    queryKey: queryKeys.appointments.range(from, to),
    queryFn: ({ signal }) => api.appointments.between(new Date(from), new Date(to), signal),
    enabled: range !== null,
    placeholderData: keepPreviousData,
  });
}

/** One appointment with its patient; an empty `id` fetches nothing. */
export function useAppointment(id: string): UseQueryResult<AppointmentWithPatient, Error> {
  return useQuery({
    queryKey: queryKeys.appointments.detail(id),
    queryFn: ({ signal }) => api.appointments.getWithPatient(id, signal),
    enabled: id !== '',
  });
}

/** Everything that shows appointments: the calendar, the dashboard and the patient's history. */
function refreshSchedule(queryClient: QueryClient, patientId?: string): Promise<void> {
  return Promise.all([
    queryClient.invalidateQueries({ queryKey: queryKeys.appointments.all }),
    queryClient.invalidateQueries({ queryKey: ['dashboard'] }),
    patientId ? queryClient.invalidateQueries({ queryKey: queryKeys.patients.appointments(patientId) }) : undefined,
  ]).then(() => undefined);
}

type SaveVariables = { id?: string; value: AppointmentFormOutput };

/** Creates the patient first when the form booked someone new, then saves the appointment. */
export function useSaveAppointment(): UseMutationResult<Appointment, Error, SaveVariables> {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, value }: SaveVariables) => {
      let patientId: string;
      if (value.patient.kind === 'new') {
        patientId = (await api.patients.create(value.patient.input)).id;
        void queryClient.invalidateQueries({ queryKey: queryKeys.patients.all });
      } else {
        patientId = value.patient.id;
      }
      const input = { ...value.appointment, patientId };
      return id ? api.appointments.replace(id, input) : api.appointments.create(input);
    },
    onSuccess: (appointment) => refreshSchedule(queryClient, appointment.patientId),
  });
}

type StatusVariables = { id: string; status: AppointmentStatus };

/** Changes the status at once on screen; puts it back if the server refuses. */
export function useSetAppointmentStatus(): UseMutationResult<Appointment, Error, StatusVariables, AppointmentWithPatient | undefined> {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status }: StatusVariables) => api.appointments.setStatus(id, status),
    onMutate: async ({ id, status }) => {
      const key = queryKeys.appointments.detail(id);
      await queryClient.cancelQueries({ queryKey: key });
      const previous = queryClient.getQueryData<AppointmentWithPatient>(key);
      if (previous) queryClient.setQueryData(key, { ...previous, status });
      return previous;
    },
    onError: (_error, { id }, previous) => {
      if (previous) queryClient.setQueryData(queryKeys.appointments.detail(id), previous);
    },
    onSettled: (appointment) => refreshSchedule(queryClient, appointment?.patientId),
  });
}

export function useDeleteAppointment(): UseMutationResult<void, Error, { id: string; patientId: string }> {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id }) => api.appointments.remove(id),
    onSuccess: (_result, { id, patientId }) => {
      queryClient.removeQueries({ queryKey: queryKeys.appointments.detail(id) });
      return refreshSchedule(queryClient, patientId);
    },
  });
}
