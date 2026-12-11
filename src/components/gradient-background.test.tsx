import { describe, expect, it } from '@jest/globals';
import { render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';

import { GradientBackground } from './gradient-background';

describe('GradientBackground', () => {
  it('renders its children on top of the gradient', async () => {
    await render(
      <GradientBackground>
        <Text>inside</Text>
      </GradientBackground>,
    );
    expect(screen.getByText('inside')).toBeOnTheScreen();
  });

  it('accepts the sidebar variant', async () => {
    await render(
      <GradientBackground variant="sidebar">
        <Text>side</Text>
      </GradientBackground>,
    );
    expect(screen.getByText('side')).toBeOnTheScreen();
  });
});
