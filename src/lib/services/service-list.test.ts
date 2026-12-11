import { describe, expect, it } from 'vitest';

import { service } from '@/test/fixtures';

import { categoriesOf, filterServices, groupByCategory, normalizeSearch } from './service-list';

const list = [
  service({ id: '1', name: 'Pulizia professionale', category: 'Igiene' }),
  service({ id: '2', name: 'Consultation', category: 'General' }),
  service({ id: '3', name: 'Çelësi', category: null, active: false }),
  service({ id: '4', name: 'Composite filling', category: 'Restorative' }),
  service({ id: '5', name: 'Amalgam removal', category: ' Restorative ' }),
];

describe('normalizeSearch', () => {
  it('ignores case and accents', () => {
    expect(normalizeSearch('  ÇELËSI ')).toBe('celesi');
  });
});

describe('filterServices', () => {
  it('matches name or category, accent-insensitive', () => {
    expect(filterServices(list, { search: 'igiene', status: 'all' }).map((s) => s.id)).toEqual(['1']);
    expect(filterServices(list, { search: 'cel', status: 'all' }).map((s) => s.id)).toEqual(['3']);
  });

  it('filters by status', () => {
    expect(filterServices(list, { search: '', status: 'inactive' }).map((s) => s.id)).toEqual(['3']);
    expect(filterServices(list, { search: '', status: 'active' })).toHaveLength(4);
  });
});

describe('groupByCategory', () => {
  it('sorts categories and names, trims category names, puts uncategorised last', () => {
    const groups = groupByCategory(list, 'en-GB');
    expect(groups.map((g) => g.category)).toEqual(['General', 'Igiene', 'Restorative', null]);
    expect(groups[2]!.services.map((s) => s.name)).toEqual(['Amalgam removal', 'Composite filling']);
  });

  it('returns nothing for an empty list', () => {
    expect(groupByCategory([], 'en-GB')).toEqual([]);
  });
});

describe('categoriesOf', () => {
  it('lists distinct, trimmed, sorted categories', () => {
    expect(categoriesOf(list, 'sq-AL')).toEqual(['General', 'Igiene', 'Restorative']);
  });
});
