import type { JSX } from 'react';
import { Pressable, StyleSheet } from 'react-native';

import { colors, radius, spacing } from '@/theme';

import { AppText } from './app-text';
import { hoverEffect, hoverTransition } from './interaction';

type ChipProps = {
  label: string;
  onPress: () => void;
  /** Stays highlighted: this is the value currently in the field. */
  selected?: boolean;
  /** When the label alone does not say what pressing does. */
  accessibilityLabel?: string;
};

/** A small suggestion that fills a field in one tap. */
export function Chip({ label, onPress, selected = false, accessibilityLabel }: ChipProps): JSX.Element {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ selected }}
      onPress={onPress}
      style={(state) => [styles.chip, hoverTransition, selected && styles.selected, hoverEffect(state)]}>
      <AppText variant="label" tone={selected ? 'onPrimary' : 'primary'}>
        {label}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    minHeight: 32,
    justifyContent: 'center',
    paddingHorizontal: spacing.ms,
    borderRadius: radius.full,
    backgroundColor: colors.primarySoft,
  },
  selected: { backgroundColor: colors.primary },
});
