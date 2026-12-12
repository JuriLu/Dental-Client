/** Pure helpers for the time field and its picker. Times are 24-hour `HH:MM`. */

export const HOURS: readonly number[] = Array.from({ length: 24 }, (_, hour) => hour);

/** The picker offers every five minutes; anything in between can be typed. */
export const MINUTE_STEPS: readonly number[] = Array.from({ length: 12 }, (_, i) => i * 5);

const CLOCK = /^([01]\d|2[0-3]):[0-5]\d$/;

export function isClock(text: string): boolean {
  return CLOCK.test(text);
}

export function twoDigits(value: number): string {
  return String(value).padStart(2, '0');
}

/** Adds the colon once two digits are typed (not while deleting), so a number pad is enough. */
export function typeClock(next: string, previous: string): string {
  return /^\d{2}$/.test(next) && next.length > previous.length ? `${next}:` : next;
}

export type ClockMode = 'hours' | 'minutes';

/** The dial's measures. Hours 1–12 sit on the outer ring, 13–23 and 00 on the inner one. */
export const DIAL = { size: 256, outer: 108, inner: 72, knob: 36 } as const;

/** Where a value sits on the dial: degrees clockwise from 12 o'clock, distance and coordinates. */
export function dialPosition(value: number, mode: ClockMode): { angle: number; radius: number; x: number; y: number } {
  const angle = mode === 'hours' ? (value % 12) * 30 : value * 6;
  const radius = mode === 'hours' && (value === 0 || value > 12) ? DIAL.inner : DIAL.outer;
  const radians = (angle * Math.PI) / 180;
  return { angle, radius, x: DIAL.size / 2 + radius * Math.sin(radians), y: DIAL.size / 2 - radius * Math.cos(radians) };
}

/** The hour or minute under a touch at `x`, `y` (measured from the dial's top left corner). */
export function dialValue(x: number, y: number, mode: ClockMode): number {
  const dx = x - DIAL.size / 2;
  const dy = y - DIAL.size / 2;
  const angle = ((Math.atan2(dx, -dy) * 180) / Math.PI + 360) % 360;
  if (mode === 'minutes') return Math.round(angle / 6) % 60;
  const step = Math.round(angle / 30) % 12;
  const inner = Math.hypot(dx, dy) < (DIAL.outer + DIAL.inner) / 2;
  if (inner) return step === 0 ? 0 : step + 12;
  return step === 0 ? 12 : step;
}
