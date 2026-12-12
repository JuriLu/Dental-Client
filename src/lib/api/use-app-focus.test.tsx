import { describe, expect, it, jest } from '@jest/globals';
import { focusManager } from '@tanstack/react-query';
import { renderHook } from '@testing-library/react-native';
import { AppState, type AppStateStatus } from 'react-native';

import { useAppFocus } from './use-app-focus';

describe('useAppFocus', () => {
  it('passes the app moving to the front or back on to React Query, until unmounted', async () => {
    const remove = jest.fn();
    let change: (state: AppStateStatus) => void = () => undefined;
    jest.spyOn(AppState, 'addEventListener').mockImplementation((_type, listener) => {
      change = listener as (state: AppStateStatus) => void; // the only event the hook listens to
      return { remove } as never;
    });
    const setFocused = jest.spyOn(focusManager, 'setFocused').mockImplementation(() => undefined);

    const hook = await renderHook(() => useAppFocus());
    change('background');
    change('active');
    expect(setFocused.mock.calls).toEqual([[false], [true]]);
    await hook.unmount();
    expect(remove).toHaveBeenCalled();
  });
});
