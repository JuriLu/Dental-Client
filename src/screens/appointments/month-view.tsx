import type { JSX } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { AppText } from '@/components';
import { dayKey, groupByDay } from '@/lib/appointments/schedule';
import { useFormatters } from '@/lib/i18n/use-formatters';
import { appointmentStatusTone, colors, radius, spacing, tones } from '@/theme';
import type { AppointmentWithPatient } from '@/types/api';

type MonthViewProps = {
  /** Every day of the grid, whole weeks. */
  days: Date[];
  /** The month being shown (other days are dimmed). */
  month: number;
  appointments: AppointmentWithPatient[];
  /** Wide cells list appointments; narrow ones show coloured dots. */
  wide: boolean;
  onPickDay: (day: Date) => void;
};

const MAX_CHIPS = 3;

export function MonthView({ days, month, appointments, wide, onPickDay }: MonthViewProps): JSX.Element {
  const { t } = useTranslation();
  const fmt = useFormatters();
  const byDay = groupByDay(appointments);
  const today = dayKey(new Date());
  const weeks = Array.from({ length: days.length / 7 }, (_, i) => days.slice(i * 7, i * 7 + 7));

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <View style={styles.week}>
        {weeks[0]?.map((day) => (
          <AppText key={day.toISOString()} variant="overline" tone="muted" align="center" style={styles.weekday}>
            {fmt.date(day, wide ? 'EEE' : 'EEEEE')}
          </AppText>
        ))}
      </View>
      {weeks.map((week) => (
        <View key={week[0]?.toISOString()} style={styles.week}>
          {week.map((day) => {
            const key = dayKey(day);
            const items = byDay.get(key) ?? [];
            const outside = day.getMonth() !== month;
            const isToday = key === today;
            return (
              <Pressable
                key={key}
                accessibilityRole="button"
                accessibilityLabel={`${fmt.date(day, 'EEEE d MMMM')}, ${items.length}`}
                onPress={() => onPickDay(day)}
                style={({ pressed }) => [styles.cell, wide && styles.cellWide, outside && styles.outside, pressed && styles.pressed]}>
                <View style={[styles.number, isToday && styles.numberToday]}>
                  <AppText variant="label" tone={outside ? 'muted' : 'default'} style={isToday ? styles.todayText : undefined}>
                    {day.getDate()}
                  </AppText>
                </View>
                {wide ? (
                  <View style={styles.chips}>
                    {items.slice(0, MAX_CHIPS).map((a) => {
                      const tone = tones[appointmentStatusTone[a.status]];
                      return (
                        <View key={a.id} style={[styles.chip, { backgroundColor: tone.bg, borderLeftColor: tone.fg }]}>
                          <AppText variant="caption" numberOfLines={1} style={{ color: tone.fg }}>
                            {fmt.time(a.start)} {a.patient.lastName}
                          </AppText>
                        </View>
                      );
                    })}
                    {items.length > MAX_CHIPS ? (
                      <AppText variant="caption" tone="muted">
                        {t('appointments.more', { count: items.length - MAX_CHIPS })}
                      </AppText>
                    ) : null}
                  </View>
                ) : items.length > 0 ? (
                  <View style={styles.dots}>
                    {items.slice(0, 4).map((a) => (
                      <View key={a.id} style={[styles.dot, { backgroundColor: tones[appointmentStatusTone[a.status]].fg }]} />
                    ))}
                  </View>
                ) : null}
              </Pressable>
            );
          })}
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { paddingBottom: spacing.xl },
  week: { flexDirection: 'row' },
  weekday: { flex: 1, paddingVertical: spacing.xs },
  cell: {
    flex: 1,
    minHeight: 60,
    padding: spacing.xs,
    gap: spacing.xxs,
    alignItems: 'center',
    borderTopWidth: StyleSheet.hairlineWidth,
    borderLeftWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  cellWide: { minHeight: 104, alignItems: 'stretch' },
  outside: { backgroundColor: colors.surfaceMuted },
  pressed: { backgroundColor: colors.primarySoft },
  number: { minWidth: 26, height: 26, borderRadius: radius.full, alignItems: 'center', justifyContent: 'center', alignSelf: 'center' },
  numberToday: { backgroundColor: colors.primary },
  todayText: { color: colors.onPrimary },
  chips: { gap: 2 },
  chip: { borderLeftWidth: 3, borderRadius: radius.sm / 2, paddingHorizontal: spacing.xs },
  dots: { flexDirection: 'row', gap: 3 },
  dot: { width: 6, height: 6, borderRadius: 3 },
});
