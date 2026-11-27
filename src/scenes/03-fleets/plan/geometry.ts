import { worldX, worldY } from "@/components/chart/geo/mercator";
import { FLEETS_BEATS, fleetsClock } from "../beats";
import { MORNING, type Movements } from "../movements";

/**
 * The plan in ink, on the chart (docs/scene-03-brief.md, "The plan in ink";
 * docs/decisions.md, "Scene 3, stage B, B1 part 1"): where its strokes lie,
 * by the ships themselves as the clock has them while the plan is drawn
 * (10.30, the plan's beat).
 *
 * - **The line along the allied crescent.** The combined fleet at 10.30 is
 *   not one file of ships: its main body stands north, doubled in places,
 *   and Gravina's squadron comes up into its wake to windward of its rear.
 *   The line is the crescent's spine: it runs between the two, Gravina's
 *   ships to windward of it and the main body's to leeward, bellied to
 *   leeward by the Santa Ana, both horns to windward. It is laid through
 *   stations set off named ships, so it lies on no ship.
 * - **The two arrows.** Each begins clear ahead of its column's head, on her
 *   track (her course made good from 10.30 to 11.40), and bends gently to
 *   the line abreast of the ship the column steers for in the scene: the
 *   Royal Sovereign's for the Santa Ana (the rear cut off), the Victory's
 *   for the centre, where the Bucentaure lies (no lettering says so: Nelson
 *   did not know where Villeneuve was). The ships are taken where they stand
 *   at 10.30, as the plan is drawn: the allied line makes about a mile
 *   northward by 11.40, so the columns' own tracks meet those ships farther
 *   north than the arrows' ends.
 * - **Each arrow's head** is two pen strokes, not a filled shape.
 *
 * Distances here are the chart's world km (0.807 of a real km at the
 * fleets' latitude).
 */

/** The crescent's lie at 10.30, degrees from north: its stations are set off along it and across it. */
const AXIS_DEG = 15;
const AXIS: readonly [number, number] = [
  Math.sin((AXIS_DEG * Math.PI) / 180),
  Math.cos((AXIS_DEG * Math.PI) / 180),
];
/** Across it, to leeward (the east). */
const LEE: readonly [number, number] = [AXIS[1], -AXIS[0]];

/** A station of the line: a ship (or the middle of two), and how far to leeward of her and along the axis it stands, km. */
type Station = readonly [
  by: string | readonly [string, string],
  lee: number,
  along: number,
];

/** From the rear (the south) to the van, as the pen draws it. */
const STATIONS: readonly Station[] = [
  // Beyond the rear of Gravina's squadron, to leeward of it.
  ["principe-de-asturias", 0.55, -0.35],
  // Past his squadron's leeward ship, who stands on toward the line as the ink goes out.
  ["aigle", 0.55, 0],
  // To windward of the main body, by its windward ships: its rear (the
  // crescent's belly, through the open water between Gravina's head and
  // the Monarca), then out to its van.
  ["santa-ana", -0.6, 0],
  ["san-francisco-de-asis", -0.42, 0],
  ["neptuno", -0.42, 0],
  ["scipion", -0.42, 0],
  // And a little beyond the van.
  ["formidable", -0.42, 0.45],
];

/** The line's step, km. */
const STEP = 0.08;

export type PlanAdmiral = "collingwood" | "nelson";

interface ArrowSpec {
  id: PlanAdmiral;
  /** The column's head, and the ship of the allied line she steers for in the scene. */
  head: string;
  to: string;
  /** How far ahead of the head the arrow begins, km: clear of her glyph, and of the next ahead's (the Belleisle stands on the Royal Sovereign's lee bow), while the ink goes out and the ships get under way again. */
  ahead: number;
}

const ARROWS: readonly ArrowSpec[] = [
  { id: "collingwood", head: "royal-sovereign", to: "santa-ana", ahead: 1.2 },
  { id: "nelson", head: "victory", to: "bucentaure", ahead: 0.75 },
];

/** How far along its chord an arrow keeps its column's course before it bends, a share. */
const ARROW_LEAD = 0.35;
const ARROW_POINTS = 49;
/**
 * An arrow's head: each stroke's length and its angle from the shaft as the
 * plan's view shows them (km across the view at the arrow's point, degrees
 * on screen). The strokes lie on the chart, which the view meets at a
 * slant: laid out at an even angle on the chart, the one toward the eye
 * showed long and the other short and flat; so they are laid out for the
 * eye the plan is seen from (`planGeometry`'s `eye`), as the lettering's
 * height is (`PlanInk.ts`).
 */
const BARB_KM = 0.3;
const BARB_DEG = 25;

export interface PlanStroke {
  /** Interleaved world x, y, km. */
  points: Float32Array;
  /** Its length, km. */
  length: number;
}

export interface PlanArrow {
  id: PlanAdmiral;
  shaft: PlanStroke;
  barbs: readonly [PlanStroke, PlanStroke];
  /** Where its admiral's name stands by: the shaft's middle, world km. */
  at: readonly [number, number];
}

export interface PlanGeometry {
  /** The hour it is drawn for. */
  clock: number;
  line: PlanStroke;
  arrows: readonly PlanArrow[];
}

function stroke(xy: readonly number[]): PlanStroke {
  let length = 0;
  for (let i = 2; i < xy.length; i += 2)
    length += Math.hypot(xy[i] - xy[i - 2], xy[i + 1] - xy[i - 1]);
  return { points: Float32Array.from(xy), length };
}

/** A centripetal Catmull–Rom curve through points (x, y pairs), cut every STEP km or so. */
function through(pts: readonly (readonly [number, number])[]): number[] {
  const n = pts.length;
  const out: number[] = [];
  const knot = (a: readonly [number, number], b: readonly [number, number]) =>
    Math.max(1e-6, Math.hypot(b[0] - a[0], b[1] - a[1]) ** 0.5);
  for (let i = 0; i < n - 1; i++) {
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p0: readonly [number, number] =
      i > 0 ? pts[i - 1] : [2 * p1[0] - p2[0], 2 * p1[1] - p2[1]];
    const p3: readonly [number, number] =
      i < n - 2 ? pts[i + 2] : [2 * p2[0] - p1[0], 2 * p2[1] - p1[1]];
    const t1 = knot(p0, p1);
    const t2 = t1 + knot(p1, p2);
    const t3 = t2 + knot(p2, p3);
    const steps = Math.max(
      1,
      Math.ceil(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / STEP),
    );
    for (let s = 0; s < steps; s++) {
      const u = t1 + ((t2 - t1) * s) / steps;
      for (let k = 0; k < 2; k++) {
        const a1 = ((t1 - u) / t1) * p0[k] + (u / t1) * p1[k];
        const a2 =
          ((t2 - u) / (t2 - t1)) * p1[k] + ((u - t1) / (t2 - t1)) * p2[k];
        const a3 =
          ((t3 - u) / (t3 - t2)) * p2[k] + ((u - t2) / (t3 - t2)) * p3[k];
        const b1 = ((t2 - u) / t2) * a1 + (u / t2) * a2;
        const b2 = ((t3 - u) / (t3 - t1)) * a2 + ((u - t1) / (t3 - t1)) * a3;
        out.push(((t2 - u) / (t2 - t1)) * b1 + ((u - t1) / (t2 - t1)) * b2);
      }
    }
  }
  out.push(pts[n - 1][0], pts[n - 1][1]);
  return out;
}

/**
 * The plan's strokes for the ships' places at the plan's hour; `eye` is
 * where the plan's view looks from (world km: the camera in the middle of
 * the plan's beat), for the arrows' heads.
 */
export function planGeometry(
  moves: Movements,
  eye: readonly [number, number, number],
): PlanGeometry {
  const clock = fleetsClock(FLEETS_BEATS.plan[0]);
  const places = moves.places();
  const index = new Map(moves.ids.map((id, i) => [id, i]));
  const at = (id: string): [number, number] => {
    const i = index.get(id);
    if (i === undefined) throw new Error(`the plan in ink: no ship ${id}`);
    return [worldX(places.lon[i]), worldY(places.lat[i])];
  };
  // Where each column's head stands at the paths' end: her track from the
  // plan's hour is her course made good.
  moves.at(MORNING.to, places);
  const later = ARROWS.map((spec) => at(spec.head));
  moves.at(clock, places);

  const stations = STATIONS.map(([by, lee, along]): [number, number] => {
    let x: number;
    let y: number;
    if (typeof by === "string") [x, y] = at(by);
    else {
      const a = at(by[0]);
      const b = at(by[1]);
      x = 0.5 * (a[0] + b[0]);
      y = 0.5 * (a[1] + b[1]);
    }
    return [
      x + lee * LEE[0] + along * AXIS[0],
      y + lee * LEE[1] + along * AXIS[1],
    ];
  });
  const line = through(stations);

  const arrows = ARROWS.map((spec, k): PlanArrow => {
    const head = at(spec.head);
    const to = at(spec.to);
    let ux = later[k][0] - head[0];
    let uy = later[k][1] - head[1];
    const made = Math.hypot(ux, uy) || 1;
    ux /= made;
    uy /= made;
    // Its end: the line's point abreast of the ship steered for (the same
    // way along the crescent's axis).
    const want = to[0] * AXIS[0] + to[1] * AXIS[1];
    let best = 0;
    let off = Number.POSITIVE_INFINITY;
    for (let i = 0; i < line.length; i += 2) {
      const d = Math.abs(line[i] * AXIS[0] + line[i + 1] * AXIS[1] - want);
      if (d < off) {
        off = d;
        best = i;
      }
    }
    const x0 = head[0] + spec.ahead * ux;
    const y0 = head[1] + spec.ahead * uy;
    const x2 = line[best];
    const y2 = line[best + 1];
    const chord = Math.hypot(x2 - x0, y2 - y0);
    // One bend: on her course at first, then to the line.
    const x1 = x0 + ARROW_LEAD * chord * ux;
    const y1 = y0 + ARROW_LEAD * chord * uy;
    const shaft: number[] = [];
    for (let i = 0; i < ARROW_POINTS; i++) {
      const t = i / (ARROW_POINTS - 1);
      const a = (1 - t) * (1 - t);
      const b = 2 * t * (1 - t);
      const c = t * t;
      shaft.push(a * x0 + b * x1 + c * x2, a * y0 + b * y1 + c * y2);
    }
    // Its head: two strokes from the point back, either side of the shaft.
    let dx = x2 - x1;
    let dy = y2 - y1;
    const d = Math.hypot(dx, dy) || 1;
    dx /= d;
    dy /= d;
    // (As the eye sees them: across its sight and along it, the chart
    // squeezed along it by the sight's slant.)
    let fx = x2 - eye[0];
    let fy = y2 - eye[1];
    const flat = Math.hypot(fx, fy) || 1;
    fx /= flat;
    fy /= flat;
    const squeeze = eye[2] / Math.hypot(flat, eye[2]);
    let sx = dx * fy - dy * fx;
    let sy = (dx * fx + dy * fy) * squeeze;
    const seen = Math.hypot(sx, sy) || 1;
    sx /= seen;
    sy /= seen;
    const barb = (side: number): PlanStroke => {
      const a = (side * BARB_DEG * Math.PI) / 180;
      const bx = -(sx * Math.cos(a) - sy * Math.sin(a)) * BARB_KM;
      const by = (-(sx * Math.sin(a) + sy * Math.cos(a)) * BARB_KM) / squeeze;
      return stroke([x2, y2, x2 + bx * fy + by * fx, y2 - bx * fx + by * fy]);
    };
    const mid = ARROW_POINTS - 1;
    return {
      id: spec.id,
      shaft: stroke(shaft),
      barbs: [barb(1), barb(-1)],
      at: [shaft[mid], shaft[mid + 1]],
    };
  });
  return { clock, line: stroke(line), arrows };
}
