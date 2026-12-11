import { LinearGradient } from 'expo-linear-gradient';
import type { PropsWithChildren } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';

import { gradients } from '@/theme';

type GradientBackgroundProps = PropsWithChildren<{
  variant?: keyof typeof gradients;
  style?: StyleProp<ViewStyle>;
}>;

export function GradientBackground({ variant = 'brand', style, children }: GradientBackgroundProps) {
  const g = gradients[variant];
  return (
    <LinearGradient colors={g.colors} locations={g.locations} start={g.start} end={g.end} style={style}>
      {children}
    </LinearGradient>
  );
}
