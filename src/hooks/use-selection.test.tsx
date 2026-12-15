import { describe, expect, it } from '@jest/globals';
import { act, renderHook } from '@testing-library/react-native';

import { useSelection } from './use-selection';

describe('useSelection', () => {
  it('picks and unpicks rows once the mode is on', async () => {
    const { result } = await renderHook(() => useSelection(['a', 'b', 'c']));
    expect(result.current.active).toBe(false);
    await act(async () => result.current.toggleMode());
    await act(async () => result.current.toggle('a'));
    await act(async () => result.current.toggle('c'));
    expect(result.current.selected).toEqual(['a', 'c']);
    expect(result.current.has('b')).toBe(false);
    await act(async () => result.current.toggle('a'));
    expect(result.current.selected).toEqual(['c']);
  });

  it('forgets the picks when the mode is turned off', async () => {
    const { result } = await renderHook(() => useSelection(['a']));
    await act(async () => result.current.toggleMode());
    await act(async () => result.current.toggle('a'));
    await act(async () => result.current.toggleMode());
    await act(async () => result.current.toggleMode());
    expect(result.current.selected).toEqual([]);
  });

  it('does not count rows that are no longer shown', async () => {
    const { result, rerender } = await renderHook((ids: string[]) => useSelection(ids), { initialProps: ['a', 'b'] });
    await act(async () => result.current.toggleMode());
    await act(async () => result.current.toggle('a'));
    await act(async () => result.current.toggle('b'));
    await rerender(['b']);
    expect(result.current.selected).toEqual(['b']);
    expect(result.current.has('a')).toBe(false);
  });

  it('turns the mode on with one row picked', async () => {
    const { result } = await renderHook(() => useSelection(['a', 'b']));
    await act(async () => result.current.begin('b'));
    expect(result.current.active).toBe(true);
    expect(result.current.selected).toEqual(['b']);
  });
});
