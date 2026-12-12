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
  TextField,
} from '@/components';
import { useBreakpoint } from '@/hooks/use-breakpoint';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { usePatients, type PatientFilters } from '@/hooks/use-patients';
import { errorMessageKey } from '@/lib/api';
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

  const patients = list.data?.patients ?? [];
  const total = list.data?.total ?? null;
  const filtered = q.trim() !== '' || status !== 'all';
  const padding = medium ? spacing.lg : spacing.md;

  const openNew = (): void => router.push('/patients/new');
  const openPatient = (patient: Patient): void =>
    router.push({ pathname: '/patients/[id]', params: { id: patient.id } });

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
          <Button title={t('patients.newPatient')} icon="person_add" onPress={openNew} />
        </View>
      </View>
      {total !== null && !list.isPending ? (
        <AppText variant="caption" tone="muted">
          {t('patients.total', { count: total })}
        </AppText>
      ) : null}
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
          <PatientRow patient={item} wide={medium} onPress={() => openPatient(item)} />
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
