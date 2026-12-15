import { SecureStoreTokenStorage } from '@/lib/auth/secure-store-token-storage';
import type { TokenStorage } from '@/lib/auth/token-storage.types';

import { LAST_SEEN_VERSION_KEY } from './announce-update';

export const lastSeenVersionStorage: TokenStorage = new SecureStoreTokenStorage(LAST_SEEN_VERSION_KEY);
