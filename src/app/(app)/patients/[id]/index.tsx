import { useLocalSearchParams } from 'expo-router';
import type { JSX } from 'react';

import { PatientDetailScreen } from '@/screens/patients';

export default function PatientRoute(): JSX.Element {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <PatientDetailScreen key={id} id={id} />;
}
