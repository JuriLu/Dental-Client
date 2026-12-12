import { describe, expect, it, jest } from '@jest/globals';
import { act, waitFor } from '@testing-library/react-native';

import { api } from '@/lib/api';
import { queryKeys } from '@/lib/api/query-client';
import { patient } from '@/test/fixtures';
import { createTestQueryClient, renderHookWithProviders } from '@/test/render';

import {
  PATIENTS_PAGE_SIZE,
  useDeletePatient,
  usePatient,
  usePatientAppointments,
  usePatientInvoices,
  useSavePatient,
  useSetPatientStatus,
  usePatients,
} from './use-patients';

const ana = patient({ id: 'p1', firstName: 'Ana' });
const bora = patient({ id: 'p2', firstName: 'Bora' });

describe('usePatients', () => {
  it('asks the server for page 1, sorted, with search and status', async () => {
    const listPage = jest.spyOn(api.patients, 'listPage').mockResolvedValue({ items: [ana], total: 1 });
    const { result } = await renderHookWithProviders(() => usePatients({ q: ' ana ', status: 'active' }));
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(listPage).toHaveBeenCalledWith(
      { q: 'ana', status: 'active', _sort: 'lastName,firstName', _page: 1, _limit: PATIENTS_PAGE_SIZE },
      expect.anything(),
    );
    expect(result.current.data).toEqual({ patients: [ana], total: 1 });
  });

  it('leaves out an empty search and the "all" status', async () => {
    const listPage = jest.spyOn(api.patients, 'listPage').mockResolvedValue({ items: [], total: 0 });
    const { result } = await renderHookWithProviders(() => usePatients({ q: '  ', status: 'all' }));
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(listPage).toHaveBeenCalledWith(expect.objectContaining({ q: undefined, status: undefined }), expect.anything());
  });

  it('loads the next page while the server reports more, and appends it', async () => {
    const page1 = Array.from({ length: PATIENTS_PAGE_SIZE }, (_, i) => patient({ id: `a${i}` }));
    const listPage = jest
      .spyOn(api.patients, 'listPage')
      .mockResolvedValueOnce({ items: page1, total: PATIENTS_PAGE_SIZE + 1 })
      .mockResolvedValueOnce({ items: [bora], total: PATIENTS_PAGE_SIZE + 1 });
    const { result } = await renderHookWithProviders(() => usePatients({ q: '', status: 'all' }));
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.hasNextPage).toBe(true);
    await act(async () => {
      await result.current.fetchNextPage();
    });
    expect(listPage).toHaveBeenLastCalledWith(expect.objectContaining({ _page: 2 }), expect.anything());
    await waitFor(() => expect(result.current.data?.patients).toHaveLength(PATIENTS_PAGE_SIZE + 1));
    expect(result.current.hasNextPage).toBe(false);
  });
});

describe('usePatient and history', () => {
  it('loads one patient', async () => {
    jest.spyOn(api.patients, 'get').mockResolvedValue(ana);
    const { result } = await renderHookWithProviders(() => usePatient('p1'));
    await waitFor(() => expect(result.current.data).toEqual(ana));
  });

  it('loads appointments and invoices of a patient', async () => {
    const appointments = jest.spyOn(api.patients, 'appointments').mockResolvedValue([]);
    const invoices = jest.spyOn(api.patients, 'invoices').mockResolvedValue([]);
    const a = await renderHookWithProviders(() => usePatientAppointments('p1'));
    const i = await renderHookWithProviders(() => usePatientInvoices('p1'));
    await waitFor(() => expect(a.result.current.isSuccess && i.result.current.isSuccess).toBe(true));
    expect(appointments).toHaveBeenCalledWith('p1', expect.anything());
    expect(invoices).toHaveBeenCalledWith('p1', expect.anything());
  });
});

describe('mutations', () => {
  it('creates when there is no id, and refreshes the lists', async () => {
    const create = jest.spyOn(api.patients, 'create').mockResolvedValue(ana);
    const queryClient = createTestQueryClient();
    const invalidate = jest.spyOn(queryClient, 'invalidateQueries');
    const { result } = await renderHookWithProviders(() => useSavePatient(), { queryClient });
    const { id: _id, code: _code, createdAt: _c, updatedAt: _u, ...input } = ana;
    await act(async () => {
      await result.current.mutateAsync({ input });
    });
    expect(create).toHaveBeenCalledWith(input);
    expect(queryClient.getQueryData(queryKeys.patients.detail('p1'))).toEqual(ana);
    expect(invalidate).toHaveBeenCalledWith({ queryKey: queryKeys.patients.all });
  });

  it('updates when there is an id', async () => {
    const replace = jest.spyOn(api.patients, 'replace').mockResolvedValue(ana);
    const { result } = await renderHookWithProviders(() => useSavePatient());
    const { id: _id, code: _code, createdAt: _c, updatedAt: _u, ...input } = ana;
    await act(async () => {
      await result.current.mutateAsync({ id: 'p1', input });
    });
    expect(replace).toHaveBeenCalledWith('p1', input);
  });

  it('changes the status', async () => {
    const setStatus = jest.spyOn(api.patients, 'setStatus').mockResolvedValue({ ...ana, status: 'inactive' });
    const { result } = await renderHookWithProviders(() => useSetPatientStatus());
    await act(async () => {
      await result.current.mutateAsync({ id: 'p1', status: 'inactive' });
    });
    expect(setStatus).toHaveBeenCalledWith('p1', 'inactive');
  });

  it('deletes', async () => {
    const remove = jest.spyOn(api.patients, 'remove').mockResolvedValue(undefined);
    const { result } = await renderHookWithProviders(() => useDeletePatient());
    await act(async () => {
      await result.current.mutateAsync('p1');
    });
    expect(remove).toHaveBeenCalledWith('p1');
  });
});
