import type { JSX } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { AppText, Card } from '@/components';
import { dayKey, groupByDay } from '@/lib/appointments/schedule';
import { useFormatters } from '@/lib/i18n/use-formatters';
import { spacing } from '@/theme';
import type { AppointmentWithPatient } from '@/types/api';

import { AppointmentRow } from '../home/appointment-row';

type AgendaViewProps = {
  appointments: AppointmentWithPatient[];
  onOpen: (appointment: AppointmentWithPatient) => void;
};

/** Booked days one under the other; days without appointments are left out. */
export function AgendaView({ appointments, onOpen }: AgendaViewProps): JSX.Element {
  const { t } = useTranslation();
  const fmt = useFormatters();
  const days = [...groupByDay(appointments)];
  const today = dayKey(new Date());

  return (
    <ScrollView contentContainerStyle={styles.content}>
      {days.length === 0 ? (
        <AppText tone="muted" align="center" style={styles.empty}>
          {t('appointments.emptyList')}
        </AppText>
      ) : (
        days.map(([key, items]) => (
          <View key={key} style={styles.day}>
            <AppText variant="overline" tone={key === today ? 'primary' : 'muted'}>
              {key === today ? `${t('appointments.today')} · ` : ''}
              {fmt.date(items[0]?.start ?? key, 'EEEE d MMMM')}
            </AppText>
            <Card padded={false} style={styles.card}>
              {items.map((a, i) => (
                <AppointmentRow key={a.id} appointment={a} separator={i > 0} onPress={() => onOpen(a)} />
              ))}
            </Card>
          </View>
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { gap: spacing.md, paddingBottom: spacing.xl },
  empty: { paddingVertical: spacing.xl },
  day: { gap: spacing.sm },
  card: { paddingHorizontal: spacing.md },
});
