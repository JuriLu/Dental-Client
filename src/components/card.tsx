import type { JSX, PropsWithChildren, ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { colors, radius, shadows, spacing } from '@/theme';

import { AppText } from './app-text';
import { Icon, type IconName } from './icon';

type CardProps = PropsWithChildren<{ style?: StyleProp<ViewStyle>; padded?: boolean }>;

export function Card({ children, style, padded = true }: CardProps): JSX.Element {
  return <View style={[styles.card, padded && styles.padded, style]}>{children}</View>;
}

type SectionCardProps = PropsWithChildren<{
  title: string;
  /** Small icon tile before the title, as in the reference forms. */
  icon?: IconName;
  /** One line under the title. */
  subtitle?: string;
  /** Right side of the header, e.g. a "View all" button. */
  action?: ReactNode;
  style?: StyleProp<ViewStyle>;
}>;

/** A titled card: the reference designs group every form/list section this way. */
export function SectionCard({ title, icon, subtitle, action, children, style }: SectionCardProps): JSX.Element {
  return (
    <Card style={[styles.section, style]}>
      <View style={styles.header}>
        {icon ? (
          <View style={styles.iconTile}>
            <Icon name={icon} size={20} color={colors.primary} />
          </View>
        ) : null}
        <View style={styles.titles}>
          <AppText variant="headline" accessibilityRole="header">
            {title}
          </AppText>
          {subtitle ? (
            <AppText variant="caption" tone="muted">
              {subtitle}
            </AppText>
          ) : null}
        </View>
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
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.ms },
  iconTile: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.sm + 2,
    borderCurve: 'continuous',
    backgroundColor: colors.primarySoft,
  },
  titles: { flex: 1, flexShrink: 1, gap: spacing.xxs },
});
