import type { JSX } from 'react';
import { Pressable, StyleSheet } from 'react-native';

import { colors, radius } from '@/theme';

import { AppText } from './app-text';

/** Height of a row in the date and time pickers. */
export const PICKER_CELL = 44;

type PickerOptionProps = {
  label: string;
  selected: boolean;
  width: `${number}%`;
  disabled?: boolean;
  onPress: () => void;
};

/** One choice (a year, month, hour or minute) in a picker's grid. */
export function PickerOption({ label, selected, width, disabled = false, onPress }: PickerOptionProps): JSX.Element {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected, disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.option, { width }, pressed && styles.pressed, selected && styles.selected]}>
      <AppText tone={disabled ? 'muted' : selected ? 'primary' : 'default'}>{label}</AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  option: { height: PICKER_CELL, alignItems: 'center', justifyContent: 'center', borderRadius: radius.md },
  selected: { backgroundColor: colors.primarySoft },
  pressed: { backgroundColor: colors.surfaceMuted },
});
