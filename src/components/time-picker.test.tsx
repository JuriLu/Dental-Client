import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';

import { dialPosition, type ClockMode } from '@/lib/calendar/clock';
import { t } from '@/test/i18n';

import { TimePicker } from './time-picker';

const press = (name: string): Promise<unknown> => fireEvent.press(screen.getByRole('button', { name }));
const header = (mode: 'Hour' | 'Minute', value: string): string => `${t(`common.choose${mode}`)}: ${value}`;

/** A finger event on the dial, over the spot of `value`. */
function touch(type: 'Grant' | 'Move' | 'Release', value: number, mode: ClockMode): Promise<unknown> {
  const { x, y } = dialPosition(value, mode);
  return fireEvent(screen.getByTestId('clock-dial'), `responder${type}`, { nativeEvent: { locationX: x, locationY: y } });
}

async function open(value: string): Promise<{ onAccept: jest.Mock; onCancel: jest.Mock }> {
  const handlers = { onAccept: jest.fn(), onCancel: jest.fn() };
  await render(<TimePicker value={value} initial="08:00" {...handlers} />);
  return handlers;
}

describe('TimePicker', () => {
  it('asks for the hour, then the minutes, and hands over on OK', async () => {
    const { onAccept } = await open('');
    expect(screen.queryByRole('button', { name: ':30' })).toBeNull();
    await press('14');
    await press(':35');
    expect(onAccept).not.toHaveBeenCalled();
    await press(t('common.ok'));
    expect(onAccept).toHaveBeenCalledWith('14:35');
  });

  it('follows a finger dragged round the dial, to any minute', async () => {
    const { onAccept } = await open('09:00');
    await touch('Grant', 10, 'hours');
    await touch('Move', 16, 'hours');
    await touch('Release', 16, 'hours'); // lifting the finger moves on to the minutes
    await touch('Grant', 5, 'minutes');
    await touch('Release', 7, 'minutes');
    await press(t('common.ok'));
    expect(onAccept).toHaveBeenCalledWith('16:07');
  });

  it('marks the current time, and goes back to the hours from the header', async () => {
    await open('09:30');
    expect(screen.getByRole('button', { name: '09' })).toBeSelected();
    await press(header('Minute', '30'));
    expect(screen.getByRole('button', { name: ':30' })).toBeSelected();
    await press(header('Hour', '09'));
    expect(screen.getByRole('button', { name: '09' })).toBeSelected();
  });

  it('starts from the initial time when the value is half typed', async () => {
    const { onAccept } = await open('1');
    await press(t('common.ok'));
    expect(onAccept).toHaveBeenCalledWith('08:00');
  });

  it('cancels without handing over', async () => {
    const { onAccept, onCancel } = await open('09:00');
    await press('11');
    await press(t('common.cancel'));
    expect(onCancel).toHaveBeenCalled();
    expect(onAccept).not.toHaveBeenCalled();
  });
});
