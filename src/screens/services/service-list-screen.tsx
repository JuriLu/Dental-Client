import { router } from 'expo-router';
import { useState, type JSX } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import {
  AppText,
  Button,
  AppSwitch,
  Card,
  CardGrid,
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
import type { Service } from '@/types/api';

import { ServiceCard } from './service-card';

/** Price list (`/more/services`): search, active filter, cards in category order, on/off on each card. */
export function ServiceListScreen(): JSX.Element {
  const { t } = useTranslation();
  const fmt = useFormatters();
  const { language } = fmt;
  const { medium } = useBreakpoint();
  const services = useServices();
  const toggle = useToggleService();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<ServiceStatusFilter>('all');

  const all = services.data ?? [];
  const groups = groupByCategory(filterServices(all, { search, status }), intlLocales[language], (s) => serviceName(s, language));
  // One grid in category order: a heading per category would leave most rows with a single card.
  const shown = groups.flatMap(({ category, services: items }) => items.map((service) => ({ service, category })));
  const openNew = (): void => router.push('/more/services/new');

  function setActive(service: Service, active: boolean): void {
    toggle.mutate(
      { id: service.id, active },
      {
        onSuccess: () => toast.success(t(active ? 'services.enabled' : 'services.disabled', { name: serviceName(service, language) })),
        onError: (error) => toast.error(`${t('services.toggleFailed')} ${t(errorMessageKey(error))}`),
      },
    );
  }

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
      ) : shown.length === 0 ? (
        <AppText tone="muted" align="center" style={styles.noMatches}>
          {t('services.noMatches')}
        </AppText>
      ) : (
        <CardGrid>
          {shown.map(({ service, category }) => {
            const name = serviceName(service, language);
            return (
              <ServiceCard
                key={service.id}
                name={name}
                category={category ?? t('services.uncategorized')}
                price={fmt.money(service.prices.ALL, 'ALL')}
                secondPrice={fmt.money(service.prices.EUR, 'EUR')}
                active={service.active}
                accessibilityHint={t('services.editService')}
                onPress={() => router.push({ pathname: '/more/services/[id]', params: { id: service.id } })}
                corner={
                  <AppSwitch
                    value={service.active}
                    onValueChange={(active) => setActive(service, active)}
                    accessibilityLabel={t('services.activeToggle', { name })}
                  />
                }
              />
            );
          })}
        </CardGrid>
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
});
