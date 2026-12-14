import { describe, expect, it } from '@jest/globals';
import { act } from '@testing-library/react-native';

import { NetworkError, NotFoundError } from '@/lib/api';
import { t } from '@/test/i18n';
import { createTestQueryClient, renderHookWithProviders } from '@/test/render';

import { toast } from './toast-center';
import { useQueryToasts } from './use-query-toasts';

const messages = (): string[] => toast.current.map((item) => item.message);

async function setup(): Promise<(key: string, outcome: Error | string) => Promise<void>> {
  const queryClient = createTestQueryClient();
  await renderHookWithProviders(() => useQueryToasts(), { queryClient });
  return async (key, outcome) => {
    await act(async () => {
      await queryClient
        .fetchQuery({
          queryKey: [key],
          staleTime: 0,
          queryFn: async () => {
            if (outcome instanceof Error) throw outcome;
            return outcome;
          },
        })
        .catch(() => undefined);
    });
  };
}

describe('useQueryToasts', () => {
  it('stays quiet about a first load that fails: the screen says it', async () => {
    const load = await setup();
    await load('a', new NotFoundError('gone'));
    expect(messages()).toEqual([]);
  });

  it('reports a refresh that fails while older data is shown', async () => {
    const load = await setup();
    await load('a', 'data');
    await load('a', new NotFoundError('gone'));
    expect(messages()).toEqual([t('common.refreshFailed')]);
  });

  it('reports a failure once, however often the refresh is retried', async () => {
    const load = await setup();
    await load('a', 'data');
    await load('a', new NetworkError());
    await load('a', new NetworkError());
    expect(messages()).toEqual([t('common.refreshFailed')]);
  });

  it('says once that the connection is back', async () => {
    const load = await setup();
    await load('a', new NetworkError());
    await load('a', 'data');
    await load('b', 'data');
    expect(messages()).toEqual([t('common.backOnline')]);
  });
});
