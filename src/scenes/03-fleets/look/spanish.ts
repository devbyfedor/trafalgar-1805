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

/**
 * The rig: no Spanish masting document was found (forms/spanish-74.md item
 * 13); on the 1785 model the trucks stand at about 1.08, 1.00 and 0.83 of
 * her length above the water, close to the Victory's 1.06, 0.95 and 0.88,
 * so the Victory's spar table (Steel's 100-gun ship, scene 1) is scaled by
 * the breadths' ratio, 0.93, and the mizzen by 0.87 (a licence, as for the
 * French 74). The masts at 0.88, 0.44 and 0.18 L, as the model has them and
 * the old Spanish rule puts them.
 */
const VICTORY_TABLE: Record<"fore" | "main" | "mizzen", MastTable> = {
  fore: {
    lower: 31.55,
    topmast: 19.15,
    topgallant: 9.45,
    yards: { course: 27.15, topsail: 19.66, topgallant: 13.11, royal: 9.75 },
  },
  main: {
    lower: 35.66,
    topmast: 21.34,
    topgallant: 10.67,
    yards: { course: 31.19, topsail: 22.25, topgallant: 14.86, royal: 10.97 },
  },
  mizzen: {
    lower: 30.89,
    topmast: 15.85,
    topgallant: 7.92,
    yards: { course: 19.66, topsail: 14.94, topgallant: 9.98 },
  },
};

function scaledTable(t: MastTable, k: number): MastTable {
  return {
    lower: t.lower * k,
    topmast: t.topmast * k,
    topgallant: t.topgallant * k,
    yards: {
      course: t.yards.course * k,
      topsail: t.yards.topsail * k,
      topgallant: t.yards.topgallant * k,
      royal: t.yards.royal ? t.yards.royal * k : undefined,
    },
  };
}

const RIG_74: RigFigures = {
  tables: {
    fore: scaledTable(VICTORY_TABLE.fore, 0.93),
    main: scaledTable(VICTORY_TABLE.main, 0.93),
    mizzen: scaledTable(VICTORY_TABLE.mizzen, 0.87),
  },
  places: {
    fore: { x: 0.88 * S74.length, deckY: 3.77, heelY: -4.35, rakeDeg: 0.5 },
    main: { x: 0.44 * S74.length, deckY: 3.77, heelY: -4.35, rakeDeg: 2 },
    mizzen: { x: 0.18 * S74.length, deckY: 5.8, heelY: -3.4, rakeDeg: 3.5 },
  },
  bowsprit: {
    heelX: 52.4,
    heelY: 5.4,
    // Steeved about 30–33° on the 1785 model (item 13).
    steeveDeg: 32,
    length: 15.6,
    diameter: 0.85,
    jibBoom: [14.6, 5.3],
    flyingJibBoom: [11.8, 6.3],
  },
  spanker: {
    gaffThroatY: 19.6,
    gaffLength: 12.4,
    boomY: 10.4,
    boomLength: 18.6,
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
          id: "quarterdeck",
          ports: 6,
          sill: 6.2,
          port: [0.7, 0.6],
          first: 0.4,
          last: 16.4,
          xs: [0.4, 3.6, 6.8, 10.0, 13.2, 16.4],
          rise: { riseAft: 0.43, riseFwd: 0.3 },
        },
        {
          // None on the 1814 hulk; at least one a side on the 1785 model:
          // two drawn (a licence).
          id: "forecastle",
          ports: 2,
          sill: 5.85,
          port: [0.7, 0.6],
          first: 42.6,
          last: 46.2,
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
      { y0: 4.85, y1: 6.0, lights: 7 },
      { y0: 7.35, y1: 8.4, lights: 7, balcony: true },
    ],
    counter: [2.26, 3.7],
    lanterns: 3,
    name: false,
    galleryOut: 0.8,
  },
  paint: SPANISH_PAINT,
};

// ---- The Spanish 64 -------------------------------------------------------

/**
 * The San Leandro (forms/sixty-four.md items 13–19): Romero Landa drew his
 * 64s by scaling his San Ildefonso 74 by 49.5/52, so she is the Spanish 74
 * at 0.95 in length, breadth and height, with one port fewer a side on each
 * gun deck (13 below, 14 above): 50.4 m on the gun deck, 14.3 m extreme.
 * Her heights and section are measured on his drawing of the San
 * Fulgencio's master frame (the lower sills +1.8 m, the upper +3.8 m, the
 * top of the side +4.9 m, a sharper bottom than the Bahama's). Her stern,
 * head, decks and masts were not found: the Spanish 74's at 0.95 (a
 * licence).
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
      rail: { y: 4.9, riseAft: 0.43, riseFwd: 0.7 },
      forecastle: { endX: 0.72 * L64, rail: 1.2 },
      quarterdeck: { startX: 0.47 * L64, rail: 1.75 },
      poop: { startX: 0.2 * L64, rail: 3.5 },
      tiers: [
        {
          id: "lower",
          ports: 13,
          sill: 1.8,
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
      // The Spanish 74's rig at 0.95 (item 19, a licence).
      tables: {
        fore: scaledTable(VICTORY_TABLE.fore, 0.93 * K64),
        main: scaledTable(VICTORY_TABLE.main, 0.93 * K64),
        mizzen: scaledTable(VICTORY_TABLE.mizzen, 0.87 * K64),
      },
      places: {
        fore: { x: 0.88 * L64, deckY: 3.25, heelY: -4.1, rakeDeg: 0.5 },
        main: { x: 0.44 * L64, deckY: 3.25, heelY: -4.1, rakeDeg: 2 },
        mizzen: { x: 0.18 * L64, deckY: 5.5, heelY: -3.2, rakeDeg: 3.5 },
      },
      bowsprit: {
        heelX: 49.8,
        heelY: 5.1,
        steeveDeg: 32,
        length: 15.6 * K64,
        diameter: 0.81,
        jibBoom: [14.6 * K64, 5.0],
        flyingJibBoom: [11.8 * K64, 6.0],
      },
      spanker: {
        gaffThroatY: 19.6 * K64,
        gaffLength: 12.4 * K64,
        boomY: 9.9,
        boomLength: 18.6 * K64,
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
};
