import { Stack } from 'expo-router/stack';
import type { JSX } from 'react';
import { useTranslation } from 'react-i18next';

import { useStackScreenOptions } from '@/lib/navigation/stack-options';

export default function MoreLayout(): JSX.Element {
  const { t } = useTranslation();
  const screenOptions = useStackScreenOptions();
  return (
    <Stack screenOptions={screenOptions}>
      <Stack.Screen name="index" options={{ title: t('nav.more') }} />
      <Stack.Screen name="clinic" options={{ title: t('more.clinicProfile') }} />
      <Stack.Screen name="services/index" options={{ title: t('more.services') }} />
      <Stack.Screen name="services/new" options={{ title: t('services.newService') }} />
      <Stack.Screen name="services/[id]" options={{ title: t('services.editService') }} />
      <Stack.Screen name="preferences" options={{ title: t('more.preferences') }} />
      <Stack.Screen name="components" options={{ title: t('more.componentGallery') }} />
    </Stack>
  );
}
