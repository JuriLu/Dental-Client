/** Pure calendar arithmetic for date pickers. Months are 0–11, as in `Date`. */

export type CalendarDate = { year: number; month: number; day: number };

/** The month as rows of 7 cells; `null` where a cell belongs to a neighbouring month. */
export function monthGrid(year: number, month: number, weekStartsOn: 0 | 1): (number | null)[][] {
  const lead = (new Date(year, month, 1).getDay() - weekStartsOn + 7) % 7;
  const days = new Date(year, month + 1, 0).getDate();
  const cells: (number | null)[] = [...Array<null>(lead).fill(null), ...Array.from({ length: days }, (_, i) => i + 1)];
  while (cells.length % 7 !== 0) cells.push(null);
  return Array.from({ length: cells.length / 7 }, (_, row) => cells.slice(row * 7, row * 7 + 7));
}

export function shiftMonth(year: number, month: number, by: number): { year: number; month: number } {
  const date = new Date(year, month + by, 1);
  return { year: date.getFullYear(), month: date.getMonth() };
}

/** `yyyy-MM-dd`; comparable as text. */
export function toApiDate({ year, month, day }: CalendarDate): string {
  return `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export function fromApiDate(text: string): CalendarDate {
  const [year = 0, month = 1, day = 1] = text.split('-').map(Number);
  return { year, month: month - 1, day };
}
