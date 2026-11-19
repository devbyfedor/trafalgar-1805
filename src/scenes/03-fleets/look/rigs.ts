import { railY } from "@/components/ship/geometry/hull";
import { VICTORY_1805 } from "@/components/ship/specs/victory-1805";
import type {
  MastId,
  MastSpec,
  ShipSpec,
  YardSpec,
} from "@/components/ship/types";

/**
 * A ship's masts from a table of lengths (Steel's "Dimensions of Masts and
 * Yards in the Royal Navy", 1794, by rate, or a French or Spanish ship's
 * own figures), set up by Steel's rules as scene 1 set up the Victory's
 * (docs/research/victory-rig.md §1): the lower masthead 5 in a yard of the
 * main and fore masts' length and 4 in a yard of the mizzen's; the main
 * and fore topmast heads 4 in a yard, the mizzen topmast's and the
 * topgallants' 3½; a block under the main and fore topmasts' heels of 1½
 * diameters; the topgallant mast set flying to its stop (0.903 of its
 * table length), with a long pole of two thirds of that for the royal.
 * Each yard hangs where the Victory's does relative to its mast: the
 * course 1.5 m under the top, the topsail 2 m under the crosstrees when
 * hoisted, the topgallant 0.6 m under the stop, the royal 1.1 m under the
 * truck, scaled with the ship.
 */

export const FT = 0.3048;
/** French pied du roi, m. */
export const PIED = 0.3248;
/** Spanish pie de Burgos, m. */
export const PIE = 0.2786;

export interface MastTable {
  /** Lengths in metres. */
  lower: number;
  topmast: number;
  /** The topgallant mast's table length (to the head, without the pole). */
  topgallant: number;
  /** Diameters at the partners, m (if not given, scaled from the Victory's). */
  diameters?: { lower: number; topmast: number; topgallant: number };
  /** Masthead lengths, m, where the table gives them (French practice); else Steel's rule. */
  heads?: { lower: number; topmast: number };
  /**
   * The topgallant's pole, m, where the table gives it: then `topgallant`
   * is the whole mast with its pole (French practice). Else Steel's long
   * pole of two thirds of the stop.
   */
  pole?: number;
  /** The block under the topmast's heel, m (Steel's 1.5 diameters if not given). */
  block?: number;
  /** Yard lengths, m: course (crossjack on the mizzen), topsail, topgallant, royal; a yard not given is not crossed. */
  yards: {
    course?: number;
    topsail?: number;
    topgallant?: number;
    royal?: number;
  };
  /** Lower shrouds a side, if not scaled from the Victory's (a small craft's few). */
  shrouds?: number;
  /** The top's fore-and-aft width, m (a small craft's crosstrees: small). */
  top?: number;
}

export interface MastPlace {
  /** Where the mast stands at the upper deck, m from the aft perpendicular. */
  x: number;
  /** Where it leaves the deck it is drawn from (the upper deck, or the quarterdeck for the mizzen). */
  deckY: number;
  /** The heel's height above the waterline (negative: in the hold). */
  heelY: number;
  rakeDeg?: number;
}

const HEAD = {
  lower: { main: 5 / 36, fore: 5 / 36, mizzen: 4 / 36 },
  topmast: { main: 4 / 36, fore: 4 / 36, mizzen: 3.5 / 36 },
} as const;

const TEMPLATE: Record<MastId, MastSpec> = Object.fromEntries(
  VICTORY_1805.rig.masts.map((m) => [m.id, m]),
) as Record<MastId, MastSpec>;

/** The Victory's main lower mast, the scale of the hanging offsets. */
const VICTORY_MAIN = 35.66;

export function mastFrom(
  id: MastId,
  t: MastTable,
  at: MastPlace,
  rail: (x: number) => number,
): MastSpec {
  const tpl = TEMPLATE[id];
  const s =
    t.lower / (id === "main" ? VICTORY_MAIN : id === "fore" ? 31.55 : 30.89);
  const dia = t.diameters ?? {
    lower: tpl.diameters.lower * s,
    topmast: tpl.diameters.topmast * s,
    topgallant: tpl.diameters.topgallant * s,
  };
  const lowerHeadY = at.heelY + t.lower;
  const topY = lowerHeadY - (t.heads?.lower ?? t.lower * HEAD.lower[id]);
  const block = t.block ?? (id === "mizzen" ? 0 : 1.5 * dia.topmast);
  const topmastHeadY = topY - block + t.topmast;
  const crosstreesY =
    topmastHeadY - (t.heads?.topmast ?? t.topmast * HEAD.topmast[id]);
  const stop =
    t.pole !== undefined ? t.topgallant - t.pole : 0.903 * t.topgallant;
  const topgallantHeadY = crosstreesY + stop;
  const truckY = topgallantHeadY + (t.pole ?? (2 / 3) * stop);
  const k = Math.sqrt(s);
  const yardY: Record<string, number> = {
    course: topY - 1.5 * k,
    crossjack: topY - 1.5 * k,
    topsail: crosstreesY - (id === "mizzen" ? 1.2 : 2.0) * k,
    mizzenTopsail: crosstreesY - 1.2 * k,
    topgallant: topgallantHeadY - 0.6 * k,
    mizzenTopgallant: topgallantHeadY - 0.6 * k,
    royal: truckY - 1.1 * k,
  };
  const lengthOf = (y: YardSpec): number | undefined => {
    switch (y.id) {
      case "course":
      case "crossjack":
        return t.yards.course;
      case "topsail":
      case "mizzenTopsail":
        return t.yards.topsail;
      case "topgallant":
      case "mizzenTopgallant":
        return t.yards.topgallant;
      case "royal":
        return t.yards.royal;
    }
  };
  // A course's foot comes down to about where the Victory's does over her rail.
  const tplFoot = (y: YardSpec) =>
    y.sail?.drop !== undefined
      ? y.y - y.sail.drop - railY(VICTORY_1805, tpl.x)
      : 0;
  const yards: YardSpec[] = [];
  for (const y of tpl.yards) {
    const len = lengthOf(y);
    if (len === undefined) continue;
    const yy = yardY[y.id] ?? y.y * s;
    const r = len / y.length;
    yards.push({
      ...y,
      y: yy,
      length: len,
      diameter: y.diameter * r,
      sail: y.sail
        ? {
            ...y.sail,
            footRoach: y.sail.footRoach * r,
            drop:
              y.sail.drop !== undefined
                ? Math.max(3, yy - (rail(at.x) + tplFoot(y)))
                : undefined,
          }
        : undefined,
    });
  }
  return {
    ...tpl,
    x: at.x,
    rakeDeg: at.rakeDeg ?? tpl.rakeDeg,
    deckY: at.deckY,
    topY,
    lowerHeadY,
    topmastHeadY,
    crosstreesY,
    topgallantHeadY,
    truckY,
    topWidth: t.top ?? t.topmast / 4,
    diameters: dia,
    yards,
    shroudsPerSide:
      t.shrouds ??
      Math.max(5, Math.round(tpl.shroudsPerSide * Math.min(1, s * 1.05))),
    topmastShroudsPerSide: Math.max(
      3,
      Math.round(tpl.topmastShroudsPerSide * Math.min(1, s * 1.1)),
    ),
    topgallantShroudsPerSide: tpl.topgallantShroudsPerSide,
    backstaysPerSide: Math.max(
      2,
      Math.round(tpl.backstaysPerSide * Math.min(1, s * 1.1)),
    ),
  };
}

/**
 * A whole rig's masts from tables and places, for a spec whose hull is
 * set: the masts given, fore to aft (a brig's or a schooner's two, a
 * cutter's one).
 */
export function mastsFrom(
  spec: ShipSpec,
  tables: Partial<Record<MastId, MastTable>>,
  places: Partial<Record<MastId, MastPlace>>,
): MastSpec[] {
  const rail = (x: number) => railY(spec, x);
  const out: MastSpec[] = [];
  for (const id of ["fore", "main", "mizzen"] as const) {
    const t = tables[id];
    const at = places[id];
    if (t && at) out.push(mastFrom(id, t, at, rail));
  }
  return out;
}

/** A table in feet and inches as Steel prints it: [feet, inches]. */
export function ftIn(ft: number, inch = 0): number {
  return (ft + inch / 12) * FT;
}
