import { useState, type JSX } from 'react';
import { Pressable, StyleSheet, View, type PressableStateCallbackType } from 'react-native';
import { useTranslation } from 'react-i18next';

import { AppText, Badge, Icon, SelectMark } from '@/components';
import { hoverEffect, hoverTransition, isHovered } from '@/components/interaction';
import { dayKey } from '@/lib/appointments/schedule';
import { useFormatters } from '@/lib/i18n/use-formatters';
import { invoiceStatusTone, shownStatus } from '@/lib/invoices/invoice-status';
import { fullName } from '@/lib/patients/patient-utils';
import { colors, layout, radius, spacing } from '@/theme';
import type { Invoice } from '@/types/api';

import { DuplicatedChip } from './duplicated-chip';

type InvoiceStatusBadgeProps = { invoice: Pick<Invoice, 'status' | 'validUntil'> };

/** The status as the owner should read it: an issued pro-forma past its date shows "Expired". */
export function InvoiceStatusBadge({ invoice }: InvoiceStatusBadgeProps): JSX.Element {
  const { t } = useTranslation();
  const status = shownStatus(invoice, dayKey(new Date()));
  return <Badge label={t(`invoiceStatus.${status}`)} tone={invoiceStatusTone[status]} />;
}

type InvoiceRowProps = {
  invoice: Invoice;
  /** Table columns (number | patient | date | total | status) on wide screens; a card on phones. */
  wide: boolean;
  /** Leave out the patient (the list is already one patient's). */
  hidePatient?: boolean;
  /** Given while selecting: the row shows a tick box and is a checkbox. */
  selection?: { selected: boolean };
  onPress: () => void;
  /** Press and hold: starts selecting with this row picked. */
  onLongPress?: () => void;
  /** A shorter, see-through row: a duplicate listed under its original. */
  compact?: boolean;
  /** The button that shows or hides this pro-forma's duplicates, in place of the arrow. */
  expander?: Expander;
};

type Expander = { open: boolean; count: number; onToggle: () => void };

export function InvoiceRow({
  invoice,
  wide,
  hidePatient = false,
  onPress,
  onLongPress,
  selection,
  compact = false,
  expander,
}: InvoiceRowProps): JSX.Element {
  const { t } = useTranslation();
  // With an expander the whole card lifts, whichever of its two buttons the pointer is on.
  const [overRow, setOverRow] = useState(false);
  const [overArrow, setOverArrow] = useState(false);
  const fmt = useFormatters();
  const name = fullName(invoice.patientSnapshot);
  const date = fmt.shortDate(`${invoice.issueDate}T00:00:00`);
  const total = fmt.money(invoice.total, invoice.currency);

  // A duplicate's row is a smaller copy of the original's.
  const body = compact ? 'caption' : 'body';
  const strong = compact ? 'label' : 'bodyStrong';
  const duplicated = invoice.duplicateOf ? <DuplicatedChip /> : null;

  const main = (
    <Pressable
      accessibilityRole={selection ? 'checkbox' : 'button'}
      accessibilityState={selection ? { checked: selection.selected } : undefined}
      accessibilityLabel={[invoice.number, hidePatient ? null : name, date, total].filter(Boolean).join(', ')}
      onPress={onPress}
      onLongPress={onLongPress}
      onHoverIn={() => setOverRow(true)}
      onHoverOut={() => setOverRow(false)}
      style={(state) => [
        styles.row,
        !wide && !expander && styles.card,
        compact && styles.compact,
        // A duplicate sits on a see-through strip: lifting it would slide it over the row above, so it is washed instead.
        selection?.selected && styles.picked,
        compact ? (state.pressed || isHovered(state)) && styles.washed : expander ? styles.bare : [hoverTransition, hoverEffect(state)],
      ]}>
      {selection ? (
        <SelectMark selected={selection.selected} size={compact ? 28 : 36} />
      ) : compact ? (
        // Keeps the table columns aligned; a phone card has none to align.
        wide ? <View style={styles.iconSpace} /> : null
      ) : (
        <View style={styles.iconTile}>
          <Icon name="receipt_long" size={20} color={colors.primary} />
        </View>
      )}
      {wide ? (
        <>
          <View style={styles.number}>
            <AppText variant={strong} numberOfLines={1}>
              {invoice.number}
            </AppText>
            {duplicated}
          </View>
          {hidePatient ? null : (
            <AppText variant={body} numberOfLines={1} style={styles.patient}>
              {name}
            </AppText>
          )}
          <AppText variant={body} tone="secondary" style={styles.date}>
            {date}
          </AppText>
          <AppText variant={strong} align="right" style={styles.total}>
            {total}
          </AppText>
          <View style={styles.status}>
            <InvoiceStatusBadge invoice={invoice} />
          </View>
          <View style={styles.chevronSpace}>
            {expander ? null : <Icon name="chevron_right" size={20} color={colors.textMuted} />}
          </View>
        </>
      ) : (
        <>
          <View style={styles.main}>
            {/* A duplicate has its original's patient, so its short row leads with the number. */}
            <AppText variant={strong} numberOfLines={1}>
              {hidePatient || compact ? invoice.number : name}
            </AppText>
            {compact ? null : (
              <AppText variant="caption" tone="muted" numberOfLines={2}>
                {[hidePatient ? null : invoice.number, date].filter(Boolean).join(' · ')}
              </AppText>
            )}
            {duplicated}
          </View>
          <View style={styles.end}>
            <AppText variant={strong}>{total}</AppText>
            <InvoiceStatusBadge invoice={invoice} />
          </View>
          {expander ? <View style={styles.chevronSpace} /> : null}
        </>
      )}
    </Pressable>
  );
  if (!expander) return main;

  // The arrow lies over the row's empty last column, not inside the button: one button may not contain another.
  const hover: PressableStateCallbackType & { hovered: boolean } = { pressed: false, hovered: overRow || overArrow };
  const label = t(expander.open ? 'invoices.hideDuplicates' : 'invoices.showDuplicates', { number: invoice.number, count: expander.count });
  return (
    <View style={[styles.expandable, !wide && styles.card, hoverTransition, hoverEffect(hover)]}>
      {main}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityState={{ expanded: expander.open }}
        aria-expanded={expander.open}
        onPress={expander.onToggle}
        onHoverIn={() => setOverArrow(true)}
        onHoverOut={() => setOverArrow(false)}
        hitSlop={spacing.sm}
        style={styles.expand}>
        <Icon name={expander.open ? 'keyboard_arrow_up' : 'keyboard_arrow_down'} size={22} color={colors.info} />
      </Pressable>
    </View>
  );
}

type InvoiceTableHeaderProps = { hidePatient?: boolean };

/** Column headers matching InvoiceRow's wide layout. */
export function InvoiceTableHeader({ hidePatient = false }: InvoiceTableHeaderProps): JSX.Element {
  const { t } = useTranslation();
  return (
    <View style={[styles.row, styles.header]}>
      <View style={styles.iconSpace} />
      <AppText variant="overline" tone="muted" style={styles.number}>
        {t('invoices.colNumber')}
      </AppText>
      {hidePatient ? null : (
        <AppText variant="overline" tone="muted" style={styles.patient}>
          {t('invoices.colPatient')}
        </AppText>
      )}
      <AppText variant="overline" tone="muted" style={styles.date}>
        {t('invoices.colDate')}
      </AppText>
      <AppText variant="overline" tone="muted" align="right" style={styles.total}>
        {t('invoices.colTotal')}
      </AppText>
      <AppText variant="overline" tone="muted" style={styles.status}>
        {t('invoices.colStatus')}
      </AppText>
      <View style={styles.chevronSpace} />
    </View>
  );
}

/** Width of the arrow column, the same on every row so the columns stay aligned. */
const EXPAND_SIZE = 28;

const styles = StyleSheet.create({
  row: {
    minHeight: layout.hitTarget + spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.ms,
    backgroundColor: colors.surface,
  },
  card: { borderRadius: radius.lg, borderCurve: 'continuous', borderWidth: 1, borderColor: colors.border },
  header: { minHeight: 0, paddingVertical: spacing.sm, backgroundColor: 'transparent' },
  iconTile: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.sm + 2,
    backgroundColor: colors.primarySoft,
  },
  iconSpace: { width: 36 },
  chevronSpace: { width: EXPAND_SIZE, alignItems: 'center' },
  compact: { minHeight: layout.hitTarget, paddingVertical: spacing.xs, backgroundColor: 'transparent', borderWidth: 0 },
  picked: { backgroundColor: colors.primarySoft },
  washed: { backgroundColor: colors.highlight },
  bare: { backgroundColor: 'transparent' },
  expandable: { backgroundColor: colors.surface },
  expand: {
    position: 'absolute',
    right: spacing.md,
    top: '50%',
    marginTop: -EXPAND_SIZE / 2,
    width: EXPAND_SIZE,
    height: EXPAND_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.full,
  },
  number: { width: 130 },
  patient: { flex: 1 },
  date: { width: 100 },
  total: { width: 120 },
  status: { width: 100, alignItems: 'flex-start' },
  main: { flex: 1, gap: spacing.xxs },
  end: { alignItems: 'flex-end', gap: spacing.xs },
});
