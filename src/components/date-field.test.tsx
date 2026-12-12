import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';
import type { JSX } from 'react';
import { useForm } from 'react-hook-form';

import { resetAuth } from '@/test/mocks';
import { t } from '@/test/i18n';

import { DateField } from './date-field';

jest.mock('@/lib/auth/auth-context', () => jest.requireActual('@/test/auth-module'));

type Values = { birthDate: string };

function Form({ birthDate = '' }: { birthDate?: string }): JSX.Element {
  const { control } = useForm<Values>({ defaultValues: { birthDate } });
  return (
    <DateField control={control} name="birthDate" label="Born" min="1900-01-01" max="2026-12-12" initial="1990-01-01" />
  );
}

const openName = (): string => `${t('common.openCalendar')}: Born`;

describe('DateField', () => {
  it('picks year, month and day, and writes the date in the user format', async () => {
    resetAuth();
    await render(<Form />);
    await fireEvent.press(screen.getByRole('button', { name: openName() }));
    await fireEvent.press(screen.getByRole('button', { name: '1985' }));
    await fireEvent.press(screen.getByRole('button', { name: 'March' }));
    await fireEvent.press(screen.getByRole('button', { name: '7 March 1985' }));
    expect(screen.getByDisplayValue('07/03/1985')).toBeOnTheScreen();
  });

  it('opens on the month of the typed date and blocks days past the limit', async () => {
    resetAuth();
    await render(<Form birthDate="01/12/2026" />);
    await fireEvent.press(screen.getByRole('button', { name: openName() }));
    expect(screen.getByRole('button', { name: '13 December 2026' })).toBeDisabled();
    expect(screen.getByRole('button', { name: t('common.nextMonth') })).toBeDisabled();
  });
});
