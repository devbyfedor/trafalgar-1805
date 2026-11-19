import { buildSpec } from "./build";
import { inPaint, SPANISH_PAINT } from "./paints";
import type { MastTable } from "./rigs";
import type { LookType } from "./types";

/**
 * The Nuestra Señora de la Santísima Trinidad, the one four-decker (A2 part
 * 2; docs/research/scene-03/forms/four-decker.md and its check): her 1796
 * plan of the conversion to four tiers of guns (La Carraca, 1795–96), its
 * table and body plan measured, with the 1767 model of her as built and
 * Spanish three-decker practice for what the plan does not show. Every
 * figure not found is a licence named in docs/decisions.md, "Scene 3,
 * stage A, A2 part 2".
 */

const L4 = 61.4;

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

/** Ports a side along a tier, evenly from `a` to `b`. */
function row(n: number, a: number, b: number): number[] {
  return Array.from({ length: n }, (_, i) => a + ((b - a) * i) / (n - 1));
}

const SILL4 = { riseAft: 0.85, riseFwd: 0.7 } as const;

/**
 * Her four tiers (items 4, 5): 16, 17, 18 and 17 ports a side (the plan's
 * count of 1796, the fourth tier's for her 16 howitzers of 1805), the
 * second and fourth staggered half a pitch against the first and third;
 * the sills at +1.6, +3.8, +5.9 and +7.9 m; lids on the first two tiers
 * (the 1767 model), the third and fourth open squares (a licence, as on
 * the Spanish 112). The first two tiers' ends as measured on the plan
 * (about 4.5 to 56 m and 3 to 58 m from the AP), the third's by the same
 * pitch, the fourth's spread along the side (places a licence).
 */
const TRINIDAD_HULL: LookType = {
  id: "four-decker",
  label: "The Santísima Trinidad, four-decker",
  spec: buildSpec(
    {
      id: "four-decker-look",
      name: "Santísima Trinidad",
      nation: "spain",
      guns: 136,
      decks: 4,
      seed: 1769,
      length: L4,
      waterline: 60.6,
      draught: 7.9,
      sternOverhang: 4.5,
      stemOverhang: 2.2,
      sheer: { lowX: 31, riseAft: 1.3, riseFwd: 1.1 },
      // The fourth tier's bulwark on the side platforms along the waist
      // about +8.8 m; the quarterdeck rail about +9.5 m and the forecastle's
      // +9.3 m, stepping up from it with scrolls; the poop rail +10.3 m at
      // its fore end, rising aft; the taffrail about +12.5 m (item 4). The
      // poop to the mizzen, the quarterdeck to 0.46 L, the waist's opening
      // between the side platforms to 0.74 L (item 6).
      rail: { y: 8.8, riseAft: 1.8, riseFwd: 0.6 },
      quarterdeck: { startX: 0.46 * L4, rail: 0.7 },
      forecastle: { endX: 0.74 * L4, rail: 0.35 },
      poop: { startX: 10.8, rail: 0.63 },
      tiers: [
        {
          id: "lower",
          ports: 16,
          sill: 1.6,
          port: [1.05, 0.95],
          first: 4.5,
          last: 56.0,
          xs: row(16, 4.5, 56.0),
          band: [0.08, 0.32, 0.3],
          rise: SILL4,
        },
        {
          id: "middle",
          ports: 17,
          sill: 3.8,
          port: [0.98, 0.92],
          first: 3.0,
          last: 58.0,
          xs: row(17, 3.0, 58.0),
          band: [0.06, 0.3, 0.25],
          rise: SILL4,
        },
        {
          id: "upper",
          ports: 18,
          sill: 5.9,
          port: [0.86, 0.78],
          first: 1.0,
          last: 59.0,
          xs: row(18, 1.0, 59.0),
          band: [0.05, 0.28, 0.2],
          rise: SILL4,
          open: "all",
        },
        {
          id: "fourth",
          ports: 17,
          sill: 7.9,
          port: [0.72, 0.52],
          first: 1.6,
          last: 56.4,
          xs: row(17, 1.6, 56.4),
          band: [0.04, 0.24, 0.15],
          rise: SILL4,
          open: "all",
        },
      ],
      // The main wale from about the water to just under the lower sills, a
      // lighter wale between each pair of tiers (item 4).
      wales: [
        [0, 1.45],
        [2.75, 0.85],
        [4.85, 0.85],
        [6.9, 0.75],
      ],
      // Three tiers of quarter-gallery lights, the upper two with open
      // balustraded balconies, the lowest closed (item 9).
      gallery: {
        startX: -3.9,
        endX: 1.9,
        bottom: 3.9,
        top: 10.6,
        tiers: 3,
        lights: 3,
      },
      // A great white figure group, about 6 m from +3.5 to +9.4 m, leaning
      // out with the head (item 10, ruling R3).
      head: { length: 6.0, figureBase: 3.8, figureTop: 9.4, rails: 3 },
      beakhead: { x: 59.6, bottom: 7.6 },
      hawse: [
        [60.6, 4.6],
        [61.2, 4.45],
      ],
      // The main and fore channels at the foot of the fourth tier's ports,
      // the mizzen's at the top of the side by the poop (item 11).
      channels: {
        fore: [7.6, 45.3, 54.5],
        main: [7.6, 19.4, 26.3],
        mizzen: [9.6, 3.2, 10.6],
      },
      cathead: { x: 59.0, y: 10.1 },
      boats: { startX: 28.5, endX: 39.5, rise: 0.5 },
      sternTiers: 3,
      lanterns: 3,
    },
    {
      // Not found: the Victory's spar table scaled by the breadths' ratio,
      // 1.04, as the other drawings (item 12, a licence).
      tables: {
        fore: scaled(VICTORY.fore, 1.04),
        main: scaled(VICTORY.main, 1.04),
        mizzen: scaled(VICTORY.mizzen, 1.04),
      },
      // Measured on the plan, each at the fore end of its channel, upright
      // ("en candela"; item 12).
      places: {
        fore: { x: 55.1, deckY: 7.3, heelY: -5.8, rakeDeg: -0.3 },
        main: { x: 26.6, deckY: 7.3, heelY: -5.9, rakeDeg: 0 },
        mizzen: { x: 10.8, deckY: 9.4, heelY: -4.6, rakeDeg: 0 },
      },
      // Steeved 28° on the plan; 7/11 of the main mast by the Spanish rule,
      // three quarters of it outboard (item 12).
      bowsprit: {
        heelX: 60.4,
        heelY: 9.0,
        steeveDeg: 28,
        length: ((35.66 * 1.04 * 7) / 11) * 0.75,
        diameter: 1.0,
        jibBoom: [17.4, 6.2],
        flyingJibBoom: [13.9, 7.3],
      },
      spanker: {
        gaffThroatY: 26.0,
        gaffLength: 14.2,
        boomY: 13.1,
        boomLength: 21.5,
      },
    },
  ),
  /** Her 1796 body plan and plan (items 7, 8): full, deep, falling in steadily. */
  form: {
    beam: 16.5,
    section: [
      [0, 1],
      [1.4, 1],
      [1.9, 0.99],
      [2.3, 0.97],
      [2.8, 0.95],
      [3.2, 0.925],
      [3.7, 0.9],
      [4.1, 0.87],
      [4.6, 0.85],
      [5.0, 0.82],
      [5.5, 0.8],
      [5.9, 0.78],
      [6.4, 0.77],
      [6.8, 0.76],
      [7.3, 0.75],
      [8.2, 0.74],
      [8.8, 0.73],
      [12.5, 0.69],
    ],
    middle: [0.51, 0.68],
    bowFullWater: 2.6,
    bowFull: 2.6,
    runFull: 1.6,
    sternShare: 0.7,
    bulwark: 1.5,
  },
  /**
   * The stern face is on neither plan: Spanish three-decker practice, a
   * flat raked stern, a closed tier of lights and above it two tiers of
   * about eight, fronted by the two open balconies (stern walks) the 1796
   * plan's details show, the counter below (item 9; low for the face).
   */
  stern: {
    tiers: [
      { y0: 4.5, y1: 5.6, lights: 9 },
      { y0: 6.7, y1: 7.7, lights: 8, balcony: true },
      { y0: 8.7, y1: 9.7, lights: 8, balcony: true },
    ],
    counter: [2.6, 4.1],
    lanterns: 3,
    name: false,
    galleryOut: 1.05,
  },
  paint: SPANISH_PAINT,
  figure: { group: true, scale: 1 },
};

/**
 * Her two readings, for the owner to choose (decisions.md): Badcock's four
 * red bands with a white ribbon between them, the research's choice and
 * the drawing's default, and black with ochre-yellow bands, which has no
 * witness for her.
 */
export const TRINIDAD = inPaint(TRINIDAD_HULL, "trinidad-red");
export const TRINIDAD_YELLOW = inPaint(TRINIDAD_HULL, "trinidad-yellow");
