import { buildSpec } from "./build";
import {
  BRITISH_DAWN,
  BRITISH_PAINT,
  BRITISH_TWO_DECK_FORENOON,
} from "./fleet";
import { FRENCH_PAINT } from "./french";
import { PIED } from "./rigs";
import type { LookType, Moment } from "./types";

/**
 * The frigates (A2 part 3): one drawing for the four British frigates and
 * one for the five French. Their numbers and sources are in
 * docs/research/scene-03/forms/british-frigate.md and french-frigate.md;
 * by the owner's rule for the frigates and small craft, one reliable
 * source per figure and no second check. Every figure not found there is
 * a licence named in docs/decisions.md, "Scene 3, stage A, A2 part 3".
 */

// ---- The British frigate --------------------------------------------------

/** Her gun-deck ports, measured on the Apollo class's lines of 1800 (item 4), and the bow port. */
const GB_PORTS = [
  3.0, 6.0, 9.1, 12.2, 15.2, 18.5, 21.65, 24.65, 27.7, 30.75, 33.8, 36.8, 39.9,
  42.7,
];
/** The port sills' sheer (item 3): +0.25 m at the aftmost port, +0.35 at the foremost. */
const GB_SILLS = { riseAft: 0.28, riseFwd: 0.45 } as const;

/**
 * The Euryalus, Rule's Apollo class (forms/british-frigate.md): 145 ft 2 in
 * by 38 ft 2¼ in (44.25 × 11.64 m), an 18-pounder frigate, measured on the
 * class's Admiralty lines of 1800 and profile of 1798 and on her own half
 * model: 13 ports a side on the gun deck (lids, in a pale band) and a bow
 * port; the quarterdeck to 0.454 L and the forecastle from 0.737 L, their
 * ports open; little tumblehome; a round bow with a female half-figure;
 * a flat stern of one tier of lights and quarter galleries of one; Steel's
 * spars for a 38 of 951 tons (1794). She serves the Naiad, the Phoebe and
 * the Sirius within 2–4 %.
 */
export const BRITISH_FRIGATE: LookType = {
  id: "british-frigate",
  label: "British frigate (the Euryalus)",
  spec: buildSpec(
    {
      id: "british-frigate-look",
      name: "British frigate",
      nation: "britain",
      guns: 36,
      decks: 2,
      seed: 1803,
      length: 44.25,
      waterline: 43.5,
      draught: 5.5,
      sternOverhang: 2.7,
      stemOverhang: 1.35,
      sternpostRakeDeg: 5.5,
      // The main wale's sweep (item 3).
      sheer: { lowX: 24.5, riseAft: 0.65, riseFwd: 0.7 },
      // The top of the side in the waist +3.47 m; the quarterdeck's
      // bulwark +4.65 at the break to +5.1 over the AP; the forecastle's
      // +4.75 aft to +5.3 at the bow.
      rail: { y: 3.47, riseAft: 0.28, riseFwd: 0.45 },
      forecastle: { endX: 32.6, rail: 1.2 },
      quarterdeck: { startX: 20.1, rail: 1.15 },
      tiers: [
        {
          id: "upper",
          ports: GB_PORTS.length,
          sill: 2.15,
          port: [0.9, 0.8],
          first: GB_PORTS[0],
          last: GB_PORTS[GB_PORTS.length - 1],
          xs: GB_PORTS,
          // A pale band from below the sills to above the tops (her model).
          band: [0.15, 0.25, 0.2],
          rise: GB_SILLS,
        },
        {
          // Six a side, open and lined red (her model; the places a licence).
          id: "quarterdeck",
          ports: 6,
          sill: 4.1,
          port: [0.65, 0.55],
          first: 2.6,
          last: 17.6,
          open: "all",
          rise: GB_SILLS,
        },
        {
          id: "forecastle",
          ports: 3,
          sill: 4.2,
          port: [0.7, 0.55],
          first: 35.0,
          last: 41.1,
          xs: [35.0, 38.6, 41.1],
          open: "all",
          rise: GB_SILLS,
        },
      ],
      wales: [[0.06, 1.1]],
      gallery: {
        startX: -1.5,
        endX: 1.65,
        bottom: 1.7,
        top: 4.2,
        tiers: 1,
        lights: 3,
      },
      // A knee 4 m before the stem, two headrails, a female half-figure
      // from +3.3 to +5.0 m (item 9).
      head: { length: 4.0, figureBase: 3.3, figureTop: 5.0, rails: 2 },
      // A round bow: the forecastle carried round to the stem.
      beakhead: { x: 44.6, bottom: 5.15 },
      hawse: [
        [43.4, 2.8],
        [43.9, 2.8],
      ],
      channels: {
        fore: [3.5, 30.8, 38.9],
        main: [3.3, 10.6, 19.2],
        mizzen: [3.5, 2.5, 7.4],
      },
      cathead: { x: 43.3, y: 5.2 },
      // A launch and cutters on the booms over the waist.
      boats: { startX: 20.8, endX: 31.9, rise: 0.45 },
      sternTiers: 1,
      lanterns: 1,
    },
    {
      // Steel 1794, the 38-gun column (item 12).
      tables: {
        fore: {
          lower: 24.38,
          topmast: 14.63,
          topgallant: 7.32,
          diameters: { lower: 0.6, topmast: 0.41, topgallant: 0.203 },
          yards: {
            course: 21.79,
            topsail: 16.15,
            topgallant: 9.98,
            royal: 7.92,
          },
        },
        main: {
          lower: 27.43,
          topmast: 16.46,
          topgallant: 8.23,
          diameters: { lower: 0.686, topmast: 0.41, topgallant: 0.229 },
          yards: {
            course: 24.92,
            topsail: 17.98,
            topgallant: 11.28,
            royal: 8.84,
          },
        },
        mizzen: {
          lower: 23.04,
          topmast: 12.5,
          topgallant: 6.25,
          diameters: { lower: 0.46, topmast: 0.286, topgallant: 0.171 },
          yards: { course: 16.15, topsail: 12.19, topgallant: 8.46 },
        },
      },
      // Measured on the lines; the heels on the profile, the mizzen's and
      // the rakes licences (item 11).
      places: {
        fore: { x: 38.6, deckY: 3.9, heelY: -3.7, rakeDeg: 0.5 },
        main: { x: 19.1, deckY: 3.6, heelY: -4.2, rakeDeg: 2 },
        mizzen: { x: 6.6, deckY: 3.8, heelY: -3.0, rakeDeg: 3.5 },
      },
      // Steeved about 20° (the lines), three quarters outboard; the
      // flying jib-boom by Steel's rule (item 13).
      bowsprit: {
        heelX: 44.7,
        heelY: 4.1,
        steeveDeg: 20,
        length: 16.76 * 0.75,
        diameter: 0.686,
        jibBoom: [11.76, 4.1],
        flyingJibBoom: [12.0, 5.0],
      },
      // The table's gaff and driver boom; their heights a licence.
      spanker: {
        gaffThroatY: 16.8,
        gaffLength: 11.58,
        boomY: 5.8,
        boomLength: 17.98,
      },
    },
  ),
  form: {
    beam: 11.64,
    section: [
      [0, 1],
      [1.4, 1],
      [1.55, 0.985],
      [1.9, 0.975],
      [2.25, 0.955],
      [2.6, 0.945],
      [2.95, 0.935],
      [3.1, 0.93],
      [3.47, 0.925],
      [5.5, 0.915],
    ],
    middle: [0.37, 0.7],
    bowFullWater: 2.0,
    bowFull: 2.3,
    runFull: 1.6,
    sternShare: 0.67,
    bulwark: 1.85,
    // The wing transom +1.55 m, the lights from +2.5 (item 8).
    counter: { y: 1.55, sweep: 1.3 },
  },
  stern: {
    tiers: [{ y0: 2.5, y1: 3.7, lights: 7 }],
    counter: [1.55, 2.5],
    lanterns: 1,
    name: true,
    galleryOut: 0.5,
  },
  paint: BRITISH_PAINT,
};

/**
 * First light (her research, item 14, from the four logs): topsails with
 * a reef in, topgallants, the foresail, the mainsail hauled up, the jib,
 * the fore topmast staysail and the spanker; royals crossed but not set;
 * the yards braced as the fleet's. No colours.
 */
export const BRITISH_FRIGATE_DAWN: Moment = {
  ...BRITISH_DAWN,
  id: "british-frigate-dawn",
  square: {
    "fore.topsail": { set: true, reefs: 1 },
    "main.topsail": { set: true, reefs: 1 },
    "mizzen.mizzenTopsail": { set: true, reefs: 1 },
    "main.course": { set: false },
    "fore.royal": { set: false },
    "main.royal": { set: false },
  },
  headsails: {
    jib: true,
    foreTopmastStaysail: true,
    flyingJib: false,
    foreStaysail: false,
  },
  studding: [],
  flags: [],
};

/** About 11.00: as the fleet, all plain sail to the royals, the larboard studding sails, the yards nearly square. */
export const BRITISH_FRIGATE_FORENOON: Moment = {
  ...BRITISH_TWO_DECK_FORENOON,
  id: "british-frigate-forenoon",
};

/** 11.30–11.40: a white ensign at the peak and a jack on the fore topgallant stay, a frigate's size (as the fleet). */
export const BRITISH_FRIGATE_APPROACH: Moment = {
  ...BRITISH_FRIGATE_FORENOON,
  id: "british-frigate-approach",
  flags: [
    { design: "white-ensign", at: { kind: "gaffPeak" }, hoist: 4.3, fly: 8.0 },
    {
      design: "union-flag",
      at: { kind: "stay", mast: "fore", along: 0.22 },
      hoist: 1.9,
      fly: 2.7,
    },
  ],
};

// ---- The French frigate ---------------------------------------------------

/** The battery's ports at the Virginie's pitch of 9 pieds, 3.6 to 41.7 m (ruling R3). */
const FR_PORTS = Array.from({ length: 14 }, (_, i) => 3.6 + i * 2.93);
const FR_SILLS = { riseAft: 0.3, riseFwd: 0.4 } as const;

/**
 * The Rhin, Sané's Virginie class (forms/french-frigate.md, rulings R1,
 * R2): measured on her own Admiralty lines (1817), with the Virginie's
 * French upper works as taken in 1796: 152 ft 1 in by 39 ft 11½ in (46.36
 * × 12.18 m), 14 ports a side on the battery (lids, a licence), six on the
 * quarterdeck and three on the forecastle, open; more tumblehome than the
 * British frigate; a full-length figure on the knee, a light beakhead
 * bulkhead; a flat stern of eight lights under an arched taffrail, quarter
 * galleries of one tier; Sané's masting of 1814 for an 18-pounder frigate
 * (Babron 1817; ruling R8). She serves the Cornélie and, within 1.3 %, the
 * Hortense and the Hermione; the Thémis, a 12-pounder frigate 10 % shorter,
 * is drawn the same (a licence: 2 to 5 px at the scene's sizes).
 */
export const FRENCH_FRIGATE: LookType = {
  id: "french-frigate",
  label: "French frigate (the Rhin)",
  spec: buildSpec(
    {
      id: "french-frigate-look",
      name: "French frigate",
      nation: "france",
      guns: 40,
      decks: 2,
      seed: 1802,
      length: 46.36,
      waterline: 46.4,
      draught: 5.4,
      sternOverhang: 3.5,
      stemOverhang: 0.5,
      sternpostRakeDeg: 5,
      // The main wale: +0.4 m amidships, +0.9 at the stern, +1.3 at the stem.
      sheer: { lowX: 24, riseAft: 0.5, riseFwd: 0.9 },
      // The top of the side at the gangways +3.55 m; the gaillards'
      // bulwarks about +4.5 m at their ends toward the waist, the
      // quarterdeck's rising aft to about +6 m at the taffrail.
      rail: { y: 3.55, riseAft: 1.0, riseFwd: 0.45 },
      forecastle: { endX: 33.2, rail: 0.95 },
      quarterdeck: { startX: 22.0, rail: 0.95 },
      tiers: [
        {
          id: "upper",
          ports: 14,
          sill: 1.94,
          port: [0.9, 0.85],
          first: FR_PORTS[0],
          last: FR_PORTS[13],
          xs: FR_PORTS,
          band: [0.12, 0.25, 0.2],
          rise: FR_SILLS,
        },
        {
          id: "quarterdeck",
          ports: 6,
          sill: 3.95,
          port: [0.7, 0.55],
          first: 5.1,
          last: 19.7,
          xs: [5.1, 8.1, 10.9, 13.7, 16.8, 19.7],
          open: "all",
          rise: { riseAft: 0.6, riseFwd: 0.45 },
        },
        {
          id: "forecastle",
          ports: 3,
          sill: 3.95,
          port: [0.7, 0.55],
          first: 34.4,
          last: 40.3,
          xs: [34.4, 37.5, 40.3],
          open: "all",
          rise: { riseAft: 0.6, riseFwd: 0.45 },
        },
      ],
      wales: [[0.4, 0.8]],
      gallery: {
        startX: -2.9,
        endX: 1.4,
        bottom: 2.2,
        top: 4.0,
        tiers: 1,
        lights: 4,
      },
      // A full-length figure from about +3.2 to +5.1 m, its fore end about
      // 4.9 m before the stem (item 9).
      head: { length: 4.9, figureBase: 3.2, figureTop: 5.1, rails: 3 },
      beakhead: { x: 45.7, bottom: 4.0 },
      hawse: [
        [45.1, 2.3],
        [45.6, 2.3],
      ],
      channels: {
        fore: [3.7, 33.4, 39.9],
        main: [3.7, 10.2, 19.9],
        mizzen: [4.2, 1.9, 6.8],
      },
      cathead: { x: 44.8, y: 4.4 },
      boats: { startX: 22.5, endX: 32.0, rise: 0.45 },
      sternTiers: 1,
      lanterns: 1,
    },
    {
      // Sané's masting of 1814 for an 18-pounder frigate (Babron 1817,
      // pp. 72-73; item 12): the topgallants with their poles, French
      // practice; a fid block of 0.6 m (not given).
      tables: {
        fore: {
          lower: 79 * PIED,
          topmast: 52 * PIED,
          topgallant: 40 * PIED,
          heads: { lower: 11.5 * PIED, topmast: 6.75 * PIED },
          pole: 14 * PIED,
          block: 0.6,
          yards: {
            course: 70 * PIED,
            topsail: 51 * PIED,
            topgallant: 33.5 * PIED,
            royal: 26 * PIED,
          },
        },
        main: {
          lower: 88.5 * PIED,
          topmast: 57 * PIED,
          topgallant: 45 * PIED,
          heads: { lower: 12.5 * PIED, topmast: 7.5 * PIED },
          pole: 16 * PIED,
          block: 0.6,
          yards: {
            course: 80 * PIED,
            topsail: 58 * PIED,
            topgallant: 38 * PIED,
            royal: 28 * PIED,
          },
        },
        mizzen: {
          lower: 63 * PIED,
          topmast: 42 * PIED,
          topgallant: 30 * PIED,
          heads: { lower: 9 * PIED, topmast: 6 * PIED },
          pole: 10 * PIED,
          yards: {
            course: 55 * PIED,
            topsail: 45 * PIED,
            topgallant: 29 * PIED,
          },
        },
      },
      // Measured on both draughts; the heels and rakes as the French 74's
      // (ruling R7).
      places: {
        fore: { x: 40.2, deckY: 3.75, heelY: -4.6, rakeDeg: 0 },
        main: { x: 20.2, deckY: 3.6, heelY: -4.6, rakeDeg: 1 },
        mizzen: { x: 6.65, deckY: 3.9, heelY: -0.3, rakeDeg: 1 },
      },
      // 52 pieds, three quarters outboard, steeved about 25° (a licence
      // between the British frigate's 20° and the French 74's 30°); the
      // jib-boom 40 pieds, the flying jib-boom 50 (rigged alongside).
      bowsprit: {
        heelX: 46.0,
        heelY: 4.2,
        steeveDeg: 25,
        length: 52 * PIED * 0.75,
        diameter: 0.72,
        jibBoom: [40 * PIED, 4.6],
        flyingJibBoom: [50 * PIED * 0.75, 5.2],
      },
      // The table's spanker boom 54 pieds and gaff 43; their heights as
      // the British frigate's (a licence).
      spanker: {
        gaffThroatY: 17.2,
        gaffLength: 43 * PIED,
        boomY: 6.0,
        boomLength: 54 * PIED,
      },
    },
  ),
  form: {
    beam: 12.18,
    section: [
      [0, 0.995],
      [0.5, 1],
      [0.66, 0.986],
      [0.98, 0.973],
      [1.15, 0.955],
      [1.48, 0.932],
      [1.8, 0.909],
      [2.13, 0.882],
      [2.46, 0.864],
      [2.79, 0.845],
      [3.11, 0.832],
      [3.45, 0.82],
      [6.2, 0.79],
    ],
    middle: [0.44, 0.72],
    bowFullWater: 2.1,
    bowFull: 2.4,
    runFull: 1.5,
    sternShare: 0.62,
    bulwark: 1.9,
    counter: { y: 1.6, sweep: 1.4 },
  },
  // One tier of eight lights under an arched taffrail, the name in a
  // cartouche below (the Virginie's stern board).
  stern: {
    tiers: [{ y0: 2.9, y1: 4.2, lights: 8 }],
    counter: [1.6, 2.9],
    lanterns: 1,
    name: true,
    galleryOut: 0.55,
  },
  paint: FRENCH_PAINT,
};
