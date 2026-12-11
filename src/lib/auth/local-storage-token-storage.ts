import type { TokenStorage } from './token-storage.types';

/** The part of the Web Storage API we use; `localStorage` satisfies it, and so does a test fake. */
export type KeyValueStore = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

/**
 * Web: expo-secure-store is not available, so the token lives in localStorage.
 * Acceptable for a single-user admin tool; revisit (httpOnly cookie) with the real backend.
 * `store` is undefined during static rendering, where every call is a no-op.
 */
export class LocalStorageTokenStorage implements TokenStorage {
  public constructor(
    private readonly key: string,
    private readonly store: KeyValueStore | undefined,
  ) {}

  public async get(): Promise<string | null> {
    return this.store?.getItem(this.key) ?? null;
  }

  public async set(token: string): Promise<void> {
    this.store?.setItem(this.key, token);
  }

  public async clear(): Promise<void> {
    this.store?.removeItem(this.key);
  }
}
