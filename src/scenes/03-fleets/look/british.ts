import { buildSpec } from "./build";
import { BRITISH_PAINT } from "./fleet";
import { ftIn } from "./rigs";
import type { LookType } from "./types";

/**
 * The British two-deckers (A2 part 2): the 74 and the 64. Their numbers and
 * sources are in docs/research/scene-03/forms/ (each type's note and its
 * check); every figure not found there is a licence named in
 * docs/decisions.md, "Scene 3, stage A, A2 part 2".
 */

// ---- The British 74 -------------------------------------------------------

/** Port spacing on the Mars's gun decks, 11 ft (forms/british-74.md item 4). */
const PITCH = 3.37;
/** Lower ports: seven, a wider space (3.67 m), seven more. */
const LOWER_X = [
  ...Array.from({ length: 7 }, (_, i) => 4.6 + i * PITCH),
  ...Array.from({ length: 7 }, (_, i) => 4.6 + 6 * PITCH + 3.67 + i * PITCH),
];
/** The main wale's sweep into the counter and to the stem (item 3). */
const MARS_SHEER = { riseAft: 1.5, riseFwd: 0.85 } as const;
/** The decks and port tiers rise much less: about 0.6 m aft and 0.45 m forward (item 3, corrected by the check). */
const MARS_TIERS = { riseAft: 0.6, riseFwd: 0.45 } as const;

/**
 * The type ship is the Mars of 1794, Henslow's large class (forms/
 * british-74.md): 176 ft by 49 ft (53.65 × 14.94 m), in the middle of the
 * fleet's British-built 74s and of their common proportion; measured on
 * her Admiralty draught and plans, with her own rigged model. The lower
 * sills at +1.55 m and the upper at +3.63 m; 14 and 15 ports a side; the
 * top of the side at +5.0 m with the channels at the same height; a poop to
 * 0.23 L, the quarterdeck to 0.47 L, the waist open to 0.72 L; the side
 * falling in to 0.85 of the greatest breadth at its top (less tumblehome
 * than the French 74); a closed square stern of two tiers. Her spars are
 * Steel's table for a 74 of 1,799 tons (1794), which his own worked example
 * of the masting rule fits to her size.
 */
export const BRITISH_74: LookType = {
  id: "british-74",
  label: "British 74 (the Mars)",
  spec: buildSpec(
    {
      id: "british-74-look",
      name: "British 74",
      nation: "britain",
      guns: 74,
      decks: 2,
      seed: 1794,
      length: 53.65,
      waterline: 52.9,
      draught: 6.45,
      sternOverhang: 3.1,
      stemOverhang: 1.7,
      sheer: { lowX: 31, ...MARS_SHEER },
      // The waist's top at +5.0 m; the quarterdeck's bulwark about +6.0 at
      // its fore end; the poop's side +7.5 to +8.0 aft; the forecastle rail
      // about +6.0 (item 3).
      rail: { y: 5.0, riseAft: 0.75, riseFwd: 0.45 },
      forecastle: { endX: 38.5, rail: 0.94 },
      quarterdeck: { startX: 25.2, rail: 1.05 },
      poop: { startX: 12.3, rail: 1.77 },
      tiers: [
        {
          id: "lower",
          ports: 14,
          sill: 1.55,
          port: [1.03, 0.92],
          first: LOWER_X[0],
          last: LOWER_X[13],
          xs: LOWER_X,
          band: [0.08, 0.3, 0.3],
          rise: MARS_TIERS,
        },
        {
          id: "upper",
          ports: 15,
          sill: 3.63,
          port: [0.96, 0.86],
          first: 3.1,
          last: 50.3,
          band: [0.06, 0.28, 0.2],
          rise: MARS_TIERS,
        },
        {
          // Six or seven a side by 1805 (12 to 14 quarterdeck guns): seven
          // drawn, over the 1788 draught's five aft (item 4, low).
          id: "quarterdeck",
          ports: 7,
          sill: 5.65,
          port: [0.72, 0.62],
          first: 2.0,
          last: 22.4,
          rise: { riseAft: 0.75, riseFwd: 0.45 },
        },
        {
          id: "forecastle",
          ports: 2,
          sill: 5.4,
          port: [0.7, 0.58],
          first: 42.2,
          last: 46.4,
          rise: { riseAft: 0.75, riseFwd: 0.45 },
        },
      ],
      wales: [
        [0, 1.4],
        [2.6, 0.82],
      ],
      gallery: {
        startX: -1.8,
        endX: 2.3,
        bottom: 3.4,
        top: 8.0,
        tiers: 2,
        lights: 3,
      },
      // A full-length figure from about +2.5 to +6.5 m, the head 5.3 m
      // before the stem; two or three headrails (item 9).
      head: { length: 5.3, figureBase: 2.9, figureTop: 6.5, rails: 3 },
      // The upper deck carried round to the stem; a light partition across
      // under the forecastle's straight fore edge at about 52.5 m (item 9).
      beakhead: { x: 52.5, bottom: 5.9 },
      hawse: [
        [53.1, 2.3],
        [53.8, 2.3],
      ],
      // Above the upper-deck ports at the top of the side (item 10).
      channels: {
        fore: [5.0, 41.9, 48.2],
        main: [5.0, 16.9, 24.4],
        mizzen: [6.1, 3.5, 8.6],
      },
      cathead: { x: 52.4, y: 6.6 },
      boats: { startX: 27.6, endX: 36.4, rise: 0.5 },
      sternTiers: 2,
      lanterns: 3,
    },
    {
      // Steel's 74 of 1,799 tons, 1794 (item 12).
      tables: {
        fore: {
          lower: ftIn(98, 6),
          topmast: ftIn(58, 8),
          topgallant: ftIn(29, 4),
          yards: {
            course: ftIn(85),
            topsail: ftIn(62),
            topgallant: ftIn(40, 6),
            royal: ftIn(31),
          },
        },
        main: {
          lower: ftIn(111),
          topmast: ftIn(66),
          topgallant: ftIn(33),
          yards: {
            course: ftIn(97),
            topsail: ftIn(70),
            topgallant: ftIn(46, 6),
            royal: ftIn(35),
          },
        },
        mizzen: {
          lower: ftIn(95),
          topmast: ftIn(49),
          topgallant: ftIn(24, 6),
          yards: {
            course: ftIn(62),
            topsail: ftIn(47),
            topgallant: ftIn(31, 6),
          },
        },
      },
      // Measured on her draught; heels by the plan (item 11).
      places: {
        fore: { x: 47.7, deckY: 3.2, heelY: -4.0, rakeDeg: 0.5 },
        main: { x: 23.8, deckY: 3.2, heelY: -4.3, rakeDeg: 2 },
        mizzen: { x: 8.6, deckY: 5.2, heelY: -3.45, rakeDeg: 3.5 },
      },
      // 67 ft 6 in, three quarters of it outboard as the Victory's; steeved
      // about 30° (her model), its bed at the stem head; the jib-boom 50 ft
      // 4 in (items 12, 15); the flying jib-boom the Victory's scaled.
      bowsprit: {
        heelX: 53.9,
        heelY: 6.1,
        steeveDeg: 30,
        length: ftIn(67, 6) * 0.75,
        diameter: 0.82,
        jibBoom: [ftIn(50, 4), 5.4],
        flyingJibBoom: [12.0, 6.4],
      },
      // The boom as long as the main topsail yard, the gaff five-eighths of
      // it (Steel, 1797; item 13).
      spanker: {
        gaffThroatY: 21.6,
        gaffLength: 13.3,
        boomY: 8.6,
        boomLength: 21.3,
      },
    },
  ),
  /** The Mars's section and plan (items 6 and 7). */
  form: {
    beam: 14.94,
    section: [
      [0, 1],
      [1.3, 1],
      [1.5, 0.99],
      [2.0, 0.98],
      [2.5, 0.955],
      [3.0, 0.93],
      [3.5, 0.9],
      [4.0, 0.88],
      [4.5, 0.87],
      [5.0, 0.85],
      [6.3, 0.84],
      [9.0, 0.81],
    ],
    middle: [0.385, 0.73],
    bowFullWater: 2.2,
    bowFull: 2.6,
    runFull: 1.7,
    sternShare: 0.7,
    bulwark: 1.6,
  },
  /**
   * Closed and square, as her model: two tiers of seven or eight lights,
   * carved friezes between and above, a name board under the lower tier
   * (item 8).
   */
  stern: {
    tiers: [
      { y0: 4.5, y1: 5.45, lights: 8 },
      { y0: 6.6, y1: 7.45, lights: 7 },
    ],
    counter: [2.6, 4.4],
    lanterns: 3,
    name: true,
    galleryOut: 0.85,
  },
  paint: BRITISH_PAINT,
};

// ---- The British 64 -------------------------------------------------------

/**
 * The British 64, for the Agamemnon, the Africa and the Polyphemus (forms/
 * sixty-four.md): the Ardent class (Slade, on the lines of the captured
 * Fougueux), measured on three Admiralty draughts and the Polyphemus's own
 * plans: 160 ft by 44 ft 4 in (48.8 × 13.5 m), 0.86 of the Victory both
 * ways; 13 ports a side on each gun deck at a pitch of 3.4 m, lids below
 * and open squares above (the 1775 model); the lower sills at +1.50 m and
 * the upper at +3.54 m, the waist's top at +4.72 m; a short poop, the
 * quarterdeck to 0.455 L, the waist open to 0.75 L; the French 74's
 * tumblehome over a sharper bottom; a flat stern with its upper tier an
 * open gallery behind a balustrade, roofed by the poop; Steel's 64-gun
 * spars (1794).
 */
export const BRITISH_64: LookType = {
  id: "british-64",
  label: "British 64 (the Ardent class)",
  spec: buildSpec(
    {
      id: "british-64-look",
      name: "British 64",
      nation: "britain",
      guns: 64,
      decks: 2,
      seed: 1781,
      length: 48.8,
      waterline: 48.1,
      draught: 5.8,
      sternOverhang: 2.9,
      stemOverhang: 1.5,
      sheer: { lowX: 27, riseAft: 1.2, riseFwd: 0.8 },
      // The waist's top +4.72 m; the quarterdeck's side +5.3 at its break,
      // +6.1 at 0.24 L, +7.15 over the AP; the forecastle's +5.45 (item 3).
      rail: { y: 4.72, riseAft: 1.4, riseFwd: 0.5 },
      forecastle: { endX: 36.5, rail: 0.62 },
      quarterdeck: { startX: 22.2, rail: 0.53 },
      // A short poop to about 0.2 L (the Polyphemus's deck plans, 0.19 L;
      // the rail's drift at about 0.22 L on all three classes; item 5).
      poop: { startX: 9.6, rail: 0.8 },
      tiers: [
        {
          id: "lower",
          ports: 13,
          sill: 1.5,
          port: [0.96, 0.83],
          first: 3.35,
          last: 44.3,
          band: [0.08, 0.28, 0.28],
          rise: { riseAft: 0.4, riseFwd: 0.3 },
        },
        {
          id: "upper",
          ports: 13,
          sill: 3.54,
          port: [0.83, 0.77],
          first: 1.8,
          last: 42.6,
          band: [0.05, 0.26, 0.2],
          rise: { riseAft: 0.4, riseFwd: 0.3 },
          open: "all",
        },
        {
          id: "quarterdeck",
          ports: 6,
          sill: 5.55,
          port: [0.68, 0.58],
          first: 3.7,
          last: 18.6,
          xs: [3.7, 6.5, 9.9, 12.8, 15.7, 18.6],
          rise: { riseAft: 1.4, riseFwd: 0.5 },
        },
        {
          id: "forecastle",
          ports: 2,
          sill: 4.95,
          port: [0.66, 0.55],
          first: 38.3,
          last: 42.5,
          rise: { riseAft: 1.4, riseFwd: 0.5 },
        },
      ],
      wales: [
        [-0.2, 1.2],
        [2.45, 0.8],
      ],
      gallery: {
        startX: -1.7,
        endX: 1.9,
        bottom: 3.0,
        top: 7.2,
        tiers: 2,
        lights: 3,
      },
      // The Polyphemus's figure from about +2.9 to +5.6 m; the knee 3.5 to
      // 4.5 m before the stem; a flat bulkhead above the head (item 9).
      head: { length: 4.2, figureBase: 2.9, figureTop: 5.6, rails: 3 },
      beakhead: { x: 47.3, bottom: 5.0 },
      hawse: [
        [48.3, 2.4],
        [48.9, 2.3],
      ],
      channels: {
        fore: [4.72, 38.6, 44.6],
        main: [4.72, 14.8, 22.0],
        mizzen: [5.9, 3.0, 8.4],
      },
      cathead: { x: 47.0, y: 5.9 },
      boats: { startX: 24.5, endX: 33.5, rise: 0.45 },
      sternTiers: 2,
      lanterns: 3,
    },
    {
      // Steel 1794, the 64-gun column (item 12).
      tables: {
        fore: {
          lower: 27.3,
          topmast: 16.2,
          topgallant: 8.1,
          yards: { course: 24.2, topsail: 17.5, topgallant: 10.5, royal: 8.7 },
        },
        main: {
          lower: 30.8,
          topmast: 17.8,
          topgallant: 8.9,
          yards: { course: 27.5, topsail: 19.9, topgallant: 11.9, royal: 9.8 },
        },
        mizzen: {
          lower: 26.2,
          topmast: 13.3,
          topgallant: 6.6,
          yards: { course: 17.5, topsail: 13.2, topgallant: 8.8 },
        },
      },
      // Measured (item 11); heels as the Mars's, for her draught (a licence).
      places: {
        fore: { x: 43.5, deckY: 3.0, heelY: -3.7, rakeDeg: 0.5 },
        main: { x: 21.3, deckY: 3.0, heelY: -3.9, rakeDeg: 2 },
        mizzen: { x: 7.7, deckY: 5.1, heelY: -3.0, rakeDeg: 3.5 },
      },
      bowsprit: {
        heelX: 48.9,
        heelY: 5.3,
        steeveDeg: 31,
        length: 18.4 * 0.75,
        diameter: 0.74,
        jibBoom: [13.3, 4.8],
        flyingJibBoom: [13.1, 6.0],
      },
      // Steel's rules for 1805: the driver boom 19.9 m, the gaff 12.4 m.
      spanker: {
        gaffThroatY: 19.6,
        gaffLength: 12.4,
        boomY: 7.9,
        boomLength: 19.9,
      },
    },
  ),
  /** The Ardent class's section and plan (items 6, 7). */
  form: {
    beam: 13.5,
    section: [
      [0, 1],
      [1.2, 1],
      [1.5, 0.99],
      [2.1, 0.96],
      [2.8, 0.91],
      [3.4, 0.855],
      [4.05, 0.81],
      [4.75, 0.77],
      [7.5, 0.72],
    ],
    middle: [0.4, 0.72],
    bowFullWater: 2.0,
    bowFull: 2.4,
    runFull: 1.6,
    sternShare: 0.7,
    bulwark: 1.5,
  },
  /**
   * Flat: a lower tier of seven lights; the upper tier an open gallery at
   * the quarterdeck behind a balustrade, roofed by the poop (item 8; low
   * for 1805).
   */
  stern: {
    tiers: [
      { y0: 3.8, y1: 4.8, lights: 7 },
      { y0: 5.7, y1: 6.9, lights: 7, balcony: true },
    ],
    counter: [2.3, 3.6],
    lanterns: 3,
    name: true,
    galleryOut: 0.8,
  },
  paint: BRITISH_PAINT,
};
