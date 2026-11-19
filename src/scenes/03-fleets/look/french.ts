import { deriveSpec } from "@/components/ship/specs/derive";
import { VICTORY_1805 } from "@/components/ship/specs/victory-1805";
import type { ShipSpec } from "@/components/ship/types";
import { type MastPlace, type MastTable, mastsFrom } from "./rigs";
import type { LookPaint, LookType, Moment } from "./types";

/**
 * The French 74 of 1805: Sané's design (the Téméraire class and its
 * repeats), the type of most of the French 74s at Trafalgar. Built from
 * scene 1's elevation by `deriveSpec` for the family's details, then given
 * a 74's own hull, decks, ports and rig, so she is not a scaled Victory:
 * the numbers and their sources are in docs/research/scene-03/ship-forms.md
 * and docs/decisions.md ("Scene 3, stage A, A2").
 */

/** Sané's 74: length 172 pieds (55.87 m) on the gun deck. */
const LENGTH_SCALE = 55.87 / VICTORY_1805.hull.gunDeckLength;

/**
 * The spanker's heights: from her quarterdeck, the Victory's scaled by the
 * breadths' ratio (0.94), as part 1 drew the whole rig before Forfait's
 * masting was found (below).
 */
const RIG = 0.94;
const DECK = 3.3;
const QD_DECK = 4.75;
/** Masts by the model (ship-forms.md item 11), m from the aft perpendicular. */
const MAST_X: Record<string, number> = { fore: 49.2, main: 24.6, mizzen: 10.1 };

/**
 * Forfait's actual masting of the Téméraire, Sané's 74 herself (1788,
 * reprinted unchanged in 1815; forms/eighty.md item 14, high): the main
 * and fore topmasts equal and the topsail yards equal, the topgallant masts
 * 13.0 m with a pole of 3.25 m, mastheads of 12, 11 and 8 pieds and
 * topmast heads of 7. The mizzen's topgallant pole and yard not given:
 * in the same proportion (a licence). The main and fore stepped on the
 * keelson, the short mizzen on the lower deck (a licence: no steps given).
 */
const P = 0.3248;
const FORFAIT_74: Record<"fore" | "main" | "mizzen", MastTable> = {
  fore: {
    lower: 96 * P,
    topmast: 63 * P,
    topgallant: 40 * P,
    heads: { lower: 11 * P, topmast: 7 * P },
    pole: 10 * P,
    yards: {
      course: 84 * P,
      topsail: 62 * P,
      topgallant: 40 * P,
      royal: 29 * P,
    },
  },
  main: {
    lower: 104 * P,
    topmast: 63 * P,
    topgallant: 40 * P,
    heads: { lower: 12 * P, topmast: 7 * P },
    pole: 10 * P,
    yards: {
      course: 92 * P,
      topsail: 62 * P,
      topgallant: 40 * P,
      royal: 29 * P,
    },
  },
  mizzen: {
    lower: 73 * P,
    topmast: 45 * P,
    topgallant: 30 * P,
    heads: { lower: 8 * P, topmast: 5 * P },
    pole: 7.5 * P,
    yards: { course: 61 * P, topsail: 45 * P, topgallant: 29 * P },
  },
};
const FORFAIT_74_PLACES: Record<"fore" | "main" | "mizzen", MastPlace> = {
  fore: { x: MAST_X.fore, deckY: DECK, heelY: -4.6, rakeDeg: 0 },
  main: { x: MAST_X.main, deckY: DECK, heelY: -4.8, rakeDeg: 0.5 },
  mizzen: { x: MAST_X.mizzen, deckY: QD_DECK, heelY: 1.0, rakeDeg: 1 },
};

function french74Spec(): ShipSpec {
  const base = deriveSpec(VICTORY_1805, {
    id: "french-74-look",
    name: "French 74",
    nation: "france",
    guns: 74,
    decks: 2,
    scale: LENGTH_SCALE,
    sailSet: "full",
    seed: 1074,
  });
  const sheer = { riseAft: 1.4, riseFwd: 1.6 };
  const spec: ShipSpec = {
    ...base,
    hull: {
      ...base.hull,
      gunDeckLength: 55.87,
      waterlineLength: 55.05,
      draught: 6.7,
      sternOverhang: 3.3,
      stemOverhang: 2.1,
      sheer: { lowX: 28, aftX: 2, fwdX: 54.2 },
      rail: { y: 5.2, riseAft: 0.6, riseFwd: 0.8 },
      // The decks by the 1789 model (ship-forms.md item 8): a poop over the
      // after quarter, the quarterdeck to 0.53 L, the waist to 0.76 L.
      forecastle: { endX: 42.5, rail: 1.15 },
      quarterdeck: { startX: 29.6, rail: 1.15 },
      poop: { startX: 14.0, rail: 2.3 },
      copperAbove: 0.35,
    },
    // Ports (ship-forms.md item 7): 15 a side on each gun deck, the upper
    // deck's without lids as the model has them; about four a side on the
    // quarterdeck and the forecastle. The lower sill by Roberts's "height of
    // the lower battery", 1.78 m.
    gunDecks: [
      {
        id: "lower",
        portsPerSide: 15,
        sill: { y: 1.78, ...sheer },
        port: { width: 0.98, height: 0.9 },
        firstX: 4.6,
        lastX: 50.1,
        band: { below: 0.08, above: 0.3, taper: 0.3 },
      },
      {
        id: "upper",
        portsPerSide: 15,
        sill: { y: 3.92, ...sheer },
        port: { width: 0.84, height: 0.78 },
        firstX: 5.0,
        lastX: 50.6,
        band: { below: 0.05, above: 0.26, taper: 0.2 },
        openPorts: Array.from({ length: 15 }, (_, i) => i),
      },
      {
        id: "quarterdeck",
        portsPerSide: 4,
        sill: { y: 5.45, riseAft: 1.4, riseFwd: 1.4 },
        port: { width: 0.7, height: 0.62 },
        firstX: 16.6,
        lastX: 27.4,
        xs: [16.6, 20.2, 23.8, 27.4],
      },
      {
        id: "forecastle",
        portsPerSide: 4,
        sill: { y: 5.45, riseAft: 1.6, riseFwd: 1.8 },
        port: { width: 0.7, height: 0.62 },
        firstX: 43.8,
        lastX: 52.6,
        xs: [43.8, 46.7, 49.6, 52.4],
      },
    ],
    wales: [
      { line: { y: 0, ...sheer }, thickness: 1.25 },
      { line: { y: 2.62, ...sheer }, thickness: 0.92 },
    ],
    details: {
      ...base.details,
      quarterGallery: {
        startX: -3.2,
        endX: 1.5,
        bottom: 3.3,
        top: 8.0,
        tiers: 2,
        windowsPerTier: 3,
      },
      head: { length: 5.6, figureheadTop: 7.6, figureheadBase: 4.8, rails: 3 },
      beakhead: { x: 54.6, bottom: 5.0 },
      hawse: [
        { x: 55.2, y: 3.4 },
        { x: 55.8, y: 3.25 },
      ],
      // Channels above the upper-deck ports (ship-forms.md item 10).
      channels: [
        { mast: "fore", y: 5.0, startX: 41.4, endX: 49.6 },
        { mast: "main", y: 5.0, startX: 15.8, endX: 24.6 },
        { mast: "mizzen", y: 6.15, startX: 3.4, endX: 9.8 },
      ],
      cathead: { x: 53.6, y: 6.9 },
      sternTiers: 2,
      lanterns: 3,
      boats: { startX: 31.2, endX: 39.4, rise: 0.5 },
      hammockNettings: true,
    },
    rig: {
      ...base.rig,
      masts: [],
      bowsprit: {
        ...base.rig.bowsprit,
        heelX: 57.0,
        heelY: 5.6,
        // Forfait: 62 pieds (three quarters outboard), steeved 7 pouces a
        // foot, about 30°; the jib-boom 50 pieds (forms/eighty.md item 14).
        steeveDeg: 30,
        length: 62 * P * 0.75,
        diameter: 0.88,
        jibBoom: { length: 50 * P, overlap: 5.6 },
        flyingJibBoom: { length: 12.4, overlap: 6.6 },
      },
      spanker: {
        ...VICTORY_1805.rig.spanker,
        gaffThroatY:
          QD_DECK + (VICTORY_1805.rig.spanker.gaffThroatY - 7.5) * RIG,
        gaffLength: VICTORY_1805.rig.spanker.gaffLength * 0.95,
        boomY: QD_DECK + (VICTORY_1805.rig.spanker.boomY - 7.5) * RIG,
        boomLength: VICTORY_1805.rig.spanker.boomLength * 0.95,
      },
    },
    flags: [],
  };
  // Forfait's masting of the Téméraire herself, 1788 (forms/eighty.md
  // item 14; part 1 had scaled the Victory's for want of it).
  return {
    ...spec,
    rig: {
      ...spec.rig,
      masts: mastsFrom(spec, FORFAIT_74, FORFAIT_74_PLACES),
    },
  };
}

/**
 * The most likely French scheme (history-notes, "How the French ships
 * looked", Badcock's first kind; a licence ship by ship): black with an
 * ochre band along each tier of ports and the lids dark, like the British;
 * the ochre a little yellower than the Victory's buff (the pigment varied).
 * The mark that told the fleets apart: black hoops on light lower masts.
 */
export const FRENCH_PAINT: LookPaint = {
  hull: "#302d2a",
  band: "#c6a066",
  bandStyle: "chequer",
  broadBand: null,
  portLid: "#302d2a",
  copper: "#8c6649",
  inboard: "#6e4434",
  deck: "#a99779",
  hammocks: "#d3ccbc",
  lowerMast: "#bfa47c",
  hoops: "#1d1a18",
  spar: "#a88a60",
  sparDark: "#2a2826",
  canvas: "#f1ebdf",
  seam: "#b8ab8c",
  rope: "#2a221c",
  running: "#5a4a3a",
  sternGround: "#302d2a",
  sternTrim: "#c6a066",
  glass: "#3a4553",
  figurehead: "#ddd4c0",
  beakhead: "#302d2a",
  boats: ["#d0c9b8", "#3a3632", "#8a6a44"],
};

export const FRENCH_74: LookType = {
  id: "french-74",
  label: "French 74 (Sané's design)",
  spec: french74Spec(),
  /**
   * Her breadths (ship-forms.md items 2–6): 14.9 m extreme, greatest from
   * about 1 m above the water to just below it, falling in to 0.78 at the
   * waist rail (+5.2 m); the plan full from 0.45 to 0.75 of her length, the
   * bow bluff; the stern 0.69 of the extreme at the lower tier.
   */
  form: {
    beam: 14.9,
    section: [
      [0, 1],
      [1.0, 1],
      [1.4, 0.99],
      [2.45, 0.94],
      [3.45, 0.86],
      [4.35, 0.8],
      [5.2, 0.78],
      [8.6, 0.72],
    ],
    middle: [0.45, 0.75],
    bowFullWater: 2,
    bowFull: 2.4,
    runFull: 1.6,
    sternShare: 0.86,
    bulwark: 1.45,
  },
  /**
   * A closed flat stern (ship-forms.md item 6): two tiers of eight or nine
   * lights with a carved band between, the name on a band under the lower
   * tier, an arched taffrail; quarter galleries of two tiers.
   */
  stern: {
    tiers: [
      { y0: 4.35, y1: 5.45, lights: 9 },
      { y0: 6.25, y1: 7.3, lights: 8 },
    ],
    counter: [2.6, 3.9],
    lanterns: 3,
    name: true,
    galleryOut: 0.85,
  },
  paint: FRENCH_PAINT,
};

/**
 * First light to the wear (history-notes, "How the French ships looked",
 * "Sails"): heading south on the starboard tack, the wind about 280°
 * (from) on her starboard beam; topsails and topgallants, the courses
 * furled; yards braced sharp, the lee (port) yardarms aft. No colours.
 */
export const FRENCH_DAWN: Moment = {
  id: "french-dawn",
  brace: { fore: -42, main: -42, mizzen: -45 },
  square: {
    "fore.course": { set: false },
    "main.course": { set: false },
    "fore.royal": { set: false, crossed: false },
    "main.royal": { set: false, crossed: false },
  },
  headsails: { flyingJib: false },
  spanker: true,
  studding: [],
  flags: [],
  windTo: 100,
  portsOpen: false,
};

/**
 * About 11.00, after the wear, heading north on the port tack: lying to,
 * the main topsail and topgallant aback, the mainsail hauled up, the
 * foresail up too (a ship of the centre lying to); yards braced sharp,
 * the lee (starboard) yardarms aft. No colours.
 */
export const FRENCH_FORENOON: Moment = {
  id: "french-forenoon",
  brace: { fore: 42, main: 42, mizzen: 45 },
  square: {
    "fore.course": { set: false },
    "main.course": { set: false },
    "main.topsail": { set: true, aback: true },
    "main.topgallant": { set: true, aback: true },
    "fore.royal": { set: false, crossed: false },
    "main.royal": { set: false, crossed: false },
  },
  headsails: { flyingJib: false },
  spanker: true,
  studding: [],
  flags: [],
  windTo: 70,
  portsOpen: false,
};
