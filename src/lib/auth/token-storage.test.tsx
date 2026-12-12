import { describe, expect, it, jest } from '@jest/globals';
import * as SecureStore from 'expo-secure-store';

import { tokenStorage } from './token-storage';

describe('tokenStorage on a device', () => {
  it('keeps the token in the secure store under the app’s key', async () => {
    const set = jest.spyOn(SecureStore, 'setItemAsync').mockResolvedValue();
    await tokenStorage.set('mock.abc');
    expect(set.mock.calls[0]?.slice(0, 2)).toEqual(['manadent.token', 'mock.abc']);
  });
});
