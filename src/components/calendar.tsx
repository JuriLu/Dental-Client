import { useState, type JSX } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { fromApiDate, monthGrid, shiftMonth, toApiDate } from '@/lib/calendar/calendar';
import { useFormatters } from '@/lib/i18n/use-formatters';
import { colors, radius, spacing } from '@/theme';

import { AppText } from './app-text';
import { Icon } from './icon';

type CalendarProps = {
  /** `yyyy-MM-dd`, or null when nothing is chosen. */
  value: string | null;
  /** Inclusive limits, `yyyy-MM-dd`. */
  min: string;
  max: string;
  /** Where to open when there is no value. */
  initial: string;
  onSelect: (value: string) => void;
};

type View_ = 'years' | 'months' | 'days';

/** Month view with year and month shortcuts, so a birth date decades back is three taps away. */
export function Calendar({ value, min, max, initial, onSelect }: CalendarProps): JSX.Element {
  const { t } = useTranslation();
  const fmt = useFormatters();
  const start = fromApiDate(value ?? initial);
  const [shown, setShown] = useState({ year: start.year, month: start.month });
  const [view, setView] = useState<View_>(value ? 'days' : 'years');

  const first = fromApiDate(min);
  const last = fromApiDate(max);
  const monthName = (month: number): string => fmt.date(new Date(2000, month, 1), 'LLLL');
  // 2023-01-01 was a Sunday.
  const weekdays = Array.from({ length: 7 }, (_, i) => fmt.date(new Date(2023, 0, 1 + ((i + fmt.weekStartsOn) % 7)), 'EEEEEE'));
  const monthStart = toApiDate({ ...shown, day: 1 });
  const canGoBack = monthStart > min;
  const canGoForward = toApiDate({ ...shiftMonth(shown.year, shown.month, 1), day: 1 }) <= max;

  if (view === 'years') {
    const years = Array.from({ length: last.year - first.year + 1 }, (_, i) => last.year - i);
    // Start the list a few rows above the year in view.
    const row = Math.floor((last.year - shown.year) / 4);
    return (
      <View style={styles.body}>
        <AppText variant="bodyStrong">{t('common.chooseYear')}</AppText>
        <ScrollView style={styles.years} contentOffset={{ x: 0, y: Math.max(row - 2, 0) * CELL }}>
          <View style={styles.wrap}>
            {years.map((year) => (
              <Option
                key={year}
                label={String(year)}
                selected={year === shown.year}
                width="25%"
                onPress={() => {
                  setShown({ ...shown, year });
                  setView('months');
                }}
              />
            ))}
          </View>
        </ScrollView>
      </View>
    );
  }

  if (view === 'months') {
    return (
      <View style={styles.body}>
        <Option label={String(shown.year)} selected={false} width="100%" onPress={() => setView('years')} />
        <View style={styles.wrap}>
          {Array.from({ length: 12 }, (_, month) => (
            <Option
              key={month}
              label={monthName(month)}
              selected={month === shown.month}
              width="33.33%"
              disabled={toApiDate({ year: shown.year, month, day: 1 }) > max}
              onPress={() => {
                setShown({ ...shown, month });
                setView('days');
              }}
            />
          ))}
        </View>
      </View>
    );
  }

  return (
    <View style={styles.body}>
      <View style={styles.header}>
        <Arrow
          icon="chevron_left"
          label={t('common.previousMonth')}
          disabled={!canGoBack}
          onPress={() => setShown(shiftMonth(shown.year, shown.month, -1))}
        />
        <Pressable accessibilityRole="button" onPress={() => setView('years')} style={styles.title}>
          <AppText variant="bodyStrong">{`${monthName(shown.month)} ${shown.year}`}</AppText>
          <Icon name="expand_more" size={20} />
        </Pressable>
        <Arrow
          icon="chevron_right"
          label={t('common.nextMonth')}
          disabled={!canGoForward}
          onPress={() => setShown(shiftMonth(shown.year, shown.month, 1))}
        />
      </View>
      <View style={styles.week}>
        {weekdays.map((day) => (
          <AppText key={day} variant="caption" tone="muted" align="center" style={styles.day}>
            {day}
          </AppText>
        ))}
      </View>
      {monthGrid(shown.year, shown.month, fmt.weekStartsOn).map((week, rowIndex) => (
        <View key={rowIndex} style={styles.week}>
          {week.map((day, column) => {
            if (day === null) return <View key={column} style={styles.day} />;
            const date = toApiDate({ ...shown, day });
            const disabled = date < min || date > max;
            const selected = date === value;
            return (
              <Pressable
                key={column}
                accessibilityRole="button"
                accessibilityLabel={fmt.date(new Date(shown.year, shown.month, day), 'd MMMM yyyy')}
                accessibilityState={{ selected, disabled }}
                disabled={disabled}
                onPress={() => onSelect(date)}
                style={({ pressed }) => [styles.day, styles.dayButton, pressed && styles.pressed, selected && styles.selected]}>
                <AppText tone={disabled ? 'muted' : selected ? 'primary' : 'default'} variant={selected ? 'bodyStrong' : 'body'}>
                  {day}
                </AppText>
              </Pressable>
            );
          })}
        </View>
      ))}
    </View>
  );
}

type OptionProps = { label: string; selected: boolean; width: `${number}%`; disabled?: boolean; onPress: () => void };

function Option({ label, selected, width, disabled = false, onPress }: OptionProps): JSX.Element {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected, disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.option, { width }, pressed && styles.pressed, selected && styles.selected]}>
      <AppText tone={disabled ? 'muted' : selected ? 'primary' : 'default'}>{label}</AppText>
    </Pressable>
  );
}

type ArrowProps = { icon: 'chevron_left' | 'chevron_right'; label: string; disabled: boolean; onPress: () => void };

function Arrow({ icon, label, disabled, onPress }: ArrowProps): JSX.Element {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.arrow, pressed && styles.pressed]}>
      <Icon name={icon} size={24} color={disabled ? colors.textMuted : colors.text} />
    </Pressable>
  );
}

const CELL = 44;

const styles = StyleSheet.create({
  body: { gap: spacing.sm },
  years: { height: CELL * 6 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap' },
  option: { height: CELL, alignItems: 'center', justifyContent: 'center', borderRadius: radius.md },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  title: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, padding: spacing.sm },
  arrow: { width: CELL, height: CELL, alignItems: 'center', justifyContent: 'center', borderRadius: radius.full },
  week: { flexDirection: 'row' },
  day: { flex: 1 },
  dayButton: { height: CELL - 4, alignItems: 'center', justifyContent: 'center', borderRadius: radius.full },
  selected: { backgroundColor: colors.primarySoft },
  pressed: { backgroundColor: colors.surfaceMuted },
});
