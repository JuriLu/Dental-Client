import { Image } from 'expo-image';
import type { JSX } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { useClinic } from '@/hooks/use-clinic';
import { colors, radius, spacing } from '@/theme';

import { AppText } from './app-text';
import { Icon } from './icon';

/** The clinic's own logo and name; the generic tooth mark until they are set (or loaded). */
export function ClinicBrand(): JSX.Element {
  const { t } = useTranslation();
  const clinic = useClinic();
  const logo = clinic.data?.logoUrl;

  return (
    <View style={styles.brand}>
      <View style={[styles.tile, logo ? styles.tileLogo : null]}>
        {logo ? (
          <Image source={{ uri: logo }} style={styles.logo} contentFit="contain" accessibilityIgnoresInvertColors />
        ) : (
          <Icon name="dentistry" size={24} color={colors.onPrimary} />
        )}
      </View>
      <AppText variant="headline" tone="onPrimary" numberOfLines={2} style={styles.name}>
        {clinic.data?.name ?? t('common.appName')}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  brand: { flexDirection: 'row', alignItems: 'center', gap: spacing.ms },
  tile: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.md,
    borderCurve: 'continuous',
    backgroundColor: colors.onPrimarySubtle,
  },
  // Logos are usually drawn for white paper.
  tileLogo: { backgroundColor: colors.surface },
  logo: { width: 34, height: 34 },
  name: { flex: 1 },
});
