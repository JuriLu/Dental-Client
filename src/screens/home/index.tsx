import { useQuery } from '@tanstack/react-query';
import { router, type Href } from 'expo-router';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import type { JSX } from 'react';

import { AppText, Avatar, Badge, Button, Card, Icon, InfoBanner, Screen, SectionCard, type IconName } from '@/components';
import { hoverEffect, hoverTransition } from '@/components/interaction';
import { useBreakpoint } from '@/hooks/use-breakpoint';
import { useServiceNames } from '@/hooks/use-service-names';
import { api, errorMessageKey } from '@/lib/api';
import { queryKeys } from '@/lib/api/query-client';
import { useAuth } from '@/lib/auth/auth-context';
import { useFormatters } from '@/lib/i18n/use-formatters';
import { appointmentStatusTone, colors, radius, spacing } from '@/theme';
import type { AppointmentWithPatient } from '@/types/api';

import { AppointmentRow } from './appointment-row';
import { Hero } from './hero';

export function HomeScreen(): JSX.Element {
  const { t } = useTranslation();
  const { user } = useAuth();
  const { wide, medium } = useBreakpoint();
  const dashboard = useQuery({ queryKey: queryKeys.dashboard(), queryFn: ({ signal }) => api.dashboard.get(undefined, signal) });
  const data = dashboard.data;

  const errorMessage = t(errorMessageKey(dashboard.error));

  return (
    <Screen
      header={wide ? null : <Hero user={user} counts={data?.appointments} inset={false} />}
      refreshing={dashboard.isRefetching}
      onRefresh={() => dashboard.refetch()}>
      {wide ? <Hero user={user} counts={data?.appointments} inset /> : null}

      {dashboard.isError && !data ? (
        <InfoBanner
          tone="danger"
          title={t('common.errorTitle')}
          message={errorMessage}
          action={<Button title={t('common.retry')} variant="outline" size="sm" icon="refresh" onPress={() => dashboard.refetch()} />}
        />
      ) : null}

      <View style={[styles.columns, medium && styles.columnsWide]}>
        <View style={styles.mainColumn}>
          {data?.nextAppointment ? <NextPatient appointment={data.nextAppointment} /> : null}

          <SectionCard
            title={t('home.todaysAppointments')}
            action={<Button title={t('home.viewAll')} variant="ghost" size="sm" onPress={() => router.navigate('/appointments')} />}>
            {dashboard.isPending ? (
              <ActivityIndicator color={colors.primary} style={styles.loader} />
            ) : data && data.today.length > 0 ? (
              <View>
                {data.today.map((a, i) => (
                  <AppointmentRow key={a.id} appointment={a} separator={i > 0} onPress={() => openAppointment(a)} />
                ))}
              </View>
            ) : data ? (
              <AppText tone="muted">{t('home.noAppointmentsToday')}</AppText>
            ) : null}
          </SectionCard>

          {data ? (
            <SectionCard title={t('home.upcoming')}>
              {data.upcoming.length > 0 ? (
                <View>
                  {data.upcoming.map((a, i) => (
                    <AppointmentRow key={a.id} appointment={a} showDate separator={i > 0} onPress={() => openAppointment(a)} />
                  ))}
                </View>
              ) : (
                <AppText tone="muted">{t('home.noUpcoming')}</AppText>
              )}
            </SectionCard>
          ) : null}
        </View>

        <View style={[styles.sideColumn, medium && styles.sideColumnWide]}>
          <SectionCard title={t('home.quickActions')}>
            <View style={styles.actions}>
              <QuickAction icon="person_add" title={t('home.newPatient')} hint={t('home.newPatientHint')} href="/patients/new" />
              <QuickAction icon="event" title={t('home.newAppointment')} hint={t('home.newAppointmentHint')} href="/appointments/new" />
              <QuickAction icon="receipt_long" title={t('home.newInvoice')} hint={t('home.newInvoiceHint')} href="/invoices/new" />
            </View>
          </SectionCard>

          <SectionCard title={t('home.insights')}>
            <View style={styles.insights}>
              <Insight label={t('home.totalPatients')} value={data?.patients.total} />
              <Insight label={t('home.activePatients')} value={data?.patients.active} />
            </View>
          </SectionCard>
        </View>
      </View>
    </Screen>
  );
}

function openAppointment(a: AppointmentWithPatient): void {
  router.push({ pathname: '/appointments/[id]', params: { id: a.id } }, { withAnchor: true });
}

type NextPatientProps = { appointment: AppointmentWithPatient };

function NextPatient({ appointment: a }: NextPatientProps): JSX.Element {
  const { t } = useTranslation();
  const fmt = useFormatters();
  const name = `${a.patient.firstName} ${a.patient.lastName}`;
  const reasons = useServiceNames().reasons(a.reasons);
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`${t('home.nextPatient')}: ${name}`} onPress={() => openAppointment(a)}>
    <Card style={styles.next}>
      <AppText variant="overline" tone="primary">
        {t('home.nextPatient')}
      </AppText>
      <View style={styles.nextRow}>
        <Avatar name={name} photoUrl={a.patient.photoUrl} size={52} />
        <View style={styles.nextText}>
          <AppText variant="headline" numberOfLines={1}>
            {name}
          </AppText>
          <AppText variant="body" tone="secondary" numberOfLines={1}>
            {fmt.time(a.start)}–{fmt.time(a.end)} · {reasons}
          </AppText>
        </View>
        <Badge label={t(`status.${a.status}`)} tone={appointmentStatusTone[a.status]} />
      </View>
      {a.patient.allergies?.has ? (
        <InfoBanner tone="danger" message={t('home.allergyAlert', { details: a.patient.allergies.details ?? '—' })} />
      ) : null}
    </Card>
    </Pressable>
  );
}

type QuickActionProps = { icon: IconName; title: string; hint: string; href: Href };

function QuickAction({ icon, title, hint, href }: QuickActionProps): JSX.Element {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityHint={hint}
      onPress={() => router.navigate(href, { withAnchor: true })}
      style={(state) => [styles.action, hoverTransition, hoverEffect(state)]}>
      <View style={styles.actionIcon}>
        <Icon name={icon} size={22} color={colors.primary} />
      </View>
      <View style={styles.actionText}>
        <AppText variant="bodyStrong">{title}</AppText>
        <AppText variant="caption" tone="muted">
          {hint}
        </AppText>
      </View>
      <Icon name="chevron_right" size={20} color={colors.textMuted} />
    </Pressable>
  );
}

type InsightProps = { label: string; value: number | undefined };

function Insight({ label, value }: InsightProps): JSX.Element {
  return (
    <View style={styles.insight}>
      <AppText variant="stat" tone="primary">
        {value ?? '–'}
      </AppText>
      <AppText variant="caption" tone="secondary">
        {label}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  columns: { gap: spacing.md },
  columnsWide: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.lg },
  mainColumn: { flex: 1, gap: spacing.md },
  sideColumn: { gap: spacing.md },
  sideColumnWide: { width: 340 },
  loader: { paddingVertical: spacing.lg },
  next: { gap: spacing.ms, borderColor: colors.primarySoftBorder },
  nextRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.ms },
  nextText: { flex: 1, gap: spacing.xxs },
  actions: { gap: spacing.sm },
  action: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.ms,
    padding: spacing.ms,
    borderRadius: radius.md,
    borderCurve: 'continuous',
    backgroundColor: colors.surfaceMuted,
  },
  actionIcon: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.md,
    borderCurve: 'continuous',
    backgroundColor: colors.surface,
  },
  actionText: { flex: 1, gap: spacing.xxs },
  insights: { flexDirection: 'row', gap: spacing.ms },
  insight: {
    flex: 1,
    gap: spacing.xxs,
    padding: spacing.ms,
    borderRadius: radius.md,
    borderCurve: 'continuous',
    backgroundColor: colors.primarySoft,
  },
});
