import type { JSX, ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { colors, layout, radius, spacing } from '@/theme';

import { AppText } from './app-text';
import { Icon, type IconName } from './icon';

type ListRowProps = {
  title: string;
  subtitle?: string;
  icon?: IconName;
  /** Replaces the chevron, e.g. a badge or a check mark. */
  trailing?: ReactNode;
  onPress?: () => void;
  destructive?: boolean;
  selected?: boolean;
  /** Draws the hairline separator above the row (all rows but the first in a group). */
  separator?: boolean;
};

/** Settings-style row. Group rows inside one <Card padded={false}> with hairlines, not one card each. */
export function ListRow({ title, subtitle, icon, trailing, onPress, destructive, selected, separator }: ListRowProps): JSX.Element {
  const fg = destructive ? colors.danger : colors.primary;
  return (
    <Pressable
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityState={selected !== undefined ? { selected } : undefined}
      disabled={!onPress}
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
      {separator ? <View style={styles.separator} /> : null}
      {icon ? (
        <View style={[styles.iconTile, destructive && { backgroundColor: colors.dangerSoft }]}>
          <Icon name={icon} size={20} color={fg} />
        </View>
      ) : null}
      <View style={styles.text}>
        <AppText variant="bodyStrong" tone={destructive ? 'danger' : 'default'}>
          {title}
        </AppText>
        {subtitle ? (
          <AppText variant="caption" tone="muted">
            {subtitle}
          </AppText>
        ) : null}
      </View>
      {trailing ?? (onPress && !destructive ? <Icon name="chevron_right" size={20} color={colors.textMuted} /> : null)}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: layout.hitTarget + spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.ms,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.ms,
  },
  pressed: { backgroundColor: colors.surfaceMuted },
  separator: {
    position: 'absolute',
    top: 0,
    left: spacing.md,
    right: 0,
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.border,
  },
  iconTile: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.sm + 2,
    borderCurve: 'continuous',
    backgroundColor: colors.primarySoft,
  },
  text: { flex: 1, gap: spacing.xxs },
});
