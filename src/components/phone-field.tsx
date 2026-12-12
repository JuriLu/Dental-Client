import { Image } from 'expo-image';
import type { JSX } from 'react';
import { Controller, type Control, type FieldPathByValue, type FieldValues } from 'react-hook-form';
import { StyleSheet } from 'react-native';

import { flags } from '@/lib/phone/flags';
import { formatPhoneInput, phoneCountry } from '@/lib/phone/phone';
import { colors, radius } from '@/theme';

import { Icon } from './icon';
import { TextField, type TextFieldProps } from './text-field';

type PhoneFieldProps<T extends FieldValues, TOut> = Pick<TextFieldProps, 'label' | 'required' | 'hint'> & {
  control: Control<T, unknown, TOut>;
  name: FieldPathByValue<T, string>;
};

/** A phone input that groups digits as they are typed and shows the flag of the number's country. */
export function PhoneField<T extends FieldValues, TOut>({ control, name, ...props }: PhoneFieldProps<T, TOut>): JSX.Element {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => {
        const country = phoneCountry(field.value);
        const flag = country ? flags[country] : undefined;
        return (
          <TextField
            {...props}
            ref={field.ref}
            value={field.value}
            onChangeText={(text) => field.onChange(formatPhoneInput(text, field.value))}
            onBlur={field.onBlur}
            error={fieldState.error?.message}
            keyboardType="phone-pad"
            autoComplete="tel"
            placeholder="+355 68 123 4567"
            leading={
              flag !== undefined ? (
                <Image source={flag} style={styles.flag} contentFit="cover" accessibilityLabel={country ?? undefined} />
              ) : (
                <Icon name="call" size={20} color={colors.textMuted} />
              )
            }
          />
        );
      }}
    />
  );
}

const styles = StyleSheet.create({
  flag: { width: 24, height: 16, borderRadius: radius.sm / 4 },
});
