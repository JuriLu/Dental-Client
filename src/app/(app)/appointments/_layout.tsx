import { Stack } from 'expo-router/stack';
import { useTranslation } from 'react-i18next';
import type { JSX } from 'react';

import { useStackScreenOptions } from '@/lib/navigation/stack-options';

export default function AppointmentsLayout(): JSX.Element {
  const { t } = useTranslation();
  const screenOptions = useStackScreenOptions();
  return (
    <Stack screenOptions={screenOptions}>
      <Stack.Screen name="index" options={{ title: t('nav.appointments') }} />
    </Stack>
  );
}
