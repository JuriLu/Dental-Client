import { Platform, type PressableStateCallbackType, type ViewStyle } from 'react-native';

import { motion, shadows } from '@/theme';

export type GlowTone = 'brand' | 'danger';

/** react-native-web adds `hovered` to the Pressable state; it is not in the RN types. */
export function isHovered(state: PressableStateCallbackType): boolean {
  return !!(state as PressableStateCallbackType & { hovered?: boolean }).hovered;
}

/** Eases the lift and glow in and out (web only; native switches at once). */
export const hoverTransition: ViewStyle =
  Platform.OS === 'web'
    ? // CSS transition props are understood by react-native-web but missing from ViewStyle.
      ({
        transitionProperty: 'transform, box-shadow, background-color',
        transitionDuration: `${motion.base}ms`,
        transitionTimingFunction: 'ease',
      } as ViewStyle)
    : {};

/**
 * The button feel of the whole app: hover lifts and glows, press settles down again.
 * Touch screens have no hover, so there the glow shows while the finger is down.
 */
export function hoverEffect(state: PressableStateCallbackType, tone: GlowTone = 'brand'): ViewStyle | null {
  const boxShadow = tone === 'danger' ? shadows.glowDanger : shadows.glow;
  if (state.pressed) return { boxShadow, transform: [{ translateY: 1 }] };
  if (isHovered(state)) return { boxShadow, transform: [{ translateY: -3 }] };
  return null;
}
