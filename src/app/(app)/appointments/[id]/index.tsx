import { useLocalSearchParams } from 'expo-router';
import type { JSX } from 'react';

import { AppointmentDetailScreen } from '@/screens/appointments';

export default function AppointmentRoute(): JSX.Element {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <AppointmentDetailScreen key={id} id={id} />;
}
