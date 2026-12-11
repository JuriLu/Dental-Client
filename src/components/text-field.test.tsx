import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';

import { TextField } from './text-field';

describe('TextField', () => {
  it('is labelled and reports typing', async () => {
    const onChangeText = jest.fn();
    await render(<TextField label="Name" value="" onChangeText={onChangeText} />);
    await fireEvent.changeText(screen.getByLabelText('Name'), 'Ana');
    expect(onChangeText).toHaveBeenCalledWith('Ana');
  });

  it('shows error instead of hint', async () => {
    await render(<TextField label="Name" hint="Hint" error="Required" value="" />);
    expect(screen.getByText('Required')).toBeOnTheScreen();
    expect(screen.queryByText('Hint')).toBeNull();
  });

  it('keeps calling the focus and blur handlers it was given', async () => {
    const onFocus = jest.fn();
    const onBlur = jest.fn();
    await render(<TextField label="Name" value="" onFocus={onFocus} onBlur={onBlur} />);
    await fireEvent(screen.getByLabelText('Name'), 'focus');
    await fireEvent(screen.getByLabelText('Name'), 'blur');
    expect(onFocus).toHaveBeenCalledTimes(1);
    expect(onBlur).toHaveBeenCalledTimes(1);
  });

  it('toggles password visibility', async () => {
    await render(<TextField label="Password" value="secret" password />);
    expect(screen.getByLabelText('Password').props.secureTextEntry).toBe(true);
    await fireEvent.press(screen.getByRole('button', { name: 'Show password' }));
    expect(screen.getByLabelText('Password').props.secureTextEntry).toBe(false);
    await fireEvent.press(screen.getByRole('button', { name: 'Hide password' }));
    expect(screen.getByLabelText('Password').props.secureTextEntry).toBe(true);
  });
});
