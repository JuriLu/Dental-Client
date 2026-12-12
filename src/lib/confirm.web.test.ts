import { afterEach, describe, expect, it, vi } from 'vitest';

import { confirmAsync } from './confirm.web';

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('confirmAsync (web)', () => {
  it.each([true, false])('answers %s as the browser dialog did', async (answer) => {
    const dialog = vi.fn(() => answer);
    vi.stubGlobal('confirm', dialog);
    await expect(confirmAsync('Delete it?', 'Delete')).resolves.toBe(answer);
    expect(dialog).toHaveBeenCalledWith('Delete it?');
  });

  it('goes ahead where there is no dialog', async () => {
    vi.stubGlobal('confirm', undefined);
    await expect(confirmAsync('Delete it?')).resolves.toBe(true);
  });
});
