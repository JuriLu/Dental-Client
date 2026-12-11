import { Image } from 'expo-image';
import { StyleSheet, View } from 'react-native';
import type { JSX } from 'react';

import { colors, radius } from '@/theme';

import { AppText } from './app-text';

type AvatarProps = { name: string; photoUrl?: string | null; size?: number; inverted?: boolean };

function initials(name: string): string {
  return name
    .replace(/^dr\.?\s+/i, '')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]!.toUpperCase())
    .join('');
}

export function Avatar({ name, photoUrl, size = 40, inverted = false }: AvatarProps): JSX.Element {
  const box = { width: size, height: size, borderRadius: radius.full };
  if (photoUrl) {
    return <Image source={photoUrl} style={box} contentFit="cover" accessibilityLabel={name} />;
  }
  return (
    <View
      style={[styles.fallback, box, inverted && styles.inverted]}
      accessibilityRole="image"
      accessibilityLabel={name}>
      <AppText
        variant={size >= 48 ? 'headline' : 'label'}
        tone={inverted ? 'onPrimary' : 'primary'}
        style={{ fontSize: Math.round(size * 0.38) }} // scales with the circle
      >
        {initials(name)}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  fallback: { alignItems: 'center', justifyContent: 'center', backgroundColor: colors.primarySoft },
  inverted: { backgroundColor: colors.onPrimarySubtle },
});
