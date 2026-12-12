/**
 * In-app confirmation for consequential actions (delete, sign out). This is only the state;
 * <ConfirmHost> in the root layout draws it. The same popover is used on web and Android.
 */
export type ConfirmRequest = {
  message: string;
  confirmLabel?: string;
};

type Pending = ConfirmRequest & { resolve: (confirmed: boolean) => void };

let pending: Pending | null = null;
const listeners = new Set<() => void>();

function setPending(next: Pending | null): void {
  pending = next;
  for (const listener of listeners) listener();
}

export const confirmStore = {
  subscribe(listener: () => void): () => void {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
  current(): ConfirmRequest | null {
    return pending;
  },
  /** Closes the popover and gives the waiting caller its answer. */
  answer(confirmed: boolean): void {
    const request = pending;
    if (!request) return;
    setPending(null);
    request.resolve(confirmed);
  },
};

/** Ask the user before doing something that cannot be taken back lightly. */
export function confirmAsync(message: string, confirmLabel?: string): Promise<boolean> {
  confirmStore.answer(false); // only one question at a time
  return new Promise((resolve) => {
    setPending({ message, ...(confirmLabel === undefined ? {} : { confirmLabel }), resolve });
  });
}
