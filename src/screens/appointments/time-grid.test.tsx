import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';

import { api } from '@/lib/api';
import { appointment } from '@/test/fixtures';
import { t } from '@/test/i18n';
import { resetAuth } from '@/test/mocks';
import { renderWithProviders } from '@/test/render';

import { TimeGrid } from './time-grid';

jest.mock('@/lib/auth/auth-context', () => jest.requireActual('@/test/auth-module'));

const day = new Date(2026, 11, 16);
const at = (hour: number): string => new Date(2026, 11, 16, hour).toISOString();

beforeEach(() => {
  resetAuth();
  jest.spyOn(api.services, 'list').mockResolvedValue([]);
});

type Handlers = Record<'onOpen' | 'onBook' | 'onPickDay', jest.Mock>;
const handlers = (): Handlers => ({ onOpen: jest.fn(), onBook: jest.fn(), onPickDay: jest.fn() });

describe('TimeGrid', () => {
  it('books any half hour in the visible range', async () => {
    const h = handlers();
    await renderWithProviders(<TimeGrid days={[day]} appointments={[]} startMinutes={480} endMinutes={600} compact={false} {...h} />);
    expect(screen.getAllByRole('button')).toHaveLength(4);
    await fireEvent.press(screen.getByRole('button', { name: '16 December 09:30' }));
    expect(h.onBook).toHaveBeenCalledWith(day, '09:30');
  });

  it('opens an appointment described by time, patient, reason and status', async () => {
    const h = handlers();
    const booked = appointment({ start: at(9), end: at(10), status: 'cancelled' });
    await renderWithProviders(<TimeGrid days={[day]} appointments={[booked]} startMinutes={480} endMinutes={720} compact={false} {...h} />);
    const name = `09:00–10:00, Ana Berisha, Check-up, ${t('status.cancelled')}`;
    await fireEvent.press(screen.getByRole('button', { name }));
    expect(h.onOpen).toHaveBeenCalledWith(booked);
    expect(screen.getByText('09:00–10:00 · Check-up')).toBeOnTheScreen();
  });

  it('has a header per day on a week, and compact blocks show time and surname', async () => {
    const h = handlers();
    const next = new Date(2026, 11, 17);
    const booked = appointment({ start: at(9), end: at(10) });
    await renderWithProviders(<TimeGrid days={[day, next]} appointments={[booked]} startMinutes={480} endMinutes={720} compact {...h} />);
    expect(screen.getByText('Berisha')).toBeOnTheScreen();
    expect(screen.queryByText('Ana Berisha')).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Thursday 17 December' }));
    expect(h.onPickDay).toHaveBeenCalledWith(next);
  });
});
