import { buildSpec, type HullFigures } from "./build";
import { SPANISH_PAINT } from "./paints";
import type { MastTable } from "./rigs";
import type { LookType } from "./types";

/**
 * The Spanish three-deckers (A2 part 2; docs/research/scene-03/forms/
 * spanish-three-decker.md and its check): Romero Landa's Santa Ana class,
 * for the Santa Ana and the Príncipe de Asturias, and the Rayo, an old
 * two-decker raised to three decks in 1804. Every figure not found is a
 * licence named in docs/decisions.md, "Scene 3, stage A, A2 part 2".
 */

/** The Victory's spar table (Steel's 100-gun ship; scene 1), metres. */
const VICTORY: Record<"fore" | "main" | "mizzen", MastTable> = {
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

function scaled(t: MastTable, k: number): MastTable {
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

// ---- The Santa Ana class ----------------------------------------------------

const L3 = 58.5;
/** The sills' rise toward the ends (item 4: +0.6 to +0.9 aft, +0.4 to +0.5 forward). */
const SILL3 = { riseAft: 0.78, riseFwd: 0.66 } as const;

const SANTA_ANA_HULL: HullFigures = {
  id: "spanish-three-decker-look",
  name: "Spanish three-decker",
  nation: "spain",
  guns: 112,
  decks: 3,
  seed: 1784,
  length: L3,
  waterline: 57.8,
  draught: 6.9,
  sternOverhang: 4.4,
  stemOverhang: 2.1,
  // The main wale's lower edge +0.45 m amidships, about +1.6 at the stern
  // and +1.4 at the bow (item 4).
  sheer: { lowX: 29, riseAft: 1.15, riseFwd: 0.95 },
  // The waist's top +8.3 m; the quarterdeck rail +9.5 at its fore end,
  // rising steadily to +10.85 at the stern; the taffrail +11.65; the
  // forecastle rail +8.95 to +9.3 (item 4). The poop's light open rail,
  // about 0.5 m over the quarterdeck's, from the taffrail to 6.9 m (item 6).
  rail: { y: 8.3, riseAft: 1.17, riseFwd: 0.55 },
  quarterdeck: { startX: 0.43 * L3, rail: 1.2 },
  forecastle: { endX: 0.71 * L3, rail: 0.55 },
  poop: { startX: 6.9, rail: 1.7 },
  tiers: [
    {
      id: "lower",
      ports: 15,
      sill: 2.22,
      port: [0.95, 0.85],
      first: 3.95,
      last: 51.3,
      band: [0.08, 0.32, 0.3],
      rise: SILL3,
    },
    {
      id: "middle",
      ports: 16,
      sill: 4.38,
      port: [0.9, 0.8],
      first: 2.25,
      last: 53.1,
      band: [0.06, 0.3, 0.25],
      rise: SILL3,
    },
    {
      // Open squares, as on the Madrid model (item 5, medium-low).
      id: "upper",
      ports: 16,
      sill: 6.46,
      port: [0.8, 0.7],
      first: 0.8,
      last: 51.2,
      band: [0.05, 0.28, 0.2],
      rise: SILL3,
      open: "all",
    },
    {
      id: "quarterdeck",
      ports: 8,
      sill: 8.5,
      port: [0.7, 0.62],
      first: -0.7,
      last: 22.5,
      rise: { riseAft: 0.75, riseFwd: 0.55 },
    },
  ],
  wales: [
    [0.45, 1.15],
    [3.3, 0.9],
    [5.4, 0.9],
  ],
  // Three tiers of three lights, the lowest projecting most, a large drop
  // ending in a scroll (item 9).
  gallery: {
    startX: -3.6,
    endX: 1.6,
    bottom: 4.5,
    top: 11.0,
    tiers: 3,
    lights: 3,
  },
  // A crowned rampant lion, full length, about 5.5 m tall from +4.3 m to
  // +9.7 m, its fore side 5.3 m before the stem (item 10).
  head: { length: 5.3, figureBase: 4.3, figureTop: 9.7, rails: 3 },
  beakhead: { x: 0.94 * L3, bottom: 7.0 },
  hawse: [
    [57.6, 4.2],
    [58.2, 4.05],
  ],
  // Above the third tier's ports; the mizzen's higher (item 11).
  channels: {
    fore: [7.3, 41.4, 51.0],
    main: [7.3, 12.7, 24.9],
    mizzen: [8.2, 2.9, 10.0],
  },
  cathead: { x: 53.6, y: 9.4 },
  boats: { startX: 28.0, endX: 38.5, rise: 0.55 },
  sternTiers: 2,
  lanterns: 3,
};

/**
 * Romero Landa's Santa Ana class (item 1–13): the Salvador del Mundo's
 * Admiralty draught of 1806 (a ship built to the Santa Ana's plans in the
 * same yard), measured, drawn at the class's 210 pies (58.5 m), 16.55 m
 * extreme: 15, 16 and 16 ports a side and eight on the quarterdeck, none on
 * the forecastle; the third tier open squares; the quarterdeck rail rising
 * to the stern, a poop's light rail over the after part; fuller than the
 * 74s up to the upper deck, falling in to 0.75 at the waist rail; a flat
 * stern under a great horseshoe arch, three tiers of lights, an open
 * balcony at the foot
 * of each of the upper two; quarter galleries of three tiers; a crowned
 * lion. No Spanish masting was found: the Victory's spar table scaled from
 * the trucks in Berlinguero's broadside, 1.05 for the main and fore and
 * 0.96 for the mizzen (a licence).
 */
export const SPANISH_THREE_DECKER: LookType = {
  id: "spanish-three-decker",
  label: "Spanish three-decker (the Santa Ana class)",
  spec: buildSpec(SANTA_ANA_HULL, {
    tables: {
      fore: scaled(VICTORY.fore, 1.05),
      main: scaled(VICTORY.main, 1.05),
      mizzen: scaled(VICTORY.mizzen, 0.96),
    },
    // Measured on the stumps (item 12); upright; the steps as the
    // Victory's for her draught (a licence).
    places: {
      fore: { x: 51.5, deckY: 6.0, heelY: -4.9, rakeDeg: 0.5 },
      main: { x: 24.9, deckY: 6.0, heelY: -4.9, rakeDeg: 1 },
      mizzen: { x: 9.45, deckY: 8.6, heelY: -3.9, rakeDeg: 2 },
    },
    // Steeved about 31° on the draught (item 12, ruling R4).
    bowsprit: {
      heelX: 57.4,
      heelY: 8.0,
      steeveDeg: 31,
      length: 17.7,
      diameter: 0.98,
      jibBoom: [17.0, 6.1],
      flyingJibBoom: [13.6, 7.2],
    },
    spanker: {
      gaffThroatY: 24.6,
      gaffLength: 14.4,
      boomY: 12.4,
      boomLength: 21.7,
    },
  }),
  /** The Salvador del Mundo's section and plan (items 7, 8). */
  form: {
    beam: 16.55,
    section: [
      [0, 1],
      [1.3, 1],
      [1.9, 0.99],
      [2.7, 0.965],
      [3.6, 0.92],
      [4.45, 0.86],
      [5.3, 0.82],
      [6.2, 0.79],
      [7.0, 0.76],
      [8.2, 0.75],
      [11.5, 0.71],
    ],
    middle: [0.45, 0.65],
    bowFullWater: 2.3,
    bowFull: 2.4,
    runFull: 1.6,
    sternShare: 0.7,
    bulwark: 1.6,
  },
  /**
   * Three tiers of lights under the great arch, at the middle deck, the
   * upper deck and the quarterdeck (twelve, thirteen and eleven bays), an
   * open balcony with a balustrade at the foot of each of the upper two
   * (item 9: Berlinguero's plate of a 112; medium-low for the balconies).
   */
  stern: {
    tiers: [
      { y0: 5.0, y1: 6.3, lights: 12 },
      { y0: 7.6, y1: 8.7, lights: 13, balcony: true },
      { y0: 9.6, y1: 10.5, lights: 11, balcony: true },
    ],
    counter: [2.9, 4.6],
    lanterns: 3,
    name: false,
    galleryOut: 1.0,
  },
  paint: SPANISH_PAINT,
};

// ---- The Rayo ---------------------------------------------------------------

const LR = 54.3;

/**
 * The Rayo (item 14 and F): built at Havana in 1749 as an 80-gun two-decker
 * of the Gaztañeta era, given a third tier at La Carraca in 1804 by decking
 * her waist between the quarterdeck and the forecastle ("castillo y
 * alcázar corridos, formando una tercera batería"): 54.3 m by 16.25 m
 * (her twin the Fénix's British measure); 15 and 16 lidded ports a side on
 * her two old gun decks and 16 small ones along the whole of the new third
 * tier, with no waist; a raised poop with carronades. Her heights from her
 * twin's draught of 1780 (the lower sills +1.8 m, the upper +4.1 m, the poop
 * rail +9.3 to +10.3 m), the third tier's sills about +6.3 m and its rail
 * about +7.5 m (a licence, low for the look); the Santa Ana class's section
 * and plan; the twin's stern (one open balcony, a lower tier of seven
 * lights); the rig the type's at 0.98: a short, high, three-tiered ship.
 */
export const RAYO: LookType = {
  id: "rayo",
  label: "The Rayo (an old two-decker given a third tier)",
  spec: buildSpec(
    {
      ...SANTA_ANA_HULL,
      id: "rayo-look",
      name: "Rayo",
      guns: 100,
      seed: 1749,
      length: LR,
      waterline: 54.3,
      draught: 7.0,
      sternOverhang: 4.0,
      // Flush from the stern to the forecastle's front: no waist.
      rail: { y: 7.5, riseAft: 1.0, riseFwd: 0.6 },
      quarterdeck: { startX: 0.5 * LR, rail: 0 },
      forecastle: { endX: 0.5 * LR, rail: 0 },
      poop: { startX: 0.23 * LR, rail: 1.46 },
      tiers: [
        {
          id: "lower",
          ports: 15,
          sill: 1.8,
          port: [0.95, 0.85],
          first: 4.2,
          last: 48.0,
          band: [0.08, 0.32, 0.3],
          rise: SILL3,
        },
        {
          id: "middle",
          ports: 16,
          sill: 4.1,
          port: [0.88, 0.78],
          first: 2.4,
          last: 49.6,
          band: [0.06, 0.3, 0.25],
          rise: SILL3,
        },
        {
          id: "upper",
          ports: 16,
          sill: 6.3,
          port: [0.72, 0.6],
          first: 1.2,
          last: 49.2,
          band: [0.05, 0.26, 0.2],
          rise: SILL3,
          open: "all",
        },
      ],
      gallery: { ...SANTA_ANA_HULL.gallery, top: 10.4, tiers: 3 },
      head: { length: 5.2, figureBase: 4.4, figureTop: 9.0, rails: 3 },
      beakhead: { x: 0.95 * LR, bottom: 6.9 },
      hawse: [
        [54.2, 4.1],
        [54.8, 3.95],
      ],
      channels: {
        fore: [7.3, 39.0, 48.0],
        main: [7.3, 12.0, 23.4],
        mizzen: [8.0, 2.7, 9.4],
      },
      cathead: { x: 51.0, y: 9.0 },
      boats: { startX: 25.0, endX: 34.0, rise: 0.55 },
    },
    {
      tables: {
        fore: scaled(VICTORY.fore, 1.05 * 0.98),
        main: scaled(VICTORY.main, 1.05 * 0.98),
        mizzen: scaled(VICTORY.mizzen, 0.96 * 0.98),
      },
      places: {
        fore: { x: 0.889 * LR, deckY: 6.0, heelY: -5.0, rakeDeg: 0.5 },
        main: { x: 0.429 * LR, deckY: 6.0, heelY: -5.0, rakeDeg: 1 },
        mizzen: { x: 0.163 * LR, deckY: 8.3, heelY: -4.0, rakeDeg: 2 },
      },
      bowsprit: {
        heelX: 54.0,
        heelY: 7.7,
        steeveDeg: 31,
        length: 16.9,
        diameter: 0.94,
        jibBoom: [16.2, 5.8],
        flyingJibBoom: [13.0, 6.9],
      },
      spanker: {
        gaffThroatY: 23.4,
        gaffLength: 13.7,
        boomY: 11.8,
        boomLength: 20.7,
      },
    },
  ),
  form: {
    beam: 16.25,
    section: [
      [0, 1],
      [1.3, 1],
      [1.9, 0.99],
      [2.7, 0.96],
      [3.6, 0.91],
      [4.45, 0.85],
      [5.3, 0.81],
      [6.2, 0.78],
      [7.0, 0.76],
      [8.0, 0.75],
      [11.0, 0.71],
    ],
    middle: [0.42, 0.66],
    bowFullWater: 2.2,
    bowFull: 2.3,
    runFull: 1.5,
    sternShare: 0.7,
    bulwark: 1.5,
  },
  stern: {
    tiers: [
      { y0: 4.7, y1: 5.8, lights: 7 },
      { y0: 7.0, y1: 8.0, lights: 9, balcony: true },
    ],
    counter: [2.8, 4.5],
    lanterns: 3,
    name: false,
    galleryOut: 0.95,
  },
  paint: SPANISH_PAINT,
};
