import type { JSX } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { AppText } from '@/components';
import { colors, radius, spacing } from '@/theme';

/** Marks a pro-forma made with "Duplicate": the unsigned copy of another one. */
export function DuplicatedChip(): JSX.Element {
  const { t } = useTranslation();
  return (
    <View style={styles.chip}>
      <AppText variant="caption" style={styles.text}>
        {t('invoices.duplicated')}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  chip: {
    alignSelf: 'flex-start',
    paddingHorizontal: spacing.sm,
    borderWidth: 1,
    borderColor: colors.duplicate,
    borderRadius: radius.full,
    backgroundColor: colors.surface,
  },
  text: { color: colors.duplicate, fontWeight: '600', textTransform: 'uppercase' },
});
