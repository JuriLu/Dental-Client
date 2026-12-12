import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { act, renderHook } from '@testing-library/react-native';

import i18n from '@/lib/i18n';
import { resetAuth } from '@/test/mocks';
import { user } from '@/test/fixtures';

import { useFormatters } from './use-formatters';

jest.mock('@/lib/auth/auth-context', () => jest.requireActual('@/test/auth-module'));

const day = new Date(2026, 11, 11, 14, 5);

beforeEach(() => resetAuth());
afterEach(async () => {
  await i18n.changeLanguage('en');
});

describe('useFormatters', () => {
  it('formats short dates in the format the user chose', async () => {
    resetAuth({ user: { ...user, preferences: { ...user.preferences, dateFormat: 'yyyy-MM-dd' } } });
    const { result } = await renderHook(() => useFormatters());
    expect(result.current.shortDate(day)).toBe('2026-12-11');
  });

  it('exposes the date format pattern, for typing dates', async () => {
    resetAuth({ user: { ...user, preferences: { ...user.preferences, dateFormat: 'MM/dd/yyyy' } } });
    const { result } = await renderHook(() => useFormatters());
    expect(result.current.dateFormat).toBe('MM/dd/yyyy');
  });

  it('falls back to dd/MM/yyyy without a user or with an unknown format', async () => {
    resetAuth({ user: null });
    const first = await renderHook(() => useFormatters());
    expect(first.result.current.shortDate(day)).toBe('11/12/2026');

    resetAuth({ user: { ...user, preferences: { ...user.preferences, dateFormat: 'nonsense' } } });
    const second = await renderHook(() => useFormatters());
    expect(second.result.current.shortDate(day)).toBe('11/12/2026');
  });

  it('formats time as 24-hour HH:mm', async () => {
    const { result } = await renderHook(() => useFormatters());
    expect(result.current.time(day)).toBe('14:05');
  });

  it('reports the UI language and formats money for it', async () => {
    const { result } = await renderHook(() => useFormatters());
    expect(result.current.language).toBe('en');
    expect(result.current.money(1500, 'ALL')).toMatch(/1,?500/);
    await act(async () => {
      await i18n.changeLanguage('it');
    });
    expect(result.current.language).toBe('it');
  });
});
