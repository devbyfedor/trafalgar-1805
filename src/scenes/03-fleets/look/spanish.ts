import { buildSpec, type RigFigures } from "./build";
import { SPANISH_PAINT } from "./paints";
import type { MastTable } from "./rigs";
import type { LookType } from "./types";

/**
 * The Spanish ships of the line (A2 part 2). Their numbers and sources are
 * in docs/research/scene-03/forms/ (each type's note and its check); every
 * figure not found there is a licence named in docs/decisions.md, "Scene 3,
 * stage A, A2 part 2".
 */

// ---- The Spanish 74 -------------------------------------------------------

/**
 * The Spanish 74 is drawn from the Bahama's draught, taken off at Chatham in
 * 1814 (forms/spanish-74.md: 175 ft 1 in on the gun deck, almost the San
 * Ildefonso's measurements, so it serves Romero Landa's class): 53.4 m on
 * the gun deck, 14.7 m extreme; the lower sills at +1.87 m and the upper at
 * +4.09 m; 14 ports a side below and 15 above at a pitch of 3.3 m; six on
 * the quarterdeck, four of them under the poop, none on the forecastle; a
 * poop to 0.20 L, the quarterdeck to 0.47 L, the waist open to 0.72 L; the
 * side falling in to 0.79 of the greatest breadth at its top (+5.3 m); a
 * closed flat stern of two tiers of seven lights.
 */
const S74 = { length: 53.4, sill: { riseAft: 0.4, riseFwd: 0.46 } } as const;

function scaledTable(t: MastTable, k: number): MastTable {
  return {
    lower: t.lower * k,
    topmast: t.topmast * k,
    topgallant: t.topgallant * k,
    yards: {
      course: t.yards.course ? t.yards.course * k : undefined,
      topsail: t.yards.topsail ? t.yards.topsail * k : undefined,
      topgallant: t.yards.topgallant ? t.yards.topgallant * k : undefined,
      royal: t.yards.royal ? t.yards.royal * k : undefined,
    },
  };
}

/**
 * The rig of the Montañés, a Spanish 74 of the type's size, from her own
 * plans of 1806 (plate XI, a masting table in pies de Burgos; forms/
 * spanish-74.md item 13, as corrected by its check): the masts square to
 * the keel; the main and fore stepped on the keelson, the main's heel about
 * 1.8 m above the keel's bottom, the mizzen on the lower deck; each
 * topmast's fid at the foot of the masthead below (no block); the
 * topgallants measured from the fid to the head, their poles a licence.
 */
export const MONTANES: Record<"fore" | "main" | "mizzen", MastTable> = {
  fore: {
    lower: 31.57,
    topmast: 17.83,
    topgallant: 12.93,
    heads: { lower: 4.57, topmast: 2.58 },
    pole: 3.6,
    block: 0,
    yards: { course: 26.84, topsail: 21.78, topgallant: 14.32, royal: 9.1 },
  },
  main: {
    lower: 33.78,
    topmast: 19.83,
    topgallant: 14.37,
    heads: { lower: 5.08, topmast: 2.86 },
    pole: 4.0,
    block: 0,
    yards: {
      course: 29.81,
      topsail: 24.19,
      topgallant: 15.9,
      royal: 10.08,
    },
  },
  mizzen: {
    lower: 22.71,
    topmast: 13.98,
    topgallant: 10.31,
    heads: { lower: 3.57, topmast: 2.07 },
    pole: 2.9,
    block: 0,
    yards: { course: 20.62, topsail: 16.72, topgallant: 10.8 },
  },
};

export function scaledMontanes(t: MastTable, k: number): MastTable {
  return {
    ...scaledTable(t, k),
    heads: t.heads
      ? { lower: t.heads.lower * k, topmast: t.heads.topmast * k }
      : undefined,
    pole: t.pole !== undefined ? t.pole * k : undefined,
    block: t.block,
  };
}

const RIG_74: RigFigures = {
  tables: MONTANES,
  // Her table of the masts' centres: 0.889, 0.439 and 0.170 of the length.
  places: {
    fore: { x: 0.889 * S74.length, deckY: 3.6, heelY: -4.5, rakeDeg: 0.4 },
    main: { x: 0.439 * S74.length, deckY: 3.6, heelY: -4.6, rakeDeg: 0.4 },
    mizzen: { x: 0.17 * S74.length, deckY: 5.8, heelY: 1.34, rakeDeg: 0.4 },
  },
  // 21.92 m, 16.34 m of it outboard of the stem, at 33° to the keel; the
  // jib-boom 14.28 m.
  bowsprit: {
    heelX: 52.4,
    heelY: 5.4,
    steeveDeg: 33,
    length: 16.34,
    diameter: 0.85,
    jibBoom: [14.28, 5.1],
    flyingJibBoom: [11.8, 6.3],
  },
  // The gaff 13.79 m and the spanker boom 16.72 m, by her table.
  spanker: {
    gaffThroatY: 19.4,
    gaffLength: 13.79,
    boomY: 10.4,
    boomLength: 16.72,
  },
};

export const SPANISH_74: LookType = {
  id: "spanish-74",
  label: "Spanish 74 (the Bahama's lines)",
  spec: buildSpec(
    {
      id: "spanish-74-look",
      name: "Spanish 74",
      nation: "spain",
      guns: 74,
      decks: 2,
      seed: 1785,
      length: S74.length,
      waterline: 52.7,
      draught: 6.3,
      sternOverhang: 3.5,
      stemOverhang: 1.9,
      // The main wale's lower edge sweeps up 1.4 m at the stern and 0.85 m
      // at the bow; the sills rise much less (forms/spanish-74.md item 4).
      sheer: { lowX: 28, riseAft: 1.4, riseFwd: 0.85 },
      rail: { y: 5.42, riseAft: 0.43, riseFwd: 0.72 },
      forecastle: { endX: 38.3, rail: 0.91 },
      quarterdeck: { startX: 25.0, rail: 1.58 },
      poop: { startX: 10.8, rail: 3.41 },
      tiers: [
        {
          id: "lower",
          ports: 14,
          sill: 1.87,
          port: [1.05, 0.8],
          first: 3.2,
          last: 46.4,
          band: [0.08, 0.3, 0.3],
          rise: S74.sill,
        },
        {
          id: "upper",
          ports: 15,
          sill: 4.09,
          port: [0.9, 0.65],
          first: 1.65,
          last: 47.8,
          band: [0.06, 0.26, 0.2],
          rise: S74.sill,
          // Open squares, no lids, on the 1785 model and in Berlinguero's
          // plate (item 5; medium-low).
          open: "all",
        },
        {
          // Five gun ports at 0.21 to 0.40 L and three small cabin lights
          // under the poop, as on the Montañés's plans (item 5, ruling R8).
          id: "quarterdeck",
          ports: 8,
          sill: 6.2,
          port: [0.7, 0.6],
          first: 4.3,
          last: 21.4,
          xs: [4.3, 5.9, 8.0, 11.2, 13.9, 16.6, 19.2, 21.4],
          rise: { riseAft: 0.43, riseFwd: 0.3 },
        },
        {
          // Three guns a side on the Montañés's plan of the forecastle.
          id: "forecastle",
          ports: 3,
          sill: 5.85,
          port: [0.7, 0.6],
          first: 40.2,
          last: 47.2,
          xs: [40.2, 43.7, 47.2],
          rise: { riseAft: 0.43, riseFwd: 0.72 },
        },
      ],
      wales: [
        [0, 1.4],
        [2.87, 0.9],
      ],
      gallery: {
        startX: -3.0,
        endX: 0.3,
        bottom: 3.7,
        top: 8.8,
        tiers: 2,
        lights: 3,
      },
      head: { length: 5.2, figureBase: 4.4, figureTop: 7.1, rails: 3 },
      beakhead: { x: 50.7, bottom: 5.0 },
      hawse: [
        [51.6, 3.2],
        [52.2, 3.05],
      ],
      channels: {
        fore: [5.3, 40.0, 47.4],
        main: [5.3, 16.0, 23.6],
        mizzen: [6.6, 3.2, 9.4],
      },
      cathead: { x: 50.0, y: 6.7 },
      boats: { startX: 28.0, endX: 36.0, rise: 0.5 },
      sternTiers: 2,
      lanterns: 3,
    },
    RIG_74,
  ),
  /** The Bahama's section and plans (forms/spanish-74.md items 7–9). */
  form: {
    beam: 14.7,
    section: [
      [0, 1],
      [0.7, 1],
      [1.0, 0.99],
      [1.4, 0.98],
      [1.8, 0.97],
      [2.3, 0.95],
      [2.7, 0.92],
      [3.0, 0.9],
      [3.4, 0.87],
      [3.8, 0.85],
      [4.1, 0.83],
      [4.4, 0.82],
      [4.9, 0.8],
      [5.3, 0.79],
      [9.0, 0.74],
    ],
    middle: [0.48, 0.68],
    bowFullWater: 2.2,
    bowFull: 2.3,
    runFull: 1.6,
    sternShare: 0.7,
    bulwark: 1.4,
  },
  /**
   * Flat: two tiers of seven lights, a balustrade between them drawn as an
   * open gallery before the upper tier (the 1785 model's "2 galleries" and
   * the Neptuno's plan; item 10, medium-low for the balcony).
   */
  stern: {
    tiers: [
      { y0: 4.85, y1: 6.0, lights: 8 },
      { y0: 7.35, y1: 8.4, lights: 6, balcony: true },
    ],
    counter: [2.26, 3.7],
    lanterns: 3,
    name: false,
    galleryOut: 0.8,
  },
  paint: SPANISH_PAINT,
  // The crowned rampant lion of the Spanish ordinances, gilded.
  figure: { kind: "lion" },
};

// ---- The Spanish 64 -------------------------------------------------------

/**
 * The San Leandro (forms/sixty-four.md items 13–19): Romero Landa drew his
 * 64s by scaling his San Ildefonso 74 by 49.5/52, so she is the Spanish 74
 * at 0.95 in length, breadth and height, with one port fewer a side on each
 * gun deck (13 below, 14 above): 50.4 m on the gun deck, 14.3 m extreme.
 * Her heights and section are measured on his drawing of the San
 * Fulgencio's master frame (the lower sills +1.8 m, the upper +3.8 m, the
 * cap rail +5.25 m, a sharper bottom than the Bahama's). Her masts and
 * yards are Romero Landa's own list for his 64s (Juan-García Aguado 2020,
 * from the naval archive; corrected by the check). Her stern, head and
 * decks were not found: the Spanish 74's at 0.95 (a licence).
 */
const K64 = 0.95;
const L64 = 50.4;

export const SPANISH_64: LookType = {
  id: "spanish-64",
  label: "Spanish 64 (the San Leandro)",
  spec: buildSpec(
    {
      id: "spanish-64-look",
      name: "Spanish 64",
      nation: "spain",
      guns: 64,
      decks: 2,
      seed: 1787,
      length: L64,
      waterline: 49.7,
      draught: 6.34,
      sternOverhang: 3.5 * K64,
      stemOverhang: 1.8,
      sheer: { lowX: 26.5, riseAft: 1.4 * K64, riseFwd: 0.85 * K64 },
      rail: { y: 5.25, riseAft: 0.43, riseFwd: 0.7 },
      forecastle: { endX: 0.72 * L64, rail: 1.2 },
      quarterdeck: { startX: 0.47 * L64, rail: 1.75 },
      poop: { startX: 0.2 * L64, rail: 3.5 },
      tiers: [
        {
          id: "lower",
          ports: 13,
          sill: 1.76,
          port: [1.0, 0.8],
          first: 3.0,
          last: 0.87 * L64,
          band: [0.08, 0.3, 0.3],
          rise: { riseAft: 0.38, riseFwd: 0.44 },
        },
        {
          id: "upper",
          ports: 14,
          sill: 3.8,
          port: [0.86, 0.62],
          first: 1.6,
          last: 0.9 * L64,
          band: [0.06, 0.26, 0.2],
          rise: { riseAft: 0.38, riseFwd: 0.44 },
          open: "all",
        },
        {
          id: "quarterdeck",
          ports: 6,
          sill: 5.9,
          port: [0.66, 0.57],
          first: 0.4,
          last: 15.6,
          xs: [0.4, 3.4, 6.5, 9.5, 12.5, 15.6],
          rise: { riseAft: 0.43, riseFwd: 0.3 },
        },
        {
          id: "forecastle",
          ports: 2,
          sill: 5.55,
          port: [0.66, 0.57],
          first: 40.5,
          last: 43.9,
          rise: { riseAft: 0.43, riseFwd: 0.7 },
        },
      ],
      wales: [
        [0, 1.33],
        [2.75, 0.85],
      ],
      gallery: {
        startX: -2.85,
        endX: 0.3,
        bottom: 3.5,
        top: 8.4,
        tiers: 2,
        lights: 3,
      },
      head: { length: 4.9, figureBase: 4.2, figureTop: 6.75, rails: 3 },
      beakhead: { x: 0.95 * L64, bottom: 4.75 },
      hawse: [
        [48.9, 3.05],
        [49.5, 2.9],
      ],
      channels: {
        fore: [4.9, 38.0, 45.0],
        main: [4.9, 15.2, 22.4],
        mizzen: [6.25, 3.0, 8.9],
      },
      cathead: { x: 47.5, y: 6.35 },
      boats: { startX: 26.6, endX: 34.2, rise: 0.48 },
      sternTiers: 2,
      lanterns: 3,
    },
    {
      // Romero Landa's list for his 64s, which kept his 74s' masting
      // (forms/sixty-four.md item 20); each topmast's fid at the foot of
      // the masthead below, as the Spanish table of the 74.
      tables: {
        fore: {
          lower: 30.6,
          topmast: 18.1,
          topgallant: 12.7,
          heads: { lower: 4.2, topmast: 1.9 },
          pole: 4.2,
          block: 0,
          yards: { course: 26.7, topsail: 20.6, topgallant: 13.8, royal: 8.7 },
        },
        main: {
          lower: 33.2,
          topmast: 19.6,
          topgallant: 13.8,
          heads: { lower: 4.55, topmast: 2.0 },
          pole: 4.6,
          block: 0,
          yards: { course: 30.1, topsail: 23.0, topgallant: 15.2, royal: 9.7 },
        },
        mizzen: {
          lower: 22.9,
          topmast: 13.7,
          topgallant: 9.6,
          heads: { lower: 3.1, topmast: 1.5 },
          pole: 3.0,
          block: 0,
          yards: { course: 19.5, topsail: 13.9, topgallant: 9.0 },
        },
      },
      // The San Ildefonso's places, the same shares for the scaled 64
      // (item 20); the steps as the Montañés's.
      places: {
        fore: { x: 0.89 * L64, deckY: 3.25, heelY: -4.3, rakeDeg: 0.4 },
        main: { x: 0.452 * L64, deckY: 3.25, heelY: -4.4, rakeDeg: 0.4 },
        mizzen: { x: 0.185 * L64, deckY: 5.5, heelY: 1.2, rakeDeg: 0.4 },
      },
      bowsprit: {
        heelX: 49.8,
        heelY: 5.1,
        steeveDeg: 33,
        // 19.8 m, three quarters outboard; the jib-boom 13.8 m (item 20).
        length: 19.8 * 0.75,
        diameter: 0.81,
        jibBoom: [13.8, 4.9],
        flyingJibBoom: [11.8 * K64, 6.0],
      },
      spanker: {
        gaffThroatY: 19.4 * K64,
        gaffLength: 13.79 * K64,
        boomY: 9.9,
        boomLength: 16.72 * K64,
      },
    },
  ),
  /** The San Fulgencio's master frame (item 15); the plan the Spanish 74's. */
  form: {
    beam: 14.3,
    section: [
      [0, 0.99],
      [0.5, 1],
      [1.4, 1],
      [1.5, 0.99],
      [2.0, 0.98],
      [2.55, 0.955],
      [3.05, 0.93],
      [3.3, 0.91],
      [3.8, 0.85],
      [4.6, 0.79],
      [4.9, 0.77],
      [8.5, 0.72],
    ],
    middle: [0.48, 0.68],
    bowFullWater: 2.2,
    bowFull: 2.3,
    runFull: 1.6,
    sternShare: 0.7,
    bulwark: 1.35,
  },
  stern: {
    tiers: [
      { y0: 4.6, y1: 5.7, lights: 7 },
      { y0: 6.98, y1: 7.98, lights: 7, balcony: true },
    ],
    counter: [2.15, 3.5],
    lanterns: 3,
    name: false,
    galleryOut: 0.76,
  },
  paint: SPANISH_PAINT,
  // The crowned rampant lion of the Spanish ordinances, gilded.
  figure: { kind: "lion" },
};

// ---- The Spanish 80 -------------------------------------------------------

/**
 * The Neptuno and the Argonauta, Retamosa's 80, measured on his own plan of
 * the two ships (forms/eighty.md items 17–25): 55.72 m between the rabbets
 * and 15.04 m moulded; 15 ports a side below and 16 above, seven on the
 * quarterdeck, none on the forecastle; the lower sills at +1.79 m, the
 * upper at +3.8 m, the waist's top at +5.3 m, about 0.5 m lower than the
 * French 80 all along; a poop to 0.23 L, the quarterdeck to 0.405 L, the
 * waist open to 0.70 L; less tumblehome than the French (0.82 at the rail)
 * and a finer bow; quarter galleries of two tiers, with open galleries
 * before both tiers of the stern seen edge-on in the profile. Her own
 * masting was not found: the Montañés's Spanish table of 1806 (the Spanish
 * 74's check), scaled by the moulded breadths' ratio, 1.04, a licence (in
 * place of the 80s' note's stand-in, the French 80's, chosen before the
 * Spanish table was found).
 */
/** The Spanish 80 against the Montañés: her moulded breadth's ratio. */
const K80 = 1.04;

export const SPANISH_80: LookType = {
  id: "spanish-80",
  label: "Spanish 80 (Retamosa's Neptuno)",
  spec: buildSpec(
    {
      id: "spanish-80-look",
      name: "Spanish 80",
      nation: "spain",
      guns: 80,
      decks: 2,
      seed: 1795,
      length: 55.72,
      waterline: 55.0,
      draught: 7.0,
      sternOverhang: 3.1,
      stemOverhang: 2.0,
      // The heavy wale about 0.8 m above the water amidships, sweeping up
      // aft; the lower sills 2.25 m at the aftmost port and 1.9 m at the
      // foremost against 1.79 m amidships (item 18).
      sheer: { lowX: 28, riseAft: 1.3, riseFwd: 0.8 },
      // The waist's top +5.3 m, the quarterdeck rail +6.45 to +6.5 m, the
      // forecastle's +6.2 to +6.6 m, the poop's +7.8 m, the taffrail +9.15 m
      // (item 18, corrected by the check).
      rail: { y: 5.3, riseAft: 0.9, riseFwd: 0.6 },
      forecastle: { endX: 39.0, rail: 0.85 },
      quarterdeck: { startX: 22.6, rail: 1.15 },
      poop: { startX: 12.8, rail: 2.2 },
      tiers: [
        {
          // The plan's battery 1.79 m amidships, the port line rising at
          // both ends: 2.15 m at the aftmost port, about 2.3 m at the
          // foremost (item 18, corrected by the check).
          id: "lower",
          ports: 15,
          sill: 1.8,
          port: [1.07, 0.9],
          first: 4.6,
          last: 50.9,
          band: [0.08, 0.3, 0.3],
          rise: { riseAft: 0.42, riseFwd: 0.65 },
        },
        {
          id: "upper",
          ports: 16,
          sill: 3.85,
          port: [0.92, 0.8],
          first: 3.0,
          last: 52.5,
          band: [0.06, 0.26, 0.2],
          rise: { riseAft: 0.42, riseFwd: 0.65 },
          // As the Spanish 74's (the 1785 model, Berlinguero): open squares.
          open: "all",
        },
        {
          id: "quarterdeck",
          ports: 7,
          sill: 5.85,
          port: [0.7, 0.6],
          first: 1.3,
          last: 21.1,
          rise: { riseAft: 0.5, riseFwd: 0.6 },
        },
      ],
      wales: [
        [0.8, 0.85],
        [2.85, 0.85],
      ],
      gallery: {
        startX: -2.8,
        endX: 0.6,
        bottom: 3.4,
        top: 8.2,
        tiers: 2,
        lights: 3,
      },
      // Three curved headrails with stanchions, a small figure on the knee
      // (item 24).
      head: { length: 5.6, figureBase: 4.0, figureTop: 6.4, rails: 3 },
      beakhead: { x: 53.9, bottom: 5.25 },
      hawse: [
        [54.8, 3.4],
        [55.4, 3.25],
      ],
      channels: {
        fore: [5.45, 39.2, 48.8],
        main: [5.65, 12.8, 25.9],
        mizzen: [6.1, 2.9, 9.1],
      },
      cathead: { x: 53.2, y: 6.9 },
      boats: { startX: 26.0, endX: 35.6, rise: 0.5 },
      sternTiers: 2,
      lanterns: 3,
    },
    {
      tables: {
        fore: scaledMontanes(MONTANES.fore, K80),
        main: scaledMontanes(MONTANES.main, K80),
        mizzen: scaledMontanes(MONTANES.mizzen, K80),
      },
      // Measured on the plan, the lower masts upright (item 24); the steps
      // as the Montañés's (the main's heel 1.8 m above the keel's bottom).
      places: {
        fore: { x: 49.4, deckY: 3.3, heelY: -5.0, rakeDeg: 0 },
        main: { x: 24.45, deckY: 3.3, heelY: -5.2, rakeDeg: 0 },
        mizzen: { x: 9.4, deckY: 5.3, heelY: 1.1, rakeDeg: 0.5 },
      },
      bowsprit: {
        heelX: 55.6,
        heelY: 5.9,
        steeveDeg: 32,
        length: 16.34 * K80,
        diameter: 0.88,
        jibBoom: [14.28 * K80, 5.3],
        flyingJibBoom: [11.8 * K80, 6.6],
      },
      spanker: {
        gaffThroatY: 21.6,
        gaffLength: 13.79 * K80,
        boomY: 9.0,
        boomLength: 16.72 * K80,
      },
    },
  ),
  /** Retamosa's section and plan (items 21, 22). */
  form: {
    beam: 15.4,
    section: [
      [0, 1],
      [1.0, 1],
      [1.8, 0.975],
      [2.0, 0.965],
      [2.4, 0.945],
      [2.8, 0.915],
      [3.2, 0.885],
      [3.6, 0.865],
      [4.0, 0.845],
      [4.4, 0.835],
      [4.8, 0.83],
      [5.3, 0.82],
      [8.0, 0.78],
    ],
    middle: [0.43, 0.6],
    bowFullWater: 2.5,
    bowFull: 2.6,
    runFull: 1.7,
    sternShare: 0.7,
    bulwark: 1.45,
  },
  /**
   * The Neptuno's plans in the Museo Naval: a horseshoe arch over two tiers
   * of about eight lights, one balustrade right across the stern between
   * them, drawn as one open gallery before the upper tier, as on the
   * Montañés (item 23, the check's ruling R9; low for the gallery).
   */
  stern: {
    tiers: [
      { y0: 4.4, y1: 5.4, lights: 8 },
      { y0: 6.7, y1: 7.5, lights: 8, balcony: true },
    ],
    counter: [2.6, 3.9],
    lanterns: 3,
    name: false,
    galleryOut: 0.85,
  },
  paint: SPANISH_PAINT,
  // The crowned rampant lion of the Spanish ordinances, gilded.
  figure: { kind: "lion" },
};
