import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';

import { AppText } from '@/components';

import { ServiceCard } from './service-card';

describe('ServiceCard', () => {
  it('shows the service with its prices and corner, and opens on press', async () => {
    const onPress = jest.fn();
    await render(
      <ServiceCard name="Filling" category="Restorative" price="ALL 5,000" secondPrice="€50" corner={<AppText>corner</AppText>} onPress={onPress} />,
    );
    for (const text of ['Filling', 'Restorative', 'ALL 5,000', '€50', 'corner']) expect(screen.getByText(text)).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Filling, ALL 5,000, €50' }));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('works with one price and no category', async () => {
    await render(<ServiceCard name="Filling" price="€50" corner={null} onPress={jest.fn()} />);
    expect(screen.getByRole('button', { name: 'Filling, €50' })).toBeOnTheScreen();
  });
});
