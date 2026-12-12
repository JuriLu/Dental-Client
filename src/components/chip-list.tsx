import type { JSX, ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { colors, radius, spacing } from '@/theme';

import { AppText } from './app-text';

/** From this many items, chips are stacked as a numbered list instead of wrapping in a row. */
export const CHIP_LIST_FROM = 3;

type ChipListProps = {
  items: readonly string[];
  listFrom?: number;
  /** Drawn after each chip's text, e.g. a remove button. */
  renderAction?: (item: string, index: number) => ReactNode;
};

/**
 * A few items read best as chips in a row; more read best as a list. Both keep the chip look,
 * so the same reasons look alike in the form, the appointment page and the patient's history.
 */
export function ChipList({ items, listFrom = CHIP_LIST_FROM, renderAction }: ChipListProps): JSX.Element | null {
  if (items.length === 0) return null;
  const listed = items.length >= listFrom;
  return (
    <View style={listed ? styles.list : styles.row}>
      {items.map((item, index) => (
        <View key={`${index}-${item}`} style={[styles.chip, listed && styles.chipListed]}>
          {listed ? (
            <View style={styles.number}>
              <AppText variant="caption" tone="onPrimary" style={styles.numberText}>
                {index + 1}
              </AppText>
            </View>
          ) : null}
          <AppText variant="label" tone="primary" style={listed && styles.labelListed} numberOfLines={listed ? 2 : 1}>
            {item}
          </AppText>
          {renderAction?.(item, index)}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  list: { gap: spacing.xs, alignSelf: 'stretch' },
  chip: {
    minHeight: 32,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.ms,
    borderRadius: radius.full,
    backgroundColor: colors.primarySoft,
    maxWidth: '100%',
  },
  chipListed: { paddingLeft: spacing.xs, borderRadius: radius.md, minHeight: 36 },
  number: {
    width: 24,
    height: 24,
    borderRadius: radius.full,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  numberText: { fontWeight: '700' },
  labelListed: { flex: 1 },
});
