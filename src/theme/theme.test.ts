import { describe, expect, it } from 'vitest';

import { APPOINTMENT_STATUSES } from '@/types/api';

import { appointmentStatusTone, colors, tones } from './colors';
import { layout, textTones } from './tokens';

describe('theme', () => {
  it('colours every appointment status', () => {
    for (const status of APPOINTMENT_STATUSES) {
      expect(tones[appointmentStatusTone[status]]).toBeDefined();
    }
  });

  it('gives each tone a foreground and a background', () => {
    for (const { fg, bg } of Object.values(tones)) {
      expect(fg).toMatch(/^#|^rgb/);
      expect(bg).toMatch(/^#|^rgb/);
    }
  });

  it('keeps text tones in sync with the palette', () => {
    expect(textTones.default).toBe(colors.text);
    expect(textTones.danger).toBe(colors.danger);
  });

  it('puts the wide breakpoint above the medium one', () => {
    expect(layout.wideBreakpoint).toBeGreaterThan(layout.mediumBreakpoint);
  });
});
