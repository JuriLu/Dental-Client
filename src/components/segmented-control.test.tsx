import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';

import { SegmentedControl } from './segmented-control';

const options = [
  { value: 'ALL', label: 'Lek' },
  { value: 'EUR', label: 'Euro' },
] as const;

describe('SegmentedControl', () => {
  it('marks the current value as checked', async () => {
    await render(<SegmentedControl options={options} value="EUR" onChange={jest.fn()} accessibilityLabel="Currency" />);
    expect(screen.getByRole('radio', { name: 'Euro' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'Lek' })).not.toBeChecked();
  });

  it('reports another choice', async () => {
    const onChange = jest.fn();
    await render(<SegmentedControl options={options} value="ALL" onChange={onChange} accessibilityLabel="Currency" />);
    await fireEvent.press(screen.getByRole('radio', { name: 'Euro' }));
    expect(onChange).toHaveBeenCalledWith('EUR');
  });

  it('does not report re-selecting the current value', async () => {
    const onChange = jest.fn();
    await render(<SegmentedControl options={options} value="ALL" onChange={onChange} accessibilityLabel="Currency" />);
    await fireEvent.press(screen.getByRole('radio', { name: 'Lek' }));
    expect(onChange).not.toHaveBeenCalled();
  });

  it('works with numeric values and ignores presses when disabled', async () => {
    const onChange = jest.fn();
    await render(
      <SegmentedControl
        options={[
          { value: 0, label: 'Sunday' },
          { value: 1, label: 'Monday' },
        ]}
        value={1}
        onChange={onChange}
        accessibilityLabel="Week start"
        disabled
      />,
    );
    await fireEvent.press(screen.getByRole('radio', { name: 'Sunday' }));
    expect(onChange).not.toHaveBeenCalled();
  });
});
