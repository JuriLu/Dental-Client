import { describe, expect, it, jest } from '@jest/globals';
import { act, waitFor } from '@testing-library/react-native';

import { api } from '@/lib/api';
import { queryKeys } from '@/lib/api/query-client';
import { service } from '@/test/fixtures';
import { createTestQueryClient, renderHookWithProviders } from '@/test/render';

import { useDeleteService, useSaveService, useService, useServices, useToggleService } from './use-services';

const cleaning = service({ id: 's1', name: 'Cleaning' });
const filling = service({ id: 's2', name: 'Filling', active: false });

describe('useServices', () => {
  it('asks for the list sorted by name', async () => {
    const list = jest.spyOn(api.services, 'list').mockResolvedValue([cleaning, filling]);
    const { result } = await renderHookWithProviders(() => useServices());
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toEqual([cleaning, filling]);
    expect(list).toHaveBeenCalledWith({ _sort: 'name', _order: 'asc' }, expect.anything());
  });
});

describe('useService', () => {
  it('shows the copy from the list cache at once, then loads the real one', async () => {
    const fresh = { ...cleaning, name: 'Cleaning (fresh)' };
    // Held back by hand, so "at once" is not a race against the mocked response.
    let respond: (value: typeof fresh) => void = () => undefined;
    jest.spyOn(api.services, 'get').mockReturnValue(new Promise((resolve) => (respond = resolve)));
    const queryClient = createTestQueryClient();
    queryClient.setQueryData(queryKeys.services.list(), [cleaning, filling]);

    const { result } = await renderHookWithProviders(() => useService('s1'), { queryClient });
    expect(result.current.data).toEqual(cleaning);
    await act(async () => {
      respond(fresh);
    });
    await waitFor(() => expect(result.current.data).toEqual(fresh));
  });

  it('has no data for an id that is nowhere in the cache until it loads', async () => {
    // Held back by hand, so the answer cannot arrive before the first assertion.
    let respond: (value: typeof filling) => void = () => undefined;
    jest.spyOn(api.services, 'get').mockReturnValue(new Promise((resolve) => (respond = resolve)));
    const { result } = await renderHookWithProviders(() => useService('s2'));
    expect(result.current.data).toBeUndefined();
    await act(async () => {
      respond(filling);
    });
    await waitFor(() => expect(result.current.data).toEqual(filling));
  });
});

describe('useSaveService', () => {
  const input = { name: 'X', translations: { en: null, it: null, sq: null }, category: null, prices: { ALL: 1, EUR: 1 }, active: true };

  it('creates when there is no id', async () => {
    const create = jest.spyOn(api.services, 'create').mockResolvedValue(cleaning);
    const replace = jest.spyOn(api.services, 'replace');
    const queryClient = createTestQueryClient();
    const { result } = await renderHookWithProviders(() => useSaveService(), { queryClient });
    await act(async () => {
      await result.current.mutateAsync({ input });
    });
    expect(create).toHaveBeenCalledWith(input);
    expect(replace).not.toHaveBeenCalled();
    expect(queryClient.getQueryData(queryKeys.services.detail('s1'))).toEqual(cleaning);
  });

  it('replaces when there is an id', async () => {
    const replace = jest.spyOn(api.services, 'replace').mockResolvedValue(cleaning);
    const { result } = await renderHookWithProviders(() => useSaveService());
    await act(async () => {
      await result.current.mutateAsync({ id: 's1', input });
    });
    expect(replace).toHaveBeenCalledWith('s1', input);
  });
});

describe('useDeleteService', () => {
  it('removes the service and its cached detail', async () => {
    const remove = jest.spyOn(api.services, 'remove').mockResolvedValue(undefined);
    const queryClient = createTestQueryClient();
    queryClient.setQueryData(queryKeys.services.detail('s1'), cleaning);
    const { result } = await renderHookWithProviders(() => useDeleteService(), { queryClient });
    await act(async () => {
      await result.current.mutateAsync('s1');
    });
    expect(remove).toHaveBeenCalledWith('s1');
    expect(queryClient.getQueryData(queryKeys.services.detail('s1'))).toBeUndefined();
  });
});

describe('useToggleService', () => {
  it('flips active in the list immediately (optimistic)', async () => {
    let finish: (value: typeof cleaning) => void = () => undefined;
    jest.spyOn(api.services, 'setActive').mockReturnValue(new Promise((resolve) => (finish = resolve)));
    const queryClient = createTestQueryClient();
    queryClient.setQueryData(queryKeys.services.list(), [cleaning, filling]);
    const { result } = await renderHookWithProviders(() => useToggleService(), { queryClient });

    await act(async () => {
      result.current.mutate({ id: 's1', active: false });
    });
    const during = queryClient.getQueryData<(typeof cleaning)[]>(queryKeys.services.list());
    expect(during?.find((s) => s.id === 's1')?.active).toBe(false);

    await act(async () => {
      finish({ ...cleaning, active: false });
    });
  });

  it('rolls back when the server refuses', async () => {
    jest.spyOn(api.services, 'setActive').mockRejectedValue(new Error('nope'));
    const queryClient = createTestQueryClient();
    queryClient.setQueryData(queryKeys.services.list(), [cleaning, filling]);
    jest.spyOn(api.services, 'list').mockResolvedValue([cleaning, filling]);
    const { result } = await renderHookWithProviders(() => useToggleService(), { queryClient });

    await act(async () => {
      result.current.mutate({ id: 's1', active: false });
    });
    await waitFor(() => expect(result.current.isError).toBe(true));
    const after = queryClient.getQueryData<(typeof cleaning)[]>(queryKeys.services.list());
    expect(after?.find((s) => s.id === 's1')?.active).toBe(true);
  });
});
