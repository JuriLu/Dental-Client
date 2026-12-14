import type { JSX } from 'react';
import { createPortal } from 'react-dom';
import { StyleSheet, View } from 'react-native';

import type { HelpLayerProps } from './help-layer.types';

/**
 * Web: drawn on the page body so no card or scroll view can clip it. It lets the pointer through, so the
 * "?" underneath keeps its hover (a Modal would take it away and the bubble would flicker).
 */
export function HelpLayer({ children }: HelpLayerProps): JSX.Element {
  return createPortal(<View style={styles.layer}>{children}</View>, document.body);
}

const styles = StyleSheet.create({
  // `fixed` is understood by react-native-web but missing from the RN types.
  layer: { position: 'fixed' as 'absolute', top: 0, right: 0, bottom: 0, left: 0, zIndex: 1000, pointerEvents: 'none' },
});
