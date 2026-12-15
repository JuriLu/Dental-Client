import { LinearGradient } from 'expo-linear-gradient';
import { ActivityIndicator, Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import type { JSX } from 'react';

import { colors, gradients, layout, radius, shadows, spacing, type TextTone } from '@/theme';

import { AppText } from './app-text';
import { Icon, type IconName } from './icon';
import { hoverEffect, hoverTransition, isHovered } from './interaction';

type Variant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger' | 'accent' | 'onPrimary';
type Size = 'sm' | 'md' | 'lg';

const variantStyles: Record<Variant, { container: ViewStyle; text: TextTone; icon: string }> = {
  primary: { container: { boxShadow: shadows.raised }, text: 'onPrimary', icon: colors.onPrimary },
  secondary: { container: { backgroundColor: colors.primarySoft }, text: 'primary', icon: colors.primary },
  outline: {
    container: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.borderStrong },
    text: 'default',
    icon: colors.text,
  },
  ghost: { container: {}, text: 'primary', icon: colors.primary },
  danger: { container: { backgroundColor: colors.dangerSoft }, text: 'danger', icon: colors.danger },
  // Looks like `outline` at rest; fills with the purple → gold gradient on hover.
  accent: {
    container: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.borderStrong },
    text: 'default',
    icon: colors.text,
  },
  // Translucent white, for use on top of the brand gradient.
  onPrimary: { container: { backgroundColor: colors.onPrimarySubtle }, text: 'onPrimary', icon: colors.onPrimary },
};

const sizeStyles: Record<Size, { container: ViewStyle; icon: number }> = {
  sm: { container: { minHeight: 36, paddingHorizontal: spacing.ms }, icon: 18 },
  md: { container: { minHeight: layout.hitTarget, paddingHorizontal: spacing.md }, icon: 20 },
  lg: { container: { minHeight: layout.inputHeight + 4, paddingHorizontal: spacing.lg }, icon: 22 },
};

export type ButtonProps = {
  title: string;
  onPress?: () => void;
  variant?: Variant;
  size?: Size;
  icon?: IconName;
  loading?: boolean;
  disabled?: boolean;
  /** Stays highlighted because its choice is the current one. */
  selected?: boolean;
  /** Glows all the time, not only on hover: for the next step to take. */
  glow?: boolean;
  /** Shows only the icon; the title stays as the accessible name. */
  iconOnly?: boolean;
  /** Stretch to the container width. */
  block?: boolean;
  style?: StyleProp<ViewStyle>;
  accessibilityHint?: string;
};

export function Button({
  title,
  onPress,
  variant = 'primary',
  size = 'md',
  icon,
  loading = false,
  disabled = false,
  selected,
  glow = false,
  iconOnly = false,
  block = false,
  style,
  accessibilityHint,
}: ButtonProps): JSX.Element {
  const v = variantStyles[variant];
  const s = sizeStyles[size];
  const inactive = disabled || loading;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: inactive, busy: loading, ...(selected === undefined ? {} : { selected }) }}
      disabled={inactive}
      onPress={onPress}
      style={(state) => [
        styles.base,
        hoverTransition,
        v.container,
        s.container,
        block && styles.block,
        iconOnly && styles.iconOnly,
        iconOnly && { width: s.container.minHeight },
        selected && styles.selected,
        glow && !inactive && styles.glow,
        !inactive && hoverEffect(state, variant === 'danger' ? 'danger' : 'brand'),
        !inactive && variant === 'danger' && (state.pressed || isHovered(state)) && styles.dangerHot,
        disabled && styles.disabled,
        style,
      ]}>
      {(state) => {
        const hot = !inactive && (state.pressed || isHovered(state));
        // Filled backgrounds need white text.
        const filled = selected || (hot && (variant === 'danger' || variant === 'accent'));
        const iconColor = filled ? colors.onPrimary : v.icon;
        const gradient = variant === 'primary' ? gradients.button : variant === 'accent' && hot ? gradients.accent : null;
        return (
          <>
            {gradient ? (
              <LinearGradient
                colors={gradient.colors}
                locations={gradient.locations}
                start={gradient.start}
                end={gradient.end}
                style={[StyleSheet.absoluteFill, styles.gradient]}
              />
            ) : null}
            <View style={styles.content}>
              {loading ? (
                <ActivityIndicator size="small" color={iconColor} />
              ) : icon ? (
                <Icon name={icon} size={s.icon} color={iconColor} />
              ) : null}
              {iconOnly ? null : (
                <AppText variant={size === 'sm' ? 'label' : 'bodyStrong'} tone={filled ? 'onPrimary' : v.text} numberOfLines={1}>
                  {title}
                </AppText>
              )}
            </View>
          </>
        );
      }}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: radius.md,
    borderCurve: 'continuous',
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'flex-start',
  },
  block: { alignSelf: 'stretch' },
  iconOnly: { paddingHorizontal: 0 },
  content: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  selected: { backgroundColor: colors.primary, borderColor: colors.primary },
  glow: { boxShadow: shadows.glowStrong },
  dangerHot: { backgroundColor: colors.danger },
  gradient: { borderRadius: radius.md },
  disabled: { opacity: 0.45 },
});
