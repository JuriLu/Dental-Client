import { useEffect, useState, type JSX } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { AppText } from '@/components';
import { useServiceNames } from '@/hooks/use-service-names';
import { dayKey, layoutDay, minutesOfDay, formatClock } from '@/lib/appointments/schedule';
import { useFormatters } from '@/lib/i18n/use-formatters';
import { fullName } from '@/lib/patients/patient-utils';
import { appointmentStatusTone, colors, radius, spacing, tones } from '@/theme';
import type { AppointmentWithPatient } from '@/types/api';

export const HOUR_HEIGHT = 64;
const SLOT_MINUTES = 30;
const GUTTER = 52;
const COMPACT_LINE = 13;

type TimeGridProps = {
  days: Date[];
  appointments: AppointmentWithPatient[];
  /** Visible hours, in minutes from midnight (whole hours). */
  startMinutes: number;
  endMinutes: number;
  /** Narrow columns (a week on a phone): blocks show the time only. */
  compact: boolean;
  onOpen: (appointment: AppointmentWithPatient) => void;
  onBook: (day: Date, time: string) => void;
  onPickDay?: (day: Date) => void;
};

/** Hours down the side, one column per day; appointments placed by time, overlaps side by side. */
export function TimeGrid({ days, appointments, startMinutes, endMinutes, compact, onOpen, onBook, onPickDay }: TimeGridProps): JSX.Element {
  const fmt = useFormatters();
  const now = useNow();
  const hours = Array.from({ length: (endMinutes - startMinutes) / 60 }, (_, i) => startMinutes + i * 60);
  const height = ((endMinutes - startMinutes) / 60) * HOUR_HEIGHT;
  const today = dayKey(now);

  return (
    <View style={styles.container}>
      {days.length > 1 ? (
        <View style={styles.headerRow}>
          <View style={{ width: GUTTER }} />
          {days.map((day) => {
            const isToday = dayKey(day) === today;
            return (
              <Pressable
                key={day.toISOString()}
                accessibilityRole="button"
                accessibilityLabel={fmt.date(day, 'EEEE d MMMM')}
                onPress={() => onPickDay?.(day)}
                style={styles.dayHeader}>
                <AppText variant="caption" tone={isToday ? 'primary' : 'muted'}>
                  {fmt.date(day, compact ? 'EEEEE' : 'EEE')}
                </AppText>
                <View style={[styles.dayNumber, isToday && styles.dayNumberToday]}>
                  <AppText variant="bodyStrong" style={isToday ? styles.todayText : undefined}>
                    {fmt.date(day, 'd')}
                  </AppText>
                </View>
              </Pressable>
            );
          })}
        </View>
      ) : null}
      <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent}>
        <View style={[styles.row, { height }]}>
          <View style={{ width: GUTTER }}>
            {hours.map((minutes, i) => (
              <AppText key={minutes} variant="caption" tone="muted" style={[styles.hourLabel, { top: i * HOUR_HEIGHT }]}>
                {formatClock(minutes)}
              </AppText>
            ))}
          </View>
          {days.map((day) => {
            const key = dayKey(day);
            const items = appointments.filter((a) => dayKey(a.start) === key);
            const placement = layoutDay(items);
            const nowMinutes = minutesOfDay(now.toISOString());
            return (
              <View key={key} style={styles.dayColumn}>
                {Array.from({ length: (endMinutes - startMinutes) / SLOT_MINUTES }, (_, i) => {
                  const time = formatClock(startMinutes + i * SLOT_MINUTES);
                  return (
                    <Pressable
                      key={time}
                      accessibilityRole="button"
                      accessibilityLabel={`${fmt.date(day, 'd MMMM')} ${time}`}
                      onPress={() => onBook(day, time)}
                      style={({ pressed }) => [
                        styles.slot,
                        i % 2 === 0 ? styles.slotHour : null,
                        pressed && styles.slotPressed,
                      ]}
                    />
                  );
                })}
                {items.map((a) => {
                  const place = placement.get(a.id) ?? { column: 0, columns: 1 };
                  const top = ((minutesOfDay(a.start) - startMinutes) / 60) * HOUR_HEIGHT;
                  const length = (Date.parse(a.end) - Date.parse(a.start)) / 60_000;
                  const blockHeight = Math.max((length / 60) * HOUR_HEIGHT - 2, 20);
                  return (
                    <AppointmentBlock
                      key={a.id}
                      appointment={a}
                      compact={compact || place.columns > 2}
                      tall={blockHeight >= 44}
                      onPress={() => onOpen(a)}
                      style={{
                        top: top + 1,
                        height: blockHeight,
                        left: `${(place.column / place.columns) * 100}%`,
                        width: `${100 / place.columns}%`,
                      }}
                    />
                  );
                })}
                {key === today && nowMinutes >= startMinutes && nowMinutes <= endMinutes ? (
                  <View pointerEvents="none" style={[styles.now, { top: ((nowMinutes - startMinutes) / 60) * HOUR_HEIGHT }]}>
                    <View style={styles.nowDot} />
                  </View>
                ) : null}
              </View>
            );
          })}
        </View>
      </ScrollView>
    </View>
  );
}

type BlockProps = {
  appointment: AppointmentWithPatient;
  compact: boolean;
  tall: boolean;
  onPress: () => void;
  style: { top: number; height: number; left: `${number}%`; width: `${number}%` };
};

function AppointmentBlock({ appointment: a, compact, tall, onPress, style }: BlockProps): JSX.Element {
  const { t } = useTranslation();
  const fmt = useFormatters();
  const tone = tones[appointmentStatusTone[a.status]];
  const name = fullName(a.patient);
  const time = `${fmt.time(a.start)}–${fmt.time(a.end)}`;
  const freed = a.status === 'cancelled' || a.status === 'no_show';
  const reasons = useServiceNames().reasons(a.reasons);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${time}, ${name}, ${reasons}, ${t(`status.${a.status}`)}`}
      onPress={onPress}
      style={({ pressed }) => [
        styles.block,
        compact && styles.blockCompact,
        style,
        { backgroundColor: tone.bg, borderLeftColor: tone.fg },
        freed && styles.blockFreed,
        pressed && styles.blockPressed,
      ]}>
      {compact ? (
        // A week on a phone: the position already says the time, so the room goes to the patient's name.
        <AppText
          variant="caption"
          style={[styles.compactText, { color: tone.fg }, freed && styles.struck]}
          numberOfLines={Math.max(1, Math.floor((style.height - 4) / COMPACT_LINE))}>
          {a.patient.lastName}
        </AppText>
      ) : (
        <>
          <AppText variant="label" numberOfLines={1} style={[{ color: tone.fg }, freed && styles.struck]}>
            {tall ? name : `${fmt.time(a.start)} ${name}`}
          </AppText>
          {tall ? (
            <AppText variant="caption" tone="secondary" numberOfLines={1}>
              {time} · {reasons}
            </AppText>
          ) : null}
        </>
      )}
    </Pressable>
  );
}

/** The current time, updated every minute (for the "now" line). */
function useNow(): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(timer);
  }, []);
  return now;
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  headerRow: { flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: colors.border, paddingBottom: spacing.xs },
  dayHeader: { flex: 1, alignItems: 'center', gap: spacing.xxs },
  dayNumber: { minWidth: 30, height: 30, borderRadius: radius.full, alignItems: 'center', justifyContent: 'center' },
  dayNumberToday: { backgroundColor: colors.primary },
  todayText: { color: colors.onPrimary },
  scroll: { flex: 1 },
  scrollContent: { paddingTop: spacing.sm, paddingBottom: spacing.xl },
  row: { flexDirection: 'row' },
  hourLabel: { position: 'absolute', right: spacing.sm, marginTop: -8 },
  dayColumn: { flex: 1, borderLeftWidth: StyleSheet.hairlineWidth, borderLeftColor: colors.border },
  slot: { height: (HOUR_HEIGHT * SLOT_MINUTES) / 60 },
  slotHour: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
  slotPressed: { backgroundColor: colors.primarySoft },
  block: {
    position: 'absolute',
    paddingHorizontal: spacing.xs + 2,
    paddingVertical: 2,
    borderLeftWidth: 3,
    borderRadius: radius.sm,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.surface,
  },
  blockCompact: { paddingHorizontal: 2, borderLeftWidth: 2 },
  compactText: { fontSize: 10, lineHeight: COMPACT_LINE },
  blockFreed: { opacity: 0.55 },
  blockPressed: { opacity: 0.8 },
  struck: { textDecorationLine: 'line-through' },
  now: { position: 'absolute', left: 0, right: 0, height: 2, backgroundColor: colors.danger },
  nowDot: { position: 'absolute', left: -4, top: -3, width: 8, height: 8, borderRadius: 4, backgroundColor: colors.danger },
});
