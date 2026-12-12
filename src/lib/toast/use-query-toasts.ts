import { useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';

import { NetworkError } from '@/lib/api';

import { toast } from './toast-center';

/**
 * Reports what happens to data in the background, where no screen is waiting for it:
 * a refresh that failed while older data is still shown, and the server answering again
 * after the connection was lost. Failures of a first load are shown by the screen itself.
 */
export function useQueryToasts(): void {
  const queryClient = useQueryClient();
  const { t } = useTranslation();

  useEffect(() => {
    let offline = false;
    // Data is refreshed every few seconds: a failure is reported once, not on every attempt.
    const failing = new Set<string>();
    return queryClient.getQueryCache().subscribe((event) => {
      if (event.type !== 'updated') return;
      const { action, query } = event;
      if (action.type === 'error') {
        const lost = action.error instanceof NetworkError;
        const known = failing.has(query.queryHash) || (lost && offline);
        if (lost) offline = true;
        failing.add(query.queryHash);
        if (query.state.data !== undefined && !known) toast.error(t('common.refreshFailed'));
      } else if (action.type === 'success') {
        failing.delete(query.queryHash);
        if (offline) {
          offline = false;
          toast.success(t('common.backOnline'));
        }
      }
    });
  }, [queryClient, t]);
}
