import { zodResolver } from '@hookform/resolvers/zod';
import { useState, type JSX } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import {
  AppText,
  ChipsInput,
  DateField,
  FormRow,
  FormTextField,
  InfoBanner,
  PhoneField,
  SaveBar,
  Screen,
  SectionCard,
  SegmentedControl,
  TimeField,
  type SaveBarStatus,
} from '@/components';
import { useAppointments, useSaveAppointment } from '@/hooks/use-appointments';
import { useServiceNames } from '@/hooks/use-service-names';
import { useServices } from '@/hooks/use-services';
import { errorMessageKey } from '@/lib/api';
import { createAppointmentSchema, toIso, type AppointmentFormOutput, type AppointmentFormValues } from '@/lib/appointments/appointment-form';
import { addReason, reasonFromText, sameReason } from '@/lib/appointments/reasons';
import { findOverlaps, formatClock, parseClock } from '@/lib/appointments/schedule';
import { isClock } from '@/lib/calendar/clock';
import { parseDateInput } from '@/lib/i18n/date-input';
import { useFormatters } from '@/lib/i18n/use-formatters';
import { fullName } from '@/lib/patients/patient-utils';
import { toast } from '@/lib/toast/toast-center';
import { useValidationMessages } from '@/lib/validation/use-validation-messages';
import { colors, layout, radius, spacing } from '@/theme';
import type { Appointment, AppointmentReason } from '@/types/api';

import { PatientPicker } from '../patients/patient-picker';
import { StatusChips } from './status-chips';

const DURATIONS = [15, 30, 45, 60, 90] as const;
const MAX_REASON_SUGGESTIONS = 8;

type AppointmentFormProps = {
  /** The appointment being edited; leave out to book one. */
  appointmentId?: string;
  defaultValues: AppointmentFormValues;
  onSaved: (appointment: Appointment) => void;
};

/** Book or edit an appointment: who (existing or new patient), when, why. Warns about double bookings. */
export function AppointmentForm({ appointmentId, defaultValues, onSaved }: AppointmentFormProps): JSX.Element {
  const { t } = useTranslation();
  const fmt = useFormatters();
  const messages = useValidationMessages();
  const save = useSaveAppointment();
  const services = useServices();
  const names = useServiceNames();
  const [status, setStatus] = useState<SaveBarStatus | null>(null);
  const editing = appointmentId !== undefined;

  const {
    control,
    handleSubmit,
    setValue,
    getValues,
    formState: { isDirty },
  } = useForm<AppointmentFormValues, unknown, AppointmentFormOutput>({
    resolver: zodResolver(createAppointmentSchema(messages, fmt.dateFormat)),
    defaultValues,
    mode: 'onTouched',
  });
  const [patientMode, date, startTime, endTime] = useWatch({ control, name: ['patientMode', 'date', 'startTime', 'endTime'] });

  // The day's bookings, for the double-booking warning.
  const apiDate = parseDateInput(date, fmt.dateFormat);
  const dayRange = apiDate ? { from: new Date(toIso(apiDate, '00:00')), to: new Date(toIso(apiDate, '23:59')) } : null;
  const day = useAppointments(dayRange);
  const clash =
    apiDate && isClock(startTime) && isClock(endTime) && endTime > startTime
      ? findOverlaps(day.data ?? [], toIso(apiDate, startTime), toIso(apiDate, endTime), appointmentId)
      : [];

  const length = isClock(startTime) && isClock(endTime) ? parseClock(endTime) - parseClock(startTime) : null;
  const activeServices = (services.data ?? []).filter((s) => s.active);

  /** Moving the start keeps the length, so the end follows. */
  function followStart(next: string, previous: string): void {
    const end = getValues('endTime');
    if (!isClock(next) || !isClock(previous) || !isClock(end)) return;
    const minutes = parseClock(end) - parseClock(previous);
    if (minutes > 0) setValue('endTime', formatClock(parseClock(next) + minutes), { shouldDirty: true, shouldValidate: true });
  }

  const submit = handleSubmit(
    async (value) => {
      setStatus(null);
      try {
        const saved = await save.mutateAsync({ id: appointmentId, value });
        toast.success(
          editing ? t('appointments.updated') : value.patient.kind === 'new' ? t('appointments.createdWithPatient') : t('appointments.created'),
        );
        onSaved(saved);
      } catch (error) {
        const message = `${t('appointments.saveFailed')} ${t(errorMessageKey(error))}`;
        setStatus({ tone: 'danger', message });
        toast.error(message);
      }
    },
    () => {
      setStatus({ tone: 'danger', message: t('common.fixErrors') });
      toast.error(t('common.fixErrors'));
    },
  );

  return (
    <Screen
      maxWidth={layout.maxFormWidth}
      footer={
        <SaveBar
          saveLabel={t('common.save')}
          onSave={submit}
          saving={save.isPending}
          disabled={editing && !isDirty}
          status={status ?? (isDirty ? { tone: 'muted', message: t('common.unsavedChanges') } : null)}
        />
      }>
      <SectionCard title={t('appointments.sectionPatient')} icon="person">
        {editing ? null : (
          <Controller
            control={control}
            name="patientMode"
            render={({ field }) => (
              <SegmentedControl
                accessibilityLabel={t('appointments.sectionPatient')}
                value={field.value}
                onChange={field.onChange}
                options={[
                  { value: 'existing', label: t('appointments.existingPatient') },
                  { value: 'new', label: t('appointments.newPatient') },
                ]}
              />
            )}
          />
        )}
        {patientMode === 'existing' ? (
          <Controller
            control={control}
            name="patient"
            render={({ field, fieldState }) => (
              <PatientPicker
                label={t('appointments.sectionPatient')}
                required
                value={field.value}
                onChange={(patient) => {
                  field.onChange(patient);
                  field.onBlur();
                }}
                error={fieldState.error?.message}
              />
            )}
          />
        ) : (
          <>
            <AppText variant="caption" tone="muted">
              {t('appointments.newPatientHint')}
            </AppText>
            <FormRow>
              <FormTextField control={control} name="newPatient.firstName" label={t('patients.firstName')} required autoCapitalize="words" />
              <FormTextField control={control} name="newPatient.lastName" label={t('patients.lastName')} required autoCapitalize="words" />
            </FormRow>
            <PhoneField control={control} name="newPatient.phone" label={t('patients.phone')} required />
          </>
        )}
      </SectionCard>

      <SectionCard title={t('appointments.sectionWhen')} icon="schedule">
        <DateField control={control} name="date" label={t('appointments.date')} required icon="event" min="2000-01-01" max="2099-12-31" initial={apiDate ?? defaultValues.date} />
        <FormRow>
          <View style={styles.flex}>
            <TimeField control={control} name="startTime" label={t('appointments.start')} required icon="schedule" onValueChange={followStart} />
          </View>
          <View style={styles.flex}>
            <TimeField control={control} name="endTime" label={t('appointments.end')} required icon="schedule" />
          </View>
        </FormRow>
        <View style={styles.chips} accessibilityLabel={t('appointments.durationLabel')}>
          {DURATIONS.map((minutes) => (
            <Chip
              key={minutes}
              label={t('appointments.duration', { minutes })}
              selected={length === minutes}
              onPress={() => {
                if (isClock(startTime)) {
                  setValue('endTime', formatClock(parseClock(startTime) + minutes), { shouldDirty: true, shouldValidate: true });
                }
              }}
            />
          ))}
        </View>
        {clash.length > 0 ? (
          <InfoBanner
            tone="warning"
            title={t('appointments.overlapTitle')}
            message={[
              ...clash.map((a) =>
                t('appointments.overlapItem', { time: `${fmt.time(a.start)}–${fmt.time(a.end)}`, name: fullName(a.patient) }),
              ),
              t('appointments.overlapHint'),
            ].join('\n')}
          />
        ) : null}
      </SectionCard>

      <SectionCard title={t('appointments.sectionDetails')} icon="stethoscope">
        <Controller
          control={control}
          name="reasons"
          render={({ field, fieldState }) => {
            const put = (next: AppointmentReason[]): void => {
              field.onChange(next);
              field.onBlur(); // validate now, so "required" clears as soon as a reason is added
            };
            const suggestions = activeServices
              .filter((s) => !field.value.some((r) => sameReason(r, { serviceId: s.id, label: '' })))
              .map((s) => ({ key: s.id, label: names.service(s) }))
              .slice(0, MAX_REASON_SUGGESTIONS);
            return (
              <ChipsInput
                label={t('appointments.reason')}
                required
                hint={t('appointments.reasonHint')}
                placeholder={t('appointments.reasonPlaceholder')}
                error={fieldState.error?.message}
                items={field.value.map(names.reason)}
                onAdd={(text) => put(addReason(getValues('reasons'), reasonFromText(text, services.data ?? [], fmt.language)))}
                onRemove={(index) => put(getValues('reasons').filter((_, i) => i !== index))}
                suggestions={suggestions}
                onPickSuggestion={(id) => {
                  const service = activeServices.find((s) => s.id === id);
                  if (service) put(addReason(getValues('reasons'), { serviceId: id, label: names.service(service) }));
                }}
              />
            );
          }}
        />
        <FormTextField control={control} name="notes" label={t('appointments.notes')} multiline />
        <Controller
          control={control}
          name="status"
          render={({ field }) => (
            <View style={styles.statusField}>
              <AppText variant="label" tone="secondary">
                {t('appointments.status')}
              </AppText>
              <StatusChips label={t('appointments.status')} value={field.value} onChange={field.onChange} />
            </View>
          )}
        />
      </SectionCard>
    </Screen>
  );
}

type ChipProps = { label: string; selected: boolean; onPress: () => void };

function Chip({ label, selected, onPress }: ChipProps): JSX.Element {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={({ pressed }) => [styles.chip, selected && styles.chipSelected, pressed && styles.chipPressed]}>
      <AppText variant="label" tone="primary">
        {label}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  chip: {
    minHeight: 32,
    justifyContent: 'center',
    paddingHorizontal: spacing.ms,
    borderRadius: radius.full,
    backgroundColor: colors.primarySoft,
    borderWidth: 1,
    borderColor: colors.primarySoft,
  },
  chipSelected: { borderColor: colors.primary },
  chipPressed: { backgroundColor: colors.primarySoftBorder },
  statusField: { gap: spacing.sm },
});
