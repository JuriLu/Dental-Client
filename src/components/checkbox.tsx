import type { JSX } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { colors, radius, spacing } from '@/theme';

import { AppText } from './app-text';
import { Icon } from './icon';
import { hoverEffect, hoverTransition } from './interaction';

type CheckboxProps = {
  label: string;
  hint?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
};

/** A labelled tick box: the whole row toggles it. */
export function Checkbox({ label, hint, checked, onChange }: CheckboxProps): JSX.Element {
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityLabel={label}
      accessibilityState={{ checked }}
      aria-checked={checked}
      onPress={() => onChange(!checked)}
      style={(state) => [styles.row, hoverTransition, hoverEffect(state)]}>
      <Icon name={checked ? 'check_box' : 'check_box_outline_blank'} size={24} color={checked ? colors.primary : colors.textSecondary} />
      <View style={styles.text}>
        <AppText variant="bodyStrong">{label}</AppText>
        {hint ? (
          <AppText variant="caption" tone="muted">
            {hint}
          </AppText>
        ) : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, minHeight: 44, borderRadius: radius.md },
  text: { flex: 1, gap: spacing.xxs },
});
