import { router } from 'expo-router';
import type { JSX } from 'react';
import { useTranslation } from 'react-i18next';

import { Button, Card, EmptyState, Screen } from '@/components';
import { useAppointment } from '@/hooks/use-appointments';
import { useClinic } from '@/hooks/use-clinic';
import { useInvoice } from '@/hooks/use-invoices';
import { usePatient } from '@/hooks/use-patients';
import { useServices } from '@/hooks/use-services';
import { errorMessageKey, NotFoundError } from '@/lib/api';
import { dayKey } from '@/lib/appointments/schedule';
import { useFormatters } from '@/lib/i18n/use-formatters';
import { duplicateFormValues, invoiceToFormValues, linesFromReasons, newInvoiceFormValues } from '@/lib/invoices/invoice-form';
import { layout } from '@/theme';
import type { Invoice, PatientSummary } from '@/types/api';

import { ErrorScreen, LoadingScreen } from '../loading-screen';
import { InvoiceForm } from './invoice-form';

/** Used until the clinic profile loads its own (it always does before the form opens). */
const FALLBACK_VALIDITY_DAYS = 30;

type NewInvoiceScreenProps = {
  /** Start for this patient (from the patient page). */
  patientId?: string;
  /** Start from this visit: its patient, and a line for each price-list treatment booked. */
  appointmentId?: string;
  /** Start as a copy of this invoice ("Duplicate"). */
  fromInvoiceId?: string;
};

/** `/invoices/new`: blank, for a patient, from an appointment, or as a copy. */
export function NewInvoiceScreen({ patientId, appointmentId, fromInvoiceId }: NewInvoiceScreenProps): JSX.Element {
  const { t } = useTranslation();
  const fmt = useFormatters();
  const clinic = useClinic();
  const services = useServices();
  const patient = usePatient(patientId ?? '');
  const appointment = useAppointment(appointmentId ?? '');
  const source = useInvoice(fromInvoiceId ?? '');

  const waiting =
    clinic.isPending ||
    (patientId !== undefined && patient.isPending) ||
    (appointmentId !== undefined && (appointment.isPending || services.isPending)) ||
    (fromInvoiceId !== undefined && source.isPending);
  if (waiting) return <LoadingScreen />;

  const today = dayKey(new Date());
  const validityDays = clinic.data?.invoice.validityDays ?? FALLBACK_VALIDITY_DAYS;
  const currency = clinic.data?.defaultCurrency ?? 'ALL';
  const base = { dateFormat: fmt.dateFormat, today, validityDays, language: fmt.language };

  if (fromInvoiceId !== undefined && source.data) {
    return (
      <InvoiceForm
        defaultValues={duplicateFormValues(source.data, base)}
        validityDays={validityDays}
        notice={t('invoices.copyOf', { number: source.data.number })}
        // A duplicate of a duplicate belongs to the same original.
        duplicateOf={source.data.duplicateOf ?? source.data.id}
        onSaved={openSaved}
      />
    );
  }
  if (appointmentId !== undefined && appointment.data) {
    const a = appointment.data;
    const visitPatient: PatientSummary = a.patient;
    return (
      <InvoiceForm
        defaultValues={newInvoiceFormValues({
          ...base,
          currency,
          patient: visitPatient,
          lines: linesFromReasons(a.reasons, services.data ?? [], currency, fmt.language),
        })}
        validityDays={validityDays}
        notice={t('invoices.fromAppointment', { date: fmt.shortDate(a.start) })}
        appointmentId={a.id}
        onSaved={openSaved}
      />
    );
  }
  // A patient, appointment or invoice that cannot be loaded just leaves that part empty.
  return (
    <InvoiceForm
      defaultValues={newInvoiceFormValues({ ...base, currency, patient: patientId ? (patient.data ?? null) : null })}
      validityDays={validityDays}
      onSaved={openSaved}
    />
  );
}

function openSaved(saved: Invoice): void {
  router.replace({ pathname: '/invoices/[id]', params: { id: saved.id } });
}

function onEdited(saved: Invoice): void {
  if (router.canGoBack()) router.back();
  else openSaved(saved);
}

type EditInvoiceScreenProps = { id: string };

/** `/invoices/[id]/edit` */
export function EditInvoiceScreen({ id }: EditInvoiceScreenProps): JSX.Element {
  const { t } = useTranslation();
  const { dateFormat, language } = useFormatters();
  const clinic = useClinic();
  const invoice = useInvoice(id);

  if (invoice.data && !clinic.isPending) {
    return (
      <InvoiceForm
        key={invoice.data.updatedAt}
        editing={invoice.data}
        defaultValues={invoiceToFormValues(invoice.data, dateFormat, language)}
        validityDays={clinic.data?.invoice.validityDays ?? FALLBACK_VALIDITY_DAYS}
        onSaved={onEdited}
      />
    );
  }
  if (invoice.isPending || clinic.isPending) return <LoadingScreen />;
  if (invoice.error instanceof NotFoundError) return <InvoiceNotFound />;
  return (
    <ErrorScreen
      title={t('common.errorTitle')}
      message={t(errorMessageKey(invoice.error))}
      retryLabel={t('common.retry')}
      onRetry={() => void invoice.refetch()}
    />
  );
}

export function InvoiceNotFound(): JSX.Element {
  const { t } = useTranslation();
  return (
    <Screen maxWidth={layout.maxFormWidth}>
      <Card>
        <EmptyState
          icon="receipt_long"
          title={t('invoices.notFound')}
          action={<Button title={t('common.back')} icon="arrow_back" onPress={() => router.replace('/invoices')} />}
        />
      </Card>
    </Screen>
  );
}
