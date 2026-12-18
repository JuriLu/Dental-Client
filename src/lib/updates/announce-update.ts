import type { TokenStorage } from '@/lib/auth/token-storage.types';
import type { ToastCenter } from '@/lib/toast/toast-center';

/** Where the version the owner last saw is kept (same per-platform storage classes as the session token). */
export const LAST_SEEN_VERSION_KEY = 'manadent.lastSeenVersion';

/**
 * Tells the owner, once, that the app is now a newer version than the last time it opened (an over-the-air
 * update, an installed APK, or a new web deploy). The very first launch only records the version: nothing was
 * "updated" then. Returns true when a toast was shown.
 */
export async function announceUpdate(
  storage: TokenStorage,
  currentVersion: string | undefined,
  center: ToastCenter,
  message: (version: string) => string,
): Promise<boolean> {
  if (!currentVersion) return false;
  const lastSeen = await storage.get();
  if (lastSeen === currentVersion) return false;
  await storage.set(currentVersion);
  if (lastSeen === null) return false;
  center.success(message(currentVersion));
  return true;
}
