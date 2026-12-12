import { useLocalSearchParams } from 'expo-router';
import type { JSX } from 'react';

import { EditServiceScreen } from '@/screens/services';

export default function EditServiceRoute(): JSX.Element {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <EditServiceScreen key={id} id={id} />;
}
