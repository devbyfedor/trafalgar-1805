import type { Gfx } from "./gfx";
import { hatch, ink, trace, wash } from "./kit";
import { lin, mixRgb, tone } from "./light";
import { add, cross, dot, mul, norm, type P2, sub, type V3 } from "./math";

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

type Kind = "figure" | "group" | "lion" | "billet" | "none";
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
}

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
      pts.push(at(t * b.h, l + ((r - l) * (s1 + 1)) / 2));
    }
    for (let i = SAMPLES; i >= 0; i--) {
      const t = (top * i) / SAMPLES;
      const [l, r] = edges(b, t);
      pts.push(at(t * b.h, l + ((r - l) * (s0 + 1)) / 2));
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
      pts.push(at(t * b.h, s < 0 ? l : r));
    }
    return pts;
  };

  /** A head: a ball toned by the sun, a crescent of shade, the shadow under it. */
  const head = (b: Body): void => {
    const hd = b.shape.head;
    const r0 = hd.r * b.h;
    const c = at(hd.t * b.h, b.u + hd.fwd * fwd * b.hw);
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
      const n0 = at(y, b.u - r0 * 0.6);
      const n1 = at(y, b.u + r0 * 0.6);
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
      at(0.78 * b.h, b.u + (fwd * 0.6 + across0 * 0.55) * b.hw),
      at(0.76 * b.h, b.u + (fwd * 1.2 + across0 * 0.75) * b.hw),
      at(0.73 * b.h, b.u + (fwd * 1.75 + across0 * 0.35) * b.hw),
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
            pts.push(at(t * b.h, l + ((r - l) * (w + 1)) / 2));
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
              at(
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
