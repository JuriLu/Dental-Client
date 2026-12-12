import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';

import { daysIn, viewRange } from '@/lib/appointments/schedule';
import { appointment } from '@/test/fixtures';
import { t } from '@/test/i18n';
import { resetAuth } from '@/test/mocks';

import { MonthView } from './month-view';

jest.mock('@/lib/auth/auth-context', () => jest.requireActual('@/test/auth-module'));

const days = daysIn(viewRange('month', new Date(2026, 11, 1), 1));
const booked = Array.from({ length: 5 }, (_, i) =>
  appointment({ id: `a${i}`, start: new Date(2026, 11, 16, 9 + i).toISOString(), end: new Date(2026, 11, 16, 10 + i).toISOString() }),
);

describe('MonthView', () => {
  it('lists three appointments and counts the rest on wide screens', async () => {
    resetAuth();
    await render(<MonthView days={days} month={11} appointments={booked} wide onPickDay={jest.fn()} />);
    expect(screen.getByText(/09:00 Berisha/)).toBeOnTheScreen();
    expect(screen.queryByText(/12:00 Berisha/)).toBeNull();
    expect(screen.getByText(t('appointments.more', { count: 2 }))).toBeOnTheScreen();
  });

  it('shows only dots on phones, and picks a day', async () => {
    resetAuth();
    const onPickDay = jest.fn();
    await render(<MonthView days={days} month={11} appointments={booked} wide={false} onPickDay={onPickDay} />);
    expect(screen.queryByText(/Berisha/)).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Wednesday 16 December, 5' }));
    expect(onPickDay).toHaveBeenCalledWith(new Date(2026, 11, 16));
  });
});
