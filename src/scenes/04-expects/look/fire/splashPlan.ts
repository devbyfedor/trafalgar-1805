import { type Steps, whole } from "../../slices";
import { type ShipAt, shipsAt, victoryAt } from "../chrono";
import { FRAMES, type FrameId, frameView } from "../frames";
import { bearingDir, bearingOf } from "../space";
import {
  AT_VICTORY,
  carried,
  flightMinutes,
  RANGING,
  rippleSeconds,
  SHOTS,
  type Shot,
} from "./schedule";

/**
 * Where and when the round shot fired at the Victory strikes the swell
 * about her (A2 part 2b): a plan made once, from the schedule
 * (`schedule.ts`) and the chronology (`../chrono.ts`), that the splashes'
 * layer (`Splashes.ts`) reads at every fleet minute.
 *
 * The history (history-notes, "The chronology", beat 4; "Her damage, in
 * order", item 1; "Smoke, fire and the sea at noon", the splash):
 *
 * - the ranging shots, 12.15 to 12.23, one gun at a time: the first short,
 *   later ones nearer, one alongside, then over her (`RANGING`'s `fall`
 *   and `miss`); the hit at 12.23 makes no splash;
 * - from 12.25 the broadsides of seven or eight ships, aimed high at her
 *   rigging, from ships rolling beam-on to the swell: most of their shot
 *   passes over her and falls beyond, some short, a few close alongside;
 *   the scatter wide at long range and tighter as she closes;
 * - a shot that falls short plunges with a single splash, or, coming in
 *   flat, ricochets: it skips on across the smooth backs of the swell, a
 *   row of low splashes along its line, each lower and nearer the last
 *   than that one was to the one before, as it slows (`ricochet`); firing
 *   to windward, as the allies did, ricochets badly, so a ricochet is a
 *   minority: about two in five of the shot falling short, one in ten of
 *   the flatter shot passing over her at the closer ranges.
 *
 * The scene's liberties (`decisions.md`, A2 part 2b and 2c): how many of a
 * broadside's shot fall near enough to be seen (two to six, by its seed),
 * where each falls (its seed), a broadside's ripple from its first gun to
 * its last (`RIPPLE` seconds at a full broadside), the splash's height
 * (no period source gives one), which shots ricochet and how they skip.
 *
 * Every place is world space (`../space.ts`) at the minute its shot is
 * fired (`from`): the Victory's middle at the origin then. A splash and its
 * ring stay where they fell on the water, so at a later minute they stand
 * where `carried(x, z, from, minute, out, 0)` puts them: falling astern as
 * she sails on.
 */

/** One shot striking the water. */
export interface SplashEvent {
  /** The fleet minute it strikes (minutes after 11.40, with the fraction). */
  minute: number;
  /** The minute its gun fired: `x`, `z` are world space then. */
  from: number;
  x: number;
  z: number;
  /** The shot's way over the water at the strike: a unit vector (x, z). */
  dx: number;
  dz: number;
  /** Its column's height, m. */
  height: number;
  /** 0 to 1: shapes its crown and its ring, kept for its life. */
  seed: number;
  /** Where it fell against her. */
  fall: "short" | "alongside" | "over";
  /** A later splash of a shot that ricocheted (`bounce` above 0). */
  skip: boolean;
  /** 0: where the shot first struck the water; 1, 2, …: its skips after, in order. */
  bounce: number;
  /** A skip's row: the shot's first strike on the water (null for that one itself). */
  graze: SplashEvent | null;
  /** The shot (`schedule.ts`) it belongs to. */
  shot: Shot;
  /** About the Royal Sovereign, 0.8 to 1.3 nm off: a white tick at her waterline, no ring. */
  far: boolean;
  /**
   * One of the shot of the half hour under fire (`underFire.ts`): its life
   * is the scene's idle life. While the scroll stands within half of
   * `SPLASH_LIFE` of its minute it plays on the idle clock, over and over
   * (`Splashes.ts`): the water flies up, scatters and falls while the
   * reader rests, as the sea moves and the flags fly.
   */
  idle?: boolean;
}

/** A splash's whole life, seconds: the column's two or three, its ring's tens. */
export const SPLASH_LIFE = 48;

/**
 * A full broadside's ripple, seconds, from its first gun to its last, one
 * with the smoke's (`schedule.ts`, `rippleSeconds`; every broadside at the
 * Victory is an allied ship's): a broadside of a part of the guns takes
 * that part of it.
 */
export const RIPPLE = rippleSeconds(false);

/** Half her length at the waterline and half her breadth, m, and the clear water kept about her. */
const HER = { halfLength: 29, halfBeam: 8, clear: 11 } as const;
/** The same for any other ship (a 74's and a three-decker's alike, a little generous). */
const OTHER = { halfLength: 31, halfBeam: 8.5, clear: 9 } as const;
/** No splash nearer than this to any of the frames' eyes, m. */
const EYE_CLEAR = 55;

/** A number 0 to 1 from a whole seed and a count, the same every time. */
export function hash01(seed: number, k: number): number {
  let h =
    Math.imul(seed ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(k + 1, 0xc2b2ae35);
  h ^= h >>> 16;
  h = Math.imul(h, 0x7feb352d);
  h ^= h >>> 15;
  h = Math.imul(h, 0x846ca68b);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

/** Whether a point (world, of the minute `m`) stands clear of a hull at (sx, sz) heading `heading`. */
function clearOf(
  x: number,
  z: number,
  sx: number,
  sz: number,
  heading: number,
  hull: { halfLength: number; halfBeam: number; clear: number },
): boolean {
  const a = bearingDir(heading);
  const rx = x - sx;
  const rz = z - sz;
  const along = rx * a[0] + rz * a[2];
  const across = rx * -a[2] + rz * a[0];
  const u = along / (hull.halfLength + hull.clear);
  const v = across / (hull.halfBeam + hull.clear);
  return u * u + v * v > 1;
}

const PLACE: [number, number] = [0, 0];

/**
 * Whether a splash fallen at (x, z) of minute `from`, striking at `minute`,
 * stays clear of every hull and of the frames' eyes through its ring's
 * life (checked at its strike and every twelve seconds after).
 */
function clearThroughLife(
  x: number,
  z: number,
  from: number,
  minute: number,
  ships: (m: number) => ShipAt[],
): boolean {
  for (let s = 0; s <= SPLASH_LIFE; s += 12) {
    const m = minute + s / 60;
    carried(x, z, from, m, PLACE, 0);
    const [px, pz] = PLACE;
    const her = victoryAt(m).heading;
    if (!clearOf(px, pz, 0, 0, her, HER)) return false;
    for (const o of ships(m))
      if (!clearOf(px, pz, o.x, o.z, o.heading, OTHER)) return false;
    if (s === 0)
      for (const f of Object.values(FRAMES)) {
        // (A frame whose eye stands aboard her, the quarterdeck's close-up,
        // has no eye on the water: the plan stays as it was before it.)
        if (f.id === "sovereign" || f.ship) continue;
        const d = bearingDir(her + f.bearing);
        if (
          Math.hypot(px - d[0] * f.distance, pz - d[2] * f.distance) < EYE_CLEAR
        )
          return false;
      }
  }
  return true;
}

/** Whether the line from (ex, ez) to (px, pz) passes through a hull's waterline (an ellipse about her). */
function behindHull(
  ex: number,
  ez: number,
  px: number,
  pz: number,
  sx: number,
  sz: number,
  heading: number,
): boolean {
  const a = bearingDir(heading);
  const own = (x: number, z: number): [number, number] => {
    const rx = x - sx;
    const rz = z - sz;
    return [
      (rx * a[0] + rz * a[2]) / (HER.halfLength + 2),
      (rx * -a[2] + rz * a[0]) / (HER.halfBeam + 2),
    ];
  };
  const [x0, y0] = own(ex, ez);
  const [x1, y1] = own(px, pz);
  const dx = x1 - x0;
  const dy = y1 - y0;
  const t = Math.min(
    1,
    Math.max(0, -(x0 * dx + y0 * dy) / Math.max(dx * dx + dy * dy, 1e-9)),
  );
  return Math.hypot(x0 + dx * t, y0 + dy * t) < 1;
}

/**
 * In how many of the named frames (at 16:9, the low eye) a point on the
 * water at a minute stands within the frame and not behind any hull.
 */
function seenIn(
  px: number,
  pz: number,
  minute: number,
  ships: (m: number) => ShipAt[],
  frames: readonly FrameId[],
): number {
  const her = victoryAt(minute).heading;
  let n = 0;
  for (const id of frames) {
    const f = FRAMES[id];
    const v = frameView(f, "low", [0, 0, 0], her);
    const [ex, , ez] = v.eye;
    const off = Math.abs(
      ((bearingOf(v.eye, [px, 0, pz]) - v.look + 540) % 360) - 180,
    );
    const half =
      Math.atan(Math.tan((f.vfov * Math.PI) / 360) * (16 / 9)) *
      (180 / Math.PI);
    if (off > half - 10) continue;
    if (behindHull(ex, ez, px, pz, 0, 0, her)) continue;
    if (
      ships(minute).some((s) => behindHull(ex, ez, px, pz, s.x, s.z, s.heading))
    )
      continue;
    n++;
  }
  return n;
}

/** The ships at a minute, kept by the minute (the plan asks for the same minutes many times). */
function shipsMemo(): (m: number) => ShipAt[] {
  const memo = new Map<number, ShipAt[]>();
  return (m) => {
    // (To the second: a ship moves a metre or so in one.)
    const key = Math.round(m * 60) / 60;
    let v = memo.get(key);
    if (!v) {
      v = shipsAt(key);
      memo.set(key, v);
    }
    return v;
  };
}

/** A splash's column height, m: a 24- to 36-pounder's ball (a liberty: no source gives one). */
function heightOf(r: number, fall: SplashEvent["fall"]): number {
  // A shot coming down at the end of a long flight plunges more steeply and
  // throws its water higher than one skimming in short.
  return fall === "over" ? 6 + 3.5 * r : 4.8 + 3 * r;
}

/**
 * A ricochet's row of skips: the ball's speed over the water at its first
 * graze, m/s (it left at some 480 and slowed; `flightMinutes`), what it
 * keeps of its speed and of its splash's height at each graze, and its
 * first hop, m. Each hop is shorter than the last by about the share it
 * keeps of its speed (a hop's length goes with the speed it leaves at).
 */
const SKIP = { speed: 400, keep: 0.72, lower: 0.6, firstHop: 55, hopVar: 35 };

const HOP_A: [number, number] = [0, 0];
const HOP_B: [number, number] = [0, 0];

/** Whether a skip's hop from (ax, az) to (bx, bz) (world of minute `from`) at `minute` passes clear of every hull's waterline. */
function hopClear(
  ax: number,
  az: number,
  bx: number,
  bz: number,
  from: number,
  minute: number,
  ships: (m: number) => ShipAt[],
): boolean {
  carried(ax, az, from, minute, HOP_A, 0);
  carried(bx, bz, from, minute, HOP_B, 0);
  const [x0, z0] = HOP_A;
  const [x1, z1] = HOP_B;
  if (behindHull(x0, z0, x1, z1, 0, 0, victoryAt(minute).heading)) return false;
  return !ships(minute).some((s) =>
    behindHull(x0, z0, x1, z1, s.x, s.z, s.heading),
  );
}

/** The first graze of a shot that ricochets throws its water lower than a plunge: this share of a plunge's height. */
const GRAZE = 0.62;

/**
 * The skips after `first` (its first graze) of a shot that ricochets: `n`
 * low splashes on along its line, each lower than the last, each hop
 * shorter and a little to one side or the other (the swell's slopes turn
 * it), a fraction of a second apart by its slowing speed. A skip whose
 * water would not stay clear of a hull or an eye ends the row there (the
 * ball sank, or struck where nothing shows).
 */
function ricochet(
  first: SplashEvent,
  n: number,
  rnd: (k: number) => number,
  ships: (m: number) => ShipAt[],
): SplashEvent[] {
  const out: SplashEvent[] = [];
  let x = first.x;
  let z = first.z;
  let minute = first.minute;
  let speed = SKIP.speed;
  let height = first.height;
  let hop = SKIP.firstHop + SKIP.hopVar * rnd(0);
  for (let k = 1; k <= n; k++) {
    speed *= SKIP.keep;
    const aside = (rnd(3 * k) - 0.5) * 0.06 * hop;
    const px = x;
    const pz = z;
    x += first.dx * hop - first.dz * aside;
    z += first.dz * hop + first.dx * aside;
    minute += hop / speed / 60;
    height *= SKIP.lower * (0.92 + 0.16 * rnd(3 * k + 1));
    if (!clearThroughLife(x, z, first.from, minute, ships)) break;
    // (Its hop passes through no hull: it would have struck her.)
    if (!hopClear(px, pz, x, z, first.from, minute, ships)) break;
    out.push({
      ...first,
      minute,
      x,
      z,
      height,
      seed: rnd(3 * k + 2),
      skip: true,
      bounce: k,
      graze: first,
    });
    hop *= SKIP.keep * (0.85 + 0.15 * rnd(3 * k + 3));
  }
  return out;
}

/**
 * Where one shot from `firer` falls: `along` metres from her middle along
 * the shot's line (negative: short of her, toward the firer), `lateral`
 * metres across it (to the right of the shot's way).
 */
function fallAt(
  fx: number,
  fz: number,
  along: number,
  lateral: number,
): { x: number; z: number; dx: number; dz: number; run: number } {
  const range = Math.hypot(fx, fz);
  const dx = -fx / range;
  const dz = -fz / range;
  const x = dx * along - dz * lateral;
  const z = dz * along + dx * lateral;
  return { x, z, dx, dz, run: Math.hypot(x - fx, z - fz) };
}

/** The ranging shots' splashes: each where `RANGING` says it fell. */
function rangingSplashes(ships: (m: number) => ShipAt[]): SplashEvent[] {
  const out: SplashEvent[] = [];
  RANGING.forEach((shot, i) => {
    if (shot.fall === "hit" || shot.fall === undefined) return;
    const firer = ships(shot.minute).find((s) => s.id === shot.ship);
    if (!firer) return;
    const r = (k: number) => hash01(shot.seed, k);
    const range = Math.hypot(firer.x, firer.z);
    let place: ReturnType<typeof fallAt>;
    if (shot.fall === "alongside") {
      // Close alongside: just past her bow, some 28 m off her starboard side
      // (the camera's side, so the frames hold it): the shot's line passes a
      // few metres ahead of her stem.
      const head = victoryAt(shot.minute).heading;
      const a = bearingDir(head);
      const sx = -a[2];
      const sz = a[0];
      const x = a[0] * 17 + sx * (HER.halfBeam + 28);
      const z = a[2] * 17 + sz * (HER.halfBeam + 28);
      const run = Math.hypot(x - firer.x, z - firer.z);
      place = {
        x,
        z,
        dx: (x - firer.x) / run,
        dz: (z - firer.z) / run,
        run,
      };
    } else {
      const miss = shot.miss ?? 100;
      const along = shot.fall === "short" ? -miss : miss;
      const lateral = (r(1) - 0.5) * 2 * (5 + 0.012 * range);
      // Where `miss` puts it, a little to one side by its seed; then, of the
      // places a little farther to one side or the other whose water stays
      // clear of every hull through the ring's life (she would sail over
      // some), the nearest that the side and quarter frames both see (not
      // behind a hull, within the frame), or else one of them.
      place = fallAt(firer.x, firer.z, along, lateral);
      let best = -1;
      for (const off of [0, 12, -12, 24, -24, 36, -36, 48, -48, 60, -60]) {
        const p = fallAt(firer.x, firer.z, along, lateral + off);
        const strike = shot.minute + flightMinutes(p.run);
        if (!clearThroughLife(p.x, p.z, shot.minute, strike, ships)) continue;
        const seen = seenIn(p.x, p.z, strike, ships, ["side", "quarter"]);
        if (seen > best) {
          best = seen;
          place = p;
        }
        if (seen === 2) break;
      }
    }
    // The second short shot comes in flat and ricochets (the scene's one
    // ranging ricochet): its first graze lower than a plunge, then three
    // skips on toward her.
    const skips = shot.fall === "short" && i === 1;
    const height = heightOf(r(2), shot.fall) * (skips ? GRAZE : 1);
    const strike = shot.minute + flightMinutes(place.run);
    const first: SplashEvent = {
      minute: strike,
      from: shot.minute,
      x: place.x,
      z: place.z,
      dx: place.dx,
      dz: place.dz,
      height,
      seed: r(3),
      fall: shot.fall,
      skip: false,
      bounce: 0,
      graze: null,
      shot,
      far: false,
    };
    out.push(first);
    if (skips) out.push(...ricochet(first, 3, (k) => r(40 + k), ships));
  });
  return out;
}

/** A broadside's splashes about her: a handful, by its seed. */
function broadsideSplashes(
  shot: Shot,
  ships: (m: number) => ShipAt[],
): SplashEvent[] {
  const out: SplashEvent[] = [];
  const firer = ships(shot.minute).find((s) => s.id === shot.ship);
  if (!firer) return out;
  const share = shot.share ?? 1;
  const range = Math.hypot(firer.x, firer.z);
  const r = (k: number) => hash01(shot.seed, k);
  // Two to six shot fall near enough her to be seen, more of a full
  // broadside than of a part.
  const count = 2 + Math.floor((r(0) * 0.6 + 0.4 * share) * 4.99);
  // The scatter: wide at long range, tighter as she closes.
  const overReach = Math.min(240, 60 + 0.22 * range);
  const shortReach = Math.min(200, 30 + 0.2 * range);
  const across = 14 + 0.045 * range;
  for (let k = 0; k < count; k++) {
    const base = 16 + k * 12;
    // A shot whose place is not clear of a hull or an eye is tried again
    // elsewhere, up to five times, then left out (it fell out of sight).
    for (let attempt = 0; attempt < 5; attempt++) {
      const q = (j: number) => r(base + j + attempt * 7);
      const kind = q(0);
      let fall: SplashEvent["fall"];
      let along: number;
      if (kind < 0.6) {
        fall = "over";
        along = 24 + q(1) * overReach;
      } else if (kind < 0.9 && range - 45 > 22) {
        fall = "short";
        along = -(22 + q(1) * Math.min(shortReach, range - 67));
      } else {
        // Close alongside her.
        fall = "alongside";
        along = (q(1) - 0.35) * 40;
      }
      // Aimed at her rigging along her whole length, from a ship's whole
      // side: the shot falls along her length as much as across her line.
      // Two of three on her starboard side, the camera's (a liberty, so the
      // frames hold them: the scatter itself is even about the line).
      const spread = q(2) * across;
      const head = bearingDir(victoryAt(shot.minute).heading);
      const toStarboard = (p: { x: number; z: number }) =>
        p.x * -head[2] + p.z * head[0];
      const a = fallAt(firer.x, firer.z, along, spread);
      const b = fallAt(firer.x, firer.z, along, -spread);
      const starboard = toStarboard(a) >= toStarboard(b) ? a : b;
      const larboard = starboard === a ? b : a;
      let place = q(7) < 0.67 ? starboard : larboard;
      if (fall === "alongside") {
        // Alongside: 18 to 50 m off her starboard side, along her length.
        const sx = -head[2];
        const sz = head[0];
        const off = HER.halfBeam + 18 + 32 * q(2);
        const x = head[0] * along + sx * off;
        const z = head[2] * along + sz * off;
        const run = Math.hypot(x - firer.x, z - firer.z);
        place = {
          x,
          z,
          dx: (x - firer.x) / run,
          dz: (z - firer.z) / run,
          run,
        };
      }
      // The guns fire from one end of her side to the other in a ripple.
      const gun = shot.minute + (q(3) * RIPPLE * share) / 60;
      const strike = gun + flightMinutes(place.run);
      if (!clearThroughLife(place.x, place.z, shot.minute, strike, ships))
        continue;
      // A minority ricochet: about two in five of the shot falling short
      // (flat, at the end of a short flight), one in ten of the shot passing
      // over her from the closer ships (flatter there); a plunge alongside
      // never. Two to four skips after the first graze, by its seed.
      const skipShare =
        fall === "short" ? 0.42 : fall === "over" && range < 900 ? 0.1 : 0;
      const skips = q(6) < skipShare;
      const height = heightOf(q(4), fall) * (skips ? GRAZE : 1);
      const first: SplashEvent = {
        minute: strike,
        from: shot.minute,
        x: place.x,
        z: place.z,
        dx: place.dx,
        dz: place.dz,
        height,
        seed: q(5),
        fall,
        skip: false,
        bounce: 0,
        graze: null,
        shot,
        far: false,
      };
      out.push(first);
      if (skips)
        out.push(
          ...ricochet(
            first,
            2 + Math.floor(2.99 * hash01(shot.seed, base + 98)),
            (j) => hash01(shot.seed, base + 100 + j),
            ships,
          ),
        );
      break;
    }
  }
  return out;
}

/** The Royal Sovereign: the shot of the allied rear at her, 0.8 to 1.3 nm off. */
const SOVEREIGN = "royal-sovereign";

/**
 * The shot at the Royal Sovereign from 12.04 (the allied rear's guns and
 * broadsides): far off, at most small white ticks at her waterline. One
 * to three of a broadside fall near enough her to be seen, over her or
 * short of her along their line, by its seed.
 */
function sovereignSplashes(
  shot: Shot,
  ships: (m: number) => ShipAt[],
): SplashEvent[] {
  const out: SplashEvent[] = [];
  const now = ships(shot.minute);
  const firer = now.find((s) => s.id === shot.ship);
  const her = now.find((s) => s.id === SOVEREIGN);
  if (!firer || !her) return out;
  const r = (k: number) => hash01(shot.seed, k + 500);
  const range = Math.hypot(her.x - firer.x, her.z - firer.z);
  const ux = (her.x - firer.x) / range;
  const uz = (her.z - firer.z) / range;
  const count =
    shot.kind === "gun" ? 1 : 1 + Math.floor((shot.share ?? 1) * 2.99 * r(0));
  for (let k = 0; k < count; k++) {
    for (let attempt = 0; attempt < 4; attempt++) {
      const q = (j: number) => r(10 + k * 10 + j + attempt * 5);
      const along = q(0) < 0.65 ? 25 + q(1) * 160 : -(25 + q(1) * 110);
      const lateral = (q(2) - 0.5) * 2 * (12 + 0.03 * range);
      const x = her.x + ux * along - uz * lateral;
      const z = her.z + uz * along + ux * lateral;
      const run = Math.hypot(x - firer.x, z - firer.z);
      const gun = shot.minute + (q(3) * RIPPLE * (shot.share ?? 0)) / 60;
      const strike = gun + flightMinutes(run);
      if (!clearThroughLife(x, z, shot.minute, strike, ships)) continue;
      out.push({
        minute: strike,
        from: shot.minute,
        x,
        z,
        dx: ux,
        dz: uz,
        height: along > 0 ? 6 + 3.5 * q(4) : 4.8 + 3 * q(4),
        seed: q(5),
        fall: along > 0 ? "over" : "short",
        skip: false,
        bounce: 0,
        graze: null,
        shot,
        far: true,
      });
      break;
    }
  }
  return out;
}

let PLAN: SplashEvent[] | null = null;

/** Every splash of the scene's hour about the Victory and the Royal Sovereign, in the order they strike. Made once. */
export function splashPlan(): readonly SplashEvent[] {
  return whole(splashPlanSteps());
}

/** `splashPlan` in steps (`../../slices.ts`): a shot's splashes a step. */
export function* splashPlanSteps(): Steps<readonly SplashEvent[]> {
  if (PLAN) return PLAN;
  const ships = shipsMemo();
  const all = rangingSplashes(ships);
  yield "splashes: the ranging shots";
  for (const shot of AT_VICTORY) {
    all.push(...broadsideSplashes(shot, ships));
    yield "splashes: a broadside's";
  }
  for (const shot of SHOTS)
    if (shot.target === SOVEREIGN) {
      all.push(...sovereignSplashes(shot, ships));
      yield "splashes: at the Royal Sovereign";
    }
  all.sort((a, b) => a.minute - b.minute);
  PLAN = all;
  return all;
}
