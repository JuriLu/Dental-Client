import type { JSX, PropsWithChildren } from 'react';
import { Modal } from 'react-native';

type ConfirmLayerProps = PropsWithChildren<{ onDismiss: () => void }>;

/** Web: a Modal keeps keyboard focus inside the popover and closes on Escape. */
export function ConfirmLayer({ onDismiss, children }: ConfirmLayerProps): JSX.Element {
  return (
    <Modal visible transparent animationType="fade" onRequestClose={onDismiss}>
      {children}
    </Modal>
  );
}
