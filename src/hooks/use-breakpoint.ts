import { useWindowDimensions } from 'react-native';

import { layout } from '@/theme';

/** `wide`: desktop web (sidebar). `medium`: tablet / small laptop. Phones are neither. */
export function useBreakpoint() {
  const { width } = useWindowDimensions();
  return {
    width,
    wide: width >= layout.wideBreakpoint,
    medium: width >= layout.mediumBreakpoint,
  };
}
