import { addDays } from 'date-fns/addDays';
import { addMonths } from 'date-fns/addMonths';
import { addWeeks } from 'date-fns/addWeeks';
import { endOfMonth } from 'date-fns/endOfMonth';
import { startOfDay } from 'date-fns/startOfDay';
import { startOfMonth } from 'date-fns/startOfMonth';
import { startOfWeek } from 'date-fns/startOfWeek';

import type { AppointmentStatus } from '@/types/api';

export const CALENDAR_VIEWS = ['month', 'week', 'day', 'list'] as const;
export type CalendarView = (typeof CALENDAR_VIEWS)[number];

/** How many days the list view shows from the chosen day. */
export const LIST_DAYS = 14;

export type Range = { from: Date; to: Date };

/** The days a view shows around `anchor`; `to` is exclusive. Month covers the whole grid (leading/trailing days). */
export function viewRange(view: CalendarView, anchor: Date, weekStartsOn: 0 | 1): Range {
  const day = startOfDay(anchor);
  switch (view) {
    case 'day':
      return { from: day, to: addDays(day, 1) };
    case 'week': {
      const from = startOfWeek(day, { weekStartsOn });
      return { from, to: addDays(from, 7) };
    }
    case 'month': {
      const from = startOfWeek(startOfMonth(day), { weekStartsOn });
      const lastWeek = startOfWeek(endOfMonth(day), { weekStartsOn });
      return { from, to: addDays(lastWeek, 7) };
    }
    case 'list':
      return { from: day, to: addDays(day, LIST_DAYS) };
  }
}

/** Whether the period on screen is the one with today in it. */
export function showsToday(view: CalendarView, anchor: Date, weekStartsOn: 0 | 1, now: Date = new Date()): boolean {
  // The month grid also shows days of the neighbouring months; those don't count.
  if (view === 'month') return anchor.getFullYear() === now.getFullYear() && anchor.getMonth() === now.getMonth();
  const { from, to } = viewRange(view, anchor, weekStartsOn);
  return now >= from && now < to;
}

/** The next (`1`) or previous (`-1`) period of a view. */
export function shiftAnchor(view: CalendarView, anchor: Date, direction: 1 | -1): Date {
  switch (view) {
    case 'day':
      return addDays(anchor, direction);
    case 'week':
      return addWeeks(anchor, direction);
    case 'month':
      return addMonths(anchor, direction);
    case 'list':
      return addDays(anchor, direction * LIST_DAYS);
  }
}

/** Every day in `[from, to)`. */
export function daysIn({ from, to }: Range): Date[] {
  const days: Date[] = [];
  for (let day = from; day < to; day = addDays(day, 1)) days.push(day);
  return days;
}

/** Local calendar day, `yyyy-MM-dd`. */
export function dayKey(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** Items grouped by the local day they start on, in their original order. */
export function groupByDay<T extends { start: string }>(items: readonly T[]): Map<string, T[]> {
  const groups = new Map<string, T[]>();
  for (const item of items) {
    const key = dayKey(item.start);
    groups.set(key, [...(groups.get(key) ?? []), item]);
  }
  return groups;
}

type Timed = { id: string; start: string; end: string };

export type Placement = { column: number; columns: number };

/**
 * Side-by-side placement for one day's blocks: overlapping appointments share the width,
 * each cluster of overlaps gets as many columns as it needs at its busiest.
 */
export function layoutDay(items: readonly Timed[]): Map<string, Placement> {
  const sorted = [...items].sort((a, b) => a.start.localeCompare(b.start) || b.end.localeCompare(a.end));
  const result = new Map<string, Placement>();
  let cluster: { id: string; column: number }[] = [];
  let columnEnds: string[] = [];
  let clusterEnd = '';

  const close = (): void => {
    for (const { id, column } of cluster) result.set(id, { column, columns: columnEnds.length });
    cluster = [];
    columnEnds = [];
  };

  for (const item of sorted) {
    if (cluster.length > 0 && item.start >= clusterEnd) close();
    let column = columnEnds.findIndex((end) => end <= item.start);
    if (column === -1) column = columnEnds.length;
    columnEnds[column] = item.end;
    cluster.push({ id: item.id, column });
    clusterEnd = cluster.length === 1 || item.end > clusterEnd ? item.end : clusterEnd;
  }
  close();
  return result;
}

/** Statuses that keep the chair busy (a cancelled or missed slot is free again). */
export function occupiesChair(status: AppointmentStatus): boolean {
  return status !== 'cancelled' && status !== 'no_show';
}

/** Appointments that overlap `[start, end)`, other than `excludeId` and freed slots. */
export function findOverlaps<T extends Timed & { status: AppointmentStatus }>(
  items: readonly T[],
  start: string,
  end: string,
  excludeId?: string,
): T[] {
  const from = Date.parse(start);
  const to = Date.parse(end);
  return items.filter(
    (item) => item.id !== excludeId && occupiesChair(item.status) && Date.parse(item.start) < to && Date.parse(item.end) > from,
  );
}

/** Minutes from midnight (local) of an ISO date-time. */
export function minutesOfDay(iso: string): number {
  const date = new Date(iso);
  return date.getHours() * 60 + date.getMinutes();
}

/** `HH:MM` → minutes from midnight. */
export function parseClock(text: string): number {
  const [hours = 0, minutes = 0] = text.split(':').map(Number);
  return hours * 60 + minutes;
}

/** Minutes from midnight → `HH:MM`. */
export function formatClock(minutes: number): string {
  const clamped = Math.max(0, Math.min(minutes, 24 * 60 - 1));
  return `${String(Math.floor(clamped / 60)).padStart(2, '0')}:${String(clamped % 60).padStart(2, '0')}`;
}
