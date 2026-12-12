import { describe, expect, it } from 'vitest';

import { LocalStorageTokenStorage, type KeyValueStore } from './local-storage-token-storage';

function memoryStore(): KeyValueStore {
  const data = new Map<string, string>();
  return {
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => void data.set(key, value),
    removeItem: (key) => void data.delete(key),
  };
}

describe('LocalStorageTokenStorage', () => {
  it('stores, reads and clears the token', async () => {
    const storage = new LocalStorageTokenStorage('manadent.token', memoryStore());
    await expect(storage.get()).resolves.toBeNull();
    await storage.set('mock.abc');
    await expect(storage.get()).resolves.toBe('mock.abc');
    await storage.clear();
    await expect(storage.get()).resolves.toBeNull();
  });

  it('is a harmless no-op when there is no localStorage (static rendering)', async () => {
    const storage = new LocalStorageTokenStorage('manadent.token', undefined);
    await storage.set('mock.abc');
    await expect(storage.get()).resolves.toBeNull();
  });
});
