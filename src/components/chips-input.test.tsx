import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { useState, type JSX } from 'react';

import { t } from '@/test/i18n';

import { ChipList } from './chip-list';
import { ChipsInput } from './chips-input';

type HarnessProps = { initial?: string[]; onPick?: (key: string) => void };

function Harness({ initial = [], onPick }: HarnessProps): JSX.Element {
  const [items, setItems] = useState<string[]>(initial);
  return (
    <ChipsInput
      label="Reasons"
      items={items}
      onAdd={(text) => setItems((list) => [...list, text])}
      onRemove={(index) => setItems((list) => list.filter((_, i) => i !== index))}
      suggestions={[
        { key: 's1', label: 'Cleaning' },
        { key: 's2', label: 'Filling' },
      ]}
      onPickSuggestion={(key) => {
        onPick?.(key);
        setItems((list) => [...list, key === 's1' ? 'Cleaning' : 'Filling']);
      }}
    />
  );
}

describe('ChipsInput', () => {
  it('adds what is typed on Enter, and several at once with commas', async () => {
    await render(<Harness />);
    const input = screen.getByLabelText('Reasons');
    await fireEvent.changeText(input, 'Pain');
    await fireEvent(input, 'submitEditing');
    expect(screen.getByText('Pain')).toBeOnTheScreen();
    await fireEvent.changeText(input, 'Check-up, X-ray, Fil');
    expect(screen.getByText('Check-up')).toBeOnTheScreen();
    expect(screen.getByText('X-ray')).toBeOnTheScreen();
    // Three chips switch to the list layout, so the field is drawn again.
    expect(screen.getByLabelText('Reasons')).toHaveDisplayValue('Fil');
  });

  it('filters suggestions by what is typed and adds the one tapped', async () => {
    const onPick = jest.fn();
    await render(<Harness onPick={onPick} />);
    await fireEvent.changeText(screen.getByLabelText('Reasons'), 'fil');
    expect(screen.queryByRole('button', { name: t('common.addItem', { name: 'Cleaning' }) })).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: t('common.addItem', { name: 'Filling' }) }));
    expect(onPick).toHaveBeenCalledWith('s2');
  });

  it('removes a chip from its button, and the last one with Backspace', async () => {
    await render(<Harness initial={['A', 'B']} />);
    await fireEvent.press(screen.getByRole('button', { name: t('common.removeItem', { name: 'A' }) }));
    expect(screen.queryByText('A')).toBeNull();
    await fireEvent(screen.getByLabelText('Reasons'), 'keyPress', { nativeEvent: { key: 'Backspace' } });
    expect(screen.queryByText('B')).toBeNull();
  });

  it('keeps typed text that was not confirmed when leaving the field', async () => {
    await render(<Harness />);
    const input = screen.getByLabelText('Reasons');
    await fireEvent.changeText(input, 'Sensitivity');
    await fireEvent(input, 'blur');
    expect(screen.getByText('Sensitivity')).toBeOnTheScreen();
  });
});

describe('ChipList', () => {
  it('shows a few items as chips, and numbers them from three on', async () => {
    const { rerender } = await render(<ChipList items={['A', 'B']} />);
    expect(screen.queryByText('1')).toBeNull();
    await rerender(<ChipList items={['A', 'B', 'C']} />);
    expect(screen.getByText('1')).toBeOnTheScreen();
    expect(screen.getByText('3')).toBeOnTheScreen();
  });
});
