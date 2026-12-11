import { describe, expect, it, jest } from '@jest/globals';
import { Alert } from 'react-native';

import { confirmAsync } from './confirm';

type Button = { text?: string; onPress?: () => void };

function lastButtons(spy: jest.SpiedFunction<typeof Alert.alert>): Button[] {
  return (spy.mock.calls.at(-1)?.[2] ?? []) as Button[];
}

describe('confirmAsync (native)', () => {
  it('resolves true when the confirm button is pressed, with its label', async () => {
    const spy = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
    const result = confirmAsync('Delete it?', 'Delete');
    const buttons = lastButtons(spy);
    expect(spy.mock.calls[0]?.[0]).toBe('Delete it?');
    expect(buttons.map((b) => b.text)).toEqual(['Cancel', 'Delete']);
    buttons[1]?.onPress?.();
    await expect(result).resolves.toBe(true);
  });

  it('resolves false on cancel', async () => {
    const spy = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
    const result = confirmAsync('Delete it?');
    lastButtons(spy)[0]?.onPress?.();
    await expect(result).resolves.toBe(false);
  });

  it('resolves false when the dialog is dismissed', async () => {
    const spy = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
    const result = confirmAsync('Delete it?');
    const options = spy.mock.calls[0]?.[3];
    options?.onDismiss?.();
    await expect(result).resolves.toBe(false);
  });
});
