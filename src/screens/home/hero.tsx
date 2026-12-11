import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import type { JSX } from 'react';

import { AppText, Avatar, GradientBackground } from '@/components';
import { useFormatters } from '@/lib/i18n/use-formatters';
import { colors, radius, spacing } from '@/theme';
import type { Dashboard, User } from '@/types/api';

type GreetingKey = 'home.greetingMorning' | 'home.greetingAfternoon' | 'home.greetingEvening';

function greetingKey(hour: number): GreetingKey {
  if (hour < 12) return 'home.greetingMorning';
  if (hour < 18) return 'home.greetingAfternoon';
  return 'home.greetingEvening';
}

type HeroProps = {
  user: User | null;
  counts: Dashboard['appointments'] | undefined;
  /** Wide layout: a rounded card inside the page instead of an edge-to-edge band under the status bar. */
  inset: boolean;
};

export function Hero({ user, counts, inset }: HeroProps): JSX.Element {
  const { t } = useTranslation();
  const fmt = useFormatters();
  const insets = useSafeAreaInsets();
  const now = new Date();
  const name = user?.firstName ?? '';

  const stats = [
    { key: 'today', label: t('home.today'), value: counts?.total },
    { key: 'pending', label: t('home.pending'), value: counts?.scheduled },
    { key: 'confirmed', label: t('status.confirmed'), value: counts?.confirmed },
    { key: 'completed', label: t('status.completed'), value: counts?.completed },
  ];

  return (
    <GradientBackground
      style={[styles.hero, inset ? styles.heroInset : { paddingTop: insets.top + spacing.md }]}>
      <View style={styles.top}>
        <View style={styles.greeting}>
          <AppText variant="caption" tone="onPrimaryMuted" style={styles.date}>
            {fmt.date(now, 'EEEE, d MMMM yyyy')}
          </AppText>
          <AppText variant="title" tone="onPrimary" accessibilityRole="header">
            {t(greetingKey(now.getHours()), { name })}
          </AppText>
        </View>
        <Avatar name={user ? `${user.firstName} ${user.lastName}` : ''} size={44} inverted />
      </View>
      <View style={styles.stats}>
        {stats.map((stat) => (
          <View key={stat.key} style={styles.stat} accessible accessibilityLabel={`${stat.label}: ${stat.value ?? '–'}`}>
            <AppText variant="stat" tone="onPrimary">
              {stat.value ?? '–'}
            </AppText>
            <AppText variant="caption" tone="onPrimaryMuted" numberOfLines={1}>
              {stat.label}
            </AppText>
          </View>
        ))}
      </View>
    </GradientBackground>
  );
}

const styles = StyleSheet.create({
  hero: { paddingHorizontal: spacing.md, paddingBottom: spacing.lg, gap: spacing.lg },
  heroInset: { padding: spacing.lg, borderRadius: radius.xl, borderCurve: 'continuous', overflow: 'hidden' },
  top: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  greeting: { flex: 1, gap: spacing.xxs },
  date: { textTransform: 'capitalize' },
  stats: { flexDirection: 'row', gap: spacing.sm },
  stat: {
    flex: 1,
    paddingVertical: spacing.ms,
    paddingHorizontal: spacing.sm,
    alignItems: 'center',
    borderRadius: radius.md,
    borderCurve: 'continuous',
    backgroundColor: colors.onPrimarySubtle,
  },
});
