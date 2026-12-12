import { zodResolver } from '@hookform/resolvers/zod';
import { useState, type JSX } from 'react';
import { Controller, get, useForm, useWatch, type FieldErrors } from 'react-hook-form';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import {
  AppText,
  Button,
  Card,
  DateField,
  Field,
  FormRow,
  FormTextField,
  ImageField,
  PhoneField,
  SaveBar,
  Screen,
  SectionCard,
  SegmentedControl,
  SwitchField,
  type SaveBarStatus,
} from '@/components';
import { useBreakpoint } from '@/hooks/use-breakpoint';
import { useSavePatient } from '@/hooks/use-patients';
import { errorMessageKey } from '@/lib/api';
import { toApiDate } from '@/lib/calendar/calendar';
import { useFormatters } from '@/lib/i18n/use-formatters';
import {
  createPatientSchema,
  PATIENT_SOURCES,
  PATIENT_STEPS,
  patientToFormValues,
  type PatientFormValues,
} from '@/lib/patients/patient-form';
import { applyServerErrors } from '@/lib/validation/apply-server-errors';
import { useValidationMessages } from '@/lib/validation/use-validation-messages';
import { toast } from '@/lib/toast/toast-center';
import { colors, layout, radius, spacing } from '@/theme';
import type { Patient, PatientInput } from '@/types/api';

type PatientFormProps = {
  /** The patient being edited; leave out to add one. */
  patient?: Patient;
  /** Called with the saved patient, after the success message has been set. */
  onSaved: (patient: Patient) => void;
};

const LAST_STEP = PATIENT_STEPS.length - 1;

/** Index of the first wizard step that contains a field with an error (0 if none). */
function firstStepWithError(errors: FieldErrors<PatientFormValues>): number {
  const index = PATIENT_STEPS.findIndex((fields) => fields.some((name) => get(errors, name) !== undefined));
  return Math.max(index, 0);
}

/**
 * Add/edit form. Wide screens show every section on one page; phones get a 3-step wizard
 * (Basic → Medical & emergency → Additional) so each screen stays short.
 */
export function PatientForm({ patient, onSaved }: PatientFormProps): JSX.Element {
  const { t } = useTranslation();
  const { dateFormat } = useFormatters();
  const { medium } = useBreakpoint();
  const messages = useValidationMessages();
  const save = useSavePatient();
  const [now] = useState(() => new Date());
  const [step, setStep] = useState(0);
  const [status, setStatus] = useState<SaveBarStatus | null>(null);

  const {
    control,
    handleSubmit,
    setError,
    setValue,
    trigger,
    formState: { isDirty },
  } = useForm<PatientFormValues, unknown, PatientInput>({
    resolver: zodResolver(createPatientSchema(messages, dateFormat)),
    defaultValues: patientToFormValues(patient, dateFormat),
    mode: 'onTouched',
  });
  const hasAllergies = useWatch({ control, name: 'allergies.has' });

  const submit = handleSubmit(
    async (input) => {
      setStatus(null);
      try {
        const saved = await save.mutateAsync({ id: patient?.id, input });
        toast.success(patient ? t('patients.updated') : t('patients.created'));
        onSaved(saved);
      } catch (error) {
        const fieldErrors = applyServerErrors(error, setError);
        const message = fieldErrors ? t('common.fixErrors') : `${t('patients.saveFailed')} ${t(errorMessageKey(error))}`;
        setStatus({ tone: 'danger', message });
        toast.error(message);
      }
    },
    (errors) => {
      if (!medium) setStep(firstStepWithError(errors));
      setStatus({ tone: 'danger', message: t('common.fixErrors') });
      toast.error(t('common.fixErrors'));
    },
  );

  async function next(): Promise<void> {
    // Validate this step's fields only; the rest of the form is not the user's problem yet.
    if (await trigger([...PATIENT_STEPS[step]!])) {
      setStatus(null);
      setStep(step + 1);
    } else {
      setStatus({ tone: 'danger', message: t('common.fixErrors') });
    }
  }

  const wizard = !medium;
  const today = toApiDate({ year: now.getFullYear(), month: now.getMonth(), day: now.getDate() });
  const onLastStep = !wizard || step === LAST_STEP;
  const show = (index: number): boolean => !wizard || step === index;
  const barStatus: SaveBarStatus | null =
    status ??
    (wizard
      ? { tone: 'muted', message: t('common.step', { current: step + 1, total: PATIENT_STEPS.length }) }
      : isDirty
        ? { tone: 'muted', message: t('common.unsavedChanges') }
        : null);

  return (
    <Screen
      maxWidth={layout.maxFormWidth}
      footer={
        <SaveBar
          saveLabel={onLastStep ? t('common.save') : t('common.next')}
          saveIcon={onLastStep ? 'check' : 'arrow_forward'}
          onSave={onLastStep ? submit : () => void next()}
          saving={save.isPending}
          disabled={onLastStep && !!patient && !isDirty}
          status={barStatus}
          secondary={
            wizard && step > 0 ? (
              <Button title={t('common.back')} icon="arrow_back" variant="outline" onPress={() => setStep(step - 1)} />
            ) : null
          }
        />
      }>
      {show(0) ? (
        <SectionCard title={t('patients.sectionBasic')} icon="person">
          <Controller
            control={control}
            name="photoUrl"
            render={({ field }) => (
              <ImageField
                value={field.value}
                onChange={field.onChange}
                hint={t('patients.photoHint')}
                emptyLabel={t('patients.noPhoto')}
                chooseLabel={t('patients.choosePhoto')}
                changeLabel={t('patients.changePhoto')}
                cameraLabel={t('patients.takePhoto')}
                errorLabel={t('patients.photoFailed')}
                icon="person"
                maxSize={400}
              />
            )}
          />
          <FormRow>
            <FormTextField control={control} name="firstName" label={t('patients.firstName')} required autoCapitalize="words" />
            <FormTextField control={control} name="lastName" label={t('patients.lastName')} required autoCapitalize="words" />
          </FormRow>
          <Controller
            control={control}
            name="gender"
            render={({ field }) => (
              <Field label={t('patients.gender')}>
                <SegmentedControl
                  accessibilityLabel={t('patients.gender')}
                  value={field.value}
                  onChange={field.onChange}
                  options={[
                    { value: '', label: t('patients.notSpecified') },
                    { value: 'female', label: t('patients.female') },
                    { value: 'male', label: t('patients.male') },
                    { value: 'other', label: t('patients.other') },
                  ]}
                />
              </Field>
            )}
          />
          <FormRow>
            <DateField control={control} name="birthDate" label={t('patients.birthDate')} icon="cake" min="1900-01-01" max={today} initial="1990-01-01" />
            <PhoneField control={control} name="phone" label={t('patients.phone')} required />
          </FormRow>
          <FormTextField
            control={control}
            name="email"
            label={t('patients.email')}
            icon="mail"
            keyboardType="email-address"
            autoCapitalize="none"
            autoComplete="email"
          />
          <FormRow>
            <FormTextField control={control} name="address" label={t('patients.address')} icon="location_on" autoComplete="street-address" />
            <FormTextField control={control} name="city" label={t('patients.city')} autoCapitalize="words" />
          </FormRow>
        </SectionCard>
      ) : null}

      {show(1) ? (
        <>
          <SectionCard title={t('patients.sectionMedical')} icon="medical_information">
            <Controller
              control={control}
              name="allergies.has"
              render={({ field }) => (
                <SwitchField
                  label={t('patients.hasAllergies')}
                  hint={t('patients.hasAllergiesHint')}
                  value={field.value}
                  onValueChange={field.onChange}
                />
              )}
            />
            {hasAllergies ? (
              <FormTextField control={control} name="allergies.details" label={t('patients.allergyDetails')} multiline />
            ) : null}
            <FormTextField
              control={control}
              name="medicalNotes"
              label={t('patients.medicalNotes')}
              placeholder={t('patients.medicalNotesPlaceholder')}
              multiline
            />
          </SectionCard>
          <SectionCard title={t('patients.emergencyContact')} icon="emergency">
            <FormRow>
              <FormTextField control={control} name="emergencyContact.name" label={t('patients.emergencyName')} autoCapitalize="words" />
              <PhoneField control={control} name="emergencyContact.phone" label={t('patients.emergencyPhone')} />
            </FormRow>
          </SectionCard>
        </>
      ) : null}

      {show(2) ? (
        <>
          <SectionCard title={t('patients.sectionAdditional')} icon="info">
            <FormRow>
              <FormTextField control={control} name="idNumber" label={t('patients.idNumber')} autoCapitalize="characters" />
              <FormTextField control={control} name="profession" label={t('patients.profession')} autoCapitalize="sentences" />
            </FormRow>
            <FormTextField control={control} name="source" label={t('patients.source')} autoCapitalize="sentences" />
            <View style={styles.chips}>
              {PATIENT_SOURCES.map((source) => (
                <Pressable
                  key={source}
                  accessibilityRole="button"
                  onPress={() => setValue('source', source, { shouldDirty: true, shouldValidate: true })}
                  style={({ pressed }) => [styles.chip, pressed && styles.chipPressed]}>
                  <AppText variant="label" tone="primary">
                    {source}
                  </AppText>
                </Pressable>
              ))}
            </View>
            <FormTextField control={control} name="notes" label={t('patients.notes')} multiline />
          </SectionCard>
          <Card>
            <Controller
              control={control}
              name="status"
              render={({ field }) => (
                <SwitchField
                  label={t('common.active')}
                  hint={t('patients.statusHint')}
                  value={field.value === 'active'}
                  onValueChange={(on) => field.onChange(on ? 'active' : 'inactive')}
                />
              )}
            />
          </Card>
        </>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  chip: {
    minHeight: 32,
    justifyContent: 'center',
    paddingHorizontal: spacing.ms,
    borderRadius: radius.full,
    backgroundColor: colors.primarySoft,
  },
  chipPressed: { backgroundColor: colors.primarySoftBorder },
});
