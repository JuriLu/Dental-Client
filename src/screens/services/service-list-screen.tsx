import { router } from 'expo-router';
import { useState, type JSX } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import {
  AppText,
  Button,
  Card,
  EmptyState,
  InfoBanner,
  Screen,
  SegmentedControl,
  TextField,
} from '@/components';
import { useBreakpoint } from '@/hooks/use-breakpoint';
import { useServices, useToggleService } from '@/hooks/use-services';
import { errorMessageKey } from '@/lib/api';
import { intlLocales } from '@/lib/i18n/format';
import { useFormatters } from '@/lib/i18n/use-formatters';
import { serviceName } from '@/lib/services/service-name';
import { filterServices, groupByCategory, type ServiceStatusFilter } from '@/lib/services/service-list';
import { toast } from '@/lib/toast/toast-center';
import { colors, spacing } from '@/theme';

import { ServiceRow, ServiceTableHeader } from './service-row';

/** Price list (`/more/services`): search, active filter, grouped by category, inline on/off. */
export function ServiceListScreen(): JSX.Element {
  const { t } = useTranslation();
  const { language } = useFormatters();
  const { medium } = useBreakpoint();
  const services = useServices();
  const toggle = useToggleService();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<ServiceStatusFilter>('all');

  const all = services.data ?? [];
  const groups = groupByCategory(filterServices(all, { search, status }), intlLocales[language], (s) => serviceName(s, language));
  const openNew = (): void => router.push('/more/services/new');

  return (
    <Screen refreshing={services.isRefetching} onRefresh={() => void services.refetch()}>
      <View style={[styles.toolbar, medium && styles.toolbarWide]}>
        <View style={styles.search}>
          <TextField
            label={t('common.search')}
            icon="search"
            placeholder={t('services.searchPlaceholder')}
            value={search}
            onChangeText={setSearch}
            autoCorrect={false}
            returnKeyType="search"
            clearButtonMode="while-editing"
          />
        </View>
        <View style={styles.toolbarActions}>
          <SegmentedControl
            accessibilityLabel={t('services.colStatus')}
            value={status}
            onChange={setStatus}
            options={[
              { value: 'all', label: t('common.all') },
              { value: 'active', label: t('common.active') },
              { value: 'inactive', label: t('common.inactive') },
            ]}
          />
          <Button title={t('services.newService')} icon="add" onPress={openNew} />
        </View>
      </View>


      {services.isPending ? (
        <ActivityIndicator color={colors.primary} style={styles.loader} />
      ) : services.isError ? (
        <InfoBanner
          tone="danger"
          title={t('common.errorTitle')}
          message={t(errorMessageKey(services.error))}
          action={
            <Button title={t('common.retry')} variant="outline" size="sm" icon="refresh" onPress={() => void services.refetch()} />
          }
        />
      ) : all.length === 0 ? (
        <Card>
          <EmptyState
            icon="medical_services"
            title={t('services.emptyTitle')}
            message={t('services.emptyMessage')}
            action={<Button title={t('services.newService')} icon="add" onPress={openNew} />}
          />
        </Card>
      ) : groups.length === 0 ? (
        <AppText tone="muted" align="center" style={styles.noMatches}>
          {t('services.noMatches')}
        </AppText>
      ) : (
        groups.map((group, groupIndex) => (
          <View key={group.category ?? '—'} style={styles.group}>
            <AppText variant="overline" tone="muted" style={styles.groupTitle}>
              {group.category ?? t('services.uncategorized')}
            </AppText>
            <Card padded={false} style={styles.groupCard}>
              {/* Column titles once, at the top of the table. */}
              {medium && groupIndex === 0 ? <ServiceTableHeader /> : null}
              {group.services.map((service, index) => (
                <ServiceRow
                  key={service.id}
                  service={service}
                  wide={medium}
                  separator={index > 0 || (medium && groupIndex === 0)}
                  onPress={() => router.push({ pathname: '/more/services/[id]', params: { id: service.id } })}
                  onToggle={(active) =>
                    toggle.mutate(
                      { id: service.id, active },
                      {
                        onSuccess: () => toast.success(t(active ? 'services.enabled' : 'services.disabled', { name: serviceName(service, language) })),
                        onError: (error) => toast.error(`${t('services.toggleFailed')} ${t(errorMessageKey(error))}`),
                      },
                    )
                  }
                />
              ))}
            </Card>
          </View>
        ))
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  toolbar: { gap: spacing.ms },
  toolbarWide: { flexDirection: 'row', alignItems: 'flex-end' },
  search: { flex: 1 },
  toolbarActions: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: spacing.ms },
  loader: { paddingVertical: spacing.xl },
  noMatches: { paddingVertical: spacing.xl },
  group: { gap: spacing.sm },
  groupTitle: { paddingHorizontal: spacing.xs },
  groupCard: { overflow: 'hidden' },
});
