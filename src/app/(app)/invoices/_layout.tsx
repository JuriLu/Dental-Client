import { Stack } from 'expo-router/stack';
import { useTranslation } from 'react-i18next';

import { useStackScreenOptions } from '@/lib/navigation/stack-options';

export default function InvoicesLayout() {
  const { t } = useTranslation();
  const screenOptions = useStackScreenOptions();
  return (
    <Stack screenOptions={screenOptions}>
      <Stack.Screen name="index" options={{ title: t('nav.invoices') }} />
    </Stack>
  );
}
