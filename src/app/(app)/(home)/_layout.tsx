import { Stack } from 'expo-router/stack';

import { useStackScreenOptions } from '@/lib/navigation/stack-options';

export default function HomeLayout() {
  const screenOptions = useStackScreenOptions();
  return (
    <Stack screenOptions={screenOptions}>
      {/* The dashboard draws its own gradient hero instead of a header bar. */}
      <Stack.Screen name="index" options={{ headerShown: false }} />
    </Stack>
  );
}
