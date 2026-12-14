import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';

import { Checkbox } from './checkbox';

describe('Checkbox', () => {
  it('shows its state and asks for the opposite when pressed', async () => {
    const onChange = jest.fn();
    await render(<Checkbox label="Cash" checked onChange={onChange} />);
    const box = screen.getByRole('checkbox', { name: 'Cash' });
    expect(box).toBeChecked();
    await fireEvent.press(box);
    expect(onChange).toHaveBeenCalledWith(false);
  });
});
