import { router } from 'expo-router';
import { useState, type JSX } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { AppText, Button, IconButton, InfoBanner, SegmentedControl } from '@/components';
import { useAppointments } from '@/hooks/use-appointments';
import { useBreakpoint } from '@/hooks/use-breakpoint';
import { useClinic } from '@/hooks/use-clinic';
import { errorMessageKey } from '@/lib/api';
import {
  dayKey,
  daysIn,
  minutesOfDay,
  parseClock,
  shiftAnchor,
  showsToday,
  viewRange,
  type CalendarView,
} from '@/lib/appointments/schedule';
import { useFormatters } from '@/lib/i18n/use-formatters';
import { colors, layout, spacing } from '@/theme';
import type { AppointmentWithPatient } from '@/types/api';

import { AgendaView } from './agenda-view';
import { MonthView } from './month-view';
import { TimeGrid } from './time-grid';

const DEFAULT_HOURS = { start: '08:00', end: '18:00' };

/** `/appointments`: the schedule as month, week, day or list. Week by default on wide screens, day on phones. */
export function AppointmentCalendarScreen(): JSX.Element {
  const { t } = useTranslation();
  const fmt = useFormatters();
  const { medium } = useBreakpoint();
  const clinic = useClinic();
  const [view, setView] = useState<CalendarView>(medium ? 'week' : 'day');
  const [anchor, setAnchor] = useState(() => new Date());
  const range = viewRange(view, anchor, fmt.weekStartsOn);
  const appointments = useAppointments(range);
  const items = appointments.data ?? [];

  const open = (a: AppointmentWithPatient): void => router.push({ pathname: '/appointments/[id]', params: { id: a.id } });
  const book = (day: Date, time?: string): void =>
    router.push({ pathname: '/appointments/new', params: { date: dayKey(day), ...(time ? { time } : {}) } });
  const pickDay = (day: Date): void => {
    setAnchor(day);
    setView('day');
  };

  // Working hours, widened to show anything booked outside them.
  const hours = clinic.data?.workingHours ?? DEFAULT_HOURS;
  let startMinutes = Math.floor(parseClock(hours.start) / 60) * 60;
  let endMinutes = Math.ceil(parseClock(hours.end) / 60) * 60;
  for (const a of items) {
    startMinutes = Math.min(startMinutes, Math.floor(minutesOfDay(a.start) / 60) * 60);
    const end = minutesOfDay(a.end) || 24 * 60;
    endMinutes = Math.max(endMinutes, Math.ceil(end / 60) * 60);
  }

  const title =
    view === 'day'
      ? fmt.date(anchor, medium ? 'EEEE d MMMM yyyy' : 'EEE d MMM yyyy')
      : view === 'month'
        ? fmt.date(anchor, 'LLLL yyyy')
        : `${fmt.date(range.from, 'd MMM')} – ${fmt.date(new Date(range.to.getTime() - 1), 'd MMM yyyy')}`;

  const views: { value: CalendarView; label: string }[] = [
    { value: 'day', label: t('appointments.viewDay') },
    { value: 'week', label: t('appointments.viewWeek') },
    { value: 'month', label: t('appointments.viewMonth') },
    { value: 'list', label: t('appointments.viewList') },
  ];
  const dayEmpty = view === 'day' && !appointments.isPending && items.length === 0;

  return (
    <View style={[styles.screen, { padding: medium ? spacing.lg : spacing.md }]}>
      <View style={[styles.toolbar, medium && styles.toolbarWide]}>
        <View style={styles.nav}>
          <IconButton icon="chevron_left" label={t('appointments.previous')} onPress={() => setAnchor(shiftAnchor(view, anchor, -1))} />
          <Button
            title={t('appointments.today')}
            variant="outline"
            size="sm"
            selected={showsToday(view, anchor, fmt.weekStartsOn)}
            style={styles.centered}
            onPress={() => setAnchor(new Date())}
          />
          <IconButton icon="chevron_right" label={t('appointments.next')} onPress={() => setAnchor(shiftAnchor(view, anchor, 1))} />
          <AppText variant="headline" accessibilityRole="header" numberOfLines={1} style={styles.title}>
            {title}
          </AppText>
          {appointments.isFetching ? (
            <ActivityIndicator size="small" color={colors.primary} accessibilityLabel={t('appointments.loading')} />
          ) : null}
        </View>
        <View style={styles.actions}>
          <SegmentedControl accessibilityLabel={t('appointments.viewLabel')} value={view} onChange={setView} options={views} />
          {medium ? (
            <Button title={t('appointments.newAppointment')} icon="add" style={styles.centered} onPress={() => book(view === 'day' ? anchor : new Date())} />
          ) : (
            <IconButton icon="add" label={t('appointments.newAppointment')} variant="primary" onPress={() => book(view === 'day' ? anchor : new Date())} />
          )}
        </View>
      </View>

      {appointments.isError ? (
        <InfoBanner
          tone="danger"
          title={t('common.errorTitle')}
          message={t(errorMessageKey(appointments.error))}
          action={<Button title={t('common.retry')} variant="outline" size="sm" icon="refresh" onPress={() => void appointments.refetch()} />}
        />
      ) : null}
      {dayEmpty ? (
        <AppText variant="caption" tone="muted">
          {t('appointments.emptyDay')} {t('appointments.tapToBook')}
        </AppText>
      ) : null}

      <View style={styles.body}>
        {appointments.isPending ? (
          <ActivityIndicator color={colors.primary} style={styles.loader} accessibilityLabel={t('appointments.loading')} />
        ) : view === 'month' ? (
          <MonthView days={daysIn(range)} month={anchor.getMonth()} appointments={items} wide={medium} onPickDay={pickDay} />
        ) : view === 'list' ? (
          <AgendaView appointments={items} onOpen={open} />
        ) : (
          <TimeGrid
            days={daysIn(range)}
            appointments={items}
            startMinutes={startMinutes}
            endMinutes={endMinutes}
            compact={view === 'week' && !medium}
            onOpen={open}
            onBook={book}
            onPickDay={pickDay}
          />
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, gap: spacing.ms, backgroundColor: colors.background, maxWidth: layout.maxContentWidth, width: '100%' },
  toolbar: { gap: spacing.sm },
  toolbarWide: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap' },
  nav: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, flexShrink: 1 },
  title: { flexShrink: 1, marginLeft: spacing.sm },
  actions: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, justifyContent: 'space-between' },
  body: { flex: 1, backgroundColor: colors.surface, borderRadius: 16, borderWidth: 1, borderColor: colors.border, overflow: 'hidden', padding: spacing.sm },
  loader: { paddingVertical: spacing.xl },
  // Button aligns to the start by default.
  centered: { alignSelf: 'center' },
});
