import { zodResolver } from '@hookform/resolvers/zod';
import { useState, type JSX } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';

import {
  Field,
  FormRow,
  FormTextField,
  ImageField,
  PhoneField,
  SaveBar,
  Screen,
  SectionCard,
  SegmentedControl,
  TimeField,
  type SaveBarStatus,
} from '@/components';
import { useSaveClinic } from '@/hooks/use-clinic';
import { errorMessageKey } from '@/lib/api';
import { clinicToFormValues, createClinicSchema, defaultDisplayName, type ClinicFormValues } from '@/lib/clinic/clinic-form';
import { formatInvoiceNumber } from '@/lib/clinic/invoice-number';
import { useFormatters } from '@/lib/i18n/use-formatters';
import { applyServerErrors } from '@/lib/validation/apply-server-errors';
import { useValidationMessages } from '@/lib/validation/use-validation-messages';
import { toast } from '@/lib/toast/toast-center';
import { layout } from '@/theme';
import { CURRENCIES, type Clinic, type ClinicInput } from '@/types/api';

type ClinicFormProps = { clinic: Clinic };

/** One page of section cards on every screen size; a pinned save bar keeps Save in reach. */
export function ClinicForm({ clinic }: ClinicFormProps): JSX.Element {
  const { t } = useTranslation();
  const fmt = useFormatters();
  const messages = useValidationMessages();
  const save = useSaveClinic();
  const [status, setStatus] = useState<SaveBarStatus | null>(null);

  const {
    control,
    handleSubmit,
    reset,
    setError,
    formState: { isDirty },
  } = useForm<ClinicFormValues, unknown, ClinicInput>({
    resolver: zodResolver(createClinicSchema(messages)),
    defaultValues: clinicToFormValues(clinic),
    mode: 'onTouched',
  });

  const [firstName, lastName, prefix, nextNumber] = useWatch({
    control,
    name: ['dentist.firstName', 'dentist.lastName', 'invoice.prefix', 'invoice.nextNumber'],
  });
  const invoiceExample = formatInvoiceNumber(
    prefix.trim() || clinic.invoice.prefix,
    new Date().getFullYear(),
    Number.parseInt(nextNumber, 10) || clinic.invoice.nextNumber,
  );

  const onSave = handleSubmit(
    async (input) => {
      setStatus(null);
      try {
        const saved = await save.mutateAsync(input);
        reset(clinicToFormValues(saved));
        toast.success(t('clinic.saved'));
      } catch (error) {
        const message = applyServerErrors(error, setError)
          ? t('common.fixErrors')
          : `${t('clinic.saveFailed')} ${t(errorMessageKey(error))}`;
        setStatus({ tone: 'danger', message });
        toast.error(message);
      }
    },
    () => {
      setStatus({ tone: 'danger', message: t('common.fixErrors') });
      toast.error(t('common.fixErrors'));
    },
  );

  const barStatus: SaveBarStatus =
    status?.tone === 'danger'
      ? status
      : isDirty
        ? { tone: 'muted', message: t('common.unsavedChanges') }
        : (status ?? { tone: 'muted', message: t('clinic.lastSaved', { date: fmt.shortDate(clinic.updatedAt) }) });

  return (
    <Screen
      maxWidth={layout.maxFormWidth}
      footer={
        <SaveBar
          saveLabel={t('common.saveChanges')}
          onSave={onSave}
          saving={save.isPending}
          disabled={!isDirty}
          status={barStatus}
        />
      }>
      <SectionCard title={t('clinic.sectionDetails')} icon="apartment">
        <FormTextField control={control} name="name" label={t('clinic.name')} required autoCapitalize="words" />
        <FormRow>
          <PhoneField control={control} name="phone" label={t('clinic.phone')} required />
          <FormTextField
            control={control}
            name="email"
            label={t('clinic.email')}
            icon="mail"
            keyboardType="email-address"
            autoCapitalize="none"
            autoComplete="email"
          />
        </FormRow>
        <FormTextField control={control} name="address" label={t('clinic.address')} icon="location_on" autoComplete="street-address" />
        <FormRow>
          <FormTextField control={control} name="city" label={t('clinic.city')} autoCapitalize="words" />
          <FormTextField control={control} name="country" label={t('clinic.country')} required autoCapitalize="words" />
        </FormRow>
        <FormTextField control={control} name="taxId" label={t('clinic.taxId')} autoCapitalize="characters" />
      </SectionCard>

      <SectionCard title={t('clinic.sectionLogo')} icon="image">
        <Controller
          control={control}
          name="logoUrl"
          render={({ field }) => (
            <ImageField
              value={field.value}
              onChange={field.onChange}
              hint={t('clinic.logoHint')}
              emptyLabel={t('clinic.noLogo')}
              chooseLabel={t('clinic.chooseLogo')}
              changeLabel={t('clinic.changeLogo')}
              errorLabel={t('clinic.logoFailed')}
              icon="dentistry"
              format="png"
            />
          )}
        />
      </SectionCard>

      <SectionCard title={t('clinic.sectionDentist')} icon="stethoscope">
        <FormRow>
          <FormTextField control={control} name="dentist.firstName" label={t('clinic.firstName')} required autoCapitalize="words" />
          <FormTextField control={control} name="dentist.lastName" label={t('clinic.lastName')} required autoCapitalize="words" />
        </FormRow>
        <FormTextField
          control={control}
          name="dentist.displayName"
          label={t('clinic.displayName')}
          hint={t('clinic.displayNameHint', { example: defaultDisplayName(firstName, lastName) })}
          placeholder={defaultDisplayName(firstName, lastName)}
        />
        <FormRow>
          <FormTextField control={control} name="dentist.degree" label={t('clinic.degree')} />
          <FormTextField control={control} name="dentist.licenseNo" label={t('clinic.licenseNo')} autoCapitalize="characters" />
        </FormRow>
        <Controller
          control={control}
          name="dentist.signatureUrl"
          render={({ field }) => (
            <Field label={t('clinic.sectionSignature')}>
            <ImageField
              value={field.value}
              onChange={field.onChange}
              hint={t('clinic.signatureHint')}
              emptyLabel={t('clinic.noSignature')}
              chooseLabel={t('clinic.chooseSignature')}
              changeLabel={t('clinic.changeSignature')}
              errorLabel={t('clinic.signatureFailed')}
              icon="signature"
              aspect={null}
              maxSize={600}
              format="png"
            />
            </Field>
          )}
        />
      </SectionCard>

      <SectionCard title={t('clinic.sectionSchedule')} icon="schedule">
        <FormTextField
          control={control}
          name="defaultAppointmentMinutes"
          label={t('clinic.appointmentMinutes')}
          hint={t('clinic.appointmentMinutesHint')}
          required
          keyboardType="number-pad"
        />
        <FormRow>
          <TimeField control={control} name="workingHours.start" label={t('clinic.opensAt')} required placeholder="08:00" icon="schedule" />
          <TimeField control={control} name="workingHours.end" label={t('clinic.closesAt')} required placeholder="20:00" icon="schedule" />
        </FormRow>
      </SectionCard>

      <SectionCard title={t('clinic.sectionInvoice')} icon="receipt_long">
        <Controller
          control={control}
          name="defaultCurrency"
          render={({ field }) => (
            <Field label={t('clinic.defaultCurrency')} hint={t('clinic.defaultCurrencyHint')}>
              <SegmentedControl
                accessibilityLabel={t('clinic.defaultCurrency')}
                options={CURRENCIES.map((currency) => ({ value: currency, label: currency }))}
                value={field.value}
                onChange={field.onChange}
              />
            </Field>
          )}
        />
        <FormRow>
          <FormTextField
            control={control}
            name="invoice.prefix"
            label={t('clinic.invoicePrefix')}
            hint={t('clinic.invoicePrefixHint', { example: invoiceExample })}
            required
            autoCapitalize="characters"
          />
          <FormTextField
            control={control}
            name="invoice.nextNumber"
            label={t('clinic.nextNumber')}
            hint={t('clinic.nextNumberHint')}
            required
            keyboardType="number-pad"
          />
        </FormRow>
        <FormTextField control={control} name="invoice.validityDays" label={t('clinic.validityDays')} required keyboardType="number-pad" />
        <FormTextField
          control={control}
          name="invoice.bankDetails"
          label={t('clinic.bankDetails')}
          placeholder={t('clinic.bankDetailsPlaceholder')}
          multiline
        />
        <FormTextField control={control} name="invoice.footerNote" label={t('clinic.footerNote')} multiline />
      </SectionCard>
    </Screen>
  );
}
