import { describe, expect, it } from '@jest/globals';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import type { JSX } from 'react';
import { useForm } from 'react-hook-form';
import { Pressable, Text } from 'react-native';

import { FormTextField } from './form-text-field';

type Values = { name: string };

const submitted: { last: Values | null } = { last: null };

function Harness(): JSX.Element {
  const { control, handleSubmit } = useForm<Values>({ defaultValues: { name: 'Ana' } });
  return (
    <>
      <FormTextField control={control} name="name" label="Name" />
      <FormTextField control={control} name="name" label="Mirror" />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="submit"
        onPress={() => void handleSubmit((values) => {
          submitted.last = values;
        })()}>
        <Text>go</Text>
      </Pressable>
    </>
  );
}

describe('FormTextField', () => {
  it('shows the form value and writes typing back to the form', async () => {
    await render(<Harness />);
    expect(screen.getByLabelText('Name').props.value).toBe('Ana');
    await fireEvent.changeText(screen.getByLabelText('Name'), 'Elira');
    await waitFor(() => expect(screen.getByLabelText('Mirror').props.value).toBe('Elira'));
    await fireEvent.press(screen.getByRole('button', { name: 'submit' }));
    await waitFor(() => expect(submitted.last).toEqual({ name: 'Elira' }));
  });
});
