import { useWindowDimensions } from 'react-native';

import { layout } from '@/theme';

export type Breakpoint = {
  width: number;
  /** Desktop web: sidebar navigation. */
  wide: boolean;
  /** Tablet / small laptop: two-column forms and tables. Phones are neither. */
  medium: boolean;
};

export function useBreakpoint(): Breakpoint {
  const { width } = useWindowDimensions();
  return {
    width,
    wide: width >= layout.wideBreakpoint,
    medium: width >= layout.mediumBreakpoint,
  };
}
