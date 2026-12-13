import { router } from 'expo-router';
import { useState, type JSX } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { AppText, Button, Card, InfoBanner, Screen, SectionCard, SegmentedControl } from '@/components';
import { useInvoicePdf } from '@/hooks/use-invoice-pdf';
import { useDeleteInvoice, useInvoice, useSetInvoiceLanguage, useSetInvoiceStatus } from '@/hooks/use-invoices';
import { useServices } from '@/hooks/use-services';
import { errorMessageKey, NotFoundError } from '@/lib/api';
import { dayKey } from '@/lib/appointments/schedule';
import { confirmAsync } from '@/lib/confirm';
import { useFormatters } from '@/lib/i18n/use-formatters';
import { localizedDescription } from '@/lib/invoices/line-names';
import { SETTABLE_INVOICE_STATUSES, shownStatus } from '@/lib/invoices/invoice-status';
import { fullName } from '@/lib/patients/patient-utils';
import { SharingUnavailableError } from '@/lib/pdf/pdf-exporter.types';
import { toast } from '@/lib/toast/toast-center';
import { colors, layout, spacing } from '@/theme';
import type { Invoice, InvoiceStatus, Language } from '@/types/api';

import { ErrorScreen, LoadingScreen } from '../loading-screen';
import { DuplicatedChip } from './duplicated-chip';
import { InvoiceNotFound } from './invoice-form-screen';
import { InvoiceStatusBadge } from './invoice-row';
import { LanguageSelect } from './language-select';
import { TotalRow } from './total-row';

function backToList(): void {
  if (router.canGoBack()) router.back();
  else router.replace('/invoices');
}

type InvoiceDetailScreenProps = { id: string };

/** `/invoices/[id]`: the pro-forma as saved, its PDF, and its status. */
export function InvoiceDetailScreen({ id }: InvoiceDetailScreenProps): JSX.Element {
  const { t } = useTranslation();
  const invoice = useInvoice(id);

  if (invoice.data) return <InvoiceDetail invoice={invoice.data} />;
  if (invoice.isPending) return <LoadingScreen />;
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

type InvoiceDetailProps = { invoice: Invoice };

function InvoiceDetail({ invoice: inv }: InvoiceDetailProps): JSX.Element {
  const { t } = useTranslation();
  const fmt = useFormatters();
  const pdf = useInvoicePdf();
  const setStatus = useSetInvoiceStatus();
  const remove = useDeleteInvoice();
  const setLanguage = useSetInvoiceLanguage();
  const services = useServices();
  const language = inv.language ?? fmt.language;
  const [busy, setBusy] = useState<'preview' | 'send' | null>(null);

  const money = (amount: number): string => fmt.money(amount, inv.currency);
  const date = (value: string): string => fmt.shortDate(`${value}T00:00:00`);
  const expired = shownStatus(inv, dayKey(new Date())) === 'expired';
  const name = fullName(inv.patientSnapshot);

  async function runPdf(kind: 'preview' | 'send'): Promise<void> {
    setBusy(kind);
    try {
      if (kind === 'preview') await pdf.preview(inv);
      else await pdf.send(inv);
    } catch (error) {
      // The toast stays short; the reason shows in the Expo terminal.
      console.warn('PDF failed:', error);
      toast.error(error instanceof SharingUnavailableError ? t('invoices.shareUnavailable') : t('invoices.pdfFailed'));
    } finally {
      setBusy(null);
    }
  }

  function changeStatus(status: InvoiceStatus): void {
    setStatus.mutate(
      { id: inv.id, status },
      {
        onSuccess: () => toast.success(t('invoices.statusChanged', { status: t(`invoiceStatus.${status}`) })),
        onError: (error) => toast.error(`${t('invoices.statusFailed')} ${t(errorMessageKey(error))}`),
      },
    );
  }

  function changeLanguage(next: Language): void {
    setLanguage.mutate(
      { id: inv.id, language: next },
      {
        onSuccess: () => toast.success(t('invoices.languageChanged')),
        onError: (error) => toast.error(`${t('invoices.languageFailed')} ${t(errorMessageKey(error))}`),
      },
    );
  }

  async function onDelete(): Promise<void> {
    if (!(await confirmAsync(t('invoices.deleteConfirm', { number: inv.number }), t('common.delete')))) return;
    try {
      await remove.mutateAsync({ id: inv.id, patientId: inv.patientId });
      toast.success(t('invoices.deleted'));
      backToList();
    } catch (error) {
      toast.error(`${t('invoices.deleteFailed')} ${t(errorMessageKey(error))}`);
    }
  }

  return (
    <Screen maxWidth={layout.maxFormWidth}>
      <Card style={styles.header}>
        <View style={styles.titleRow}>
          <View style={styles.flex}>
            <AppText variant="overline" tone="primary">
              {t('pdf.title')}
            </AppText>
            <AppText variant="title" accessibilityRole="header">
              {inv.number}
            </AppText>
          </View>
          {inv.duplicateOf ? <DuplicatedChip /> : null}
          <InvoiceStatusBadge invoice={inv} />
        </View>
        <View style={styles.facts}>
          <Fact label={t('invoices.sectionPatient')} value={`${name} · ${inv.patientSnapshot.code}`} />
          <Fact label={t('invoices.issueDate')} value={date(inv.issueDate)} />
          <Fact label={inv.status === 'draft' ? t('invoices.validUntil') : t('invoices.dueDate')} value={date(inv.validUntil)} />
          <Fact label={t('invoices.grandTotal')} value={money(inv.total)} strong />
        </View>
        {expired ? <InfoBanner tone="warning" message={t('invoices.expiredOn', { date: date(inv.validUntil) })} /> : null}
        <View style={styles.actions}>
          <Button
            title={pdf.sendKind === 'share' ? t('invoices.share') : t('invoices.download')}
            icon={pdf.sendKind === 'share' ? 'share' : 'download'}
            loading={busy === 'send'}
            disabled={busy !== null || setLanguage.isPending}
            onPress={() => void runPdf('send')}
          />
          <Button
            title={t('invoices.preview')}
            icon="visibility"
            variant="secondary"
            loading={busy === 'preview'}
            disabled={busy !== null || setLanguage.isPending}
            onPress={() => void runPdf('preview')}
          />
          <Button
            title={t('invoices.duplicate')}
            icon="content_copy"
            variant="outline"
            onPress={() => router.push({ pathname: '/invoices/new', params: { from: inv.id } })}
          />
          <Button
            title={t('invoices.openPatient')}
            icon="person"
            variant="outline"
            onPress={() => router.push({ pathname: '/patients/[id]', params: { id: inv.patientId } }, { withAnchor: true })}
          />
          <LanguageSelect value={language} onChange={changeLanguage} loading={setLanguage.isPending} />
        </View>
      </Card>

      <SectionCard title={t('invoices.status')} icon="flag">
        <SegmentedControl
          accessibilityLabel={t('invoices.status')}
          value={setStatus.isPending ? setStatus.variables.status : inv.status}
          onChange={changeStatus}
          disabled={setStatus.isPending}
          options={SETTABLE_INVOICE_STATUSES.map((s) => ({ value: s, label: t(`invoiceStatus.${s}`) }))}
        />
      </SectionCard>

      <SectionCard title={t('invoices.sectionLines')} icon="dentistry" subtitle={t('pdf.amountsIn', { currency: inv.currency })}>
        {inv.items.map((item, index) => (
          <View key={index} style={[styles.line, index > 0 && styles.lineSeparator]}>
            <View style={styles.flex}>
              <AppText variant="bodyStrong">{localizedDescription(item, services.data ?? [], language)}</AppText>
              <AppText variant="caption" tone="secondary">
                {[
                  item.tooth ? `${t('invoices.tooth')} ${item.tooth}` : null,
                  `${item.qty} × ${money(item.unitPrice)}`,
                  item.discount > 0 ? `${t('invoices.discount')} −${money(item.discount)}` : null,
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </AppText>
            </View>
            <AppText variant="bodyStrong">{money(item.lineTotal)}</AppText>
          </View>
        ))}
        <View style={styles.totals}>
          <TotalRow label={t('invoices.subtotal')} value={money(inv.subtotal)} />
          {inv.discountTotal > 0 ? <TotalRow label={t('invoices.discountTotal')} value={`−${money(inv.discountTotal)}`} /> : null}
          <TotalRow label={t('invoices.grandTotal')} value={money(inv.total)} strong />
        </View>
      </SectionCard>

      {inv.notes ? (
        <SectionCard title={t('invoices.sectionNotes')} icon="sticky_note">
          <AppText>{inv.notes}</AppText>
        </SectionCard>
      ) : null}

      <AppText variant="caption" tone="muted">
        {t('invoices.frozenHint')}
      </AppText>

      <View style={styles.footer}>
        <Button
          title={t('common.edit')}
          icon="edit"
          variant="outline"
          onPress={() => router.push({ pathname: '/invoices/[id]/edit', params: { id: inv.id } })}
        />
        <Button title={t('common.delete')} icon="delete" variant="danger" loading={remove.isPending} onPress={() => void onDelete()} />
      </View>
    </Screen>
  );
}

type FactProps = { label: string; value: string; strong?: boolean };

function Fact({ label, value, strong = false }: FactProps): JSX.Element {
  return (
    <View style={styles.fact} accessible accessibilityLabel={`${label}: ${value}`}>
      <AppText variant="caption" tone="muted">
        {label}
      </AppText>
      <AppText variant={strong ? 'headline' : 'body'} tone={strong ? 'primary' : 'default'}>
        {value}
      </AppText>
    </View>
  );
}


const styles = StyleSheet.create({
  flex: { flex: 1 },
  header: { gap: spacing.md },
  titleRow: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md },
  facts: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  fact: { minWidth: 140, flexGrow: 1, gap: spacing.xxs },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  line: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md, paddingVertical: spacing.sm },
  lineSeparator: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
  totals: { gap: spacing.xs, paddingTop: spacing.sm, borderTopWidth: 1, borderTopColor: colors.borderStrong },
  footer: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
});
