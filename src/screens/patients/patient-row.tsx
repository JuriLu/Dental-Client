import type { JSX } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { AppText, Avatar, Badge, Icon } from '@/components';
import { ageOn, fullName } from '@/lib/patients/patient-utils';
import { colors, layout, spacing } from '@/theme';
import type { Patient } from '@/types/api';

type PatientRowProps = {
  patient: Patient;
  /** Table columns (patient | age | phone | source | status) on wide screens; a card on phones. */
  wide: boolean;
  onPress: () => void;
};

export function PatientStatusBadge({ status }: { status: Patient['status'] }): JSX.Element {
  const { t } = useTranslation();
  return <Badge label={t(`common.${status}`)} tone={status === 'active' ? 'success' : 'neutral'} />;
}

export function PatientRow({ patient, wide, onPress }: PatientRowProps): JSX.Element {
  const { t } = useTranslation();
  const name = fullName(patient);
  const age = ageOn(patient.birthDate);
  const ageText = age === null ? null : t('patients.age', { age });

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${name}, ${patient.code}`}
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
      <Avatar name={name} photoUrl={patient.photoUrl} size={40} />
      <View style={styles.name}>
        <View style={styles.nameLine}>
          <AppText variant="bodyStrong" numberOfLines={1} style={styles.shrink}>
            {name}
          </AppText>
          {patient.allergies.has ? <Icon name="warning" size={16} color={colors.danger} /> : null}
        </View>
        <AppText variant="caption" tone="muted" numberOfLines={1}>
          {wide ? patient.code : [patient.code, ageText, patient.phone].filter(Boolean).join(' · ')}
        </AppText>
      </View>
      {wide ? (
        <>
          <AppText variant="body" tone="secondary" style={styles.age}>
            {ageText ?? t('patients.notProvided')}
          </AppText>
          <AppText variant="body" tone="secondary" numberOfLines={1} style={styles.contact}>
            {patient.phone}
          </AppText>
          <AppText variant="body" tone="secondary" numberOfLines={1} style={styles.source}>
            {patient.source ?? t('patients.notProvided')}
          </AppText>
          <View style={styles.status}>
            <PatientStatusBadge status={patient.status} />
          </View>
          <Icon name="chevron_right" size={20} color={colors.textMuted} />
        </>
      ) : (
        <PatientStatusBadge status={patient.status} />
      )}
    </Pressable>
  );
}

/** Column headers matching PatientRow's wide layout. */
export function PatientTableHeader(): JSX.Element {
  const { t } = useTranslation();
  return (
    <View style={[styles.row, styles.header]}>
      <View style={styles.avatarSpace} />
      <AppText variant="overline" tone="muted" style={styles.name}>
        {t('patients.colPatient')}
      </AppText>
      <AppText variant="overline" tone="muted" style={styles.age}>
        {t('patients.colAge')}
      </AppText>
      <AppText variant="overline" tone="muted" style={styles.contact}>
        {t('patients.colContact')}
      </AppText>
      <AppText variant="overline" tone="muted" style={styles.source}>
        {t('patients.colSource')}
      </AppText>
      <AppText variant="overline" tone="muted" style={styles.status}>
        {t('patients.colStatus')}
      </AppText>
      <View style={styles.chevronSpace} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: layout.hitTarget + spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.ms,
  },
  pressed: { backgroundColor: colors.surfaceMuted },
  header: { minHeight: 0, paddingVertical: spacing.sm },
  name: { flex: 1.6, gap: spacing.xxs },
  nameLine: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  shrink: { flexShrink: 1 },
  age: { width: 70 },
  contact: { flex: 1 },
  source: { flex: 0.8 },
  status: { width: 90, alignItems: 'flex-start' },
  avatarSpace: { width: 40 },
  chevronSpace: { width: 20 },
});
