import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';
import type { JSX } from 'react';
import { useForm } from 'react-hook-form';

import { t } from '@/test/i18n';

import { TimeField } from './time-field';

type FormProps = { at?: string; onValueChange?: (next: string, previous: string) => void };

function Form({ at = '', onValueChange }: FormProps): JSX.Element {
  const { control } = useForm<{ at: string }>({ defaultValues: { at } });
  return <TimeField control={control} name="at" label="Starts" onValueChange={onValueChange} />;
}

const press = (name: string): Promise<unknown> => fireEvent.press(screen.getByRole('button', { name }));
const openClock = (): Promise<unknown> => press(`${t('common.openClock')}: Starts`);

describe('TimeField', () => {
  it('picks a time from the clock and reports the previous one', async () => {
    const onValueChange = jest.fn();
    await render(<Form at="09:00" onValueChange={onValueChange} />);
    await openClock();
    await press('11');
    await press(':15');
    await press(t('common.ok'));
    expect(screen.getByDisplayValue('11:15')).toBeOnTheScreen();
    expect(onValueChange).toHaveBeenCalledWith('11:15', '09:00');
    expect(screen.queryByRole('button', { name: ':15' })).toBeNull();
  });

  it('can still be typed, with the colon added', async () => {
    await render(<Form />);
    await fireEvent.changeText(screen.getByLabelText('Starts'), '14');
    expect(screen.getByDisplayValue('14:')).toBeOnTheScreen();
    await fireEvent.changeText(screen.getByLabelText('Starts'), '14:07');
    expect(screen.getByDisplayValue('14:07')).toBeOnTheScreen();
  });

  it('closes without changing anything, and starts at the hours next time', async () => {
    await render(<Form at="09:00" />);
    await openClock();
    await press('11');
    await press(t('common.cancel'));
    expect(screen.getByDisplayValue('09:00')).toBeOnTheScreen();
    await openClock();
    expect(screen.getByRole('button', { name: '11' })).toBeOnTheScreen(); // the hours again
  });
});
