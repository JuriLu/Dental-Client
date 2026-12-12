import { describe, expect, it } from 'vitest';

import { fromApiDate, monthGrid, shiftMonth, toApiDate } from './calendar';

describe('monthGrid', () => {
  it('starts the week on Monday or Sunday', () => {
    // 1 December 2026 is a Tuesday.
    expect(monthGrid(2026, 11, 1)[0]).toEqual([null, 1, 2, 3, 4, 5, 6]);
    expect(monthGrid(2026, 11, 0)[0]).toEqual([null, null, 1, 2, 3, 4, 5]);
  });

  it('has full weeks and every day once', () => {
    const grid = monthGrid(2024, 1, 1);
    expect(grid.every((week) => week.length === 7)).toBe(true);
    expect(grid.flat().filter((day) => day !== null)).toHaveLength(29);
  });
});

describe('date helpers', () => {
  it('shifts across years', () => {
    expect(shiftMonth(2026, 0, -1)).toEqual({ year: 2025, month: 11 });
    expect(shiftMonth(2026, 11, 1)).toEqual({ year: 2027, month: 0 });
  });

  it('converts to and from API dates', () => {
    expect(toApiDate({ year: 1990, month: 0, day: 5 })).toBe('1990-01-05');
    expect(fromApiDate('1990-01-05')).toEqual({ year: 1990, month: 0, day: 5 });
  });
});
