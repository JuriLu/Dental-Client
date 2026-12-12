import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';
import type { JSX } from 'react';
import { useForm } from 'react-hook-form';

import { resetAuth } from '@/test/mocks';

import { PhoneField } from './phone-field';

jest.mock('@/lib/auth/auth-context', () => jest.requireActual('@/test/auth-module'));

function Form(): JSX.Element {
  const { control } = useForm<{ phone: string }>({ defaultValues: { phone: '' } });
  return <PhoneField control={control} name="phone" label="Phone" />;
}

describe('PhoneField', () => {
  it('groups digits and shows the flag of the country', async () => {
    resetAuth();
    await render(<Form />);
    await fireEvent.changeText(screen.getByLabelText('Phone'), '+355685354596');
    expect(screen.getByDisplayValue('+355 68 535 4596')).toBeOnTheScreen();
    expect(screen.getByLabelText('AL')).toBeOnTheScreen();
  });

  it('assumes Albania without a +, and shows no flag while empty', async () => {
    resetAuth();
    await render(<Form />);
    expect(screen.queryByLabelText('AL')).toBeNull();
    await fireEvent.changeText(screen.getByLabelText('Phone'), '068');
    expect(screen.getByLabelText('AL')).toBeOnTheScreen();
  });
});
