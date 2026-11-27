import { BRITISH_64, BRITISH_74 } from "./british";
import {
  BRIG_DAWN,
  BRIG_FORENOON,
  BRITISH_CUTTER,
  BRITISH_SCHOONER,
  CUTTER_APPROACH,
  CUTTER_DAWN,
  CUTTER_FORENOON,
  FRENCH_BRIG,
  SCHOONER_APPROACH,
  SCHOONER_DAWN,
  SCHOONER_FORENOON,
} from "./craft";
import {
  BRITISH_APPROACH,
  BRITISH_DAWN,
  BRITISH_FORENOON,
  BRITISH_PAINT,
  BRITISH_THREE_DECK_APPROACH,
  BRITISH_THREE_DECK_DAWN,
  BRITISH_THREE_DECK_FORENOON,
  BRITISH_THREE_DECKER,
  BRITISH_TWO_DECK_APPROACH,
  BRITISH_TWO_DECK_DAWN,
  BRITISH_TWO_DECK_FORENOON,
  FLAG_COLLINGWOOD,
  FLAG_NELSON,
  FLAG_NORTHESK,
} from "./fleet";
import {
  FRENCH_74,
  FRENCH_DAWN,
  FRENCH_FORENOON,
  FRENCH_PAINT,
} from "./french";
import { FRENCH_80 } from "./french80";
import {
  BRITISH_FRIGATE,
  BRITISH_FRIGATE_APPROACH,
  BRITISH_FRIGATE_DAWN,
  BRITISH_FRIGATE_FORENOON,
  FRENCH_FRIGATE,
} from "./frigates";
import {
  inPaint,
  type PaintKind,
  type RedLids,
  SPANISH_PAINT,
  withRedLids,
} from "./paints";
import { type Nation, ROSTER } from "./roster";
import { SPANISH_64, SPANISH_74, SPANISH_80 } from "./spanish";
import {
  SPANISH_DAWN,
  SPANISH_FORENOON,
  SPANISH_FORENOON_TOPGALLANTS,
  TRINIDAD_FORENOON,
} from "./spanish-moments";
import { RAYO, SPANISH_THREE_DECKER } from "./spanish3";
import { TRINIDAD } from "./trinidad";
import type { LookPaint, LookType, Moment } from "./types";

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
  /**
   * The paint her sheets are drawn in, one her own ships wore (A2 part 2's
   * review, S1); none: the type's own.
   */
  paint?: PaintKind;
  /** Red lids on these tiers, where the ship her sheets show had them. */
  redLids?: RedLids;
}

/** The type as her sheets draw her: in her sheets' paint. */
export function sheetType(e: Entry): LookType {
  const t = e.paint ? inPaint(e.type, e.paint) : e.type;
  return e.redLids ? withRedLids(t, e.redLids) : t;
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

export const FRENCH: Moments = {
  dawn: FRENCH_DAWN,
  forenoon: FRENCH_FORENOON,
  approach: FRENCH_FORENOON,
};

export const BRITISH_TWO_DECK: Moments = {
  dawn: BRITISH_TWO_DECK_DAWN,
  forenoon: BRITISH_TWO_DECK_FORENOON,
  approach: BRITISH_TWO_DECK_APPROACH,
};

export const SPANISH: Moments = {
  dawn: SPANISH_DAWN,
  forenoon: SPANISH_FORENOON,
  approach: SPANISH_FORENOON,
};

export const SPANISH_TOPGALLANTS: Moments = {
  dawn: SPANISH_DAWN,
  forenoon: SPANISH_FORENOON_TOPGALLANTS,
  approach: SPANISH_FORENOON_TOPGALLANTS,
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
    id: "british-74",
    type: BRITISH_74,
    side: "british",
    moments: BRITISH_TWO_DECK,
  },
  {
    id: "british-64",
    type: BRITISH_64,
    side: "british",
    moments: BRITISH_TWO_DECK,
  },
  {
    id: "french-74",
    type: FRENCH_74,
    side: "allied",
    moments: FRENCH,
    paints: ["double", "broad-yellow", "broad-red", "black"],
  },
  {
    id: "french-80",
    type: FRENCH_80,
    side: "allied",
    moments: FRENCH,
    paints: ["double", "broad-red", "black"],
  },
  {
    id: "four-decker",
    type: TRINIDAD,
    side: "allied",
    moments: {
      dawn: SPANISH_DAWN,
      forenoon: TRINIDAD_FORENOON,
      approach: TRINIDAD_FORENOON,
    },
    paints: ["trinidad-red"],
    // The 1767 model's red lids on her first two tiers.
    redLids: ["lower", "middle"],
  },
  {
    id: "spanish-three-decker",
    type: SPANISH_THREE_DECKER,
    side: "allied",
    moments: SPANISH_TOPGALLANTS,
    paints: ["black", "red-bands", "works-red", "double"],
    // The Santa Ana's, the class's first ship, with her models' red lids
    // on the two lidded tiers.
    paint: "black",
    redLids: ["lower", "middle"],
  },
  {
    id: "rayo",
    type: RAYO,
    side: "allied",
    moments: SPANISH,
    paints: ["works-red"],
    paint: "works-red",
  },
  {
    id: "spanish-80",
    type: SPANISH_80,
    side: "allied",
    moments: SPANISH_TOPGALLANTS,
    paints: ["works-red", "double", "black"],
    // The Neptuno's and the Argonauta's.
    paint: "works-red",
  },
  {
    id: "spanish-74",
    type: SPANISH_74,
    side: "allied",
    moments: SPANISH,
    paints: ["works-red", "double", "black"],
  },
  {
    id: "spanish-64",
    type: SPANISH_64,
    side: "allied",
    moments: SPANISH,
    paints: ["works-red", "double", "black"],
    // The San Leandro's.
    paint: "works-red",
  },
];

/** The frigates and the small craft (A2 part 3), drawn by type, no cards. */
CATALOG.push(
  {
    id: "british-frigate",
    type: BRITISH_FRIGATE,
    side: "british",
    moments: {
      dawn: BRITISH_FRIGATE_DAWN,
      forenoon: BRITISH_FRIGATE_FORENOON,
      approach: BRITISH_FRIGATE_APPROACH,
    },
  },
  {
    id: "french-frigate",
    type: FRENCH_FRIGATE,
    side: "allied",
    moments: FRENCH,
    paints: ["double", "broad-yellow", "broad-red", "black"],
  },
  {
    id: "british-schooner",
    type: BRITISH_SCHOONER,
    side: "british",
    moments: {
      dawn: SCHOONER_DAWN,
      forenoon: SCHOONER_FORENOON,
      approach: SCHOONER_APPROACH,
    },
  },
  {
    id: "british-cutter",
    type: BRITISH_CUTTER,
    side: "british",
    moments: {
      dawn: CUTTER_DAWN,
      forenoon: CUTTER_FORENOON,
      approach: CUTTER_APPROACH,
    },
  },
  {
    id: "french-brig",
    type: FRENCH_BRIG,
    side: "allied",
    moments: {
      dawn: BRIG_DAWN,
      forenoon: BRIG_FORENOON,
      approach: BRIG_FORENOON,
    },
  },
);

/** Old names of the lab's two first types. */
const ALIAS: Record<string, string> = {
  british: "british-three-decker",
  french: "french-74",
};

export function entryOf(id: string | null | undefined): Entry {
  const key = ALIAS[id ?? ""] ?? id ?? "";
  return CATALOG.find((e) => e.id === key) ?? CATALOG[0];
}

const BASE: Record<Nation, LookPaint> = {
  british: BRITISH_PAINT,
  french: FRENCH_PAINT,
  spanish: SPANISH_PAINT,
};

/**
 * A ship of the line as the roster dresses her: her drawing, in her paint,
 * with her own fleet's moments (a hull taken from another nation sails as
 * her captors' ships do). Null if her drawing is not in the catalogue.
 */
export function shipLook(
  id: string,
): { entry: Entry; type: LookType; side: Side; moments: Moments } | null {
  const r = ROSTER[id];
  if (!r) return null;
  const entry = CATALOG.find((e) => e.id === r.drawing);
  if (!entry) return null;
  const base = r.nation ? BASE[r.nation] : entry.type.paint;
  const painted = r.paint ? inPaint(entry.type, r.paint, base) : entry.type;
  const lidded = r.redLids ? withRedLids(painted, r.redLids) : painted;
  const type = r.figure ? { ...lidded, figure: r.figure } : lidded;
  // A British three-decker flies her own flag officer's flag, if any.
  if (entry.id === "british-three-decker") {
    const f =
      r.flag === "nelson"
        ? FLAG_NELSON
        : r.flag === "collingwood"
          ? FLAG_COLLINGWOOD
          : r.flag === "northesk"
            ? FLAG_NORTHESK
            : null;
    const fly = (m: Moment): Moment => ({
      ...m,
      flags: f ? [f, ...m.flags] : m.flags,
    });
    return {
      entry,
      type,
      side: "british",
      moments: {
        dawn: fly(BRITISH_THREE_DECK_DAWN),
        forenoon: fly(BRITISH_THREE_DECK_FORENOON),
        approach: fly(BRITISH_THREE_DECK_APPROACH),
      },
    };
  }
  // Her own fleet's heading and sails, whoever built her hull.
  if (r.nation === "british")
    return {
      entry,
      type,
      side: "british",
      moments: entry.side === "british" ? entry.moments : BRITISH_TWO_DECK,
    };
  if (r.nation === "french")
    return { entry, type, side: "allied", moments: FRENCH };
  if (r.nation === "spanish")
    return { entry, type, side: "allied", moments: SPANISH };
  return { entry, type, side: entry.side, moments: entry.moments };
}
