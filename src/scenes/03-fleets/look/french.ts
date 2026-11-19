import { deriveSpec } from "@/components/ship/specs/derive";
import { VICTORY_1805 } from "@/components/ship/specs/victory-1805";
import type { MastSpec, ShipSpec } from "@/components/ship/types";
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

/** Heights of the rig: from her upper deck, by this share of the Victory's. */
const RIG = 0.93;
const DECK = 3.3;
const QD_DECK = 5.6;

function mastOf(m: MastSpec, base: MastSpec): MastSpec {
  const deck = m.id === "mizzen" ? QD_DECK : DECK;
  const lift = (y: number) => deck + (y - base.deckY) * RIG;
  return {
    ...m,
    x: base.x * LENGTH_SCALE,
    deckY: deck,
    topY: lift(base.topY),
    lowerHeadY: lift(base.lowerHeadY),
    crosstreesY: lift(base.crosstreesY),
    topmastHeadY: lift(base.topmastHeadY),
    topgallantHeadY: lift(base.topgallantHeadY),
    truckY: lift(base.truckY),
    topWidth: base.topWidth * 0.94,
    diameters: {
      lower: base.diameters.lower * 0.93,
      topmast: base.diameters.topmast * 0.93,
      topgallant: base.diameters.topgallant * 0.93,
    },
    yards: base.yards.map((y) => ({
      ...y,
      y: lift(y.y),
      length: y.length * 0.95,
      diameter: y.diameter * 0.93,
      sail: y.sail
        ? { ...y.sail, set: true, drop: y.sail.drop ? y.sail.drop * RIG : undefined }
        : undefined,
    })),
    shroudsPerSide: Math.max(6, base.shroudsPerSide - 2),
    topmastShroudsPerSide: 4,
  };
}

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
  return {
    ...base,
    hull: {
      ...base.hull,
      gunDeckLength: 55.87,
      waterlineLength: 55.4,
      draught: 7.1,
      sternOverhang: 3.3,
      stemOverhang: 2.1,
      sheer: { lowX: 27, aftX: 2, fwdX: 54.4 },
      rail: { y: 6.3, riseAft: 0.7, riseFwd: 0.8 },
      forecastle: { endX: 41.2, rail: 1.0 },
      quarterdeck: { startX: 25.4, rail: 1.05 },
      poop: { startX: 9.6, rail: 2.25 },
      copperAbove: 0.35,
    },
    gunDecks: [
      {
        id: "lower",
        portsPerSide: 14,
        sill: { y: 1.72, ...sheer },
        port: { width: 1.0, height: 0.92 },
        firstX: 5.9,
        lastX: 48.4,
        band: { below: 0.08, above: 0.3, taper: 0.3 },
      },
      {
        id: "upper",
        portsPerSide: 15,
        sill: { y: 3.92, ...sheer },
        port: { width: 0.86, height: 0.8 },
        firstX: 4.3,
        lastX: 50.3,
        band: { below: 0.05, above: 0.28, taper: 0.2 },
      },
      {
        id: "quarterdeck",
        portsPerSide: 6,
        sill: { y: 6.25, riseAft: 1.6, riseFwd: 1.6 },
        port: { width: 0.72, height: 0.64 },
        firstX: 4.2,
        lastX: 22.4,
        xs: [4.2, 7.8, 11.5, 15.1, 18.8, 22.4],
      },
      {
        id: "forecastle",
        portsPerSide: 2,
        sill: { y: 6.3, riseAft: 1.6, riseFwd: 1.9 },
        port: { width: 0.72, height: 0.64 },
        firstX: 43.4,
        lastX: 47.0,
        xs: [43.4, 47.0],
      },
    ],
    wales: [
      { line: { y: 0, ...sheer }, thickness: 1.25 },
      { line: { y: 2.62, ...sheer }, thickness: 0.92 },
    ],
    details: {
      ...base.details,
      quarterGallery: { startX: -3.2, endX: 1.5, bottom: 3.2, top: 8.6, tiers: 2, windowsPerTier: 3 },
      head: { length: 5.6, figureheadTop: 8.0, figureheadBase: 5.4, rails: 2 },
      beakhead: { x: 55.0, bottom: 5.2 },
      hawse: [
        { x: 55.2, y: 3.4 },
        { x: 55.8, y: 3.25 },
      ],
      channels: [
        { mast: "fore", y: 5.35, startX: 41.0, endX: 49.4 },
        { mast: "main", y: 5.35, startX: 15.6, endX: 24.4 },
        { mast: "mizzen", y: 7.0, startX: 1.2, endX: 7.8 },
      ],
      cathead: { x: 53.4, y: 7.3 },
      sternTiers: 2,
      lanterns: 3,
      boats: { startX: 29.6, endX: 37.4, rise: 0.5 },
      hammockNettings: true,
    },
    rig: {
      ...base.rig,
      masts: VICTORY_1805.rig.masts.map((m) => mastOf(m, m)),
      bowsprit: {
        ...base.rig.bowsprit,
        heelX: 57.0,
        heelY: 5.6,
        steeveDeg: 36,
        length: 16.4,
        diameter: 0.88,
        jibBoom: { length: 15.4, overlap: 5.6 },
        flyingJibBoom: { length: 12.4, overlap: 6.6 },
      },
      spanker: {
        ...VICTORY_1805.rig.spanker,
        gaffThroatY: QD_DECK + (VICTORY_1805.rig.spanker.gaffThroatY - 7.5) * RIG,
        gaffLength: VICTORY_1805.rig.spanker.gaffLength * 0.95,
        boomY: QD_DECK + (VICTORY_1805.rig.spanker.boomY - 7.5) * RIG,
        boomLength: VICTORY_1805.rig.spanker.boomLength * 0.95,
      },
    },
    flags: [],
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
  inboard: "#8e3f2b",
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
  form: {
    beam: 14.46,
    breadthY: 2.0,
    railShare: 0.8,
    waterShare: 0.95,
    middle: [0.3, 0.62],
    bowFull: 2.3,
    runFull: 1.6,
    sternShare: 0.6,
    bulwark: 1.55,
  },
  stern: {
    tiers: [
      { y0: 4.55, y1: 5.8, lights: 8, balcony: true },
      { y0: 6.85, y1: 7.95, lights: 8 },
    ],
    counter: [2.6, 4.15],
    lanterns: 3,
    name: false,
    galleryOut: 0.9,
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
    "fore.royal": { set: false },
    "main.royal": { set: false },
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
    "fore.royal": { set: false },
    "main.royal": { set: false },
  },
  headsails: { flyingJib: false },
  spanker: true,
  studding: [],
  flags: [],
  windTo: 70,
  portsOpen: false,
};
