import { zodResolver } from '@hookform/resolvers/zod';
import { router } from 'expo-router';
import { useState, type JSX } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import {
  AppText,
  Button,
  Card,
  EmptyState,
  FormRow,
  FormTextField,
  SaveBar,
  Screen,
  SectionCard,
  SwitchField,
  type SaveBarStatus,
} from '@/components';
import { useDeleteService, useSaveService, useService, useServices } from '@/hooks/use-services';
import { errorMessageKey, NotFoundError } from '@/lib/api';
import { confirmAsync } from '@/lib/confirm';
import { LANGUAGES } from '@/lib/i18n';
import { intlLocales } from '@/lib/i18n/format';
import { useFormatters } from '@/lib/i18n/use-formatters';
import { createServiceSchema, serviceToFormValues, type ServiceFormValues } from '@/lib/services/service-form';
import { categoriesOf } from '@/lib/services/service-list';
import { serviceName } from '@/lib/services/service-name';
import { applyServerErrors } from '@/lib/validation/apply-server-errors';
import { useValidationMessages } from '@/lib/validation/use-validation-messages';
import { toast } from '@/lib/toast/toast-center';
import { colors, layout, radius, spacing } from '@/theme';
import type { Service, ServiceInput } from '@/types/api';

import { ErrorScreen, LoadingScreen } from '../loading-screen';

/** Back to the price list; also works when the form was opened from a deep link (web). */
function close(): void {
  if (router.canGoBack()) router.back();
  else router.replace('/more/services');
}

/** `/more/services/new` */
export function NewServiceScreen(): JSX.Element {
  return <ServiceForm />;
}

type EditServiceScreenProps = { id: string };

/** `/more/services/[id]` */
export function EditServiceScreen({ id }: EditServiceScreenProps): JSX.Element {
  const { t } = useTranslation();
  const service = useService(id);

  if (service.data) return <ServiceForm key={service.data.id} service={service.data} />;
  if (service.isPending) return <LoadingScreen />;
  if (service.error instanceof NotFoundError) {
    return (
      <Screen maxWidth={layout.maxFormWidth}>
        <Card>
          <EmptyState
            icon="search_off"
            title={t('services.notFound')}
            action={<Button title={t('common.back')} icon="arrow_back" onPress={close} />}
          />
        </Card>
      </Screen>
    );
  }
  return (
    <ErrorScreen
      title={t('common.errorTitle')}
      message={t(errorMessageKey(service.error))}
      retryLabel={t('common.retry')}
      onRetry={() => void service.refetch()}
    />
  );
}

type ServiceFormProps = { service?: Service };

function ServiceForm({ service }: ServiceFormProps): JSX.Element {
  const { t } = useTranslation();
  const { language } = useFormatters();
  const messages = useValidationMessages();
  const save = useSaveService();
  const remove = useDeleteService();
  const categories = categoriesOf(useServices().data ?? [], intlLocales[language]);
  const [status, setStatus] = useState<SaveBarStatus | null>(null);

  const {
    control,
    handleSubmit,
    setError,
    setValue,
    formState: { isDirty },
  } = useForm<ServiceFormValues, unknown, ServiceInput>({
    resolver: zodResolver(createServiceSchema(messages)),
    defaultValues: serviceToFormValues(service),
    mode: 'onTouched',
  });
  const watchedName = useWatch({ control, name: 'name' }).trim();

  const onSave = handleSubmit(
    async (input) => {
      setStatus(null);
      try {
        await save.mutateAsync({ id: service?.id, input });
        toast.success(service ? t('services.updated') : t('services.created'));
        close();
      } catch (error) {
        const message = applyServerErrors(error, setError)
          ? t('common.fixErrors')
          : `${t('services.saveFailed')} ${t(errorMessageKey(error))}`;
        setStatus({ tone: 'danger', message });
        toast.error(message);
      }
    },
    () => {
      setStatus({ tone: 'danger', message: t('common.fixErrors') });
      toast.error(t('common.fixErrors'));
    },
  );

  async function onDelete(): Promise<void> {
    if (!service) return;
    if (!(await confirmAsync(t('services.deleteConfirm', { name: serviceName(service, language) }), t('common.delete')))) return;
    try {
      await remove.mutateAsync(service.id);
      toast.success(t('services.deleted'));
      close();
    } catch (error) {
      const message = `${t('services.deleteFailed')} ${t(errorMessageKey(error))}`;
      setStatus({ tone: 'danger', message });
      toast.error(message);
    }
  }

  return (
    <Screen
      maxWidth={layout.maxFormWidth}
      footer={
        <SaveBar
          saveLabel={t('common.save')}
          onSave={onSave}
          saving={save.isPending}
          disabled={!!service && !isDirty}
          status={status ?? (isDirty && service ? { tone: 'muted', message: t('common.unsavedChanges') } : null)}
          secondary={
            service ? (
              <Button title={t('common.delete')} icon="delete" variant="danger" loading={remove.isPending} onPress={onDelete} />
            ) : null
          }
        />
      }>
      <SectionCard title={t('services.sectionDetails')} icon="medical_services">
        <FormTextField
          control={control}
          name="name"
          label={t('services.name')}
          placeholder={t('services.namePlaceholder')}
          required
          autoFocus={!service}
        />
        <FormTextField
          control={control}
          name="category"
          label={t('services.category')}
          placeholder={t('services.categoryPlaceholder')}
          hint={t('services.categoryHint')}
          autoCapitalize="words"
        />
        {categories.length > 0 ? (
          <View style={styles.chips}>
            {categories.map((category) => (
              <Pressable
                key={category}
                accessibilityRole="button"
                onPress={() => setValue('category', category, { shouldDirty: true, shouldValidate: true })}
                style={({ pressed }) => [styles.chip, pressed && styles.chipPressed]}>
                <AppText variant="label" tone="primary">
                  {category}
                </AppText>
              </Pressable>
            ))}
          </View>
        ) : null}
      </SectionCard>

      <SectionCard title={t('services.sectionNames')} icon="translate" subtitle={t('services.namesHint')}>
        {LANGUAGES.map((lang) => (
          <FormTextField
            key={lang}
            control={control}
            name={`translations.${lang}`}
            label={t(`languages.${lang}`)}
            placeholder={watchedName || t('services.namePlaceholder')}
          />
        ))}
      </SectionCard>

      <SectionCard title={t('services.sectionPrices')} icon="payments" subtitle={t('services.pricesHint')}>
        <FormRow>
          <FormTextField control={control} name="prices.ALL" label={t('services.priceALL')} required keyboardType="number-pad" placeholder="0" />
          <FormTextField control={control} name="prices.EUR" label={t('services.priceEUR')} required keyboardType="decimal-pad" placeholder="0.00" />
        </FormRow>
      </SectionCard>

      <Card>
        <Controller
          control={control}
          name="active"
          render={({ field }) => (
            <SwitchField
              label={t('services.active')}
              hint={t('services.activeHint')}
              value={field.value}
              onValueChange={field.onChange}
            />
          )}
        />
      </Card>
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
