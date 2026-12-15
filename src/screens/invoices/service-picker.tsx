import { useState, type JSX } from 'react';
import { ActivityIndicator, Modal, ScrollView, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { AppText, Button, CardGrid, Icon, InfoBanner, TextField } from '@/components';
import { useServiceNames } from '@/hooks/use-service-names';
import { useServices } from '@/hooks/use-services';
import { errorMessageKey } from '@/lib/api';
import { intlLocales } from '@/lib/i18n/format';
import { useFormatters } from '@/lib/i18n/use-formatters';
import { filterServices } from '@/lib/services/service-list';
import { colors, layout, radius, spacing } from '@/theme';
import type { Currency, Service } from '@/types/api';

import { ServiceCard } from '../services/service-card';

type ServicePickerProps = {
  visible: boolean;
  currency: Currency;
  onPick: (service: Service) => void;
  onClose: () => void;
};

/**
 * Full-screen grid of the active services, priced in the invoice currency. Shown at once, no search needed; a tap adds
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
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.listContent}>
        {services.isPending ? (
          <ActivityIndicator color={colors.primary} style={styles.loader} />
        ) : shown.length === 0 ? (
          <AppText tone="muted" align="center" style={styles.loader}>
            {t('invoices.priceListEmpty')}
          </AppText>
        ) : (
          <CardGrid>
            {shown.map((service) => (
              <ServiceCard
                key={service.id}
                name={names.service(service)}
                category={service.category}
                price={fmt.money(service.prices[currency], currency)}
                onPress={() => {
                  onPick(service);
                  setAdded((prev) => ({ ...prev, [service.id]: (prev[service.id] ?? 0) + 1 }));
                }}
                corner={<AddedMark count={added[service.id] ?? 0} />}
              />
            ))}
          </CardGrid>
        )}
      </ScrollView>
    </View>
  );
}

/** A plus until the service is added, then how many times it was. */
function AddedMark({ count }: { count: number }): JSX.Element {
  if (count === 0) {
    return (
      <View style={styles.mark}>
        <Icon name="add_circle" size={24} color={colors.primary} />
      </View>
    );
  }
  return (
    <View style={styles.count}>
      <AppText variant="label" tone="onPrimary">
        {count}
      </AppText>
    </View>
  );
}

/** One centred column for the title, the search field and the cards. */
const column = { width: '100%', maxWidth: layout.maxContentWidth, alignSelf: 'center', paddingHorizontal: spacing.md } as const;

const styles = StyleSheet.create({
  flex: { flex: 1 },
  sheet: { flex: 1, backgroundColor: colors.background },
  sheetHeader: { ...column, flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.md },
  sheetSearch: { ...column, paddingBottom: spacing.sm },
  // The top padding leaves room for a card to lift and glow without being cut off under the search field.
  listContent: { ...column, paddingTop: spacing.md, paddingBottom: spacing.xxl },
  // A press on the mark is a press on the card.
  mark: { pointerEvents: 'none' },
  loader: { paddingVertical: spacing.xl },
  count: {
    pointerEvents: 'none',
    minWidth: 24,
    height: 24,
    paddingHorizontal: spacing.xs,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.full,
    backgroundColor: colors.primary,
  },
});
