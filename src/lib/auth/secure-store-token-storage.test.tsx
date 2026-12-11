import { describe, expect, it, jest } from '@jest/globals';
import * as SecureStore from 'expo-secure-store';

import { SecureStoreTokenStorage } from './secure-store-token-storage';

describe('SecureStoreTokenStorage', () => {
  it('reads, writes and deletes under its own key', async () => {
    const get = jest.spyOn(SecureStore, 'getItemAsync').mockResolvedValue('tok');
    const set = jest.spyOn(SecureStore, 'setItemAsync').mockResolvedValue(undefined);
    const del = jest.spyOn(SecureStore, 'deleteItemAsync').mockResolvedValue(undefined);
    const storage = new SecureStoreTokenStorage('k');

    await expect(storage.get()).resolves.toBe('tok');
    await storage.set('new');
    await storage.clear();

    expect(get).toHaveBeenCalledWith('k');
    expect(set).toHaveBeenCalledWith('k', 'new');
    expect(del).toHaveBeenCalledWith('k');
  });
});
