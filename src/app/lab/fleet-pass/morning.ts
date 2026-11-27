import type { CameraKey } from "@/components/chart/camera/rig";
import { MORNING, type Movements } from "@/scenes/03-fleets/movements";

/**
 * The whole morning by the scroll, in the fleet pass lab (A3 part 3, item 5):
 * the scroll is the story's clock, 6.00 at the top and 11.40 at the bottom,
 * the ships on their paths (`src/scenes/03-fleets/movements.ts`), and a test
 * camera, two ways: from above (`?morning=top`), both fleets in the frame
 * all morning, north up; and low and at a slant (`?morning=low`), with the
 * ships as drawings: off the Victory's quarter at first light, astern of
 * the two British bodies as they draw out, across to windward of the
 * allied centre for the wear, back astern of the two columns once they read
 * as lines (about 9.30), across again to see the allied line bend (about
 * 10.30), then astern of the Victory down her column for 11.00 and the
 * approach. Not the scene's camera (A4 makes that): a camera to see, check
 * and measure the paths by.
 */

export type MorningView = "top" | "low";

/** The clock at a point of the scroll. */
export const morningClock = (p: number): number =>
  MORNING.from + Math.min(1, Math.max(0, p)) * (MORNING.to - MORNING.from);
/** The point of the scroll at an hour. */
export const morningP = (clock: number): number =>
  (clock - MORNING.from) / (MORNING.to - MORNING.from);

/** Kilometres a degree here (36.15° N). */
const KM_LAT = 110.95;
const KM_LON = 111.32 * Math.cos((36.15 * Math.PI) / 180);
const smooth = (x: number) => {
  const t = Math.min(1, Math.max(0, x));
  return t * t * (3 - 2 * t);
};

/** A low view: the eye `dist` km from the anchor (a ship, or the middle of several) on a bearing from it, `up` km high, aimed `ahead` km past the anchor. */
interface LowView {
  t: number;
  anchor: readonly string[];
  /** The eye's bearing from the anchor, degrees. */
  from: number;
  dist: number;
  up: number;
  ahead: number;
}

const BOTH = ["victory", "royal-sovereign"] as const;
const LOW: readonly LowView[] = [
  // Off the Victory's larboard quarter at first light.
  { t: 6, anchor: ["victory"], from: 235, dist: 1.5, up: 0.22, ahead: 0.5 },
  { t: 6.9, anchor: ["victory"], from: 242, dist: 2.2, up: 0.35, ahead: 0.8 },
  // Astern of the two British bodies as they draw out.
  { t: 7.7, anchor: BOTH, from: 250, dist: 3.4, up: 0.5, ahead: 1.2 },
  // To windward of the allied centre, through the wear.
  {
    t: 8.22,
    anchor: ["bucentaure"],
    from: 268,
    dist: 1.5,
    up: 0.2,
    ahead: 0.3,
  },
  { t: 8.8, anchor: ["bucentaure"], from: 268, dist: 1.5, up: 0.2, ahead: 0.3 },
  // Astern of the two columns, now lines.
  { t: 9.45, anchor: BOTH, from: 250, dist: 3, up: 0.5, ahead: 1.5 },
  { t: 9.7, anchor: BOTH, from: 250, dist: 3, up: 0.5, ahead: 1.5 },
  // To windward of the allied line as it bends.
  { t: 10.4, anchor: ["bucentaure"], from: 262, dist: 2, up: 0.38, ahead: 0.4 },
  {
    t: 10.55,
    anchor: ["bucentaure"],
    from: 262,
    dist: 2,
    up: 0.38,
    ahead: 0.4,
  },
  // Astern of the Victory, down her column toward the enemy.
  { t: 10.9, anchor: ["victory"], from: 250, dist: 1.7, up: 0.3, ahead: 1 },
  { t: 11, anchor: ["victory"], from: 252, dist: 1.6, up: 0.27, ahead: 1 },
  {
    t: MORNING.to,
    anchor: ["victory"],
    from: 255,
    dist: 1,
    up: 0.13,
    ahead: 1.2,
  },
];

/** The flight's keys: one every ten minutes of the clock. */
export function morningFlight(
  view: MorningView,
  moves: Movements,
): CameraKey[] {
  const places = moves.places();
  const index = new Map(moves.ids.map((id, i) => [id, i]));
  const keys: CameraKey[] = [];
  const steps = Math.round((MORNING.to - MORNING.from) * 6);
  for (let k = 0; k <= steps; k++) {
    const t = MORNING.from + k / 6;
    moves.at(t, places);
    const p = k / steps;
    if (view === "top") {
      // Every ship but the Africa, who comes down alone from thirteen
      // miles north and sails into the frame.
      let w = Number.POSITIVE_INFINITY;
      let e = Number.NEGATIVE_INFINITY;
      let s = Number.POSITIVE_INFINITY;
      let n = Number.NEGATIVE_INFINITY;
      for (let i = 0; i < moves.ids.length; i++) {
        if (moves.ids[i] === "africa") continue;
        w = Math.min(w, places.lon[i]);
        e = Math.max(e, places.lon[i]);
        s = Math.min(s, places.lat[i]);
        n = Math.max(n, places.lat[i]);
      }
      const lon = (w + e) / 2;
      const lat = (s + n) / 2;
      // The frame holds 1.29 of the eye's height across and 0.73 down (a
      // 40° lens at 16 to 9); four tenths of margin.
      const height =
        1.42 *
        Math.max(((e - w) * KM_LON) / 1.29, ((n - s) * KM_LAT) / 0.73, 6);
      keys.push({
        p,
        // A little south of the middle, so north is up.
        eye: [lon, lat - (0.05 * height) / KM_LAT, height],
        target: [lon, lat, 0],
      });
      continue;
    }
    let a = 0;
    while (a + 2 < LOW.length && t > LOW[a + 1].t) a++;
    const b = a + 1;
    const mix = smooth((t - LOW[a].t) / (LOW[b].t - LOW[a].t));
    const at = (v: LowView): [number[], number[]] => {
      let lon = 0;
      let lat = 0;
      for (const id of v.anchor) {
        const i = index.get(id);
        if (i === undefined) throw new Error(`no ship ${id}`);
        lon += places.lon[i] / v.anchor.length;
        lat += places.lat[i] / v.anchor.length;
      }
      const dir = (v.from * Math.PI) / 180;
      const sx = Math.sin(dir);
      const sy = Math.cos(dir);
      return [
        [lon + (sx * v.dist) / KM_LON, lat + (sy * v.dist) / KM_LAT, v.up],
        [lon - (sx * v.ahead) / KM_LON, lat - (sy * v.ahead) / KM_LAT, 0.03],
      ];
    };
    const [e0, t0] = at(LOW[a]);
    const [e1, t1] = at(LOW[b]);
    const lerp = (x: number[], y: number[]) =>
      x.map((v, i) => v + (y[i] - v) * mix) as [number, number, number];
    keys.push({ p, eye: lerp(e0, e1), target: lerp(t0, t1) });
  }
  return keys;
}
