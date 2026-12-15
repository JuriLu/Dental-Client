import { describe, expect, it } from '@jest/globals';
import { screen } from '@testing-library/react-native';
import { Text } from 'react-native';

import { renderWithProviders } from '@/test/render';

import { HoverTip } from './hover-tip';

describe('HoverTip', () => {
  it('draws its children untouched where there is no hover (Android), without the popover', async () => {
    await renderWithProviders(
      <HoverTip text="Allergies: Penicillin">
        <Text>icon</Text>
      </HoverTip>,
    );
    expect(screen.getByText('icon')).toBeOnTheScreen();
    expect(screen.queryByText('Allergies: Penicillin')).toBeNull();
  });
});
