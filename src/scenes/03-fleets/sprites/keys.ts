import { shipLook } from "../look/catalog";
import { ROSTER } from "../look/roster";
import type { SpriteState } from "./protocol";

/**
 * What one drawing is, packed into a number: the look (a drawing in one
 * paint with one set of flags, shared by every ship that wears it), the
 * state of the morning, her heading (by 15°, for the side the sun and the
 * wind come from), the eye's bearing from her head (in quarter degrees: the
 * plan's 32 bins of 11.25°, or a finer bearing for a large ship seen
 * steadily), how far down the eye looks (a few steps), the size, and the
 * colour (the finished print, the engraving alone, or the print before its
 * flags are coloured: `protocol.ts`). Ships that share a look and see the
 * eye from the same bearing share one image.
 */

/**
 * How far a ship's colour has come in, as the scene asks for it (scene 3's
 * way down from the chart: the brief's "first the sea's wash, then the
 * hulls' paint, then the flags"): the finished print; the print with its
 * flags still the paper's; the engraving alone. And the painter's colour
 * (`PaintRequest.colour`) of each.
 */
export const STAGE = { full: 0, noFlags: 1, ink: 2 } as const;
export const STAGE_COLOUR: readonly number[] = [1, 2, 0];

/** (Four at the most: a key keeps the state in two bits, `unpackKey`.) */
export const STATES: readonly SpriteState[] = [
  "dawn",
  "forenoon",
  "approach",
  "morning",
];
export const HEADING_STEP = 15;
export const BEARINGS = 32;
export const BEARING_STEP = 360 / BEARINGS;
/** A bearing's unit in a key, degrees. */
export const BEARING_UNIT = 0.25;
const BEARING_UNITS = 360 / BEARING_UNIT;
/** A coarse bin's bearing in key units. */
export const binUnits = (bin: number): number =>
  ((bin % BEARINGS) * BEARING_STEP) / BEARING_UNIT;
/** The eye's depression, degrees, at each step. */
export const DEPRESSIONS: readonly number[] = [3, 6, 10, 15, 21, 28];

export interface LookInfo {
  index: number;
  key: string;
  /** The ship whose look the painter is given. */
  ship: string;
  ships: string[];
  /** The main truck's height above the waterline, m. */
  truck: number;
  side: "british" | "allied";
}

let registry: { looks: LookInfo[]; byShip: Map<string, LookInfo> } | null =
  null;

/** Every look of the roster, and each ship's. */
export function lookRegistry(): {
  looks: LookInfo[];
  byShip: Map<string, LookInfo>;
} {
  if (registry) return registry;
  const looks: LookInfo[] = [];
  const byKey = new Map<string, LookInfo>();
  const byShip = new Map<string, LookInfo>();
  for (const id of Object.keys(ROSTER)) {
    const s = shipLook(id);
    if (!s) continue;
    const flags = s.moments.dawn.flags
      .map(
        (f) =>
          `${f.design}@${f.at.kind === "masthead" ? f.at.mast : f.at.kind}`,
      )
      .join("+");
    const key = `${s.type.id}|${s.side}|${flags}`;
    // What tells two looks apart is the paint itself too, not its name
    // alone: a type's variant in a kind of paint has one id whatever
    // colours it was made from (`look/paints.ts`, `inPaint`), so two ships
    // of one side with one hull and kind on different colours would have
    // shared the first's drawing (review 4.1; none does in this roster).
    const full = `${key}|${JSON.stringify(s.type.paint)}`;
    let info = byKey.get(full);
    if (!info) {
      info = {
        index: looks.length,
        key,
        ship: id,
        ships: [],
        truck: Math.max(...s.type.spec.rig.masts.map((m) => m.truckY)),
        side: s.side,
      };
      looks.push(info);
      byKey.set(full, info);
    }
    info.ships.push(id);
    byShip.set(id, info);
  }
  registry = { looks, byShip };
  return registry;
}

export function packKey(
  look: number,
  state: number,
  heading: number,
  bearing: number,
  depression: number,
  size: number,
  colour: number,
): number {
  return (
    ((((look * 4 + state) * 32 + heading) * BEARING_UNITS + bearing) * 8 +
      depression) *
      16 +
    size * 4 +
    colour
  );
}

export interface KeyParts {
  look: number;
  state: number;
  heading: number;
  bearing: number;
  depression: number;
  size: number;
  colour: number;
}

export function unpackKey(key: number, out: KeyParts): KeyParts {
  let k = key;
  out.colour = k % 4;
  k = Math.floor(k / 4);
  out.size = k % 4;
  k = Math.floor(k / 4);
  out.depression = k % 8;
  k = Math.floor(k / 8);
  out.bearing = k % BEARING_UNITS;
  k = Math.floor(k / BEARING_UNITS);
  out.heading = k % 32;
  k = Math.floor(k / 32);
  out.state = k % 4;
  out.look = Math.floor(k / 4);
  return out;
}

/** The heading's bin (by 15°). */
export function headingBin(heading: number): number {
  return Math.round((((heading % 360) + 360) % 360) / HEADING_STEP) % 24;
}

/** The depression's step nearest to `deg`. */
export function depressionBin(deg: number): number {
  let best = 0;
  for (let i = 1; i < DEPRESSIONS.length; i++)
    if (Math.abs(DEPRESSIONS[i] - deg) < Math.abs(DEPRESSIONS[best] - deg))
      best = i;
  return best;
}
