import type { JSX, PropsWithChildren, ReactNode } from 'react';
import { RefreshControl, ScrollView, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { useBreakpoint } from '@/hooks/use-breakpoint';
import { colors, layout, spacing } from '@/theme';

type ScreenProps = PropsWithChildren<{
  /** Rendered edge-to-edge above the padded content (e.g. a gradient hero). */
  header?: ReactNode;
  /** Pinned below the scrolling content (e.g. a save bar). */
  footer?: ReactNode;
  maxWidth?: number;
  refreshing?: boolean;
  onRefresh?: () => void;
  contentStyle?: StyleProp<ViewStyle>;
}>;

/**
 * Scrollable page body: background, responsive padding, max-width column.
 * The native Stack header handles the top inset; the tab bar handles the bottom one.
 */
export function Screen({
  header,
  footer,
  maxWidth = layout.maxContentWidth,
  refreshing,
  onRefresh,
  contentStyle,
  children,
}: ScreenProps): JSX.Element {
  const { medium } = useBreakpoint();
  const scroll = (
    <ScrollView
      style={styles.scroll}
      contentInsetAdjustmentBehavior="automatic"
      keyboardShouldPersistTaps="handled"
      refreshControl={
        onRefresh ? (
          <RefreshControl refreshing={!!refreshing} onRefresh={onRefresh} colors={[colors.primary]} />
        ) : undefined
      }>
      {header}
      <View
        style={[
          styles.content,
          { maxWidth, padding: medium ? spacing.lg : spacing.md, gap: medium ? spacing.lg : spacing.md },
          contentStyle,
        ]}>
        {children}
      </View>
    </ScrollView>
  );
  if (!footer) return scroll;
  return (
    <View style={styles.scroll}>
      {scroll}
      {footer}
    </View>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1, backgroundColor: colors.background },
  // Left-aligned so the column lines up with the header title on wide screens.
  content: { width: '100%', alignSelf: 'flex-start', paddingBottom: spacing.xxl },
});
