import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import type { JSX } from 'react';

import { AppText, Badge, Icon } from '@/components';
import { useServiceNames } from '@/hooks/use-service-names';
import { useFormatters } from '@/lib/i18n/use-formatters';
import { appointmentStatusTone, colors, spacing } from '@/theme';
import type { AppointmentWithPatient } from '@/types/api';

type AppointmentRowProps = {
  appointment: AppointmentWithPatient;
  /** Show the day as well as the time (for the "upcoming" list). */
  showDate?: boolean;
  separator?: boolean;
  /** Opens the appointment; the row is a button when given. */
  onPress?: () => void;
};

export function AppointmentRow({ appointment: a, showDate, separator, onPress }: AppointmentRowProps): JSX.Element {
  const { t } = useTranslation();
  const fmt = useFormatters();
  const name = `${a.patient.firstName} ${a.patient.lastName}`;
  const reasons = useServiceNames().reasons(a.reasons);

  const content = (
    <>
      <View style={styles.time}>
        <AppText variant="bodyStrong">{fmt.time(a.start)}</AppText>
        <AppText variant="caption" tone="muted">
          {showDate ? fmt.date(a.start, 'd MMM') : fmt.time(a.end)}
        </AppText>
      </View>
      <View style={styles.body}>
        <View style={styles.nameLine}>
          <AppText variant="bodyStrong" numberOfLines={1} style={styles.shrink}>
            {name}
          </AppText>
          {a.patient.allergies?.has ? (
            <Icon name="warning" size={16} color={colors.danger} />
          ) : null}
        </View>
        <AppText variant="caption" tone="secondary" numberOfLines={1}>
          {reasons}
        </AppText>
      </View>
      <Badge label={t(`status.${a.status}`)} tone={appointmentStatusTone[a.status]} />
    </>
  );
  if (!onPress) return <View style={[styles.row, separator && styles.separator]}>{content}</View>;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${fmt.time(a.start)}, ${name}, ${reasons}, ${t(`status.${a.status}`)}`}
      onPress={onPress}
      style={({ pressed }) => [styles.row, separator && styles.separator, pressed && styles.pressed]}>
      {content}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.ms, paddingVertical: spacing.ms },
  pressed: { opacity: 0.7 },
  separator: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
  time: { width: 52 },
  body: { flex: 1, gap: spacing.xxs },
  nameLine: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  shrink: { flexShrink: 1 },
});
