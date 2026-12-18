import { describe, expect, it } from 'vitest';

import { ToastCenter } from '@/lib/toast/toast-center';

import { createServerStartingNotice } from './server-starting-notice';

describe('createServerStartingNotice', () => {
  it('shows a spinner toast while slow and removes it afterwards', () => {
    const center = new ToastCenter();
    const notice = createServerStartingNotice(center, () => 'Starting the server…');
    notice(true);
    expect(center.current).toEqual([{ id: 1, tone: 'loading', message: 'Starting the server…' }]);
    notice(false);
    expect(center.current).toEqual([]);
  });

  it('shows only one toast if told twice, and ignores "not slow" when nothing is shown', () => {
    const center = new ToastCenter();
    const notice = createServerStartingNotice(center, () => 'x');
    notice(false);
    notice(true);
    notice(true);
    expect(center.current).toHaveLength(1);
  });
});
