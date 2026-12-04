import { sheerY } from "@/components/ship/geometry/sheer";
import type { ShipSpec } from "@/components/ship/types";
import { forkRng } from "@/lib/random";
import { HullModel } from "@/scenes/03-fleets/look/form";
import type { V3 } from "@/scenes/03-fleets/look/math";
import type { LookType } from "@/scenes/03-fleets/look/types";
import type { Colour, MeshBuilder, ShipParts } from "../builders";
import type { VictoryState } from "../victory";

/**
 * What every part of the hull is built from: the type, scene 3's form of
 * the hull (scene 1's elevation given its breadths) and the levels the
 * parts must agree on (the decks, the bulwarks' inner faces, the channels).
 */

export type Side = 1 | -1;
export const SIDES: readonly Side[] = [1, -1];
export type P2 = readonly [number, number];

/** The bulwark's thickness, m. */
export const WALL = 0.35;
/** How far the channels stand out from the side, m (scene 3's). */
export const CHANNEL_OUT = 0.85;
/**
 * The channels lie flat at their spec's height, as scene 3's hull and rig
 * have them (the shrouds' feet are the rig's). Scene 1's elevation lets
 * them follow the sheer along the top of the upper band, which is where
 * the Victory's own were; turning this on moves the boards, the deadeyes
 * and the chains there (the rig's feet must then follow: `shroudFeet`
 * in sides.ts gives them).
 */
export const CHANNELS_ON_SHEER = false;

export interface Kit {
  parts: ShipParts;
  type: LookType;
  state: VictoryState;
  spec: ShipSpec;
  h: HullModel;
  /** The sheer rail: the top of the side without the raised decks' bulwarks. */
  base: (x: number) => number;
  /**
   * The side's half-breadth with the section's corners eased, so what is
   * laid on the side (lids, lines) never dips under the surface's facets.
   */
  hb: (x: number, y: number) => number;
  /** A point of the side, `out` metres proud of it. */
  pt: (x: number, y: number, side: Side, out?: number) => V3;
  /** The side's outward normal. */
  nrm: (x: number, y: number, side: Side) => V3;
  /** The deck's level at x (scene 3's: the rail less the bulwark). */
  deckY: (x: number) => number;
  /** The bulwark's inner face at (x, y): its distance from the middle line. */
  inner: (x: number, y: number) => number;
  /**
   * The channels' level at x. Flat, as scene 3's rig sets the shrouds'
   * feet (`ch.y`); scene 1's elevation lets them follow the sheer.
   */
  channelY: (y: number, x: number) => number;
  rng: (part: string) => () => number;
}

export function makeKit(
  parts: ShipParts,
  type: LookType,
  state: VictoryState,
): Kit {
  const spec = type.spec;
  const h = new HullModel(spec, type.form);
  const { hull } = spec;
  const base = (x: number): number => sheerY(hull.rail, hull.sheer, x);
  const eased = (y: number): number =>
    (h.tumble(y - 0.3) + 2 * h.tumble(y) + h.tumble(y + 0.3)) /
    (4 * h.tumble(y));
  const hb = (x: number, y: number): number => h.hb(x, y) * eased(y);
  const nrm = (x: number, y: number, side: Side): V3 => {
    const e = 0.08;
    const dx = (hb(x + e, y) - hb(x - e, y)) / (2 * e);
    const dy = (hb(x, y + e) - hb(x, y - e)) / (2 * e);
    return unit3([-dx, -dy, side]);
  };
  return {
    parts,
    type,
    state,
    spec,
    h,
    base,
    hb,
    pt: (x, y, side, out = 0) => [x, y, side * (hb(x, y) + out)],
    nrm,
    deckY: (x) => h.rail(x) - type.form.bulwark,
    inner: (x, y) => Math.max(0.4, hb(x, y) - WALL),
    channelY: (y, x) =>
      CHANNELS_ON_SHEER
        ? sheerY(
            {
              y,
              riseAft: (spec.wales[0]?.line ?? hull.rail).riseAft,
              riseFwd: (spec.wales[0]?.line ?? hull.rail).riseFwd,
            },
            hull.sheer,
            x,
          )
        : y,
    rng: (part) => forkRng(spec.seed, `expects-hull-${part}`),
  };
}

// ---- Small vector helpers ---------------------------------------------------

export const lerp = (a: number, b: number, t: number): number =>
  a + (b - a) * t;
export const add = (a: V3, b: V3): V3 => [
  a[0] + b[0],
  a[1] + b[1],
  a[2] + b[2],
];
export const sub = (a: V3, b: V3): V3 => [
  a[0] - b[0],
  a[1] - b[1],
  a[2] - b[2],
];
export const mul = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];
export const mix3 = (a: V3, b: V3, t: number): V3 => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
];
export const cross3 = (a: V3, b: V3): V3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
export const unit3 = (a: V3): V3 => {
  const l = Math.hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};

/** Evenly spaced values from a to b, about `step` apart, both ends in. */
export function along(a: number, b: number, step: number): number[] {
  const n = Math.max(1, Math.ceil(Math.abs(b - a) / step));
  return Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);
}

/** A quadratic curve's points (scene 1's `quadTo`). */
export function quadPts(p0: P2, c: P2, p1: P2, n = 8, skipFirst = false): P2[] {
  const out: P2[] = [];
  for (let i = skipFirst ? 1 : 0; i <= n; i++) {
    const t = i / n;
    const u = 1 - t;
    out.push([
      u * u * p0[0] + 2 * u * t * c[0] + t * t * p1[0],
      u * u * p0[1] + 2 * u * t * c[1] + t * t * p1[1],
    ]);
  }
  return out;
}

/** A cubic curve's points (scene 1's `cubicTo`). */
export function cubicPts(
  p0: P2,
  c1: P2,
  c2: P2,
  p1: P2,
  n = 12,
  skipFirst = false,
): P2[] {
  const out: P2[] = [];
  for (let i = skipFirst ? 1 : 0; i <= n; i++) {
    const t = i / n;
    const u = 1 - t;
    out.push([
      u * u * u * p0[0] +
        3 * u * u * t * c1[0] +
        3 * u * t * t * c2[0] +
        t * t * t * p1[0],
      u * u * u * p0[1] +
        3 * u * u * t * c1[1] +
        3 * u * t * t * c2[1] +
        t * t * t * p1[1],
    ]);
  }
  return out;
}

/** A circle's points in the elevation. */
export function circlePts(c: P2, r: number, n = 12): P2[] {
  return Array.from({ length: n }, (_, i): P2 => {
    const a = (i / n) * Math.PI * 2;
    return [c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r];
  });
}

// ---- Shapes -------------------------------------------------------------------

/**
 * A flat face through any simple polygon (convex or not), one colour: ears
 * are clipped in the plane's own two axes.
 */
export function fillPoly(
  mesh: MeshBuilder,
  pts: readonly V3[],
  normal: V3,
  colour: Colour,
): void {
  if (pts.length < 3) return;
  const ax = Math.abs(normal[0]);
  const ay = Math.abs(normal[1]);
  const az = Math.abs(normal[2]);
  const [u, v] = ax >= ay && ax >= az ? [1, 2] : ay >= az ? [0, 2] : [0, 1];
  const P = pts.map((p): P2 => [p[u], p[v]]);
  let area = 0;
  for (let i = 0; i < P.length; i++) {
    const j = (i + 1) % P.length;
    area += P[i][0] * P[j][1] - P[j][0] * P[i][1];
  }
  const idx = pts.map((_, i) => i);
  if (area < 0) idx.reverse();
  const ids = pts.map((p) => mesh.v(p, normal, colour));
  const turn = (a: P2, b: P2, c: P2): number =>
    (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  let guard = 0;
  while (idx.length > 3 && guard++ < 4000) {
    let cut = false;
    for (let k = 0; k < idx.length; k++) {
      const a = idx[(k + idx.length - 1) % idx.length];
      const b = idx[k];
      const c = idx[(k + 1) % idx.length];
      if (turn(P[a], P[b], P[c]) <= 1e-10) continue;
      let holds = false;
      for (const m of idx) {
        if (m === a || m === b || m === c) continue;
        if (
          turn(P[a], P[b], P[m]) >= 0 &&
          turn(P[b], P[c], P[m]) >= 0 &&
          turn(P[c], P[a], P[m]) >= 0
        ) {
          holds = true;
          break;
        }
      }
      if (holds) continue;
      mesh.tri(ids[a], ids[b], ids[c]);
      idx.splice(k, 1);
      cut = true;
      break;
    }
    // A degenerate corner: drop it and go on.
    if (!cut) idx.splice(0, 1);
  }
  if (idx.length === 3) mesh.tri(ids[idx[0]], ids[idx[1]], ids[idx[2]]);
}

/**
 * A shape of the elevation given a thickness across the ship: its outline
 * (x, y) stands from z0 to z1, with both faces and its rim.
 */
export function slab(
  mesh: MeshBuilder,
  outline: readonly P2[],
  z0: number,
  z1: number,
  colour: Colour,
  rim: Colour = colour,
): void {
  fillPoly(
    mesh,
    outline.map(([x, y]): V3 => [x, y, z0]),
    [0, 0, z0 < z1 ? -1 : 1],
    colour,
  );
  fillPoly(
    mesh,
    outline.map(([x, y]): V3 => [x, y, z1]),
    [0, 0, z0 < z1 ? 1 : -1],
    colour,
  );
  let area = 0;
  for (let i = 0; i < outline.length; i++) {
    const j = (i + 1) % outline.length;
    area += outline[i][0] * outline[j][1] - outline[j][0] * outline[i][1];
  }
  const s = area >= 0 ? 1 : -1;
  for (let i = 0; i < outline.length; i++) {
    const a = outline[i];
    const b = outline[(i + 1) % outline.length];
    const n = unit3([(b[1] - a[1]) * s, -(b[0] - a[0]) * s, 0]);
    mesh.face(
      [
        [a[0], a[1], z0],
        [b[0], b[1], z0],
        [b[0], b[1], z1],
        [a[0], a[1], z1],
      ],
      rim,
      { normal: n },
    );
  }
}

/** A band of faces between two runs of points of one length, lit as a smooth surface. */
export function ribbon(
  mesh: MeshBuilder,
  a: readonly V3[],
  b: readonly V3[],
  colour: Colour,
): void {
  if (a.length < 2 || a.length !== b.length) return;
  mesh.grid(a.length - 1, 1, (i, j) => (j === 0 ? a[i] : b[i]), colour);
}

/** A flat disc about `c`, facing `normal`. */
export function disc(
  mesh: MeshBuilder,
  c: V3,
  normal: V3,
  r: number,
  colour: Colour,
  sides = 10,
): void {
  const n = unit3(normal);
  const ref: V3 = Math.abs(n[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
  const u = unit3(cross3(n, ref));
  const w = cross3(n, u);
  const pts: V3[] = [];
  for (let k = 0; k < sides; k++) {
    const t = (k / sides) * Math.PI * 2;
    pts.push(add(c, add(mul(u, Math.cos(t) * r), mul(w, Math.sin(t) * r))));
  }
  mesh.face(pts, colour, { normal: n });
}

/** A round bar through points (a rail, an anchor's arm). */
export function bar(
  mesh: MeshBuilder,
  pts: readonly V3[],
  r: number,
  colour: Colour,
  sides = 6,
): void {
  for (let i = 1; i < pts.length; i++)
    mesh.tube(pts[i - 1], pts[i], r, r, colour, sides);
}
