import { useState } from 'react';

export type Selection = {
  /** Selecting mode is on: rows show a tick box and a press picks them. */
  active: boolean;
  /** The picked ids that are still in the list. */
  selected: string[];
  has: (id: string) => boolean;
  toggle: (id: string) => void;
  /** Turns the mode on with this row already picked (press and hold). */
  begin: (id: string) => void;
  /** Turns the mode on or off; leaving it forgets what was picked. */
  toggleMode: () => void;
  exit: () => void;
};

/**
 * Multi-select for a list. `visibleIds` are the rows on screen: what was picked but has since gone (deleted, or filtered
 * away by a new search) no longer counts, so a bulk action never touches a row the owner cannot see.
 */
export function useSelection(visibleIds: readonly string[]): Selection {
  const [active, setActive] = useState(false);
  const [picked, setPicked] = useState<ReadonlySet<string>>(new Set());
  const visible = new Set(visibleIds);
  const selected = [...picked].filter((id) => visible.has(id));

  function exit(): void {
    setActive(false);
    setPicked(new Set());
  }

  return {
    active,
    selected,
    has: (id) => picked.has(id) && visible.has(id),
    toggle: (id) =>
      setPicked((current) => {
        const next = new Set(current);
        if (!next.delete(id)) next.add(id);
        return next;
      }),
    begin: (id) => {
      setActive(true);
      setPicked(new Set([id]));
    },
    toggleMode: () => (active ? exit() : setActive(true)),
    exit,
  };
}
