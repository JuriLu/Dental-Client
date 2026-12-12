import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import type { JSX } from 'react';

import { radius, spacing, tones, type Tone } from '@/theme';

import { AppText } from './app-text';

type BadgeProps = { label: string; tone?: Tone; dot?: boolean; style?: StyleProp<ViewStyle> };

export function Badge({ label, tone = 'neutral', dot = true, style }: BadgeProps): JSX.Element {
  const { fg, bg } = tones[tone];
  return (
    <View style={[styles.badge, { backgroundColor: bg }, style]}>
      {dot ? <View style={[styles.dot, { backgroundColor: fg }]} /> : null}
      <AppText variant="caption" style={[styles.text, { color: fg }]} numberOfLines={1}>
        {label}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: spacing.xs + spacing.xxs,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xxs + 1, // optical: 3px keeps the pill at 22px tall with caption text
    borderRadius: radius.full,
  },
  dot: { width: 6, height: 6, borderRadius: radius.full },
  text: { fontWeight: '600' },
});
