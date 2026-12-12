import { describe, expect, it } from 'vitest';

import {
  dayKey,
  daysIn,
  findOverlaps,
  formatClock,
  groupByDay,
  layoutDay,
  minutesOfDay,
  occupiesChair,
  parseClock,
  shiftAnchor,
  showsToday,
  viewRange,
} from './schedule';

const at = (day: number, hour: number, minute = 0): string => new Date(2026, 11, day, hour, minute).toISOString();
// 16 December 2026 is a Wednesday.
const wednesday = new Date(2026, 11, 16, 15, 45);

describe('viewRange', () => {
  it('covers one day', () => {
    expect(viewRange('day', wednesday, 1)).toEqual({ from: new Date(2026, 11, 16), to: new Date(2026, 11, 17) });
  });

  it('covers the week from the chosen first day', () => {
    expect(viewRange('week', wednesday, 1).from).toEqual(new Date(2026, 11, 14));
    expect(viewRange('week', wednesday, 0).from).toEqual(new Date(2026, 11, 13));
    expect(daysIn(viewRange('week', wednesday, 1))).toHaveLength(7);
  });

  it('covers the whole month grid in whole weeks', () => {
    const range = viewRange('month', wednesday, 1);
    expect(range.from).toEqual(new Date(2026, 10, 30));
    expect(range.to).toEqual(new Date(2027, 0, 4));
    expect(daysIn(range).length % 7).toBe(0);
  });

  it('lists two weeks from the day', () => {
    expect(daysIn(viewRange('list', wednesday, 1))).toHaveLength(14);
  });
});

describe('shiftAnchor', () => {
  it('moves by the size of the view', () => {
    expect(shiftAnchor('day', wednesday, 1).getDate()).toBe(17);
    expect(shiftAnchor('week', wednesday, -1).getDate()).toBe(9);
    expect(shiftAnchor('month', wednesday, 1).getMonth()).toBe(0);
    expect(shiftAnchor('list', wednesday, 1).getDate()).toBe(30);
  });
});

describe('layoutDay', () => {
  it('gives a lone appointment the full width', () => {
    expect(layoutDay([{ id: 'a', start: at(16, 9), end: at(16, 10) }]).get('a')).toEqual({ column: 0, columns: 1 });
  });

  it('puts overlapping appointments side by side and reuses freed columns', () => {
    const placed = layoutDay([
      { id: 'a', start: at(16, 9), end: at(16, 10) },
      { id: 'b', start: at(16, 9, 30), end: at(16, 11) },
      { id: 'c', start: at(16, 10), end: at(16, 10, 30) },
      { id: 'd', start: at(16, 12), end: at(16, 13) },
    ]);
    expect(placed.get('a')).toEqual({ column: 0, columns: 2 });
    expect(placed.get('b')).toEqual({ column: 1, columns: 2 });
    expect(placed.get('c')).toEqual({ column: 0, columns: 2 });
    expect(placed.get('d')).toEqual({ column: 0, columns: 1 });
  });

  it('treats back-to-back appointments as not overlapping', () => {
    const placed = layoutDay([
      { id: 'a', start: at(16, 9), end: at(16, 10) },
      { id: 'b', start: at(16, 10), end: at(16, 11) },
    ]);
    expect(placed.get('b')).toEqual({ column: 0, columns: 1 });
  });
});

describe('findOverlaps', () => {
  const items = [
    { id: 'a', start: at(16, 9), end: at(16, 10), status: 'confirmed' as const },
    { id: 'b', start: at(16, 9, 30), end: at(16, 10), status: 'cancelled' as const },
    { id: 'c', start: at(16, 10), end: at(16, 11), status: 'scheduled' as const },
  ];

  it('finds appointments that keep the chair busy at that time', () => {
    expect(findOverlaps(items, at(16, 9, 45), at(16, 10, 15)).map((a) => a.id)).toEqual(['a', 'c']);
  });

  it('ignores the appointment being edited and touching edges', () => {
    expect(findOverlaps(items, at(16, 9), at(16, 10), 'a')).toEqual([]);
  });

  it('frees cancelled and missed slots', () => {
    expect(occupiesChair('cancelled')).toBe(false);
    expect(occupiesChair('no_show')).toBe(false);
    expect(occupiesChair('confirmed')).toBe(true);
  });
});

describe('small helpers', () => {
  it('groups by local day, keeping order', () => {
    const groups = groupByDay([{ start: at(16, 9) }, { start: at(17, 8) }, { start: at(16, 11) }]);
    expect([...groups.keys()]).toEqual(['2026-12-16', '2026-12-17']);
    expect(groups.get('2026-12-16')).toHaveLength(2);
  });

  it('converts clock times', () => {
    expect(parseClock('09:30')).toBe(570);
    expect(formatClock(570)).toBe('09:30');
    expect(formatClock(24 * 60 + 30)).toBe('23:59');
    expect(minutesOfDay(at(16, 14, 5))).toBe(845);
    expect(dayKey(new Date(2026, 0, 5))).toBe('2026-01-05');
  });
});

describe('showsToday', () => {
  const now = new Date(2026, 11, 12, 15, 0); // Saturday

  it.each([
    ['day', new Date(2026, 11, 12), true],
    ['day', new Date(2026, 11, 11), false],
    ['week', new Date(2026, 11, 7), true],
    ['week', new Date(2026, 11, 14), false],
    ['month', new Date(2026, 11, 1), true],
    ['month', new Date(2026, 10, 30), false],
    ['list', new Date(2026, 11, 12), true],
    ['list', new Date(2026, 11, 13), false],
  ] as const)('%s view anchored at %s', (view, anchor, expected) => {
    expect(showsToday(view, anchor, 1, now)).toBe(expected);
  });
});
