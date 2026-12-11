import { SecureStoreTokenStorage } from './secure-store-token-storage';
import { TOKEN_KEY, type TokenStorage } from './token-storage.types';

export const tokenStorage: TokenStorage = new SecureStoreTokenStorage(TOKEN_KEY);
