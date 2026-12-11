import type { JSX, ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { radius, spacing, tones, type Tone } from '@/theme';

import { AppText } from './app-text';
import { Icon, type IconName } from './icon';

type BannerTone = Extract<Tone, 'info' | 'success' | 'warning' | 'danger' | 'primary'>;

const toneIcon: Record<BannerTone, IconName> = {
  info: 'info',
  primary: 'info',
  success: 'check',
  warning: 'warning',
  danger: 'error',
};

type InfoBannerProps = {
  message: string;
  title?: string;
  tone?: BannerTone;
  action?: ReactNode;
  style?: StyleProp<ViewStyle>;
};

export function InfoBanner({ message, title, tone = 'info', action, style }: InfoBannerProps): JSX.Element {
  const { fg, bg } = tones[tone];
  return (
    <View
      style={[styles.banner, { backgroundColor: bg }, style]}
      accessible
      accessibilityRole={tone === 'danger' ? 'alert' : undefined}
      accessibilityLiveRegion="polite">
      <Icon name={toneIcon[tone]} size={20} color={fg} />
      <View style={styles.body}>
        {title ? (
          <AppText variant="bodyStrong" style={{ color: fg }}>
            {title}
          </AppText>
        ) : null}
        <AppText variant="body" style={{ color: fg }}>
          {message}
        </AppText>
        {action}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: 'row',
    gap: spacing.ms,
    padding: spacing.ms,
    borderRadius: radius.md,
    borderCurve: 'continuous',
  },
  body: { flex: 1, gap: spacing.xs },
});
