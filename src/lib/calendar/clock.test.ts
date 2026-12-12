import { describe, expect, it } from 'vitest';

import { DIAL, dialPosition, dialValue, HOURS, isClock, MINUTE_STEPS, twoDigits, typeClock } from './clock';

describe('clock', () => {
  it('offers every hour and every five minutes', () => {
    expect(HOURS).toHaveLength(24);
    expect([HOURS[0], HOURS.at(-1)]).toEqual([0, 23]);
    expect(MINUTE_STEPS).toEqual([0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55]);
  });

  it.each(['00:00', '09:05', '23:59'])('accepts %s', (text) => {
    expect(isClock(text)).toBe(true);
  });

  it.each(['', '9:00', '24:00', '12:60', '12:3', 'ab:cd'])('rejects %j', (text) => {
    expect(isClock(text)).toBe(false);
  });

  it('pads to two digits', () => {
    expect([twoDigits(0), twoDigits(7), twoDigits(15)]).toEqual(['00', '07', '15']);
  });

  it('adds the colon while typing, not while deleting', () => {
    expect(typeClock('09', '0')).toBe('09:');
    expect(typeClock('09', '09:')).toBe('09');
    expect(typeClock('09:3', '09:')).toBe('09:3');
    expect(typeClock('9', '')).toBe('9');
  });
});

describe('clock dial', () => {
  it('puts 1–12 on the outer ring and 13–00 on the inner one', () => {
    expect(dialPosition(3, 'hours')).toMatchObject({ angle: 90, radius: DIAL.outer });
    expect(dialPosition(15, 'hours')).toMatchObject({ angle: 90, radius: DIAL.inner });
    expect(dialPosition(12, 'hours')).toMatchObject({ angle: 0, radius: DIAL.outer });
    expect(dialPosition(0, 'hours')).toMatchObject({ angle: 0, radius: DIAL.inner });
    expect(dialPosition(45, 'minutes')).toMatchObject({ angle: 270, radius: DIAL.outer });
  });

  it('reads every hour and minute back from its own spot', () => {
    for (const hour of HOURS) {
      const at = dialPosition(hour, 'hours');
      expect(dialValue(at.x, at.y, 'hours')).toBe(hour);
    }
    for (let minute = 0; minute < 60; minute += 1) {
      const at = dialPosition(minute, 'minutes');
      expect(dialValue(at.x, at.y, 'minutes')).toBe(minute);
    }
  });
});
