import { router } from 'expo-router';
import { useState, type JSX } from 'react';
import { ActivityIndicator, FlatList, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import {
  AppText,
  Button,
  Card,
  EmptyState,
  InfoBanner,
  SegmentedControl,
  SelectionToolbar,
  TextField,
} from '@/components';
import { useBreakpoint } from '@/hooks/use-breakpoint';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { useSelection } from '@/hooks/use-selection';
import { useDeletePatients, usePatients, type PatientFilters } from '@/hooks/use-patients';
import { ConflictError, errorMessageKey } from '@/lib/api';
import { confirmAsync } from '@/lib/confirm';
import { toast } from '@/lib/toast/toast-center';
import { colors, layout, radius, spacing } from '@/theme';
import type { Patient } from '@/types/api';

import { PatientRow, PatientTableHeader } from './patient-row';

const SEARCH_DELAY_MS = 300;

/** Patient register (`/patients`): searched and filtered on the server, loaded page by page. */
export function PatientListScreen(): JSX.Element {
  const { t } = useTranslation();
  const { medium } = useBreakpoint();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<PatientFilters['status']>('all');
  const q = useDebouncedValue(search, SEARCH_DELAY_MS);
  const list = usePatients({ q, status });
  const removeMany = useDeletePatients();

  const patients = list.data?.patients ?? [];
  const total = list.data?.total ?? null;
  const filtered = q.trim() !== '' || status !== 'all';
  const padding = medium ? spacing.lg : spacing.md;
  const selection = useSelection(patients.map((p) => p.id));

  const openNew = (): void => router.push('/patients/new');
  const openPatient = (patient: Patient): void =>
    router.push({ pathname: '/patients/[id]', params: { id: patient.id } });

  async function deleteSelected(): Promise<void> {
    const ids = selection.selected;
    if (!(await confirmAsync(t('patients.bulkDeleteConfirm', { count: ids.length }), t('common.delete')))) return;
    const { deleted, failed } = await removeMany.mutateAsync(ids);
    if (deleted.length > 0) toast.success(t('patients.bulkDeleted', { count: deleted.length }));
    if (failed.length === 0) {
      selection.exit();
      return;
    }
    // Patients with appointments or pro-formas are kept; anything else is a real error worth its reason.
    const kept = failed.filter(({ error }) => error instanceof ConflictError).length;
    const other = failed.find(({ error }) => !(error instanceof ConflictError));
    if (kept > 0) toast.error(t('patients.bulkBlocked', { count: kept }));
    if (other) toast.error(`${t('patients.bulkFailed', { count: failed.length - kept })} ${t(errorMessageKey(other.error))}`);
  }

  const header = (
    <View style={styles.header}>
      <View style={[styles.toolbar, medium && styles.toolbarWide]}>
        <View style={styles.search}>
          <TextField
            label={t('common.search')}
            icon="search"
            placeholder={t('patients.searchPlaceholder')}
            value={search}
            onChangeText={setSearch}
            autoCorrect={false}
            returnKeyType="search"
            clearButtonMode="while-editing"
          />
        </View>
        <View style={styles.actions}>
          <SegmentedControl
            accessibilityLabel={t('patients.colStatus')}
            value={status}
            onChange={setStatus}
            options={[
              { value: 'all', label: t('common.all') },
              { value: 'active', label: t('common.active') },
              { value: 'inactive', label: t('common.inactive') },
            ]}
          />
          {/* On a phone the full label would push the button onto its own row, so it reads just "New" + icon. */}
          <Button
            title={medium ? t('patients.newPatient') : t('common.new')}
            accessibilityHint={t('patients.newPatient')}
            icon="person_add"
            onPress={openNew}
          />
        </View>
      </View>
      <View style={styles.meta}>
        {total !== null && !list.isPending ? (
          <AppText variant="caption" tone="muted">
            {t('patients.total', { count: total })}
          </AppText>
        ) : null}
        {patients.length > 0 ? (
          <SelectionToolbar selection={selection} deleting={removeMany.isPending} onDelete={() => void deleteSelected()} />
        ) : null}
      </View>
      {list.isError && patients.length > 0 ? (
        <InfoBanner tone="danger" message={t(errorMessageKey(list.error))} />
      ) : null}
    </View>
  );

  const footer = list.hasNextPage ? (
    <View style={styles.footer}>
      {list.isFetchingNextPage ? (
        <ActivityIndicator color={colors.primary} />
      ) : (
        <Button title={t('patients.loadMore')} variant="outline" icon="expand_more" onPress={() => void list.fetchNextPage()} />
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
      {t('patients.noMatches')}
    </AppText>
  ) : (
    <Card>
      <EmptyState
        icon="group"
        title={t('patients.emptyTitle')}
        message={t('patients.emptyMessage')}
        action={<Button title={t('patients.newPatient')} icon="person_add" onPress={openNew} />}
      />
    </Card>
  );

  return (
    <FlatList
      style={styles.list}
      data={patients}
      keyExtractor={(patient) => patient.id}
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
          {medium && patients.length > 0 ? (
            <View style={[styles.rowCard, styles.rowCardFirst]}>
              <PatientTableHeader />
            </View>
          ) : null}
        </>
      }
      ListEmptyComponent={empty}
      ListFooterComponent={footer ?? undefined}
      renderItem={({ item, index }) => (
        <View
          style={[
            medium ? styles.tableRow : styles.card,
            medium && index === patients.length - 1 && !footer && styles.rowCardLast,
          ]}>
          <PatientRow
            patient={item}
            wide={medium}
            selection={selection.active ? { selected: selection.has(item.id) } : undefined}
            onPress={() => (selection.active ? selection.toggle(item.id) : openPatient(item))}
            onLongPress={() => (selection.active ? selection.toggle(item.id) : selection.begin(item.id))}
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
  loader: { paddingVertical: spacing.xl },
  noMatches: { paddingVertical: spacing.xl },
  footer: { alignItems: 'center', paddingTop: spacing.md },
  // Phones: one rounded card per patient.
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderCurve: 'continuous',
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  cardSeparator: { height: spacing.sm },
  // Wide screens: rows joined into one table, header on top.
  rowCard: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  rowCardFirst: { borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg },
  rowCardLast: { borderBottomLeftRadius: radius.lg, borderBottomRightRadius: radius.lg, borderBottomWidth: 1 },
  tableRow: { backgroundColor: colors.surface, borderLeftWidth: 1, borderRightWidth: 1, borderColor: colors.border, overflow: 'hidden' },
  tableSeparator: { height: StyleSheet.hairlineWidth, backgroundColor: colors.border, marginHorizontal: 1 },
});
