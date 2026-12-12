import type { JSX } from 'react';
import { Pressable, StyleSheet } from 'react-native';

import { colors, layout, radius, shadows } from '@/theme';

import { Icon, type IconName } from './icon';

type IconButtonProps = {
  icon: IconName;
  /** Read by screen readers; the button has no visible text. */
  label: string;
  onPress: () => void;
  variant?: 'outline' | 'primary';
  disabled?: boolean;
};

/** A round, icon-only button with a full-size touch target. */
export function IconButton({ icon, label, onPress, variant = 'outline', disabled = false }: IconButtonProps): JSX.Element {
  const primary = variant === 'primary';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.button, primary ? styles.primary : styles.outline, pressed && styles.pressed, disabled && styles.disabled]}>
      <Icon name={icon} size={22} color={primary ? colors.onPrimary : colors.text} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    width: layout.hitTarget,
    height: layout.hitTarget,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  outline: { borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface },
  primary: { backgroundColor: colors.primary, boxShadow: shadows.raised },
  pressed: { opacity: 0.7 },
  disabled: { opacity: 0.4 },
});
