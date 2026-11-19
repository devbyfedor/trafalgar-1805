import { shipLook } from "../look/catalog";
import { ROSTER } from "../look/roster";
import type { SpriteState } from "./protocol";

/**
 * What one drawing is, packed into a number: the look (a drawing in one
 * paint with one set of flags, shared by every ship that wears it), the
 * state of the morning, her heading (by 15°, for the side the sun and the
 * wind come from), the eye's bearing from her head (by 22.5°, sixteen
 * around), how far down the eye looks (a few steps), the size, and the
 * colour (the finished print or the engraving alone). Ships that share a
 * look and see the eye from the same bin share one image.
 */

export const STATES: readonly SpriteState[] = ["dawn", "forenoon", "approach"];
export const HEADING_STEP = 15;
export const BEARINGS = 16;
export const BEARING_STEP = 360 / BEARINGS;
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
    let info = byKey.get(key);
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
      byKey.set(key, info);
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
    ((((((look * 4 + state) * 32 + heading) * 16 + bearing) * 8 + depression) *
      4 +
      size) *
      2 +
      colour) |
    0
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
  out.colour = k % 2;
  k = Math.floor(k / 2);
  out.size = k % 4;
  k = Math.floor(k / 4);
  out.depression = k % 8;
  k = Math.floor(k / 8);
  out.bearing = k % 16;
  k = Math.floor(k / 16);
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
