import type { JSX } from 'react';
import { StyleSheet, View } from 'react-native';
import { Trans, useTranslation } from 'react-i18next';

import { AppText, HelpBubble } from '@/components';
import { colors, radius, spacing } from '@/theme';

const QUADRANTS = [
  { position: 'upperRight', permanent: '11–18', baby: '51–55' },
  { position: 'upperLeft', permanent: '21–28', baby: '61–65' },
  { position: 'lowerLeft', permanent: '31–38', baby: '71–75' },
  { position: 'lowerRight', permanent: '41–48', baby: '81–85' },
] as const;

const BABY_DIGITS = [1, 2, 3, 4, 5] as const;

const capitalised = (text: string): string => text.charAt(0).toUpperCase() + text.slice(1);

type TableProps = {
  head: readonly string[];
  rows: readonly (readonly string[])[];
  /** The column to make stand out. */
  strong: number;
};

function Table({ head, rows, strong }: TableProps): JSX.Element {
  return (
    <View style={styles.table}>
      {[head, ...rows].map((cells, row) => (
        <View key={cells.join()} style={[styles.row, row === 0 ? styles.head : row % 2 === 0 && styles.even]}>
          {cells.map((cell, column) => (
            <AppText
              key={column}
              variant={row === 0 ? 'overline' : column === strong ? 'label' : 'caption'}
              tone={row === 0 || column === strong ? 'primary' : 'default'}
              style={styles.cell}>
              {cell}
            </AppText>
          ))}
        </View>
      ))}
    </View>
  );
}

/** The "?" beside the Teeth field: how to enter baby teeth. */
export function ToothHelp(): JSX.Element {
  const { t } = useTranslation();
  const bold = { b: <AppText variant="label" /> };
  return (
    <HelpBubble label={t('toothHelp.title')}>
      <AppText variant="headline">{t('toothHelp.title')}</AppText>
      <AppText variant="caption">
        <Trans i18nKey="toothHelp.intro" components={bold} />
      </AppText>
      <Table
        head={[t('toothHelp.position'), t('toothHelp.permanent'), t('toothHelp.baby')]}
        rows={QUADRANTS.map((q) => [capitalised(t(`teeth.${q.position}`)), q.permanent, q.baby])}
        strong={2}
      />
      <AppText variant="caption">{t('toothHelp.digits')}</AppText>
      <Table
        head={[t('toothHelp.digit'), t('toothHelp.babyTooth')]}
        rows={BABY_DIGITS.map((digit) => [String(digit), capitalised(t(`teeth.b${digit}`))])}
        strong={0}
      />
      <AppText variant="caption">
        <Trans i18nKey="toothHelp.example" components={bold} />
      </AppText>
    </HelpBubble>
  );
}

const styles = StyleSheet.create({
  table: { borderWidth: 1, borderColor: colors.border, borderRadius: radius.sm, overflow: 'hidden' },
  row: { flexDirection: 'row', gap: spacing.sm, paddingHorizontal: spacing.sm, paddingVertical: spacing.xs + spacing.xxs },
  head: { backgroundColor: colors.primarySoft },
  even: { backgroundColor: colors.surfaceMuted },
  cell: { flex: 1 },
});
