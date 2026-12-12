import { describe, expect, it, jest } from '@jest/globals';
import { act, waitFor } from '@testing-library/react-native';

import { api, NetworkError } from '@/lib/api';
import { queryKeys } from '@/lib/api/query-client';
import { quickPatientInput } from '@/lib/appointments/appointment-form';
import { appointment, plainAppointment, patient } from '@/test/fixtures';
import { createTestQueryClient, renderHookWithProviders } from '@/test/render';

import { useAppointment, useAppointments, useDeleteAppointment, useSaveAppointment, useSetAppointmentStatus } from './use-appointments';

const range = { from: new Date(2026, 11, 14), to: new Date(2026, 11, 21) };
const body = { start: 's', end: 'e', status: 'scheduled' as const, reasons: [{ serviceId: null, label: 'Check-up' }], notes: null };

describe('useAppointments', () => {
  it('loads a range', async () => {
    const between = jest.spyOn(api.appointments, 'between').mockResolvedValue([appointment()]);
    const { result } = await renderHookWithProviders(() => useAppointments(range));
    await waitFor(() => expect(result.current.data).toHaveLength(1));
    expect(between).toHaveBeenCalledWith(range.from, range.to, expect.anything());
  });

  it('waits while there is no range', async () => {
    const between = jest.spyOn(api.appointments, 'between');
    const { result } = await renderHookWithProviders(() => useAppointments(null));
    expect(result.current.fetchStatus).toBe('idle');
    expect(between).not.toHaveBeenCalled();
  });

  it('loads one appointment with its patient', async () => {
    jest.spyOn(api.appointments, 'getWithPatient').mockResolvedValue(appointment());
    const { result } = await renderHookWithProviders(() => useAppointment('a1'));
    await waitFor(() => expect(result.current.data?.id).toBe('a1'));
  });
});

describe('useSaveAppointment', () => {
  it('books an existing patient and refreshes the schedule and dashboard', async () => {
    const create = jest.spyOn(api.appointments, 'create').mockResolvedValue(plainAppointment());
    const queryClient = createTestQueryClient();
    const invalidate = jest.spyOn(queryClient, 'invalidateQueries');
    const { result } = await renderHookWithProviders(() => useSaveAppointment(), { queryClient });
    await act(async () => {
      await result.current.mutateAsync({ value: { patient: { kind: 'existing', id: 'p1' }, appointment: body } });
    });
    expect(create).toHaveBeenCalledWith({ ...body, patientId: 'p1' });
    expect(invalidate).toHaveBeenCalledWith({ queryKey: queryKeys.appointments.all });
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ['dashboard'] });
    expect(invalidate).toHaveBeenCalledWith({ queryKey: queryKeys.patients.appointments('p1') });
  });

  it('creates a new patient first, then books them', async () => {
    const input = quickPatientInput('Ana', 'Kola', '+355 68 535 4596');
    const createPatient = jest.spyOn(api.patients, 'create').mockResolvedValue(patient({ id: 'p9' }));
    const create = jest.spyOn(api.appointments, 'create').mockResolvedValue(plainAppointment({ patientId: 'p9' }));
    const { result } = await renderHookWithProviders(() => useSaveAppointment());
    await act(async () => {
      await result.current.mutateAsync({ value: { patient: { kind: 'new', input }, appointment: body } });
    });
    expect(createPatient).toHaveBeenCalledWith(input);
    expect(create).toHaveBeenCalledWith({ ...body, patientId: 'p9' });
  });

  it('replaces when editing', async () => {
    const replace = jest.spyOn(api.appointments, 'replace').mockResolvedValue(plainAppointment());
    const { result } = await renderHookWithProviders(() => useSaveAppointment());
    await act(async () => {
      await result.current.mutateAsync({ id: 'a1', value: { patient: { kind: 'existing', id: 'p1' }, appointment: body } });
    });
    expect(replace).toHaveBeenCalledWith('a1', { ...body, patientId: 'p1' });
  });
});

describe('useSetAppointmentStatus', () => {
  it('shows the new status at once and puts it back if the server refuses', async () => {
    let fail: (error: Error) => void = () => undefined;
    jest.spyOn(api.appointments, 'setStatus').mockReturnValue(new Promise((_resolve, reject) => (fail = reject)));
    jest.spyOn(api.appointments, 'between').mockResolvedValue([]);
    const queryClient = createTestQueryClient();
    queryClient.setQueryData(queryKeys.appointments.detail('a1'), appointment({ status: 'scheduled' }));
    const { result } = await renderHookWithProviders(() => useSetAppointmentStatus(), { queryClient });
    await act(async () => {
      result.current.mutate({ id: 'a1', status: 'completed' });
    });
    await waitFor(() => expect(queryClient.getQueryData<{ status: string }>(queryKeys.appointments.detail('a1'))?.status).toBe('completed'));
    await act(async () => {
      fail(new NetworkError());
    });
    await waitFor(() => expect(queryClient.getQueryData<{ status: string }>(queryKeys.appointments.detail('a1'))?.status).toBe('scheduled'));
  });
});

describe('useDeleteAppointment', () => {
  it('deletes and forgets the appointment', async () => {
    const remove = jest.spyOn(api.appointments, 'remove').mockResolvedValue(undefined);
    const queryClient = createTestQueryClient();
    queryClient.setQueryData(queryKeys.appointments.detail('a1'), appointment());
    const { result } = await renderHookWithProviders(() => useDeleteAppointment(), { queryClient });
    await act(async () => {
      await result.current.mutateAsync({ id: 'a1', patientId: 'p1' });
    });
    expect(remove).toHaveBeenCalledWith('a1');
    expect(queryClient.getQueryData(queryKeys.appointments.detail('a1'))).toBeUndefined();
  });
});
