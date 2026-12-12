import type { JSX } from 'react';
import { Controller, type Control, type FieldPathByValue, type FieldValues } from 'react-hook-form';

import { TextField, type TextFieldProps } from './text-field';

type FormTextFieldProps<T extends FieldValues, TOut> = Omit<
  TextFieldProps,
  'value' | 'onChangeText' | 'onBlur' | 'error' | 'ref'
> & {
  control: Control<T, unknown, TOut>;
  /** Only paths whose value is a string are accepted. */
  name: FieldPathByValue<T, string>;
};

/** A TextField bound to react-hook-form: value, change, blur and error message wired in one place. */
export function FormTextField<T extends FieldValues, TOut>({
  control,
  name,
  ...props
}: FormTextFieldProps<T, TOut>): JSX.Element {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => (
        <TextField
          {...props}
          ref={field.ref}
          value={field.value}
          onChangeText={field.onChange}
          onBlur={field.onBlur}
          error={fieldState.error?.message}
        />
      )}
    />
  );
}
