// Scene 3's paths: every ship of scene 2's last frame from 6.00 to 11.40 on
// the story's clock, drawn from the join's data and rules
// (scripts/research/lib/scene3-join-data.ts; docs/research/scene-03/
// continuity.md with the final check's rulings) into
// src/scenes/03-fleets/movements.data.ts: her place and heading every five
// minutes, which the site eases between (src/scenes/03-fleets/movements.ts).
//
// What is the research's: the first frame (scene 2's last), the leaders'
// tracks (the Victory, the Royal Sovereign, the Bucentaure's drift), every
// ship's end place, the wear's hours, the logged headings. What is
// interpolated, and so a licence (decisions.md, "A3 part 3"): every place
// between; the lanes ships pass each other in; the shifts that keep any two
// ships 0.075 nm apart; each ship's own minute of the wear; the small turns
// of a ship that closes on her station.
//
//   npm run data:movements
import { writeFileSync } from "node:fs";
import path from "node:path";
import type { Ship } from "../../src/scenes/02-road/fleets.ts";
import { shipId } from "../../src/scenes/03-fleets/ids.ts";
import {
  ALLIED_WAYS,
  add,
  allied,
  alliedPlan,
  alliedShare,
  BRITISH_END,
  BRITISH_WAYS,
  brg,
  buc,
  bucAt,
  DEG,
  DRIFT,
  endOf,
  find,
  isLine,
  K,
  len,
  mul,
  type P,
  P0,
  PICKLE_LIES_TO,
  placed,
  rsov,
  rsovAt,
  SHIPS,
  sub,
  T0,
  TE,
  TS,
  vic,
  vicAt,
} from "../research/lib/scene3-join-data.ts";

// --- The grid ---------------------------------------------------------------
/** A minute. */
const DT = 1 / 60;
const N = Math.round((TS - T0) / DT);
const time = (k: number) => T0 + k * DT;
/** The knots written out: every five minutes. */
const KNOT = 5;
/** No two ships nearer than this, centre to centre, nm (139 m: more than two of the longest hulls end to end). */
const APART = 0.075;

const smooth = (x: number) => {
  const t = Math.min(1, Math.max(0, x));
  return t * t * t * (t * (t * 6 - 15) + 10);
};
const ramp = (t: number, a: number, b: number) => smooth((t - a) / (b - a));
const unit = (deg: number): P => [Math.sin(deg * DEG), Math.cos(deg * DEG)];
const dot = (a: P, b: P) => a[0] * b[0] + a[1] * b[1];
/** A number in [0, 1) from a ship's place in the list (each ship her own, the same every run). */
const hash = (i: number, salt: number) => {
  const x = Math.sin((i + 1) * 12.9898 + salt * 78.233) * 43758.5453;
  return x - Math.floor(x);
};
/** The difference of two bearings, −180 to 180. */
const turn = (to: number, from: number) =>
  ((((to - from) % 360) + 540) % 360) - 180;

/** A way through waypoints by the hour, eased (a Hermite spline with the neighbours' slopes; flat where a waypoint is held). */
function way(points: [number, P][]): (t: number) => P {
  const n = points.length;
  const slope = (i: number): P => {
    if (i === 0) {
      const h = points[1][0] - points[0][0];
      return mul(sub(points[1][1], points[0][1]), 1 / h);
    }
    if (i === n - 1) return [0, 0];
    const a = points[i - 1];
    const b = points[i + 1];
    // Held on either side: she stops there.
    if (
      len(sub(points[i][1], a[1])) < 1e-6 ||
      len(sub(b[1], points[i][1])) < 1e-6
    )
      return [0, 0];
    return mul(sub(b[1], a[1]), 1 / (b[0] - a[0]));
  };
  return (t: number) => {
    if (t <= points[0][0]) return points[0][1];
    if (t >= points[n - 1][0]) return points[n - 1][1];
    let i = 0;
    while (t > points[i + 1][0]) i++;
    const h = points[i + 1][0] - points[i][0];
    const u = (t - points[i][0]) / h;
    const m0 = mul(slope(i), h);
    const m1 = mul(slope(i + 1), h);
    const u2 = u * u;
    const u3 = u2 * u;
    const a = 2 * u3 - 3 * u2 + 1;
    const b = u3 - 2 * u2 + u;
    const c = -2 * u3 + 3 * u2;
    const d = u3 - u2;
    const p0 = points[i][1];
    const p1 = points[i + 1][1];
    return [
      a * p0[0] + b * m0[0] + c * p1[0] + d * m1[0],
      a * p0[1] + b * m0[1] + c * p1[1] + d * m1[1],
    ];
  };
}

// --- Each ship's rule -------------------------------------------------------
interface Mover {
  ship: Ship;
  id: string;
  /** Her place by the rule, before the shifts. */
  at: (t: number) => P;
  /** 0: never shifted (the four ships the end is tied by). */
  weight: number;
  /** The side she gives way to (a unit vector), or null. */
  lane: P | null;
  kind:
    | "leader"
    | "weather"
    | "lee"
    | "africa"
    | "british-small"
    | "allied"
    | "allied-small";
}

/** The columns' axes at the end (positions-british.md C32: the weather column on 247°; the lee column's line of bearing). */
const AXIS = { weather: 67, lee: 69 };
/** To windward of a column standing east-north-east with the wind at west-north-west: her larboard side. */
const WINDWARD = unit(337);
const EAST: P = [1, 0];
const WEST: P = [-1, 0];
const santaAna = find("combined", "Santa Ana");

function mover(ship: Ship): Mover {
  const id = shipId(ship);
  const start = P0(ship);
  const base = { ship, id };
  if (ship === vic)
    return { ...base, at: vicAt, weight: 0, lane: null, kind: "leader" };
  if (ship === rsov)
    return { ...base, at: rsovAt, weight: 0, lane: null, kind: "leader" };
  if (ship === buc)
    return { ...base, at: bucAt, weight: 0, lane: null, kind: "leader" };

  if (ship.side === "british") {
    const lee = ship.group === "collingwood";
    if (ship.name === "Africa") {
      // Alone from the north, straight to her place north of the Victory.
      const end = endOf(ship);
      return {
        ...base,
        at: (t) => add(start, mul(sub(end, start), (t - T0) / (TE - T0))),
        weight: 1,
        lane: null,
        kind: "africa",
      };
    }
    if (ship.name === "Pickle") {
      const lie: P = add(start, [DRIFT.setKn * (PICKLE_LIES_TO - T0), 0]);
      const run = way([
        [T0, start],
        [PICKLE_LIES_TO, lie],
        [TE, endOf(ship)],
      ]);
      return {
        ...base,
        at: run,
        weight: 1,
        lane: WINDWARD,
        kind: "british-small",
      };
    }
    const own = BRITISH_WAYS[ship.name];
    if (own) {
      const off = way(
        own.map(([t, p]) => [t, p ?? sub(start, P0(vic))] as [number, P]),
      );
      return {
        ...base,
        at: (t) => add(vicAt(t), off(t)),
        weight: 1,
        lane: WINDWARD,
        kind: "british-small",
      };
    }
    if (!isLine(ship)) {
      // The Sirius and the Naiad: the fleet comes down past them.
      const o0 = sub(start, P0(vic));
      const o1 = BRITISH_END[ship.name];
      return {
        ...base,
        at: (t) =>
          add(vicAt(t), add(o0, mul(sub(o1, o0), (t - T0) / (TE - T0)))),
        weight: 1,
        lane: WINDWARD,
        kind: "british-small",
      };
    }
    // A ship of the line after her leader (positions-british.md C33): her
    // offset from the leader eased from scene 2's to the end's, across the
    // column's axis by about 9.00 (the lines read as lines from 9 to 10;
    // seven tenths of it by 8.00, so two loose columns stand before the wear)
    // and along it evenly to 12.00 (the slow ships fall astern all
    // morning); a ship that drops far back swings a little to windward of
    // the column on her way.
    const leader = lee ? rsov : vic;
    const lead = lee ? rsovAt : vicAt;
    const u = unit(lee ? AXIS.lee : AXIS.weather);
    const n: P = [u[1], -u[0]];
    const o0 = sub(start, P0(leader));
    const o1 = sub(BRITISH_END[ship.name], BRITISH_END[leader.name]);
    const d = sub(o1, o0);
    const da = dot(d, u);
    const dc = dot(d, n);
    const swing = 0.1 * Math.min(1, Math.abs(da) / 3);
    return {
      ...base,
      at: (t) => {
        const ea = (t - T0) / (TE - T0);
        const ec = ramp(t, 6.25, 9);
        return add(
          lead(t),
          add(
            add(o0, add(mul(u, da * ea), mul(n, dc * ec))),
            mul(WINDWARD, swing * Math.sin(Math.PI * ea)),
          ),
        );
      },
      weight: 1,
      lane: WINDWARD,
      kind: lee ? "lee" : "weather",
    };
  }

  // The combined fleet, each ship from the Bucentaure.
  if (!isLine(ship)) {
    const own = ALLIED_WAYS[ship.name];
    const from = sub(start, P0(buc));
    const off = way(
      own
        ? own.map(([t, p]) => [t, p ?? from] as [number, P])
        : [
            [T0, from],
            [11, allied(ship.name)],
            [TE, allied(ship.name)],
          ],
    );
    return {
      ...base,
      at: (t) => add(bucAt(t), off(t)),
      weight: 1,
      lane: EAST,
      kind: "allied-small",
    };
  }
  const plan = alliedPlan(ship);
  const gravina = ship.group === "gravina";
  const south = plan.dy < 0;
  // The lanes (the final check's G4). A ship that must come south on the
  // Bucentaure passes to leeward (east) of the line: she comes down it
  // before the wear and lies to there after it, while the centre comes up
  // past her, and closes into her place from leeward in the last quarter
  // of an hour (as the Redoutable closed the gap astern of the Bucentaure
  // "only at the last moment", positions-allied.md C14). A ship that must
  // come north lies to before the wear and comes up to windward (west) of
  // the line after it, closing into her place from windward at the end.
  // The further she has to go, the further out she keeps. Gravina's
  // squadron holds to windward and comes from the west into the wake from
  // about 9.45; inside it the same lanes, narrower.
  const lane = south ? EAST : WEST;
  const out =
    (gravina ? 0.6 : 1) * (0.07 + 0.1 * Math.min(1, Math.abs(plan.dy) / 3.5));
  const dx = plan.to[0] - plan.from[0];
  return {
    ...base,
    at: (t) => {
      const sy = alliedShare(plan, t);
      const sx = gravina ? ramp(t, 9.75, 11.5) : sy;
      const going = south
        ? (t - T0) / (TS - T0)
        : (t - DRIFT.wearEnd) / (TS - DRIFT.wearEnd);
      const swing =
        out * smooth(going / 0.25) * (1 - smooth((going - 0.86) / 0.14));
      return add(bucAt(t), [
        plan.from[0] + dx * sx + lane[0] * swing,
        plan.from[1] + plan.dy * sy,
      ]);
    },
    weight: ship === santaAna ? 0 : 1,
    lane: gravina ? WEST : lane,
    kind: "allied",
  };
}

const movers = SHIPS.map((s) => mover(s));
const S = movers.length;

// --- The places by the rule, then shifted apart -------------------------------
const X = movers.map((m) => {
  const xs = new Float64Array(N + 1);
  const ys = new Float64Array(N + 1);
  for (let k = 0; k <= N; k++) {
    const p = m.at(time(k));
    xs[k] = p[0];
    ys[k] = p[1];
  }
  // The first frame is scene 2's last, to the bit.
  const s = P0(m.ship);
  if (Math.hypot(xs[0] - s[0], ys[0] - s[1]) > 1e-9)
    throw new Error(`${m.id} does not start from her place in scene 2`);
  return { x: xs, y: ys };
});
/**
 * A run as the site will show it: its knots (every fifth minute) eased
 * between. The paths are shifted apart in this form, so what is checked is
 * what is shown.
 */
function asShown(a: Float64Array): void {
  const kn: number[] = [];
  for (let k = 0; k < a.length; k += KNOT) kn.push(a[k]);
  for (let k = 0; k < a.length; k++) a[k] = eased(kn, k / KNOT);
}
for (const p of X) {
  asShown(p.x);
  asShown(p.y);
}
/** The rule's own places, kept to tell how far each ship was shifted. */
const RULE = X.map((p) => ({ x: p.x.slice(), y: p.y.slice() }));

/** A run smoothed both ways (an exponential filter there and back), `tau` minutes. */
function soften(a: Float64Array, tau: number): void {
  const q = Math.exp(-1 / tau);
  for (let k = 1; k < a.length; k++) a[k] = q * a[k - 1] + (1 - q) * a[k];
  for (let k = a.length - 2; k >= 0; k--) a[k] = q * a[k + 1] + (1 - q) * a[k];
}
/** The shifts begin after the first quarter of an hour: the first frame is scene 2's. */
const FREE = Float64Array.from({ length: N + 1 }, (_, k) =>
  ramp(time(k), T0 + 0.05, T0 + 0.4),
);

function nearest(): { d: number; i: number; j: number; k: number } {
  let best = { d: Number.POSITIVE_INFINITY, i: -1, j: -1, k: -1 };
  for (let k = 0; k <= N; k++)
    for (let i = 0; i < S; i++)
      for (let j = i + 1; j < S; j++) {
        const dx = X[i].x[k] - X[j].x[k];
        if (dx > 1 || dx < -1) continue;
        const d = Math.hypot(dx, X[i].y[k] - X[j].y[k]);
        if (d < best.d) best = { d, i, j, k };
      }
  return best;
}

let rounds = 0;
{
  const fx = movers.map(() => new Float64Array(N + 1));
  const fy = movers.map(() => new Float64Array(N + 1));
  const AIM = APART * 1.03;
  for (; rounds < 1500; rounds++) {
    for (let i = 0; i < S; i++) {
      fx[i].fill(0);
      fy[i].fill(0);
    }
    // Each pair that comes too near: the side each passes on is the side
    // it is already on at its nearest (so every minute of the meeting
    // pushes the same way), or the lanes' where they meet head on.
    const side = new Map<number, { d: number; s: number }>();
    for (let k = 1; k <= N; k++)
      for (let i = 0; i < S; i++)
        for (let j = i + 1; j < S; j++) {
          const dx = X[i].x[k] - X[j].x[k];
          if (dx > AIM || dx < -AIM) continue;
          const dy = X[i].y[k] - X[j].y[k];
          const d = Math.hypot(dx, dy);
          if (d >= AIM) continue;
          const k0 = Math.max(0, k - 1);
          const k1 = Math.min(N, k + 1);
          const vx = X[i].x[k1] - X[i].x[k0] - (X[j].x[k1] - X[j].x[k0]);
          const vy = X[i].y[k1] - X[i].y[k0] - (X[j].y[k1] - X[j].y[k0]);
          // The side of i from j across their relative way.
          let s = Math.sign(-vy * dx + vx * dy);
          const cross = Math.abs(-vy * dx + vx * dy);
          if (cross < 0.2 * d * Math.hypot(vx, vy) || s === 0) {
            // Head on: the lighter-laned of the two gives way to her lane.
            const lane = movers[i].lane ?? movers[j].lane ?? EAST;
            const want = movers[i].lane ? 1 : -1;
            s = Math.sign(-vy * lane[0] + vx * lane[1]) * want || 1;
          }
          const key = i * S + j;
          const seen = side.get(key);
          if (!seen || d < seen.d) side.set(key, { d, s });
        }
    if (side.size === 0) break;
    for (let k = 1; k <= N; k++)
      for (const [key, { s }] of side) {
        const i = Math.floor(key / S);
        const j = key % S;
        const dx = X[i].x[k] - X[j].x[k];
        const dy = X[i].y[k] - X[j].y[k];
        const d = Math.hypot(dx, dy);
        if (d >= AIM) continue;
        const k0 = Math.max(0, k - 1);
        const k1 = Math.min(N, k + 1);
        const vx = X[i].x[k1] - X[i].x[k0] - (X[j].x[k1] - X[j].x[k0]);
        const vy = X[i].y[k1] - X[i].y[k0] - (X[j].y[k1] - X[j].y[k0]);
        const v = Math.hypot(vx, vy);
        // Apart along the line between them, and across their relative way
        // (which is what widens the miss; along it only shifts its minute).
        let px = d > 1e-6 ? dx / d : 0;
        let py = d > 1e-6 ? dy / d : 0;
        if (v > 1e-5) {
          px = 0.45 * px + (s * -vy) / v;
          py = 0.45 * py + (s * vx) / v;
        }
        const pl = Math.hypot(px, py) || 1;
        const push = (AIM - d) * 0.7;
        const wi = movers[i].weight;
        const wj = movers[j].weight;
        if (wi + wj === 0) continue;
        fx[i][k] += ((px / pl) * push * wi) / (wi + wj);
        fy[i][k] += ((py / pl) * push * wi) / (wi + wj);
        fx[j][k] -= ((px / pl) * push * wj) / (wi + wj);
        fy[j][k] -= ((py / pl) * push * wj) / (wi + wj);
      }
    for (let i = 0; i < S; i++) {
      soften(fx[i], 11);
      soften(fy[i], 11);
      for (let k = 0; k <= N; k++) {
        X[i].x[k] += 2.2 * fx[i][k] * FREE[k];
        X[i].y[k] += 2.2 * fy[i][k] * FREE[k];
      }
      asShown(X[i].x);
      asShown(X[i].y);
    }
    if (rounds % 20 === 19 && nearest().d >= APART) break;
  }
}

// --- The knots, and the paths as the site will ease them ----------------------
const KNOTS = N / KNOT + 1;
if (!Number.isInteger(KNOTS))
  throw new Error("the knots do not divide the morning");
/** The site's own easing between knots (movements.ts): a Catmull-Rom spline. */
function eased(a: ArrayLike<number>, u: number): number {
  const n = a.length;
  const i = Math.min(n - 2, Math.max(0, Math.floor(u)));
  const f = u - i;
  const p1 = a[i];
  const p2 = a[i + 1];
  const p0 = i > 0 ? a[i - 1] : 2 * p1 - p2;
  const p3 = i + 2 < n ? a[i + 2] : 2 * p2 - p1;
  return (
    0.5 *
    (2 * p1 +
      (-p0 + p2) * f +
      (2 * p0 - 5 * p1 + 4 * p2 - p3) * f * f +
      (-p0 + 3 * p1 - 3 * p2 + p3) * f * f * f)
  );
}

// --- Headings ------------------------------------------------------------------
/** The weather column's hull: her own at 6.00, ENE by about 6.15, E by N from the second No. 76 (6.50), then toward the track by a third of the difference (064.7°, the join's cap) by 10.00. */
function weatherHull(own: number, t: number, late: number): number {
  let h = own + turn(46.5, own) * ramp(t, 6.0, 6.2 + late);
  h += (57.75 - 46.5) * ramp(t, 6.75, 6.95);
  h += (64.7 - 57.75) * ramp(t, 7, 10);
  return h;
}
/** The lee column's: ENE by about 6.30 to 6.45, E by N at 6.50, about 079° by 11 (positions-british.md C6, C16). */
function leeHull(own: number, t: number, late: number): number {
  let h = own + turn(46.5, own) * ramp(t, 6.0, 6.45 + late);
  h += (57.75 - 46.5) * ramp(t, 6.75, 7);
  h += (79 - 57.75) * ramp(t, 8.83, 11);
  return h;
}
/** The combined fleet's heads after the wear, by a ship's place in the line at the end (the van about 330°, the centre about 350°, the rear about 010°), unwrapped below 360. */
function alliedHead(y: number): number {
  return y >= 0
    ? 350 - 20 * Math.min(1, y / 0.86)
    : 350 + 20 * Math.min(1, -y / 2.44);
}

const course = (i: number, k: number): { deg: number; kn: number } => {
  const k0 = Math.max(0, k - 3);
  const k1 = Math.min(N, k + 3);
  const v: P = [X[i].x[k1] - X[i].x[k0], X[i].y[k1] - X[i].y[k0]];
  return { deg: brg(v), kn: len(v) / ((k1 - k0) * DT) };
};
const iVic = movers.findIndex((m) => m.ship === vic);
const iRsov = movers.findIndex((m) => m.ship === rsov);

const H = movers.map((m, i) => {
  const own = placed(m.ship).heading;
  const h = new Float64Array(N + 1);
  const dev = new Float64Array(N + 1);
  const late = 0.25 * hash(i, 1);
  // Each allied ship's own minute of the wear (together, raggedly: 8.15 to 8.45).
  const wearAt = DRIFT.wearAt + 0.2 * hash(i, 2);
  const wearFor = 0.3 + 0.2 * hash(i, 3);
  const endY = m.ship.side === "combined" ? allied(m.ship.name)[1] : 0;
  const head = alliedHead(endY);
  // Through east, her stern to the wind: to larboard.
  const wearBy = -((((own - head) % 360) + 360) % 360);
  for (let k = 0; k <= N; k++) {
    const t = time(k);
    const c = course(i, k);
    let base: number;
    let follow = 0;
    let most = 0;
    switch (m.kind) {
      case "leader":
        base =
          m.ship === vic
            ? weatherHull(own, t, 0)
            : m.ship === rsov
              ? leeHull(own, t, 0)
              : own + wearBy * ramp(t, wearAt, wearAt + wearFor);
        break;
      case "weather":
      case "lee": {
        base =
          m.kind === "weather"
            ? weatherHull(own, t, late)
            : leeHull(own, t, late);
        // A ship closing on her station steers a little off her leader's course.
        const lead = course(m.kind === "weather" ? iVic : iRsov, k);
        dev[k] = Math.max(-12, Math.min(12, 0.5 * turn(c.deg, lead.deg)));
        break;
      }
      case "africa":
        // SE by S down to the fleet (positions-british.md C14: 140° to 170°).
        base = own + turn(140, own) * ramp(t, 6.0, 6.3);
        break;
      case "british-small": {
        base = weatherHull(own, t, late);
        if (m.ship.name === "Euryalus") {
          // Close-hauled toward the fleet, then about and into station.
          base = own + (225 - own) * ramp(t, 6.0, 6.3);
          base += (weatherHull(own, t, 0) - 225) * ramp(t, 7.9, 8.4);
        } else if (m.ship.name === "Pickle") {
          base = own + (weatherHull(own, t, 0) - own) * ramp(t, 9, 9.3);
        } else {
          follow = 0.85;
          most = 75;
        }
        break;
      }
      case "allied":
        base = own + wearBy * ramp(t, wearAt, wearAt + wearFor);
        follow = 0.4;
        most = 9;
        break;
      default:
        base = own + wearBy * ramp(t, wearAt, wearAt + wearFor);
        follow = 0.85;
        most = 80;
    }
    if (follow > 0) {
      // Toward her own course while she makes way (a ship lying to has none).
      const f = follow * ramp(c.kn, 0.35, 0.9) * FREE[k];
      dev[k] = Math.max(-most, Math.min(most, f * turn(c.deg, base)));
    }
    h[k] = base;
  }
  soften(dev, 4);
  for (let k = 0; k <= N; k++) h[k] += dev[k] * FREE[k];
  if (Math.abs(h[0] - own) > 1e-9)
    throw new Error(`${m.id} does not start on her heading in scene 2`);
  return h;
});

// --- Out ---------------------------------------------------------------------
const knots = movers.map((m, i) => {
  const x: number[] = [];
  const y: number[] = [];
  const h: number[] = [];
  for (let k = 0; k <= N; k += KNOT) {
    x.push(Math.round((X[i].x[k] - X[i].x[0]) * 1e4));
    y.push(Math.round((X[i].y[k] - X[i].y[0]) * 1e4));
    h.push(Math.round((H[i][k] - H[i][0]) * 10));
  }
  return { id: m.id, x, y, h };
});

/** A ship as the site will show her at a minute (or a part of one). */
const shown = (i: number, minutes: number): { p: P; h: number } => {
  const u = minutes / KNOT;
  return {
    p: [
      X[i].x[0] + eased(knots[i].x, u) / 1e4,
      X[i].y[0] + eased(knots[i].y, u) / 1e4,
    ],
    h: H[i][0] + eased(knots[i].h, u) / 10,
  };
};

// The checks, on the paths as shown: every half minute.
let least = { d: Number.POSITIVE_INFINITY, a: "", b: "", t: 0 };
const fastest = movers.map(() => ({ kn: 0, t: 0 }));
const turning = movers.map(() => ({ rate: 0, t: 0 }));
for (let m = 0; m <= N * 2; m++) {
  const minutes = m / 2;
  const at = movers.map((_, i) => shown(i, minutes));
  for (let i = 0; i < S; i++) {
    for (let j = i + 1; j < S; j++) {
      const d = len(sub(at[i].p, at[j].p));
      if (d < least.d)
        least = { d, a: movers[i].id, b: movers[j].id, t: T0 + minutes / 60 };
    }
    if (m > 0) {
      const before = shown(i, minutes - 0.5);
      const kn = len(sub(at[i].p, before.p)) * 120;
      if (kn > fastest[i].kn) fastest[i] = { kn, t: T0 + minutes / 60 };
      const rate = Math.abs(at[i].h - before.h) * 2;
      if (rate > turning[i].rate) turning[i] = { rate, t: T0 + minutes / 60 };
    }
  }
}
const hm = (h: number) =>
  `${Math.floor(h)}.${String(Math.round((h % 1) * 60)).padStart(2, "0")}`;
const shifted = movers
  .map((m, i) => {
    let most = 0;
    let at = 0;
    for (let k = 0; k <= N; k++) {
      const d = Math.hypot(X[i].x[k] - RULE[i].x[k], X[i].y[k] - RULE[i].y[k]);
      if (d > most) {
        most = d;
        at = k;
      }
    }
    const end = Math.hypot(X[i].x[N] - RULE[i].x[N], X[i].y[N] - RULE[i].y[N]);
    return { id: m.id, most, at: time(at), end };
  })
  .sort((a, b) => b.most - a.most);
console.log(
  `${S} ships, ${KNOTS} knots each (every ${KNOT} minutes from ${hm(T0)} to ${hm(TS)}); shifted apart in ${rounds} rounds.`,
);
console.log(
  `Nearest two ships at any half minute, as shown: ${least.d.toFixed(4)} nm (${Math.round(least.d * 1852)} m), ${least.a} and ${least.b} at ${hm(least.t)} (the aim ${APART} nm).`,
);
console.log(
  `Shifted from the rule's place by more than 0.05 nm: ${shifted.filter((s) => s.most > 0.05).length} ships; the most: ${shifted
    .slice(0, 8)
    .map((s) => `${s.id} ${s.most.toFixed(2)} nm at ${hm(s.at)}`)
    .join(", ")}.`,
);
const ends = [...shifted].sort((a, b) => b.end - a.end);
console.log(
  `Shifted at 11.40 (the end frame's crowded pairs): ${
    ends
      .filter((s) => s.end > 0.005)
      .slice(0, 10)
      .map((s) => `${s.id} ${Math.round(s.end * 1852)} m`)
      .join(", ") || "none"
  }.`,
);
const byKn = movers
  .map((m, i) => ({ id: m.id, ...fastest[i] }))
  .sort((a, b) => b.kn - a.kn);
console.log(
  `Fastest over the ground: ${byKn
    .slice(0, 10)
    .map((s) => `${s.id} ${s.kn.toFixed(2)} kn at ${hm(s.t)}`)
    .join(", ")}.`,
);
const byTurn = movers
  .map((m, i) => ({ id: m.id, ...turning[i] }))
  .sort((a, b) => b.rate - a.rate);
console.log(
  `Fastest turn: ${byTurn
    .slice(0, 6)
    .map((s) => `${s.id} ${s.rate.toFixed(1)}°/min at ${hm(s.t)}`)
    .join(", ")}.`,
);
if (least.d < APART * 0.93) {
  console.error(
    `FAILED: two ships come within ${least.d.toFixed(4)} nm of each other.`,
  );
  process.exit(1);
}

const out = `// Generated by scripts/data/movements.ts (npm run data:movements) from the
// join's data and rules (scripts/research/lib/scene3-join-data.ts). Do not
// edit. Every ship of scene 2's last frame from 6.00 to 11.40 on the story's
// clock: her place every ${KNOT} minutes, in ten-thousandths of a nautical mile
// east and north of her place in scene 2's last frame, and her heading, in
// tenths of a degree from her heading there (not wrapped: a ship that wears
// turns through east). What is the research's and what is interpolated:
// docs/decisions.md, "A3 part 3".

/** The story's clock at the first knot and the last, hours. */
export const MOVES_FROM = ${T0};
export const MOVES_TO = ${T0} + ${N} / 60;
/** Minutes between knots, and their number. */
export const MOVES_STEP = ${KNOT};
export const MOVES_KNOTS = ${KNOTS};
/** Nautical miles a degree of longitude in the join's frame (36.14° N). */
export const MOVES_NM_PER_LON = ${K};

/** By scene 3's id (\`ids.ts\`): east, north, heading. */
export const MOVES: Readonly<Record<string, readonly [string, string, string]>> = {
${knots
  .map(
    (s) =>
      `  ${JSON.stringify(s.id)}: [\n    ${JSON.stringify(s.x.join(" "))},\n    ${JSON.stringify(s.y.join(" "))},\n    ${JSON.stringify(s.h.join(" "))},\n  ],`,
  )
  .join("\n")}
};
`;
const file = path.resolve(
  import.meta.dirname,
  "../../src/scenes/03-fleets/movements.data.ts",
);
writeFileSync(file, out);
console.log(
  `Wrote ${path.relative(process.cwd(), file)} (${(out.length / 1024).toFixed(0)} KB).`,
);
