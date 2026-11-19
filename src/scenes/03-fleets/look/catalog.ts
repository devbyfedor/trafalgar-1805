import {
  BRITISH_APPROACH,
  BRITISH_DAWN,
  BRITISH_FORENOON,
  BRITISH_THREE_DECKER,
} from "./fleet";
import { FRENCH_74, FRENCH_DAWN, FRENCH_FORENOON } from "./french";
import type { PaintKind } from "./paints";
import type { LookType, Moment } from "./types";

/**
 * Scene 3's drawings by type (the brief's `<concept>`: one drawing per
 * type), each with her fleet's moments at the hours the scene shows: first
 * light, about 11.00, and 11.30–11.40 (the British colours up). The lab,
 * the studio and, from A3, the scene take their types from here; which
 * ship wears which drawing and paint is `roster.ts`.
 */

export type Side = "british" | "allied";

export interface Moments {
  dawn: Moment;
  forenoon: Moment;
  approach: Moment;
}

export interface Entry {
  id: string;
  type: LookType;
  side: Side;
  moments: Moments;
  /** The paints ships of this drawing wear, for the lab's comparison. */
  paints?: readonly PaintKind[];
}

/** Her fleet's heading at each hour (history-notes, "Positions and headings by the hour"). */
export const HEADING: Record<Side, { dawn: number; forenoon: number }> = {
  british: { dawn: 47, forenoon: 58 },
  allied: { dawn: 182, forenoon: 0 },
};

/** The fly-to's three-quarter view on her lit side, the eye's bearing from her head. */
export const LIT_SIDE: Record<Side, { dawn: number; forenoon: number }> = {
  british: { dawn: 52, forenoon: 125 },
  allied: { dawn: 300, forenoon: 140 },
};

const FRENCH: Moments = {
  dawn: FRENCH_DAWN,
  forenoon: FRENCH_FORENOON,
  approach: FRENCH_FORENOON,
};

export const CATALOG: Entry[] = [
  {
    id: "british-three-decker",
    type: BRITISH_THREE_DECKER,
    side: "british",
    moments: {
      dawn: BRITISH_DAWN,
      forenoon: BRITISH_FORENOON,
      approach: BRITISH_APPROACH,
    },
  },
  {
    id: "french-74",
    type: FRENCH_74,
    side: "allied",
    moments: FRENCH,
    paints: ["double", "broad-yellow", "broad-red", "black"],
  },
];

/** Old names of the lab's two first types. */
const ALIAS: Record<string, string> = {
  british: "british-three-decker",
  french: "french-74",
};

export function entryOf(id: string | null | undefined): Entry {
  const key = ALIAS[id ?? ""] ?? id ?? "";
  return CATALOG.find((e) => e.id === key) ?? CATALOG[0];
}
