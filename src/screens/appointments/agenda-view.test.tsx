import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';

import { api } from '@/lib/api';
import { appointment } from '@/test/fixtures';
import { t } from '@/test/i18n';
import { resetAuth } from '@/test/mocks';
import { renderWithProviders } from '@/test/render';

import { AgendaView } from './agenda-view';

jest.mock('@/lib/auth/auth-context', () => jest.requireActual('@/test/auth-module'));

const at = (day: number, hour: number): string => new Date(2026, 11, day, hour).toISOString();

beforeEach(() => {
  resetAuth();
  jest.spyOn(api.services, 'list').mockResolvedValue([]);
});

describe('AgendaView', () => {
  it('says when nothing is booked', async () => {
    await renderWithProviders(<AgendaView appointments={[]} onOpen={jest.fn()} />);
    expect(screen.getByText(t('appointments.emptyList'))).toBeOnTheScreen();
  });

  it('groups by day and opens an appointment', async () => {
    const onOpen = jest.fn();
    const first = appointment({ id: 'a1', start: at(14, 9), end: at(14, 10) });
    const second = appointment({ id: 'a2', start: at(16, 11), end: at(16, 12) });
    await renderWithProviders(<AgendaView appointments={[first, second]} onOpen={onOpen} />);
    expect(screen.getByText(/Monday 14 December/)).toBeOnTheScreen();
    expect(screen.getByText(/Wednesday 16 December/)).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: /^11:00, Ana Berisha/ }));
    expect(onOpen).toHaveBeenCalledWith(second);
  });
});
