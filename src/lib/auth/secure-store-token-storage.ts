import * as SecureStore from 'expo-secure-store';

import type { TokenStorage } from './token-storage.types';

/** Android: the token lives in the Keystore-backed secure store. */
export class SecureStoreTokenStorage implements TokenStorage {
  public constructor(private readonly key: string) {}

  public get(): Promise<string | null> {
    return SecureStore.getItemAsync(this.key);
  }

  public set(token: string): Promise<void> {
    return SecureStore.setItemAsync(this.key, token);
  }

  public clear(): Promise<void> {
    return SecureStore.deleteItemAsync(this.key);
  }
}
