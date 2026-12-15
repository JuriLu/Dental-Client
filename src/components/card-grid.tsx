import { Children, type JSX, type PropsWithChildren } from 'react';
import { StyleSheet, View, type DimensionValue } from 'react-native';

import { useBreakpoint } from '@/hooks/use-breakpoint';
import { spacing } from '@/theme';

const FOUR_COLUMNS_FROM = 1280;
const TWO_COLUMNS_FROM = 340;

function columnsFor(width: number, medium: boolean): number {
  if (width >= FOUR_COLUMNS_FROM) return 4;
  if (medium) return 3;
  return width >= TWO_COLUMNS_FROM ? 2 : 1;
}

/** Lays its children out as equal cards, as many per row as the screen has room for. Cards in a row are equally tall. */
export function CardGrid({ children }: PropsWithChildren): JSX.Element {
  const { width, medium } = useBreakpoint();
  const cellWidth: DimensionValue = `${100 / columnsFor(width, medium)}%`;
  return (
    <View style={styles.grid}>
      {Children.map(children, (child) => (
        <View style={[styles.cell, { width: cellWidth }]}>{child}</View>
      ))}
    </View>
  );
}

const GAP = spacing.ms;

const styles = StyleSheet.create({
  // The gap is padding inside the cells, so the widths can stay plain percentages; the margin takes back the outer half.
  grid: { flexDirection: 'row', flexWrap: 'wrap', margin: -GAP / 2 },
  cell: { padding: GAP / 2 },
});
