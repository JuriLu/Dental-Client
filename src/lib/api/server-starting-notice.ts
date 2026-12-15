import type { ToastCenter } from '@/lib/toast/toast-center';

/**
 * Builds the handler for `FetchHttpClient.onSlowChange`: while a request is slow (a sleeping free-tier server is
 * waking up, about a minute) a spinner toast says so; when the slow request ends the toast goes away.
 * `message` is read when the toast is shown, so it follows the current language.
 */
export function createServerStartingNotice(center: ToastCenter, message: () => string): (slow: boolean) => void {
  let toastId: number | null = null;
  return (slow: boolean): void => {
    if (slow) {
      toastId ??= center.loading(message());
    } else if (toastId !== null) {
      center.dismiss(toastId);
      toastId = null;
    }
  };
}
