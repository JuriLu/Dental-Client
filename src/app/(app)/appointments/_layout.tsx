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
      <Stack.Screen name="new" options={{ title: t('appointments.newAppointment') }} />
      <Stack.Screen name="[id]/index" options={{ title: t('appointments.appointmentDetails') }} />
      <Stack.Screen name="[id]/edit" options={{ title: t('appointments.editAppointment') }} />
    </Stack>
  );
}
