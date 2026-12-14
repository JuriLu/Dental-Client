import { focusManager } from '@tanstack/react-query';
import { useEffect } from 'react';
import { AppState, Platform } from 'react-native';

/**
 * Tells React Query when the app is in front, so it refreshes on return and stops polling in the background.
 * The web needs nothing: React Query watches the page's visibility itself.
 */
export function useAppFocus(): void {
  useEffect(() => {
    if (Platform.OS === 'web') return undefined;
    const subscription = AppState.addEventListener('change', (state) => focusManager.setFocused(state === 'active'));
    return () => subscription.remove();
  }, []);
}
