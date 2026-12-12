import { afterEach, describe, expect, it, jest } from '@jest/globals';
import { render, screen } from '@testing-library/react-native';

import i18n from '@/lib/i18n';
import { dashboard, user } from '@/test/fixtures';

import { Hero } from './hero';

jest.mock('@/lib/auth/auth-context', () => jest.requireActual('@/test/auth-module'));

afterEach(() => {
  jest.useRealTimers();
});

describe('Hero', () => {
  it.each([
    [8, 'home.greetingMorning'],
    [13, 'home.greetingAfternoon'],
    [20, 'home.greetingEvening'],
  ] as const)('greets by name at %i:00', async (hour, key) => {
    jest.useFakeTimers({ now: new Date(2026, 10, 11, hour, 0), doNotFake: ['setTimeout', 'setInterval', 'queueMicrotask', 'nextTick', 'setImmediate'] });
    await render(<Hero user={user} counts={dashboard().appointments} inset={false} />);
    expect(screen.getByText(i18n.t(key, { name: 'Juri' }))).toBeOnTheScreen();
  });

  it('shows the appointment counts', async () => {
    await render(<Hero user={user} counts={dashboard().appointments} inset />);
    expect(screen.getByLabelText(`${i18n.t('home.today')}: 4`)).toBeOnTheScreen();
    expect(screen.getByLabelText(`${i18n.t('status.confirmed')}: 2`)).toBeOnTheScreen();
  });

  it('shows dashes while the counts are loading', async () => {
    await render(<Hero user={null} counts={undefined} inset={false} />);
    expect(screen.getByLabelText(`${i18n.t('home.today')}: –`)).toBeOnTheScreen();
  });
});
