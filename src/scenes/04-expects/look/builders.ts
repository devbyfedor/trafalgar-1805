import {
  BufferAttribute,
  BufferGeometry,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
} from "three";
import type { V3 } from "@/scenes/03-fleets/look/math";
import { type Steps, whole } from "../slices";
import type { DamageRecord } from "./damage";

/**
 * Builders of scene 4's painted geometry (docs/decisions.md, "Scene 4,
 * stage A: A2 part 1"): a ship is a few large meshes of flat-coloured
 * faces, lit and toned on the GPU (`paint.ts`), and one set of lines for
 * her rigging and the drawn detail (seams, strakes, bolt ropes). Everything
 * is built once, in ship space, from the project's ship geometry; nothing
 * is allocated per frame.
 *
 * A vertex carries its place, its normal, its pigment (an sRGB colour, as
 * the specs give them), the kind of surface it belongs to and, for cloth,
 * how it moves on the idle clock: `wave` is the largest displacement (ship
 * space, m), `phase` its place in the cycle (a flag's phase grows along its
 * fly, so the wave travels) and `rate` the cycle's speed (radians a
 * second).
 */

export const Kind = {
  /** Paint, wood, iron: lit from outside. */
  Solid: 0,
  /** Canvas: lit from either side, glowing a little against the sun. */
  Cloth: 1,
  /** Bunting: as cloth, thinner. */
  Flag: 2,
} as const;
export type Kind = (typeof Kind)[keyof typeof Kind];

/** An sRGB colour: `#rrggbb` or three 0..255 numbers. */
export type Colour = string | readonly [number, number, number];

export interface VertexOpts {
  kind?: Kind;
  wave?: V3;
  phase?: number;
  rate?: number;
  /** A place in the ship's atlas (`paint.ts`, the mapped material), 0..1. */
  uv?: readonly [number, number];
}

const hexCache = new Map<string, readonly [number, number, number]>();

export function rgbOf(c: Colour): readonly [number, number, number] {
  if (typeof c !== "string") return c;
  let hit = hexCache.get(c);
  if (!hit) {
    const n = Number.parseInt(c.slice(1), 16);
    hit = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
    hexCache.set(c, hit);
  }
  return hit;
}

/** A colour between two, sRGB (for a pigment's drawn variations, not for light). */
export function mixColour(a: Colour, b: Colour, t: number): Colour {
  const x = rgbOf(a);
  const y = rgbOf(b);
  return [
    x[0] + (y[0] - x[0]) * t,
    x[1] + (y[1] - x[1]) * t,
    x[2] + (y[2] - x[2]) * t,
  ];
}

const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a: V3, b: V3): V3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const unit = (a: V3): V3 => {
  const l = Math.hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};

/**
 * What a part built while it is set belongs to, for the Victory's damage
 * (`damage.ts`): the piece that moves it (0: she stands), and how far its
 * cloth folds as it falls (an offset at full fold, ship space, from the
 * point's own place). `cut`: a line that parts when its piece goes (it
 * fades out, `damage.ts`).
 */
export interface DamageTag {
  piece: number;
  fold?: (p: V3) => V3;
  cut?: boolean;
}

export interface GridOpts extends VertexOpts {
  /**
   * The colour is asked per cell, (i, j) the cell's lower corner, and each
   * cell has its own corners, so two cells of different colours meet in a
   * crisp edge. Otherwise the colour is asked per point and shared.
   */
  perCell?: boolean;
  /** Each cell lit as a flat facet, not as a part of a smooth surface. */
  flat?: boolean;
  /** The idle motion per point (overrides `wave`, `phase`). */
  motionAt?: (i: number, j: number) => { wave: V3; phase: number } | null;
  /** The atlas place per point. */
  uvAt?: (i: number, j: number) => readonly [number, number];
  /** Cells left out (a port cut in a side, a hole in a sail). */
  skip?: (i: number, j: number) => boolean;
}

export class MeshBuilder {
  private pos: number[] = [];
  private nor: number[] = [];
  private col: number[] = [];
  private wav: number[] = [];
  private mot: number[] = [];
  private uvs: number[] = [];
  private idx: number[] = [];
  private n = 0;
  private pieces = 0;
  /** The damage's stream (piece, fold x, y, z a vertex), once `withDamage` is called. */
  private dmg: number[] | null = null;
  /** What the vertices added now belong to (`DamageTag`); none: she stands. */
  tag: DamageTag | null = null;

  get vertices(): number {
    return this.n;
  }
  get triangles(): number {
    return this.idx.length / 3;
  }

  /** Carries the damage's stream (`aDamage`): the Victory built with her damage. */
  withDamage(): void {
    if (!this.dmg) this.dmg = new Array(this.n * 4).fill(0);
  }

  /**
   * Gives the vertices not yet tagged to a piece where `pieceOf` names one
   * (rigid: no fold): what stands above her mizzen topmast's break.
   */
  classify(pieceOf: (p: V3) => number): void {
    const d = this.dmg;
    if (!d) return;
    for (let i = 0; i < this.n; i++) {
      if (d[i * 4] !== 0) continue;
      const k = pieceOf([
        this.pos[i * 3],
        this.pos[i * 3 + 1],
        this.pos[i * 3 + 2],
      ]);
      if (k > 0) d[i * 4] = k;
    }
  }

  /** Adds a vertex; returns its index. */
  v(p: V3, normal: V3, colour: Colour, o: VertexOpts = {}): number {
    const c = rgbOf(colour);
    if (this.dmg) {
      const t = this.tag;
      const f = t?.fold ? t.fold(p) : null;
      this.dmg.push(t ? t.piece : 0, f ? f[0] : 0, f ? f[1] : 0, f ? f[2] : 0);
    }
    this.pos.push(p[0], p[1], p[2]);
    this.nor.push(normal[0], normal[1], normal[2]);
    this.col.push(c[0], c[1], c[2], o.kind ?? Kind.Solid);
    const w = o.wave;
    this.wav.push(w ? w[0] : 0, w ? w[1] : 0, w ? w[2] : 0);
    this.mot.push(o.phase ?? 0, o.rate ?? 0);
    this.uvs.push(o.uv ? o.uv[0] : 0, o.uv ? o.uv[1] : 0);
    return this.n++;
  }

  /**
   * A triangle of three vertices. Its winding is set by the vertices'
   * normals (their side is the front), so a caller never minds the order.
   */
  tri(a: number, b: number, c: number): void {
    const P = (i: number): V3 => [
      this.pos[i * 3],
      this.pos[i * 3 + 1],
      this.pos[i * 3 + 2],
    ];
    const g = cross(sub(P(b), P(a)), sub(P(c), P(a)));
    const s =
      g[0] * (this.nor[a * 3] + this.nor[b * 3] + this.nor[c * 3]) +
      g[1] * (this.nor[a * 3 + 1] + this.nor[b * 3 + 1] + this.nor[c * 3 + 1]) +
      g[2] * (this.nor[a * 3 + 2] + this.nor[b * 3 + 2] + this.nor[c * 3 + 2]);
    if (s >= 0) this.idx.push(a, b, c);
    else this.idx.push(a, c, b);
  }

  /**
   * A flat face through `pts` (a convex polygon, in order), one colour. Its
   * normal is the polygon's own unless given; `o.normal` also decides which
   * way a face seen edge-on is lit.
   */
  face(
    pts: readonly V3[],
    colour: Colour,
    o: VertexOpts & { normal?: V3 } = {},
  ): void {
    if (pts.length < 3) return;
    let n = o.normal;
    if (!n) {
      // Newell's method: sound for any planar polygon.
      let x = 0;
      let y = 0;
      let z = 0;
      for (let i = 0; i < pts.length; i++) {
        const a = pts[i];
        const b = pts[(i + 1) % pts.length];
        x += (a[1] - b[1]) * (a[2] + b[2]);
        y += (a[2] - b[2]) * (a[0] + b[0]);
        z += (a[0] - b[0]) * (a[1] + b[1]);
      }
      n = unit([x, y, z]);
    }
    const first = this.n;
    for (const p of pts) this.v(p, n, colour, o);
    for (let i = 1; i < pts.length - 1; i++)
      this.tri(first, first + i, first + i + 1);
  }

  /**
   * A surface over a grid of (nu + 1) × (nv + 1) points, `at(i, j)`. Its
   * normals follow the surface (`flat`: each cell its own facet).
   */
  grid(
    nu: number,
    nv: number,
    at: (i: number, j: number) => V3,
    colour: Colour | ((i: number, j: number) => Colour),
    o: GridOpts = {},
  ): void {
    whole(this.gridSteps(nu, nv, at, colour, o));
  }

  /** `grid` in steps (`../slices.ts`): a row of points, of normals or of cells a step. */
  *gridSteps(
    nu: number,
    nv: number,
    at: (i: number, j: number) => V3,
    colour: Colour | ((i: number, j: number) => Colour),
    o: GridOpts = {},
  ): Steps {
    const P: V3[][] = [];
    for (let i = 0; i <= nu; i++) {
      const row: V3[] = [];
      for (let j = 0; j <= nv; j++) row.push(at(i, j));
      P.push(row);
      yield "grid: points";
    }
    const N: V3[][] = [];
    for (let i = 0; i <= nu; i++) {
      const row: V3[] = [];
      for (let j = 0; j <= nv; j++) {
        const du = sub(P[Math.min(nu, i + 1)][j], P[Math.max(0, i - 1)][j]);
        const dv = sub(P[i][Math.min(nv, j + 1)], P[i][Math.max(0, j - 1)]);
        row.push(unit(cross(du, dv)));
      }
      N.push(row);
      yield "grid: normals";
    }
    const colourOf = (i: number, j: number): Colour =>
      typeof colour === "function" ? colour(i, j) : colour;
    // A cloth without a drawing on it is one piece, numbered in its uv
    // (1 to 250): the painting keeps a sail from casting its shadow on
    // itself by it (`paint.ts`, the cast shadows).
    const piece: readonly [number, number] | undefined =
      o.kind === Kind.Cloth && !o.uv && !o.uvAt
        ? [(this.pieces++ % 250) + 1, 0]
        : undefined;
    const optsAt = (i: number, j: number): VertexOpts => {
      const m = o.motionAt?.(i, j);
      return {
        kind: o.kind,
        wave: m ? m.wave : o.wave,
        phase: m ? m.phase : o.phase,
        rate: o.rate,
        uv: o.uvAt ? o.uvAt(i, j) : (o.uv ?? piece),
      };
    };
    if (!o.perCell && !o.flat) {
      const first = this.n;
      for (let i = 0; i <= nu; i++) {
        for (let j = 0; j <= nv; j++)
          this.v(P[i][j], N[i][j], colourOf(i, j), optsAt(i, j));
        yield "grid: vertices";
      }
      const id = (i: number, j: number) => first + i * (nv + 1) + j;
      for (let i = 0; i < nu; i++) {
        for (let j = 0; j < nv; j++) {
          if (o.skip?.(i, j)) continue;
          this.tri(id(i, j), id(i + 1, j), id(i + 1, j + 1));
          this.tri(id(i, j), id(i + 1, j + 1), id(i, j + 1));
        }
        yield "grid: triangles";
      }
      return;
    }
    for (let i = 0; i < nu; i++) {
      for (let j = 0; j < nv; j++) {
        if (o.skip?.(i, j)) continue;
        const c = colourOf(i, j);
        const corners: [number, number][] = [
          [i, j],
          [i + 1, j],
          [i + 1, j + 1],
          [i, j + 1],
        ];
        let facet: V3 | null = null;
        if (o.flat) {
          const [a, b, d] = [P[i][j], P[i + 1][j], P[i][j + 1]];
          facet = unit(cross(sub(b, a), sub(d, a)));
        }
        const ids = corners.map(([a, b]) =>
          this.v(P[a][b], facet ?? N[a][b], c, optsAt(a, b)),
        );
        this.tri(ids[0], ids[1], ids[2]);
        this.tri(ids[0], ids[2], ids[3]);
      }
      yield "grid: cells";
    }
  }

  /**
   * A round spar from a to b, its radii at each end, of `sides` flats lit
   * as a round; `caps` closes its ends.
   */
  tube(
    a: V3,
    b: V3,
    ra: number,
    rb: number,
    colour: Colour,
    sides = 8,
    caps = false,
    o: VertexOpts = {},
  ): void {
    const axis = unit(sub(b, a));
    const ref: V3 = Math.abs(axis[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
    const u = unit(cross(axis, ref));
    const w = cross(axis, u);
    const first = this.n;
    for (let k = 0; k <= sides; k++) {
      const t = (k / sides) * Math.PI * 2;
      const c = Math.cos(t);
      const s = Math.sin(t);
      const n: V3 = [
        u[0] * c + w[0] * s,
        u[1] * c + w[1] * s,
        u[2] * c + w[2] * s,
      ];
      this.v(
        [a[0] + n[0] * ra, a[1] + n[1] * ra, a[2] + n[2] * ra],
        n,
        colour,
        o,
      );
      this.v(
        [b[0] + n[0] * rb, b[1] + n[1] * rb, b[2] + n[2] * rb],
        n,
        colour,
        o,
      );
    }
    for (let k = 0; k < sides; k++) {
      const i = first + k * 2;
      this.tri(i, i + 2, i + 3);
      this.tri(i, i + 3, i + 1);
    }
    if (caps) {
      const ring = (p: V3, r: number, n: V3) => {
        const pts: V3[] = [];
        for (let k = 0; k < sides; k++) {
          const t = (k / sides) * Math.PI * 2;
          const c = Math.cos(t) * r;
          const s = Math.sin(t) * r;
          pts.push([
            p[0] + u[0] * c + w[0] * s,
            p[1] + u[1] * c + w[1] * s,
            p[2] + u[2] * c + w[2] * s,
          ]);
        }
        this.face(pts, colour, { ...o, normal: n });
      };
      ring(a, ra, [-axis[0], -axis[1], -axis[2]]);
      ring(b, rb, axis);
    }
  }

  /** A box: its centre, three half-axes (ship space vectors), one colour. */
  box(c: V3, ax: V3, ay: V3, az: V3, colour: Colour, o: VertexOpts = {}): void {
    const at = (sx: number, sy: number, sz: number): V3 => [
      c[0] + ax[0] * sx + ay[0] * sy + az[0] * sz,
      c[1] + ax[1] * sx + ay[1] * sy + az[1] * sz,
      c[2] + ax[2] * sx + ay[2] * sy + az[2] * sz,
    ];
    const quad = (s: readonly (readonly [number, number, number])[], n: V3) =>
      this.face(
        s.map(([x, y, z]) => at(x, y, z)),
        colour,
        { ...o, normal: unit(n) },
      );
    quad(
      [
        [1, -1, -1],
        [1, 1, -1],
        [1, 1, 1],
        [1, -1, 1],
      ],
      ax,
    );
    quad(
      [
        [-1, -1, -1],
        [-1, -1, 1],
        [-1, 1, 1],
        [-1, 1, -1],
      ],
      [-ax[0], -ax[1], -ax[2]],
    );
    quad(
      [
        [-1, 1, -1],
        [-1, 1, 1],
        [1, 1, 1],
        [1, 1, -1],
      ],
      ay,
    );
    quad(
      [
        [-1, -1, -1],
        [1, -1, -1],
        [1, -1, 1],
        [-1, -1, 1],
      ],
      [-ay[0], -ay[1], -ay[2]],
    );
    quad(
      [
        [-1, -1, 1],
        [1, -1, 1],
        [1, 1, 1],
        [-1, 1, 1],
      ],
      az,
    );
    quad(
      [
        [-1, -1, -1],
        [-1, 1, -1],
        [1, 1, -1],
        [1, -1, -1],
      ],
      [-az[0], -az[1], -az[2]],
    );
  }

  build(): BufferGeometry {
    return whole(this.buildSteps());
  }

  /** `build` in steps (`../slices.ts`): a stream a step. */
  *buildSteps(): Steps<BufferGeometry> {
    const g = new BufferGeometry();
    g.setAttribute(
      "position",
      new BufferAttribute(new Float32Array(this.pos), 3),
    );
    yield "mesh: position";
    g.setAttribute(
      "normal",
      new BufferAttribute(new Float32Array(this.nor), 3),
    );
    yield "mesh: normal";
    g.setAttribute("aColour", new BufferAttribute(new Uint8Array(this.col), 4));
    yield "mesh: colour";
    g.setAttribute("aWave", new BufferAttribute(new Float32Array(this.wav), 3));
    yield "mesh: wave";
    g.setAttribute(
      "aMotion",
      new BufferAttribute(new Float32Array(this.mot), 2),
    );
    g.setAttribute("uv", new BufferAttribute(new Float32Array(this.uvs), 2));
    yield "mesh: motion, uv";
    if (this.dmg) {
      g.setAttribute(
        "aDamage",
        new BufferAttribute(new Float32Array(this.dmg), 4),
      );
      yield "mesh: damage";
    }
    g.setIndex(
      new BufferAttribute(
        this.n > 65535 ? new Uint32Array(this.idx) : new Uint16Array(this.idx),
        1,
      ),
    );
    yield "mesh: index";
    g.computeBoundingSphere();
    if (g.boundingSphere) g.boundingSphere.radius += 3;
    yield "mesh: sphere";
    return g;
  }

  /** Bytes the built geometry holds on the GPU. */
  get bytes(): number {
    return (
      this.n * (12 + 12 + 4 + 12 + 8 + 8 + (this.dmg ? 16 : 0)) +
      this.idx.length * (this.n > 65535 ? 4 : 2)
    );
  }
}

/**
 * Lines: the rigging and the painting's drawn detail. A line has a true
 * width in metres; on screen it is never thinner than a pixel, and a line
 * thinner than that is drawn a pixel wide and fainter, as scene 1's hair
 * strokes are (`lines.ts`).
 */
export class LineBuilder {
  private a: number[] = [];
  private b: number[] = [];
  private style: number[] = [];
  private col: number[] = [];
  private wa: number[] = [];
  private wb: number[] = [];
  private sway: number[] = [];
  private n = 0;
  /** The damage's streams (piece and cut; each end's fold), once `withDamage` is called. */
  private dmg: number[] | null = null;
  private foldA: number[] = [];
  private foldB: number[] = [];
  /** What the segments added now belong to (`DamageTag`); none: she stands. */
  tag: DamageTag | null = null;

  get segments(): number {
    return this.n;
  }
  get triangles(): number {
    return this.n * 2;
  }
  get bytes(): number {
    return this.n * (12 + 12 + 8 + 4 + 12 + 12 + 8 + (this.dmg ? 32 : 0));
  }

  /** Carries the damage's streams: the Victory built with her damage. */
  withDamage(): void {
    if (this.dmg) return;
    this.dmg = new Array(this.n * 2).fill(0);
    this.foldA = new Array(this.n * 3).fill(0);
    this.foldB = new Array(this.n * 3).fill(0);
  }

  /**
   * Gives the segments not yet tagged to a piece where `pieceOf` names one
   * for either end (rigid): `cut` if it says so, as a rope from what stands
   * to what falls.
   */
  classify(
    pieceOf: (a: V3, b: V3) => { piece: number; cut: boolean } | null,
  ): void {
    const d = this.dmg;
    if (!d) return;
    for (let i = 0; i < this.n; i++) {
      if (d[i * 2] !== 0) continue;
      const k = pieceOf(
        [this.a[i * 3], this.a[i * 3 + 1], this.a[i * 3 + 2]],
        [this.b[i * 3], this.b[i * 3 + 1], this.b[i * 3 + 2]],
      );
      if (!k) continue;
      d[i * 2] = k.piece;
      d[i * 2 + 1] = k.cut ? 1 : 0;
    }
  }

  seg(a: V3, b: V3, width: number, colour: Colour, alpha = 1): void {
    if (this.dmg) {
      const t = this.tag;
      const fa = t?.fold ? t.fold(a) : null;
      const fb = t?.fold ? t.fold(b) : null;
      this.dmg.push(t ? t.piece : 0, t?.cut ? 1 : 0);
      this.foldA.push(fa ? fa[0] : 0, fa ? fa[1] : 0, fa ? fa[2] : 0);
      this.foldB.push(fb ? fb[0] : 0, fb ? fb[1] : 0, fb ? fb[2] : 0);
    }
    const c = rgbOf(colour);
    this.a.push(a[0], a[1], a[2]);
    this.b.push(b[0], b[1], b[2]);
    this.style.push(width, alpha);
    this.col.push(c[0], c[1], c[2], 255);
    this.wa.push(0, 0, 0);
    this.wb.push(0, 0, 0);
    this.sway.push(0, 0);
    this.n++;
  }

  /**
   * A segment that moves with a waving surface (a sail's seam): each end
   * its own `wave`, one `phase` and `rate`, as the surfaces' vertices have.
   */
  waving(
    a: V3,
    b: V3,
    width: number,
    colour: Colour,
    alpha: number,
    waveA: V3,
    waveB: V3,
    phase: number,
    rate: number,
  ): void {
    this.seg(a, b, width, colour, alpha);
    const i = this.n - 1;
    this.wa.splice(i * 3, 3, waveA[0], waveA[1], waveA[2]);
    this.wb.splice(i * 3, 3, waveB[0], waveB[1], waveB[2]);
    this.sway.splice(i * 2, 2, phase, rate);
  }

  /** A run of segments through points. */
  path(pts: readonly V3[], width: number, colour: Colour, alpha = 1): void {
    for (let i = 1; i < pts.length; i++)
      this.seg(pts[i - 1], pts[i], width, colour, alpha);
  }

  build(): InstancedBufferGeometry {
    return whole(this.buildSteps());
  }

  /** `build` in steps (`../slices.ts`). */
  *buildSteps(): Steps<InstancedBufferGeometry> {
    const g = new InstancedBufferGeometry();
    // (t along the segment, side across it).
    g.setAttribute(
      "position",
      new BufferAttribute(
        new Float32Array([0, -1, 0, 1, -1, 0, 0, 1, 0, 1, 1, 0]),
        3,
      ),
    );
    g.setIndex([0, 1, 2, 2, 1, 3]);
    g.setAttribute(
      "aA",
      new InstancedBufferAttribute(new Float32Array(this.a), 3),
    );
    yield "lines: a";
    g.setAttribute(
      "aB",
      new InstancedBufferAttribute(new Float32Array(this.b), 3),
    );
    yield "lines: b";
    g.setAttribute(
      "aStyle",
      new InstancedBufferAttribute(new Float32Array(this.style), 2),
    );
    g.setAttribute(
      "aColour",
      new InstancedBufferAttribute(new Uint8Array(this.col), 4, true),
    );
    yield "lines: style, colour";
    g.setAttribute(
      "aWaveA",
      new InstancedBufferAttribute(new Float32Array(this.wa), 3),
    );
    yield "lines: wave a";
    g.setAttribute(
      "aWaveB",
      new InstancedBufferAttribute(new Float32Array(this.wb), 3),
    );
    g.setAttribute(
      "aSway",
      new InstancedBufferAttribute(new Float32Array(this.sway), 2),
    );
    yield "lines: wave b, sway";
    if (this.dmg) {
      g.setAttribute(
        "aDmg",
        new InstancedBufferAttribute(new Float32Array(this.dmg), 2),
      );
      g.setAttribute(
        "aFoldA",
        new InstancedBufferAttribute(new Float32Array(this.foldA), 3),
      );
      yield "lines: damage, fold a";
      g.setAttribute(
        "aFoldB",
        new InstancedBufferAttribute(new Float32Array(this.foldB), 3),
      );
    }
    g.instanceCount = this.n;
    return g;
  }
}

/** A place in an atlas: (s, t), 0..1 from its left and its top, to the atlas's uv. */
export type AtlasPlace = (s: number, t: number) => readonly [number, number];

/**
 * A ship's atlas: what is better drawn than built (a flag's design, a
 * carved name), each drawing on its own patch of one canvas. A patch is
 * drawn at once, in canvas px, by the caller's own function.
 */
export class AtlasBuilder {
  readonly size: number;
  private canvas: HTMLCanvasElement | null = null;
  private ctx: CanvasRenderingContext2D | null = null;
  private x = 0;
  private y = 0;
  private shelf = 0;
  private count = 0;

  constructor(size = 2048) {
    this.size = size;
  }

  get used(): boolean {
    return this.count > 0;
  }
  /** The canvas, once anything was drawn on it. */
  get image(): HTMLCanvasElement | null {
    return this.canvas;
  }
  /** Bytes on the GPU with its mip levels. */
  get bytes(): number {
    return this.used ? Math.ceil((this.size * this.size * 4 * 4) / 3) : 0;
  }

  /**
   * Reserves w × h px (whole numbers) and draws on them: `draw` gets the
   * context moved to the patch's corner and clipped to it.
   */
  patch(
    w: number,
    h: number,
    draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
  ): AtlasPlace {
    const pad = 4;
    if (!this.canvas) {
      this.canvas = document.createElement("canvas");
      this.canvas.width = this.size;
      this.canvas.height = this.size;
      this.ctx = this.canvas.getContext("2d");
    }
    const ctx = this.ctx;
    if (!ctx) throw new Error("no 2d context for the atlas");
    if (this.x + w + pad > this.size) {
      this.x = 0;
      this.y += this.shelf + pad;
      this.shelf = 0;
    }
    if (this.y + h + pad > this.size || w + pad > this.size)
      throw new Error(`the atlas is full: ${w} × ${h} does not fit`);
    const x0 = this.x + pad / 2;
    const y0 = this.y + pad / 2;
    this.x += w + pad;
    this.shelf = Math.max(this.shelf, h);
    this.count++;
    ctx.save();
    ctx.translate(x0, y0);
    ctx.beginPath();
    ctx.rect(0, 0, w, h);
    ctx.clip();
    draw(ctx, w, h);
    ctx.restore();
    const size = this.size;
    // The texture is laid with the canvas's top at v = 1 (three's flipY).
    return (s, t) => [(x0 + s * w) / size, 1 - (y0 + t * h) / size];
  }
}

/**
 * What a ship is built into: opaque paint, cloth, what takes its colour
 * from the atlas (flags), and lines.
 */
export interface ShipParts {
  solid: MeshBuilder;
  cloth: MeshBuilder;
  mapped: MeshBuilder;
  atlas: AtlasBuilder;
  lines: LineBuilder;
  /** What this ship's build is asked for beyond her type and state (`ship.ts`). */
  build: BuildOptions;
  /** Her damage as built (`damage.ts`): the Victory's with `ShipState.damage`, else none. */
  damage: DamageRecord | null;
}

/**
 * What a ship's build is asked for beyond her type and her state (A2 part
 * 2a, the near ships): scene 3's types carry their type's name and figure,
 * and the Victory and the Téméraire share one type.
 */
export interface BuildOptions {
  /** Her own name on her counter; none: her type's spec's (the Victory's own for her type). */
  name?: string;
  /**
   * Her own figurehead; none: her type's, and for the British three-decker,
   * the Victory's type, her crowned arms held by two cupids.
   */
  figure?: { kind?: "figure" | "group" | "lion" | "arms" | "billet" | "none" };
  /**
   * With her moment's ports open, the side whose lids are open and guns run
   * out (1 starboard, -1 larboard): the side toward the enemy. None: both.
   */
  openSide?: 1 | -1;
  /**
   * "light": a cheaper build for a ship far enough off that her small parts
   * do not show (beyond about 150 m from the eye): no strakes, ratlines,
   * reef points or seams' second face, coarser grids. "full" by default.
   */
  detail?: "full" | "light";
  /**
   * Her flags' atlas, texels a side (1024 by default): a ship with few and
   * small flags (an allied ship's ensign, flag and pendant) fits in 512, a
   * quarter of the memory (A2 part 2a).
   */
  atlas?: number;
}

export function makeParts(build: BuildOptions = {}): ShipParts {
  return {
    solid: new MeshBuilder(),
    cloth: new MeshBuilder(),
    mapped: new MeshBuilder(),
    atlas: new AtlasBuilder(build.atlas ?? 1024),
    lines: new LineBuilder(),
    build,
    damage: null,
  };
}
