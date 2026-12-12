import { describe, expect, it, jest } from '@jest/globals';
import { render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';

import { ChipList } from './chip-list';

describe('ChipList', () => {
  it('draws nothing without items', async () => {
    await render(<ChipList items={[]} />);
    expect(screen.toJSON()).toBeNull();
  });

  it('keeps one or two as plain chips', async () => {
    await render(<ChipList items={['Filling', 'X-ray']} />);
    expect(screen.getByText('Filling')).toBeOnTheScreen();
    expect(screen.queryByText('1')).toBeNull();
  });

  it('numbers three or more', async () => {
    await render(<ChipList items={['Filling', 'X-ray', 'Cleaning']} />);
    expect(screen.getByText('1')).toBeOnTheScreen();
    expect(screen.getByText('3')).toBeOnTheScreen();
  });

  it('draws an action after each chip', async () => {
    const renderAction = jest.fn((item: string, index: number) => <Text>{`remove ${index} ${item}`}</Text>);
    await render(<ChipList items={['Filling', 'X-ray']} renderAction={renderAction} />);
    expect(screen.getByText('remove 1 X-ray')).toBeOnTheScreen();
  });
});
