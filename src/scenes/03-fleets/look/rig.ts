import { buildRig, type MastLayout } from "@/components/ship/geometry/rig";
import type {
  HeadsailId,
  MastId,
  MastSpec,
  YardId,
  YardSpec,
} from "@/components/ship/types";
import { type Gfx, Layer } from "./gfx";
import { hair, ink, wash } from "./kit";
import {
  canvasTone,
  css,
  irradiance,
  lin,
  printed,
  type RGB,
  tone,
} from "./light";
import {
  add,
  cross,
  dot,
  lerp3,
  mul,
  norm,
  type P2,
  RAD,
  sub,
  type V3,
} from "./math";
import type { FlagShow, SquareState } from "./types";

/**
 * The rig, drawn in three dimensions from scene 1's masts and yards
 * (`components/ship/geometry/rig.ts`: the masts' rake, heights and
 * diameters; the yards' true lengths): the masts with their tops and
 * crosstrees, the yards braced round about the masts, the square sails
 * bellied between them, the studding sails out beyond the yardarms, the
 * headsails and the spanker, the standing and running rigging, and the
 * flags as cloth in the wind.
 */

const YARDARM: Partial<Record<YardId, number>> = {
  course: 0.065,
  crossjack: 0.05,
  topsail: 0.08,
  mizzenTopsail: 0.08,
};
const BELLY: Partial<Record<YardId, number>> = {
  course: 0.075,
  topsail: 0.06,
  mizzenTopsail: 0.06,
  topgallant: 0.045,
  royal: 0.045,
  mizzenTopgallant: 0.045,
};

const v3 = (p: readonly [number, number], z = 0): V3 => [p[0], p[1], z];

/** What the rig's reach is computed from: a drawing's givens, without its canvas. */
export type Reach = Pick<Gfx, "hull" | "moment" | "type" | "wind">;

interface YardPlace {
  spec: YardSpec;
  centre: V3;
  /** Toward the starboard yardarm. */
  s: V3;
  /** The forward face's normal of a sail bent to it. */
  n: V3;
  half: number;
}

interface MastPlace {
  id: MastId;
  spec: MastSpec;
  lay: MastLayout;
  yards: YardPlace[];
  topBreadth: number;
  /** Its shrouds and backstays above the rail, laid with its sails. */
  rigging: (() => void)[];
}

/**
 * A yard's bracing. A mast whose sails lie aback (a ship lying to) has all
 * its yards braced aback together, so a topsail and the yard that holds its
 * sheets never twist apart.
 */
function braceOf(g: Reach, mast: MastId, _yard: YardId): number {
  const base = g.moment.brace[mast];
  const aback = Object.entries(g.moment.square).some(
    ([key, st]) => key.startsWith(`${mast}.`) && st?.aback,
  );
  return aback ? -base * 0.35 : base;
}

function stateOf(g: Reach, mast: MastId, yard: YardId): SquareState {
  return g.moment.square[`${mast}.${yard}`] ?? { set: true };
}

function places(g: Reach): MastPlace[] {
  const rig = buildRig(g.hull.spec);
  const out: MastPlace[] = [];
  for (const m of g.hull.spec.rig.masts) {
    const lay = rig.masts.get(m.id);
    if (!lay) continue;
    const yards = m.yards
      .filter((y) => stateOf(g, m.id, y.id).crossed !== false)
      .map((y): YardPlace => {
        const onLower = y.id === "course" || y.id === "crossjack";
        const onTop = y.id === "topsail" || y.id === "mizzenTopsail";
        const st = stateOf(g, m.id, y.id);
        let yy = y.y;
        if (st.reefs && y.sail?.reefStep) {
          const below = m.yards[m.yards.indexOf(y) - 1];
          const depth = below ? y.y - below.y : 8;
          yy -= st.reefs * y.sail.reefStep * depth;
        }
        if (!st.set && onTop) {
          // A topsail yard comes down on its cap when the sail is furled.
          yy = Math.max(m.topY + 1.2, yy - (yy - m.topY) * 0.65);
        }
        const axis = onLower
          ? lay.lowerAt(yy)
          : onTop
            ? lay.topmastAt(yy)
            : lay.topgallantAt(yy);
        const b = braceOf(g, m.id, y.id) * RAD;
        const s: V3 = [-Math.sin(b), 0, Math.cos(b)];
        const n: V3 = [Math.cos(b), 0, Math.sin(b)];
        const fwd = 0.15 + y.diameter / 2;
        return {
          spec: { ...y, y: yy },
          centre: [axis[0] + fwd, yy, 0],
          s,
          n,
          half: y.length / 2,
        };
      });
    out.push({
      id: m.id,
      spec: m,
      lay,
      yards,
      topBreadth: m.topWidth * 1.3,
      rigging: [],
    });
  }
  return out;
}

export function rigItems(g: Gfx): void {
  const masts = places(g);
  for (const m of masts) shrouds(g, m);
  for (const m of masts) mastGroup(g, m);
  stays(g, masts);
  running(g, masts);
  bowsprit(g);
  headsails(g);
  const sp = spanker(g, masts);
  studding(g, masts);
  flags(g, masts, sp);
}

// ---- Spars ------------------------------------------------------------------

/** A round spar from a to b, its diameters at each end, shaded across. */
function spar(
  g: Gfx,
  a: V3,
  b: V3,
  da: number,
  db: number,
  pigment: string,
): void {
  const ctx = g.ctx;
  const pa = g.P.p(a);
  const pb = g.P.p(b);
  const dx = pb[0] - pa[0];
  const dy = pb[1] - pa[1];
  const l = Math.hypot(dx, dy) || 1;
  const nx = -dy / l;
  const ny = dx / l;
  const wa = Math.max(0.7, da * g.k) / 2;
  const wb = Math.max(0.55, db * g.k) / 2;
  const quad: P2[] = [
    [pa[0] + nx * wa, pa[1] + ny * wa],
    [pb[0] + nx * wb, pb[1] + ny * wb],
    [pb[0] - nx * wb, pb[1] - ny * wb],
    [pa[0] - nx * wa, pa[1] - ny * wa],
  ];
  // The two flanks' normals: the screen's sideways direction in ship space.
  const axis = norm(sub(b, a));
  const side = norm(cross(axis, g.c));
  const n1 = norm(add(mul(side, 0.8), mul(g.c, 0.6)));
  const n2 = norm(add(mul(side, -0.8), mul(g.c, 0.6)));
  const c1 = g.fill("hull", tone(g.L, pigment, n1));
  const c2 = g.fill("hull", tone(g.L, pigment, n2));
  if (wa + wb > 2.2) {
    // Which flank lies on the quad's +n side on screen.
    const sp = g.P.p(add(a, side));
    const on = (sp[0] - pa[0]) * nx + (sp[1] - pa[1]) * ny > 0;
    const gr = ctx.createLinearGradient(
      pa[0] + nx * wa,
      pa[1] + ny * wa,
      pa[0] - nx * wa,
      pa[1] - ny * wa,
    );
    gr.addColorStop(0, on ? c1 : c2);
    gr.addColorStop(1, on ? c2 : c1);
    wash(ctx, quad, gr, 0.3);
    if (g.k > 3) ink(ctx, quad, g.L.ink, g.pen(0.38), 0.7, true);
  } else {
    wash(ctx, quad, g.fill("hull", tone(g.L, pigment, g.c)), 0.3);
  }
}

function mastGroup(g: Gfx, m: MastPlace): void {
  const { spec, lay } = m;
  const paint = g.type.paint;
  const L = g.L;
  const nLow = m.yards[0]?.n ?? [1, 0, 0];
  const foreFace = dot(nLow, g.c) > 0;
  const near = g.P.near(v3(lay.lowerAt(spec.topY), 0));

  const masts = () => {
    const ctx = g.ctx;
    const dL = spec.diameters.lower;
    const dT = spec.diameters.topmast;
    const dG = spec.diameters.topgallant;
    const deck = g.hull.rail(spec.x) - g.type.form.bulwark;
    // Lower mast (its own colour), masthead dark above the top.
    spar(
      g,
      v3(lay.lowerAt(deck)),
      v3(lay.lowerAt(spec.topY)),
      dL,
      dL * 0.86,
      paint.lowerMast,
    );
    spar(
      g,
      v3(lay.lowerAt(spec.topY)),
      v3(lay.lowerAt(spec.lowerHeadY)),
      dL * 0.8,
      dL * 0.74,
      paint.sparDark,
    );
    // Hoops: yellow on the British (with the mast), black on the allies.
    if (g.k > 1.6) {
      for (let y = spec.deckY + 4.5; y < spec.topY - 1; y += 3.2) {
        const c = v3(lay.lowerAt(y));
        const side = norm(cross([0, 1, 0], g.c));
        const a = g.P.p(add(c, mul(side, dL * 0.5)));
        const b = g.P.p(add(c, mul(side, -dL * 0.5)));
        hair(
          ctx,
          a,
          b,
          g.fill("hull", tone(L, paint.hoops, g.c)),
          Math.max(0.6, 0.13 * g.k),
          0.95,
        );
      }
    }
    spar(
      g,
      v3(lay.topmastAt(spec.topY - 0.6)),
      v3(lay.topmastAt(spec.topmastHeadY)),
      dT,
      dT * 0.7,
      paint.spar,
    );
    spar(
      g,
      v3(lay.topmastAt(spec.crosstreesY)),
      v3(lay.topmastAt(spec.topmastHeadY)),
      dT * 0.75,
      dT * 0.68,
      paint.sparDark,
    );
    spar(
      g,
      v3(lay.topgallantAt(spec.crosstreesY - 0.5)),
      v3(lay.topgallantAt(spec.truckY)),
      dG,
      dG * 0.5,
      paint.spar,
    );
    // The top: a D-shaped platform on the trestle trees.
    const cx = lay.lowerAt(spec.topY)[0];
    const tw = spec.topWidth;
    const B = m.topBreadth / 2;
    const rim: V3[] = [];
    rim.push([cx - 0.3 * tw, spec.topY, -B]);
    for (let i = 0; i <= 12; i++) {
      const a = -Math.PI / 2 + (Math.PI * i) / 12;
      rim.push([cx - 0.3 * tw + Math.cos(a) * tw, spec.topY, Math.sin(a) * B]);
    }
    rim.push([cx - 0.3 * tw, spec.topY, B]);
    const topFace = g.pts(rim);
    const under = g.pts(rim.map((p): V3 => [p[0], p[1] - 0.38, p[2]]));
    const topCol = g.fill(
      "hull",
      tone(L, paint.sparDark, [0, g.c[1] >= 0 ? 1 : -1, 0]),
    );
    if (g.c[1] < 0.3) {
      // Its rim seen edge-on: draw the band between the two outlines.
      const band: P2[] = [...topFace, ...[...under].reverse()];
      wash(g.ctx, band, g.fill("hull", tone(L, paint.sparDark, g.c)), 0.3);
    }
    wash(g.ctx, topFace, topCol, 0.3);
    ink(g.ctx, topFace, L.ink, g.pen(0.45), 0.8, true);
    // Crosstrees at the topmast head.
    const ct = spec.crosstreesY;
    const cc = v3(lay.topmastAt(ct));
    const ctB = B * 0.55;
    ink(
      ctx,
      g.pts([
        [cc[0], ct, -ctB],
        [cc[0], ct, ctB],
      ]),
      L.ink,
      Math.max(g.pen(0.7), 0.22 * g.k),
      0.9,
    );
    ink(
      ctx,
      g.pts([
        [cc[0] - 0.39 * tw * 0.5, ct, 0],
        [cc[0] + 0.39 * tw * 0.5, ct, 0],
      ]),
      L.ink,
      Math.max(g.pen(0.6), 0.2 * g.k),
      0.9,
    );
  };

  const sails = () => {
    for (let i = m.yards.length - 1; i >= 0; i--) {
      const y = m.yards[i];
      const st = stateOf(g, m.id, y.spec.id);
      if (!y.spec.sail || !st.set) continue;
      squareSail(g, m, i, st);
    }
  };

  const yards = () => {
    for (let i = 0; i < m.yards.length; i++) {
      const y = m.yards[i];
      const a = add(y.centre, mul(y.s, -y.half));
      const b = add(y.centre, mul(y.s, y.half));
      const d = y.spec.diameter;
      spar(g, a, y.centre, d * 0.43, d, paint.sparDark);
      spar(g, y.centre, b, d, d * 0.43, paint.sparDark);
      const st = stateOf(g, m.id, y.spec.id);
      if (y.spec.sail && !st.set) furled(g, y);
    }
  };

  // Shrouds and backstays stand abaft the mast: behind the sails when the
  // eye sees their fore faces, in front of them when it sees their after
  // faces (from abaft).
  const rigging = () => {
    for (const r of m.rigging) r();
  };
  g.add(Layer.Rig, near, () => {
    if (foreFace) {
      rigging();
      masts();
      sails();
      yards();
    } else {
      sails();
      masts();
      rigging();
      yards();
    }
  });
}

/** A furled sail: a pale roll along the top of its yard, with its gaskets. */
function furled(g: Gfx, y: YardPlace): void {
  const ctx = g.ctx;
  const L = g.L;
  // The roll, lumpy where the gaskets bind it, toned as the canvas facing
  // the eye (not lit from above as a white capsule), with butt ends.
  const n = norm(add(g.c, [0, 0.35, 0]));
  const col = g.fill("sails", canvasTone(L, g.type.paint.canvas, n, 0.1));
  const shade = g.fill(
    "sails",
    canvasTone(L, g.type.paint.canvas, norm(add(g.c, [0, -0.6, 0])), 0.1),
  );
  const steps = 14;
  const top: P2[] = [];
  const bot: P2[] = [];
  const d = y.spec.diameter;
  for (let i = 0; i <= steps; i++) {
    const t = -0.86 + (1.72 * i) / steps;
    const c = add(y.centre, mul(y.s, y.half * t));
    const bulge =
      d * (1.15 + 0.35 * Math.cos(i * 2.3)) * (1 - 0.45 * Math.abs(t));
    top.push(g.P.p(add(c, [0, d * 0.45 + bulge, 0])));
    bot.push(g.P.p(add(c, [0, d * 0.1, 0])));
  }
  const roll: P2[] = [...top, ...[...bot].reverse()];
  wash(ctx, roll, col, 0.4);
  if (g.k > 2.4) {
    const under: P2[] = [
      ...bot,
      ...[...bot]
        .reverse()
        .map(([x, yy]): P2 => [x, yy - Math.max(0.6, d * 0.4 * g.k)]),
    ];
    wash(ctx, under, shade, 0.2);
  }
  ink(ctx, roll, L.ink, g.pen(0.5), 0.85, true);
  if (g.k > 2.6)
    for (let i = 2; i < steps; i += 3)
      hair(ctx, top[i], bot[i], L.hatch, g.pen(0.4), 0.6);
}

// ---- Square sails ------------------------------------------------------------

/** A sail's surface: corners and the belly, sampled. */
interface Sheet {
  at(u: number, v: number): V3;
  n: V3;
  height: number;
}

function sheetOf(
  head: [V3, V3],
  foot: [V3, V3],
  n: V3,
  belly: number,
  roach: number,
  shiver: boolean,
): Sheet {
  const height = (head[0][1] + head[1][1] - foot[0][1] - foot[1][1]) / 2;
  return {
    n,
    height,
    at(u, v) {
      const top = lerp3(head[0], head[1], u);
      const bot = lerp3(foot[0], foot[1], u);
      const p = lerp3(top, bot, v);
      const su = Math.sin(Math.PI * u);
      let b =
        belly *
        height *
        (Math.sin(Math.PI * v ** 0.8) + 0.25 * v ** 4 * su) *
        su ** 0.75 *
        1.55;
      if (shiver)
        b =
          b * 0.25 +
          0.08 * height * Math.sin(u * 9 + v * 4) * su * Math.sin(Math.PI * v);
      const lift = roach * v ** 6 * su;
      return [p[0] + n[0] * b, p[1] + n[1] * b + lift, p[2] + n[2] * b];
    },
  };
}

function squareSail(g: Gfx, m: MastPlace, i: number, st: SquareState): void {
  const y = m.yards[i];
  const sail = y.spec.sail;
  if (!sail) return;
  const marg = YARDARM[y.spec.id] ?? 0.07;
  const hh = y.half * (1 - 2 * marg);
  const headUp: V3 = [0, 0.1, 0];
  const H0 = add(add(y.centre, mul(y.s, -hh)), headUp);
  const H1 = add(add(y.centre, mul(y.s, hh)), headUp);
  let F0: V3;
  let F1: V3;
  const below = m.yards[i - 1];
  const isCourse = y.spec.id === "course" || y.spec.id === "crossjack";
  if (isCourse || !below) {
    const rail = g.hull.rail(y.centre[0]);
    const footY = Math.max(rail + 0.9, y.spec.y - (sail.drop ?? 10));
    const flare = hh + 0.3;
    F0 = [y.centre[0] - y.s[0] * flare, footY, -y.s[2] * flare];
    F1 = [y.centre[0] + y.s[0] * flare, footY, y.s[2] * flare];
  } else {
    const mf =
      below.spec.id === "course" || below.spec.id === "crossjack"
        ? 0.05
        : 0.062;
    const fh = below.half * (1 - 2 * mf);
    const fu: V3 = [0, 0.16, 0];
    F0 = add(add(below.centre, mul(below.s, -fh)), fu);
    F1 = add(add(below.centre, mul(below.s, fh)), fu);
  }
  const nAvg = norm(below && !isCourse ? add(y.n, below.n) : y.n);
  const n = st.aback ? mul(nAvg, -1) : nAvg;
  const belly = (BELLY[y.spec.id] ?? 0.055) * (st.aback ? 0.7 : 1);
  const sheet = sheetOf(
    [H0, H1],
    [F0, F1],
    n,
    belly,
    sail.footRoach,
    !!st.shiver,
  );
  paintSheet(g, sheet, {
    cloths: Math.max(4, Math.round((hh * 2) / 0.57)),
    reefs: sail.reefBands,
    reefStep: sail.reefStep ?? (isCourse ? 1 / 6 : 1 / 8),
    middle: !!sail.middleBand,
    seed: `${m.id}${y.spec.id}`,
  });
}

interface SheetDress {
  cloths: number;
  reefs: number;
  reefStep: number;
  middle: boolean;
  seed: string;
}

/** Lays a sail: its wash graded by the light across the belly, its cloths cut in ink. */
function paintSheet(g: Gfx, sheet: Sheet, dress: SheetDress): void {
  const ctx = g.ctx;
  const L = g.L;
  const nu = g.k > 3 ? 10 : 6;
  const nv = g.k > 3 ? 8 : 5;
  const grid: V3[][] = [];
  for (let j = 0; j <= nv; j++) {
    const row: V3[] = [];
    for (let i = 0; i <= nu; i++) row.push(sheet.at(i / nu, j / nv));
    grid.push(row);
  }
  const P = grid.map((row) => row.map((p) => g.P.p(p)));
  // Which face is seen: its normal turned toward the eye.
  const faceN = (i: number, j: number): V3 => {
    const a = grid[j][i];
    const b = grid[j][i + 1];
    const c = grid[j + 1][i];
    let n = norm(cross(sub(b, a), sub(c, a)));
    if (dot(n, g.c) < 0) n = mul(n, -1);
    return n;
  };
  const pigment = g.type.paint.canvas;
  const shadeOf: number[][] = [];
  for (let j = 0; j < nv; j++) {
    const row: number[] = [];
    for (let i = 0; i < nu; i++) {
      const n = faceN(i, j);
      const col = canvasTone(L, pigment, n, 0.2);
      row.push(dot(n, L.sunDir));
      const q: P2[] = [P[j][i], P[j][i + 1], P[j + 1][i + 1], P[j + 1][i]];
      wash(ctx, q, g.fill("sails", col), 0.7);
    }
    shadeOf.push(row);
  }
  // Ink: the cloths, following the belly, heavier where the face is turned from the sun.
  const shade = (u: number, v: number) => {
    const i = Math.min(nu - 1, Math.floor(u * nu));
    const j = Math.min(nv - 1, Math.floor(v * nv));
    return shadeOf[j][i];
  };
  const backlit = shadeOf.flat().reduce((a, b) => a + b, 0) / (nu * nv) < -0.05;
  const k = g.k;
  const every = k > 4.2 ? 1 : k > 2.6 ? 2 : k > 1.6 ? 3 : 0;
  if (every) {
    for (let c = 1; c < dress.cloths; c += every) {
      const u = c / dress.cloths;
      const line: P2[] = [];
      for (let v = 0; v <= 1.0001; v += 0.125) line.push(g.P.p(sheet.at(u, v)));
      const s = shade(u, 0.5);
      const dark = s < 0.05;
      // The seams: fine in the light, firmer in the shade, and dark where
      // the sun shines through the cloth (the seams are double canvas).
      ink(
        ctx,
        line,
        backlit ? L.ink : L.hatch,
        g.pen(dark || backlit ? 0.42 : 0.34),
        backlit ? 0.5 : dark ? 0.55 : 0.32,
      );
    }
  }
  // Shade: strokes down the cloths, between the seams, where the canvas
  // turns from the sun (more of them as it turns further), so the belly is
  // modelled by the graver along the form, never by ruled lines across it.
  if (k > 1.4 && !backlit) {
    const per = k > 4.2 ? 2 : 1;
    const n = dress.cloths * per;
    for (let c = 0; c < n; c++) {
      const u = (c + 0.5) / n;
      const cut = c % 2 === 0 ? 0.04 : -0.08;
      let run: P2[] = [];
      const flush = () => {
        if (run.length > 1) ink(ctx, run, L.hatch, g.pen(0.32), 0.42);
        run = [];
      };
      for (let v = 0.02; v <= 0.98; v += 0.06) {
        if (shade(u, v) < cut) run.push(g.P.p(sheet.at(u, v)));
        else flush();
      }
      flush();
    }
  }
  // Reef bands across the head of the sail.
  if (k > 2.2 && dress.reefs > 0) {
    for (let r = 1; r <= dress.reefs; r++) {
      const v = r * dress.reefStep;
      if (v >= 0.95) break;
      const line: P2[] = [];
      for (let u = 0; u <= 1.0001; u += 0.1) line.push(g.P.p(sheet.at(u, v)));
      ink(ctx, line, L.hatch, g.pen(0.4), 0.55);
    }
    if (dress.middle) {
      const line: P2[] = [];
      const v = (dress.reefs * dress.reefStep + 1) / 2;
      for (let u = 0; u <= 1.0001; u += 0.1) line.push(g.P.p(sheet.at(u, v)));
      ink(ctx, line, L.hatch, g.pen(0.4), 0.5);
    }
  }
  // The leech linings: a cloth's width of doubled canvas down each side.
  if (k > 3) {
    for (const u of [0.035, 0.965]) {
      const line: P2[] = [];
      for (let v = 0; v <= 1.0001; v += 0.125) line.push(g.P.p(sheet.at(u, v)));
      ink(
        ctx,
        line,
        L.hatch,
        Math.max(g.pen(0.6), 0.5 * k * 0.5),
        backlit ? 0.38 : 0.16,
      );
    }
  }
  // The bolt rope round it.
  const edge: P2[] = [];
  for (let u = 0; u <= 1.0001; u += 0.1) edge.push(P[0][Math.round(u * nu)]);
  for (let v = 0; v <= 1.0001; v += 0.125) edge.push(g.P.p(sheet.at(1, v)));
  for (let u = 1; u >= -0.0001; u -= 0.05) edge.push(g.P.p(sheet.at(u, 1)));
  for (let v = 1; v >= -0.0001; v -= 0.125) edge.push(g.P.p(sheet.at(0, v)));
  ink(ctx, edge, L.ink, g.pen(0.55), 0.9, true);
}

// ---- Studding sails -----------------------------------------------------------

function studding(g: Gfx, masts: MastPlace[]): void {
  for (const st of g.moment.studding) {
    const m = masts.find((x) => x.id === st.mast);
    if (!m) continue;
    const yard = (id: YardId) => m.yards.find((y) => y.spec.id === id);
    const course = yard("course");
    const topsail = yard("topsail");
    const tg = yard("topgallant");
    const s = st.side;
    for (const which of st.sails) {
      let head: [V3, V3] | null = null;
      let foot: [V3, V3] | null = null;
      let n: V3 = [1, 0, 0];
      if (which === "topmast" && topsail && course) {
        const hi = add(topsail.centre, mul(topsail.s, s * topsail.half));
        const lo = add(course.centre, mul(course.s, s * course.half));
        const wHead = topsail.half * 0.62;
        const wFoot = course.half * 0.9;
        head = [hi, add(hi, mul(topsail.s, s * wHead))];
        foot = [lo, add(lo, mul(course.s, s * wFoot))];
        n = topsail.n;
      } else if (which === "topgallant" && tg && topsail) {
        const hi = add(tg.centre, mul(tg.s, s * tg.half));
        const lo = add(topsail.centre, mul(topsail.s, s * topsail.half));
        head = [hi, add(hi, mul(tg.s, s * tg.half * 0.6))];
        foot = [lo, add(lo, mul(topsail.s, s * topsail.half * 0.55))];
        n = tg.n;
      } else if (which === "lower" && course) {
        const arm = add(course.centre, mul(course.s, s * course.half));
        const out = course.half * 0.9;
        const hiOut = add(arm, mul(course.s, s * out));
        head = [add(arm, mul(course.s, s * 0.6)), add(hiOut, [0, -0.6, 0])];
        // Its foot on the swinging boom, out from the fore channel.
        const footY =
          g.hull.spec.details.channels.find((c) => c.mast === st.mast)?.y ?? 7;
        const side = g.hull.hb(arm[0], footY) + 0.4;
        foot = [
          [arm[0] - 0.8, footY + 1.0, s * side],
          [arm[0] - 1.8, footY, s * (side + course.half * 0.95)],
        ];
        n = course.n;
      }
      if (!head || !foot) continue;
      // Keep the corners in order: inner (toward the ship) first.
      const sheet = sheetOf(
        s > 0 ? head : [head[1], head[0]],
        s > 0 ? foot : [foot[1], foot[0]],
        n,
        0.05,
        0,
        false,
      );
      const mid = sheet.at(0.5, 0.5);
      const nearSide = Math.sign(g.c[2]) === s;
      const layer =
        which === "lower"
          ? nearSide
            ? Layer.NearOut
            : Layer.FarOut
          : Layer.Rig;
      g.add(layer, g.P.near(mid), () => {
        paintSheet(g, sheet, {
          cloths: 9,
          reefs: 0,
          reefStep: 0,
          middle: false,
          seed: `st${which}${s}`,
        });
        // The lower one's swinging boom, out from the side.
        if (which === "lower" && foot) {
          const outer = s > 0 ? foot[1] : foot[1];
          const root: V3 = [
            outer[0] + 0.4,
            outer[1],
            s * (g.hull.hb(outer[0], outer[1]) + 0.2),
          ];
          spar(g, root, outer, 0.24, 0.18, g.type.paint.spar);
        }
        // Its boom out along the yard below.
        const yd =
          which === "lower" ? course : which === "topmast" ? course : topsail;
        if (yd) {
          const a = add(yd.centre, mul(yd.s, s * yd.half * 0.8));
          const b = add(yd.centre, mul(yd.s, s * yd.half * 1.9));
          spar(
            g,
            a,
            b,
            yd.spec.diameter * 0.5,
            yd.spec.diameter * 0.4,
            g.type.paint.spar,
          );
        }
      });
    }
  }
}

// ---- Headsails and the spanker ------------------------------------------------

function leeSide(g: Reach): 1 | -1 {
  return g.wind[2] >= 0 ? 1 : -1;
}

/** Rotates p about the axis through o along unit d by angle a (rad). */
function rotate(p: V3, o: V3, d: V3, a: number): V3 {
  const v = sub(p, o);
  const c = Math.cos(a);
  const s = Math.sin(a);
  const k = dot(d, v);
  const x = cross(d, v);
  return add(o, add(add(mul(v, c), mul(x, s)), mul(d, k * (1 - c))));
}

function bowspritLayout(g: Gfx) {
  const rig = buildRig(g.hull.spec);
  return rig;
}

function headsails(g: Gfx): void {
  const spec = g.hull.spec;
  const rig = bowspritLayout(g);
  // The foremost mast's stays (a cutter's one mast is her main).
  const fore = rig.masts.get("fore") ?? rig.masts.get("main");
  if (!fore) return;
  const m = fore.spec;
  const lee = leeSide(g);
  const stayOf = (id: HeadsailId): [V3, V3] | null => {
    const bs = g.hull.spec.rig.bowsprit;
    const dir = rig.bowsprit.dir;
    switch (id) {
      case "foreStaysail":
        return [
          v3(fore.lowerAt(m.topY - 0.6)),
          v3([
            rig.bowsprit.heel[0] + dir[0] * bs.length * 0.4,
            rig.bowsprit.heel[1] + dir[1] * bs.length * 0.4,
          ]),
        ];
      case "foreTopmastStaysail":
        return [v3(fore.topmastAt(m.crosstreesY - 0.2)), v3(rig.bowsprit.cap)];
      case "jib": {
        const j = rig.jibBoom;
        return [
          v3(fore.topmastAt(m.crosstreesY - 0.2)),
          v3([
            j.start[0] + (j.end[0] - j.start[0]) * 0.86,
            j.start[1] + (j.end[1] - j.start[1]) * 0.86,
          ]),
        ];
      }
      case "flyingJib": {
        const f = rig.flyingJibBoom;
        if (!f) return null;
        return [v3(fore.topgallantAt(m.topgallantHeadY - 0.2)), v3(f.end)];
      }
    }
  };
  for (const hs of spec.rig.headsails) {
    const set = g.moment.headsails[hs.id] ?? hs.set;
    if (!set) continue;
    const stay = stayOf(hs.id);
    if (!stay) continue;
    const [from, to] = stay;
    const tack = lerp3(to, from, 0.03);
    const head = lerp3(to, from, hs.luffFraction);
    const luff = norm(sub(head, tack));
    const luffLen = Math.hypot(...sub(head, tack));
    // The foot in the middle plane (the luff turned down by the tack's
    // angle, as scene 1 draws it), then swung to leeward about the luff.
    const a = hs.tackAngleDeg * RAD;
    const l2 = norm([luff[0], luff[1], 0]);
    const footDir: V3 = [
      l2[0] * Math.cos(a) - l2[1] * Math.sin(a),
      l2[0] * Math.sin(a) + l2[1] * Math.cos(a),
      0,
    ];
    const flat = add(tack, mul(footDir, luffLen * hs.footRatio));
    const c1 = rotate(flat, tack, luff, 22 * RAD);
    const c2 = rotate(flat, tack, luff, -22 * RAD);
    const clew = c1[2] * lee > c2[2] * lee ? c1 : c2;
    const n0 = norm(cross(sub(head, tack), sub(clew, tack)));
    const n = n0[2] * lee >= 0 ? n0 : mul(n0, -1);
    const sheet: Sheet = {
      n,
      height: luffLen,
      at(u, v) {
        // u along the luff (tack 0 → head 1), v from the luff to the leech.
        const onLuff = lerp3(tack, head, u);
        const onLeech = lerp3(clew, head, u);
        const p = lerp3(onLuff, onLeech, v);
        const b =
          0.07 *
          luffLen *
          Math.sin(Math.PI * v) *
          Math.sin(Math.PI * (u * 0.85 + 0.1));
        return add(p, mul(n, b));
      },
    };
    const mid = sheet.at(0.4, 0.4);
    const layer = g.c[0] > 0.25 ? Layer.NearOut : Layer.Rig;
    g.add(layer, g.P.near(mid), () => {
      paintSheet(g, sheet, {
        cloths: 8,
        reefs: 0,
        reefStep: 0,
        middle: false,
        seed: hs.id,
      });
      hair(g.ctx, g.P.p(from), g.P.p(to), g.L.ink, g.pen(0.55), 0.9);
    });
  }
}

/** Where the spanker is laid: the ensign at its peak is ordered against it. */
interface SpankerPlace {
  layer: Layer;
  near: number;
  /** The gaff's peak, where the ensign is bent on. */
  peak: V3;
}

function spanker(g: Gfx, masts: MastPlace[]): SpankerPlace | null {
  if (g.type.gaffs) return gaffSails(g, masts);
  const spec = g.hull.spec;
  const sp = spec.rig.spanker;
  const miz = masts.find((m) => m.id === "mizzen");
  if (!miz) return null;
  const lee = leeSide(g);
  const ease = (sp.easeDeg || 20) * RAD * lee;
  const throat = v3(miz.lay.lowerAt(sp.gaffThroatY));
  const ga = sp.gaffAngleDeg * RAD;
  const gaffDir = norm([
    -Math.cos(ga) * Math.cos(ease),
    Math.sin(ga),
    Math.cos(ga) * Math.sin(ease),
  ]);
  const peak = add(throat, mul(gaffDir, sp.gaffLength));
  const boomHeel = v3(miz.lay.lowerAt(sp.boomY));
  const boomDir = norm([
    -Math.cos(ease),
    sp.boomRise / sp.boomLength,
    Math.sin(ease),
  ]);
  const boomEnd = add(boomHeel, mul(boomDir, sp.boomLength));
  const near = g.P.near(lerp3(throat, boomEnd, 0.5));
  const layer = g.c[0] < -0.25 ? Layer.NearOut : Layer.Rig;
  g.add(layer, near, () => {
    if (sp.set && g.moment.spanker) {
      const tack = add(boomHeel, [0, 0.5, 0]);
      const clew = add(boomEnd, mul(boomDir, -0.6));
      const pk = add(peak, mul(gaffDir, -0.4));
      const th = add(throat, [0, -0.25, 0]);
      const n0 = norm(cross(sub(pk, th), sub(tack, th)));
      const n = n0[2] * lee >= 0 ? n0 : mul(n0, -1);
      const sheet: Sheet = {
        n,
        height: sp.gaffThroatY - sp.boomY,
        at(u, v) {
          // u from the mast aft, v from the gaff down to the boom.
          const top = lerp3(th, pk, u);
          const bot = lerp3(tack, clew, u);
          const p = lerp3(top, bot, v);
          const b =
            0.06 *
            (sp.gaffThroatY - sp.boomY) *
            Math.sin(Math.PI * u) *
            Math.sin(Math.PI * v);
          return add(p, mul(n, b));
        },
      };
      paintSheet(g, sheet, {
        cloths: 12,
        reefs: 0,
        reefStep: 0,
        middle: false,
        seed: "spanker",
      });
    }
    const paint = g.type.paint;
    spar(g, throat, peak, 0.32, 0.2, paint.sparDark);
    spar(g, boomHeel, boomEnd, 0.36, 0.26, paint.sparDark);
  });
  return { layer, near, peak };
}

/**
 * The small craft's gaff sails (`LookType.gaffs`): each on its mast's
 * after side, its gaff peaked up and its boom (or loose foot) eased to
 * leeward as the spanker's, set as the moment says. Returns the aftermost
 * one's place, whose peak carries the ensign.
 */
function gaffSails(g: Gfx, masts: MastPlace[]): SpankerPlace | null {
  const lee = leeSide(g);
  const paint = g.type.paint;
  let last: SpankerPlace | null = null;
  let lastX = Number.POSITIVE_INFINITY;
  for (const gs of g.type.gaffs ?? []) {
    const m = masts.find((x) => x.id === gs.mast);
    if (!m) continue;
    const set = g.moment.gaffs?.[gs.mast] ?? g.moment.spanker;
    const ease = 22 * RAD * lee;
    const throat = v3(m.lay.lowerAt(gs.throatY));
    const ga = gs.gaffAngleDeg * RAD;
    const gaffDir = norm([
      -Math.cos(ga) * Math.cos(ease),
      Math.sin(ga),
      Math.cos(ga) * Math.sin(ease),
    ]);
    const peak = add(throat, mul(gaffDir, gs.gaffLength));
    const footY = gs.boom?.y ?? gs.foot?.y ?? gs.throatY * 0.3;
    const footLen = gs.boom?.length ?? gs.foot?.length ?? gs.gaffLength;
    const rise = gs.boom?.rise ?? (gs.foot ? gs.foot.clewY - gs.foot.y : 0);
    const heel = v3(m.lay.lowerAt(footY));
    const footDir = norm([-Math.cos(ease), rise / footLen, Math.sin(ease)]);
    const clewEnd = add(heel, mul(footDir, footLen));
    const near = g.P.near(lerp3(throat, clewEnd, 0.5));
    const layer = g.c[0] < -0.25 ? Layer.NearOut : Layer.Rig;
    g.add(layer, near, () => {
      if (set) {
        const tack = add(heel, [0, 0.3, 0]);
        const clew = add(clewEnd, mul(footDir, -0.4));
        const pk = add(peak, mul(gaffDir, -0.3));
        const th = add(throat, [0, -0.2, 0]);
        const n0 = norm(cross(sub(pk, th), sub(tack, th)));
        const n = n0[2] * lee >= 0 ? n0 : mul(n0, -1);
        const depth = gs.throatY - footY;
        const sheet: Sheet = {
          n,
          height: depth,
          at(u, v) {
            const top = lerp3(th, pk, u);
            const bot = lerp3(tack, clew, u);
            const p = lerp3(top, bot, v);
            const b =
              0.07 * depth * Math.sin(Math.PI * u) * Math.sin(Math.PI * v);
            return add(p, mul(n, b));
          },
        };
        paintSheet(g, sheet, {
          cloths: 10,
          reefs: 0,
          reefStep: 0,
          middle: false,
          seed: `gaff-${gs.mast}`,
        });
      }
      spar(g, throat, peak, 0.26, 0.16, paint.sparDark);
      if (gs.boom) spar(g, heel, clewEnd, 0.3, 0.22, paint.sparDark);
    });
    if (m.spec.x < lastX) {
      lastX = m.spec.x;
      last = { layer, near, peak };
    }
  }
  return last;
}

// ---- The rig's reach ----------------------------------------------------------

/**
 * The points that bound the rig as it is drawn, ship space: each mast's
 * truck over its own mast, each yard's two arms as braced, the studding
 * sails and their booms where the moment sets them, the bowsprit's spars,
 * the headsails' clews, the spanker's (or the gaff sails') gaff and boom
 * as eased to leeward, and each flag's cloth as it streams. The drawing's
 * box in the atlas is cut by these (`draw.ts`, `reachOf`), so they follow
 * the parts above number for number: a part moved there is moved here, and
 * scripts/dev/sprite-crop-check.mjs shows whether any ink falls outside.
 */
export function rigReach(g: Reach): V3[] {
  const pts: V3[] = [];
  const spec = g.hull.spec;
  const masts = places(g);
  const rig = buildRig(spec);
  const lee = leeSide(g);
  for (const m of masts) {
    pts.push(v3(m.lay.lowerAt(m.spec.deckY)));
    pts.push(v3(m.lay.topgallantAt(m.spec.truckY)));
    for (const y of m.yards) {
      pts.push(add(y.centre, mul(y.s, y.half)));
      pts.push(add(y.centre, mul(y.s, -y.half)));
    }
  }
  // The studding sails (as `studding`): the heads, the feet and the booms.
  for (const st of g.moment.studding) {
    const m = masts.find((x) => x.id === st.mast);
    if (!m) continue;
    const yard = (id: YardId) => m.yards.find((y) => y.spec.id === id);
    const course = yard("course");
    const topsail = yard("topsail");
    const tg = yard("topgallant");
    const s = st.side;
    const out = (y: YardPlace, f: number) =>
      pts.push(add(y.centre, mul(y.s, s * y.half * f)));
    for (const which of st.sails) {
      if (which === "topmast" && topsail && course) {
        out(topsail, 1.62);
        out(course, 1.9);
      } else if (which === "topgallant" && tg && topsail) {
        out(tg, 1.6);
        out(topsail, 1.9);
      } else if (which === "lower" && course) {
        out(course, 1.9);
        const arm = add(course.centre, mul(course.s, s * course.half));
        const footY =
          spec.details.channels.find((c) => c.mast === st.mast)?.y ?? 7;
        const side = g.hull.hb(arm[0], footY) + 0.4;
        pts.push([arm[0] - 1.8, footY, s * (side + course.half * 0.95)]);
        pts.push([arm[0] - 0.8, footY + 1.0, s * side]);
      }
    }
  }
  // The bowsprit, its booms, the dolphin striker and the spritsail yard.
  const heel = v3(rig.bowsprit.heel);
  pts.push(heel, v3(rig.bowsprit.cap), v3(rig.jibBoom.end));
  if (rig.flyingJibBoom) pts.push(v3(rig.flyingJibBoom.end));
  if (spec.rig.bowsprit.dolphinStriker > 0.2)
    pts.push(v3(rig.dolphinStriker.bottom));
  const sy = spec.rig.bowsprit.spritsailYard;
  if (sy) {
    const cx = heel[0] + rig.bowsprit.dir[0] * sy.along;
    const cy = heel[1] + rig.bowsprit.dir[1] * sy.along - 0.5;
    pts.push([cx, cy, -sy.length / 2], [cx, cy, sy.length / 2]);
  }
  // The headsails (as `headsails`): each one's foot swung to leeward.
  const fore = rig.masts.get("fore") ?? rig.masts.get("main");
  if (fore) {
    const fm = fore.spec;
    const bs = spec.rig.bowsprit;
    const dir = rig.bowsprit.dir;
    for (const hs of spec.rig.headsails) {
      if (!(g.moment.headsails[hs.id] ?? hs.set)) continue;
      let from: V3;
      let to: V3;
      if (hs.id === "foreStaysail") {
        from = v3(fore.lowerAt(fm.topY - 0.6));
        to = v3([
          rig.bowsprit.heel[0] + dir[0] * bs.length * 0.4,
          rig.bowsprit.heel[1] + dir[1] * bs.length * 0.4,
        ]);
      } else if (hs.id === "foreTopmastStaysail") {
        from = v3(fore.topmastAt(fm.crosstreesY - 0.2));
        to = v3(rig.bowsprit.cap);
      } else if (hs.id === "jib") {
        const j = rig.jibBoom;
        from = v3(fore.topmastAt(fm.crosstreesY - 0.2));
        to = v3([
          j.start[0] + (j.end[0] - j.start[0]) * 0.86,
          j.start[1] + (j.end[1] - j.start[1]) * 0.86,
        ]);
      } else {
        const f = rig.flyingJibBoom;
        if (!f) continue;
        from = v3(fore.topgallantAt(fm.topgallantHeadY - 0.2));
        to = v3(f.end);
      }
      const tack = lerp3(to, from, 0.03);
      const head = lerp3(to, from, hs.luffFraction);
      const luff = norm(sub(head, tack));
      const luffLen = Math.hypot(...sub(head, tack));
      const a = hs.tackAngleDeg * RAD;
      const l2 = norm([luff[0], luff[1], 0]);
      const footDir: V3 = [
        l2[0] * Math.cos(a) - l2[1] * Math.sin(a),
        l2[0] * Math.sin(a) + l2[1] * Math.cos(a),
        0,
      ];
      const flat = add(tack, mul(footDir, luffLen * hs.footRatio));
      const c1 = rotate(flat, tack, luff, 22 * RAD);
      const c2 = rotate(flat, tack, luff, -22 * RAD);
      const clew = c1[2] * lee > c2[2] * lee ? c1 : c2;
      // Its belly (7 % of the luff) stands off to leeward of the clew's side.
      pts.push(from, to, clew, add(clew, [0, 0, lee * 0.07 * luffLen]));
    }
  }
  // The spanker, or a small craft's gaff sails: the gaff and the boom eased.
  let peakAt: V3 | null = null;
  if (g.type.gaffs) {
    let lastX = Number.POSITIVE_INFINITY;
    for (const gs of g.type.gaffs) {
      const m = masts.find((x) => x.id === gs.mast);
      if (!m) continue;
      const ease = 22 * RAD * lee;
      const throat = v3(m.lay.lowerAt(gs.throatY));
      const ga = gs.gaffAngleDeg * RAD;
      const gaffDir = norm([
        -Math.cos(ga) * Math.cos(ease),
        Math.sin(ga),
        Math.cos(ga) * Math.sin(ease),
      ]);
      const peak = add(throat, mul(gaffDir, gs.gaffLength));
      const footY = gs.boom?.y ?? gs.foot?.y ?? gs.throatY * 0.3;
      const footLen = gs.boom?.length ?? gs.foot?.length ?? gs.gaffLength;
      const rise = gs.boom?.rise ?? (gs.foot ? gs.foot.clewY - gs.foot.y : 0);
      const heelAt = v3(m.lay.lowerAt(footY));
      const footDir = norm([-Math.cos(ease), rise / footLen, Math.sin(ease)]);
      const clewEnd = add(heelAt, mul(footDir, footLen));
      const belly = lee * 0.07 * (gs.throatY - footY);
      pts.push(peak, clewEnd, add(peak, [0, 0, belly]));
      pts.push(add(clewEnd, [0, 0, belly]));
      if (m.spec.x < lastX) {
        lastX = m.spec.x;
        peakAt = peak;
      }
    }
  } else {
    const sp = spec.rig.spanker;
    const miz = masts.find((m) => m.id === "mizzen");
    if (miz) {
      const ease = (sp.easeDeg || 20) * RAD * lee;
      const throat = v3(miz.lay.lowerAt(sp.gaffThroatY));
      const ga = sp.gaffAngleDeg * RAD;
      const gaffDir = norm([
        -Math.cos(ga) * Math.cos(ease),
        Math.sin(ga),
        Math.cos(ga) * Math.sin(ease),
      ]);
      const peak = add(throat, mul(gaffDir, sp.gaffLength));
      const boomHeel = v3(miz.lay.lowerAt(sp.boomY));
      const boomDir = norm([
        -Math.cos(ease),
        sp.boomRise / sp.boomLength,
        Math.sin(ease),
      ]);
      const boomEnd = add(boomHeel, mul(boomDir, sp.boomLength));
      const belly = lee * 0.06 * (sp.gaffThroatY - sp.boomY);
      pts.push(peak, boomEnd, add(peak, [0, 0, belly]));
      pts.push(add(boomEnd, [0, 0, belly]));
      peakAt = peak;
    }
  }
  // The flags (as `flags`): the hoist, and the fly streamed, waved and drooped.
  const side = norm(cross(g.wind, [0, 1, 0]));
  for (const f of g.moment.flags) {
    let top: V3;
    if (f.at.kind === "masthead") {
      const at = f.at;
      const m = masts.find((x) => x.id === at.mast);
      if (!m) continue;
      top = v3(m.lay.topgallantAt(m.spec.truckY - 0.35));
    } else if (f.at.kind === "gaffPeak") {
      if (!peakAt) continue;
      top = peakAt;
    } else {
      const at = f.at;
      const m = masts.find((x) => x.id === at.mast);
      if (!m) continue;
      const from = v3(m.lay.topgallantAt(m.spec.topgallantHeadY - 0.2));
      const to = v3(rig.flyingJibBoom?.end ?? rig.jibBoom.end);
      top = lerp3(from, to, at.along);
    }
    const end = add(top, mul(g.wind, f.fly * 0.92));
    const wave = mul(side, 0.17 * f.fly);
    pts.push(top, add(top, [0, -f.hoist, 0]));
    for (const w of [wave, mul(wave, -1)]) {
      pts.push(add(end, w), add(add(end, w), [0, -1.42 * f.hoist, 0]));
    }
  }
  return pts;
}

// ---- Standing and running rigging -------------------------------------------

function line(
  g: Gfx,
  a: V3,
  b: V3,
  px: number,
  alpha: number,
  colour?: string,
): void {
  hair(g.ctx, g.P.p(a), g.P.p(b), colour ?? g.L.ink, g.pen(px), alpha);
}

function shrouds(g: Gfx, m: MastPlace): void {
  const h = g.hull;
  const spec = m.spec;
  const ch = h.spec.details.channels.find((c) => c.mast === m.id);
  const k = g.k;
  if (!ch || k < 0.45) return;
  const n = spec.shroudsPerSide;
  const nb = spec.backstaysPerSide;
  const dL = spec.diameters.lower;
  const hounds = m.lay.lowerAt(spec.topY - 0.5);
  const B = m.topBreadth / 2;
  const cx = m.lay.lowerAt(spec.topY)[0];
  const tw = spec.topWidth;
  for (const side of [1, -1] as const) {
    const nearSide = Math.sign(g.c[2]) === side;
    const feet: V3[] = [];
    for (let i = 0; i < n + nb; i++) {
      const x =
        ch.startX +
        0.4 +
        ((ch.endX - ch.startX - 0.8) * i) / Math.max(1, n + nb - 1);
      feet.push([x, ch.y + 0.36, side * (h.hb(x, ch.y) + 0.8)]);
    }
    const lowerHeads: V3[] = feet
      .slice(nb)
      .map(() => [hounds[0] - 0.45 * dL, hounds[1], side * (dL / 2 + 0.1)]);
    const lowers = feet.slice(nb);
    const backs = feet.slice(0, nb);
    const railTop = (x: number) => h.rail(x) + 1.1;
    // The feet: below the rail on the outside of the hull.
    const footLayer = nearSide ? Layer.NearOut : Layer.FarOut;
    const cut = (a: V3, b: V3): V3 => {
      const yc = railTop(a[0]);
      const t = Math.min(1, Math.max(0, (yc - a[1]) / (b[1] - a[1])));
      return lerp3(a, b, t);
    };
    g.add(footLayer, g.P.near(feet[Math.floor(feet.length / 2)]), () => {
      for (let i = 0; i < lowers.length; i++)
        line(g, lowers[i], cut(lowers[i], lowerHeads[i]), 0.6, 0.9);
    });
    // Lower shrouds above the rail, with their ratlines: laid with the
    // mast, behind its sails when their fore faces show, else in front.
    m.rigging.push(() => {
      for (let i = 0; i < lowers.length; i++)
        line(g, cut(lowers[i], lowerHeads[i]), lowerHeads[i], 0.6, 0.9);
      if (k > 4.2) {
        const ctx = g.ctx;
        const step = h.spec.rig.ratlineSpacing * (k > 6 ? 1 : 2);
        for (
          let y = railTop(lowers[0][0]) + 0.6;
          y < hounds[1] - 1.2;
          y += step
        ) {
          const pts: P2[] = [];
          for (let i = 0; i < lowers.length; i++) {
            const f = lowers[i];
            const t = (y - f[1]) / (lowerHeads[i][1] - f[1]);
            pts.push(g.P.p(lerp3(f, lowerHeads[i], t)));
          }
          ink(ctx, pts, g.L.hatch, g.pen(0.3), 0.55);
        }
      }
      // Futtock shrouds under the top.
      for (let i = 0; i < 4; i++) {
        const x = cx - 0.3 * tw + (i / 3) * 0.6 * tw;
        line(
          g,
          [x, spec.topY, side * B * 0.92],
          [m.lay.lowerAt(spec.topY - 2.4)[0], spec.topY - 2.4, side * dL * 0.5],
          0.45,
          0.85,
        );
      }
      // Topmast shrouds from the top's rim; topgallant from the crosstrees.
      const tmHead = m.lay.topmastAt(spec.crosstreesY - 0.35);
      for (let i = 0; i < spec.topmastShroudsPerSide; i++) {
        const x =
          cx -
          0.25 * tw +
          (i / Math.max(1, spec.topmastShroudsPerSide - 1)) * 0.5 * tw;
        line(
          g,
          [x, spec.topY, side * B * 0.95],
          [tmHead[0], tmHead[1], side * spec.diameters.topmast * 0.5],
          0.45,
          0.85,
        );
      }
      const ct = m.lay.topmastAt(spec.crosstreesY);
      const tgHead = m.lay.topgallantAt(spec.topgallantHeadY);
      for (let i = 0; i < spec.topgallantShroudsPerSide; i++)
        line(
          g,
          [ct[0] - 0.3 + i * 0.3, spec.crosstreesY, side * B * 0.55],
          v3(tgHead, side * 0.1),
          0.38,
          0.8,
        );
    });
    // Backstays from the channel aft to the topmast and topgallant heads.
    backs.forEach((f, i) => {
      const head =
        i % 2 === 0
          ? m.lay.topgallantAt(spec.topgallantHeadY)
          : m.lay.topmastAt(spec.topmastHeadY - 0.3);
      const top: V3 = [head[0], head[1], side * 0.15];
      g.add(footLayer, g.P.near(f), () => line(g, f, cut(f, top), 0.55, 0.85));
      m.rigging.push(() => line(g, cut(f, top), top, 0.55, 0.8));
    });
  }
}

function stays(g: Gfx, masts: MastPlace[]): void {
  const rig = bowspritLayout(g);
  const get = (id: MastId) => masts.find((m) => m.id === id);
  const fore = get("fore");
  const main = get("main");
  const miz = get("mizzen");
  const h = g.hull;
  const list: [V3, V3, number][] = [];
  const bs = rig.bowsprit;
  const along = (t: number): V3 => {
    const len = h.spec.rig.bowsprit.length;
    return [
      bs.heel[0] + bs.dir[0] * len * t,
      bs.heel[1] + bs.dir[1] * len * t,
      0,
    ];
  };
  // The foremost mast stays to the bowsprit (a cutter's one mast is her main).
  const head = fore ?? main;
  if (head) {
    const s = head.spec;
    list.push([v3(head.lay.lowerAt(s.topY - 0.6)), along(0.42), 0.75]);
    list.push([v3(head.lay.topmastAt(s.crosstreesY - 0.2)), v3(bs.cap), 0.6]);
  }
  if (main && fore) {
    const s = main.spec;
    const fx = fore.lay.lowerAt(h.rail(fore.spec.x) + 0.6);
    list.push([
      v3(main.lay.lowerAt(s.topY - 0.6)),
      [fx[0] + 2.4, fx[1], 0],
      0.75,
    ]);
    list.push([
      v3(main.lay.topmastAt(s.crosstreesY - 0.2)),
      v3(fore.lay.lowerAt(fore.spec.topY)),
      0.6,
    ]);
    list.push([
      v3(main.lay.topgallantAt(s.topgallantHeadY - 0.2)),
      v3(fore.lay.topmastAt(fore.spec.crosstreesY)),
      0.45,
    ]);
  }
  if (miz && main) {
    const s = miz.spec;
    list.push([
      v3(miz.lay.lowerAt(s.topY - 0.6)),
      v3(main.lay.lowerAt(h.rail(main.spec.x) + 2.4)),
      0.6,
    ]);
    list.push([
      v3(miz.lay.topmastAt(s.crosstreesY - 0.2)),
      v3(main.lay.lowerAt(main.spec.topY)),
      0.5,
    ]);
    list.push([
      v3(miz.lay.topgallantAt(s.topgallantHeadY - 0.2)),
      v3(main.lay.topmastAt(main.spec.crosstreesY)),
      0.4,
    ]);
  }
  for (const [a, b, px] of list) {
    g.add(Layer.Rig, g.P.near(lerp3(a, b, 0.5)), () => line(g, a, b, px, 0.9));
  }
}

function running(g: Gfx, masts: MastPlace[]): void {
  if (g.k < 1.6) return;
  const h = g.hull;
  const get = (id: MastId) => masts.find((m) => m.id === id);
  const runningCol = css(
    printed(g.L, lin(g.type.paint.running), irradiance(g.L, g.c)),
  );
  for (const m of masts) {
    const aft =
      m.id === "fore"
        ? get("main")
        : m.id === "main"
          ? get("mizzen")
          : get("main");
    for (const y of m.yards) {
      for (const s of [-1, 1]) {
        const arm = add(y.centre, mul(y.s, s * y.half * 0.97));
        // Lifts from the masthead over the yard.
        const lifting =
          y.spec.id === "course" || y.spec.id === "crossjack"
            ? m.lay.lowerAt(m.spec.lowerHeadY - 0.3)
            : y.spec.id === "topsail" || y.spec.id === "mizzenTopsail"
              ? m.lay.topmastAt(m.spec.topmastHeadY - 0.2)
              : m.lay.topgallantAt(m.spec.truckY - 0.6);
        const top = v3(lifting);
        g.add(Layer.Rig, g.P.near(lerp3(arm, top, 0.5)), () =>
          line(g, arm, top, 0.32, 0.55, runningCol),
        );
        // Braces: aft to the next mast, or to the quarter for the main yard.
        let to: V3 | null = null;
        if (m.id === "main" && y.spec.id === "course") {
          const x = (get("mizzen")?.spec.x ?? 8) - 3;
          to = [x, h.rail(x) + 0.3, s * h.hb(x, h.rail(x))];
        } else if (aft) {
          const yy = Math.min(aft.spec.topY + 1, y.spec.y * 0.82);
          to = [aft.lay.lowerAt(yy)[0], yy, s * 0.4];
        }
        if (to) {
          const end = to;
          g.add(Layer.Rig, g.P.near(lerp3(arm, end, 0.5)), () =>
            line(g, arm, end, 0.3, 0.5, runningCol),
          );
        }
      }
    }
  }
}

// ---- The bowsprit ---------------------------------------------------------------

function bowsprit(g: Gfx): void {
  const rig = bowspritLayout(g);
  const spec = g.hull.spec.rig.bowsprit;
  const paint = g.type.paint;
  const heel = v3(rig.bowsprit.heel);
  const cap = v3(rig.bowsprit.cap);
  const jib = rig.jibBoom;
  const fj = rig.flyingJibBoom;
  const ds = rig.dolphinStriker;
  const layer = g.c[0] > 0.25 ? Layer.NearOut : Layer.Rig;
  g.add(layer, g.P.near(lerp3(heel, v3(jib.end), 0.5)), () => {
    spar(g, heel, cap, spec.diameter, spec.diameter * 0.66, paint.spar);
    // A cutter's running bowsprit carries no jib-boom.
    if (spec.jibBoom.length > 0.2)
      spar(
        g,
        v3(jib.start),
        v3(jib.end),
        spec.diameter * 0.5,
        spec.diameter * 0.3,
        paint.spar,
      );
    if (fj)
      spar(
        g,
        v3(fj.start),
        v3(fj.end),
        spec.diameter * 0.32,
        spec.diameter * 0.2,
        paint.spar,
      );
    if (spec.dolphinStriker > 0.2)
      spar(g, v3(ds.top), v3(ds.bottom), 0.22, 0.18, paint.sparDark);
    // Bobstays to the cutwater, the martingale to the jib-boom's end.
    // A small craft's bobstays to her stem lower down.
    const yCut = Math.min(3, g.hull.spec.hull.rail.y * 0.7);
    const cut: V3 = [g.hull.stemX(yCut) + 0.6, yCut, 0];
    for (const t of [0.35, 0.62]) {
      const p: V3 = [
        heel[0] + (cap[0] - heel[0]) * t,
        heel[1] + (cap[1] - heel[1]) * t,
        0,
      ];
      line(g, cut, p, 0.55, 0.9);
    }
    if (spec.dolphinStriker > 0.2)
      line(g, v3(ds.bottom), v3(jib.end), 0.4, 0.85);
    if (fj) line(g, v3(ds.bottom), v3(fj.end), 0.35, 0.8);
    // The spritsail yard across under the bowsprit, its sail furled.
    const sy = spec.spritsailYard;
    if (sy) {
      const c: V3 = [
        heel[0] + rig.bowsprit.dir[0] * sy.along,
        heel[1] + rig.bowsprit.dir[1] * sy.along - 0.5,
        0,
      ];
      const a: V3 = [c[0], c[1], -sy.length / 2];
      const b: V3 = [c[0], c[1], sy.length / 2];
      spar(g, a, b, sy.diameter * 0.6, sy.diameter * 0.6, paint.sparDark);
    }
  });
}

// ---- Flags --------------------------------------------------------------------

const WHITE = "#ECE6D8";
const RED = "#B3261E";
const BLUE = "#1F2F5C";

/** A flag's colour at (u along the fly, v down the hoist), both 0..1. */
function design(
  d: FlagShow["design"],
  u: number,
  v: number,
  aspect: number,
): string {
  // Distances in hoists.
  const x = u * aspect;
  const cross = (cx: number, cy: number, w: number) =>
    Math.abs(v - cy) < w / 2 || Math.abs(x - cx * aspect) < w / 2;
  switch (d) {
    case "vice-admiral-white":
      return cross(0.5, 0.5, 0.2) ? RED : WHITE;
    case "admiral-blue":
      return BLUE;
    case "french-ensign":
      return u < 1 / 3 ? BLUE : u < 2 / 3 ? WHITE : RED;
    case "white-ensign": {
      if (u < 0.5 && v < 0.5) return union(u * 2, v * 2, aspect / 2);
      return cross(0.5, 0.5, 0.2) ? RED : WHITE;
    }
    case "union-flag":
      return union(u, v, aspect);
  }
}

/** The Union of 1801, simplified for the scene's sizes. */
function union(u: number, v: number, aspect: number): string {
  const x = u * aspect;
  const y = v;
  // St George's cross, fimbriated white.
  const dx = Math.abs(x - aspect / 2);
  const dy = Math.abs(y - 0.5);
  if (dx < 0.1 || dy < 0.1) return RED;
  if (dx < 0.167 || dy < 0.167) return WHITE;
  // The saltires along the diagonals.
  const l = Math.hypot(aspect, 1);
  const d1 = Math.abs(x - y * aspect) / l;
  const d2 = Math.abs(x - (1 - y) * aspect) / l;
  const d = Math.min(d1, d2);
  if (d < 0.034) return RED;
  if (d < 0.1) return WHITE;
  return BLUE;
}

function flags(
  g: Gfx,
  masts: MastPlace[],
  spankerAt: SpankerPlace | null,
): void {
  const rig = bowspritLayout(g);
  const L = g.L;
  // The wind's lie, slack: flags stream to leeward and droop.
  const wind = g.wind;
  for (const f of g.moment.flags) {
    let top: V3;
    let down: V3 = [0, -1, 0];
    if (f.at.kind === "masthead") {
      const at = f.at;
      const m = masts.find((x) => x.id === at.mast);
      if (!m) continue;
      top = v3(m.lay.topgallantAt(m.spec.truckY - 0.35));
    } else if (f.at.kind === "gaffPeak") {
      if (!spankerAt) continue;
      top = spankerAt.peak;
    } else {
      const at = f.at;
      const m = masts.find((x) => x.id === at.mast);
      if (!m) continue;
      const from = v3(m.lay.topgallantAt(m.spec.topgallantHeadY - 0.2));
      const to = v3(rig.flyingJibBoom?.end ?? rig.jibBoom.end);
      // Seized to the stay at its head, its hoist hanging plumb from there.
      top = lerp3(from, to, at.along);
      down = [0, -1, 0];
    }
    // A fine mesh: the designs are sampled per cell (the Union's crosses).
    const nu = g.k > 3 ? 48 : 16;
    const nv = g.k > 3 ? 22 : 8;
    const side = norm(cross(wind, [0, 1, 0]));
    const seed = f.design.length * 7.3 + f.fly;
    const grid: V3[][] = [];
    for (let j = 0; j <= nv; j++) {
      const v = j / nv;
      const row: V3[] = [];
      for (let i = 0; i <= nu; i++) {
        const u = i / nu;
        // Slack in a light air: a deep, slow wave that twists down the
        // hoist, and the fly drooping.
        const wave =
          0.17 *
          f.fly *
          u ** 1.05 *
          Math.sin(2 * Math.PI * (1.15 * u) + seed + v * 0.9);
        const droop = 0.42 * f.hoist * u * u;
        const p = add(
          add(add(top, mul(down, v * f.hoist)), mul(wind, u * f.fly * 0.92)),
          add(mul(side, wave), [0, -droop, 0]),
        );
        row.push(p);
      }
      grid.push(row);
    }
    const mid = grid[Math.floor(nv / 2)][Math.floor(nu / 2)];
    // The ensign at the peak is laid with the spanker, on whichever side of
    // it it streams; the others with the rig, by depth.
    let layer: Layer = Layer.Rig;
    let near = g.P.near(mid) + 0.5;
    if (f.at.kind === "gaffPeak" && spankerAt) {
      const off = dot(sub(mid, top), g.c);
      layer = spankerAt.layer;
      near = spankerAt.near + (off >= 0 ? 0.01 : -0.01);
    }
    g.add(layer, near, () => {
      const ctx = g.ctx;
      const P = grid.map((r) => r.map((p) => g.P.p(p)));
      for (let j = 0; j < nv; j++) {
        for (let i = 0; i < nu; i++) {
          let n = norm(
            cross(
              sub(grid[j][i + 1], grid[j][i]),
              sub(grid[j + 1][i], grid[j][i]),
            ),
          );
          if (dot(n, g.c) < 0) n = mul(n, -1);
          const pig = design(
            f.design,
            (i + 0.5) / nu,
            (j + 0.5) / nv,
            f.fly / f.hoist,
          );
          const c: RGB = canvasTone(L, pig, n, 0.25);
          const col = g.fill("flags", c);
          wash(
            ctx,
            [P[j][i], P[j][i + 1], P[j + 1][i + 1], P[j + 1][i]],
            col,
            0.6,
          );
        }
      }
      const edge: P2[] = [
        ...P[0],
        ...P.map((r) => r[nu]),
        ...[...P[nv]].reverse(),
        ...P.map((r) => r[0]).reverse(),
      ];
      ink(ctx, edge, L.ink, g.pen(0.45), 0.85, true);
      // The halyard.
      hair(ctx, P[0][0], P[nv][0], L.ink, g.pen(0.4), 0.8);
    });
  }
}
