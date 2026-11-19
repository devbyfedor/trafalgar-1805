import type { GunDeckSpec, ShipSpec } from "@/components/ship/types";
import type { LookPaint, LookType } from "./types";

/**
 * The ways the allied ships were painted, as one eyewitness saw the line
 * (Midshipman Badcock of the Neptune, later Lovell): some "with double
 * yellow sides" like the British, some "with a broad single red or yellow
 * streak", others "all black"; the Santísima Trinidad with "four distinct
 * lines of red, with a white ribbon between them" (docs/history-notes.md,
 * "How the French ships looked" and "How the Spanish ships looked"). The
 * Spanish royal order of 1781 gave black up to the lower battery's upper
 * wale and almazarrón, a red earth, above. Which ship wore which is the
 * roster's (`roster.ts`), a licence ship by ship (docs/decisions.md, "Scene
 * 3, stage A, A2 part 2").
 */
export type PaintKind =
  /** A band along each tier of ports, the lids dark: Badcock's "double yellow sides", the British "a la Nelson". */
  | "double"
  /** One broad yellow-ochre band over the upper tier, the lower tier in the black (Badcock's "broad single ... yellow streak"). */
  | "broad-yellow"
  /** The same in red ochre (his "red streak"). */
  | "broad-red"
  /** All black (his "others all black"); the head's and stern's carving keep their ochre. */
  | "black"
  /** The Spanish order of 1781: black to the lower battery's upper wale, almazarrón above to the rail. */
  | "works-red"
  /** Black with red-ochre bands along the tiers (the Príncipe de Asturias, by one modern text; low). */
  | "red-bands"
  /**
   * The Trinidad as Badcock saw her: red bands along her four tiers, each
   * edged with a white ribbon, on black (the owner's choice of 19 November
   * 2026: the one reading with a witness; in ochre she could not be told
   * from the British).
   */
  | "trinidad-red";

/** Pigments of the print (restrained, as a colourist laid them). */
export const PIGMENT = {
  /** The French and Spanish yellow ochre, a little yellower than the Victory's buff. */
  ochre: "#c6a066",
  /** Almazarrón (almagre): a red to orange earth, not a bright red. */
  redOchre: "#93533c",
  /** The Trinidad's ribbons: a warm white. */
  ribbon: "#e2dccd",
  /** Lower masts of light wood or buff, so the black hoops read. */
  buffMast: "#bfa47c",
  /** Masts in almazarrón, as the 1781 order has the sides. */
  redMast: "#9c5d44",
  black: "#302d2a",
} as const;

/**
 * The Spanish ships' paint as a base: black with ochre bands and dark lids
 * (the banded scheme), carving in yellow and black (the arsenal ordinances
 * of 1776, low), lower masts buff with black hoops, a gilded lion at the
 * head.
 */
export const SPANISH_PAINT: LookPaint = {
  hull: PIGMENT.black,
  band: "#c4a064",
  bandStyle: "chequer",
  broadBand: null,
  portLid: PIGMENT.black,
  copper: "#8c6649",
  inboard: "#6e4434",
  deck: "#a99779",
  hammocks: "#d3ccbc",
  lowerMast: PIGMENT.buffMast,
  hoops: "#1d1a18",
  spar: "#a88a60",
  sparDark: "#2a2826",
  canvas: "#f1ebdf",
  seam: "#b8ab8c",
  rope: "#2a221c",
  running: "#5a4a3a",
  sternGround: PIGMENT.black,
  sternTrim: "#c4a064",
  glass: "#3a4553",
  // A crowned rampant lion, gilded, by the Spanish ordinances of the
  // century (forms/spanish-74.md item 11, medium).
  figurehead: "#bf9a55",
  beakhead: PIGMENT.black,
  boats: ["#d0c9b8", "#3a3632", "#8a6a44"],
};

/** The top of a tier's painted band above the waterline at the sheer's low point. */
function bandTop(d: GunDeckSpec): number {
  return d.sill.y + d.port.height + (d.band?.above ?? 0.25);
}

/** The gun decks along the side (not the quarterdeck's and forecastle's ports). */
function tiers(spec: ShipSpec): GunDeckSpec[] {
  return spec.gunDecks.filter(
    (d) =>
      d.id === "lower" ||
      d.id === "middle" ||
      d.id === "upper" ||
      d.id === "fourth",
  );
}

/** A nation's paint given one of the kinds, for a hull. */
export function paintKind(
  base: LookPaint,
  spec: ShipSpec,
  kind: PaintKind,
): LookPaint {
  const t = tiers(spec);
  const lowerTop = t.length ? bandTop(t[0]) : 2.8;
  const upperTop = t.length ? bandTop(t[t.length - 1]) : 5;
  switch (kind) {
    case "double":
      return { ...base, broadBand: null, bands: "tiers", bandEdge: null };
    case "broad-yellow":
    case "broad-red": {
      const colour = kind === "broad-red" ? PIGMENT.redOchre : PIGMENT.ochre;
      return {
        ...base,
        band: colour,
        bandStyle: "plain",
        broadBand: { y0: lowerTop + 0.05, y1: upperTop },
        bands: "tiers",
        bandEdge: null,
        sternTrim: colour,
      };
    }
    case "black":
      return { ...base, bands: "none", broadBand: null, bandEdge: null };
    case "works-red":
      return {
        ...base,
        band: PIGMENT.redOchre,
        bandStyle: "plain",
        broadBand: { y0: lowerTop + 0.05, y1: 99 },
        bands: "tiers",
        bandEdge: null,
        lowerMast: PIGMENT.redMast,
      };
    case "red-bands":
      return {
        ...base,
        band: PIGMENT.redOchre,
        bandStyle: "plain",
        broadBand: null,
        bands: "tiers",
        bandEdge: null,
      };
    case "trinidad-red":
      return {
        ...base,
        band: PIGMENT.redOchre,
        bandStyle: "plain",
        broadBand: null,
        bands: "tiers",
        bandEdge: PIGMENT.ribbon,
        figurehead: "#ebe6da",
      };
  }
}

export const PAINT_LABEL: Record<PaintKind, string> = {
  double: "double yellow sides",
  "broad-yellow": "a broad yellow streak",
  "broad-red": "a broad red streak",
  black: "all black",
  "works-red": "almazarrón above the lower battery (1781)",
  "red-bands": "red bands",
  "trinidad-red": "four red bands, white ribbons",
};

/** The tiers' red lids on a type (the owner's answer of 19 November 2026). */
export type RedLids = readonly GunDeckSpec["id"][];

const lidded = new WeakMap<LookType, Map<string, LookType>>();

/**
 * A type with red lids on the given tiers, in almazarrón (the Spanish red
 * earth of the 1781 order: the sources show the lids red without naming
 * the pigment). The same object for the same type and tiers.
 */
export function withRedLids(type: LookType, tiers: RedLids): LookType {
  let byTiers = lidded.get(type);
  if (!byTiers) {
    byTiers = new Map();
    lidded.set(type, byTiers);
  }
  const key = tiers.join(",");
  let v = byTiers.get(key);
  if (!v) {
    v = {
      ...type,
      id: `${type.id}--red-lids-${key}`,
      label: `${type.label}, red lids`,
      paint: { ...type.paint, redLids: tiers, lidRed: PIGMENT.redOchre },
    };
    byTiers.set(key, v);
  }
  return v;
}

const variants = new WeakMap<LookType, Map<string, LookType>>();

/**
 * A type in another paint: the same hull, rig and stern, a new paint. The
 * same object for the same type and kind, so the hull's model is built once.
 */
export function inPaint(
  type: LookType,
  kind: PaintKind,
  base: LookPaint = type.paint,
): LookType {
  let byKind = variants.get(type);
  if (!byKind) {
    byKind = new Map();
    variants.set(type, byKind);
  }
  const key = `${kind}|${base === type.paint ? "" : base.hull + base.band + base.lowerMast}`;
  let v = byKind.get(key);
  if (!v) {
    v = {
      ...type,
      id: `${type.id}--${kind}`,
      label: `${type.label}, ${PAINT_LABEL[kind]}`,
      paint: paintKind(base, type.spec, kind),
    };
    byKind.set(key, v);
  }
  return v;
}
