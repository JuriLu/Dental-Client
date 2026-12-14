import { useLocalSearchParams } from 'expo-router';
import type { JSX } from 'react';

import { InvoiceDetailScreen } from '@/screens/invoices';

export default function InvoiceRoute(): JSX.Element {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <InvoiceDetailScreen key={id} id={id} />;
}
