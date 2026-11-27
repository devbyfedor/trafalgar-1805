import type { Gfx } from "./gfx";
import { hatch, ink, trace, wash } from "./kit";
import { lin, mixRgb, tone } from "./light";
import {
  add,
  cross,
  dot,
  mul,
  norm,
  type P2,
  smooth,
  sub,
  type V3,
} from "./math";

/**
 * The figurehead, carved and engraved (the owner's note of 19 November
 * 2026: the Trinidad's white group read as a bright lump with no form).
 * It stands on the knee's front, leaning out about 22° with the head, and
 * is drawn as a carving in relief turned to the eye: its body modelled by
 * the sun across its breadth in narrow faces, each toned as a surface
 * turned that way (lit on the sun's side, falling into shade on the other,
 * where a colourist's thin wash greys a white carving), the shade cut with
 * the graver's strokes along the figure, closer and crossed where it turns
 * furthest from the light, the drapery's folds and the line under each
 * head in ink, and the contour heavier on the shaded side, as an engraver
 * cuts a white carving. Its colour stays the sources' (the Trinidad's group
 * painted white, the Spanish lion gilt, the Victory's and the French
 * figures pale).
 *
 * Seen from abeam a figure shows its side: the head and arms toward the
 * bow, the drapery trailing aft (a lion its muzzle and raised paws ahead,
 * its back and tail aft); from ahead or astern, its front. The outline is
 * mixed between the two by how far the eye is round.
 *
 * Kinds: one draped figure (the default); a group of three under a pair of
 * wings (the Trinidad's Holy Trinity, in St Michael's size: her research's
 * ruling R3); a crowned rampant lion (the Spanish ships), with a heavy
 * maned head. Below about 8 canvas px the figure is a toned mass; the
 * graver's work comes in with the size.
 */

type Kind = "figure" | "group" | "lion" | "arms" | "billet" | "none";
type Contour = readonly (readonly [number, number])[];

/**
 * A figure's outlines, by height (share of its height) and across (share
 * of its half-width): `front` and `back` seen from abeam (positive toward
 * the bow), `sym` its half-breadth seen from ahead.
 */
interface Shape {
  front: Contour;
  back: Contour;
  sym: Contour;
  /** The head: its height (share), its offset toward the bow (share of half-width) and radius (share of height). */
  head: { t: number; fwd: number; r: number };
}

const DRAPED: Shape = {
  front: [
    [0, 0.8],
    [0.15, 0.95],
    [0.35, 0.82],
    [0.5, 0.76],
    [0.6, 1.08],
    [0.68, 1.02],
    [0.75, 0.9],
    [0.8, 0.66],
    [0.86, 0.46],
  ],
  back: [
    [0, -1.02],
    [0.12, -1.12],
    [0.32, -0.95],
    [0.52, -0.72],
    [0.66, -0.78],
    [0.75, -0.82],
    [0.8, -0.6],
    [0.86, -0.42],
  ],
  sym: [
    [0, 0.92],
    [0.1, 1],
    [0.32, 0.9],
    [0.52, 0.74],
    [0.66, 0.84],
    [0.75, 0.92],
    [0.8, 0.64],
    [0.86, 0.42],
  ],
  head: { t: 0.91, fwd: 0.22, r: 0.08 },
};

/** A rampant lion: haunches on the knee, the forelegs raised ahead, the maned head over them. */
const LION: Shape = {
  front: [
    [0, 0.7],
    [0.2, 0.55],
    [0.4, 0.6],
    [0.5, 0.95],
    [0.56, 1.35],
    [0.6, 1.4],
    [0.63, 1.05],
    [0.66, 0.7],
    [0.7, 0.62],
  ],
  back: [
    [0, -1.0],
    [0.08, -1.5],
    [0.14, -1.62],
    [0.2, -1.3],
    [0.28, -1.0],
    [0.45, -0.8],
    [0.6, -0.7],
    [0.7, -0.62],
  ],
  sym: [
    [0, 1],
    [0.18, 0.96],
    [0.36, 0.78],
    [0.52, 0.66],
    [0.6, 0.7],
    [0.66, 0.55],
    [0.7, 0.4],
  ],
  head: { t: 0.8, fwd: 0.45, r: 0.135 },
};

interface Body {
  /** Centre across, m. */
  u: number;
  /** Height, m, from the foot. */
  h: number;
  /** Half-width, m. */
  hw: number;
  shape: Shape;
  /** Its foot, ship space, if not the figure's own (the arms' two cupids). */
  o?: V3;
}

/**
 * A putto, a chubby child (the Victory's two cupids): the large head, the
 * round belly, short legs; seen abeam the belly toward the bow.
 */
const PUTTO: Shape = {
  front: [
    [0, 0.55],
    [0.18, 0.5],
    [0.3, 0.72],
    [0.44, 0.96],
    [0.54, 1.04],
    [0.64, 0.86],
    [0.7, 0.62],
    [0.73, 0.4],
  ],
  back: [
    [0, -0.62],
    [0.16, -0.58],
    [0.32, -0.92],
    [0.42, -1.0],
    [0.56, -0.8],
    [0.68, -0.66],
    [0.73, -0.4],
  ],
  sym: [
    [0, 0.5],
    [0.14, 0.62],
    [0.28, 0.8],
    [0.4, 1.0],
    [0.52, 1.0],
    [0.62, 0.9],
    [0.69, 0.84],
    [0.73, 0.4],
  ],
  head: { t: 0.85, fwd: 0.16, r: 0.13 },
};

/**
 * The Victory's arms by the research (docs/research/victory-hull.md, the
 * figurehead of 1801–03; history-notes, "HMS Victory as of October 1805"):
 * the royal arms under the crown, in the Garter, held by two cupids, the
 * motto's scroll below. Colours by the same rows: the cupids white, the
 * starboard one's sash blue, the larboard's red; the crown gold; the
 * Garter blue; the shield in its heraldic colours; the scroll blue.
 */
const ARMS = {
  gold: "#c9a253",
  red: "#a3473a",
  blue: "#3f5877",
  sashBlue: "#4a6a95",
  sashRed: "#a8483b",
  ermine: "#ece6d8",
};

/** A contour's value at height share t. */
function valueAt(c: Contour, t: number): number {
  for (let i = 1; i < c.length; i++) {
    const [t1, w1] = c[i];
    if (t <= t1) {
      const [t0, w0] = c[i - 1];
      return w0 + ((w1 - w0) * (t - t0)) / Math.max(1e-6, t1 - t0);
    }
  }
  return c[c.length - 1][1];
}

export function figurehead(
  g: Gfx,
  kneeFront: (y: number) => number,
  yBase: number,
  yTop: number,
): void {
  const ctx = g.ctx;
  const L = g.L;
  const spec = g.type.figure;
  const kind: Kind = spec?.kind ?? (spec?.group ? "group" : "figure");
  if (kind === "none") return;
  const H = Math.max(1.6, (yTop - yBase) * (spec?.scale ?? 1));
  const colour = g.type.paint.figurehead;
  // The axis leans out about 22° with the head.
  const axis = norm([0.4, 1, 0]);
  const foot: V3 = [kneeFront(yBase) - 0.15, yBase, 0];
  // Across: square to the axis and to the eye, so the figure shows its
  // breadth from any bearing.
  let across = cross(axis, g.c);
  const al = Math.hypot(across[0], across[1], across[2]);
  across = al < 1e-3 ? [0, 0, 1] : norm(across);
  // How far `across` points toward the bow: 1 seen from abeam, 0 from ahead.
  const fwd = Math.max(-1, Math.min(1, across[0] / 0.93));
  const side = Math.abs(fwd);
  // Toward the eye, square to the axis: the face of the relief.
  const face = norm(cross(across, axis));
  const toEye: V3 = dot(face, g.c) >= 0 ? face : mul(face, -1);
  const at = (t: number, u: number): V3 =>
    add(foot, add(mul(axis, t), mul(across, u)));
  /** A body's point: from its own foot if it has one, else the figure's. */
  const atB = (b: Body, t: number, u: number): V3 =>
    b.o ? add(b.o, add(mul(axis, t), mul(across, u))) : at(t, u);
  const px = H * g.k;
  const sunSide = Math.sign(dot(across, L.sunDir)) || 1;
  // A face turned `s` (−1..1 across the body) from the eye toward `across`.
  const normal = (s: number, up = 0): V3 =>
    norm(
      add(
        add(mul(toEye, Math.sqrt(Math.max(0, 1 - s * s))), mul(across, s)),
        mul(axis, up),
      ),
    );
  // How far a face is turned from the sun: 0 lit, 1 deep in shade.
  const darkness = (s: number): number => {
    const f = dot(normal(s), L.sunDir);
    return Math.max(0, Math.min(1, 0.35 - f * 1.6));
  };
  // The carving's tone on a face: the pigment as lit, and in the shade a
  // colourist's thin grey-brown wash under the graver's work, so a white
  // carving keeps its form in the shade.
  const hatchRgb = lin(L.hatch);
  const fillAt = (s: number, up = 0) => {
    const base = tone(L, colour, normal(s, up));
    const d = darkness(s);
    return g.fill("hull", mixRgb(base, hatchRgb, 0.07 + 0.3 * d));
  };
  const rng = g.rng(`figure-${kind}`);
  const screen = (a: V3, b: V3): number => {
    const p = g.P.p(a);
    const q = g.P.p(b);
    return (Math.atan2(q[1] - p[1], q[0] - p[0]) * 180) / Math.PI;
  };
  const axisDeg = screen(at(0, 0), at(H, 0));
  const axisRad = (axisDeg * Math.PI) / 180;
  const strips = px < 8 ? 1 : px < 18 ? 3 : 6;
  const graver = px >= 10;
  const fine = px >= 20;
  const SAMPLES = 16;

  /** A body's two edges across (m from its centre line) at height share t. */
  const edges = (b: Body, t: number): [number, number] => {
    const sh = b.shape;
    const sym = valueAt(sh.sym, t);
    const f = valueAt(sh.front, t) * fwd;
    const k = valueAt(sh.back, t) * fwd;
    const right = (1 - side) * sym + side * Math.max(f, k);
    const left = -(1 - side) * sym + side * Math.min(f, k);
    return [b.u + left * b.hw, b.u + right * b.hw];
  };
  const tMax = (b: Body) => b.shape.sym[b.shape.sym.length - 1][0];
  /** The band of a body between two shares across (−1 its left edge, 1 its right). */
  const band = (b: Body, s0: number, s1: number): V3[] => {
    const top = tMax(b);
    const pts: V3[] = [];
    for (let i = 0; i <= SAMPLES; i++) {
      const t = (top * i) / SAMPLES;
      const [l, r] = edges(b, t);
      pts.push(atB(b, t * b.h, l + ((r - l) * (s1 + 1)) / 2));
    }
    for (let i = SAMPLES; i >= 0; i--) {
      const t = (top * i) / SAMPLES;
      const [l, r] = edges(b, t);
      pts.push(atB(b, t * b.h, l + ((r - l) * (s0 + 1)) / 2));
    }
    return pts;
  };
  /** One edge of a body: its left (−1) or right (1). */
  const edge = (b: Body, s: -1 | 1): V3[] => {
    const top = tMax(b);
    const pts: V3[] = [];
    for (let i = 0; i <= SAMPLES; i++) {
      const t = (top * i) / SAMPLES;
      const [l, r] = edges(b, t);
      pts.push(atB(b, t * b.h, s < 0 ? l : r));
    }
    return pts;
  };

  /** A head: a ball toned by the sun, a crescent of shade, the shadow under it. */
  const head = (b: Body): void => {
    const hd = b.shape.head;
    const r0 = hd.r * b.h;
    const c = atB(b, hd.t * b.h, b.u + hd.fwd * fwd * b.hw);
    const cp = g.P.p(c);
    const r = Math.max(0.6, r0 * g.k);
    // Below about 14 px the head is the body's rounded top, not a ball.
    if (px < 14) return;
    const oval = () => {
      ctx.beginPath();
      ctx.ellipse(cp[0], cp[1], r * 1.08, r * 0.82, axisRad, 0, Math.PI * 2);
    };
    oval();
    ctx.fillStyle = fillAt(0.15 * sunSide, 0.3);
    ctx.fill();
    if (graver) {
      // The far side in shade: a crescent toward the side away from the sun.
      const away = g.P.p(add(c, mul(across, -sunSide * r0)));
      const dx = away[0] - cp[0];
      const dy = away[1] - cp[1];
      const a = Math.atan2(dy, dx);
      ctx.beginPath();
      ctx.arc(cp[0], cp[1], r, a - 1.25, a + 1.25);
      ctx.arc(
        cp[0] - dx * 0.35,
        cp[1] - dy * 0.35,
        r * 0.82,
        a + 1.05,
        a - 1.05,
        true,
      );
      ctx.closePath();
      ctx.fillStyle = fillAt(-0.85 * sunSide);
      ctx.fill();
      // The shadow under the chin, across the neck.
      const y = hd.t * b.h - r0 * 0.95;
      const n0 = atB(b, y, b.u - r0 * 0.6);
      const n1 = atB(b, y, b.u + r0 * 0.6);
      ink(ctx, g.pts([n0, n1]), L.ink, g.pen(0.5), 0.75);
    }
    oval();
    ctx.lineWidth = g.pen(0.38);
    ctx.strokeStyle = L.ink;
    ctx.globalAlpha = 0.85;
    ctx.stroke();
    ctx.globalAlpha = 1;
  };

  /**
   * An arm raised forward from the near shoulder (toward the bow seen
   * abeam, to the sun's side seen from ahead), so the figure is not a
   * turned peg: a stroke of the carving's tone inside a stroke of ink.
   */
  const arm = (b: Body): void => {
    if (px < 12) return;
    // Reaching forward over the knee (seen abeam), across the breast (seen
    // from ahead): a figurehead's gesture, not a wave.
    const across0 = (1 - side) * sunSide;
    const pts: V3[] = [
      atB(b, 0.78 * b.h, b.u + (fwd * 0.6 + across0 * 0.55) * b.hw),
      atB(b, 0.76 * b.h, b.u + (fwd * 1.2 + across0 * 0.75) * b.hw),
      atB(b, 0.73 * b.h, b.u + (fwd * 1.75 + across0 * 0.35) * b.hw),
    ];
    const w = Math.max(1.1, 0.3 * b.hw * g.k);
    const p2 = g.pts(pts);
    ink(ctx, p2, L.ink, w + g.pen(0.9), 0.9);
    ink(ctx, p2, fillAt(0.35 * sunSide, 0.4), w, 1);
    if (fine)
      ink(
        ctx,
        g.pts(pts.map((v) => add(v, mul(axis, -0.07 * b.hw)))),
        L.hatch,
        Math.max(0.6, w * 0.3),
        0.55,
      );
  };

  /** A body modelled in faces across its breadth, hatched in its shade. */
  const body = (
    b: Body,
    folds: boolean,
    opts: { head?: boolean; arm?: boolean } = {},
  ): void => {
    for (let i = 0; i < strips; i++) {
      const s0 = -1 + (2 * i) / strips;
      const s1 = -1 + (2 * (i + 1)) / strips;
      const sMid = strips === 1 ? 0.25 * sunSide : (s0 + s1) / 2;
      wash(ctx, g.pts(band(b, s0, s1)), fillAt(sMid * 0.92), 0.35);
    }
    if (graver) {
      // The graver along the figure in the faces turned from the sun,
      // closer as they turn further; a second set across in the deepest.
      for (let i = 0; i < strips; i++) {
        const s0 = -1 + (2 * i) / strips;
        const s1 = -1 + (2 * (i + 1)) / strips;
        const d = darkness((s0 + s1) / 2);
        if (d < 0.12) {
          // The lit faces engraved too, lightly, so a white carving keeps
          // its form in the sun.
          if (fine)
            hatch(
              ctx,
              g.pts(band(b, s0, s1)),
              axisDeg + 4,
              3.0,
              g.pen(0.3),
              L.hatch,
              0.24,
              rng,
            );
          continue;
        }
        const clip = g.pts(band(b, s0, s1));
        const spacing = Math.max(1.1, (fine ? 2.2 : 1.9) - d * 1.0);
        hatch(
          ctx,
          clip,
          axisDeg + 4,
          spacing,
          g.pen(0.42),
          L.hatch,
          0.5 + 0.4 * d,
          rng,
        );
        if (d > 0.5)
          hatch(
            ctx,
            clip,
            axisDeg + 58,
            spacing * 1.2,
            g.pen(0.36),
            L.hatch,
            0.4 + 0.35 * d,
            rng,
          );
      }
      if (folds) {
        // The drapery's folds, falling from the shoulders to the foot,
        // darker on the shaded side.
        const list = fine ? [-0.62, -0.3, 0.02, 0.34, 0.66] : [-0.4, 0.3];
        for (const f of list) {
          const pts: V3[] = [];
          for (let t = 0.03; t <= 0.72; t += 0.06) {
            const [l, r] = edges(b, t);
            const w = f + 0.07 * Math.sin(t * 9 + f * 5);
            pts.push(atB(b, t * b.h, l + ((r - l) * (w + 1)) / 2));
          }
          const dark = f * sunSide < 0;
          ink(
            ctx,
            g.pts(pts),
            L.ink,
            g.pen(dark ? 0.45 : 0.3),
            dark ? 0.7 : 0.45,
          );
        }
        if (fine) {
          // A sash at the waist.
          const sash: V3[] = [];
          const [l, r] = edges(b, 0.5);
          for (let s = -0.8; s <= 0.81; s += 0.2)
            sash.push(
              atB(
                b,
                (0.5 + 0.03 * Math.cos(s * 2)) * b.h,
                l + ((r - l) * (s + 1)) / 2,
              ),
            );
          ink(ctx, g.pts(sash), L.ink, g.pen(0.3), 0.4);
        }
      }
    }
    // The contour: fine on the lit side, heavier on the shaded.
    ink(ctx, g.pts(band(b, -1, 1)), L.ink, g.pen(0.38), 0.85, true);
    if (graver)
      ink(ctx, g.pts(edge(b, sunSide > 0 ? -1 : 1)), L.ink, g.pen(0.62), 0.9);
    if (opts.head !== false) head(b);
    if (opts.arm) arm(b);
  };

  if (kind === "arms") {
    // The arms' plane: athwartships and up the axis, its face looking
    // ahead and a little down, as the figure leans out with the head.
    const Z: V3 = [0, 0, 1];
    const N = norm(cross(axis, Z));
    const facing = dot(N, g.c) >= 0;
    const Nf = facing ? N : mul(N, -1);
    const S = (w: number, t: number, d = 0): V3 =>
      add(foot, add(mul(axis, t), add(mul(Z, w), mul(N, d))));
    const SP = (pts: readonly (readonly [number, number, number?])[]): P2[] =>
      pts.map(([w, t, d]) => g.P.p(S(w, t, d ?? 0)));
    // The heraldry's colours come in with the size: below about 24 px the
    // arms are one pale carved mass, as the other figures are; the face's
    // colours only on the side that faces the eye.
    const share = facing ? smooth(24, 48, px) : 0;
    const rich = px >= 56;
    // A face's tone in a pigment: lit by the sun, its shade greyed as the
    // figures' are; `own` how much of the pigment is in it (else the
    // carving's pale).
    const shadeOf = (n: V3): number =>
      Math.max(0, Math.min(1, 0.35 - dot(n, L.sunDir) * 1.6));
    const paint = (pigment: string, n: V3, own = share): string => {
      const lit =
        own <= 0
          ? tone(L, colour, n)
          : mixRgb(tone(L, colour, n), tone(L, pigment, n), own);
      return g.fill("hull", mixRgb(lit, hatchRgb, 0.07 + 0.3 * shadeOf(n)));
    };
    // The face turned toward `a` (−1..1 athwartships) by its swell.
    const faceN = (a: number, up = 0): V3 =>
      norm(
        add(
          add(
            mul(Nf, Math.sqrt(Math.max(0, 1 - 0.36 * a * a))),
            mul(Z, 0.6 * a),
          ),
          mul(axis, up),
        ),
      );
    // The sun's side athwartships, and which side is toward the eye.
    const litZ = Math.sign(dot(Z, L.sunDir)) || 1;
    const eyeZ = Math.sign(g.c[2]) || 1;

    // The Garter round the shield, the shield, the crown over it.
    const hw = H * 0.165;
    const t0 = H * 0.24;
    const t1 = H * 0.66;
    const tm = H * 0.43;
    const tc = (t0 + t1) / 2;
    const dS = H * 0.05;
    const swell = H * 0.03;
    const dAt = (w: number) => dS + swell * (1 - (w / hw) ** 2);
    const shieldOutline = (inset: number): [number, number, number][] => {
      const w = hw - inset;
      const bottom = t0 + inset;
      const p: [number, number, number][] = [[-w, t1 - inset, dAt(w)]];
      p.push([w, t1 - inset, dAt(w)]);
      for (let i = 0; i <= 10; i++) {
        const a = (i / 10) * (Math.PI / 2);
        const x = w * Math.cos(a);
        p.push([x, tm - (tm - bottom) * Math.sin(a) ** 1.3, dAt(x)]);
      }
      for (let i = 9; i >= 0; i--) {
        const a = (i / 10) * (Math.PI / 2);
        const x = -w * Math.cos(a);
        p.push([x, tm - (tm - bottom) * Math.sin(a) ** 1.3, dAt(x)]);
      }
      return p;
    };
    const ellipse = (
      rw: number,
      rt: number,
      t: number,
      d: number,
      from = 0,
      to = Math.PI * 2,
      n = 32,
    ): [number, number, number][] => {
      const p: [number, number, number][] = [];
      for (let i = 0; i <= n; i++) {
        const a = from + ((to - from) * i) / n;
        p.push([Math.cos(a) * rw, t + Math.sin(a) * rt, d]);
      }
      return p;
    };
    const gw = H * 0.25;
    const gt = H * 0.3;
    const band = H * 0.048;

    // The two cupids: their feet on the scroll's ends, each a putto turned
    // to the eye, the inner arm raised to the Garter by the crown.
    const Hc = H * 0.56;
    /**
     * A putto's legs and body, turned to the eye and modelled by the sun
     * (his head and arms apart): the outer leg straight under him, the
     * inner bent at the knee, the body an egg fuller at the belly, in faces
     * across, the shade cut with the graver.
     */
    const putto = (b: Body, inner: number): void => {
      const hw0 = b.hw;
      const leg = (pts: V3[], w0: number, s: number): void => {
        const p = g.pts(pts);
        ink(ctx, p, L.ink, w0 + g.pen(0.9), 0.9);
        ink(ctx, p, fillAt(s, 0.1), w0, 1);
      };
      const thigh = Math.max(1.2, hw0 * 0.62 * g.k);
      const shin = Math.max(1, hw0 * 0.46 * g.k);
      const knee0 = atB(b, Hc * 0.17, -inner * 0.5 * hw0);
      const knee1 = atB(b, Hc * 0.2, inner * 0.95 * hw0);
      leg([atB(b, Hc * 0.34, -inner * 0.42 * hw0), knee0], thigh, -0.5 * inner);
      leg([knee0, atB(b, Hc * 0.015, -inner * 0.42 * hw0)], shin, -0.5 * inner);
      leg([atB(b, Hc * 0.34, inner * 0.38 * hw0), knee1], thigh, 0.5 * inner);
      leg([knee1, atB(b, Hc * 0.03, inner * 0.6 * hw0)], shin, 0.5 * inner);
      const egg: V3[] = [];
      for (let i = 0; i < 28; i++) {
        const a = (i / 28) * Math.PI * 2;
        const c = Math.cos(a);
        egg.push(
          atB(b, Hc * (0.54 + 0.2 * c), Math.sin(a) * hw0 * (1 - 0.14 * c)),
        );
      }
      const ep = g.pts(egg);
      const n = fine ? 5 : 3;
      ctx.save();
      trace(ctx, ep);
      ctx.clip();
      for (let i = 0; i < n; i++) {
        const s0 = -1 + (2 * i) / n;
        const s1 = -1 + (2 * (i + 1)) / n;
        const q = g.pts([
          atB(b, Hc * 0.3, s0 * hw0 * 1.2),
          atB(b, Hc * 0.3, s1 * hw0 * 1.2),
          atB(b, Hc * 0.78, s1 * hw0 * 1.2),
          atB(b, Hc * 0.78, s0 * hw0 * 1.2),
        ]);
        wash(ctx, q, fillAt(((s0 + s1) / 2) * 0.92), 0.4);
        const d = darkness((s0 + s1) / 2);
        if (graver && d >= 0.12)
          hatch(
            ctx,
            q,
            axisDeg + 4,
            Math.max(1.1, 2.1 - d),
            g.pen(0.4),
            L.hatch,
            0.45 + 0.4 * d,
            rng,
          );
      }
      if (fine)
        // The fold under the belly.
        ink(
          ctx,
          g.pts([
            atB(b, Hc * 0.43, -0.6 * hw0),
            atB(b, Hc * 0.4, 0),
            atB(b, Hc * 0.43, 0.6 * hw0),
          ]),
          L.ink,
          g.pen(0.3),
          0.45,
        );
      ctx.restore();
      ink(ctx, ep, L.ink, g.pen(0.42), 0.85, true);
    };

    const cupid = (sz: number): void => {
      const foot0 = H * 0.13;
      const o = S(sz * H * 0.295, foot0, 0);
      const b: Body = { u: 0, h: Hc, hw: H * 0.118, shape: PUTTO, o };
      // Which way across (the relief's) is toward the shield.
      const inner = Math.sign(dot(mul(Z, -sz), across)) || 1;
      if (px < 12) body(b, false, { head: false });
      else putto(b, inner);
      if (px >= 12) {
        const w = Math.max(1.1, H * 0.036 * g.k);
        const limb = (pts: V3[], s: number): void => {
          const p = g.pts(pts);
          ink(ctx, p, L.ink, w + g.pen(0.8), 0.9);
          ink(ctx, p, fillAt(s, 0.3), w, 1);
        };
        // The outer arm down the side, the hand at the hip.
        limb(
          [
            atB(b, Hc * 0.68, -inner * 0.8 * b.hw),
            atB(b, Hc * 0.56, -inner * 1.1 * b.hw),
            atB(b, Hc * 0.44, -inner * 0.92 * b.hw),
          ],
          -0.6 * inner,
        );
        // The inner arm raised behind the head to the Garter by the crown.
        limb(
          [
            atB(b, Hc * 0.68, inner * 0.62 * b.hw),
            S(sz * H * 0.205, foot0 + Hc * 0.86, dS * 0.5),
            S(sz * H * 0.172, H * 0.67, dS),
          ],
          0.3 * sunSide,
        );
      }
      if (fine) {
        // The sash, over the outer shoulder to the inner hip: blue to
        // starboard, red to larboard.
        const sash = g.pts([
          atB(b, Hc * 0.7, -inner * 0.75 * b.hw),
          atB(b, Hc * 0.56, -inner * 0.05 * b.hw),
          atB(b, Hc * 0.42, inner * 0.9 * b.hw),
        ]);
        const sw = Math.max(1, H * 0.034 * g.k);
        const pig = sz > 0 ? ARMS.sashBlue : ARMS.sashRed;
        ink(ctx, sash, L.ink, sw + g.pen(0.6), 0.75);
        ink(ctx, sash, paint(pig, faceN(0.2 * sz)), sw, 1);
      }
      head(b);
      if (fine) {
        // A curl or two on the head.
        const hd = PUTTO.head;
        const r = hd.r * Hc;
        for (const [a, k] of [
          [-0.9, 0.7],
          [-0.2, 0.85],
          [0.5, 0.75],
          [1.2, 0.62],
        ] as const) {
          const c = g.P.p(
            atB(
              b,
              hd.t * Hc + Math.cos(a) * r * k,
              hd.fwd * fwd * b.hw + Math.sin(a) * r * k,
            ),
          );
          ctx.beginPath();
          ctx.arc(c[0], c[1], Math.max(0.6, r * 0.28 * g.k), 0.3, 4.6);
          ctx.lineWidth = g.pen(0.32);
          ctx.strokeStyle = L.ink;
          ctx.globalAlpha = 0.6;
          ctx.stroke();
          ctx.globalAlpha = 1;
        }
      }
    };

    const arms = (): void => {
      // A gilt bracket from the knee up under the shield.
      const bracket = SP([
        [-H * 0.06, H * 0.01, 0],
        [H * 0.06, H * 0.01, 0],
        [H * 0.1, t0 - H * 0.03, dS * 0.6],
        [-H * 0.1, t0 - H * 0.03, dS * 0.6],
      ]);
      wash(ctx, bracket, paint(ARMS.gold, faceN(0, -0.2)), 0.3);
      ink(ctx, bracket, L.ink, g.pen(0.38), 0.8, true);

      // The Garter: a blue strap round the shield, lit on the sun's side.
      const outer = SP(ellipse(gw, gt, tc, dS * 0.4));
      wash(ctx, outer, paint(ARMS.blue, faceN(0)), 0.3);
      for (const s of [-1, 1] as const) {
        const half = SP([
          ...ellipse(gw, gt, tc, dS * 0.4, -Math.PI / 2, Math.PI / 2, 16).map(
            ([w, t, d]) => [w * s, t, d] as [number, number, number],
          ),
        ]);
        wash(ctx, half, paint(ARMS.blue, faceN(0.75 * s)), 0.3);
      }
      // Its gilt ground inside, round the shield.
      const inner = SP(ellipse(gw - band, gt - band, tc, dS * 0.5));
      wash(ctx, inner, paint(ARMS.gold, faceN(0, 0.1)), 0.3);
      if (graver) {
        // The strap's letters, gilt, and its buckle at the foot.
        if (rich) {
          const n = 26;
          for (let i = 0; i < n; i++) {
            const a = -Math.PI / 2 + 0.35 + ((Math.PI * 2 - 0.7) * i) / n;
            const r0 = 0.35;
            const p0: [number, number, number] = [
              Math.cos(a) * (gw - band * (0.5 + r0 * 0.5)),
              tc + Math.sin(a) * (gt - band * (0.5 + r0 * 0.5)),
              dS * 0.45,
            ];
            const p1: [number, number, number] = [
              Math.cos(a) * (gw - band * (0.5 - r0 * 0.5)),
              tc + Math.sin(a) * (gt - band * (0.5 - r0 * 0.5)),
              dS * 0.45,
            ];
            ink(
              ctx,
              SP([p0, p1]),
              paint(ARMS.gold, faceN(0), 1),
              g.pen(0.5),
              0.8,
            );
          }
        }
        const buckle = SP([
          [-H * 0.025, tc - gt - H * 0.01, dS * 0.5],
          [H * 0.025, tc - gt - H * 0.01, dS * 0.5],
          [H * 0.025, tc - gt + band + H * 0.01, dS * 0.5],
          [-H * 0.025, tc - gt + band + H * 0.01, dS * 0.5],
        ]);
        wash(ctx, buckle, paint(ARMS.gold, faceN(0)), 0.3);
        ink(ctx, buckle, L.ink, g.pen(0.3), 0.7, true);
        // The strap's shade side hatched.
        const shadeHalf = SP(
          ellipse(gw, gt, tc, dS * 0.4, Math.PI / 2, (Math.PI * 3) / 2, 16).map(
            ([w, t, d]) => [w * litZ, t, d] as [number, number, number],
          ),
        );
        hatch(
          ctx,
          shadeHalf,
          axisDeg + 40,
          1.6,
          g.pen(0.32),
          L.hatch,
          0.4,
          rng,
        );
      }
      ink(ctx, outer, L.ink, g.pen(0.42), 0.85, true);
      ink(ctx, inner, L.ink, g.pen(0.3), 0.6, true);

      // The shield, swelling to the eye, in narrow faces across.
      const outline = SP(shieldOutline(0));
      const strips2 = px < 12 ? 2 : px < 30 ? 4 : 8;
      ctx.save();
      trace(ctx, outline);
      ctx.clip();
      const tq = (t0 + t1) / 2 + H * 0.02;
      for (let i = 0; i < strips2; i++) {
        const w0 = -hw + (2 * hw * i) / strips2;
        const w1 = -hw + (2 * hw * (i + 1)) / strips2;
        const a = (w0 + w1) / (2 * hw);
        const n = faceN(a);
        const wm = (w0 + w1) / 2;
        // Quarterly: England in the first and fourth (dexter chief, the
        // shield's own right, is to starboard as she faces ahead),
        // Scotland in the second, Ireland in the third.
        const dexter = wm > 0;
        const chief = dexter ? ARMS.red : ARMS.gold;
        const base = dexter ? ARMS.blue : ARMS.red;
        const pad = H * 0.01;
        wash(
          ctx,
          SP([
            [w0 - pad * 0.2, tq, dAt(w0)],
            [w1 + pad * 0.2, tq, dAt(w1)],
            [w1 + pad * 0.2, t1 + pad, dAt(w1)],
            [w0 - pad * 0.2, t1 + pad, dAt(w0)],
          ]),
          paint(chief, n),
          0.4,
        );
        wash(
          ctx,
          SP([
            [w0 - pad * 0.2, t0 - pad, dAt(w0)],
            [w1 + pad * 0.2, t0 - pad, dAt(w1)],
            [w1 + pad * 0.2, tq, dAt(w1)],
            [w0 - pad * 0.2, tq, dAt(w0)],
          ]),
          paint(base, n),
          0.4,
        );
      }
      if (graver && share > 0.2) {
        // The quarters' lines.
        ink(
          ctx,
          SP([
            [0, t0, dAt(0)],
            [0, t1, dAt(0)],
          ]),
          L.ink,
          g.pen(0.32),
          0.6,
        );
        ink(
          ctx,
          SP([
            [-hw, tq, dAt(hw)],
            [hw, tq, dAt(hw)],
          ]),
          L.ink,
          g.pen(0.32),
          0.6,
        );
      }
      if (rich && share > 0.5) {
        // The charges, as a carver cuts them small: England's three lions
        // passant, Scotland's lion rampant, Ireland's harp; over all the
        // little shield of Hanover with its white horse.
        const lionGold = paint(ARMS.gold, faceN(0.4), 1);
        const lionW = Math.max(0.8, H * 0.018 * g.k);
        // England: the first quarter (dexter chief) and the fourth (sinister
        // base, its lions smaller as the shield rounds).
        for (const [qw, lo, hi] of [
          [hw * 0.5, tq, t1],
          [-hw * 0.5, t0 + H * 0.07, tq],
        ] as const) {
          for (let k = 0; k < 3; k++) {
            const t = hi - ((hi - lo) * (k + 0.7)) / 3.4;
            const half = hw * 0.3 * (qw < 0 ? 1 - 0.18 * k : 1);
            ink(
              ctx,
              SP([
                [qw - half, t, dAt(qw)],
                [qw + half * 0.7, t, dAt(qw)],
              ]),
              lionGold,
              lionW,
              0.95,
              false,
              "butt",
            );
          }
        }
        // Scotland (second, sinister chief): the red lion rampant.
        const sc = g.P.p(S(-hw * 0.5, (tq + t1) / 2, dAt(hw * 0.5)));
        ctx.beginPath();
        ctx.ellipse(
          sc[0],
          sc[1],
          Math.max(0.8, hw * 0.13 * g.k),
          Math.max(1, H * 0.038 * g.k),
          (axisDeg * Math.PI) / 180 + 0.3,
          0,
          Math.PI * 2,
        );
        ctx.fillStyle = paint(ARMS.red, faceN(-0.4), 1);
        ctx.fill();
        // Ireland (third, dexter base): the gilt harp.
        ink(
          ctx,
          SP([
            [hw * 0.32, tq - H * 0.025, dAt(hw * 0.5)],
            [hw * 0.62, tq - H * 0.045, dAt(hw * 0.5)],
            [hw * 0.66, tq - H * 0.12, dAt(hw * 0.5)],
            [hw * 0.36, t0 + H * 0.08, dAt(hw * 0.5)],
          ]),
          lionGold,
          Math.max(0.8, H * 0.014 * g.k),
          0.95,
        );
        // Hanover's little shield over all.
        const ih = H * 0.07;
        const iw = hw * 0.34;
        const inesc = SP([
          [-iw, tq + ih, dAt(0) + 0.01],
          [iw, tq + ih, dAt(0) + 0.01],
          [iw, tq - ih * 0.2, dAt(0) + 0.01],
          [0, tq - ih, dAt(0) + 0.01],
          [-iw, tq - ih * 0.2, dAt(0) + 0.01],
        ]);
        wash(ctx, inesc, paint(ARMS.red, faceN(0.05), 1), 0.3);
        ink(
          ctx,
          SP([
            [-iw * 0.45, tq - ih * 0.1, dAt(0) + 0.01],
            [iw * 0.35, tq + ih * 0.35, dAt(0) + 0.01],
          ]),
          paint(ARMS.ermine, faceN(0.05), 1),
          Math.max(0.8, H * 0.016 * g.k),
          0.95,
        );
        ink(ctx, inesc, L.ink, g.pen(0.3), 0.7, true);
      }
      if (graver) {
        // The shade side of the swell, cut with the graver.
        const shade = SP(
          shieldOutline(0).filter(([w]) => w * litZ <= hw * 0.15),
        );
        hatch(
          ctx,
          shade,
          axisDeg + 6,
          fine ? 2.0 : 1.7,
          g.pen(0.36),
          L.hatch,
          0.42,
          rng,
        );
      }
      ctx.restore();
      // The rim: a lit edge on the sun's side, the contour heavier in shade.
      if (graver) {
        const rim = SP(
          shieldOutline(H * 0.012).filter(([w]) => w * litZ >= -hw * 0.2),
        );
        ink(
          ctx,
          rim,
          paint(ARMS.gold, faceN(0.7 * litZ), 0.6),
          g.pen(0.5),
          0.8,
        );
      }
      ink(ctx, outline, L.ink, g.pen(0.45), 0.9, true);
      if (graver)
        ink(
          ctx,
          SP(shieldOutline(0).filter(([w]) => w * litZ <= 0)),
          L.ink,
          g.pen(0.7),
          0.9,
        );

      // The crown: its band, the arches over the crimson cap, the orb and
      // the cross on top.
      const tb = tc + gt - H * 0.035;
      const cw = H * 0.12;
      const bh = H * 0.045;
      const dC = dS * 0.9;
      const dome: [number, number, number][] = [];
      for (let i = 0; i <= 16; i++) {
        const a = (Math.PI * i) / 16;
        const lift = Math.sin(a) * (1 - 0.18 * Math.sin(a) ** 8);
        dome.push([Math.cos(a) * cw * 0.94, tb + bh + H * 0.13 * lift, dC]);
      }
      const domeP = SP(dome);
      wash(ctx, domeP, paint(ARMS.red, faceN(0, 0.2)), 0.3);
      if (graver)
        hatch(
          ctx,
          SP(dome.filter(([w]) => w * litZ <= cw * 0.2)),
          axisDeg + 30,
          1.5,
          g.pen(0.32),
          L.hatch,
          0.4,
          rng,
        );
      const gilt = (a: number) => paint(ARMS.gold, faceN(a, 0.2));
      const archW = Math.max(1, H * 0.022 * g.k);
      if (px >= 12) {
        // The arches: round the dome and up its middle, gilt on ink.
        ink(ctx, domeP, L.ink, archW + g.pen(0.7), 0.85);
        ink(ctx, domeP, gilt(0.3 * litZ), archW, 1);
        const spine = SP([
          [0, tb + bh, dC + 0.02],
          [0, tb + bh + H * 0.13, dC + 0.02],
        ]);
        ink(ctx, spine, L.ink, archW + g.pen(0.7), 0.85);
        ink(ctx, spine, gilt(0), archW, 1);
      } else ink(ctx, domeP, L.ink, g.pen(0.38), 0.8, true);
      const bandP = SP([
        [-cw, tb, dC],
        [cw, tb, dC],
        [cw, tb + bh, dC],
        [-cw, tb + bh, dC],
      ]);
      wash(ctx, bandP, gilt(0.4 * litZ), 0.3);
      ink(ctx, bandP, L.ink, g.pen(0.38), 0.85, true);
      if (rich) {
        // The band's stones and the pearls along the arches.
        for (const k of [-0.6, 0, 0.6]) {
          const p = g.P.p(S(k * cw, tb + bh / 2, dC + 0.01));
          ctx.beginPath();
          ctx.arc(p[0], p[1], Math.max(0.6, H * 0.012 * g.k), 0, Math.PI * 2);
          ctx.fillStyle = paint(k === 0 ? ARMS.red : ARMS.blue, faceN(0), 1);
          ctx.fill();
        }
        for (let i = 2; i <= 14; i += 3) {
          const [w, t] = dome[i];
          const p = g.P.p(S(w, t, dC + 0.02));
          ctx.beginPath();
          ctx.arc(p[0], p[1], Math.max(0.5, H * 0.008 * g.k), 0, Math.PI * 2);
          ctx.fillStyle = paint(ARMS.ermine, faceN(w / cw), 1);
          ctx.fill();
        }
      }
      // The orb and the cross.
      const ot = tb + bh + H * 0.13 + H * 0.022;
      const oc = g.P.p(S(0, ot, dC));
      const orr = Math.max(0.7, H * 0.024 * g.k);
      ctx.beginPath();
      ctx.arc(oc[0], oc[1], orr, 0, Math.PI * 2);
      ctx.fillStyle = gilt(0.3 * litZ);
      ctx.fill();
      ctx.lineWidth = g.pen(0.3);
      ctx.strokeStyle = L.ink;
      ctx.globalAlpha = 0.8;
      ctx.stroke();
      ctx.globalAlpha = 1;
      if (px >= 12) {
        const cross1 = SP([
          [0, ot + H * 0.02, dC],
          [0, ot + H * 0.075, dC],
        ]);
        const cross2 = SP([
          [-H * 0.02, ot + H * 0.052, dC],
          [H * 0.02, ot + H * 0.052, dC],
        ]);
        for (const c of [cross1, cross2]) {
          ink(ctx, c, L.ink, archW + g.pen(0.5), 0.85);
          ink(ctx, c, gilt(0), archW * 0.8, 1);
        }
      }

      // The motto's scroll under the shield, its ends curled.
      const sw = H * 0.31;
      const sh = H * 0.028;
      const mid = (w: number) => H * 0.12 + H * 0.05 * (w / sw) ** 2;
      const top: [number, number, number][] = [];
      const bot: [number, number, number][] = [];
      for (let i = 0; i <= 16; i++) {
        const w = -sw + (2 * sw * i) / 16;
        top.push([w, mid(w) + sh, dS * 1.1]);
        bot.push([w, mid(w) - sh, dS * 1.1]);
      }
      const scroll = SP([...top, ...bot.reverse()]);
      wash(ctx, scroll, paint(ARMS.blue, faceN(0, -0.3)), 0.3);
      if (rich)
        for (let i = 1; i < 16; i++) {
          if (i === 8) continue;
          const w = -sw + (2 * sw * i) / 16;
          ink(
            ctx,
            SP([
              [w - sw * 0.03, mid(w), dS * 1.12],
              [w + sw * 0.03, mid(w), dS * 1.12],
            ]),
            paint(ARMS.gold, faceN(0), 1),
            g.pen(0.55),
            0.8,
          );
        }
      ink(ctx, scroll, L.ink, g.pen(0.4), 0.85, true);
      if (graver)
        for (const s of [-1, 1] as const) {
          const curl: [number, number, number][] = [];
          for (let i = 0; i <= 8; i++) {
            const a = (i / 8) * Math.PI * 1.5;
            curl.push([
              s * (sw + Math.sin(a) * sh * 1.6),
              mid(sw) + Math.cos(a) * sh * 1.6,
              dS * 1.1,
            ]);
          }
          ink(ctx, SP(curl), L.ink, g.pen(0.45), 0.8);
        }
    };

    // Far to near: the far cupid, the arms, the near cupid.
    cupid(-eyeZ);
    arms();
    cupid(eyeZ);
    return;
  }

  if (kind === "group") {
    // A pair of wings behind the middle figure's shoulders, feathered.
    const W = H * 0.62;
    const shoulder = at(H * 0.74, 0);
    for (const s of [-1, 1] as const) {
      const pts: V3[] = [at(H * 0.66, s * 0.06 * H)];
      for (let i = 0; i <= 10; i++) {
        const th = (Math.PI * i) / 10;
        // From the shoulder up and out, the tips swept back and down.
        const tt = 0.7 + 0.42 * Math.sin(th) + 0.1 * (i / 10);
        const uu = s * (0.08 + 0.42 * (1 - Math.cos(th)) * 0.62) * W;
        pts.push(at(H * tt, uu));
      }
      pts.push(at(H * 0.62, s * W * 0.42));
      const wing = g.pts(pts);
      const sWing = s * 0.7;
      wash(ctx, wing, fillAt(sWing, 0.2), 0.3);
      if (graver) {
        // The feathers: strokes fanning from the shoulder.
        const sp = g.P.p(shoulder);
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(wing[0][0], wing[0][1]);
        for (const p of wing) ctx.lineTo(p[0], p[1]);
        ctx.closePath();
        ctx.clip();
        const n = fine ? 9 : 5;
        for (let i = 0; i < n; i++) {
          const th = (Math.PI * (i + 0.5)) / n;
          const tip: P2 = g.P.p(
            at(
              H * (0.72 + 0.45 * Math.sin(th)),
              s * (0.1 + 0.5 * (1 - Math.cos(th)) * 0.62) * W,
            ),
          );
          ink(ctx, [sp, tip], L.ink, g.pen(0.28), 0.5);
        }
        ctx.restore();
        if (darkness(sWing) > 0.12)
          hatch(
            ctx,
            wing,
            axisDeg + 30 * s,
            Math.max(1.3, 2.3 - darkness(sWing)),
            g.pen(0.3),
            L.hatch,
            0.3 + 0.35 * darkness(sWing),
            rng,
          );
      }
      ink(ctx, wing, L.ink, g.pen(0.4), 0.8, true);
    }
    // The two figures at the sides, a little lower and behind, then the
    // middle one, taller, in front.
    const flank = (u: number): Body => ({
      u,
      h: H * 0.84,
      hw: H * 0.13,
      shape: DRAPED,
    });
    body(flank(-sunSide * H * 0.17), true);
    body(flank(sunSide * H * 0.17), true);
    body({ u: 0, h: H, hw: H * 0.15, shape: DRAPED }, true, { arm: true });
    // A cloud of drapery in front of their lower halves, so the three read
    // as one carved group, not three posts.
    const cloud: V3[] = [];
    // Four round billows along the top, the sides narrowing to the knee.
    const billows = 4;
    for (let k = 0; k < billows; k++) {
      const s0 = -1 + (2 * k) / billows;
      for (let i = 0; i <= 8; i++) {
        const th = (Math.PI * i) / 8;
        const s = s0 + ((1 - Math.cos(th)) / 2) * (2 / billows);
        const lift = Math.sin(th) * 0.06 + 0.02 * (1 - Math.abs(s));
        cloud.push(at(H * (0.34 + lift), s * H * 0.34));
      }
    }
    cloud.push(at(H * 0.16, H * 0.3), at(0, H * 0.14), at(0, -H * 0.14));
    cloud.push(at(H * 0.16, -H * 0.3));
    const cp = g.pts(cloud);
    wash(ctx, cp, fillAt(0.2 * sunSide, 0.2), 0.3);
    if (graver) {
      const shadeHalf = g.pts([
        at(H * 0.42, 0),
        at(H * 0.42, -sunSide * H * 0.36),
        at(H * 0.16, -sunSide * H * 0.3),
        at(0, -sunSide * H * 0.14),
        at(0, 0),
      ]);
      ctx.save();
      trace(ctx, cp);
      ctx.clip();
      hatch(ctx, shadeHalf, axisDeg + 20, 1.6, g.pen(0.38), L.hatch, 0.6, rng);
      if (fine) {
        hatch(ctx, cp, axisDeg - 35, 2.8, g.pen(0.3), L.hatch, 0.25, rng);
        // The folds of the cloud, curling across.
        for (const t of [0.18, 0.3]) {
          const fold: V3[] = [];
          for (let s = -0.9; s <= 0.91; s += 0.15)
            fold.push(at(H * (t + 0.04 * Math.sin(s * 7)), s * H * 0.34));
          ink(ctx, g.pts(fold), L.ink, g.pen(0.35), 0.55);
        }
      }
      ctx.restore();
    }
    ink(ctx, cp, L.ink, g.pen(0.45), 0.85, true);
    return;
  }

  if (kind === "lion") {
    const b: Body = { u: 0, h: H, hw: H * 0.2, shape: LION };
    body(b, false, { head: false });
    const hd = LION.head;
    const c = at(H * hd.t, hd.fwd * fwd * b.hw);
    // The maned head: a mass of locks in five lobes, flowing aft and down
    // from the face, the muzzle forward out of it.
    const back = -fwd; // aft, in `across` units, seen abeam
    const mane: V3[] = [];
    for (let i = 0; i < 40; i++) {
      const th = (Math.PI * 2 * i) / 40;
      const lobe = 1 + 0.16 * Math.max(0, Math.cos(th * 5 + 0.4));
      // Fuller aft and below, where the mane falls.
      const aftward = Math.max(0, Math.cos(th) * back) * 0.45;
      const rr = H * hd.r * (1.2 * lobe + aftward);
      mane.push(
        add(
          c,
          add(
            mul(axis, Math.sin(th) * rr * 1.05),
            mul(across, Math.cos(th) * rr),
          ),
        ),
      );
    }
    const mp = g.pts(mane);
    wash(ctx, mp, fillAt(-0.1 * sunSide, 0.2), 0.3);
    if (graver) {
      ctx.save();
      trace(ctx, mp);
      ctx.clip();
      // The locks: curved strokes falling aft from the face.
      const n = fine ? 14 : 8;
      for (let i = 0; i < n; i++) {
        const th = Math.PI * (0.15 + (1.7 * i) / n);
        const r0 = H * hd.r * 0.55;
        const r1 = H * hd.r * 1.5;
        const lock: V3[] = [];
        for (let k = 0; k <= 4; k++) {
          const rr = r0 + ((r1 - r0) * k) / 4;
          const tt = th + 0.25 * back * (k / 4);
          lock.push(
            add(
              c,
              add(mul(axis, Math.sin(tt) * rr), mul(across, Math.cos(tt) * rr)),
            ),
          );
        }
        ink(ctx, g.pts(lock), L.ink, g.pen(0.34), 0.6);
      }
      const shadeHalf = mane.filter(
        (v) => dot(sub(v, c), across) * sunSide <= 0,
      );
      if (shadeHalf.length > 2)
        hatch(
          ctx,
          g.pts([c, ...shadeHalf]),
          axisDeg + 30,
          1.5,
          g.pen(0.36),
          L.hatch,
          0.55,
          rng,
        );
      ctx.restore();
    }
    ink(ctx, mp, L.ink, g.pen(0.42), 0.85, true);
    if (px >= 14) {
      // The face and muzzle, forward and a little down.
      const fc = add(
        c,
        add(mul(across, fwd * H * hd.r * 0.55), mul(axis, -H * hd.r * 0.15)),
      );
      const muzzle: V3[] = [];
      for (let i = 0; i < 16; i++) {
        const th = (Math.PI * 2 * i) / 16;
        const rx =
          H *
          hd.r *
          (0.62 + 0.18 * Math.max(0, Math.cos(th) * Math.sign(fwd || 1)));
        const ry = H * hd.r * 0.55;
        muzzle.push(
          add(
            fc,
            add(mul(axis, Math.sin(th) * ry), mul(across, Math.cos(th) * rx)),
          ),
        );
      }
      const fp = g.pts(muzzle);
      wash(ctx, fp, fillAt(0.4 * sunSide, 0.1), 0.3);
      ink(ctx, fp, L.ink, g.pen(0.38), 0.85, true);
      if (fine) {
        // The eye and the mouth's line.
        const eye = g.P.p(
          add(
            fc,
            add(mul(axis, H * hd.r * 0.15), mul(across, fwd * H * hd.r * 0.1)),
          ),
        );
        ctx.beginPath();
        ctx.arc(
          eye[0],
          eye[1],
          Math.max(0.6, H * hd.r * 0.09 * g.k),
          0,
          Math.PI * 2,
        );
        ctx.fillStyle = L.ink;
        ctx.fill();
        ink(
          ctx,
          g.pts([
            add(
              fc,
              add(
                mul(axis, -H * hd.r * 0.25),
                mul(across, fwd * H * hd.r * 0.15),
              ),
            ),
            add(
              fc,
              add(
                mul(axis, -H * hd.r * 0.2),
                mul(across, fwd * H * hd.r * 0.7),
              ),
            ),
          ]),
          L.ink,
          g.pen(0.35),
          0.75,
        );
      }
    }
    const top = H * (hd.t + hd.r);
    const cu = hd.fwd * fwd * b.hw;
    const w = H * 0.085;
    const crown: V3[] = [
      at(top - H * 0.01, cu - w),
      at(top + H * 0.08, cu - w * 1.1),
      at(top + H * 0.04, cu - w * 0.45),
      at(top + H * 0.1, cu),
      at(top + H * 0.04, cu + w * 0.45),
      at(top + H * 0.08, cu + w * 1.1),
      at(top - H * 0.01, cu + w),
    ];
    const cp = g.pts(crown);
    wash(ctx, cp, fillAt(0.3 * sunSide, 0.5), 0.3);
    ink(ctx, cp, L.ink, g.pen(0.35), 0.85, true);
    return;
  }

  if (kind === "billet") {
    // A small craft's billet head: a scroll curling over on the knee.
    const pts: V3[] = [];
    for (let i = 0; i <= 14; i++) {
      const a = (i / 14) * Math.PI * 1.6;
      const r = H * 0.32 * (1 - i / 22);
      pts.push(
        at(
          H * 0.55 + Math.sin(a) * r,
          Math.max(-0.5, fwd) * H * 0.1 + Math.cos(a) * r * 0.9,
        ),
      );
    }
    ink(ctx, g.pts(pts), L.ink, g.pen(0.9), 0.9);
    ink(ctx, g.pts(pts), fillAt(0.2 * sunSide, 0.3), g.pen(0.5), 0.9);
    return;
  }

  body({ u: 0, h: H, hw: H * 0.17, shape: DRAPED }, true, { arm: true });
}
