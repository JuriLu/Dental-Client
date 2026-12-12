/** Runs after the test framework is ready (jest.config.js `setupFilesAfterEnv`). */
import { afterEach } from '@jest/globals';

import '@/lib/i18n';
import { toast } from '@/lib/toast/toast-center';

// Toasts live outside React; start every test without leftovers (and without pending timers).
afterEach(() => {
  toast.clear();
});
