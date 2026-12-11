// Web: expo-secure-store is not available, so the token lives in localStorage.
// Acceptable for a single-user admin tool; revisit (httpOnly cookie) with the real backend.
const TOKEN_KEY = 'manadent.token';

export const tokenStorage = {
  get: async () => globalThis.localStorage?.getItem(TOKEN_KEY) ?? null,
  set: async (token: string) => globalThis.localStorage?.setItem(TOKEN_KEY, token),
  clear: async () => globalThis.localStorage?.removeItem(TOKEN_KEY),
};
