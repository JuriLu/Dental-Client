import { useState, type JSX } from 'react';
import { Controller, type Control, type FieldPathByValue, type FieldValues } from 'react-hook-form';
import { Pressable } from 'react-native';
import { useTranslation } from 'react-i18next';

import { typeClock } from '@/lib/calendar/clock';
import { colors, spacing } from '@/theme';

import { Icon } from './icon';
import { PickerModal } from './picker-modal';
import { TextField, type TextFieldProps } from './text-field';
import { TimePicker } from './time-picker';

type TimeFieldProps<T extends FieldValues, TOut> = Pick<TextFieldProps, 'label' | 'required' | 'hint' | 'icon' | 'placeholder'> & {
  control: Control<T, unknown, TOut>;
  /** A text field holding `HH:MM`. */
  name: FieldPathByValue<T, string>;
  /** Called after a change, with the value before it — e.g. to move the end along with the start. */
  onValueChange?: (next: string, previous: string) => void;
};

/** A time that can be typed (24-hour) or picked from a clock. */
export function TimeField<T extends FieldValues, TOut>({
  control,
  name,
  onValueChange,
  placeholder = '09:00',
  ...props
}: TimeFieldProps<T, TOut>): JSX.Element {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);

  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => {
        const change = (next: string): void => {
          const previous: string = field.value;
          field.onChange(next);
          onValueChange?.(next, previous);
        };
        return (
          <>
            <TextField
              {...props}
              ref={field.ref}
              value={field.value}
              onChangeText={(text) => change(typeClock(text, field.value))}
              onBlur={field.onBlur}
              error={fieldState.error?.message}
              placeholder={placeholder}
              keyboardType="number-pad"
              maxLength={5}
              trailing={
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`${t('common.openClock')}: ${props.label}`}
                  hitSlop={spacing.sm}
                  onPress={() => setOpen(true)}>
                  <Icon name="schedule" size={22} color={colors.primary} />
                </Pressable>
              }
            />
            <PickerModal visible={open} hideClose onClose={() => setOpen(false)}>
              {/* Mounted only while open, so it starts at the hours, from what is typed now. */}
              {open ? (
                <TimePicker
                  value={field.value}
                  initial={placeholder}
                  onCancel={() => setOpen(false)}
                  onAccept={(time) => {
                    change(time);
                    field.onBlur();
                    setOpen(false);
                  }}
                />
              ) : null}
            </PickerModal>
          </>
        );
      }}
    />
  );
}
