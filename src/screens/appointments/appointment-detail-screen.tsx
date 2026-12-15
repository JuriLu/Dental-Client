import { router } from 'expo-router';
import type { JSX } from 'react';
import { Linking, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { AppText, Avatar, Button, Card, ChipList, EmptyState, InfoBanner, Screen, SectionCard } from '@/components';
import { useAppointment, useDeleteAppointment, useSetAppointmentStatus } from '@/hooks/use-appointments';
import { useAppointmentInvoice } from '@/hooks/use-invoices';
import { useServiceNames } from '@/hooks/use-service-names';
import { errorMessageKey, NotFoundError } from '@/lib/api';
import { confirmAsync } from '@/lib/confirm';
import { useFormatters } from '@/lib/i18n/use-formatters';
import { fullName, phoneUrl, smsUrl, whatsappUrl } from '@/lib/patients/patient-utils';
import { toast } from '@/lib/toast/toast-center';
import { layout, spacing } from '@/theme';
import type { AppointmentStatus, AppointmentWithPatient } from '@/types/api';

import { ErrorScreen, LoadingScreen } from '../loading-screen';
import { StatusChips } from './status-chips';

function backToCalendar(): void {
  if (router.canGoBack()) router.back();
  else router.replace('/appointments');
}

type AppointmentDetailScreenProps = { id: string };

/** `/appointments/[id]`: who, when, why; status in one tap; reach the patient. */
export function AppointmentDetailScreen({ id }: AppointmentDetailScreenProps): JSX.Element {
  const { t } = useTranslation();
  const appointment = useAppointment(id);

  if (appointment.data) return <AppointmentDetail appointment={appointment.data} />;
  if (appointment.isPending) return <LoadingScreen />;
  if (appointment.error instanceof NotFoundError) {
    return (
      <Screen maxWidth={layout.maxFormWidth}>
        <Card>
          <EmptyState
            icon="event_busy"
            title={t('appointments.notFound')}
            action={<Button title={t('common.back')} icon="arrow_back" onPress={backToCalendar} />}
          />
        </Card>
      </Screen>
    );
  }
  return (
    <ErrorScreen
      title={t('common.errorTitle')}
      message={t(errorMessageKey(appointment.error))}
      retryLabel={t('common.retry')}
      onRetry={() => void appointment.refetch()}
    />
  );
}

type AppointmentDetailProps = { appointment: AppointmentWithPatient };

function AppointmentDetail({ appointment: a }: AppointmentDetailProps): JSX.Element {
  const { t } = useTranslation();
  const fmt = useFormatters();
  const setStatus = useSetAppointmentStatus();
  const remove = useDeleteAppointment();
  const names = useServiceNames();
  const proforma = useAppointmentInvoice(a.id);
  const proformaId = proforma.data?.id;
  const name = fullName(a.patient);
  const minutes = Math.round((Date.parse(a.end) - Date.parse(a.start)) / 60_000);

  function changeStatus(status: AppointmentStatus): void {
    setStatus.mutate(
      { id: a.id, status },
      {
        onSuccess: () => toast.success(t('appointments.statusChanged', { status: t(`status.${status}`) })),
        onError: (error) => toast.error(`${t('appointments.statusFailed')} ${t(errorMessageKey(error))}`),
      },
    );
  }

  async function open(url: string): Promise<void> {
    try {
      await Linking.openURL(url);
    } catch {
      toast.error(t('patients.contactFailed'));
    }
  }

  async function onDelete(): Promise<void> {
    const question = t('appointments.deleteConfirm', { name, date: `${fmt.shortDate(a.start)} ${fmt.time(a.start)}` });
    if (!(await confirmAsync(question, t('common.delete')))) return;
    try {
      await remove.mutateAsync({ id: a.id, patientId: a.patientId });
      toast.success(t('appointments.deleted'));
      backToCalendar();
    } catch (error) {
      toast.error(`${t('appointments.deleteFailed')} ${t(errorMessageKey(error))}`);
    }
  }

  return (
    <Screen maxWidth={layout.maxFormWidth}>
      <Card style={styles.header}>
        <View style={styles.patient}>
          <Avatar name={name} photoUrl={a.patient.photoUrl} size={56} />
          <View style={styles.patientText}>
            <AppText variant="title" accessibilityRole="header" numberOfLines={2}>
              {name}
            </AppText>
            <AppText tone="secondary">
              {a.patient.code} · {a.patient.phone}
            </AppText>
          </View>
        </View>
        {a.patient.allergies.has ? (
          <InfoBanner
            tone="danger"
            message={
              a.patient.allergies.details
                ? t('patients.allergyAlert', { details: a.patient.allergies.details })
                : t('patients.allergyAlertNoDetails')
            }
          />
        ) : null}
        <View style={styles.actions}>
          <Button title={t('patients.call')} icon="call" onPress={() => void open(phoneUrl(a.patient.phone))} />
          <Button title={t('patients.sms')} icon="sms" variant="secondary" onPress={() => void open(smsUrl(a.patient.phone))} />
          <Button title={t('patients.whatsapp')} icon="chat" variant="secondary" onPress={() => void open(whatsappUrl(a.patient.phone))} />
          <Button
            title={t('appointments.openPatient')}
            icon="person"
            variant="outline"
            onPress={() => router.push({ pathname: '/patients/[id]', params: { id: a.patientId } }, { withAnchor: true })}
          />
          {proformaId ? (
            <Button
              title={t('invoices.openProforma')}
              icon="receipt_long"
              size="sm"
              glow
              onPress={() => router.push({ pathname: '/invoices/[id]', params: { id: proformaId } }, { withAnchor: true })}
            />
          ) : a.status === 'completed' && !proforma.isPending ? (
            // Not before we know there is none: it would flash up and then turn into "Open".
            <Button
              title={t('patients.newProforma')}
              icon="receipt_long"
              size="sm"
              glow
              onPress={() => router.push({ pathname: '/invoices/new', params: { appointmentId: a.id } }, { withAnchor: true })}
            />
          ) : null}
        </View>
      </Card>

      <SectionCard title={t('appointments.when')} icon="schedule">
        <AppText variant="headline">{fmt.date(a.start, 'EEEE d MMMM yyyy')}</AppText>
        <AppText tone="secondary">
          {fmt.time(a.start)}–{fmt.time(a.end)} · {t('appointments.duration', { minutes })}
        </AppText>
      </SectionCard>

      <SectionCard title={t('appointments.sectionDetails')} icon="stethoscope">
        <ChipList items={a.reasons.map(names.reason)} />
        {a.notes ? <AppText tone="secondary">{a.notes}</AppText> : null}
      </SectionCard>

      <SectionCard title={t('appointments.status')} icon="flag">
        <StatusChips
          label={t('appointments.status')}
          value={a.status}
          pending={setStatus.isPending ? setStatus.variables.status : null}
          onChange={changeStatus}
        />
      </SectionCard>

      <View style={styles.footer}>
        <Button
          title={t('common.edit')}
          icon="edit"
          variant="outline"
          onPress={() => router.push({ pathname: '/appointments/[id]/edit', params: { id: a.id } })}
        />
        <Button title={t('common.delete')} icon="delete" variant="danger" loading={remove.isPending} onPress={() => void onDelete()} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { gap: spacing.md },
  patient: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  patientText: { flex: 1, gap: spacing.xxs },
  actions: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: spacing.sm },
  footer: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
});
