import { buildSpec } from "./build";
import { BRITISH_DAWN, BRITISH_FORENOON, BRITISH_PAINT } from "./fleet";
import { paintKind } from "./paints";
import type { LookType, Moment } from "./types";

/**
 * The British small craft (A2 part 3): the schooner Pickle and the cutter
 * Entreprenante, each her own drawing (docs/research/scene-03/forms/
 * british-small-craft.md, A and B). By the owner's rule for the frigates
 * and small craft, one reliable source per figure and no second check;
 * every figure not found there is a licence named in docs/decisions.md,
 * "Scene 3, stage A, A2 part 3". Metres; x from the aft perpendicular, y
 * above the load waterline.
 */

// ---- The schooner Pickle ----------------------------------------------------

/**
 * A Bermudian topsail schooner, 73 ft by 20 ft 7½ in (22.25 × 6.29 m;
 * Winfield): long and low, a flush deck inside a bulwark, five ports a
 * side in a pale band under the rail, a raked square transom, a plain
 * stem with a billet; two masts raking far aft, square sails on the
 * foremast only (her log), the spars Steel's merchant schooner of 110
 * tons scaled to her 127.
 */
const PICKLE_SPEC = buildSpec(
  {
    id: "british-schooner-look",
    name: "Pickle",
    nation: "britain",
    guns: 10,
    decks: 2,
    seed: 1800,
    length: 22.25,
    waterline: 20.8,
    draught: 2.9,
    sternOverhang: 0.6,
    stemOverhang: 0.85,
    sternpostRakeDeg: 17,
    sheer: { lowX: 12.5, riseAft: 0.3, riseFwd: 0.5 },
    rail: { y: 1.9, riseAft: 0.3, riseFwd: 0.5 },
    // Flush: no quarterdeck or forecastle (the breaks beyond her ends).
    forecastle: { endX: 60, rail: 0 },
    quarterdeck: { startX: -20, rail: 0 },
    copperAbove: 0.25,
    tiers: [
      {
        id: "upper",
        ports: 5,
        sill: 1.3,
        port: [0.6, 0.5],
        first: 3.6,
        last: 19.1,
        xs: [3.6, 6.7, 11.6, 14.2, 19.1],
        // The pale band along the ports, close under the rail (the 1804
        // drawing).
        band: [0.12, 0.04, 0],
        open: "all",
        rise: { riseAft: 0.3, riseFwd: 0.5 },
      },
    ],
    wales: [[0.3, 0.25]],
    // A plain knee and a small billet; no rails.
    head: { length: 1.1, figureBase: 1.25, figureTop: 2.0, rails: 0 },
    beakhead: { x: 22.6, bottom: 2.05 },
    hawse: [
      [21.4, 1.15],
      [21.8, 1.1],
    ],
    // No channels: the shrouds to chain plates outside the bulwark, the
    // deadeyes at the rail.
    channels: {
      fore: [1.9, 15.6, 17.4],
      main: [1.9, 7.6, 9.6],
    },
    cathead: { x: 21.0, y: 2.1 },
    // Her cutter on deck between the masts.
    boats: { startX: 10.8, endX: 14.4, rise: -0.6 },
    sternTiers: 0,
    lanterns: 0,
    hammockNettings: false,
  },
  {
    tables: {
      // The foremast: Steel's 21.1 m mast, its hounds at +13.6 m (where
      // the fore yard hangs), the topgallant mast above its head; the
      // topsail yard hoisted under the masthead, the topgallant's above.
      fore: {
        lower: 21.1,
        heads: { lower: 5.3, topmast: 0.8 },
        block: 0,
        topmast: 7.4,
        topgallant: 3.65,
        yards: { course: 12.8, topsail: 9.6, topgallant: 8.0 },
        shrouds: 3,
        top: 0.9,
      },
      // The mainmast: mast and topmast in one (24.0 m), its hounds at
      // +15.4 m, a topgallant pole above; no yards.
      main: {
        lower: 24.0,
        heads: { lower: 6.0, topmast: 0.6 },
        block: 0,
        topmast: 13.0,
        topgallant: 1.0,
        yards: {},
        shrouds: 3,
        top: 0.9,
      },
    },
    places: {
      fore: { x: 16.4, deckY: 0.85, heelY: -2.2, rakeDeg: 8 },
      main: { x: 8.6, deckY: 0.85, heelY: -2.6, rakeDeg: 10 },
    },
    // 16.0 m, about 9.6 m outboard, steeved about 12°; her "middle jib
    // boom" about 8 m (a licence).
    bowsprit: {
      heelX: 21.9,
      heelY: 2.2,
      steeveDeg: 12,
      length: 9.6,
      diameter: 0.4,
      jibBoom: [8.0, 2.4],
    },
  },
);

export const BRITISH_SCHOONER: LookType = {
  id: "british-schooner",
  label: "British schooner (the Pickle)",
  spec: {
    ...PICKLE_SPEC,
    rig: {
      ...PICKLE_SPEC.rig,
      bowsprit: { ...PICKLE_SPEC.rig.bowsprit, dolphinStriker: 0 },
    },
  },
  form: {
    beam: 6.29,
    section: [
      [-2.4, 0.45],
      [-1.9, 0.66],
      [-1.3, 0.84],
      [-0.7, 0.94],
      [-0.3, 1],
      [0.3, 1],
      [0.85, 0.98],
      [1.9, 0.95],
      [3.0, 0.94],
    ],
    middle: [0.42, 0.56],
    bowFullWater: 1.8,
    bowFull: 2.1,
    runFull: 1.4,
    sternShare: 0.6,
    bulwark: 1.05,
    transom: { rakeDeg: 17, low: 0.3 },
  },
  // A plain raked transom, two small lights near its top.
  stern: {
    tiers: [{ y0: 1.35, y1: 1.62, lights: 2, spread: 0.42 }],
    counter: [0.5, 1.2],
    lanterns: 0,
    name: false,
    galleryOut: 0,
  },
  // The transom dark as her side, its lights edged in the band's buff.
  paint: {
    ...BRITISH_PAINT,
    inboard: "#8a5a42",
    sternGround: BRITISH_PAINT.hull,
  },
  figure: { kind: "billet" },
  // A loose-footed gaff foresail; the mainsail on its boom, past the stern.
  gaffs: [
    {
      mast: "fore",
      throatY: 13.4,
      gaffLength: 7.0,
      gaffAngleDeg: 30,
      foot: { y: 2.3, clewY: 2.2, length: 7.4 },
    },
    {
      mast: "main",
      throatY: 15.2,
      gaffLength: 9.0,
      gaffAngleDeg: 30,
      boom: { y: 2.0, length: 15.0, rise: 0.5 },
    },
  ],
};

/**
 * First light (her log, 5 a.m.): she wore toward the enemy, swayed up the
 * fore and fore topsail yards and set the fore topsail and topgallant
 * sail, over her mainsail, foresail, jib and middle jib; the square sail
 * not set. The wind on her quarter, as the fleet's.
 */
export const SCHOONER_DAWN: Moment = {
  ...BRITISH_DAWN,
  id: "schooner-dawn",
  brace: { fore: 24, main: 0, mizzen: 0 },
  square: { "fore.course": { set: false } },
  headsails: {
    foreTopmastStaysail: true,
    jib: true,
    flyingJib: false,
    foreStaysail: false,
  },
  spanker: true,
  studding: [],
  flags: [],
};

/** About 11.00: "made sail towards the enemy" at 9: the square sail set too (a licence), the yards square before the wind. */
export const SCHOONER_FORENOON: Moment = {
  ...SCHOONER_DAWN,
  id: "schooner-forenoon",
  brace: { fore: 8, main: 0, mizzen: 0 },
  square: {},
  windTo: BRITISH_FORENOON.windTo,
};

/** 11.30–11.40: the white ensign at the main gaff's peak, a jack on the fore topgallant stay (licences on her, as the fleet). */
export const SCHOONER_APPROACH: Moment = {
  ...SCHOONER_FORENOON,
  id: "schooner-approach",
  flags: [
    { design: "white-ensign", at: { kind: "gaffPeak" }, hoist: 2.6, fly: 4.8 },
    {
      design: "union-flag",
      at: { kind: "stay", mast: "fore", along: 0.3 },
      hoist: 1.3,
      fly: 1.9,
    },
  ],
};

// ---- The cutter Entreprenante ----------------------------------------------

/**
 * A French-built cutter, 67 ft by 21 ft 6 in, drawing 9 to 11 ft (20.42
 * × 6.55 m, 2.74–3.35 m; Winfield): short, beamy and deep; a flush deck
 * inside a high bulwark, five ports a side, a raked square transom, a
 * plain upright stem with no knee or figure; one mast with a fidded
 * topmast at 0.63 L, a running bowsprit nearly level, the spars Steel's
 * cutter of 200 tons by his own rule (×0.83); all black outside (her own
 * model of 1805).
 */
const CUTTER_SPEC = buildSpec(
  {
    id: "british-cutter-look",
    name: "Entreprenante",
    nation: "britain",
    guns: 10,
    decks: 2,
    seed: 1797,
    length: 20.42,
    waterline: 19.5,
    draught: 3.05,
    sternOverhang: 0.5,
    stemOverhang: 0.45,
    sternpostRakeDeg: 14,
    sheer: { lowX: 11, riseAft: 0.35, riseFwd: 0.25 },
    rail: { y: 2.1, riseAft: 0.35, riseFwd: 0.25 },
    forecastle: { endX: 60, rail: 0 },
    quarterdeck: { startX: -20, rail: 0 },
    copperAbove: 0.25,
    tiers: [
      {
        id: "upper",
        ports: 5,
        sill: 1.35,
        port: [0.6, 0.55],
        first: 3.1,
        last: 18.0,
        xs: [3.1, 6.9, 11.2, 15.7, 18.0],
        band: [0.1, 0.05, 0],
        open: "all",
        rise: { riseAft: 0.35, riseFwd: 0.25 },
      },
    ],
    wales: [[0.35, 0.25]],
    // No knee, rails or figure: the stem's head stands above the bulwark.
    head: { length: 0.25, figureBase: 1.6, figureTop: 2.2, rails: 0 },
    beakhead: { x: 20.6, bottom: 2.3 },
    hawse: [
      [19.8, 1.25],
      [20.1, 1.2],
    ],
    // Short channels at the rail by the mast (the 10-gun cutter model).
    channels: { main: [2.1, 11.2, 13.9] },
    cathead: { x: 19.4, y: 2.3 },
    // A boat on deck abaft the mast (her own model of 1805).
    boats: { startX: 6.2, endX: 10.2, rise: -0.7 },
    sternTiers: 0,
    lanterns: 0,
    hammockNettings: false,
  },
  {
    tables: {
      // Steel's cutter of 200 tons ×0.83: the mast 22.3 m to the cap
      // (+19.6 m), the hounds about 3 m under it; the topmast 11.1 m,
      // fidded with its heel at +17.5 m; the square-sail (cross-jack) yard
      // at the hounds, the topsail yard near the topmast's head, the
      // topgallant set flying above it.
      main: {
        lower: 22.3,
        heads: { lower: 3.0, topmast: 1.2 },
        block: -0.9,
        topmast: 11.1,
        topgallant: 1.0,
        pole: 0.6,
        yards: { course: 14.7, topsail: 13.2, topgallant: 6.6 },
        shrouds: 3,
        top: 1.0,
      },
    },
    places: {
      main: { x: 12.9, deckY: 0.9, heelY: -2.7, rakeDeg: 2.4 },
    },
    // The running bowsprit, 16.2 m, about 10.5 m outboard, nearly level;
    // no jib-boom.
    bowsprit: {
      heelX: 20.1,
      heelY: 2.2,
      steeveDeg: 3,
      length: 10.5,
      diameter: 0.42,
      jibBoom: [0.01, 0],
    },
  },
);

export const BRITISH_CUTTER: LookType = {
  id: "british-cutter",
  label: "British cutter (the Entreprenante)",
  spec: {
    ...CUTTER_SPEC,
    rig: {
      ...CUTTER_SPEC.rig,
      bowsprit: { ...CUTTER_SPEC.rig.bowsprit, dolphinStriker: 0 },
    },
  },
  form: {
    beam: 6.55,
    section: [
      [-2.5, 0.47],
      [-2.0, 0.69],
      [-1.4, 0.86],
      [-0.8, 0.95],
      [-0.3, 1],
      [0.5, 1],
      [0.9, 0.98],
      [2.1, 0.95],
      [3.2, 0.94],
    ],
    middle: [0.35, 0.6],
    bowFullWater: 2.5,
    bowFull: 2.7,
    runFull: 1.6,
    sternShare: 0.55,
    bulwark: 1.2,
    transom: { rakeDeg: 14, low: 0.32 },
  },
  stern: {
    tiers: [{ y0: 1.55, y1: 1.85, lights: 2, spread: 0.4 }],
    counter: [0.6, 1.3],
    lanterns: 0,
    name: false,
    galleryOut: 0,
  },
  // All black outside (her model of 1805), white inside the bulwarks.
  paint: {
    ...paintKind(BRITISH_PAINT, CUTTER_SPEC, "black"),
    inboard: "#d8d2c4",
    sternGround: BRITISH_PAINT.hull,
    sternTrim: "#3a3633",
  },
  figure: { kind: "none" },
  gaffs: [
    {
      mast: "main",
      throatY: 18.5,
      gaffLength: 12.5,
      gaffAngleDeg: 29,
      boom: { y: 2.3, length: 16.7, rise: 0.5 },
    },
  ],
};

/**
 * First light (a licence, as the fleet: her log names none of her own
 * sails): the mainsail, the foresail, the jib and the topsail, the wind
 * on her quarter.
 */
export const CUTTER_DAWN: Moment = {
  ...BRITISH_DAWN,
  id: "cutter-dawn",
  brace: { fore: 0, main: 24, mizzen: 0 },
  square: {
    "main.course": { set: false },
    "main.topgallant": { set: false },
  },
  headsails: {
    foreStaysail: true,
    jib: true,
    foreTopmastStaysail: false,
    flyingJib: false,
  },
  spanker: true,
  studding: [],
  flags: [],
};

/** About 11.00 and after, before the wind: the square sail and the topgallant set too (a licence, as the fleet's "all sail"). */
export const CUTTER_FORENOON: Moment = {
  ...CUTTER_DAWN,
  id: "cutter-forenoon",
  brace: { fore: 0, main: 8, mizzen: 0 },
  square: {},
  windTo: BRITISH_FORENOON.windTo,
};

/** 11.30–11.40: the white ensign at the gaff's peak, a jack on the topmast stay (licences, as the fleet). */
export const CUTTER_APPROACH: Moment = {
  ...CUTTER_FORENOON,
  id: "cutter-approach",
  flags: [
    { design: "white-ensign", at: { kind: "gaffPeak" }, hoist: 2.6, fly: 4.8 },
    {
      design: "union-flag",
      at: { kind: "stay", mast: "main", along: 0.3 },
      hoist: 1.3,
      fly: 1.9,
    },
  ],
};
