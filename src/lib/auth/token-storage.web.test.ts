import { describe, expect, it, vi } from 'vitest';

describe('tokenStorage on the web', () => {
  it('keeps the token in localStorage under the app’s key', async () => {
    const data = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => data.get(key) ?? null,
      setItem: (key: string, value: string) => void data.set(key, value),
      removeItem: (key: string) => void data.delete(key),
    });
    const { tokenStorage } = await import('./token-storage.web');
    await tokenStorage.set('mock.abc');
    expect(data.get('manadent.token')).toBe('mock.abc');
    vi.unstubAllGlobals();
  });
});
