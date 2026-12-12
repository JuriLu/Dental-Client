import { router } from 'expo-router';
import { useState, type JSX } from 'react';
import { ActivityIndicator, Linking, Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import {
  AppText,
  Avatar,
  Badge,
  Button,
  Card,
  ChipList,
  EmptyState,
  Icon,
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
import { useServiceNames } from '@/hooks/use-service-names';
import { ConflictError, errorMessageKey, NotFoundError } from '@/lib/api';
import { completedHistory } from '@/lib/appointments/reasons';
import { confirmAsync } from '@/lib/confirm';
import { formatDateInput } from '@/lib/i18n/date-input';
import { useFormatters } from '@/lib/i18n/use-formatters';
import { ageOn, fullName, phoneUrl, smsUrl, whatsappUrl } from '@/lib/patients/patient-utils';
import { toast } from '@/lib/toast/toast-center';
import { appointmentStatusTone, colors, layout, radius, spacing, type Tone } from '@/theme';
import type { Appointment, InvoiceStatus, Patient } from '@/types/api';

import { ErrorScreen, LoadingScreen } from '../loading-screen';
import { PatientStatusBadge } from './patient-row';

type Tab = 'info' | 'history' | 'appointments' | 'invoices';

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
      toast.error(t('patients.contactFailed'));
    }
  }

  async function toggleStatus(): Promise<void> {
    setNotice(null);
    try {
      await setStatus.mutateAsync({ id: patient.id, status: active ? 'inactive' : 'active' });
      toast.success(active ? t('patients.deactivated') : t('patients.activated'));
    } catch (error) {
      toast.error(`${t('patients.statusFailed')} ${t(errorMessageKey(error))}`);
    }
  }

  async function onDelete(): Promise<void> {
    if (!(await confirmAsync(t('patients.deleteConfirm', { name }), t('common.delete')))) return;
    setNotice(null);
    try {
      await remove.mutateAsync(patient.id);
      toast.success(t('patients.deleted'));
      // Not router.back(): the page behind may be another patient (or this deleted one).
      router.replace('/patients');
    } catch (error) {
      if (error instanceof ConflictError) setNotice(t('patients.deleteBlocked'));
      else toast.error(`${t('patients.deleteFailed')} ${t(errorMessageKey(error))}`);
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
          {/* New pro-forma is a placeholder until Phase 5 (pro-forma invoices). */}
          <Button
            title={t('patients.schedule')}
            icon="event"
            variant="outline"
            onPress={() => router.push({ pathname: '/appointments/new', params: { patientId: patient.id } }, { withAnchor: true })}
          />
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
          { value: 'history', label: t('patients.tabHistory') },
          { value: 'appointments', label: t('patients.tabAppointments') },
          { value: 'invoices', label: t('patients.tabInvoices') },
        ]}
      />

      {tab === 'info' ? <InfoTab patient={patient} age={age} /> : null}
      {tab === 'history' ? <HistoryTab patientId={patient.id} /> : null}
      {tab === 'appointments' ? <AppointmentsTab patientId={patient.id} /> : null}
      {tab === 'invoices' ? <InvoicesTab patientId={patient.id} /> : null}

      <View style={styles.footerActions}>
        <Button
          title={active ? t('patients.deactivate') : t('patients.activate')}
          icon={active ? 'person_off' : 'person'}
          variant="accent"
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

function openAppointment(appointment: Appointment): void {
  router.push({ pathname: '/appointments/[id]', params: { id: appointment.id } }, { withAnchor: true });
}

type PatientTabProps = { patientId: string };

/** Completed visits, newest first, as cards that open the appointment. */
function HistoryTab({ patientId }: PatientTabProps): JSX.Element {
  const { t } = useTranslation();
  const appointments = usePatientAppointments(patientId);

  if (appointments.isPending) return <ActivityIndicator color={colors.primary} style={styles.loader} />;
  if (appointments.isError) return <InfoBanner tone="danger" message={t(errorMessageKey(appointments.error))} />;
  const visits = completedHistory(appointments.data);
  if (visits.length === 0) {
    return (
      <Card>
        <AppText tone="muted" align="center">
          {t('patients.noHistory')}
        </AppText>
      </Card>
    );
  }
  return (
    <View style={styles.visits}>
      {visits.map((visit) => (
        <VisitCard key={visit.id} visit={visit} />
      ))}
    </View>
  );
}

function VisitCard({ visit }: { visit: Appointment }): JSX.Element {
  const fmt = useFormatters();
  const { t } = useTranslation();
  const names = useServiceNames();
  const minutes = Math.round((Date.parse(visit.end) - Date.parse(visit.start)) / 60_000);
  const when = fmt.date(visit.start, 'EEEE d MMMM yyyy');
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${when}, ${names.reasons(visit.reasons)}`}
      onPress={() => openAppointment(visit)}
      style={({ pressed }) => [styles.visit, pressed && styles.visitPressed]}>
      <View style={styles.visitDate}>
        <AppText variant="headline" tone="primary">
          {fmt.date(visit.start, 'd')}
        </AppText>
        <AppText variant="overline" tone="primary">
          {fmt.date(visit.start, 'MMM')}
        </AppText>
        <AppText variant="caption" tone="muted">
          {fmt.date(visit.start, 'yyyy')}
        </AppText>
      </View>
      <View style={styles.visitBody}>
        <View>
          <AppText variant="bodyStrong">{fmt.date(visit.start, 'EEEE d MMMM')}</AppText>
          <AppText variant="caption" tone="secondary">
            {fmt.time(visit.start)}–{fmt.time(visit.end)} · {t('appointments.duration', { minutes })}
          </AppText>
        </View>
        <ChipList items={visit.reasons.map(names.reason)} />
        {visit.notes ? (
          <AppText variant="caption" tone="secondary" numberOfLines={2}>
            {visit.notes}
          </AppText>
        ) : null}
      </View>
      <Icon name="chevron_right" size={20} color={colors.textMuted} />
    </Pressable>
  );
}

function AppointmentsTab({ patientId }: PatientTabProps): JSX.Element {
  const { t } = useTranslation();
  const fmt = useFormatters();
  const names = useServiceNames();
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
        <Pressable
          key={appointment.id}
          accessibilityRole="button"
          accessibilityLabel={`${fmt.shortDate(appointment.start)} ${fmt.time(appointment.start)}, ${names.reasons(appointment.reasons)}`}
          onPress={() => openAppointment(appointment)}
          style={({ pressed }) => [styles.historyRow, index > 0 && styles.historySeparator, pressed && styles.historyPressed]}>
          <View style={styles.historyMain}>
            <AppText variant="bodyStrong">
              {fmt.shortDate(appointment.start)} · {fmt.time(appointment.start)}
            </AppText>
            <AppText variant="caption" tone="secondary" numberOfLines={1}>
              {names.reasons(appointment.reasons)}
            </AppText>
          </View>
          <Badge label={t(`status.${appointment.status}`)} tone={appointmentStatusTone[appointment.status]} />
        </Pressable>
      ))}
    </Card>
  );
}

function InvoicesTab({ patientId }: PatientTabProps): JSX.Element {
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
  historyPressed: { backgroundColor: colors.surfaceMuted },
  historyMain: { flex: 1, gap: spacing.xxs },
  visits: { gap: spacing.sm },
  visit: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderCurve: 'continuous',
    borderWidth: 1,
    borderColor: colors.border,
    borderLeftWidth: 4,
    borderLeftColor: colors.success,
  },
  visitPressed: { backgroundColor: colors.surfaceMuted },
  visitDate: {
    width: 64,
    alignSelf: 'flex-start',
    alignItems: 'center',
    paddingVertical: spacing.sm,
    borderRadius: radius.md,
    backgroundColor: colors.primarySoft,
  },
  visitBody: { flex: 1, gap: spacing.sm },
  footerActions: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, paddingTop: spacing.sm },
});
