import { describe, expect, it, jest } from '@jest/globals';
import { act, waitFor } from '@testing-library/react-native';

import { api } from '@/lib/api';
import { queryKeys } from '@/lib/api/query-client';
import { clinic } from '@/test/fixtures';
import { createTestQueryClient, renderHookWithProviders } from '@/test/render';

import { useClinic, useSaveClinic } from './use-clinic';

describe('useClinic', () => {
  it('loads the clinic profile', async () => {
    jest.spyOn(api.clinic, 'get').mockResolvedValue(clinic);
    const { result } = await renderHookWithProviders(() => useClinic());
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toEqual(clinic);
  });

  it('surfaces a failure', async () => {
    jest.spyOn(api.clinic, 'get').mockRejectedValue(new Error('boom'));
    const { result } = await renderHookWithProviders(() => useClinic());
    await waitFor(() => expect(result.current.isError).toBe(true));
  });
});

describe('useSaveClinic', () => {
  it('sends the input and caches the response as the clinic', async () => {
    const saved = { ...clinic, name: 'New name' };
    const replace = jest.spyOn(api.clinic, 'replace').mockResolvedValue(saved);
    const queryClient = createTestQueryClient();
    const { result } = await renderHookWithProviders(() => useSaveClinic(), { queryClient });

    const { updatedAt: _ignored, ...input } = saved;
    await act(async () => {
      await result.current.mutateAsync(input);
    });

    expect(replace).toHaveBeenCalledWith(input);
    expect(queryClient.getQueryData(queryKeys.clinic)).toEqual(saved);
  });
});
