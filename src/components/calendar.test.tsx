import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';

import { t } from '@/test/i18n';
import { resetAuth } from '@/test/mocks';

import { Calendar } from './calendar';

jest.mock('@/lib/auth/auth-context', () => jest.requireActual('@/test/auth-module'));

const button = (name: string): ReturnType<typeof screen.getByRole> => screen.getByRole('button', { name });
const press = (name: string): Promise<unknown> => fireEvent.press(button(name));

describe('Calendar', () => {
  it('moves between months and picks a day', async () => {
    resetAuth();
    const onSelect = jest.fn();
    await render(<Calendar value="2026-12-12" min="2026-01-01" max="2027-12-31" initial="2026-12-12" onSelect={onSelect} />);
    expect(button('12 December 2026')).toBeSelected();
    await press(t('common.nextMonth'));
    await press('3 January 2027');
    expect(onSelect).toHaveBeenCalledWith('2027-01-03');
    await press(t('common.previousMonth'));
    expect(button('12 December 2026')).toBeOnTheScreen();
  });

  it('stops at the limits', async () => {
    resetAuth();
    await render(<Calendar value="2026-12-12" min="2026-12-05" max="2026-12-20" initial="2026-12-12" onSelect={jest.fn()} />);
    expect(button(t('common.previousMonth'))).toBeDisabled();
    expect(button(t('common.nextMonth'))).toBeDisabled();
    expect(button('4 December 2026')).toBeDisabled();
    expect(button('21 December 2026')).toBeDisabled();
    expect(button('5 December 2026')).not.toBeDisabled();
  });

  it('jumps to another year from the title', async () => {
    resetAuth();
    await render(<Calendar value="2026-12-12" min="1990-01-01" max="2026-12-31" initial="2026-12-12" onSelect={jest.fn()} />);
    await press('December 2026');
    await press('2000');
    await press('2000'); // the year on top of the months goes back to the years
    await press('1995');
    await press('June');
    expect(button('15 June 1995')).toBeOnTheScreen();
  });
});
