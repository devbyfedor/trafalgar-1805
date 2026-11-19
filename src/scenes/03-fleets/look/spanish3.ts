import { buildSpec, type HullFigures } from "./build";
import { SPANISH_PAINT } from "./paints";
import type { MastTable } from "./rigs";
import { scaledMontanes } from "./spanish";
import type { LookType } from "./types";

/**
 * The Spanish three-deckers (A2 part 2; docs/research/scene-03/forms/
 * spanish-three-decker.md and its check): Romero Landa's Santa Ana class,
 * for the Santa Ana and the Príncipe de Asturias, and the Rayo, an old
 * two-decker raised to three decks in 1804. Every figure not found is a
 * licence named in docs/decisions.md, "Scene 3, stage A, A2 part 2".
 */

/**
 * The Santa Ana's own masting table, as reduced after her trials by the
 * royal order of 8 April 1785 (Juan-García Aguado 2020, pp. 158–159, found
 * by the Trinidad's checker; forms/four-decker.check.md item 26, ruling
 * R5): pies de Burgos at 0.2786 m, mastheads where the table gives them,
 * the others in the same proportion; each topmast's fid at the foot of the
 * masthead below, as the Spanish table of the 74. It serves her class and
 * the Trinidad, whose breadth was hers (58 pies).
 */
export const SANTA_ANA_MASTS: Record<"fore" | "main" | "mizzen", MastTable> = {
  fore: {
    lower: 36.22,
    topmast: 21.17,
    topgallant: 14.49,
    heads: { lower: 4.48, topmast: 2.35 },
    pole: 5.3,
    block: 0,
    yards: { course: 29.25, topsail: 22.57, topgallant: 15.42, royal: 10.17 },
  },
  main: {
    lower: 39.33,
    topmast: 22.94,
    topgallant: 15.74,
    heads: { lower: 4.76, topmast: 2.55 },
    pole: 5.76,
    block: 0,
    yards: { course: 33.15, topsail: 25.21, topgallant: 17.04, royal: 11.14 },
  },
  mizzen: {
    lower: 26.75,
    topmast: 15.97,
    topgallant: 10.8,
    heads: { lower: 3.3, topmast: 1.8 },
    pole: 3.9,
    block: 0,
    yards: { course: 21.75, topsail: 17.55, topgallant: 11.89 },
  },
};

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
 * lion. Her masts and yards are the Santa Ana's own table, as reduced in
 * 1785 (found by the Trinidad's checker).
 */
export const SPANISH_THREE_DECKER: LookType = {
  id: "spanish-three-decker",
  label: "Spanish three-decker (the Santa Ana class)",
  spec: buildSpec(SANTA_ANA_HULL, {
    // The Santa Ana's own table (above), in place of the Montañés's scaled
    // by 1.11 that the class's check proposed before it was found.
    tables: SANTA_ANA_MASTS,
    // Measured on the stumps (item 12); upright; the steps as the
    // Victory's for her draught (a licence).
    places: {
      fore: { x: 51.5, deckY: 6.0, heelY: -5.2, rakeDeg: 0.3 },
      main: { x: 24.9, deckY: 6.0, heelY: -5.3, rakeDeg: 0.3 },
      mizzen: { x: 9.45, deckY: 8.6, heelY: 2.0, rakeDeg: 0.3 },
    },
    // Steeved about 31° on the draught (item 12, ruling R4).
    // The table's bowsprit 22.59 m, three quarters outboard, and jib-boom
    // 16.16 m; the gaff and boom the Montañés's scaled by 1.11 (not in the
    // Santa Ana's table).
    bowsprit: {
      heelX: 57.4,
      heelY: 8.0,
      steeveDeg: 31,
      length: 22.59 * 0.75,
      diameter: 0.98,
      jibBoom: [16.16, 5.8],
      flyingJibBoom: [13.1, 7.0],
    },
    spanker: {
      gaffThroatY: 25.6,
      gaffLength: 15.3,
      boomY: 12.4,
      boomLength: 18.6,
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
   * upper deck and the quarterdeck, each of eight lights between seven
   * narrow pilasters, an open balcony with a balustrade at the foot of each
   * of the upper two (item 9: Berlinguero's plate of a 112; medium-low for
   * the balconies).
   */
  stern: {
    tiers: [
      { y0: 5.0, y1: 6.3, lights: 8 },
      { y0: 7.6, y1: 8.7, lights: 8, balcony: true },
      { y0: 9.6, y1: 10.5, lights: 8, balcony: true },
    ],
    counter: [2.9, 4.6],
    lanterns: 3,
    name: false,
    galleryOut: 1.0,
  },
  paint: SPANISH_PAINT,
  // The crowned rampant lion of the Spanish ordinances, gilded.
  figure: { kind: "lion" },
};

// ---- The Rayo ---------------------------------------------------------------

const LR = 54.5;

/**
 * The Rayo (item 14 and F): built at Havana in 1749 as an 80-gun two-decker
 * of the Gaztañeta era, given a third tier at La Carraca in 1804 by decking
 * her waist between the quarterdeck and the forecastle ("castillo y
 * alcázar corridos, formando una tercera batería"): 54.5 m by 16.25 m
 * (her twin the Fénix's British measure); 15 and 16 lidded ports a side on
 * her two old gun decks and 16 small ones along the new third tier. By
 * Bouyón's own plan of the conversion (1804, found by the check): the
 * third tier's sills about +6.1 m, the top of the side about +6.8 m and
 * flush from the poop's front to the forecastle, with hammock nettings
 * above; the main and fore channels under the third tier at about +5.8 m;
 * the poop kept to 0.23 L, its rail +8.9 to +9.5 m; quarter galleries of
 * three tiers; the masts at 0.18, 0.45 and 0.88 L. Her lower heights from
 * her twin's draught of 1780; the Santa Ana class's section and plan; the
 * twin's stern with a third tier of lights above (a licence); the rig the
 * type's at 0.98: a short, high, three-tiered ship.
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
      rail: { y: 6.8, riseAft: 0.5, riseFwd: 0.6 },
      quarterdeck: { startX: 0.5 * LR, rail: 0 },
      forecastle: { endX: 0.5 * LR, rail: 0 },
      poop: { startX: 0.23 * LR, rail: 1.93 },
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
          sill: 6.1,
          port: [0.65, 0.62],
          first: 1.2,
          last: 49.2,
          band: [0.05, 0.26, 0.2],
          rise: SILL3,
          open: "all",
        },
      ],
      // The Santa Ana's galleries (always given), a tier higher.
      gallery: {
        ...(SANTA_ANA_HULL.gallery as NonNullable<HullFigures["gallery"]>),
        top: 10.4,
        tiers: 3,
      },
      head: { length: 5.2, figureBase: 4.4, figureTop: 9.0, rails: 3 },
      beakhead: { x: 0.95 * LR, bottom: 6.9 },
      hawse: [
        [54.2, 4.1],
        [54.8, 3.95],
      ],
      // Under the third tier (Bouyón's plan).
      channels: {
        fore: [5.8, 39.0, 47.9],
        main: [5.8, 13.0, 24.5],
        mizzen: [7.0, 2.7, 9.8],
      },
      cathead: { x: 51.0, y: 9.0 },
      boats: { startX: 25.0, endX: 34.0, rise: 0.55 },
    },
    {
      tables: {
        fore: scaledMontanes(SANTA_ANA_MASTS.fore, 0.98),
        main: scaledMontanes(SANTA_ANA_MASTS.main, 0.98),
        mizzen: scaledMontanes(SANTA_ANA_MASTS.mizzen, 0.98),
      },
      places: {
        fore: { x: 0.88 * LR, deckY: 5.6, heelY: -5.2, rakeDeg: 0.3 },
        main: { x: 0.45 * LR, deckY: 5.6, heelY: -5.3, rakeDeg: 0.3 },
        mizzen: { x: 0.18 * LR, deckY: 7.6, heelY: 1.9, rakeDeg: 0.3 },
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
      { y0: 6.6, y1: 7.5, lights: 8, balcony: true },
      { y0: 8.3, y1: 9.1, lights: 8 },
    ],
    counter: [2.8, 4.5],
    lanterns: 3,
    name: false,
    galleryOut: 0.95,
  },
  paint: SPANISH_PAINT,
  // The crowned rampant lion of the Spanish ordinances, gilded.
  figure: { kind: "lion" },
};
