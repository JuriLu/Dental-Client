import type { JSX } from 'react';
import { Pressable, StyleSheet } from 'react-native';

import { colors, layout, radius, shadows } from '@/theme';

import { Icon, type IconName } from './icon';
import { hoverEffect, hoverTransition } from './interaction';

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
      style={(state) => [
        styles.button,
        hoverTransition,
        primary ? styles.primary : styles.outline,
        !disabled && hoverEffect(state),
        disabled && styles.disabled,
      ]}>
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
  disabled: { opacity: 0.4 },
});
