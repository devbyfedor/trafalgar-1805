/**
 * The atlas's cells, apart from the atlas itself (`atlas.ts`, which needs
 * the renderer): the painters' workers read them too, to refuse a drawing
 * that would not fit its cell.
 */

export const ATLAS = 2048;

export interface CellSize {
  /** The main truck's height drawn, device px. */
  px: number;
  w: number;
  h: number;
}

export const CELLS: readonly CellSize[] = [
  { px: 48, w: 120, h: 84 },
  { px: 96, w: 232, h: 160 },
  { px: 192, w: 456, h: 312 },
  { px: 432, w: 1024, h: 680 },
];

/** The cell of a drawn size (the main truck's height, device px), or -1. */
export const cellOf = (truckPx: number): number =>
  CELLS.findIndex((c) => c.px === truckPx);
