import type { JSX } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { colors, layout, radius, shadows, spacing } from '@/theme';

import { AppText } from './app-text';
import { hoverEffect, hoverTransition } from './interaction';

export type SegmentOption<T extends string | number> = { value: T; label: string };

type SegmentedControlProps<T extends string | number> = {
  options: readonly SegmentOption<T>[];
  value: T;
  onChange: (value: T) => void;
  /** Read by screen readers for the whole group. */
  accessibilityLabel: string;
  disabled?: boolean;
};

/** Pick one of 2–4 short options (currency, week start). Behaves as a radio group. */
export function SegmentedControl<T extends string | number>({
  options,
  value,
  onChange,
  accessibilityLabel,
  disabled = false,
}: SegmentedControlProps<T>): JSX.Element {
  return (
    <View style={styles.track} accessibilityRole="radiogroup" accessibilityLabel={accessibilityLabel}>
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <Pressable
            key={String(option.value)}
            accessibilityRole="radio"
            accessibilityState={{ checked: selected, disabled }}
            disabled={disabled}
            onPress={() => {
              if (!selected) onChange(option.value);
            }}
            style={(state) => [
              styles.segment,
              hoverTransition,
              selected && styles.selected,
              !disabled && !selected && hoverEffect(state),
            ]}>
            <AppText variant="label" tone={selected ? 'onPrimary' : 'secondary'} numberOfLines={1}>
              {option.label}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    flexDirection: 'row',
    alignSelf: 'flex-start',
    gap: spacing.xxs,
    padding: spacing.xxs + 1,
    borderRadius: radius.md,
    borderCurve: 'continuous',
    backgroundColor: colors.surfaceMuted,
    borderWidth: 1,
    borderColor: colors.border,
  },
  segment: {
    minHeight: layout.hitTarget - 6,
    minWidth: 72,
    paddingHorizontal: spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.sm,
    borderCurve: 'continuous',
  },
  selected: { backgroundColor: colors.primary, boxShadow: shadows.card },
});
