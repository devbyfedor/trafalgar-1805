import { buildSpec } from "./build";
import { BRITISH_DAWN, BRITISH_FORENOON, BRITISH_PAINT } from "./fleet";
import { FRENCH_DAWN, FRENCH_FORENOON, FRENCH_PAINT } from "./french";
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
    rail: { y: 1.8, riseAft: 0.3, riseFwd: 0.5 },
    // Flush: no quarterdeck or forecastle (the breaks beyond her ends).
    forecastle: { endX: 60, rail: 0 },
    quarterdeck: { startX: -20, rail: 0 },
    copperAbove: 0.25,
    tiers: [
      {
        id: "upper",
        ports: 5,
        sill: 1.15,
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
    wales: [[0.25, 0.25]],
    // A plain knee and a small billet; no rails.
    head: { length: 1.1, figureBase: 1.2, figureTop: 1.9, rails: 0 },
    beakhead: { x: 22.6, bottom: 1.95 },
    hawse: [
      [21.4, 1.15],
      [21.8, 1.1],
    ],
    // No channels: the shrouds to chain plates outside the bulwark, the
    // deadeyes at the rail.
    channels: {
      fore: [1.8, 15.6, 17.4],
      main: [1.8, 7.6, 9.6],
    },
    cathead: { x: 21.0, y: 2.0 },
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
      fore: { x: 16.4, deckY: 0.7, heelY: -2.2, rakeDeg: 8 },
      main: { x: 8.6, deckY: 0.7, heelY: -2.6, rakeDeg: 10 },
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
      [0.7, 0.98],
      [1.8, 0.95],
      [3.0, 0.94],
    ],
    middle: [0.42, 0.56],
    bowFullWater: 1.8,
    bowFull: 2.1,
    runFull: 1.4,
    sternShare: 0.6,
    bulwark: 1.1,
    transom: { rakeDeg: 17, low: 0.3 },
  },
  // A plain raked transom, two small lights near its top.
  stern: {
    tiers: [{ y0: 1.25, y1: 1.52, lights: 2, spread: 0.42 }],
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
    rail: { y: 2.0, riseAft: 0.35, riseFwd: 0.25 },
    forecastle: { endX: 60, rail: 0 },
    quarterdeck: { startX: -20, rail: 0 },
    copperAbove: 0.25,
    tiers: [
      {
        id: "upper",
        ports: 5,
        sill: 1.2,
        port: [0.6, 0.6],
        first: 3.1,
        last: 18.0,
        xs: [3.1, 6.9, 11.2, 15.7, 18.0],
        // The band's extent of the 1810 print's yellow-ochre bulwark (ruling
        // R7's alternative), not painted: her side is all black (`paint`).
        band: [0.3, 0.1, 0],
        open: "all",
        rise: { riseAft: 0.35, riseFwd: 0.25 },
      },
    ],
    wales: [[0.35, 0.25]],
    // No knee, rails or figure: the stem's head stands above the bulwark.
    head: { length: 0.25, figureBase: 1.6, figureTop: 2.1, rails: 0 },
    beakhead: { x: 20.6, bottom: 2.2 },
    hawse: [
      [19.8, 1.25],
      [20.1, 1.2],
    ],
    // Short channels at the rail by the mast (the 10-gun cutter model).
    channels: { main: [2.0, 11.6, 13.9] },
    cathead: { x: 19.4, y: 2.2 },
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
      main: { x: 12.9, deckY: 0.75, heelY: -2.7, rakeDeg: 2.4 },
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
      [0.75, 0.98],
      [2.0, 0.95],
      [3.2, 0.94],
    ],
    middle: [0.35, 0.6],
    bowFullWater: 2.5,
    bowFull: 2.7,
    runFull: 1.6,
    sternShare: 0.55,
    bulwark: 1.25,
    transom: { rakeDeg: 14, low: 0.32 },
  },
  stern: {
    tiers: [{ y0: 1.45, y1: 1.75, lights: 2, spread: 0.4 }],
    counter: [0.6, 1.3],
    lanterns: 0,
    name: false,
    galleryOut: 0,
  },
  // All black outside, the transom too, white inside the bulwarks: her own
  // model of 1805, the nearer witness to the battle (the owner's choice of
  // 19 November 2026; the 1810 print's yellow-ochre bulwark and transom,
  // ruling R7, are the alternative).
  paint: {
    ...BRITISH_PAINT,
    bands: "none",
    inboard: "#d8d2c4",
    sternGround: BRITISH_PAINT.hull,
    sternTrim: BRITISH_PAINT.hull,
  },
  figure: { kind: "none" },
  gaffs: [
    {
      mast: "main",
      throatY: 18.5,
      gaffLength: 12.5,
      gaffAngleDeg: 29,
      boom: { y: 2.2, length: 16.7, rise: 0.5 },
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

// ---- The French brig --------------------------------------------------------

/** Her ten ports a side, measured on the Curieux's sheer (item 4). */
const BRIG_PORTS = [
  2.5, 5.17, 8.02, 10.92, 13.72, 16.56, 19.47, 22.2, 25.17, 27.42,
];

/**
 * The Curieux, Pestel's Abeille class, as the British drew her in 1805
 * (forms/french-brig.md, ruling R1): a French brig of 16 to 18 guns of
 * the Furet's class, measured on her Admiralty draughts: 97 ft by 28 ft
 * 6 in (29.57 × 8.69 m), a flush deck, ten ports a side, the rail rising
 * 0.42 m aft and 0.75 m forward; a sharp rising floor and little
 * tumblehome; a square stern of four lights under an arched taffrail,
 * carved quarter pieces; a knee of the head with two rails; two masts, the
 * main raked 5.5°, the fore upright; Steel's brig of 200 tons by his own
 * rule (×1.237), the main boom and gaff on the mainmast (a licence: the
 * brigs' own masting not found). She serves the Furet (her class) and the
 * Argus (Vigilant class, 29.2 × 8.4 m, within 3 %).
 */
const BRIG_SPEC = buildSpec(
  {
    id: "french-brig-look",
    name: "French brig",
    nation: "france",
    guns: 18,
    decks: 2,
    seed: 1801,
    length: 29.57,
    waterline: 28.5,
    draught: 3.74,
    sternOverhang: 1.2,
    stemOverhang: 0.7,
    sternpostRakeDeg: 8,
    // The wale's lower edge: +0.37 m at its low point, +0.73 at the AP,
    // +1.06 at 0.94 L.
    sheer: { lowX: 11.5, riseAft: 0.36, riseFwd: 0.69 },
    // The rail +2.29 m at its low point, +2.71 at the AP, +3.03 at 0.94 L.
    rail: { y: 2.29, riseAft: 0.42, riseFwd: 0.75 },
    forecastle: { endX: 60, rail: 0 },
    quarterdeck: { startX: -20, rail: 0 },
    copperAbove: 0.3,
    tiers: [
      {
        id: "upper",
        ports: 10,
        sill: 1.51,
        port: [0.65, 0.56],
        first: BRIG_PORTS[0],
        last: BRIG_PORTS[9],
        xs: BRIG_PORTS,
        // One ochre band from the moulding (+1.3 m) to the rail (item 14).
        band: [0.21, 0.2, 0],
        open: "all",
        rise: { riseAft: 0.32, riseFwd: 0.82 },
      },
    ],
    wales: [[0.37, 0.4]],
    // A carved quarter piece with one light at each quarter (item 8).
    gallery: {
      startX: -1.0,
      endX: 1.4,
      bottom: 1.8,
      top: 2.45,
      tiers: 1,
      lights: 1,
    },
    // A knee 2.8 m before the stem, two rails, the figure about +2.6 to
    // +3.4 m (torn from the draught; low).
    head: { length: 2.8, figureBase: 2.6, figureTop: 3.4, rails: 2 },
    beakhead: { x: 29.7, bottom: 2.95 },
    hawse: [
      [28.5, 1.7],
      [28.85, 1.65],
    ],
    // On the moulding at about the sills' height (item 10).
    channels: {
      fore: [1.6, 21.2, 24.8],
      main: [1.4, 6.9, 11.8],
    },
    cathead: { x: 29.2, y: 3.1 },
    // One boat on the main hatch, between the masts (a licence).
    boats: { startX: 13.6, endX: 18.0, rise: -0.45 },
    sternTiers: 1,
    lanterns: 0,
    hammockNettings: false,
  },
  {
    // Steel's "Brigs of 200 Tons" (1794) ×1.237 (item 12): the topgallant
    // masts read as topgallant and royal pole in one.
    tables: {
      fore: {
        lower: 18.47,
        topmast: 11.68,
        topgallant: 8.86,
        pole: 3.0,
        diameters: { lower: 0.53, topmast: 0.31, topgallant: 0.2 },
        yards: { course: 15.83, topsail: 11.87, topgallant: 8.86, royal: 5.65 },
        shrouds: 4,
      },
      main: {
        lower: 21.11,
        topmast: 11.68,
        topgallant: 8.86,
        pole: 3.0,
        diameters: { lower: 0.6, topmast: 0.31, topgallant: 0.2 },
        yards: { course: 15.83, topsail: 11.87, topgallant: 8.86, royal: 5.94 },
        shrouds: 4,
      },
    },
    // Measured on the sheer and the deck plan (item 11).
    places: {
      fore: { x: 24.7, deckY: 1.4, heelY: -2.15, rakeDeg: 0 },
      main: { x: 11.55, deckY: 0.85, heelY: -2.5, rakeDeg: 5.4 },
    },
    // 12.82 m, three quarters outboard, steeved about 20°; the jib-boom
    // 9.05; the flying jib-boom by Steel's rule for ships (licences).
    bowsprit: {
      heelX: 29.7,
      heelY: 3.2,
      steeveDeg: 20,
      length: 12.82 * 0.75,
      diameter: 0.53,
      jibBoom: [9.05, 3.2],
      flyingJibBoom: [9.2, 4.6],
    },
  },
);

export const FRENCH_BRIG: LookType = {
  id: "french-brig",
  label: "French brig (the Furet's class)",
  spec: BRIG_SPEC,
  form: {
    beam: 8.69,
    section: [
      [-2.1, 0.53],
      [-1.7, 0.69],
      [-1.25, 0.8],
      [-0.85, 0.87],
      [-0.4, 0.94],
      [0, 0.985],
      [0.3, 1],
      [1.1, 1],
      [1.3, 0.99],
      [1.6, 0.975],
      [2.0, 0.965],
      [2.25, 0.94],
      [2.35, 0.91],
      [3.5, 0.9],
    ],
    middle: [0.5, 0.7],
    bowFullWater: 1.65,
    bowFull: 2.4,
    runFull: 1.9,
    sternShare: 0.6,
    bulwark: 1.47,
    counter: { y: 1.0, sweep: 0.9 },
  },
  // Four lights, two each side of the name board, under the arched
  // taffrail; the counter below to +1.0 m (item 8).
  stern: {
    tiers: [{ y0: 2.15, y1: 2.85, lights: 4, spread: 0.7 }],
    counter: [1.0, 1.9],
    lanterns: 0,
    name: true,
    galleryOut: 0.25,
  },
  paint: FRENCH_PAINT,
  // The brig's main sail: the gaff and boom on the mainmast (item 12).
  gaffs: [
    {
      mast: "main",
      throatY: 14.7,
      gaffLength: 10.55,
      gaffAngleDeg: 35,
      boom: { y: 4.0, length: 16.96, rise: 0.4 },
    },
  ],
};

/**
 * About 6.00 (a licence; neither brig's report records her sails; R5):
 * the fore and main topsails with a reef in, the fore course, the jib and
 * the fore topmast staysail, the main (gaff) sail; the topgallants and the
 * main course furled; braced sharp on the starboard tack as the line.
 */
export const BRIG_DAWN: Moment = {
  ...FRENCH_DAWN,
  id: "brig-dawn",
  square: {
    "fore.topsail": { set: true, reefs: 1 },
    "main.topsail": { set: true, reefs: 1 },
    "fore.topgallant": { set: false },
    "main.topgallant": { set: false },
    "main.course": { set: false },
    "fore.royal": { set: false, crossed: false },
    "main.royal": { set: false, crossed: false },
  },
  headsails: {
    jib: true,
    foreTopmastStaysail: true,
    flyingJib: false,
    foreStaysail: false,
  },
};

/** About 11.00 to 11.40, near her flag officer to leeward of the line: the topsails, the main topsail aback, the fore course hauled up, the jib, the main sail; no reefs; no colours. */
export const BRIG_FORENOON: Moment = {
  ...FRENCH_FORENOON,
  id: "brig-forenoon",
  square: {
    "main.topsail": { set: true, aback: true },
    "fore.topgallant": { set: false },
    "main.topgallant": { set: false },
    "fore.course": { set: false },
    "main.course": { set: false },
    "fore.royal": { set: false, crossed: false },
    "main.royal": { set: false, crossed: false },
  },
  headsails: {
    jib: true,
    foreTopmastStaysail: true,
    flyingJib: false,
    foreStaysail: false,
  },
};
