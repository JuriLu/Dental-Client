import '@/lib/i18n';

import { QueryClientProvider } from '@tanstack/react-query';
import { Stack } from 'expo-router/stack';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { BlurTargetView } from 'expo-blur';
import { type JSX, useEffect, useRef } from 'react';
import { StyleSheet, type ViewInstance } from 'react-native';

import { queryClient } from '@/lib/api/query-client';
import { useAppFocus } from '@/lib/api/use-app-focus';
import { AuthProvider, useAuth } from '@/lib/auth/auth-context';
import { useQueryToasts } from '@/lib/toast/use-query-toasts';
import { ConfirmHost } from '@/components/confirm-host';
import { ToastHost } from '@/components/toast-host';
import { colors } from '@/theme';

SplashScreen.preventAutoHideAsync();

export default function RootLayout(): JSX.Element {
  // What the confirmation popover blurs.
  const appRef = useRef<ViewInstance>(null);
  useAppFocus();
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <BlurTargetView ref={appRef} style={styles.app}>
          <RootNavigator />
        </BlurTargetView>
        <ConfirmHost blurTarget={appRef} />
        <ToastHost />
      </AuthProvider>
    </QueryClientProvider>
  );
}

function RootNavigator(): JSX.Element | null {
  const { status } = useAuth();
  useQueryToasts();

  useEffect(() => {
    if (status !== 'loading') SplashScreen.hideAsync();
  }, [status]);

  // Keep the splash screen up until we know whether a session exists (no login-screen flash).
  if (status === 'loading') return null;

  const signedIn = status === 'signedIn';
  return (
    <>
      <StatusBar style="light" />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }}>
        <Stack.Protected guard={signedIn}>
          <Stack.Screen name="(app)" />
        </Stack.Protected>
        <Stack.Protected guard={!signedIn}>
          <Stack.Screen name="login" />
        </Stack.Protected>
      </Stack>
    </>
  );
}

const styles = StyleSheet.create({
  app: { flex: 1 },
});
