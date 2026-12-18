import { describe, expect, it, jest } from '@jest/globals';
import { screen } from '@testing-library/react-native';

import { t } from '@/test/i18n';
import { renderWithProviders } from '@/test/render';

import { DeveloperCredit } from './developer-credit';

// The app version comes from the Expo config, which does not exist under Jest, so this file stands in for it.
jest.mock('expo-constants', () => ({ __esModule: true, default: { expoConfig: { version: '9.9.9' } } }));

describe('DeveloperCredit', () => {
  it('shows who built the app and the app version under it', async () => {
    await renderWithProviders(<DeveloperCredit />);
    expect(screen.getByText(t('common.developedBy', { name: 'JL', year: '2026' }))).toBeOnTheScreen();
    expect(screen.getByText(t('common.version', { version: '9.9.9' }))).toBeOnTheScreen();
  });
});
