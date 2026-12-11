import { describe, expect, it } from '@jest/globals';
import { render, screen } from '@testing-library/react-native';

import { InfoBanner } from './info-banner';

describe('InfoBanner', () => {
  it('shows title and message', async () => {
    await render(<InfoBanner title="Heads up" message="Offline" />);
    expect(screen.getByText('Heads up')).toBeOnTheScreen();
    expect(screen.getByText('Offline')).toBeOnTheScreen();
  });

  it('is announced as an alert only for the danger tone', async () => {
    await render(<InfoBanner tone="danger" message="Failed" />);
    expect(screen.getByRole('alert')).toBeOnTheScreen();
  });

  it('is not an alert for other tones', async () => {
    await render(<InfoBanner tone="success" message="Saved" />);
    expect(screen.queryByRole('alert')).toBeNull();
  });
});
