import { useEffect, type JSX, type PropsWithChildren } from 'react';
import { BackHandler, StyleSheet, View } from 'react-native';

type ConfirmLayerProps = PropsWithChildren<{ onDismiss: () => void }>;

/**
 * Native: an overlay in the app's own window, not a Modal, so the blur can reach the screen behind.
 * The Android back button cancels.
 */
export function ConfirmLayer({ onDismiss, children }: ConfirmLayerProps): JSX.Element {
  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      onDismiss();
      return true;
    });
    return () => subscription.remove();
  }, [onDismiss]);
  return (
    <View style={styles.layer} accessibilityViewIsModal>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  layer: { ...StyleSheet.absoluteFill, zIndex: 900, elevation: 900 },
});
