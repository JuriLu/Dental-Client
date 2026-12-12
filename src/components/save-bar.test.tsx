import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';

import { SaveBar } from './save-bar';

describe('SaveBar', () => {
  it('calls onSave from the button', async () => {
    const onSave = jest.fn();
    await render(<SaveBar saveLabel="Save changes" onSave={onSave} saving={false} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Save changes' }));
    expect(onSave).toHaveBeenCalledTimes(1);
  });

  it('can use another icon for the main button', async () => {
    await render(<SaveBar saveLabel="Next" saveIcon="arrow_forward" onSave={jest.fn()} saving={false} />);
    expect(screen.getByRole('button', { name: 'Next' })).toBeOnTheScreen();
  });

  it('shows the status message and the secondary action', async () => {
    await render(
      <SaveBar
        saveLabel="Save"
        onSave={jest.fn()}
        saving={false}
        status={{ tone: 'danger', message: 'Fix the errors' }}
        secondary={<Text>Delete</Text>}
      />,
    );
    expect(screen.getByText('Fix the errors')).toBeOnTheScreen();
    expect(screen.getByText('Delete')).toBeOnTheScreen();
  });

  it('cannot be pressed while saving or disabled', async () => {
    const onSave = jest.fn();
    const { rerender } = await render(<SaveBar saveLabel="Save" onSave={onSave} saving />);
    await fireEvent.press(screen.getByRole('button', { name: 'Save' }));
    await rerender(<SaveBar saveLabel="Save" onSave={onSave} saving={false} disabled />);
    await fireEvent.press(screen.getByRole('button', { name: 'Save' }));
    expect(onSave).not.toHaveBeenCalled();
  });
});
