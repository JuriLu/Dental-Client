import { describe, expect, it } from 'vitest';

import type { TokenStorage } from '@/lib/auth/token-storage.types';
import { ToastCenter } from '@/lib/toast/toast-center';

import { announceUpdate } from './announce-update';

class MemoryStorage implements TokenStorage {
  public constructor(public value: string | null = null) {}
  public async get(): Promise<string | null> {
    return this.value;
  }
  public async set(value: string): Promise<void> {
    this.value = value;
  }
  public async clear(): Promise<void> {
    this.value = null;
  }
}

const message = (version: string): string => `Updated to ${version}`;

describe('announceUpdate', () => {
  it('stays silent on the very first launch and remembers the version', async () => {
    const storage = new MemoryStorage();
    const center = new ToastCenter();
    expect(await announceUpdate(storage, '1.0.4', center, message)).toBe(false);
    expect(center.current).toHaveLength(0);
    expect(storage.value).toBe('1.0.4');
  });

  it('stays silent when the version is the same as last time', async () => {
    const center = new ToastCenter();
    expect(await announceUpdate(new MemoryStorage('1.0.4'), '1.0.4', center, message)).toBe(false);
    expect(center.current).toHaveLength(0);
  });

  it('shows the new version once after an update', async () => {
    const storage = new MemoryStorage('1.0.3');
    const center = new ToastCenter();
    expect(await announceUpdate(storage, '1.0.4', center, message)).toBe(true);
    expect(center.current.map((toast) => toast.message)).toEqual(['Updated to 1.0.4']);
    expect(await announceUpdate(storage, '1.0.4', center, message)).toBe(false);
    center.clear();
  });

  it('does nothing when the version is unknown', async () => {
    const storage = new MemoryStorage('1.0.3');
    expect(await announceUpdate(storage, undefined, new ToastCenter(), message)).toBe(false);
    expect(storage.value).toBe('1.0.3');
  });
});
