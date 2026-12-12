import { router } from 'expo-router';
import type { JSX } from 'react';
import { useTranslation } from 'react-i18next';

import { Button, Card, EmptyState, Screen } from '@/components';
import { useAppointment } from '@/hooks/use-appointments';
import { useClinic } from '@/hooks/use-clinic';
import { usePatient } from '@/hooks/use-patients';
import { errorMessageKey, NotFoundError } from '@/lib/api';
import { appointmentToFormValues } from '@/lib/appointments/appointment-form';
import { dayKey, formatClock } from '@/lib/appointments/schedule';
import { useFormatters } from '@/lib/i18n/use-formatters';
import { layout } from '@/theme';
import type { Appointment } from '@/types/api';

import { ErrorScreen, LoadingScreen } from '../loading-screen';
import { AppointmentForm } from './appointment-form';

const FALLBACK_MINUTES = 30;

/** The next quarter hour from now, as `HH:MM`. */
function nextQuarter(now: Date): string {
  return formatClock(Math.ceil((now.getHours() * 60 + now.getMinutes() + 1) / 15) * 15);
}

type NewAppointmentScreenProps = {
  /** `yyyy-MM-dd`; today when left out. */
  date?: string;
  /** `HH:MM`; the clinic's opening time on another day, the next quarter hour today. */
  time?: string;
  patientId?: string;
};

/** `/appointments/new`: opened from the calendar (a day and time), a patient page, or the dashboard. */
export function NewAppointmentScreen({ date, time, patientId }: NewAppointmentScreenProps): JSX.Element {
  const { dateFormat } = useFormatters();
  const clinic = useClinic();
  const patient = usePatient(patientId ?? '');
  const waitingForPatient = patientId !== undefined && patient.isPending;
  if (clinic.isPending || waitingForPatient) return <LoadingScreen />;

  const today = dayKey(new Date());
  const day = date ?? today;
  const start = time ?? (day === today ? nextQuarter(new Date()) : (clinic.data?.workingHours.start ?? '09:00'));
  const defaults = appointmentToFormValues(undefined, {
    dateFormat,
    date: day,
    time: start,
    durationMinutes: clinic.data?.defaultAppointmentMinutes ?? FALLBACK_MINUTES,
    patient: patientId ? (patient.data ?? null) : null,
  });
  return (
    <AppointmentForm
      defaultValues={defaults}
      onSaved={(saved) => router.replace({ pathname: '/appointments/[id]', params: { id: saved.id } })}
    />
  );
}

function onEdited(saved: Appointment): void {
  if (router.canGoBack()) router.back();
  else router.replace({ pathname: '/appointments/[id]', params: { id: saved.id } });
}

type EditAppointmentScreenProps = { id: string };

/** `/appointments/[id]/edit` */
export function EditAppointmentScreen({ id }: EditAppointmentScreenProps): JSX.Element {
  const { t } = useTranslation();
  const { dateFormat } = useFormatters();
  const appointment = useAppointment(id);

  if (appointment.data) {
    const defaults = appointmentToFormValues(appointment.data, { dateFormat, date: '', time: '', durationMinutes: 0 });
    return <AppointmentForm key={appointment.data.updatedAt} appointmentId={id} defaultValues={defaults} onSaved={onEdited} />;
  }
  if (appointment.isPending) return <LoadingScreen />;
  if (appointment.error instanceof NotFoundError) {
    return (
      <Screen maxWidth={layout.maxFormWidth}>
        <Card>
          <EmptyState
            icon="event_busy"
            title={t('appointments.notFound')}
            action={<Button title={t('common.back')} icon="arrow_back" onPress={() => router.replace('/appointments')} />}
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
