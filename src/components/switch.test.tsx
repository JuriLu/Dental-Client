import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';

import { SwitchField } from './switch';

describe('SwitchField', () => {
  it('shows label and hint and reflects the value', async () => {
    await render(<SwitchField label="Active" hint="Shown in lists" value onValueChange={jest.fn()} />);
    expect(screen.getByText('Active')).toBeOnTheScreen();
    expect(screen.getByText('Shown in lists')).toBeOnTheScreen();
    expect(screen.getByRole('switch', { name: 'Active' })).toBeChecked();
  });

  it('reports toggling', async () => {
    const onValueChange = jest.fn();
    await render(<SwitchField label="Active" value={false} onValueChange={onValueChange} />);
    await fireEvent(screen.getByLabelText('Active'), 'valueChange', true);
    expect(onValueChange).toHaveBeenCalledWith(true);
  });
});
