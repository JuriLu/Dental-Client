import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';

import { IconButton } from './icon-button';

describe('IconButton', () => {
  it('is named by its label and can be pressed', async () => {
    const onPress = jest.fn();
    await render(<IconButton icon="add" label="Add" variant="primary" onPress={onPress} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Add' }));
    expect(onPress).toHaveBeenCalled();
  });

  it('ignores presses when disabled', async () => {
    const onPress = jest.fn();
    await render(<IconButton icon="add" label="Add" disabled onPress={onPress} />);
    const button = screen.getByRole('button', { name: 'Add' });
    expect(button).toBeDisabled();
    await fireEvent.press(button);
    expect(onPress).not.toHaveBeenCalled();
  });
});
