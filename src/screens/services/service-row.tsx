import type { JSX } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { AppSwitch, AppText, Icon } from '@/components';
import { useFormatters } from '@/lib/i18n/use-formatters';
import { serviceName } from '@/lib/services/service-name';
import { colors, layout, spacing } from '@/theme';
import type { Service } from '@/types/api';

type ServiceRowProps = {
  service: Service;
  /** Columns (name | ALL | EUR | active) on wide screens; stacked text on phones. */
  wide: boolean;
  separator: boolean;
  onPress: () => void;
  onToggle: (active: boolean) => void;
};

export function ServiceRow({ service, wide, separator, onPress, onToggle }: ServiceRowProps): JSX.Element {
  const { t } = useTranslation();
  const fmt = useFormatters();
  const all = fmt.money(service.prices.ALL, 'ALL');
  const eur = fmt.money(service.prices.EUR, 'EUR');
  const name = serviceName(service, fmt.language);

  return (
    <View style={[styles.row, separator && styles.separator]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${name}, ${all}, ${eur}`}
        accessibilityHint={t('services.editService')}
        onPress={onPress}
        style={({ pressed }) => [styles.main, pressed && styles.pressed]}>
        <View style={styles.name}>
          <AppText variant="bodyStrong" tone={service.active ? 'default' : 'muted'} numberOfLines={2}>
            {name}
          </AppText>
          {wide ? null : (
            <AppText variant="caption" tone="secondary">
              {all} · {eur}
            </AppText>
          )}
        </View>
        {wide ? (
          <>
            <AppText variant="body" tone={service.active ? 'default' : 'muted'} align="right" style={styles.price}>
              {all}
            </AppText>
            <AppText variant="body" tone={service.active ? 'default' : 'muted'} align="right" style={styles.price}>
              {eur}
            </AppText>
          </>
        ) : null}
        {wide ? <Icon name="chevron_right" size={20} color={colors.textMuted} /> : null}
      </Pressable>
      <View style={styles.toggle}>
        <AppSwitch
          value={service.active}
          onValueChange={onToggle}
          accessibilityLabel={t('services.activeToggle', { name })}
        />
      </View>
    </View>
  );
}

/** Column headers matching ServiceRow's wide layout. */
export function ServiceTableHeader(): JSX.Element {
  const { t } = useTranslation();
  return (
    <View style={[styles.row, styles.header]}>
      <View style={[styles.main, styles.headerMain]}>
        <AppText variant="overline" tone="muted" style={styles.name}>
          {t('services.colService')}
        </AppText>
        <AppText variant="overline" tone="muted" align="right" style={styles.price}>
          ALL
        </AppText>
        <AppText variant="overline" tone="muted" align="right" style={styles.price}>
          EUR
        </AppText>
        <View style={styles.chevronSpace} />
      </View>
      <AppText variant="overline" tone="muted" align="center" style={styles.toggle}>
        {t('common.active')}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  separator: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
  main: {
    flex: 1,
    minHeight: layout.hitTarget + spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.ms,
    paddingLeft: spacing.md,
  },
  pressed: { backgroundColor: colors.surfaceMuted },
  name: { flex: 1, gap: spacing.xxs },
  price: { width: 120 },
  toggle: { width: 72, alignItems: 'center' },
  header: { paddingTop: spacing.xs },
  headerMain: { minHeight: 0, paddingVertical: spacing.sm },
  chevronSpace: { width: 20 },
});
