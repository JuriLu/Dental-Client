import type { JSX } from 'react';
import { StyleSheet, View } from 'react-native';

import { colors, radius } from '@/theme';

import { Icon } from './icon';

type SelectMarkProps = {
  selected: boolean;
  /** Width and height; a row's leading icon or avatar is swapped for this, so it takes that size. */
  size?: number;
};

/** The tick box a row shows while selecting. Decorative: the row itself is the checkbox for screen readers. */
export function SelectMark({ selected, size = 36 }: SelectMarkProps): JSX.Element {
  return (
    <View style={[styles.mark, { width: size, height: size }, selected && styles.selected]}>
      {selected ? <Icon name="check" size={Math.round(size * 0.6)} color={colors.onPrimary} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  mark: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.md,
    borderCurve: 'continuous',
    borderWidth: 2,
    borderColor: colors.primarySoftBorder,
    backgroundColor: colors.surface,
  },
  selected: { backgroundColor: colors.primary, borderColor: colors.primary },
});
