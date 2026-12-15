import { LocalStorageTokenStorage } from '@/lib/auth/local-storage-token-storage';
import type { TokenStorage } from '@/lib/auth/token-storage.types';

import { LAST_SEEN_VERSION_KEY } from './announce-update';

export const lastSeenVersionStorage: TokenStorage = new LocalStorageTokenStorage(LAST_SEEN_VERSION_KEY, globalThis.localStorage);
