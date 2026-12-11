import { Stack } from 'expo-router/stack';
import type { JSX } from 'react';

import { useStackScreenOptions } from '@/lib/navigation/stack-options';

export default function HomeLayout(): JSX.Element {
  const screenOptions = useStackScreenOptions();
  return (
    <Stack screenOptions={screenOptions}>
      {/* The dashboard draws its own gradient hero instead of a header bar. */}
      <Stack.Screen name="index" options={{ headerShown: false }} />
    </Stack>
  );
}
