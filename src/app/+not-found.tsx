import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import type { JSX } from 'react';

import { Button, EmptyState } from '@/components';
import { colors } from '@/theme';

export default function NotFoundScreen(): JSX.Element {
  const { t } = useTranslation();
  return (
    <View style={styles.container}>
      <EmptyState
        icon="search"
        title={t('notFound.title')}
        message={t('notFound.message')}
        action={<Button title={t('notFound.goHome')} icon="home" onPress={() => router.replace('/')} />}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.background },
});
