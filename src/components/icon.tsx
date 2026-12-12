import { SymbolView, type AndroidSymbol } from 'expo-symbols';
import type { ColorValue, StyleProp, ViewStyle } from 'react-native';
import type { JSX } from 'react';

import { colors } from '@/theme';

export type IconName = AndroidSymbol;

type IconProps = {
  /** Material Symbols name — https://fonts.google.com/icons */
  name: IconName;
  size?: number;
  color?: ColorValue;
  style?: StyleProp<ViewStyle>;
};

/** Material Symbols on Android and web (the app ships no iOS build). Decorative by default. */
export function Icon({ name, size = 22, color = colors.text, style }: IconProps): JSX.Element {
  return (
    <SymbolView
      name={{ android: name, web: name }}
      size={size}
      tintColor={color}
      style={[{ width: size, height: size }, style]}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    />
  );
}
