import type { V3 } from "@/scenes/03-fleets/look/math";
import {
  type Colour,
  type LineBuilder,
  type MeshBuilder,
  mixColour,
} from "../builders";

/**
 * A person of the quarterdeck's close-up (A2 part 3), the project's own
 * drawing: a jointed figure of a given height and build, dressed and posed,
 * made of a few simple painted forms (round limbs, a lofted trunk, the
 * coat's skirts, a head, a hat). People in a scene, not portraits: no face
 * is drawn, a man is known by his height, his dress and how he stands.
 *
 * One figure, two ways of drawing it (`FigureWay`, the lab's `?people=`):
 *
 * - "built": the forms stand in the ship's own meshes as they are, lit by
 *   the painting's sun in its steps and casting their shadows on the deck
 *   and on one another;
 * - "flat": the same forms pressed onto an upright sheet turned to the
 *   eye, as a painted cut-out, each facet in one of two flat tones laid by
 *   hand (its pigment where the form turns to the sun, a darker one where
 *   it turns away), as scene 1's figures of a ship are drawn: no light of
 *   its own, a silhouette and its shade.
 *
 * Nothing here is taken from a painting, a photograph or a model: the
 * proportions are a drawing manual's (a figure seven and a half heads
 * high), the dress is the research's (docs/history-notes.md, "The
 * quarterdeck").
 */

export type FigureWay = "built" | "flat";

const RAD = Math.PI / 180;

// ---- Small vectors ------------------------------------------------------------

const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mul = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];
const dot = (a: V3, b: V3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: V3, b: V3): V3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const unit = (a: V3): V3 => {
  const l = Math.hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
/** a + b·s + c·t. */
const span = (a: V3, b: V3, s: number, c: V3, t: number): V3 => [
  a[0] + b[0] * s + c[0] * t,
  a[1] + b[1] * s + c[1] * t,
  a[2] + b[2] * s + c[2] * t,
];
/** `v` turned about the unit axis `k` by `deg`. */
function turn(v: V3, k: V3, deg: number): V3 {
  const c = Math.cos(deg * RAD);
  const s = Math.sin(deg * RAD);
  const kv = cross(k, v);
  const kd = dot(k, v) * (1 - c);
  return [
    v[0] * c + kv[0] * s + k[0] * kd,
    v[1] * c + kv[1] * s + k[1] * kd,
    v[2] * c + kv[2] * s + k[2] * kd,
  ];
}

// ---- Where the forms go ---------------------------------------------------------

/**
 * Where a figure's forms are laid: as they are (built), or pressed onto a
 * sheet turned to the eye and toned by hand (flat).
 */
export interface FigureSink {
  quad(
    p: readonly [V3, V3, V3, V3],
    n: readonly [V3, V3, V3, V3],
    c: Colour,
    /** The way the form faces round at this cell, the same down its whole length (a flat figure's tone is laid by it). */
    face?: V3,
  ): void;
  /** A stroke laid on a form; `n`: the way the form faces there (a flat figure leaves out what faces from the eye). */
  line(a: V3, b: V3, width: number, c: Colour, alpha?: number, n?: V3): void;
}

/** The forms as they stand, lit by the painting. */
export function builtSink(mesh: MeshBuilder, lines: LineBuilder): FigureSink {
  return {
    quad(p, n, c) {
      const i = mesh.v(p[0], n[0], c);
      const j = mesh.v(p[1], n[1], c);
      const k = mesh.v(p[2], n[2], c);
      const l = mesh.v(p[3], n[3], c);
      mesh.tri(i, j, k);
      mesh.tri(i, k, l);
    },
    line(a, b, width, c, alpha = 1) {
      lines.seg(a, b, width, c, alpha);
    },
  };
}

/** The pigment a flat figure's facet takes where it turns from the sun: a cool step darker. */
const SHADE: Colour = "#1d2230";

/**
 * The forms pressed onto an upright sheet through `foot` (the figure's
 * place on the deck), turned to the eye at `eye` (ship space); `sun`
 * points to the sun (ship space). What is nearer the eye stays in front by
 * a thirtieth of its true depth. Each facet is one flat tone.
 */
export function flatSink(
  mesh: MeshBuilder,
  lines: LineBuilder,
  foot: V3,
  eye: V3,
  sun: V3,
): FigureSink {
  const toEye = unit([eye[0] - foot[0], 0, eye[2] - foot[2]]);
  // The sheet takes the day's light whole, as a painted board turned to
  // the sun would (its own two tones are laid by hand below), and the
  // shadows of what stands over it.
  const view = unit([eye[0] - foot[0], eye[1] - foot[1] - 1, eye[2] - foot[2]]);
  const lit = unit(add(sun, mul(view, 0.6)));
  const flatSun = unit([sun[0], sun[1] * 0.35, sun[2]]);
  const press = (p: V3): V3 => {
    const d = dot(sub(p, foot), toEye);
    return add(p, mul(toEye, -d * (1 - 1 / 30)));
  };
  return {
    quad(p, n, c, face) {
      const mean = unit([
        n[0][0] + n[1][0] + n[2][0] + n[3][0],
        n[0][1] + n[1][1] + n[2][1] + n[3][1],
        n[0][2] + n[1][2] + n[2][2] + n[3][2],
      ]);
      // What faces away from the eye lies behind and is never seen. An
      // upright facet seen edge on is left out too: the open edge of a
      // coat's skirts, kept, hung beside a man as a hair line (of a round
      // limb it is a few millimetres of the outline). A facet that looks up
      // or down is kept a little past the turn.
      if (dot(mean, toEye) < (Math.abs(mean[1]) < 0.6 ? 0.2 : -0.25)) return;
      // The tone is laid by the way a form faces round the figure more than
      // by its slope, so the shade's edge runs down a limb in one line.
      const f = face ?? mean;
      const tone =
        dot(unit([f[0], f[1] * 0.35, f[2]]), flatSun) > 0.12
          ? c
          : mixColour(c, SHADE, 0.42);
      const ids = p.map((q) => mesh.v(press(q), lit, tone));
      mesh.tri(ids[0], ids[1], ids[2]);
      mesh.tri(ids[0], ids[2], ids[3]);
    },
    line(a, b, width, c, alpha = 1, n) {
      if (n && dot(n, toEye) < 0.08) return;
      lines.seg(
        add(press(a), mul(toEye, 0.012)),
        add(press(b), mul(toEye, 0.012)),
        width,
        c,
        alpha,
      );
    },
  };
}

// ---- Forms ------------------------------------------------------------------------

/** A round limb from a to b. */
export function limb(
  s: FigureSink,
  a: V3,
  b: V3,
  ra: number,
  rb: number,
  c: Colour,
  sides = 8,
  capB = false,
): void {
  const axis = unit(sub(b, a));
  const ref: V3 = Math.abs(axis[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
  const u = unit(cross(axis, ref));
  const w = cross(axis, u);
  const ring = (k: number): { n: V3; pa: V3; pb: V3 } => {
    const t = (k / sides) * Math.PI * 2;
    const n = span([0, 0, 0], u, Math.cos(t), w, Math.sin(t));
    return { n, pa: add(a, mul(n, ra)), pb: add(b, mul(n, rb)) };
  };
  for (let k = 0; k < sides; k++) {
    const p = ring(k);
    const q = ring(k + 1);
    s.quad([p.pa, q.pa, q.pb, p.pb], [p.n, q.n, q.n, p.n], c);
    if (capB) s.quad([b, p.pb, q.pb, b], [axis, axis, axis, axis], c);
  }
}

/** One section of a lofted form: an ellipse about `c` with half-axes `ax` (to the figure's left) and `az` (to its front). */
interface Section {
  c: V3;
  ax: V3;
  az: V3;
}

/**
 * A form lofted through sections, round each from angle `from` to `to`
 * (degrees; 0 the front, 90 the left, 180 the back). The colour is asked
 * per cell: `i` the section below it, `mid` the angle of its middle.
 */
function loft(
  s: FigureSink,
  sections: readonly Section[],
  colour: (i: number, mid: number) => Colour,
  from = 0,
  to = 360,
  sides = 12,
): void {
  const at = (i: number, k: number): V3 => {
    const t = (from + ((to - from) * k) / sides) * RAD;
    const q = sections[i];
    return span(q.c, q.ax, Math.sin(t), q.az, Math.cos(t));
  };
  const m = sections.length - 1;
  const nrm = (i: number, k: number): V3 => {
    const du = sub(at(Math.min(m, i + 1), k), at(Math.max(0, i - 1), k));
    const dv = sub(at(i, k + 1), at(i, k - 1));
    const n = unit(cross(du, dv));
    // Outward: away from the section's middle.
    return dot(n, sub(at(i, k), sections[i].c)) < 0 ? mul(n, -1) : n;
  };
  // The way each column faces, by the middle section's round alone: a flat
  // figure's shade keeps one edge down the whole form.
  const qm = sections[Math.floor(m / 2)];
  const lx = dot(qm.ax, qm.ax) || 1;
  const lz = dot(qm.az, qm.az) || 1;
  for (let i = 0; i < m; i++)
    for (let k = 0; k < sides; k++) {
      const mid = from + ((to - from) * (k + 0.5)) / sides;
      const face = unit(
        span(
          [0, 0, 0],
          qm.ax,
          Math.sin(mid * RAD) / lx,
          qm.az,
          Math.cos(mid * RAD) / lz,
        ),
      );
      s.quad(
        [at(i, k), at(i, k + 1), at(i + 1, k + 1), at(i + 1, k)],
        [nrm(i, k), nrm(i, k + 1), nrm(i + 1, k + 1), nrm(i + 1, k)],
        colour(i, mid),
        face,
      );
    }
}

/** A round or flattened ball about `c`, its half-axes `ax`, `ay`, `az`; the colour per cell by its middle's direction (unit, in the ball's own axes: left, up, front). */
function ball(
  s: FigureSink,
  c: V3,
  ax: V3,
  ay: V3,
  az: V3,
  colour: (d: V3) => Colour,
  nu = 10,
  nv = 6,
): void {
  const dir = (i: number, j: number): V3 => {
    const th = (i / nu) * Math.PI * 2;
    const ph = (j / nv) * Math.PI;
    return [
      Math.sin(ph) * Math.sin(th),
      Math.cos(ph),
      Math.sin(ph) * Math.cos(th),
    ];
  };
  const pt = (d: V3): V3 =>
    add(c, add(mul(ax, d[0]), add(mul(ay, d[1]), mul(az, d[2]))));
  const lx = Math.hypot(ax[0], ax[1], ax[2]) || 1;
  const ly = Math.hypot(ay[0], ay[1], ay[2]) || 1;
  const lz = Math.hypot(az[0], az[1], az[2]) || 1;
  const nrm = (d: V3): V3 =>
    unit(
      add(
        mul(ax, d[0] / (lx * lx)),
        add(mul(ay, d[1] / (ly * ly)), mul(az, d[2] / (lz * lz))),
      ),
    );
  for (let i = 0; i < nu; i++)
    for (let j = 0; j < nv; j++) {
      const a = dir(i, j);
      const b = dir(i + 1, j);
      const d = dir(i + 1, j + 1);
      const e = dir(i, j + 1);
      s.quad(
        [pt(a), pt(b), pt(d), pt(e)],
        [nrm(a), nrm(b), nrm(d), nrm(e)],
        colour(dir(i + 0.5, j + 0.5)),
      );
    }
}

/** A flat plate through four points, lit as facing `n`. */
function plate(
  s: FigureSink,
  p: readonly [V3, V3, V3, V3],
  n: V3,
  c: Colour,
): void {
  s.quad(p, [n, n, n, n], c);
}

// ---- The dress ----------------------------------------------------------------------

export interface Dress {
  /** A coat or jacket; none: shirt sleeves or stripped. */
  coat?: {
    colour: Colour;
    /** The front between the lapels: the waistcoat or the lapels' facing. */
    front?: Colour;
    cuffs?: Colour;
    /** "long": skirts to the knee, cut away in front; "short": a jacket to the hip. */
    skirts: "long" | "short";
    epaulettes?: number;
    /** Gold lace round the cuffs. */
    lace?: boolean;
    /** The four stars of Nelson's orders on the left breast. */
    stars?: boolean;
    /** A marine's white cross belts. */
    belts?: boolean;
  };
  /** Without a coat: the shirt's colour; "bare": stripped to the waist. */
  shirt?: Colour | "bare";
  legs: {
    kind: "breeches" | "trousers";
    colour: Colour;
    /** Below the knee, with breeches: stockings or gaiters. */
    lower?: Colour;
  };
  feet: Colour | "bare";
  hat?: {
    kind: "cocked" | "round" | "kerchief";
    colour: Colour;
    /** A green shade under a cocked hat's front (Nelson's). */
    shade?: boolean;
    band?: Colour;
    plume?: Colour;
  };
  hair: Colour;
  queue?: boolean;
  skin?: Colour;
  /** The right sleeve empty, looped to the coat's front (Nelson's). */
  emptyRight?: boolean;
  carry?: "musket" | "glass" | "staff";
}

/** Angles in degrees. */
export interface Pose {
  /** The trunk bent forward. */
  lean?: number;
  /** The shoulders turned from the hips (+ to the figure's left). */
  twist?: number;
  /** The head turned from the shoulders (+ left) and bowed (+ down). */
  head?: readonly [number, number];
  /** A leg: the thigh swung forward (+), the knee bent. */
  legL?: readonly [number, number];
  legR?: readonly [number, number];
  /** An arm: swung forward (+) or back, lifted out from the side, the elbow bent, the forearm brought across the body. */
  armL?: readonly [number, number, number, number?];
  armR?: readonly [number, number, number, number?];
}

export interface FigureSpec {
  /** The feet's middle on the deck, ship space. */
  foot: V3;
  /** Where he faces: 0 toward the bow, 90 to starboard, degrees. */
  face: number;
  /** His height to the crown of his head, m. */
  height: number;
  /** His breadth: 1 an average man. */
  build?: number;
  dress: Dress;
  pose?: Pose;
}

const SKIN: Colour = "#c99c7d";
const GOLD: Colour = "#c9a046";

/** Builds one figure into a sink. */
export function buildFigure(s: FigureSink, f: FigureSpec): void {
  const H = f.height;
  const b = f.build ?? 1;
  const d = f.dress;
  const p = f.pose ?? {};
  const skin = d.skin ?? SKIN;

  // His own axes in ship space: up, front (where he faces), left.
  const up: V3 = [0, 1, 0];
  const front0: V3 = [Math.cos(f.face * RAD), 0, Math.sin(f.face * RAD)];
  const left0 = cross(up, front0);

  // The legs: from the hips down; the lower foot stands on the deck.
  const thigh = 0.245 * H;
  const shin = 0.245 * H;
  const ankle = 0.04 * H;
  const hipW = 0.05 * H * b;
  const leg = (q: readonly [number, number] | undefined) => {
    const sw = (q?.[0] ?? 0) * RAD;
    const kn = (q?.[1] ?? 0) * RAD;
    return { sw, kn, reach: thigh * Math.cos(sw) + shin * Math.cos(sw - kn) };
  };
  const lL = leg(p.legL);
  const lR = leg(p.legR);
  const hipY = Math.max(lL.reach, lR.reach) + ankle;
  const pelvis = add(f.foot, [0, hipY, 0]);

  // The trunk: the spine leans; the shoulders turn from the hips.
  const lean = p.lean ?? 0;
  const spine = turn(up, left0, lean);
  const frontP = turn(front0, left0, lean);
  const tw = p.twist ?? 0;
  const frontS = turn(frontP, spine, tw);
  const leftS = turn(left0, spine, tw);
  const along = (v: number): V3 => add(pelvis, mul(spine, v * H));
  const blend = (v: number): { l: V3; fr: V3 } => {
    const t = Math.min(1, Math.max(0, (v - 0.02) / 0.26));
    return { l: turn(left0, spine, tw * t), fr: turn(frontP, spine, tw * t) };
  };
  const ringAt = (v: number, rx: number, rz: number): Section => {
    const a = blend(v);
    return { c: along(v), ax: mul(a.l, rx * H * b), az: mul(a.fr, rz * H * b) };
  };

  const coat = d.coat;
  const stripped = !coat && d.shirt === "bare";
  const body: Colour = coat
    ? coat.colour
    : stripped
      ? skin
      : ((d.shirt as Colour | undefined) ?? "#e6e0d0");
  const frontC: Colour = coat?.front ?? body;
  const trunk: Section[] = [
    ringAt(-0.025, 0.098, 0.068),
    ringAt(0.04, 0.094, 0.066),
    ringAt(0.1, 0.086, 0.062),
    ringAt(0.17, 0.098, 0.068),
    ringAt(0.235, 0.104, 0.072),
    ringAt(0.29, 0.102, 0.06),
    ringAt(0.325, 0.05, 0.042),
  ];
  const legsC = d.legs.colour;

  // The legs first (the coat's skirts hang over them).
  const side = (sgn: 1 | -1, q: { sw: number; kn: number }): void => {
    const hip = add(pelvis, mul(left0, sgn * hipW));
    const out = sgn * 0.035;
    const tdir = unit([
      front0[0] * Math.sin(q.sw) + left0[0] * out,
      -Math.cos(q.sw),
      front0[2] * Math.sin(q.sw) + left0[2] * out,
    ]);
    const knee = add(hip, mul(tdir, thigh));
    const s2 = q.sw - q.kn;
    const sdir: V3 = [
      front0[0] * Math.sin(s2),
      -Math.cos(s2),
      front0[2] * Math.sin(s2),
    ];
    const ank = add(knee, mul(sdir, shin));
    const trousers = d.legs.kind === "trousers";
    // The round of the knee: the two limbs meet without a cut.
    const kr = (trousers ? 0.05 : 0.041) * H;
    ball(
      s,
      knee,
      mul(left0, kr),
      mul(up, kr),
      mul(front0, kr),
      () => legsC,
      6,
      4,
    );
    limb(
      s,
      hip,
      knee,
      (trousers ? 0.06 : 0.056) * H * b,
      (trousers ? 0.05 : 0.041) * H,
      legsC,
    );
    if (trousers) {
      const hem = add(knee, mul(sdir, shin * 0.82));
      limb(s, knee, hem, 0.05 * H, 0.052 * H, legsC, 8, true);
      limb(
        s,
        hem,
        ank,
        0.024 * H,
        0.022 * H,
        d.feet === "bare" ? skin : (d.feet as Colour),
      );
    } else {
      const calf = add(knee, mul(sdir, shin * 0.32));
      const lower = d.legs.lower ?? legsC;
      limb(s, knee, calf, 0.04 * H, 0.043 * H, lower);
      limb(s, calf, ank, 0.043 * H, 0.026 * H, lower);
    }
    // The foot: heel to toe, flat on its sole where it stands.
    const footC: Colour = d.feet === "bare" ? skin : (d.feet as Colour);
    const fdir = unit([
      front0[0] * Math.cos(s2 * 0.6) + left0[0] * sgn * 0.14,
      -Math.sin(Math.max(0, -s2) * 0.9) * 0.6,
      front0[2] * Math.cos(s2 * 0.6) + left0[2] * sgn * 0.14,
    ]);
    const heel = add(ank, add(mul(fdir, -0.03 * H), [0, -ankle * 0.55, 0]));
    const toe = add(heel, mul(fdir, 0.132 * H));
    limb(s, heel, toe, 0.026 * H, 0.02 * H, footC, 6, true);
  };
  side(1, lL);
  side(-1, lR);

  // The trunk: the coat, its front between the lapels.
  loft(s, trunk, (_i, mid) => {
    const a = Math.min(mid, 360 - mid);
    return a < 26 ? frontC : body;
  });
  // A point of the trunk's surface: `v` up the spine, `a` round from the front to the left, `o` proud of it.
  const onTrunk = (v: number, a: number, o = 0.004): V3 => {
    let i = 0;
    const vs = [-0.025, 0.04, 0.1, 0.17, 0.235, 0.29, 0.325];
    while (i < vs.length - 2 && v > vs[i + 1]) i++;
    const t = Math.min(1, Math.max(0, (v - vs[i]) / (vs[i + 1] - vs[i])));
    const q0 = trunk[i];
    const q1 = trunk[i + 1];
    const at = (q: Section): V3 =>
      span(q.c, q.ax, Math.sin(a * RAD), q.az, Math.cos(a * RAD));
    const p0 = at(q0);
    const p1 = at(q1);
    const pt: V3 = [
      p0[0] + (p1[0] - p0[0]) * t,
      p0[1] + (p1[1] - p0[1]) * t,
      p0[2] + (p1[2] - p0[2]) * t,
    ];
    const c = along(v);
    const n = unit(sub(pt, c));
    return add(pt, mul(n, o * H));
  };

  /** The way the trunk faces at a point of its surface. */
  const outOf = (pt: V3): V3 => {
    const q = sub(pt, along(0.16));
    return unit(sub(q, mul(spine, dot(q, spine))));
  };
  // The coat's skirts.
  if (coat) {
    const waist = trunk[2];
    if (coat.skirts === "long") {
      const hem: Section = {
        c: add(pelvis, [0, -0.2 * H, 0]),
        ax: mul(left0, 0.132 * H * b),
        az: mul(frontP, 0.1 * H * b),
      };
      const mid: Section = {
        c: add(pelvis, [0, -0.06 * H, 0]),
        ax: mul(left0, 0.124 * H * b),
        az: mul(frontP, 0.09 * H * b),
      };
      const top: Section = {
        c: waist.c,
        ax: mul(waist.ax, 1.04),
        az: mul(waist.az, 1.06),
      };
      // Cut away in front: the skirts hang from the hips round the back.
      loft(s, [hem, mid, top], () => coat.colour, 48, 312, 12);
      // Its back: the vent down the skirts, a darker seam, and the two
      // buttons at the waist over it.
      const back = (q: Section, o: number): V3 =>
        add(q.c, mul(q.az, -(1 + o / (0.09 * H * b))));
      s.line(
        back(top, 0.004 * H),
        back(mid, 0.004 * H),
        0.012 * H,
        mixColour(coat.colour, "#0c0d14", 0.5),
        1,
        mul(frontP, -1),
      );
      s.line(
        back(mid, 0.004 * H),
        back(hem, 0.004 * H),
        0.012 * H,
        mixColour(coat.colour, "#0c0d14", 0.5),
        1,
        mul(frontP, -1),
      );
      for (const sgn of [1, -1] as const) {
        const c = add(back(top, 0.006 * H), mul(left0, sgn * 0.022 * H));
        s.line(
          c,
          add(c, [0, 0.009 * H, 0]),
          0.012 * H,
          GOLD,
          1,
          mul(frontP, -1),
        );
      }
    } else {
      const hem: Section = {
        c: add(pelvis, [0, -0.07 * H, 0]),
        ax: mul(left0, 0.108 * H * b),
        az: mul(frontP, 0.08 * H * b),
      };
      const top: Section = {
        c: waist.c,
        ax: mul(waist.ax, 1.04),
        az: mul(waist.az, 1.06),
      };
      loft(s, [hem, top], (_i, mid) =>
        Math.min(mid, 360 - mid) < 26 ? frontC : coat.colour,
      );
    }
  } else if (!stripped) {
    // A shirt's waist over the trousers' band.
    const top = trunk[1];
    loft(
      s,
      [
        {
          c: add(pelvis, [0, -0.02 * H, 0]),
          ax: mul(left0, 0.1 * H * b),
          az: mul(frontP, 0.07 * H * b),
        },
        { c: top.c, ax: mul(top.ax, 1.02), az: mul(top.az, 1.02) },
      ],
      () => legsC,
    );
  }

  // The coat's standing collar; a neckcloth under the chin.
  if (coat) {
    limb(s, along(0.312), along(0.343), 0.04 * H, 0.036 * H, coat.colour, 8);
    if (coat.front && coat.skirts === "long") {
      const a = blend(0.33);
      const throat = add(along(0.33), mul(a.fr, 0.03 * H));
      ball(
        s,
        throat,
        mul(a.l, 0.022 * H),
        mul(spine, 0.02 * H),
        mul(a.fr, 0.016 * H),
        () => "#ece8dc",
        6,
        4,
      );
    }
  }
  // The neck and the head.
  const neck = along(0.325);
  const [hy, hp] = p.head ?? [0, 0];
  let headF = turn(frontS, spine, hy);
  const headL = turn(leftS, spine, hy);
  headF = turn(headF, headL, hp);
  const headU = cross(headF, headL);
  const headC = add(neck, add(mul(headU, 0.072 * H), mul(headF, 0.008 * H)));
  limb(
    s,
    along(0.31),
    add(headC, mul(headU, -0.03 * H)),
    0.03 * H,
    0.028 * H,
    skin,
    6,
  );
  const hat = d.hat;
  ball(
    s,
    headC,
    mul(headL, 0.044 * H),
    mul(headU, 0.064 * H),
    mul(headF, 0.054 * H),
    (dir) => {
      if (hat?.kind === "kerchief" && dir[1] > 0.25) return hat.colour;
      // The hair: the crown and the back of the head.
      if (dir[2] < -0.1 || dir[1] > 0.62) return d.hair;
      // Under a hat's brim the brow lies in its shade: the eyes are a band of shadow, not drawn.
      if (hat && hat.kind !== "kerchief" && dir[1] > 0.2)
        return mixColour(skin, "#33261f", 0.3);
      return skin;
    },
    10,
    7,
  );
  // His eyes, one stroke in the shade of his brow: a face is not drawn.
  const brow = add(headC, add(mul(headF, 0.046 * H), mul(headU, 0.014 * H)));
  s.line(
    add(brow, mul(headL, 0.027 * H)),
    add(brow, mul(headL, -0.027 * H)),
    0.011 * H,
    mixColour(skin, "#33261f", 0.5),
    1,
    headF,
  );
  // The nose alone of his face: it gives the head its profile.
  const bridge = add(headC, add(mul(headF, 0.047 * H), mul(headU, 0.008 * H)));
  limb(
    s,
    bridge,
    add(bridge, add(mul(headF, 0.017 * H), mul(headU, -0.02 * H))),
    0.006 * H,
    0.009 * H,
    skin,
    4,
    true,
  );
  if (d.queue) {
    const root = add(headC, add(mul(headF, -0.05 * H), mul(headU, -0.03 * H)));
    limb(
      s,
      root,
      add(root, add(mul(headU, -0.058 * H), mul(headF, -0.006 * H))),
      0.01 * H,
      0.005 * H,
      d.hair,
      5,
    );
  }
  if (hat?.kind === "kerchief") {
    const knot = add(headC, add(mul(headF, -0.052 * H), mul(headU, 0.012 * H)));
    limb(
      s,
      knot,
      add(knot, add(mul(headU, -0.04 * H), mul(headF, -0.02 * H))),
      0.012 * H,
      0.004 * H,
      hat.colour,
      5,
    );
  }
  if (hat?.kind === "round") {
    const base = add(headC, mul(headU, 0.034 * H));
    const top = add(base, mul(headU, 0.07 * H));
    // The brim, then the crown.
    limb(
      s,
      add(base, mul(headU, -0.003 * H)),
      add(base, mul(headU, 0.004 * H)),
      0.092 * H,
      0.09 * H,
      hat.colour,
      12,
      true,
    );
    limb(s, base, top, 0.052 * H, 0.047 * H, hat.colour, 10, true);
    if (hat.band) {
      const y0 = add(base, mul(headU, 0.008 * H));
      limb(
        s,
        y0,
        add(y0, mul(headU, 0.012 * H)),
        0.0535 * H,
        0.053 * H,
        hat.band,
        10,
      );
    }
    if (hat.plume) {
      const root = add(base, add(mul(headL, 0.05 * H), mul(headU, 0.03 * H)));
      limb(
        s,
        root,
        add(root, mul(headU, 0.07 * H)),
        0.011 * H,
        0.006 * H,
        hat.plume,
        5,
        true,
      );
    }
  }
  if (hat?.kind === "cocked") {
    // Worn athwart: its two leaves stand across the head, front and back,
    // meeting along their tops; a low crown between them.
    const base = add(headC, mul(headU, 0.03 * H));
    ball(
      s,
      add(base, mul(headU, 0.012 * H)),
      mul(headL, 0.05 * H),
      mul(headU, 0.04 * H),
      mul(headF, 0.058 * H),
      () => hat.colour,
      8,
      4,
    );
    const n = 8;
    const W = 0.135 * H;
    const leaf = (sgn: 1 | -1): void => {
      const edge = (k: number): { lo: V3; hi: V3 } => {
        const u = (k / n) * 2 - 1;
        const round = Math.sqrt(Math.max(0, 1 - u * u));
        const lo = add(
          base,
          add(
            mul(headL, u * W),
            add(
              mul(headF, sgn * (0.016 + 0.05 * round) * H),
              mul(headU, (-0.004 + 0.022 * u * u) * H),
            ),
          ),
        );
        const hi = add(
          base,
          add(
            mul(headL, u * W * 0.93),
            add(
              mul(headF, sgn * 0.006 * H),
              mul(headU, (0.012 + 0.074 * round) * H),
            ),
          ),
        );
        return { lo, hi };
      };
      const nrm = unit(add(mul(headF, sgn), mul(headU, 0.45)));
      for (let k = 0; k < n; k++) {
        const a = edge(k);
        const c = edge(k + 1);
        plate(s, [a.lo, c.lo, c.hi, a.hi], nrm, hat.colour);
      }
    };
    leaf(1);
    leaf(-1);
    // Its loop, a short stroke of gold on the front leaf.
    const l0 = add(
      base,
      add(
        mul(headL, 0.05 * H),
        add(mul(headF, 0.056 * H), mul(headU, 0.012 * H)),
      ),
    );
    s.line(
      l0,
      add(
        l0,
        add(
          mul(headU, 0.045 * H),
          add(mul(headL, -0.012 * H), mul(headF, -0.03 * H)),
        ),
      ),
      0.012 * H,
      GOLD,
      1,
      headF,
    );
    if (hat.shade) {
      // The green shade under the front of its brim.
      const m = 5;
      for (let k = 0; k < m; k++) {
        const u0 = (k / m) * 2 - 1;
        const u1 = ((k + 1) / m) * 2 - 1;
        const rim = (u: number): V3 =>
          add(
            base,
            add(
              mul(headL, u * 0.05 * H),
              add(
                mul(
                  headF,
                  (0.06 + 0.035 * Math.sqrt(Math.max(0, 1 - u * u))) * H,
                ),
                mul(headU, -0.014 * H),
              ),
            ),
          );
        const root = (u: number): V3 =>
          add(
            base,
            add(
              mul(headL, u * 0.05 * H),
              add(mul(headF, 0.05 * H), mul(headU, -0.006 * H)),
            ),
          );
        plate(
          s,
          [root(u0), root(u1), rim(u1), rim(u0)],
          unit(add(headU, mul(headF, 0.3))),
          "#4c7a56",
        );
      }
    }
  }

  // The arms.
  const upper = 0.172 * H;
  const fore = 0.15 * H;
  const sleeve: Colour = coat
    ? coat.colour
    : stripped
      ? skin
      : (body as Colour);
  const cuff: Colour = coat?.cuffs ?? sleeve;
  const arm = (
    sgn: 1 | -1,
    q: readonly [number, number, number, number?] | undefined,
    empty: boolean,
  ): { hand: V3; dir: V3 } => {
    const sh = add(along(0.28), mul(leftS, sgn * 0.097 * H * b));
    const [sw, out, el, across] = q ?? [0, 6, 8, 0];
    let dir = turn(mul(spine, -1), leftS, -sw);
    dir = turn(dir, frontS, sgn * out);
    const elbow = add(sh, mul(dir, upper));
    limb(s, sh, elbow, (coat ? 0.037 : 0.033) * H * b, 0.033 * H, sleeve);
    // The round of the shoulder, and of the elbow.
    ball(
      s,
      sh,
      mul(leftS, 0.037 * H * b),
      mul(spine, 0.033 * H),
      mul(frontS, 0.038 * H),
      () => sleeve,
      6,
      4,
    );
    if (!empty)
      ball(
        s,
        elbow,
        mul(leftS, 0.033 * H),
        mul(spine, 0.033 * H),
        mul(frontS, 0.033 * H),
        () => sleeve,
        6,
        4,
      );
    if (coat?.epaulettes && (sgn === 1 || coat.epaulettes > 1)) {
      const e = add(
        sh,
        add(mul(spine, 0.031 * H), mul(leftS, sgn * -0.01 * H)),
      );
      ball(
        s,
        e,
        mul(leftS, 0.05 * H),
        mul(spine, 0.012 * H),
        mul(frontS, 0.04 * H),
        () => GOLD,
        8,
        4,
      );
      // Its fringe over the shoulder's edge.
      const f0 = add(e, mul(leftS, sgn * 0.04 * H));
      limb(s, f0, add(f0, mul(spine, -0.03 * H)), 0.03 * H, 0.032 * H, GOLD, 8);
    }
    if (empty) {
      // The empty sleeve, flat, looped up to the coat's front.
      const pin = onTrunk(0.215, sgn * 12, 0.012);
      limb(s, elbow, pin, 0.03 * H, 0.018 * H, sleeve, 6, true);
      return { hand: pin, dir };
    }
    // The elbow bends the forearm forward and up; `across` brings it in over the body.
    let bend = unit(sub(frontS, mul(dir, dot(frontS, dir))));
    if (across) bend = unit(turn(bend, dir, sgn * across));
    const fdir = unit(
      add(mul(dir, Math.cos(el * RAD)), mul(bend, Math.sin(el * RAD))),
    );
    const wrist = add(elbow, mul(fdir, fore));
    const cuffAt = add(elbow, mul(fdir, fore * 0.7));
    limb(s, elbow, cuffAt, 0.033 * H, 0.029 * H, sleeve);
    limb(
      s,
      cuffAt,
      wrist,
      coat?.cuffs ? 0.033 * H : 0.03 * H,
      coat?.cuffs ? 0.031 * H : 0.026 * H,
      cuff,
    );
    if (coat?.lace) {
      const ringOf = (t: number): void => {
        const c0 = add(cuffAt, mul(fdir, fore * 0.3 * t));
        limb(
          s,
          c0,
          add(c0, mul(fdir, 0.008 * H)),
          0.0345 * H,
          0.0345 * H,
          GOLD,
          8,
        );
      };
      ringOf(0.2);
      ringOf(0.62);
    }
    const hand = add(wrist, mul(fdir, 0.028 * H));
    ball(
      s,
      hand,
      mul(unit(cross(fdir, bend)), 0.014 * H),
      mul(fdir, 0.034 * H),
      mul(bend, 0.021 * H),
      () => skin,
      6,
      4,
    );
    return { hand, dir: fdir };
  };
  const aL = arm(1, p.armL, false);
  const aR = arm(-1, p.armR, !!d.emptyRight);

  if (coat?.stars) {
    // Four stars on the left breast, as a lozenge.
    const star = (v: number, a: number): void => {
      const c = onTrunk(v, a, 0.006);
      const n = unit(sub(c, along(v)));
      const r = 0.024 * H;
      const t = unit(cross(spine, n));
      const u2 = cross(n, t);
      plate(
        s,
        [
          add(c, mul(t, r)),
          add(c, mul(u2, r)),
          add(c, mul(t, -r)),
          add(c, mul(u2, -r)),
        ],
        n,
        "#ece8dc",
      );
      const c2 = add(c, mul(n, 0.002 * H));
      const r2 = 0.008 * H;
      plate(
        s,
        [
          add(c2, mul(t, r2)),
          add(c2, mul(u2, r2)),
          add(c2, mul(t, -r2)),
          add(c2, mul(u2, -r2)),
        ],
        n,
        GOLD,
      );
    };
    star(0.262, 40);
    star(0.222, 55);
    star(0.222, 27);
    star(0.182, 41);
  }
  if (coat?.belts) {
    // The cross belts, white, over each shoulder to the other hip, before and behind.
    const belt = (sgn: 1 | -1): void => {
      const pts: V3[] = [];
      for (let k = 0; k <= 6; k++) {
        const t = k / 6;
        pts.push(onTrunk(0.285 - 0.25 * t, sgn * (62 - 124 * t), 0.006));
      }
      for (let k = 0; k <= 6; k++) {
        const t = k / 6;
        pts.push(onTrunk(0.035 + 0.25 * t, sgn * (-62 - 118 * t), 0.006));
      }
      for (let k = 1; k < pts.length; k++)
        s.line(pts[k - 1], pts[k], 0.036 * H, "#efe9da", 1, outOf(pts[k]));
    };
    belt(1);
    belt(-1);
  }
  if (coat && !coat.belts && coat.skirts === "long") {
    // The coat's buttons: a row of gold down each side of its front.
    for (const sgn of [1, -1] as const)
      for (let k = 0; k < 5; k++) {
        const c = onTrunk(0.27 - k * 0.04, sgn * 27, 0.006);
        s.line(c, add(c, mul(spine, 0.009 * H)), 0.011 * H, GOLD, 1, outOf(c));
      }
  }

  // What he carries.
  if (d.carry === "musket") {
    // Shouldered: upright against the left shoulder, its butt in the left hand.
    const butt = add(aL.hand, mul(up, -0.03 * H));
    const tip = add(butt, add(mul(spine, 1.42), mul(frontS, -0.06)));
    limb(
      s,
      butt,
      add(butt, mul(unit(sub(tip, butt)), 0.34)),
      0.032,
      0.022,
      "#4a3424",
      6,
      true,
    );
    limb(
      s,
      add(butt, mul(unit(sub(tip, butt)), 0.3)),
      tip,
      0.02,
      0.014,
      "#3b3028",
      6,
      true,
    );
    s.line(tip, add(tip, mul(unit(sub(tip, butt)), 0.42)), 0.018, "#9a9a96");
  } else if (d.carry === "glass") {
    // A telescope at the right eye.
    const eyeAt = add(headC, add(mul(headF, 0.05 * H), mul(headL, -0.018 * H)));
    limb(
      s,
      eyeAt,
      add(eyeAt, mul(headF, 0.62)),
      0.018,
      0.026,
      "#b08a3c",
      6,
      true,
    );
  } else if (d.carry === "staff") {
    // A sponge's or a rammer's staff, upright in the right hand.
    const lo = add(aR.hand, mul(up, -0.8));
    const hi = add(aR.hand, mul(up, 1.25));
    limb(s, lo, hi, 0.022, 0.022, "#6a5236", 6, true);
    limb(
      s,
      add(hi, mul(up, -0.02)),
      add(hi, mul(up, 0.3)),
      0.07,
      0.065,
      "#c9c0aa",
      8,
      true,
    );
  }
}
