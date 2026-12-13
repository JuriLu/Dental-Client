import { useState, type JSX } from 'react';
import { ActivityIndicator, FlatList, Modal, Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { AppText, Button, Icon, InfoBanner, TextField } from '@/components';
import { hoverEffect, hoverTransition } from '@/components/interaction';
import { useServiceNames } from '@/hooks/use-service-names';
import { useServices } from '@/hooks/use-services';
import { errorMessageKey } from '@/lib/api';
import { intlLocales } from '@/lib/i18n/format';
import { useFormatters } from '@/lib/i18n/use-formatters';
import { filterServices } from '@/lib/services/service-list';
import { colors, radius, spacing } from '@/theme';
import type { Currency, Service } from '@/types/api';

type ServicePickerProps = {
  visible: boolean;
  currency: Currency;
  onPick: (service: Service) => void;
  onClose: () => void;
};

/**
 * Full-screen list of the active services, priced in the invoice currency. Shown at once, no search needed; a tap adds
 * the service and keeps the list open, so several can be added in a row.
 */
export function ServicePicker({ visible, currency, onPick, onClose }: ServicePickerProps): JSX.Element {
  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      {visible ? <ServicePickerList currency={currency} onPick={onPick} onClose={onClose} /> : null}
    </Modal>
  );
}

type ServicePickerListProps = Omit<ServicePickerProps, 'visible'>;

function ServicePickerList({ currency, onPick, onClose }: ServicePickerListProps): JSX.Element {
  const { t } = useTranslation();
  const fmt = useFormatters();
  const names = useServiceNames();
  const services = useServices();
  const [search, setSearch] = useState('');
  const [added, setAdded] = useState<Record<string, number>>({});

  const compare = new Intl.Collator(intlLocales[fmt.language], { sensitivity: 'base' }).compare;
  const shown = filterServices(services.data ?? [], { search, status: 'active' }).sort((a, b) =>
    compare(names.service(a), names.service(b)),
  );

  return (
    <View style={styles.sheet}>
      <View style={styles.sheetHeader}>
        <AppText variant="headline" accessibilityRole="header" style={styles.flex}>
          {t('invoices.priceListTitle')}
        </AppText>
        <Button title={t('common.close')} variant="outline" size="sm" icon="close" onPress={onClose} />
      </View>
      <View style={styles.sheetSearch}>
        <TextField
          label={t('invoices.priceListSearch')}
          icon="search"
          placeholder={t('services.searchPlaceholder')}
          value={search}
          onChangeText={setSearch}
          autoCorrect={false}
        />
      </View>
      {services.isError ? <InfoBanner tone="danger" message={t(errorMessageKey(services.error))} /> : null}
      <FlatList
        data={shown}
        keyExtractor={(service) => service.id}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          services.isPending ? (
            <ActivityIndicator color={colors.primary} style={styles.loader} />
          ) : (
            <AppText tone="muted" align="center" style={styles.loader}>
              {t('invoices.priceListEmpty')}
            </AppText>
          )
        }
        renderItem={({ item }) => {
          const name = names.service(item);
          const price = fmt.money(item.prices[currency], currency);
          const count = added[item.id] ?? 0;
          return (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`${name}, ${price}`}
              onPress={() => {
                onPick(item);
                setAdded((prev) => ({ ...prev, [item.id]: (prev[item.id] ?? 0) + 1 }));
              }}
              style={(state) => [styles.item, hoverTransition, hoverEffect(state)]}>
              <View style={styles.flex}>
                <AppText variant="bodyStrong" numberOfLines={2}>
                  {name}
                </AppText>
                {item.category ? (
                  <AppText variant="caption" tone="muted" numberOfLines={1}>
                    {item.category}
                  </AppText>
                ) : null}
              </View>
              <AppText variant="bodyStrong" tone="primary">
                {price}
              </AppText>
              {count > 0 ? (
                <View style={styles.count}>
                  <AppText variant="label" tone="onPrimary">
                    {count}
                  </AppText>
                </View>
              ) : (
                <Icon name="add_circle" size={22} color={colors.primary} />
              )}
            </Pressable>
          );
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  sheet: { flex: 1, backgroundColor: colors.background },
  sheetHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, padding: spacing.md },
  sheetSearch: { paddingHorizontal: spacing.md, paddingBottom: spacing.sm },
  listContent: { paddingHorizontal: spacing.md, paddingBottom: spacing.xxl, gap: spacing.sm },
  loader: { paddingVertical: spacing.xl },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.ms,
    padding: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderCurve: 'continuous',
    borderWidth: 1,
    borderColor: colors.border,
  },
  count: {
    minWidth: 22,
    height: 22,
    paddingHorizontal: spacing.xs,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.full,
    backgroundColor: colors.primary,
  },
});
