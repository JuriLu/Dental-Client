import { afterEach, describe, expect, it, vi } from 'vitest';

import { confirmAsync, confirmStore } from './confirm';

afterEach(() => {
  confirmStore.answer(false);
});

describe('confirmAsync', () => {
  it.each([true, false])('resolves %s with the answer and closes', async (answer) => {
    const result = confirmAsync('Delete it?', 'Delete');
    expect(confirmStore.current()).toMatchObject({ message: 'Delete it?', confirmLabel: 'Delete' });
    confirmStore.answer(answer);
    await expect(result).resolves.toBe(answer);
    expect(confirmStore.current()).toBeNull();
  });

  it('cancels the earlier question when a new one is asked', async () => {
    const first = confirmAsync('First?');
    void confirmAsync('Second?');
    await expect(first).resolves.toBe(false);
    expect(confirmStore.current()).toMatchObject({ message: 'Second?' });
  });

  it('tells subscribers until they leave', () => {
    const listener = vi.fn();
    const unsubscribe = confirmStore.subscribe(listener);
    void confirmAsync('Sure?');
    unsubscribe();
    confirmStore.answer(true);
    expect(listener).toHaveBeenCalledTimes(1);
  });
});
