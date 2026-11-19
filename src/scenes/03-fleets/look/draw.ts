import { HullModel } from "./form";
import { type ColourShare, lay, makeGfx } from "./gfx";
import { hullItems } from "./hull";
import type { Ctx } from "./kit";
import { type Light, litFor } from "./light";
import { type P2, projector, shipDirection, type V3, viewOf } from "./math";
import { rigItems } from "./rig";
import type { LookType, Moment } from "./types";

/**
 * One drawing of a ship: her type, her moment (sail, flags, wind), the
 * light, her heading and the eye's line (where it looks and how far down).
 * Drawn on a 2D canvas, orthographic, the waterline amidships on `origin`.
 */
export interface ShipView {
  type: LookType;
  moment: Moment;
  light: Light;
  /** Her head, degrees from north, clockwise. */
  heading: number;
  /** Where the eye looks, degrees from north, clockwise. */
  look: number;
  /** How far down the eye looks at her, degrees below the horizon. */
  depression: number;
}

const models = new WeakMap<LookType, HullModel>();

function modelOf(type: LookType): HullModel {
  let m = models.get(type);
  if (!m) {
    m = new HullModel(type.spec, type.form);
    models.set(type, m);
  }
  return m;
}

/** The point the drawing is anchored on: the waterline amidships. */
export function anchorOf(type: LookType): V3 {
  return [type.spec.hull.waterlineLength / 2, 0, 0];
}

export const FULL_COLOUR: ColourShare = { hull: 1, sails: 1, flags: 1 };

export function drawShip(
  ctx: Ctx,
  sv: ShipView,
  origin: P2,
  pxPerM: number,
  colour: ColourShare = FULL_COLOUR,
): void {
  const hull = modelOf(sv.type);
  const view = viewOf(sv.heading, sv.look, sv.depression);
  const P = projector(view, anchorOf(sv.type), origin, pxPerM);
  const sunDir = shipDirection(
    sv.heading,
    sv.light.sunAzimuth,
    sv.light.sunElevation,
  );
  const wind = shipDirection(sv.heading, sv.moment.windTo, 0);
  const L = litFor(sv.light, sunDir);
  const g = makeGfx(
    ctx,
    P,
    L,
    sv.type,
    hull,
    sv.moment,
    view.toCamera,
    wind,
    colour,
    sv.type.spec.seed,
  );
  hullItems(g);
  rigItems(g);
  lay(g);
}

/**
 * The drawing's extent about its origin, canvas px at `pxPerM`: from the
 * hull's ends, the trucks, the bowsprit's end, the boom's end and the
 * studding sails' reach. For laying drawings out and sizing their cells.
 */
export function extentOf(
  sv: ShipView,
  pxPerM: number,
): { left: number; right: number; top: number; bottom: number } {
  const spec = sv.type.spec;
  const view = viewOf(sv.heading, sv.look, sv.depression);
  const P = projector(view, anchorOf(sv.type), [0, 0], pxPerM);
  const h = modelOf(sv.type);
  const pts: V3[] = [];
  const reach = spec.rig.masts.reduce(
    (r, m) => Math.max(r, ...m.yards.map((y) => y.length)),
    0,
  );
  const truck = Math.max(...spec.rig.masts.map((m) => m.truckY));
  const bow =
    spec.hull.waterlineLength +
    spec.rig.bowsprit.length +
    spec.rig.bowsprit.jibBoom.length;
  const stern = h.taffrailX - spec.rig.spanker.boomLength * 0.8;
  for (const x of [stern, bow, spec.hull.waterlineLength / 2])
    for (const y of [0, truck + 2])
      for (const z of [-reach, reach]) pts.push([x, y, z]);
  let left = Infinity;
  let right = -Infinity;
  let top = Infinity;
  let bottom = -Infinity;
  for (const p of pts) {
    const [x, y] = P.p(p);
    left = Math.min(left, x);
    right = Math.max(right, x);
    top = Math.min(top, y);
    bottom = Math.max(bottom, y);
  }
  return { left, right, top, bottom };
}
