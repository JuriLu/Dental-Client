import { useLocalSearchParams } from 'expo-router';
import type { JSX } from 'react';

import { EditPatientScreen } from '@/screens/patients';

export default function EditPatientRoute(): JSX.Element {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <EditPatientScreen key={id} id={id} />;
}
