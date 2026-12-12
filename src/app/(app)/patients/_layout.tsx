import { Stack } from 'expo-router/stack';
import { useTranslation } from 'react-i18next';
import type { JSX } from 'react';

import { useStackScreenOptions } from '@/lib/navigation/stack-options';

// Opening a page from another section still puts the list under it, so there is a way back.
export const unstable_settings = { initialRouteName: 'index' };

export default function PatientsLayout(): JSX.Element {
  const { t } = useTranslation();
  const screenOptions = useStackScreenOptions();
  return (
    <Stack screenOptions={screenOptions}>
      <Stack.Screen name="index" options={{ title: t('nav.patients') }} />
      <Stack.Screen name="new" options={{ title: t('patients.newPatient') }} />
      <Stack.Screen name="[id]/index" options={{ title: t('patients.patientDetails') }} />
      <Stack.Screen name="[id]/edit" options={{ title: t('patients.editPatient') }} />
    </Stack>
  );
}
