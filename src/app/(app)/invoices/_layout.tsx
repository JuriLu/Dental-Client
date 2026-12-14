import { Stack } from 'expo-router/stack';
import { useTranslation } from 'react-i18next';
import type { JSX } from 'react';

import { useStackScreenOptions } from '@/lib/navigation/stack-options';

// Opening a pro-forma from another section still puts the list under it, so there is a way back.
export const unstable_settings = { initialRouteName: 'index' };

export default function InvoicesLayout(): JSX.Element {
  const { t } = useTranslation();
  const screenOptions = useStackScreenOptions();
  return (
    <Stack screenOptions={screenOptions}>
      <Stack.Screen name="index" options={{ title: t('nav.invoices') }} />
      <Stack.Screen name="new" options={{ title: t('invoices.newInvoice') }} />
      <Stack.Screen name="[id]/index" options={{ title: t('invoices.invoiceDetails') }} />
      <Stack.Screen name="[id]/edit" options={{ title: t('invoices.editInvoice') }} />
    </Stack>
  );
}
