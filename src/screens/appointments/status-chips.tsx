import type { JSX } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { AppText, Icon } from '@/components';
import { hoverEffect, hoverTransition } from '@/components/interaction';
import { appointmentStatusTone, radius, spacing, tones } from '@/theme';
import { APPOINTMENT_STATUSES, type AppointmentStatus } from '@/types/api';

type StatusChipsProps = {
  value: AppointmentStatus;
  onChange: (status: AppointmentStatus) => void;
  /** The status being saved, shown with a spinner. */
  pending?: AppointmentStatus | null;
  label: string;
};

/** Every status as a coloured chip; one tap sets it. */
export function StatusChips({ value, onChange, pending = null, label }: StatusChipsProps): JSX.Element {
  const { t } = useTranslation();
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={label} style={styles.row}>
      {APPOINTMENT_STATUSES.map((status) => {
        const selected = status === value;
        const tone = tones[appointmentStatusTone[status]];
        return (
          <Pressable
            key={status}
            accessibilityRole="radio"
            accessibilityLabel={t(`status.${status}`)}
            accessibilityState={{ checked: selected }}
            onPress={() => {
              if (!selected) onChange(status);
            }}
            style={(state) => [
              styles.chip,
              hoverTransition,
              { borderColor: selected ? tone.fg : tone.bg, backgroundColor: tone.bg },
              selected && styles.selected,
              hoverEffect(state),
            ]}>
            {pending === status ? (
              <ActivityIndicator size="small" color={tone.fg} />
            ) : selected ? (
              <Icon name="check" size={16} color={tone.fg} />
            ) : (
              <View style={[styles.dot, { backgroundColor: tone.fg }]} />
            )}
            <AppText variant="label" style={{ color: tone.fg }}>
              {t(`status.${status}`)}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  chip: {
    minHeight: 40,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.ms,
    borderRadius: radius.full,
    borderWidth: 2,
  },
  selected: { borderWidth: 2 },
  dot: { width: 8, height: 8, borderRadius: 4 },
});
