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
const MARS_SHEER = { riseAft: 1.5, riseFwd: 0.85 } as const;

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
        },
        {
          id: "upper",
          ports: 15,
          sill: 3.63,
          port: [0.96, 0.86],
          first: 3.1,
          last: 50.3,
          band: [0.06, 0.28, 0.2],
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
        fore: [5.0, 42.9, 48.2],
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
