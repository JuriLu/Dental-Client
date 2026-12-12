import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';

import { PickerOption } from './picker-option';

describe('PickerOption', () => {
  it('can be pressed and says whether it is selected', async () => {
    const onPress = jest.fn();
    await render(<PickerOption label="March" selected width="25%" onPress={onPress} />);
    const option = screen.getByRole('button', { name: 'March' });
    expect(option).toBeSelected();
    await fireEvent.press(option);
    expect(onPress).toHaveBeenCalled();
  });

  it('does nothing when disabled', async () => {
    const onPress = jest.fn();
    await render(<PickerOption label="May" selected={false} disabled width="25%" onPress={onPress} />);
    const option = screen.getByRole('button', { name: 'May' });
    expect(option).toBeDisabled();
    await fireEvent.press(option);
    expect(onPress).not.toHaveBeenCalled();
  });
});
