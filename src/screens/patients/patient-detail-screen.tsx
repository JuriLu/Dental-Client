import { router } from 'expo-router';
import { useState, type JSX } from 'react';
import { ActivityIndicator, Linking, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import {
  AppText,
  Avatar,
  Badge,
  Button,
  Card,
  EmptyState,
  InfoBanner,
  Screen,
  SectionCard,
  SegmentedControl,
} from '@/components';
import {
  useDeletePatient,
  usePatient,
  usePatientAppointments,
  usePatientInvoices,
  useSetPatientStatus,
} from '@/hooks/use-patients';
import { ConflictError, errorMessageKey, NotFoundError } from '@/lib/api';
import { confirmAsync } from '@/lib/confirm';
import { formatDateInput } from '@/lib/i18n/date-input';
import { useFormatters } from '@/lib/i18n/use-formatters';
import { ageOn, fullName, phoneUrl, smsUrl, whatsappUrl } from '@/lib/patients/patient-utils';
import { appointmentStatusTone, colors, layout, spacing, type Tone } from '@/theme';
import type { InvoiceStatus, Patient } from '@/types/api';

import { ErrorScreen, LoadingScreen } from '../loading-screen';
import { PatientStatusBadge } from './patient-row';

type Tab = 'info' | 'appointments' | 'invoices';

const invoiceStatusTone: Record<InvoiceStatus, Tone> = {
  draft: 'neutral',
  issued: 'info',
  accepted: 'success',
  expired: 'danger',
};

type PatientDetailScreenProps = { id: string };

/** `/patients/[id]`: who the patient is, how to reach them, and their history. */
export function PatientDetailScreen({ id }: PatientDetailScreenProps): JSX.Element {
  const { t } = useTranslation();
  const patient = usePatient(id);

  if (patient.isPending) return <LoadingScreen />;
  if (patient.error instanceof NotFoundError) {
    return (
      <Screen maxWidth={layout.maxFormWidth}>
        <Card>
          <EmptyState
            icon="search_off"
            title={t('patients.notFound')}
            action={<Button title={t('common.back')} icon="arrow_back" onPress={closeToList} />}
          />
        </Card>
      </Screen>
    );
  }
  if (patient.isError) {
    return (
      <ErrorScreen
        title={t('common.errorTitle')}
        message={t(errorMessageKey(patient.error))}
        retryLabel={t('common.retry')}
        onRetry={() => void patient.refetch()}
      />
    );
  }
  return <PatientDetail patient={patient.data} />;
}

function closeToList(): void {
  if (router.canGoBack()) router.back();
  else router.replace('/patients');
}

type PatientDetailProps = { patient: Patient };

function PatientDetail({ patient }: PatientDetailProps): JSX.Element {
  const { t } = useTranslation();
  const [tab, setTab] = useState<Tab>('info');
  const [notice, setNotice] = useState<string | null>(null);
  const setStatus = useSetPatientStatus();
  const remove = useDeletePatient();

  const name = fullName(patient);
  const age = ageOn(patient.birthDate);
  const active = patient.status === 'active';

  async function open(url: string): Promise<void> {
    setNotice(null);
    try {
      await Linking.openURL(url);
    } catch {
      setNotice(t('patients.contactFailed'));
    }
  }

  async function toggleStatus(): Promise<void> {
    setNotice(null);
    try {
      await setStatus.mutateAsync({ id: patient.id, status: active ? 'inactive' : 'active' });
    } catch (error) {
      setNotice(`${t('patients.statusFailed')} ${t(errorMessageKey(error))}`);
    }
  }

  async function onDelete(): Promise<void> {
    if (!(await confirmAsync(t('patients.deleteConfirm', { name }), t('common.delete')))) return;
    setNotice(null);
    try {
      await remove.mutateAsync(patient.id);
      // Not router.back(): the page behind may be another patient (or this deleted one).
      router.replace('/patients');
    } catch (error) {
      setNotice(error instanceof ConflictError ? t('patients.deleteBlocked') : `${t('patients.deleteFailed')} ${t(errorMessageKey(error))}`);
    }
  }

  return (
    <Screen maxWidth={layout.maxFormWidth}>
      <Card style={styles.header}>
        <View style={styles.identity}>
          <Avatar name={name} photoUrl={patient.photoUrl} size={72} />
          <View style={styles.identityText}>
            <AppText variant="title" accessibilityRole="header">
              {name}
            </AppText>
            <AppText variant="body" tone="secondary">
              {[patient.code, age === null ? null : t('patients.age', { age })].filter(Boolean).join(' · ')}
            </AppText>
            <PatientStatusBadge status={patient.status} />
          </View>
        </View>
        {patient.allergies.has ? (
          <InfoBanner
            tone="danger"
            message={
              patient.allergies.details
                ? t('patients.allergyAlert', { details: patient.allergies.details })
                : t('patients.allergyAlertNoDetails')
            }
          />
        ) : null}
        <View style={styles.actions}>
          <Button title={t('patients.call')} icon="call" onPress={() => void open(phoneUrl(patient.phone))} />
          <Button title={t('patients.sms')} icon="sms" variant="secondary" onPress={() => void open(smsUrl(patient.phone))} />
          <Button title={t('patients.whatsapp')} icon="chat" variant="secondary" onPress={() => void open(whatsappUrl(patient.phone))} />
          {/* Placeholders until Phase 4 (appointments) and Phase 5 (pro-forma invoices) exist. */}
          <Button title={t('patients.schedule')} icon="event" variant="outline" disabled accessibilityHint={t('patients.laterPhaseHint')} />
          <Button title={t('patients.newProforma')} icon="receipt_long" variant="outline" disabled accessibilityHint={t('patients.laterPhaseHint')} />
          <Button
            title={t('common.edit')}
            icon="edit"
            variant="outline"
            onPress={() => router.push({ pathname: '/patients/[id]/edit', params: { id: patient.id } })}
          />
        </View>
      </Card>

      {notice ? <InfoBanner tone="danger" message={notice} /> : null}

      <SegmentedControl
        accessibilityLabel={t('patients.patientDetails')}
        value={tab}
        onChange={setTab}
        options={[
          { value: 'info', label: t('patients.tabInfo') },
          { value: 'appointments', label: t('patients.tabAppointments') },
          { value: 'invoices', label: t('patients.tabInvoices') },
        ]}
      />

      {tab === 'info' ? <InfoTab patient={patient} age={age} /> : null}
      {tab === 'appointments' ? <AppointmentsTab patientId={patient.id} /> : null}
      {tab === 'invoices' ? <InvoicesTab patientId={patient.id} /> : null}

      <View style={styles.footerActions}>
        <Button
          title={active ? t('patients.deactivate') : t('patients.activate')}
          icon={active ? 'person_off' : 'person'}
          variant="outline"
          loading={setStatus.isPending}
          onPress={() => void toggleStatus()}
        />
        <Button title={t('common.delete')} icon="delete" variant="danger" loading={remove.isPending} onPress={() => void onDelete()} />
      </View>
    </Screen>
  );
}

type InfoTabProps = { patient: Patient; age: number | null };

function InfoTab({ patient, age }: InfoTabProps): JSX.Element {
  const { t } = useTranslation();
  const fmt = useFormatters();
  const none = t('patients.notProvided');
  const birth = patient.birthDate
    ? `${formatDateInput(patient.birthDate, fmt.dateFormat)}${age === null ? '' : ` (${t('patients.age', { age })})`}`
    : none;

  return (
    <>
      <SectionCard title={t('patients.sectionContact')} icon="call">
        <DetailRow label={t('patients.phone')} value={patient.phone} />
        <DetailRow label={t('patients.email')} value={patient.email ?? none} />
        <DetailRow label={t('patients.address')} value={[patient.address, patient.city].filter(Boolean).join(', ') || none} />
      </SectionCard>
      <SectionCard title={t('patients.sectionPersonal')} icon="person">
        <DetailRow label={t('patients.gender')} value={patient.gender ? t(`patients.${patient.gender}`) : none} />
        <DetailRow label={t('patients.birthDate')} value={birth} />
        <DetailRow label={t('patients.idNumber')} value={patient.idNumber ?? none} />
        <DetailRow label={t('patients.profession')} value={patient.profession ?? none} />
        <DetailRow label={t('patients.source')} value={patient.source ?? none} />
      </SectionCard>
      <SectionCard title={t('patients.sectionMedicalInfo')} icon="medical_information">
        <DetailRow
          label={t('patients.hasAllergies')}
          value={patient.allergies.has ? patient.allergies.details ?? t('common.active') : none}
        />
        <DetailRow label={t('patients.medicalNotes')} value={patient.medicalNotes ?? none} />
      </SectionCard>
      <SectionCard title={t('patients.sectionEmergency')} icon="emergency">
        <DetailRow
          label={t('patients.emergencyContact')}
          value={patient.emergencyContact ? `${patient.emergencyContact.name} · ${patient.emergencyContact.phone}` : none}
        />
      </SectionCard>
      {patient.notes ? (
        <SectionCard title={t('patients.sectionNotes')} icon="sticky_note">
          <AppText>{patient.notes}</AppText>
        </SectionCard>
      ) : null}
    </>
  );
}

type DetailRowProps = { label: string; value: string };

function DetailRow({ label, value }: DetailRowProps): JSX.Element {
  return (
    <View style={styles.detailRow} accessible accessibilityLabel={`${label}: ${value}`}>
      <AppText variant="label" tone="muted" style={styles.detailLabel}>
        {label}
      </AppText>
      <AppText style={styles.detailValue}>{value}</AppText>
    </View>
  );
}

function AppointmentsTab({ patientId }: { patientId: string }): JSX.Element {
  const { t } = useTranslation();
  const fmt = useFormatters();
  const appointments = usePatientAppointments(patientId);

  if (appointments.isPending) return <ActivityIndicator color={colors.primary} style={styles.loader} />;
  if (appointments.isError) return <InfoBanner tone="danger" message={t(errorMessageKey(appointments.error))} />;
  if (appointments.data.length === 0) {
    return (
      <Card>
        <AppText tone="muted" align="center">
          {t('patients.noAppointments')}
        </AppText>
      </Card>
    );
  }
  return (
    <Card padded={false}>
      {appointments.data.map((appointment, index) => (
        <View key={appointment.id} style={[styles.historyRow, index > 0 && styles.historySeparator]}>
          <View style={styles.historyMain}>
            <AppText variant="bodyStrong">
              {fmt.shortDate(appointment.start)} · {fmt.time(appointment.start)}
            </AppText>
            <AppText variant="caption" tone="secondary" numberOfLines={1}>
              {appointment.reason}
            </AppText>
          </View>
          <Badge label={t(`status.${appointment.status}`)} tone={appointmentStatusTone[appointment.status]} />
        </View>
      ))}
    </Card>
  );
}

function InvoicesTab({ patientId }: { patientId: string }): JSX.Element {
  const { t } = useTranslation();
  const fmt = useFormatters();
  const invoices = usePatientInvoices(patientId);

  if (invoices.isPending) return <ActivityIndicator color={colors.primary} style={styles.loader} />;
  if (invoices.isError) return <InfoBanner tone="danger" message={t(errorMessageKey(invoices.error))} />;
  if (invoices.data.length === 0) {
    return (
      <Card>
        <AppText tone="muted" align="center">
          {t('patients.noInvoices')}
        </AppText>
      </Card>
    );
  }
  return (
    <Card padded={false}>
      {invoices.data.map((invoice, index) => (
        <View key={invoice.id} style={[styles.historyRow, index > 0 && styles.historySeparator]}>
          <View style={styles.historyMain}>
            <AppText variant="bodyStrong">{invoice.number}</AppText>
            <AppText variant="caption" tone="secondary">
              {fmt.shortDate(invoice.issueDate)} · {fmt.money(invoice.total, invoice.currency)}
            </AppText>
          </View>
          <Badge label={t(`invoiceStatus.${invoice.status}`)} tone={invoiceStatusTone[invoice.status]} />
        </View>
      ))}
    </Card>
  );
}

const styles = StyleSheet.create({
  header: { gap: spacing.md },
  identity: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  identityText: { flex: 1, gap: spacing.xs },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  loader: { paddingVertical: spacing.xl },
  detailRow: { gap: spacing.xxs },
  detailLabel: {},
  detailValue: {},
  historyRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.md },
  historySeparator: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
  historyMain: { flex: 1, gap: spacing.xxs },
  footerActions: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, paddingTop: spacing.sm },
});
