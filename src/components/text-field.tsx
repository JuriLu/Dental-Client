import { useState, type Ref } from 'react';
import { Pressable, StyleSheet, TextInput, View, type TextInputInstance, type TextInputProps } from 'react-native';
import { useTranslation } from 'react-i18next';

import { colors, layout, radius, shadows, spacing, type } from '@/theme';

import { AppText } from './app-text';
import { Icon, type IconName } from './icon';

export type TextFieldProps = Omit<TextInputProps, 'style'> & {
  label: string;
  required?: boolean;
  error?: string;
  hint?: string;
  icon?: IconName;
  /** Adds a show/hide toggle and hides the value. */
  password?: boolean;
  ref?: Ref<TextInputInstance>;
};

export function TextField({ label, required, error, hint, icon, password, ref, onFocus, onBlur, ...props }: TextFieldProps) {
  const { t } = useTranslation();
  const [focused, setFocused] = useState(false);
  const [revealed, setRevealed] = useState(false);

  return (
    <View style={styles.container}>
      <AppText variant="label" tone="secondary">
        {label}
        {required ? <AppText variant="label" tone="danger"> *</AppText> : null}
      </AppText>
      <View
        style={[
          styles.field,
          focused && styles.fieldFocused,
          error ? styles.fieldError : null,
          props.editable === false && styles.fieldDisabled,
        ]}>
        {icon ? <Icon name={icon} size={20} color={focused ? colors.primary : colors.textMuted} /> : null}
        <TextInput
          ref={ref}
          accessibilityLabel={label}
          placeholderTextColor={colors.textMuted}
          selectionColor={colors.primary}
          secureTextEntry={password && !revealed}
          autoCapitalize={password ? 'none' : props.autoCapitalize}
          style={styles.input}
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
        {password ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={revealed ? t('auth.hidePassword') : t('auth.showPassword')}
            hitSlop={spacing.sm}
            onPress={() => setRevealed((r) => !r)}
            style={({ pressed }) => [styles.eye, pressed && { opacity: 0.6 }]}>
            <Icon name={revealed ? 'visibility_off' : 'visibility'} size={20} color={colors.textMuted} />
          </Pressable>
        ) : null}
      </View>
      {error ? (
        <AppText variant="caption" tone="danger" accessibilityLiveRegion="polite">
          {error}
        </AppText>
      ) : hint ? (
        <AppText variant="caption" tone="muted">
          {hint}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: spacing.xs + spacing.xxs },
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
  eye: { padding: spacing.xs },
});
