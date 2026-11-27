import { HullModel } from "./form";
import { type ColourShare, lay, makeGfx } from "./gfx";
import { hullItems } from "./hull";
import type { Ctx } from "./kit";
import { type Light, litFor } from "./light";
import { type P2, projector, shipDirection, type V3, viewOf } from "./math";
import { rigItems, rigReach } from "./rig";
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

/** How far the hull's fittings stand out of its form, m: the channels, galleries and anchors abeam; the figurehead ahead; the rudder and lanterns astern and above the taffrail; the water's edge below. */
const HULL_OUT = 1.6;
const HEAD_OUT = 3;
const STERN_OUT = 1.5;
const HULL_UP = 3;
const HULL_DOWN = 0.4;
/**
 * The clear margin kept around the reach, m and px: line weights, blocks
 * and the like stand a little beyond the points, and no ink may lie at the
 * box's edge, so that its edge samples as nothing (the check script
 * reports the margin left: 2 px at least over 7,920 drawings, at 48 px).
 */
const BOX_PAD_M = 1;
const BOX_PAD_PX = 3;

/**
 * The points that bound a drawing, ship space: the rig's as it is drawn
 * (`rigReach`: the trucks over their own masts, the yards' arms as braced,
 * the studding sails as set, the flags as they stream) and the hull's box
 * with its fittings. They depend on her type, her moment and her heading
 * (the wind's side), not on the eye.
 */
export function reachOf(type: LookType, moment: Moment, heading: number): V3[] {
  const h = modelOf(type);
  const wind = shipDirection(heading, moment.windTo, 0);
  const pts = rigReach({ hull: h, moment, type, wind });
  const half = type.form.beam / 2 + HULL_OUT;
  let aft = 0;
  let fore = h.beakX;
  for (let y = 0; y <= h.top; y += 0.5) {
    aft = Math.min(aft, h.sternX(y));
    fore = Math.max(fore, h.stemX(y));
  }
  const top = Math.max(h.top, h.taffrailY) + HULL_UP;
  for (const x of [aft - STERN_OUT, fore + HEAD_OUT])
    for (const y of [-HULL_DOWN, top])
      for (const z of [-half, half]) pts.push([x, y, z]);
  return pts;
}

/**
 * Where a drawing lies on its painter's canvas. The canvas and the anchor
 * are the generous frame's (`extentOf`), as they always were, so a drawing's
 * pixels are the same to the last bit; `x`, `y`, `cw`, `ch` cut out of it
 * the drawing's own box (`reachOf`, with a clear margin), which is what
 * goes to the atlas. The frame alone is far larger than the ink: its top
 * corners stand over the jib-boom's end and the boom's, where no mast is,
 * so a drawing seen from 21° or 28° above did not fit its cell (review
 * 1.3a, 4.2).
 */
export interface SpriteFrame {
  /** The canvas, px, and the anchor in it. */
  w: number;
  h: number;
  ox: number;
  oy: number;
  /** The drawing's box in the canvas, px. */
  x: number;
  y: number;
  cw: number;
  ch: number;
}

export function frameOf(
  sv: ShipView,
  pxPerM: number,
  reach: readonly V3[] = reachOf(sv.type, sv.moment, sv.heading),
): SpriteFrame {
  const ext = extentOf(sv, pxPerM);
  const ox = Math.ceil(-ext.left) + 2;
  const oy = Math.ceil(-ext.top) + 2;
  const w = Math.ceil(ext.right) + ox + 2;
  const h = Math.ceil(ext.bottom) + oy + 2;
  const { right, up } = viewOf(sv.heading, sv.look, sv.depression);
  const a = anchorOf(sv.type);
  let l = Infinity;
  let r = -Infinity;
  let t = Infinity;
  let b = -Infinity;
  for (const p of reach) {
    const dx = p[0] - a[0];
    const dy = p[1] - a[1];
    const dz = p[2] - a[2];
    const px = (dx * right[0] + dy * right[1] + dz * right[2]) * pxPerM;
    const py = -(dx * up[0] + dy * up[1] + dz * up[2]) * pxPerM;
    if (px < l) l = px;
    if (px > r) r = px;
    if (py < t) t = py;
    if (py > b) b = py;
  }
  const pad = BOX_PAD_PX + BOX_PAD_M * pxPerM;
  const x = Math.max(0, Math.floor(ox + l - pad));
  const y = Math.max(0, Math.floor(oy + t - pad));
  const x1 = Math.min(w, Math.ceil(ox + r + pad));
  const y1 = Math.min(h, Math.ceil(oy + b + pad));
  return { w, h, ox, oy, x, y, cw: x1 - x, ch: y1 - y };
}

/**
 * The drawing's generous frame about its origin, canvas px at `pxPerM`:
 * from the hull's ends, the highest truck, the bowsprit's end, the boom's
 * end and the longest yard's length to each side. For laying drawings out
 * on a sheet, and the canvas a drawing is painted on (`frameOf`).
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
