import { LinearGradient } from 'expo-linear-gradient';
import { ActivityIndicator, Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import type { JSX } from 'react';

import { colors, gradients, layout, radius, shadows, spacing, type TextTone } from '@/theme';

import { AppText } from './app-text';
import { Icon, type IconName } from './icon';

type Variant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger' | 'onPrimary';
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
      accessibilityState={{ disabled: inactive, busy: loading }}
      disabled={inactive}
      onPress={onPress}
      style={({ pressed }) => [
        styles.base,
        v.container,
        s.container,
        block && styles.block,
        pressed && styles.pressed,
        disabled && styles.disabled,
        style,
      ]}>
      {variant === 'primary' ? (
        <LinearGradient
          colors={gradients.button.colors}
          locations={gradients.button.locations}
          start={gradients.button.start}
          end={gradients.button.end}
          style={StyleSheet.absoluteFill}
        />
      ) : null}
      <View style={styles.content}>
        {loading ? (
          <ActivityIndicator size="small" color={v.icon} />
        ) : icon ? (
          <Icon name={icon} size={s.icon} color={v.icon} />
        ) : null}
        <AppText variant={size === 'sm' ? 'label' : 'bodyStrong'} tone={v.text} numberOfLines={1}>
          {title}
        </AppText>
      </View>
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
  content: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  pressed: { opacity: 0.82, transform: [{ scale: 0.985 }] },
  disabled: { opacity: 0.45 },
});
