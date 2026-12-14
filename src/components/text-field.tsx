import { useState, type JSX, type ReactNode, type Ref } from 'react';
import { Pressable, StyleSheet, TextInput, View, type TextInputInstance, type TextInputProps } from 'react-native';
import { useTranslation } from 'react-i18next';

import { colors, layout, radius, shadows, spacing, type } from '@/theme';

import { Field } from './field';
import { Icon, type IconName } from './icon';

export type TextFieldProps = Omit<TextInputProps, 'style'> & {
  label: string;
  required?: boolean;
  error?: string;
  hint?: string;
  icon?: IconName;
  /** Shown inside the field before the text, instead of an icon. */
  leading?: ReactNode;
  /** Shown inside the field after the text, e.g. a button. */
  trailing?: ReactNode;
  /** Adds a show/hide toggle and hides the value. */
  password?: boolean;
  ref?: Ref<TextInputInstance>;
  /** Shown right after the label, e.g. a help button. */
  labelAccessory?: ReactNode;
};

export function TextField({
  label,
  required,
  error,
  hint,
  icon,
  leading,
  trailing,
  password,
  ref,
  labelAccessory,
  onFocus,
  onBlur,
  ...props
}: TextFieldProps): JSX.Element {
  const { t } = useTranslation();
  const [focused, setFocused] = useState(false);
  const [revealed, setRevealed] = useState(false);

  return (
    <Field label={label} required={required} hint={hint} error={error} labelAccessory={labelAccessory}>
      <View
        style={[
          styles.field,
          props.multiline && styles.fieldMultiline,
          focused && styles.fieldFocused,
          error ? styles.fieldError : null,
          props.editable === false && styles.fieldDisabled,
        ]}>
        {leading}
        {icon ? <Icon name={icon} size={20} color={focused ? colors.primary : colors.textMuted} /> : null}
        <TextInput
          ref={ref}
          accessibilityLabel={label}
          placeholderTextColor={colors.textMuted}
          selectionColor={colors.primary}
          secureTextEntry={password && !revealed}
          autoCapitalize={password ? 'none' : props.autoCapitalize}
          style={[styles.input, props.multiline && styles.inputMultiline]}
          onFocus={(e) => {
            setFocused(true);
            onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            onBlur?.(e);
          }}
          {...props}
        />
        {trailing}
        {password ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={revealed ? t('auth.hidePassword') : t('auth.showPassword')}
            hitSlop={spacing.sm}
            onPress={() => setRevealed((r) => !r)}
            style={({ pressed }) => [styles.eye, pressed && styles.eyePressed]}>
            <Icon name={revealed ? 'visibility_off' : 'visibility'} size={20} color={colors.textMuted} />
          </Pressable>
        ) : null}
      </View>
    </Field>
  );
}

const styles = StyleSheet.create({
  field: {
    minHeight: layout.inputHeight,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.ms,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    borderCurve: 'continuous',
  },
  fieldMultiline: { alignItems: 'flex-start' },
  fieldFocused: { borderColor: colors.primary, boxShadow: shadows.focus },
  fieldError: { borderColor: colors.danger },
  fieldDisabled: { backgroundColor: colors.surfaceMuted },
  input: {
    ...type.body,
    flex: 1,
    color: colors.text,
    paddingVertical: spacing.ms,
    // RN-web draws its own focus ring; the field border already shows focus.
    outlineStyle: 'none' as never,
  },
  inputMultiline: { minHeight: 88, textAlignVertical: 'top' },
  eye: { padding: spacing.xs },
  eyePressed: { opacity: 0.6 },
});
