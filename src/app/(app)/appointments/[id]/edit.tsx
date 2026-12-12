import { useLocalSearchParams } from 'expo-router';
import type { JSX } from 'react';

import { EditAppointmentScreen } from '@/screens/appointments';

export default function EditAppointmentRoute(): JSX.Element {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <EditAppointmentScreen key={id} id={id} />;
}
