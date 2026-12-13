/** Runs after the test framework is ready (jest.config.js `setupFilesAfterEnv`). */
import { afterEach } from '@jest/globals';
import { act } from '@testing-library/react-native';

import '@/lib/i18n';
import { toast } from '@/lib/toast/toast-center';

// Toasts live outside React; start every test without leftovers (and without pending timers).
// Inside act(): the toast host may still be mounted here, and clearing re-renders it.
afterEach(async () => {
  await act(async () => {
    toast.clear();
  });
});
