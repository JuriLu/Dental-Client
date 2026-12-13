import { useState, type JSX } from 'react';
import { Controller, type Control, type FieldPathByValue, type FieldValues } from 'react-hook-form';
import { Pressable } from 'react-native';
import { useTranslation } from 'react-i18next';

import { formatDateInput, parseDateInput } from '@/lib/i18n/date-input';
import { useFormatters } from '@/lib/i18n/use-formatters';
import { colors, spacing } from '@/theme';

import { Calendar } from './calendar';
import { Icon } from './icon';
import { PickerModal } from './picker-modal';
import { TextField, type TextFieldProps } from './text-field';

type DateFieldProps<T extends FieldValues, TOut> = Pick<TextFieldProps, 'label' | 'required' | 'hint' | 'icon'> & {
  control: Control<T, unknown, TOut>;
  /** A text field holding the date in the user's format. */
  name: FieldPathByValue<T, string>;
  /** Inclusive limits of the calendar, `yyyy-MM-dd`. */
  min: string;
  max: string;
  /** Where the calendar opens while the field is empty. */
  initial: string;
  /** Called after a change (typed or picked), with the text before it — e.g. to move a related date along. */
  onValueChange?: (next: string, previous: string) => void;
};

/** A date that can be typed in the user's format or picked from a calendar. */
export function DateField<T extends FieldValues, TOut>({
  control,
  name,
  min,
  max,
  initial,
  onValueChange,
  ...props
}: DateFieldProps<T, TOut>): JSX.Element {
  const { t } = useTranslation();
  const { dateFormat } = useFormatters();
  const [open, setOpen] = useState(false);

  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => {
        const typed = parseDateInput(field.value, dateFormat);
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
              onChangeText={change}
              onBlur={field.onBlur}
              error={fieldState.error?.message}
              placeholder={dateFormat.toUpperCase()}
              keyboardType="numbers-and-punctuation"
              trailing={
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`${t('common.openCalendar')}: ${props.label}`}
                  hitSlop={spacing.sm}
                  onPress={() => setOpen(true)}>
                  <Icon name="calendar_month" size={22} color={colors.primary} />
                </Pressable>
              }
            />
            <PickerModal visible={open} onClose={() => setOpen(false)}>
              {/* Mounted only while open, so it starts from what is typed now. */}
              {open ? (
                <Calendar
                  value={typed !== null && typed >= min && typed <= max ? typed : null}
                  min={min}
                  max={max}
                  initial={initial}
                  onSelect={(date) => {
                    change(formatDateInput(date, dateFormat));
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
