import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import type { JSX, PropsWithChildren } from 'react';

import { AppText, Avatar, Card, ClinicBrand, DeveloperCredit, GradientBackground, ListRow, Screen } from '@/components';
import { useBreakpoint } from '@/hooks/use-breakpoint';
import { useAuth } from '@/lib/auth/auth-context';
import { confirmAsync } from '@/lib/confirm';
import { settingsLinks } from '@/lib/navigation/tabs';
import { layout, radius, spacing } from '@/theme';

export function MoreScreen(): JSX.Element {
  const { t } = useTranslation();
  const { user, signOut } = useAuth();
  const { wide } = useBreakpoint();
  const name = user ? `${user.firstName} ${user.lastName}` : '';
  const clinicLinks = settingsLinks.filter((l) => l.href !== '/more/preferences');
  const accountLinks = settingsLinks.filter((l) => l.href === '/more/preferences');

  return (
    <Screen maxWidth={layout.maxFormWidth}>
      {/* Wide screens show this in the side menu instead. */}
      {wide ? null : (
        <GradientBackground style={styles.brand}>
          <ClinicBrand />
        </GradientBackground>
      )}
      <Card style={styles.profile}>
        <Avatar name={name} size={52} />
        <View style={styles.profileText}>
          <AppText variant="headline">{name}</AppText>
          <AppText variant="caption" tone="muted">
            {t('more.signedInAs', { email: user?.email ?? '' })}
          </AppText>
        </View>
      </Card>

      <Group title={t('more.clinic')}>
        {clinicLinks.map((link, i) => (
          <ListRow
            key={link.href}
            icon={link.icon}
            title={t(`more.${link.title}`)}
            subtitle={t(`more.${link.hint}`)}
            separator={i > 0}
            onPress={() => router.push(link.href)}
          />
        ))}
      </Group>

      <Group title={t('more.account')}>
        {accountLinks.map((link) => (
          <ListRow
            key={link.href}
            icon={link.icon}
            title={t(`more.${link.title}`)}
            subtitle={t(`more.${link.hint}`)}
            onPress={() => router.push(link.href)}
          />
        ))}
        <ListRow
          icon="logout"
          title={t('common.signOut')}
          destructive
          separator
          onPress={async () => {
            if (await confirmAsync(t('more.signOutConfirm'), t('common.signOut'))) await signOut();
          }}
        />
      </Group>

      {__DEV__ ? (
        <Group title={t('more.developer')}>
          <ListRow icon="palette" title={t('more.componentGallery')} onPress={() => router.push('/more/components')} />
        </Group>
      ) : null}
      {wide ? null : <DeveloperCredit />}
    </Screen>
  );
}

type GroupProps = PropsWithChildren<{ title: string }>;

function Group({ title, children }: GroupProps): JSX.Element {
  return (
    <View style={styles.group}>
      <AppText variant="overline" tone="muted" style={styles.groupTitle}>
        {title}
      </AppText>
      <Card padded={false} style={styles.groupCard}>
        {children}
      </Card>
    </View>
  );
}

const styles = StyleSheet.create({
  brand: { padding: spacing.md, borderRadius: radius.lg, borderCurve: 'continuous', overflow: 'hidden' },
  profile: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  profileText: { flex: 1, gap: spacing.xxs },
  group: { gap: spacing.sm },
  groupTitle: { paddingHorizontal: spacing.xs },
  groupCard: { overflow: 'hidden' },
});
