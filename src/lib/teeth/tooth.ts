/** Teeth in FDI notation: two digits, quadrant then position (e.g. 16 = upper right first molar). */

export type ToothPosition = 'upperRight' | 'upperLeft' | 'lowerLeft' | 'lowerRight';

export type ToothInfo = {
  position: ToothPosition;
  /** 1–8 from the middle of the mouth (1–5 for a baby tooth). */
  index: number;
  /** A baby tooth (quadrants 5–8). */
  primary: boolean;
};

/** By quadrant digit; 5–8 repeat 1–4 for baby teeth. */
const POSITIONS: readonly ToothPosition[] = ['upperRight', 'upperLeft', 'lowerLeft', 'lowerRight'];

/** How many teeth are printed or shown on one row. */
export const TEETH_PER_ROW = 5;

/** What `code` means, or null when it is not a tooth number. */
export function toothInfo(code: string): ToothInfo | null {
  if (!/^(?:[1-4][1-8]|[5-8][1-5])$/.test(code)) return null;
  const quadrant = Number(code[0]);
  const position = POSITIONS[(quadrant - 1) % 4];
  return position ? { position, index: Number(code[1]), primary: quadrant > 4 } : null;
}

/** The teeth in a saved text such as "16, 26". */
export function parseTeeth(text: string): string[] {
  return text.split(/[\s,;]+/).filter(Boolean);
}

/** How a list of teeth is saved: "16, 26", each tooth once. */
export function joinTeeth(teeth: readonly string[]): string {
  return [...new Set(teeth)].join(', ');
}

/** `items` in rows of at most `size`. */
export function inRows<T>(items: readonly T[], size: number = TEETH_PER_ROW): T[][] {
  const rows: T[][] = [];
  for (let i = 0; i < items.length; i += size) rows.push(items.slice(i, i + size));
  return rows;
}
