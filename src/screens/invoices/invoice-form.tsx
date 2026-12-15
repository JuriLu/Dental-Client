import { zodResolver } from '@hookform/resolvers/zod';
import { useState, type JSX } from 'react';
import { Controller, useFieldArray, useForm, useWatch, type Control } from 'react-hook-form';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import {
  AppText,
  Button,
  Checkbox,
  DateField,
  FormRow,
  FormTextField,
  IconButton,
  InfoBanner,
  SaveBar,
  Screen,
  SectionCard,
  SegmentedControl,
  TextField,
  type SaveBarStatus,
} from '@/components';
import { useSaveInvoice } from '@/hooks/use-invoices';
import { useServices } from '@/hooks/use-services';
import { errorMessageKey } from '@/lib/api';
import { dayKey } from '@/lib/appointments/schedule';
import { formatDateInput, parseDateInput } from '@/lib/i18n/date-input';
import { useFormatters } from '@/lib/i18n/use-formatters';
import {
  addDaysToApiDate,
  createInvoiceSchema,
  discountSource,
  formTotals,
  freeLine,
  lineAmounts,
  renameLines,
  repriceLines,
  serviceLine,
  unitDiscount,
  wholePercent,
  type InvoiceFormValues,
} from '@/lib/invoices/invoice-form';
import { lineTotal } from '@/lib/invoices/invoice-totals';
import { SETTABLE_INVOICE_STATUSES } from '@/lib/invoices/invoice-status';
import { parseTeeth } from '@/lib/teeth/tooth';
import { toast } from '@/lib/toast/toast-center';
import { numberToText } from '@/lib/validation/fields';
import { useValidationMessages } from '@/lib/validation/use-validation-messages';
import { colors, layout, radius, spacing } from '@/theme';
import { CURRENCIES, type Currency, type Invoice, type InvoiceInput, type Language } from '@/types/api';

import { PatientPicker } from '../patients/patient-picker';
import { LanguageSelect } from './language-select';
import { ServicePicker } from './service-picker';
import { ToothField } from './tooth-field';
import { TotalRow } from './total-row';

type InvoiceFormProps = {
  /** The invoice being edited (its id and number); leave out to create one. */
  editing?: Pick<Invoice, 'id' | 'number' | 'patientId'>;
  defaultValues: InvoiceFormValues;
  /** The clinic's validity period, to keep "valid until" in step with the issue date. */
  validityDays: number;
  /** Shown above the form, e.g. "copied from …". */
  notice?: string;
  /** The original's id, when creating its duplicate. */
  duplicateOf?: string;
  /** The visit it is made from, remembered so the visit can open it later. */
  appointmentId?: string;
  onSaved: (invoice: Invoice) => void;
};

/** Build or edit a pro-forma: patient, currency, dates, lines (from the price list or free), live totals. */
export function InvoiceForm({ editing, defaultValues, validityDays, notice, duplicateOf, appointmentId, onSaved }: InvoiceFormProps): JSX.Element {
  const { t } = useTranslation();
  const fmt = useFormatters();
  const messages = useValidationMessages();
  const save = useSaveInvoice();
  const services = useServices();
  const [status, setStatus] = useState<SaveBarStatus | null>(null);
  const [picking, setPicking] = useState(false);

  const {
    control,
    handleSubmit,
    setValue,
    getValues,
    formState: { isDirty, errors },
  } = useForm<InvoiceFormValues, unknown, InvoiceInput>({
    resolver: zodResolver(createInvoiceSchema(messages, fmt.dateFormat)),
    defaultValues,
    mode: 'onTouched',
  });
  const { fields, append, remove, replace } = useFieldArray({ control, name: 'lines', keyName: 'fieldKey' });
  const [currency, lines, issueDate, language, formStatus] = useWatch({
    control,
    name: ['currency', 'lines', 'issueDate', 'language', 'status'],
  });
  const draft = formStatus === 'draft';
  const dueLabel = draft ? t('invoices.validUntil') : t('invoices.dueDate');
  const totals = formTotals(lines, currency);
  const apiIssueDate = parseDateInput(issueDate, fmt.dateFormat) ?? undefined;
  const defaultIssueDate = parseDateInput(defaultValues.issueDate, fmt.dateFormat) ?? dayKey(new Date());

  function changeCurrency(next: Currency): void {
    const previous = getValues('currency');
    // Without the price list the lines would lose their prices.
    if (!services.data) return;
    setValue('currency', next, { shouldDirty: true });
    replace(repriceLines(getValues('lines'), services.data, previous, next));
  }

  function changeLanguage(next: Language): void {
    setValue('language', next, { shouldDirty: true });
    replace(renameLines(getValues('lines'), services.data ?? [], next));
  }

  /** Moving the issue date keeps the validity period, so "valid until" follows. */
  function followIssueDate(nextText: string, previousText: string): void {
    const next = parseDateInput(nextText, fmt.dateFormat);
    const previous = parseDateInput(previousText, fmt.dateFormat);
    const until = parseDateInput(getValues('validUntil'), fmt.dateFormat);
    if (!next || next === previous) return;
    const days = previous && until ? daysBetween(previous, until) : validityDays;
    setValue('validUntil', formatDateInput(addDaysToApiDate(next, days), fmt.dateFormat), { shouldDirty: true, shouldValidate: true });
  }

  const submit = handleSubmit(
    async (input) => {
      setStatus(null);
      try {
        const saved = await save.mutateAsync({
          id: editing?.id,
          input: { ...input, ...(duplicateOf ? { duplicateOf } : {}), ...(appointmentId ? { appointmentId } : {}) },
          previousPatientId: editing?.patientId,
        });
        toast.success(editing ? t('invoices.updated') : t('invoices.created', { number: saved.number }));
        onSaved(saved);
      } catch (error) {
        const message = `${t('invoices.saveFailed')} ${t(errorMessageKey(error))}`;
        setStatus({ tone: 'danger', message });
        toast.error(message);
      }
    },
    () => {
      setStatus({ tone: 'danger', message: t('common.fixErrors') });
      toast.error(t('common.fixErrors'));
    },
  );

  const linesError = errors.lines?.message;

  return (
    <Screen
      maxWidth={layout.maxFormWidth}
      footer={
        <SaveBar
          saveLabel={t('common.save')}
          onSave={submit}
          saving={save.isPending}
          disabled={editing !== undefined && !isDirty}
          status={status ?? (isDirty ? { tone: 'muted', message: t('common.unsavedChanges') } : null)}
        />
      }>
      {notice ? <InfoBanner tone="info" message={notice} /> : null}

      <SectionCard title={t('invoices.pdfOptions')} icon="picture_as_pdf">
        <View style={styles.lineActions}>
          <LanguageSelect value={language} onChange={changeLanguage} />
        </View>
        <Controller
          control={control}
          name="paidInCash"
          render={({ field }) => (
            <Checkbox
              label={t('invoices.paidInCash')}
              hint={t('invoices.paidInCashHint')}
              checked={field.value}
              onChange={field.onChange}
            />
          )}
        />
        <Controller
          control={control}
          name="showDueDate"
          render={({ field }) => (
            <Checkbox
              label={draft ? t('invoices.showValidUntil') : t('invoices.showDueDate')}
              checked={field.value}
              onChange={field.onChange}
            />
          )}
        />
      </SectionCard>

      <SectionCard
        title={editing ? editing.number : t('invoices.sectionPatient')}
        subtitle={editing ? undefined : t('invoices.numberHint')}
        icon="person">
        <Controller
          control={control}
          name="patient"
          render={({ field, fieldState }) => (
            <PatientPicker
              label={t('invoices.sectionPatient')}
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
      </SectionCard>

      <SectionCard title={t('invoices.sectionDates')} icon="event">
        <View style={styles.group}>
          <AppText variant="label" tone="secondary">
            {t('invoices.currency')}
          </AppText>
          <SegmentedControl
            accessibilityLabel={t('invoices.currency')}
            value={currency}
            onChange={changeCurrency}
            options={CURRENCIES.map((c) => ({ value: c, label: c }))}
          />
          <AppText variant="caption" tone="muted">
            {t('invoices.currencyHint')}
          </AppText>
        </View>
        <FormRow>
          <DateField
            control={control}
            name="issueDate"
            label={t('invoices.issueDate')}
            required
            icon="event"
            min="2000-01-01"
            max="2099-12-31"
            initial={apiIssueDate ?? defaultIssueDate}
            onValueChange={followIssueDate}
          />
          <DateField
            control={control}
            name="validUntil"
            label={dueLabel}
            required
            icon="event_available"
            hint={t('invoices.validityHint', { days: validityDays })}
            min="2000-01-01"
            max="2099-12-31"
            initial={apiIssueDate ?? defaultIssueDate}
          />
        </FormRow>
        <Controller
          control={control}
          name="status"
          render={({ field }) => (
            <View style={styles.group}>
              <AppText variant="label" tone="secondary">
                {t('invoices.status')}
              </AppText>
              <SegmentedControl
                accessibilityLabel={t('invoices.status')}
                value={field.value}
                onChange={field.onChange}
                options={SETTABLE_INVOICE_STATUSES.map((s) => ({ value: s, label: t(`invoiceStatus.${s}`) }))}
              />
            </View>
          )}
        />
      </SectionCard>

      <SectionCard title={t('invoices.sectionLines')} icon="dentistry">
        {fields.length === 0 ? (
          <AppText tone="muted" align="center" style={styles.empty}>
            {t('invoices.linesEmpty')}
          </AppText>
        ) : null}
        {fields.map((field, index) => (
          <LineEditor
            key={field.fieldKey}
            control={control}
            index={index}
            currency={currency}
            onRemove={() => remove(index)}
            // One unit per tooth; the owner can still type another quantity afterwards.
            onTeethChange={(teeth) =>
              setValue(`lines.${index}.qty`, String(Math.max(1, parseTeeth(teeth).length)), { shouldDirty: true, shouldValidate: true })
            }
          />
        ))}
        {linesError ? (
          <AppText variant="caption" tone="danger" accessibilityRole="alert">
            {linesError}
          </AppText>
        ) : null}
        <View style={styles.lineActions}>
          <Button title={t('invoices.addFromPriceList')} icon="playlist_add" onPress={() => setPicking(true)} />
          <Button title={t('invoices.addFreeLine')} icon="add" variant="outline" onPress={() => append(freeLine())} />
        </View>
      </SectionCard>

      <SectionCard title={t('invoices.sectionTotals')} icon="calculate">
        <TotalRow label={t('invoices.subtotal')} value={fmt.money(totals.subtotal, currency)} />
        {totals.discountTotal > 0 ? (
          <TotalRow label={t('invoices.discountTotal')} value={`−${fmt.money(totals.discountTotal, currency)}`} />
        ) : null}
        <View style={styles.grandTotal}>
          <TotalRow label={t('invoices.grandTotal')} value={fmt.money(totals.total, currency)} strong />
        </View>
      </SectionCard>

      <SectionCard title={t('invoices.sectionNotes')} icon="sticky_note">
        <FormTextField control={control} name="notes" label={t('invoices.notes')} placeholder={t('invoices.notesPlaceholder')} multiline />
      </SectionCard>

      <ServicePicker
        visible={picking}
        currency={currency}
        onClose={() => setPicking(false)}
        onPick={(service) => append(serviceLine(service, getValues('currency'), getValues('language')))}
      />
    </Screen>
  );
}

/** Whole days from one `yyyy-MM-dd` to another (UTC noon, so daylight saving cannot shift it). */
function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(`${to}T12:00:00Z`) - Date.parse(`${from}T12:00:00Z`)) / 86_400_000);
}

type LineEditorProps = {
  control: Control<InvoiceFormValues, unknown, InvoiceInput>;
  index: number;
  currency: Currency;
  onRemove: () => void;
  onTeethChange: (teeth: string) => void;
};

function LineEditor({ control, index, currency, onRemove, onTeethChange }: LineEditorProps): JSX.Element {
  const { t } = useTranslation();
  const fmt = useFormatters();
  const line = useWatch({ control, name: `lines.${index}` });
  const number = index + 1;
  const amount = line ? lineTotal(lineAmounts(line, currency)) : 0;
  const source = line ? discountSource(line) : null;
  const decimal = currency === 'EUR' ? 'decimal-pad' : 'number-pad';

  return (
    <View style={styles.line} accessibilityLabel={t('invoices.line', { number })}>
      <View style={styles.lineHeader}>
        <AppText variant="overline" tone="primary" style={styles.flex}>
          {t('invoices.line', { number })}
        </AppText>
        <AppText variant="bodyStrong">{fmt.money(amount, currency)}</AppText>
        <IconButton icon="delete" label={t('invoices.removeLine', { number })} onPress={onRemove} />
      </View>
      <FormTextField control={control} name={`lines.${index}.description`} label={t('invoices.description')} required />
      <Controller
        control={control}
        name={`lines.${index}.tooth`}
        render={({ field }) => (
          <ToothField
            value={field.value}
            onChange={(teeth) => {
              field.onChange(teeth);
              onTeethChange(teeth);
            }}
          />
        )}
      />
      <FormTextField control={control} name={`lines.${index}.qty`} label={t('invoices.qty')} required keyboardType="decimal-pad" />
      <FormRow>
        <FormTextField
          control={control}
          name={`lines.${index}.unitPrice`}
          label={`${t('invoices.unitPrice')} (${currency})`}
          required
          keyboardType={decimal}
        />
        {/* The amount and the percentage share the width of one field. */}
        <View style={styles.discount}>
          <View style={styles.discountFields}>
            <View style={styles.flex}>
              <DiscountField
                control={control}
                name={`lines.${index}.discount`}
                label={`${t('invoices.discountField')} (${currency})`}
                keyboardType={decimal}
                derived={source === 'percent' ? unitDiscount(line, currency) : null}
              />
            </View>
            <View style={styles.flex}>
              <DiscountField
                control={control}
                name={`lines.${index}.discountPercent`}
                label={`${t('invoices.discountField')} (%)`}
                keyboardType="decimal-pad"
                derived={source === 'amount' ? wholePercent(line, currency) : null}
              />
            </View>
          </View>
          <AppText variant="caption" tone="muted">
            {t('invoices.discountHint')}
          </AppText>
        </View>
      </FormRow>
    </View>
  );
}

type DiscountFieldProps = {
  control: Control<InvoiceFormValues, unknown, InvoiceInput>;
  name: `lines.${number}.discount` | `lines.${number}.discountPercent`;
  label: string;
  keyboardType: 'decimal-pad' | 'number-pad';
  /** What the other discount field comes to; this one then only shows it. */
  derived: number | null;
};

/** One of the two ways to enter a discount. Filling in one turns the other off; emptying it turns it back on. */
function DiscountField({ control, name, derived, ...props }: DiscountFieldProps): JSX.Element {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => (
        <TextField
          {...props}
          ref={field.ref}
          value={derived === null ? field.value : numberToText(derived)}
          onChangeText={field.onChange}
          onBlur={field.onBlur}
          editable={derived === null}
          accessibilityState={{ disabled: derived !== null }}
          placeholder="0"
          error={derived === null ? fieldState.error?.message : undefined}
        />
      )}
    />
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  group: { gap: spacing.sm },
  discount: { gap: spacing.xs },
  discountFields: { flexDirection: 'row', gap: spacing.md },
  empty: { paddingVertical: spacing.md },
  line: {
    gap: spacing.ms,
    padding: spacing.ms,
    borderRadius: radius.md,
    borderCurve: 'continuous',
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceMuted,
  },
  lineHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  lineActions: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  grandTotal: { paddingTop: spacing.sm, borderTopWidth: 1, borderTopColor: colors.border },
});
