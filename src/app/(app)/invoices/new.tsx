import { useLocalSearchParams } from 'expo-router';
import type { JSX } from 'react';

import { NewInvoiceScreen } from '@/screens/invoices';

/** `patientId`: for this patient · `appointmentId`: from this visit · `from`: a copy of this invoice. */
type Params = { patientId?: string; appointmentId?: string; from?: string };

export default function NewInvoiceRoute(): JSX.Element {
  const { patientId, appointmentId, from } = useLocalSearchParams<Params>();
  return (
    <NewInvoiceScreen
      key={`${patientId}-${appointmentId}-${from}`}
      patientId={patientId || undefined}
      appointmentId={appointmentId || undefined}
      fromInvoiceId={from || undefined}
    />
  );
}
