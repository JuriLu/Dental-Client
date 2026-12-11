import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet } from 'react-native';
import type { Stack } from 'expo-router/stack';
import type { ComponentProps, JSX } from 'react';

import { useBreakpoint } from '@/hooks/use-breakpoint';
import { colors, gradients, type } from '@/theme';

type ScreenOptions = NonNullable<ComponentProps<typeof Stack>['screenOptions']>;

function GradientHeader(): JSX.Element {
  const g = gradients.brand;
  return <LinearGradient colors={g.colors} locations={g.locations} start={g.start} end={g.end} style={StyleSheet.absoluteFill} />;
}

/**
 * Header look shared by every section stack:
 * phones / narrow web → purple gradient bar; wide web (sidebar visible) → quiet white bar.
 */
export function useStackScreenOptions(): ScreenOptions {
  const { wide } = useBreakpoint();
  if (wide) {
    return {
      headerStyle: { backgroundColor: colors.surface },
      headerTintColor: colors.text,
      headerTitleStyle: { ...type.title, color: colors.text },
      headerShadowVisible: false,
      contentStyle: { backgroundColor: colors.background },
    };
  }
  return {
    headerBackground: GradientHeader,
    headerTintColor: colors.onPrimary,
    headerTitleStyle: { ...type.headline, color: colors.onPrimary },
    headerShadowVisible: false,
    headerBackButtonDisplayMode: 'minimal',
    contentStyle: { backgroundColor: colors.background },
  };
}
