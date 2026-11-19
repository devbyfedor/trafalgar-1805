import { VICTORY_1805 } from "@/components/ship/specs/victory-1805";
import type { FlagShow, LookPaint, LookType, Moment } from "./types";

/**
 * Scene 3's types and their moments (A2 part 1: the British three-decker
 * and the French 74). The look follows docs/history-notes.md, "Scene 3:
 * the fleets and the plan": "How the British fleet looked" (hulls, flags,
 * sails), "How the French ships looked", "Wind, swell and sea" and "The
 * light on the ships and the views". Every choice the history leaves open
 * is recorded in docs/decisions.md, "Scene 3, stage A, A2".
 */

// ---- The British three-decker: the Victory as at Trafalgar ----------------

const V = VICTORY_1805.paint;

/**
 * Scene 1's paint (the museum's survey, `victory-1805.ts`) given as the
 * pigments the print lays: the ochre and the black are scene 1's, the
 * canvas a warm white the light and the paper bring down to scene 1's
 * tone.
 */
export const BRITISH_PAINT: LookPaint = {
  hull: V.hull,
  band: V.band,
  bandStyle: "chequer",
  broadBand: null,
  portLid: V.portLid,
  copper: V.copper,
  inboard: "#734535",
  deck: "#a99779",
  hammocks: "#d6cfbf",
  lowerMast: V.lowerMast,
  hoops: V.lowerMast,
  spar: V.spar,
  sparDark: V.sparDark,
  canvas: "#f3eee3",
  seam: V.canvas.seam,
  rope: V.rigging.standing,
  running: V.rigging.running,
  sternGround: V.sternBase,
  sternTrim: V.sternTrim,
  glass: V.glass,
  figurehead: V.figurehead,
  // The beakhead bulkhead's blue (victory-hull.md, medium-low), as a
  // print's restrained wash rather than scene 1's full colour.
  beakhead: "#4b5d74",
  boats: ["#d9d4c7", "#c9a253", "#56603f"],
};

export const BRITISH_THREE_DECKER: LookType = {
  id: "british-three-decker",
  label: "British three-decker (the Victory)",
  spec: VICTORY_1805,
  /**
   * Her breadths (docs/research/scene-03/ship-forms.md, items 12–14): the
   * extreme 15.8 m at the main wale; about 0.75 of it at the upper deck and
   * 0.7 at the top of the side; the deck's plan full from 0.42 to 0.76 of
   * her length, 0.73 at the transom; the bow full at the deck, rounder at
   * the water.
   */
  form: {
    beam: 15.8,
    section: [
      [0, 0.985],
      [2.3, 1],
      [3.9, 0.9],
      [5.5, 0.76],
      [8.8, 0.71],
      [13.4, 0.66],
    ],
    middle: [0.42, 0.76],
    bowFullWater: 2.2,
    bowFull: 4,
    runFull: 1.6,
    sternShare: 0.73,
    bulwark: 1.7,
  },
  stern: {
    tiers: [
      { y0: 5.35, y1: 6.75, lights: 10 },
      { y0: 7.75, y1: 9.15, lights: 9 },
      { y0: 10.15, y1: 11.45, lights: 9 },
    ],
    counter: [2.6, 4.95],
    lanterns: 3,
    name: true,
    galleryOut: 1.0,
  },
  paint: BRITISH_PAINT,
};

/**
 * Bearing up, about 6.00–6.45 and through the first hour (history-notes,
 * "How the British fleet looked: sails"): all sail, studding sails on the
 * weather (larboard) side first, the Victory's on her foremast only. The
 * wind about 280° (from), on her larboard quarter on 047°: the yards
 * braced a quarter round, the lee (starboard) yardarms aft. Ports closed;
 * Nelson's flag at the fore from first light; no colours yet.
 */
export const BRITISH_DAWN: Moment = {
  id: "british-dawn",
  brace: { fore: 24, main: 24, mizzen: 28 },
  square: {},
  headsails: {},
  spanker: true,
  studding: [
    { mast: "fore", side: -1, sails: ["lower", "topmast", "topgallant"] },
  ],
  flags: [
    {
      design: "vice-admiral-white",
      at: { kind: "masthead", mast: "fore" },
      hoist: 3.6,
      fly: 5.4,
    },
  ],
  windTo: 100,
  portsOpen: false,
};

/**
 * About 11.00, on 058°: the wind backed toward 250° (from), nearly astern;
 * the yards nearly square; the Victory's studding sails on both sides of
 * her foremast by late morning (James). Still no colours (hoisted
 * 11.30–11.40).
 */
export const BRITISH_FORENOON: Moment = {
  ...BRITISH_DAWN,
  id: "british-forenoon",
  brace: { fore: 8, main: 8, mizzen: 12 },
  studding: [
    { mast: "fore", side: -1, sails: ["lower", "topmast", "topgallant"] },
    { mast: "fore", side: 1, sails: ["lower", "topmast", "topgallant"] },
  ],
  windTo: 70,
};

/**
 * The British two-deckers (74s, 64s, the 80-gun Tonnant) bearing up at
 * dawn: all sail with royals, studding sails on the weather (larboard)
 * side on the fore and main masts, the lower one on the fore only (the
 * Neptune set royals and topgallant studding sails, then lower and topmast
 * ones; the Téméraire had lower, topmast and topgallant studding sails to
 * larboard: history-notes, "How the British fleet looked: sails"). No
 * admiral's flag; no colours yet.
 */
export const BRITISH_TWO_DECK_DAWN: Moment = {
  ...BRITISH_DAWN,
  id: "british-two-deck-dawn",
  studding: [
    { mast: "fore", side: -1, sails: ["lower", "topmast", "topgallant"] },
    { mast: "main", side: -1, sails: ["topmast", "topgallant"] },
  ],
  flags: [],
};

/** About 11.00, on 058°, the wind nearly astern: the yards nearly square, larboard studding sails still set. */
export const BRITISH_TWO_DECK_FORENOON: Moment = {
  ...BRITISH_TWO_DECK_DAWN,
  id: "british-two-deck-forenoon",
  brace: BRITISH_FORENOON.brace,
  windTo: BRITISH_FORENOON.windTo,
};

/** 11.30–11.40: the white ensign at the peak and a jack on the fore topgallant stay, a two-decker's size. */
export const BRITISH_TWO_DECK_APPROACH: Moment = {
  ...BRITISH_TWO_DECK_FORENOON,
  id: "british-two-deck-approach",
  flags: [
    { design: "white-ensign", at: { kind: "gaffPeak" }, hoist: 5.0, fly: 9.4 },
    {
      design: "union-flag",
      at: { kind: "stay", mast: "fore", along: 0.22 },
      hoist: 2.2,
      fly: 3.1,
    },
  ],
};

/**
 * The three-deckers' hours without an admiral's flag: the roster hoists each
 * flag officer's own (history-notes, "How the British fleet looked: flags":
 * Nelson's at the Victory's fore, Collingwood's plain blue at the Royal
 * Sovereign's fore, Northesk's white with the red cross at the Britannia's
 * mizzen; none in the Téméraire, Neptune, Dreadnought or Prince).
 */
export const BRITISH_THREE_DECK_DAWN: Moment = {
  ...BRITISH_DAWN,
  id: "british-three-deck-dawn",
  flags: [],
};
export const BRITISH_THREE_DECK_FORENOON: Moment = {
  ...BRITISH_FORENOON,
  id: "british-three-deck-forenoon",
  flags: [],
};

/** The admirals' flags, by the roster (sizes as Nelson's, 3.6 by 5.4 m). */
export const FLAG_NELSON = {
  design: "vice-admiral-white",
  at: { kind: "masthead", mast: "fore" },
  hoist: 3.6,
  fly: 5.4,
} as const satisfies FlagShow;
export const FLAG_COLLINGWOOD = {
  design: "admiral-blue",
  at: { kind: "masthead", mast: "fore" },
  hoist: 3.6,
  fly: 5.4,
} as const satisfies FlagShow;
export const FLAG_NORTHESK = {
  design: "vice-admiral-white",
  at: { kind: "masthead", mast: "mizzen" },
  hoist: 3.2,
  fly: 4.8,
} as const satisfies FlagShow;

/** 11.30–11.40, the approach: the white ensign at the peak, a jack on the fore topgallant stay. */
export const BRITISH_APPROACH: Moment = {
  ...BRITISH_FORENOON,
  id: "british-approach",
  flags: [
    ...BRITISH_FORENOON.flags,
    { design: "white-ensign", at: { kind: "gaffPeak" }, hoist: 5.6, fly: 10.4 },
    {
      design: "union-flag",
      at: { kind: "stay", mast: "fore", along: 0.22 },
      hoist: 2.3,
      fly: 3.3,
    },
  ],
};

/** 11.30–11.40 for a three-decker, her colours up, the admiral's flag left to the roster. */
export const BRITISH_THREE_DECK_APPROACH: Moment = {
  ...BRITISH_APPROACH,
  id: "british-three-deck-approach",
  flags: BRITISH_APPROACH.flags.filter(
    (f) => f.design !== "vice-admiral-white",
  ),
};
