import { describe, expect, it, vi } from 'vitest';

import { deleteAll } from './delete-all';

describe('deleteAll', () => {
  it('deletes everything and says so', async () => {
    const remove = vi.fn().mockResolvedValue(undefined);
    expect(await deleteAll(['a', 'b'], remove)).toEqual({ deleted: ['a', 'b'], failed: [] });
    expect(remove.mock.calls.map(([item]) => item)).toEqual(['a', 'b']);
  });

  it('carries on after a failure and reports it with its reason', async () => {
    const refused = new Error('has appointments');
    const remove = vi.fn(async (item: string) => {
      if (item === 'b') throw refused;
    });
    expect(await deleteAll(['a', 'b', 'c'], remove)).toEqual({ deleted: ['a', 'c'], failed: [{ item: 'b', error: refused }] });
  });

  it('does nothing for an empty batch', async () => {
    const remove = vi.fn();
    expect(await deleteAll([], remove)).toEqual({ deleted: [], failed: [] });
    expect(remove).not.toHaveBeenCalled();
  });
});
