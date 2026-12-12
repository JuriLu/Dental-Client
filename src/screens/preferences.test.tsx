import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent, screen, waitFor } from '@testing-library/react-native';

import { t } from '@/test/i18n';
import { renderWithProviders } from '@/test/render';
import { user } from '@/test/fixtures';
import { authState, resetAuth } from '@/test/mocks';
import i18n from '@/lib/i18n';

import { PreferencesScreen } from './preferences';

jest.mock('@/lib/auth/auth-context', () => jest.requireActual('@/test/auth-module'));


beforeEach(() => resetAuth());
afterEach(async () => {
  await i18n.changeLanguage('en');
});

describe('PreferencesScreen', () => {
  it('marks the saved choices as selected', async () => {
    await renderWithProviders(<PreferencesScreen />);
    expect(screen.getByRole('button', { name: /English/ })).toBeSelected();
    expect(screen.getByRole('radio', { name: t('preferences.monday') })).toBeChecked();
  });

  it('saves a new language and confirms', async () => {
    await renderWithProviders(<PreferencesScreen />);
    await fireEvent.press(screen.getByRole('button', { name: /Italiano/ }));
    await waitFor(() => expect(authState.updatePreferences).toHaveBeenCalledWith({ language: 'it' }));
    expect(await screen.findByText(t('preferences.saved'))).toBeOnTheScreen();
  });

  it('saves a date format', async () => {
    await renderWithProviders(<PreferencesScreen />);
    await fireEvent.press(screen.getByRole('button', { name: /YYYY-MM-DD/i }));
    await waitFor(() => expect(authState.updatePreferences).toHaveBeenCalledWith({ dateFormat: 'yyyy-MM-dd' }));
  });

  it('saves the first day of the week', async () => {
    await renderWithProviders(<PreferencesScreen />);
    await fireEvent.press(screen.getByRole('radio', { name: t('preferences.sunday') }));
    await waitFor(() => expect(authState.updatePreferences).toHaveBeenCalledWith({ weekStartsOn: 0 }));
  });

  it('does nothing when the current choice is tapped again', async () => {
    await renderWithProviders(<PreferencesScreen />);
    await fireEvent.press(screen.getByRole('button', { name: /English/ }));
    expect(authState.updatePreferences).not.toHaveBeenCalled();
  });

  it('shows an error when saving fails', async () => {
    authState.updatePreferences = jest.fn(async () => {
      throw new Error('nope');
    });
    await renderWithProviders(<PreferencesScreen />);
    await fireEvent.press(screen.getByRole('radio', { name: t('preferences.sunday') }));
    expect(await screen.findByText(t('preferences.saveFailed'))).toBeOnTheScreen();
  });

  it('selects the default date format when the user has none saved', async () => {
    resetAuth({ user: { ...user, preferences: { ...user.preferences, dateFormat: 'unknown' } } });
    await renderWithProviders(<PreferencesScreen />);
    expect(screen.getByRole('button', { name: /DD\/MM\/YYYY/i })).toBeTruthy();
  });
});
