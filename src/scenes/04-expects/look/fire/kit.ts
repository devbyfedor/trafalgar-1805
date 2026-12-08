import {
  type Intersection,
  Matrix4,
  type Mesh,
  Raycaster,
  Vector3,
} from "three";
import type { V3 } from "@/scenes/03-fleets/look/math";
import { type Steps, whole } from "../../slices";
import { victoryPlaceAt } from "../chrono";
import { bearingDir } from "../space";
import { driftBetween, SMOKE_TOWARD } from "./schedule";
import { FLASH, JET, MASS, MASS_FLOATS, type SmokePlan } from "./smokePlan";
import type { FireShip } from "./types";

/** A ship's middle on the water and her head, world space. */
export interface Place {
  x: number;
  z: number;
  heading: number;
}

/**
 * The common tools of the half hour under fire and of the first broadside
 * (session 97's samples, built into the scene in session 98): seeded
 * numbers, a ship's own space laid in the world, the smoke's rows for a
 * gun, and a ray cast at a built ship to find a place on her surface.
 */

/** A small seeded generator (mulberry32): the same numbers for the same seed, every time. */
export function rngOf(seed: number): () => number {
  let a = (seed * 2654435761) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A point of a ship's own space (x from her aft perpendicular, z to starboard) on the water of the world, for her place. */
export function shipPoint(
  place: Place,
  length: number,
  x: number,
  z: number,
): [number, number] {
  const ahead = bearingDir(place.heading);
  const stbd = bearingDir(place.heading + 90);
  const along = x - length / 2;
  return [
    place.x + ahead[0] * along + stbd[0] * z,
    place.z + ahead[2] * along + stbd[2] * z,
  ];
}

const DRIFT = bearingDir(SMOKE_TOWARD);
const PLACE: [number, number] = [0, 0];

/** A mass added to the plan's own, as `smokePlan.ts` lays its own (the same numbers, in the world of its minute). */
export interface PlanMass {
  x: number;
  y: number;
  z: number;
  minute: number;
  dir: readonly [number, number];
  jet: number;
  rise: number;
  len0: number;
  len: number;
  stretch: number;
  life: number;
  h0: number;
  h: number;
  cross: number;
  floor: number;
  off: readonly [number, number, number];
  tJet: number;
  tGrow: number;
  tRise: number;
  kind: number;
  axis: readonly [number, number];
  lean: number;
  tail: number;
  settle?: number;
  tSettle?: number;
  thin?: number;
  /**
   * Its place in the order the masses are drawn in, as a minute, where
   * that is not its birth's: masses that stand one before another are laid
   * nearest the eye first under one such minute, no later than the first
   * of them is born (a mass not yet born is not drawn: the shader's own
   * test), so the nearer hides the farther before the farther is painted.
   */
  order?: number;
}

/** A plan's rows taken or packed in one step (`withMassesSteps`). */
const ROWS_STEP = 1024;

/**
 * The plan with masses added, in order of their births. A mass's
 * place is the world's at its own minute; the plan's ground is the air's
 * (`smokePlan.ts`: the Victory's track and the air's drift taken out).
 * In steps (`../../slices.ts`).
 */
export function* withMassesSteps(
  plan: SmokePlan,
  masses: readonly PlanMass[],
  seed: number,
): Steps<SmokePlan> {
  const rng = rngOf(seed);
  const rows: number[][] = [];
  const keys = new Map<number[], number>();
  for (let i = 0; i < plan.count; i++) {
    rows.push(
      Array.from(plan.data.subarray(i * MASS_FLOATS, (i + 1) * MASS_FLOATS)),
    );
    if (i % ROWS_STEP === ROWS_STEP - 1) yield "smoke: a plan's rows taken";
  }
  yield "smoke: a plan's rows taken";
  for (const m of masses) {
    victoryPlaceAt(m.minute, PLACE);
    const from = driftBetween(0, m.minute);
    const baseX = PLACE[0] - plan.ref[0] - DRIFT[0] * from;
    const baseZ = -(PLACE[1] - plan.ref[1]) - DRIFT[2] * from;
    rows.push([
      m.x + baseX,
      m.y,
      m.z + baseZ,
      m.minute,
      m.dir[0],
      m.dir[1],
      m.jet,
      m.rise,
      m.len0,
      m.len,
      m.stretch,
      m.life,
      m.h0,
      m.h,
      m.cross,
      m.floor,
      m.off[0],
      m.off[1],
      m.off[2],
      rng() * 6.283,
      m.tJet,
      m.tGrow,
      m.tRise,
      m.kind,
      m.axis[0],
      m.axis[1],
      m.lean,
      m.tail,
      m.settle ?? 0,
      m.tSettle ?? 1e4,
      m.thin ?? 1,
      rng(),
    ]);
    if (m.order !== undefined)
      keys.set(rows[rows.length - 1], Math.min(m.order, m.minute));
  }
  yield "smoke: the masses added";
  const key = (row: number[]) => keys.get(row) ?? row[3];
  rows.sort((p, q) => key(p) - key(q));
  yield "smoke: a plan's rows in order";
  const count = rows.length;
  const data = new Float32Array(count * MASS_FLOATS);
  const births = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    const l = rows[i];
    data.set(l, i * MASS_FLOATS);
    births[i] = key(l);
    if (i % ROWS_STEP === ROWS_STEP - 1) yield "smoke: a plan's rows packed";
  }
  return { data, births, count, ref: plan.ref };
}

/** Added to a mass's `thin` (its row's 30th number): it clears away as the pass begins (`Smoke.ts`, `uPass`). */
export const CLEARS = 2;

/**
 * Marks the plan's masses that stand within `radius` m of any of
 * `points` (the water of `minute`: x east, z south of the Victory's
 * middle then) at that minute, born before it: the smoke that hung about
 * the Bucentaure's stern and the Redoutable at 12.55, which the eye of
 * beat 7 comes close to. A marked mass tears and is gone over the pass's
 * first seconds (the owner's correction 1 of session 98: seen from sixty
 * metres, the bank's thin places stood over the stern as arcs of glass).
 * Before 12.55 it is drawn as ever, to the bit.
 */
export function clearNear(
  plan: SmokePlan,
  minute: number,
  points: readonly (readonly [number, number])[],
  radius: number,
): number {
  victoryPlaceAt(minute, PLACE);
  const run = driftBetween(0, minute);
  const carryX = -(PLACE[0] - plan.ref[0]) + DRIFT[0] * run;
  const carryZ = PLACE[1] - plan.ref[1] + DRIFT[2] * run;
  let marked = 0;
  for (let i = 0; i < plan.count; i++) {
    const o = i * MASS_FLOATS;
    const d = plan.data;
    const age = (minute - d[o + 3]) * 60;
    if (age < 0 || age >= d[o + 11] || d[o + 30] >= CLEARS) continue;
    const jet = d[o + 6] * (1 - Math.exp(-age / d[o + 20]));
    const grow = 1 - Math.exp(-age / d[o + 21]);
    const x = d[o] + carryX + d[o + 4] * jet + d[o + 16] * grow;
    const z = d[o + 2] + carryZ + d[o + 5] * jet + d[o + 18] * grow;
    // (Its own half length is part of how near it stands.)
    const reach = radius + d[o + 9];
    if (points.some((p) => Math.hypot(p[0] - x, p[1] - z) < reach)) {
      d[o + 30] += CLEARS;
      marked++;
    }
  }
  return marked;
}

/** The air's way, a little off it by a draw. */
export function windAxis(r: number): [number, number] {
  const a = (r - 0.5) * 0.42;
  const c = Math.cos(a);
  const s = Math.sin(a);
  return [DRIFT[0] * c - DRIFT[2] * s, DRIFT[0] * s + DRIFT[2] * c];
}

/**
 * A gun's smoke as the schedule's lone guns have it (`smokePlan.ts`): the
 * jet, the flash at its root ("as now in beat 4": the very forms), and the
 * billow the jet leaves, which here goes into the bank between the two
 * ships. `big`: 1 a long gun, more for the forecastle's carronade.
 */
export function gunMasses(
  at: readonly [number, number, number],
  dir: readonly [number, number],
  minute: number,
  rng: () => number,
  big = 1,
): PlanMass[] {
  const reach = (9 + rng() * 5) * big ** 0.6;
  const tJet = 0.15 + rng() * 0.06;
  const out: PlanMass[] = [
    {
      x: at[0],
      y: at[1],
      z: at[2],
      minute,
      dir,
      jet: reach / 2,
      rise: 0.3,
      len0: 0.25,
      len: reach / 2,
      stretch: 0,
      life: 4.5 + rng() * 3.5,
      h0: 0.2,
      h: (1.3 + rng() * 0.5) * big ** 0.5,
      cross: 0.28,
      floor: 1,
      off: [0, 0, 0],
      tJet,
      tGrow: tJet,
      tRise: 6,
      kind: JET,
      axis: dir,
      lean: 0,
      tail: 0,
    },
    {
      x: at[0],
      y: at[1],
      z: at[2],
      minute,
      dir,
      jet: 0,
      rise: 0,
      len0: 0.45 * big ** 0.5,
      len: (1.4 + rng() * 0.6) * big ** 0.5,
      stretch: 0,
      life: 0.22 + rng() * 0.08,
      h0: 0,
      h: 0,
      cross: 1,
      floor: 0,
      off: [0, 0, 0],
      tJet: 1,
      tGrow: 1,
      tRise: 1,
      kind: FLASH,
      axis: dir,
      lean: 0,
      tail: 0,
    },
  ];
  // The billow at the jet's end: larger than the port in two or three
  // seconds, a little over its port. It lives half a minute and thins
  // away into the bank (the bank's own masses carry the standing smoke:
  // fewer, larger cards, which is what the frame's time can afford).
  const h = (2.2 + rng() * 1.2) * big ** 0.5 * (0.8 + 0.1 * at[1]);
  out.push({
    x: at[0],
    y: at[1],
    z: at[2],
    minute: minute + 0.12 / 60,
    dir,
    jet: reach * (0.85 + rng() * 0.2),
    rise: h * (0.5 + 0.6 * rng()),
    len0: 0.3,
    len: h * (1.3 + rng() * 0.9),
    stretch: 0.16,
    life: 22 + rng() * 26,
    h0: 0.3,
    h,
    cross: 0.8,
    floor: 0.35,
    off: [(rng() - 0.5) * 1.2, (rng() - 0.3) * 0.8, (rng() - 0.5) * 1.2],
    tJet: 0.45,
    tGrow: 1.5 + rng() * 0.8,
    tRise: 6 + rng() * 4,
    kind: MASS,
    axis: windAxis(rng()),
    lean: 0.08 + rng() * 0.15,
    tail: 0.05 + rng() * 0.2,
    thin: 1,
  });
  return out;
}

/**
 * A mass of a bank: large, standing about the hulls up to the lower yards,
 * its foot lifted off the water (`smokePlan.ts`, the bank's own form).
 */
export function bankMass(
  at: readonly [number, number, number],
  dir: readonly [number, number],
  minute: number,
  rng: () => number,
  size = 1,
  life = 1500,
  /** The seconds it takes to swell (a bank that fills a gap grows over half a minute). */
  grow = 5,
): PlanMass {
  const thrown = (8 + rng() * 10) * (0.6 + 0.4 * size);
  const h = (5.5 + 3 * rng()) * size ** 0.6;
  const lift = 1.2 + rng() * 3.5;
  return {
    x: at[0],
    y: at[1],
    z: at[2],
    minute,
    dir,
    jet: thrown,
    rise: 0,
    len0: 0.4,
    len: (6 + 4 * rng()) * size,
    stretch: 0.2,
    life: life * (0.85 + rng() * 0.3),
    h0: 0.3,
    h,
    cross: 0.5,
    floor: Math.max(0.15, 0.45 - 0.014 * thrown),
    off: [(rng() - 0.5) * 3, h + lift - at[1], (rng() - 0.5) * 3],
    tJet: 2.4,
    tGrow: grow * (1 + 0.6 * rng()),
    tRise: 100,
    kind: MASS,
    axis: windAxis(rng()),
    lean: 0.08 + rng() * 0.2,
    tail: 0.35 + rng() * 0.55,
    settle: h * (0.12 + 0.12 * rng()),
    tSettle: 300 + rng() * 200,
    thin: 0.25,
  };
}

const RAY = new Raycaster();
const ORIGIN = new Vector3();
const DIR = new Vector3();
const INVERSE = new Matrix4();
const HITS: Intersection[] = [];

/**
 * The first surface of a built ship along a ray of her own space (her
 * paint and her cloth, not her lines): the point and the surface's normal
 * turned back toward the ray's start, both her own space; null where the
 * ray misses her. Used once, as the layers are built.
 */
export function castAt(
  ship: FireShip,
  from: V3,
  dir: V3,
  far = 80,
): { point: V3; normal: V3 } | null {
  return whole(castAtSteps(ship, from, dir, far));
}

/** A step of a cast tests this many of a mesh's indices (three triangles' worth a nine). */
const CAST_CHUNK = 3 * 8192;

/**
 * `castAt` in steps (`../../slices.ts`; session 103): each mesh's
 * triangles tested a stretch at a time (the mesh's draw range, which
 * three's raycast keeps to), in their own order, so the nearest hit found
 * is the same one.
 */
export function* castAtSteps(
  ship: FireShip,
  from: V3,
  dir: V3,
  far = 80,
): Steps<{ point: V3; normal: V3 } | null> {
  const root = ship.object;
  root.updateWorldMatrix(true, false);
  ORIGIN.set(from[0], from[1], from[2]).applyMatrix4(root.matrixWorld);
  DIR.set(dir[0], dir[1], dir[2]).transformDirection(root.matrixWorld);
  RAY.set(ORIGIN, DIR);
  RAY.near = 0;
  RAY.far = far;
  let best: Intersection | null = null;
  for (const child of root.children) {
    const mesh = child as Mesh;
    // The lines' mesh is drawn after the surfaces (`ship.ts`): not a surface.
    if (!mesh.isMesh || mesh.renderOrder !== 0) continue;
    mesh.updateWorldMatrix(false, false);
    const g = mesh.geometry;
    const count = g.index ? g.index.count : g.attributes.position.count;
    const { start, count: drawn } = g.drawRange;
    for (let at = 0; at < count; at += CAST_CHUNK) {
      // The ray laid anew: the steps of another cast may not come between,
      // but a frame's own work may.
      RAY.set(ORIGIN, DIR);
      RAY.near = 0;
      RAY.far = far;
      g.setDrawRange(at, CAST_CHUNK);
      HITS.length = 0;
      mesh.raycast(RAY, HITS);
      g.setDrawRange(start, drawn);
      for (const h of HITS) if (!best || h.distance < best.distance) best = h;
      yield "fire: a cast";
      ORIGIN.set(from[0], from[1], from[2]).applyMatrix4(root.matrixWorld);
      DIR.set(dir[0], dir[1], dir[2]).transformDirection(root.matrixWorld);
    }
  }
  if (!best) return null;
  INVERSE.copy(root.matrixWorld).invert();
  const p = best.point.clone().applyMatrix4(INVERSE);
  let n: V3 = [-dir[0], -dir[1], -dir[2]];
  if (best.face) {
    const f = best.face.normal;
    // The ships' meshes stand in her own space unturned: the face's normal is hers.
    n = [f.x, f.y, f.z];
    if (n[0] * dir[0] + n[1] * dir[1] + n[2] * dir[2] > 0)
      n = [-n[0], -n[1], -n[2]];
  }
  return { point: [p.x, p.y, p.z], normal: n };
}
