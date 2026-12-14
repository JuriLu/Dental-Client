import { describe, expect, it } from '@jest/globals';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import { t } from '@/test/i18n';

import { AppText } from './app-text';
import { HelpBubble } from './help-bubble';

describe('HelpBubble', () => {
  it('opens from the "?" and closes on a press outside', async () => {
    await render(
      <HelpBubble label="Help">
        <AppText>Explanation</AppText>
      </HelpBubble>,
    );
    expect(screen.queryByText('Explanation')).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Help' }));
    expect(screen.getByText('Explanation')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: t('common.close') }));
    await waitFor(() => expect(screen.queryByText('Explanation')).toBeNull());
  });
});
