import type { ReactNode } from 'react';

export type HelpLayerProps = {
  onDismiss: () => void;
  /** Accessibility label of the area that closes the bubble. */
  closeLabel: string;
  children: ReactNode;
};
