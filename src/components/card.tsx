import type { PropsWithChildren, ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { colors, radius, shadows, spacing } from '@/theme';

import { AppText } from './app-text';

type CardProps = PropsWithChildren<{ style?: StyleProp<ViewStyle>; padded?: boolean }>;

export function Card({ children, style, padded = true }: CardProps) {
  return <View style={[styles.card, padded && styles.padded, style]}>{children}</View>;
}

type SectionCardProps = PropsWithChildren<{
  title: string;
  /** Right side of the header, e.g. a "View all" button. */
  action?: ReactNode;
  style?: StyleProp<ViewStyle>;
}>;

/** A titled card: the reference designs group every form/list section this way. */
export function SectionCard({ title, action, children, style }: SectionCardProps) {
  return (
    <Card style={[styles.section, style]}>
      <View style={styles.header}>
        <AppText variant="headline" accessibilityRole="header" style={styles.title}>
          {title}
        </AppText>
        {action}
      </View>
      {children}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderCurve: 'continuous',
    borderWidth: 1,
    borderColor: colors.border,
    boxShadow: shadows.card,
  },
  padded: { padding: spacing.md },
  section: { gap: spacing.ms },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm },
  title: { flexShrink: 1 },
});
