import { describe, expect, it } from 'vitest';

import { invoice } from '@/test/fixtures';

import { groupDuplicates } from './group-duplicates';

const ids = (list: ReturnType<typeof groupDuplicates>): string[] =>
  list.map((g) => [g.invoice.id, ...g.duplicates.map((d) => d.id)].join('>'));

describe('groupDuplicates', () => {
  it('moves duplicates under their original, even when they are newer', () => {
    const list = [invoice({ id: 'd2', duplicateOf: 'a' }), invoice({ id: 'b' }), invoice({ id: 'd1', duplicateOf: 'a' }), invoice({ id: 'a' })];
    expect(ids(groupDuplicates(list))).toEqual(['b', 'a>d2>d1']);
  });

  it('leaves a duplicate on its own when its original is not there', () => {
    expect(ids(groupDuplicates([invoice({ id: 'd', duplicateOf: 'gone' })]))).toEqual(['d']);
  });
});
