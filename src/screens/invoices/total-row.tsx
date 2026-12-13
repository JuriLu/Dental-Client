import type { JSX } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components';
import { spacing } from '@/theme';

type TotalRowProps = { label: string; value: string; strong?: boolean };

/** "Subtotal …… 45 000 ALL"; `strong` for the amount to pay. */
export function TotalRow({ label, value, strong = false }: TotalRowProps): JSX.Element {
  return (
    <View style={styles.row} accessible accessibilityLabel={`${label}: ${value}`}>
      <AppText variant={strong ? 'headline' : 'body'} tone={strong ? 'default' : 'secondary'} style={styles.label}>
        {label}
      </AppText>
      <AppText variant={strong ? 'title' : 'bodyStrong'} tone={strong ? 'primary' : 'default'}>
        {value}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  label: { flex: 1 },
});
