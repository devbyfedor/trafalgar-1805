import { buildSpec } from "./build";
import { FRENCH_PAINT } from "./french";
import type { LookType } from "./types";

// ---- The French 80 --------------------------------------------------------

/** The sills' rise toward the ends, against the water (forms/eighty.md item 4). */
const F80_SILL = { riseAft: 0.3, riseFwd: 0.48 } as const;

/**
 * Sané's 80, the Tonnant class of 1787 and the Bucentaure class of 1802
 * (the same type), measured on the Tonnant's Admiralty plans of 1806 and
 * the Canopus's body plan (forms/eighty.md): 59.2 m on the gun deck, longer
 * than the Victory, 15.8 m extreme; 16 ports a side on each gun deck; the
 * lower sills at +1.9 m, the upper at +4.15 m, the waist's top at +5.8 m; a
 * poop to 13.6 m, the quarterdeck to 0.45 L, the waist open to 0.715 L, the
 * forecastle to a flat beakhead bulkhead; the section the Sané 74's within
 * 0.02; a closed flat stern of two tiers of eight lights. Her masts and
 * yards are Forfait's actual masting of the Auguste, an 80, in 1788,
 * scaled to Sané's 80 by his own ratios (item 13).
 */
export const FRENCH_80: LookType = {
  id: "french-80",
  label: "French 80 (Sané's design)",
  spec: buildSpec(
    {
      id: "french-80-look",
      name: "French 80",
      nation: "france",
      guns: 80,
      decks: 2,
      seed: 1080,
      length: 59.2,
      waterline: 58.4,
      draught: 7.2,
      sternOverhang: 3.45,
      stemOverhang: 2.1,
      // The main wales' lower edge about 0.3 m above the water amidships,
      // rising to about 0.8 m at the mizzen and 1.0 m at the bow (item 4).
      sheer: { lowX: 30, riseAft: 0.9, riseFwd: 0.7 },
      rail: { y: 5.8, riseAft: 0.32, riseFwd: 0.5 },
      forecastle: { endX: 42.3, rail: 1.3 },
      quarterdeck: { startX: 26.7, rail: 1.3 },
      poop: { startX: 13.6, rail: 3.29 },
      tiers: [
        {
          id: "lower",
          ports: 16,
          sill: 1.9,
          port: [1.0, 0.9],
          first: 4.3,
          last: 55.2,
          band: [0.08, 0.3, 0.3],
          rise: F80_SILL,
        },
        {
          // Lids not shown on the plans: as the 74, the upper ports open
          // squares (item 5, low).
          id: "upper",
          ports: 16,
          sill: 4.15,
          port: [0.9, 0.8],
          first: 2.8,
          last: 53.7,
          band: [0.05, 0.26, 0.2],
          rise: F80_SILL,
          open: "all",
        },
        {
          // Eight a side in the British fitting: five under the poop, three
          // forward of it (item 5, low).
          id: "quarterdeck",
          ports: 8,
          sill: 6.4,
          port: [0.7, 0.62],
          first: 4.5,
          last: 23.2,
          xs: [4.5, 6.6, 8.75, 10.9, 13.0, 16.5, 19.9, 23.2],
          rise: { riseAft: 0.32, riseFwd: 0.5 },
        },
        {
          id: "forecastle",
          ports: 2,
          sill: 6.5,
          port: [0.7, 0.62],
          first: 46.0,
          last: 49.4,
          rise: { riseAft: 0.32, riseFwd: 0.5 },
        },
      ],
      wales: [
        [0.3, 1.2],
        [2.95, 0.85],
      ],
      gallery: {
        startX: -2.3,
        endX: 2.3,
        bottom: 2.9,
        top: 8.2,
        tiers: 2,
        lights: 3,
      },
      // The knee and figure reach about 7 m before the stem, the figure
      // about 3.5 m tall, its top near the forecastle rail (item 10).
      head: { length: 6.4, figureBase: 3.8, figureTop: 7.3, rails: 3 },
      beakhead: { x: 57.1, bottom: 5.6 },
      hawse: [
        [58.0, 3.6],
        [58.6, 3.45],
      ],
      // Above the upper-deck ports (item 11).
      channels: {
        fore: [5.3, 43.2, 51.9],
        main: [5.0, 13.9, 25.6],
        mizzen: [7.6, 3.7, 9.4],
      },
      cathead: { x: 56.4, y: 7.6 },
      boats: { startX: 29.5, endX: 39.5, rise: 0.5 },
      sternTiers: 2,
      lanterns: 3,
    },
    {
      // Forfait 1788, the Auguste's masting scaled to Sané's 80 (item 13):
      // the main and fore topmasts equal, the topgallants with long poles.
      tables: {
        fore: {
          lower: 32.3,
          topmast: 21.8,
          topgallant: 14.2,
          heads: { lower: 3.9, topmast: 2.6 },
          pole: 3.9,
          yards: {
            course: 30.6,
            topsail: 23.1,
            topgallant: 14.6,
            royal: 10.2,
          },
        },
        main: {
          lower: 35.4,
          topmast: 21.8,
          topgallant: 14.2,
          heads: { lower: 4.2, topmast: 2.6 },
          pole: 3.9,
          yards: {
            course: 33.3,
            topsail: 23.1,
            topgallant: 14.6,
            royal: 10.2,
          },
        },
        mizzen: {
          lower: 24.0,
          topmast: 14.5,
          topgallant: 11.1,
          heads: { lower: 2.9, topmast: 1.7 },
          pole: 3.0,
          yards: { course: 21.0, topsail: 15.3, topgallant: 10.0 },
        },
      },
      // Measured on the Tonnant (item 12); the main and fore stepped on the
      // keelson, the short mizzen on the lower deck (a licence: Forfait
      // gives no steps).
      places: {
        fore: { x: 51.5, deckY: 3.55, heelY: -5.0, rakeDeg: 0 },
        main: { x: 24.7, deckY: 3.55, heelY: -5.3, rakeDeg: 0.5 },
        mizzen: { x: 9.1, deckY: 6.0, heelY: 1.2, rakeDeg: 1 },
      },
      // 20.9 m, three quarters outboard; steeved 7 pouces a foot (about
      // 30°, Forfait for the 74); jib-boom 15.8 m (item 13).
      bowsprit: {
        heelX: 59.0,
        heelY: 6.4,
        steeveDeg: 30,
        length: 20.9 * 0.75,
        diameter: 0.92,
        jibBoom: [15.8, 5.6],
        flyingJibBoom: [12.6, 6.6],
      },
      // Not in Forfait's list: Steel's rule of 1797 (the boom as the main
      // topsail yard, the gaff five-eighths of it), a licence.
      spanker: {
        gaffThroatY: 21.6,
        gaffLength: 14.4,
        boomY: 10.3,
        boomLength: 23.1,
      },
    },
  ),
  /** Her section (the Sané 74's within 0.02) and plan (items 7, 8). */
  form: {
    beam: 15.8,
    section: [
      [0, 1],
      [0.5, 1],
      [0.6, 0.995],
      [1.3, 0.98],
      [2.0, 0.955],
      [2.7, 0.92],
      [3.4, 0.88],
      [4.1, 0.84],
      [4.8, 0.81],
      [5.5, 0.78],
      [5.8, 0.765],
      [6.3, 0.75],
      [8.0, 0.65],
      [10.0, 0.62],
    ],
    middle: [0.42, 0.73],
    bowFullWater: 2.2,
    bowFull: 2.4,
    runFull: 1.6,
    sternShare: 0.72,
    bulwark: 1.5,
  },
  /** Closed and flat: two tiers of eight lights, a plain moulded band between (item 9). */
  stern: {
    tiers: [
      { y0: 4.4, y1: 5.45, lights: 8 },
      { y0: 6.7, y1: 7.65, lights: 8 },
    ],
    counter: [3.2, 4.0],
    lanterns: 3,
    name: true,
    galleryOut: 0.9,
  },
  paint: FRENCH_PAINT,
};
