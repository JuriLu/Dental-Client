import type { JSX } from 'react';
import { Modal, Pressable, StyleSheet } from 'react-native';

import type { HelpLayerProps } from './help-layer.types';

/** Native: a see-through Modal above the screen; a tap outside the bubble, or Back, closes it. */
export function HelpLayer({ onDismiss, closeLabel, children }: HelpLayerProps): JSX.Element {
  return (
    <Modal visible transparent statusBarTranslucent navigationBarTranslucent onRequestClose={onDismiss}>
      <Pressable accessibilityRole="button" accessibilityLabel={closeLabel} style={StyleSheet.absoluteFill} onPress={onDismiss} />
      {children}
    </Modal>
  );
}
