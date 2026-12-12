import type { JSX, ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { colors, radius, spacing } from '@/theme';

import { AppText } from './app-text';
import { Icon, type IconName } from './icon';

type EmptyStateProps = { icon: IconName; title: string; message?: string; action?: ReactNode };

export function EmptyState({ icon, title, message, action }: EmptyStateProps): JSX.Element {
  return (
    <View style={styles.container}>
      <View style={styles.iconTile}>
        <Icon name={icon} size={32} color={colors.primary} />
      </View>
      <AppText variant="headline" align="center">
        {title}
      </AppText>
      {message ? (
        <AppText variant="body" tone="secondary" align="center" style={styles.message}>
          {message}
        </AppText>
      ) : null}
      {action}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { alignItems: 'center', gap: spacing.ms, paddingVertical: spacing.xl, paddingHorizontal: spacing.lg },
  iconTile: {
    width: 64,
    height: 64,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.xl,
    borderCurve: 'continuous',
    backgroundColor: colors.primarySoft,
  },
  message: { maxWidth: 360 },
});
