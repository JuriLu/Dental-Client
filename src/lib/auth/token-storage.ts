import * as SecureStore from 'expo-secure-store';

// Native: the token lives in the Android Keystore-backed secure store.
const TOKEN_KEY = 'manadent.token';

export const tokenStorage = {
  get: () => SecureStore.getItemAsync(TOKEN_KEY),
  set: (token: string) => SecureStore.setItemAsync(TOKEN_KEY, token),
  clear: () => SecureStore.deleteItemAsync(TOKEN_KEY),
};
