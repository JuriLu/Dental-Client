import { Children, type JSX, type PropsWithChildren } from 'react';
import { StyleSheet, View } from 'react-native';

import { useBreakpoint } from '@/hooks/use-breakpoint';
import { spacing } from '@/theme';

/** Puts its fields side by side on tablets and desktops; stacks them on phones. */
export function FormRow({ children }: PropsWithChildren): JSX.Element {
  const { medium } = useBreakpoint();
  if (!medium) return <View style={styles.stack}>{children}</View>;
  return (
    <View style={styles.row}>
      {Children.map(children, (child) => (child ? <View style={styles.cell}>{child}</View> : null))}
    </View>
  );
}

const styles = StyleSheet.create({
  stack: { gap: spacing.md },
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md },
  cell: { flex: 1, minWidth: 0 },
});
