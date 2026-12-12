import { useState, type JSX } from 'react';
import { Controller, type Control, type FieldPathByValue, type FieldValues } from 'react-hook-form';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { formatDateInput, parseDateInput } from '@/lib/i18n/date-input';
import { useFormatters } from '@/lib/i18n/use-formatters';
import { colors, radius, spacing } from '@/theme';

import { Button } from './button';
import { Calendar } from './calendar';
import { Icon } from './icon';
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
};

/** A date that can be typed in the user's format or picked from a calendar. */
export function DateField<T extends FieldValues, TOut>({
  control,
  name,
  min,
  max,
  initial,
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
        return (
          <>
            <TextField
              {...props}
              ref={field.ref}
              value={field.value}
              onChangeText={field.onChange}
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
            <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
              <View style={styles.backdrop}>
                <View style={styles.card}>
                  <Calendar
                    value={typed !== null && typed >= min && typed <= max ? typed : null}
                    min={min}
                    max={max}
                    initial={initial}
                    onSelect={(date) => {
                      field.onChange(formatDateInput(date, dateFormat));
                      field.onBlur();
                      setOpen(false);
                    }}
                  />
                  <Button title={t('common.close')} variant="ghost" onPress={() => setOpen(false)} />
                </View>
              </View>
            </Modal>
          </>
        );
      }}
    />
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.md, backgroundColor: 'rgba(20, 10, 60, 0.45)' },
  card: { width: '100%', maxWidth: 360, gap: spacing.sm, padding: spacing.md, borderRadius: radius.lg, backgroundColor: colors.surface },
});
