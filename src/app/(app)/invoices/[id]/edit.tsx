import { useLocalSearchParams } from 'expo-router';
import type { JSX } from 'react';

import { EditInvoiceScreen } from '@/screens/invoices';

export default function EditInvoiceRoute(): JSX.Element {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <EditInvoiceScreen key={id} id={id} />;
}
