import { router } from 'expo-router';
import { useState, type JSX } from 'react';
import { ActivityIndicator, FlatList, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { AppText, Button, Card, Chip, EmptyState, InfoBanner, SegmentedControl, SelectionToolbar, TextField } from '@/components';
import { useBreakpoint } from '@/hooks/use-breakpoint';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { useDeleteInvoices, useInvoices } from '@/hooks/use-invoices';
import { useSelection } from '@/hooks/use-selection';
import { errorMessageKey } from '@/lib/api';
import { confirmAsync } from '@/lib/confirm';
import { toast } from '@/lib/toast/toast-center';
import { groupDuplicates } from '@/lib/invoices/group-duplicates';
import type { InvoiceFilters } from '@/lib/invoices/invoice-list';
import { colors, layout, radius, spacing } from '@/theme';
import { INVOICE_STATUSES, type Invoice } from '@/types/api';

import { InvoiceGroup } from './invoice-group';
import { InvoiceTableHeader } from './invoice-row';

const SEARCH_DELAY_MS = 300;

/** All pro-forma invoices (`/invoices`), newest first: searched and filtered on the server, loaded page by page. */
export function InvoiceListScreen(): JSX.Element {
  const { t } = useTranslation();
  const { medium } = useBreakpoint();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<InvoiceFilters['status']>('all');
  const [currency, setCurrency] = useState<InvoiceFilters['currency']>('all');
  const q = useDebouncedValue(search, SEARCH_DELAY_MS);
  const list = useInvoices({ q, status, currency });
  const removeMany = useDeleteInvoices();

  const invoices = list.data?.invoices ?? [];
  const total = list.data?.total ?? null;
  const groups = groupDuplicates(invoices);
  const filtered = q.trim() !== '' || status !== 'all' || currency !== 'all';
  const padding = medium ? spacing.lg : spacing.md;
  const selection = useSelection(invoices.map((i) => i.id));

  const openNew = (): void => router.push('/invoices/new');
  const openInvoice = (invoice: Invoice): void => router.push({ pathname: '/invoices/[id]', params: { id: invoice.id } });

  async function deleteSelected(): Promise<void> {
    const chosen = invoices.filter((invoice) => selection.has(invoice.id)).map(({ id, patientId }) => ({ id, patientId }));
    if (!(await confirmAsync(t('invoices.bulkDeleteConfirm', { count: chosen.length }), t('common.delete')))) return;
    const { deleted, failed } = await removeMany.mutateAsync(chosen);
    if (deleted.length > 0) toast.success(t('invoices.bulkDeleted', { count: deleted.length }));
    if (failed.length === 0) {
      selection.exit();
      return;
    }
    toast.error(`${t('invoices.bulkFailed', { count: failed.length })} ${t(errorMessageKey(failed[0]?.error))}`);
  }

  const header = (
    <View style={styles.header}>
      <View style={[styles.toolbar, medium && styles.toolbarWide]}>
        <View style={styles.search}>
          <TextField
            label={t('common.search')}
            icon="search"
            placeholder={t('invoices.searchPlaceholder')}
            value={search}
            onChangeText={setSearch}
            autoCorrect={false}
            returnKeyType="search"
            clearButtonMode="while-editing"
          />
        </View>
        <View style={styles.actions}>
          <SegmentedControl
            accessibilityLabel={t('invoices.filterCurrency')}
            value={currency}
            onChange={setCurrency}
            options={[
              // Not "All": it would read like the lek's code next to it.
              { value: 'all', label: t('invoices.anyCurrency') },
              { value: 'ALL', label: 'ALL' },
              { value: 'EUR', label: 'EUR' },
            ]}
          />
          {/* On a phone the full label would push the button onto its own row, so it reads just "New" + icon. */}
          <Button
            title={medium ? t('invoices.newInvoice') : t('common.new')}
            accessibilityHint={t('invoices.newInvoice')}
            icon="receipt_long"
            onPress={openNew}
          />
        </View>
      </View>
      <View style={styles.chips} accessibilityLabel={t('invoices.filterStatus')}>
        <Chip label={t('common.all')} selected={status === 'all'} onPress={() => setStatus('all')} />
        {INVOICE_STATUSES.map((s) => (
          <Chip key={s} label={t(`invoiceStatus.${s}`)} selected={status === s} onPress={() => setStatus(s)} />
        ))}
      </View>
      <View style={styles.meta}>
        {total !== null && !list.isPending ? (
          <AppText variant="caption" tone="muted">
            {t('invoices.total', { count: total })}
          </AppText>
        ) : null}
        {invoices.length > 0 ? (
          <SelectionToolbar selection={selection} deleting={removeMany.isPending} onDelete={() => void deleteSelected()} />
        ) : null}
      </View>
      {list.isError && invoices.length > 0 ? <InfoBanner tone="danger" message={t(errorMessageKey(list.error))} /> : null}
    </View>
  );

  const footer = list.hasNextPage ? (
    <View style={styles.footer}>
      {list.isFetchingNextPage ? (
        <ActivityIndicator color={colors.primary} />
      ) : (
        <Button title={t('invoices.loadMore')} variant="outline" icon="expand_more" onPress={() => void list.fetchNextPage()} />
      )}
    </View>
  ) : null;

  const empty = list.isPending ? (
    <ActivityIndicator color={colors.primary} style={styles.loader} />
  ) : list.isError ? (
    <InfoBanner
      tone="danger"
      title={t('common.errorTitle')}
      message={t(errorMessageKey(list.error))}
      action={<Button title={t('common.retry')} variant="outline" size="sm" icon="refresh" onPress={() => void list.refetch()} />}
    />
  ) : filtered ? (
    <AppText tone="muted" align="center" style={styles.noMatches}>
      {t('invoices.noMatches')}
    </AppText>
  ) : (
    <Card>
      <EmptyState
        icon="receipt_long"
        title={t('invoices.emptyTitle')}
        message={t('invoices.emptyMessage')}
        action={<Button title={t('invoices.newInvoice')} icon="add" onPress={openNew} />}
      />
    </Card>
  );

  return (
    <FlatList
      style={styles.list}
      data={groups}
      keyExtractor={(group) => group.invoice.id}
      contentContainerStyle={[styles.content, { padding, maxWidth: layout.maxContentWidth }]}
      keyboardShouldPersistTaps="handled"
      extraData={selection.active ? selection.selected.join() : null}
      refreshing={list.isRefetching && !list.isFetchingNextPage}
      onRefresh={() => void list.refetch()}
      onEndReachedThreshold={0.4}
      onEndReached={() => {
        if (list.hasNextPage && !list.isFetchingNextPage) void list.fetchNextPage();
      }}
      ListHeaderComponent={
        <>
          {header}
          {medium && invoices.length > 0 ? (
            <View style={[styles.rowCard, styles.rowCardFirst]}>
              <InvoiceTableHeader />
            </View>
          ) : null}
        </>
      }
      ListEmptyComponent={empty}
      ListFooterComponent={footer ?? undefined}
      renderItem={({ item, index }) => (
        <View
          style={[
            medium && styles.tableRow,
            medium && index === groups.length - 1 && !footer && styles.rowCardLast,
          ]}>
          <InvoiceGroup
            group={item}
            wide={medium}
            isSelected={selection.active ? (invoice) => selection.has(invoice.id) : undefined}
            onOpen={(invoice) => (selection.active ? selection.toggle(invoice.id) : openInvoice(invoice))}
            onLongPress={(invoice) => (selection.active ? selection.toggle(invoice.id) : selection.begin(invoice.id))}
          />
        </View>
      )}
      ItemSeparatorComponent={medium ? TableSeparator : CardSeparator}
    />
  );
}

function TableSeparator(): JSX.Element {
  return <View style={styles.tableSeparator} />;
}

function CardSeparator(): JSX.Element {
  return <View style={styles.cardSeparator} />;
}

const styles = StyleSheet.create({
  list: { flex: 1, backgroundColor: colors.background },
  content: { width: '100%', alignSelf: 'flex-start', paddingBottom: spacing.xxl },
  header: { gap: spacing.ms, paddingBottom: spacing.md },
  toolbar: { gap: spacing.ms },
  toolbarWide: { flexDirection: 'row', alignItems: 'flex-end' },
  search: { flex: 1 },
  meta: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: spacing.ms },
  actions: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: spacing.ms },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  loader: { paddingVertical: spacing.xl },
  noMatches: { paddingVertical: spacing.xl },
  footer: { alignItems: 'center', paddingTop: spacing.md },
  cardSeparator: { height: spacing.sm },
  rowCard: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  rowCardFirst: { borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg },
  rowCardLast: { borderBottomLeftRadius: radius.lg, borderBottomRightRadius: radius.lg, borderBottomWidth: 1, overflow: 'hidden' },
  tableRow: { borderLeftWidth: 1, borderRightWidth: 1, borderColor: colors.border },
  tableSeparator: { height: StyleSheet.hairlineWidth, backgroundColor: colors.border, marginHorizontal: 1 },
});
