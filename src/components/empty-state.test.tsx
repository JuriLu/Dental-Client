import { describe, expect, it } from '@jest/globals';
import { render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';

import { EmptyState } from './empty-state';

describe('EmptyState', () => {
  it('shows title, message and action', async () => {
    await render(<EmptyState icon="search" title="Nothing here" message="Try again" action={<Text>Add one</Text>} />);
    expect(screen.getByText('Nothing here')).toBeOnTheScreen();
    expect(screen.getByText('Try again')).toBeOnTheScreen();
    expect(screen.getByText('Add one')).toBeOnTheScreen();
  });

  it('works with only a title', async () => {
    await render(<EmptyState icon="search" title="Nothing here" />);
    expect(screen.getByText('Nothing here')).toBeOnTheScreen();
  });
});
