import { LocalStorageTokenStorage } from './local-storage-token-storage';
import { TOKEN_KEY, type TokenStorage } from './token-storage.types';

export const tokenStorage: TokenStorage = new LocalStorageTokenStorage(TOKEN_KEY, globalThis.localStorage);
