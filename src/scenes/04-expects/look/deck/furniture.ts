import type { V3 } from "@/scenes/03-fleets/look/math";
import type { Colour, LineBuilder, MeshBuilder } from "../builders";
import {
  add,
  along,
  fillPoly,
  type Kit,
  mul,
  type P2,
  SIDES,
  type Side,
  sub,
  unit3,
} from "../hull/kit";
import { BITTS_SHOT, type DeckPlan, type DeckState, WHEEL_HIT } from "./plan";

/**
 * The quarterdeck's furniture for the close-up (A2 part 3): the double
 * wheel under the poop's forward edge (four spokes gone from 12.42), its
 * stanchions, the binnacle, the poop's overhang, breast rail and ladders,
 * the dark hall under the poop, the cabin ladderway's coaming, the
 * fore-brace bitts (the larboard one struck at 12.47), the 12-pounders on
 * their carriages. Flat pigments in the ship's own meshes: no draw call,
 * no texture of its own; a pure function of the deck's minute.
 */
export function buildFurniture(k: Kit, plan: DeckPlan, deck: DeckState): void {
  poopFront(k, plan);
  wheel(k, plan, deck);
  binnacle(k, plan);
  ladderway(k, plan);
  bitts(k, plan, deck);
  for (const side of SIDES) for (const x of plan.guns.xs) gun(k, plan, x, side);
  for (const side of SIDES) alongside(k, plan, side);
  buckets(k, plan);
}

// ---- Pigments -------------------------------------------------------------

/** The wheel and the binnacle: plain varnished wood (their paint in 1805 is not known). */
const WOOD = "#8c6842";
const WOOD_LIGHT = "#94714a";
const WOOD_DARK = "#4b3726";
/** The breast rail's posts and cap. */
const RAIL = "#8b6b47";
const IRON = "#1b1918";
const HEMP = "#cdb88e";
/** Fresh-split oak. */
const SPLINTER = "#ecc98c";
/** The guns' breechings and tackles: hemp, tarred a little. */
const ROPE = "#b49c72";
/** The hall under the poop and the ladderway's opening: a painter's flat dark. */
const HALL = "#141110";
const UNDER = "#2a211b";
const CARRIAGE = "#6b4532";
const TRUCK = "#55372a";
const GLASS = "#47524f";

/** The poop's deck plank's thickness, and the beam under its forward edge. */
const POOP_DECK = 0.16;
const BEAM = { deep: 0.2, wide: 0.24 };
/**
 * The ladders' feet, forward of the overhang's edge (the brief's 1.3 m puts
 * them on the aftmost gun at x 14.6: 0.8 keeps them clear, steep as a
 * ship's ladder is).
 */
const LADDER_RUN = 0.8;
/** The ladders' width, and how far their outer stringer stands off the side. */
const LADDER = { wide: 0.68, off: 0.12 };

// ---- Small shapes -----------------------------------------------------------

/** An axis-aligned box from its extents. */
function bx(
  m: MeshBuilder,
  x0: number,
  x1: number,
  y0: number,
  y1: number,
  z0: number,
  z1: number,
  colour: Colour,
): void {
  m.box(
    [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2],
    [Math.abs(x1 - x0) / 2, 0, 0],
    [0, Math.abs(y1 - y0) / 2, 0],
    [0, 0, Math.abs(z1 - z0) / 2],
    colour,
  );
}

/** A box along a: its two ends' centres, its half-sizes across (`up` gives the second axis). */
function beamBox(
  m: MeshBuilder,
  a: V3,
  b: V3,
  hw: number,
  hh: number,
  up: V3,
  colour: Colour,
): void {
  const d = sub(b, a);
  const ax = mul(d, 0.5);
  const dir = unit3(d);
  const dot = dir[0] * up[0] + dir[1] * up[1] + dir[2] * up[2];
  const ay = unit3(sub(up, mul(dir, dot)));
  const az: V3 = [
    dir[1] * ay[2] - dir[2] * ay[1],
    dir[2] * ay[0] - dir[0] * ay[2],
    dir[0] * ay[1] - dir[1] * ay[0],
  ];
  m.box(add(a, ax), ax, mul(ay, hh), mul(az, hw), colour);
}

/**
 * A shape of the (z, y) plane given a thickness along the ship, x0 to x1:
 * a gun carriage's cheek, a bitt's broken head.
 */
function prismX(
  m: MeshBuilder,
  outline: readonly P2[],
  x0: number,
  x1: number,
  colour: Colour,
): void {
  fillPoly(
    m,
    outline.map(([z, y]): V3 => [x0, y, z]),
    [-1, 0, 0],
    colour,
  );
  fillPoly(
    m,
    outline.map(([z, y]): V3 => [x1, y, z]),
    [1, 0, 0],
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
    m.face(
      [
        [x0, a[1], a[0]],
        [x0, b[1], b[0]],
        [x1, b[1], b[0]],
        [x1, a[1], a[0]],
      ],
      colour,
      { normal: unit3([0, -(b[0] - a[0]) * s, (b[1] - a[1]) * s]) },
    );
  }
}

/** A pale splinter: a thin tapering shard from a toward b. */
function shard(m: MeshBuilder, a: V3, b: V3, r: number, colour = SPLINTER) {
  m.tube(a, b, r, r * 0.15, colour, 4, false);
}

/** A coil of rope flat on the deck: a spiral of a few turns. */
function coil(L: LineBuilder, c: V3, r: number, turns = 3): void {
  const pts: V3[] = [];
  const n = turns * 14;
  for (let i = 0; i <= n; i++) {
    const t = (i / 14) * Math.PI * 2;
    const rr = r * (0.55 + (0.45 * i) / n);
    pts.push([c[0] + Math.cos(t) * rr, c[1] + 0.025, c[2] + Math.sin(t) * rr]);
  }
  L.path(pts, 0.035, HEMP);
}

// ---- The poop's forward edge, the hall under it, the ladders ---------------

/** The poop's deck at its edge (no round): its underside is this less the plank. */
const poopFlat = (plan: DeckPlan, x: number): number => plan.poopY(x, 1e3);

function poopFront(k: Kit, plan: DeckPlan): void {
  const m = k.parts.solid;
  const L = k.parts.lines;
  const P = k.type.paint;
  const x0 = plan.breakX;
  const x1 = plan.overhangX;
  const w = Math.min(plan.half(x0), plan.half(x1));
  const under = poopFlat(plan, x1) - POOP_DECK;
  const zs = along(-w, w, 0.5);
  const n = zs.length - 1;
  // The overhang's planks, with the round of the beam.
  m.grid(
    1,
    n,
    (i, j) => [i === 0 ? x0 : x1, plan.poopY(i === 0 ? x0 : x1, zs[j]), zs[j]],
    P.deck,
  );
  for (let z = 0.17; z < w - 0.1; z += 0.34)
    for (const s of [-1, 1]) {
      const q = z / w;
      const y = (x: number) => plan.poopY(x, 0) - 0.14 * q * q + 0.02;
      L.seg([x0, y(x0), s * z], [x1, y(x1), s * z], 0.03, "#000000", 0.22);
    }
  // The beam's face forward, its underside, and the overhang's underside.
  const bot = under - BEAM.deep;
  m.grid(
    1,
    n,
    (i, j) => [x1, i === 0 ? bot : plan.poopY(x1, zs[j]), zs[j]],
    "#5b3d2c",
  );
  // A moulding drawn along the deck's edge, and the beam's lower arris.
  L.path(
    zs.map((z): V3 => [x1 + 0.012, plan.poopY(x1, z) - 0.035, z]),
    0.035,
    RAIL,
  );
  L.seg(
    [x1 + 0.012, bot + 0.015, -w],
    [x1 + 0.012, bot + 0.015, w],
    0.025,
    "#3a281c",
  );
  m.face(
    [
      [x1 - BEAM.wide, bot, -w],
      [x1, bot, -w],
      [x1, bot, w],
      [x1 - BEAM.wide, bot, w],
    ],
    UNDER,
    { normal: [0, -1, 0] },
  );
  m.face(
    [
      [x1 - BEAM.wide, bot, -w],
      [x1 - BEAM.wide, under, -w],
      [x1 - BEAM.wide, under, w],
      [x1 - BEAM.wide, bot, w],
    ],
    UNDER,
    { normal: [-1, 0, 0] },
  );
  m.face(
    [
      [x0, under, -w],
      [x1 - BEAM.wide, under, -w],
      [x1 - BEAM.wide, under, w],
      [x0, under, w],
    ],
    UNDER,
    { normal: [0, -1, 0] },
  );
  // The hall: the cabin's bulkheads struck for action, a flat dark from the
  // deck to the poop's beams, between the ladders.
  const hw = w - LADDER.off - LADDER.wide - 0.12;
  const hz = along(-hw, hw, 0.5);
  m.grid(
    1,
    hz.length - 1,
    (i, j) => [x0 + 0.03, i === 0 ? plan.y(x0, hz[j]) - 0.02 : under, hz[j]],
    HALL,
  );
  // Its stanchions, and the two under the beam that carry the overhang.
  for (const z of [-hw * 0.62, hw * 0.62])
    bx(
      m,
      x0 + 0.08,
      x0 + 0.17,
      plan.y(x0, z) - 0.02,
      under,
      z - 0.045,
      z + 0.045,
      WOOD_DARK,
    );
  for (const z of [-2.5, 2.5])
    bx(
      m,
      x1 - 0.17,
      x1 - 0.06,
      plan.y(x1, z) - 0.02,
      bot,
      z - 0.055,
      z + 0.055,
      WOOD_DARK,
    );
  breastRail(k, plan, w);
  for (const side of SIDES) ladder(k, plan, side, w);
}

/** The poop's breast rail along the overhang's edge: low panels, turned posts, a cap. */
function breastRail(k: Kit, plan: DeckPlan, w: number): void {
  const m = k.parts.solid;
  const L = k.parts.lines;
  const P = k.type.paint;
  const xa = plan.overhangX - 0.11;
  const xb = plan.overhangX - 0.03;
  // Open at each ladder's head.
  const gap = w - LADDER.off - LADDER.wide - 0.04;
  const top = (z: number) => plan.poopY(plan.overhangX, z);
  for (const s of [-1, 1]) {
    const zs = along(0, s * gap, 0.4);
    const n = zs.length - 1;
    // The panels: a low board, their frames drawn on its face.
    const ph = 0.36;
    m.grid(
      1,
      n,
      (i, j) => [xb, top(zs[j]) + (i === 0 ? -0.02 : ph), zs[j]],
      P.inboard,
    );
    m.grid(
      1,
      n,
      (i, j) => [xa, top(zs[j]) + (i === 0 ? -0.02 : ph), zs[j]],
      P.inboard,
    );
    m.grid(1, n, (i, j) => [i === 0 ? xa : xb, top(zs[j]) + ph, zs[j]], RAIL);
    const panels = along(0, s * gap, 0.62);
    for (let i = 1; i < panels.length; i++) {
      const za = panels[i - 1] + s * 0.05;
      const zb = panels[i] - s * 0.05;
      L.path(
        [
          [xb + 0.012, top(za) + 0.06, za],
          [xb + 0.012, top(za) + ph - 0.06, za],
          [xb + 0.012, top(zb) + ph - 0.06, zb],
          [xb + 0.012, top(zb) + 0.06, zb],
          [xb + 0.012, top(za) + 0.06, za],
        ],
        0.022,
        "#3a2219",
        0.7,
      );
    }
    // The cap rail.
    const hc = 1.0;
    m.grid(
      1,
      n,
      (i, j) => [i === 0 ? xa - 0.03 : xb + 0.03, top(zs[j]) + hc, zs[j]],
      RAIL,
    );
    m.grid(
      1,
      n,
      (i, j) => [xb + 0.03, top(zs[j]) + hc - (i === 0 ? 0.07 : 0), zs[j]],
      RAIL,
    );
    m.grid(
      1,
      n,
      (i, j) => [xa - 0.03, top(zs[j]) + hc - (i === 0 ? 0.07 : 0), zs[j]],
      RAIL,
    );
    m.grid(
      1,
      n,
      (i, j) => [
        i === 0 ? xa - 0.03 : xb + 0.03,
        top(zs[j]) + hc - 0.07,
        zs[j],
      ],
      RAIL,
    );
    // The turned posts (balusters), a stout post at each end.
    const xc = (xa + xb) / 2;
    const posts = along(s * 0.12, s * (gap - 0.1), 0.24);
    for (const z of posts) {
      const y0 = top(z) + ph;
      const y1 = top(z) + hc - 0.07;
      const h = y1 - y0;
      m.tube([xc, y0, z], [xc, y0 + h * 0.12, z], 0.028, 0.028, RAIL, 6);
      m.tube(
        [xc, y0 + h * 0.12, z],
        [xc, y0 + h * 0.4, z],
        0.03,
        0.045,
        RAIL,
        6,
      );
      m.tube(
        [xc, y0 + h * 0.4, z],
        [xc, y0 + h * 0.82, z],
        0.045,
        0.022,
        RAIL,
        6,
      );
      m.tube([xc, y0 + h * 0.82, z], [xc, y1, z], 0.03, 0.03, RAIL, 6);
    }
    const zEnd = s * gap;
    bx(
      m,
      xa - 0.02,
      xb + 0.02,
      top(zEnd) - 0.02,
      top(zEnd) + hc + 0.05,
      zEnd - 0.06,
      zEnd + 0.06,
      RAIL,
    );
  }
  bx(m, xa - 0.02, xb + 0.02, top(0) - 0.02, top(0) + 1.05, -0.06, 0.06, RAIL);
}

/** A ladder to the poop against a side: stringers, open treads, a man-rope. */
function ladder(k: Kit, plan: DeckPlan, side: Side, w: number): void {
  const m = k.parts.solid;
  const L = k.parts.lines;
  const xt = plan.overhangX;
  const xf = xt + LADDER_RUN;
  const zo = side * (w - LADDER.off);
  const zi = side * (w - LADDER.off - LADDER.wide);
  const yt = poopFlat(plan, xt);
  const yf = plan.y(xf, zo);
  for (const z of [zo, zi]) {
    beamBox(
      m,
      [xt - 0.05, yt + 0.02, z],
      [xf, yf - 0.02, z],
      0.035,
      0.11,
      [-1, 1, 0],
      WOOD_DARK,
    );
  }
  const rise = yt - yf;
  const steps = Math.round(rise / 0.24);
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    const x = xf + (xt - xf) * t;
    const y = yf + rise * t;
    bx(
      m,
      x - 0.02,
      x + 0.17,
      y - 0.035,
      y,
      Math.min(zo, zi) + 0.03,
      Math.max(zo, zi) - 0.03,
      WOOD_LIGHT,
    );
  }
  // The man-rope on its inboard side, from a stanchion on the poop.
  const zr = zi;
  const head: V3 = [xt - 0.08, yt + 0.95, zr];
  const foot: V3 = [xf + 0.05, yf + 0.9, zr];
  k.parts.solid.tube([xt - 0.08, yt, zr], head, 0.025, 0.022, IRON, 5);
  L.path(
    [head, [(head[0] + foot[0]) / 2, (head[1] + foot[1]) / 2 - 0.06, zr], foot],
    0.03,
    HEMP,
  );
  k.parts.solid.tube([xf + 0.05, yf, zr], foot, 0.025, 0.022, IRON, 5);
}

// ---- The double wheel ------------------------------------------------------

function wheel(k: Kit, plan: DeckPlan, deck: DeckState): void {
  const m = k.parts.solid;
  const L = k.parts.lines;
  const { xs, up, rim, reach } = plan.wheel;
  const xm = (xs[0] + xs[1]) / 2;
  const y0 = plan.y(xm);
  const cy = y0 + up;
  const hit = deck.minute >= WHEEL_HIT;
  const under = poopFlat(plan, plan.breakX) - POOP_DECK;
  // The barrel between its stanchions, the tiller rope's turns round it.
  const xa = plan.breakX + 0.22;
  const xf = plan.stanchionX;
  m.tube([xa, cy, 0], [xf, cy, 0], 0.1, 0.1, WOOD_DARK, 10, true);
  const turns: V3[] = [];
  const ta = xs[0] + 0.14;
  const tb = xs[1] - 0.14;
  const nT = 7 * 12;
  for (let i = 0; i <= nT; i++) {
    const a = (i / 12) * Math.PI * 2;
    turns.push([
      ta + ((tb - ta) * i) / nT,
      cy + Math.sin(a) * 0.112,
      Math.cos(a) * 0.112,
    ]);
  }
  L.path(turns, 0.03, HEMP);
  // The rope's two parts lead down through the deck to the tiller.
  for (const s of [-1, 1]) {
    const x = (ta + tb) / 2 + s * 0.12;
    const yd = plan.y(x, s * 0.16);
    L.seg([x, cy - 0.1, s * 0.07], [x, yd + 0.01, s * 0.16], 0.03, HEMP);
    m.face(
      [
        [x - 0.05, yd + 0.012, s * 0.16 - 0.05],
        [x + 0.05, yd + 0.012, s * 0.16 - 0.05],
        [x + 0.05, yd + 0.012, s * 0.16 + 0.05],
        [x - 0.05, yd + 0.012, s * 0.16 + 0.05],
      ],
      HALL,
      { normal: [0, 1, 0] },
    );
  }
  // The stanchions: the after one rises to the poop's beams; the forward one
  // carries the barrel's end, capped over it (the beam under the overhang's
  // edge is 0.4 m aft of it, and the forward wheel's handles turn between).
  bx(m, xa - 0.09, xa + 0.09, plan.y(xa) - 0.02, under, -0.09, 0.09, WOOD_DARK);
  bx(m, xf - 0.1, xf + 0.1, plan.y(xf) - 0.02, cy + 0.2, -0.1, 0.1, WOOD_DARK);
  bx(m, xf - 0.13, xf + 0.13, cy + 0.2, cy + 0.26, -0.13, 0.13, WOOD_DARK);
  // A bearing's iron strap where the barrel meets each stanchion.
  for (const x of [xa + 0.1, xf - 0.11])
    m.tube([x, cy, 0], [x + 0.02, cy, 0], 0.13, 0.13, IRON, 10, true);
  wheelOf(k, xs[0], cy, rim, reach, false, under - 0.03);
  wheelOf(k, xs[1], cy, rim, reach, hit, Number.POSITIVE_INFINITY);
}

/**
 * One wheel of the double wheel, its plane across the ship: a rim of
 * felloes, ten turned spokes running through it as handles, a nave. `hit`:
 * four spokes of its upper larboard quarter carried away, the rim's piece
 * between two of them gone. Nothing rises over `ceiling` (the poop's
 * beams: the after wheel's top stands up under them, hidden).
 */
function wheelOf(
  k: Kit,
  x: number,
  cy: number,
  rim: number,
  reach: number,
  hit: boolean,
  ceiling: number,
): void {
  const m = k.parts.solid;
  const dir = (a: number): V3 => [0, Math.sin(a), Math.cos(a)];
  const at = (a: number, r: number, dx = 0): V3 => [
    x + dx,
    cy + Math.sin(a) * r,
    Math.cos(a) * r,
  ];
  const deg = Math.PI / 180;
  // The spokes, every 36°; the carried-away ones (72° to 180°, larboard up).
  const gone = (i: number) => hit && i >= 2 && i <= 5;
  // The rim's piece gone: between the spokes at 108° and 144°.
  const gapA = 114 * deg;
  const gapB = 139 * deg;
  const r0 = rim - 0.04;
  const r1 = rim + 0.035;
  const t = 0.045;
  const segs = 40;
  const ring = (a0: number, a1: number) => {
    const am = (a0 + a1) / 2;
    const out = dir(am);
    m.face(
      [at(a0, r0, -t), at(a1, r0, -t), at(a1, r1, -t), at(a0, r1, -t)],
      WOOD,
      {
        normal: [-1, 0, 0],
      },
    );
    m.face([at(a0, r0, t), at(a1, r0, t), at(a1, r1, t), at(a0, r1, t)], WOOD, {
      normal: [1, 0, 0],
    });
    m.face(
      [at(a0, r1, -t), at(a1, r1, -t), at(a1, r1, t), at(a0, r1, t)],
      WOOD_LIGHT,
      {
        normal: out,
      },
    );
    m.face(
      [at(a0, r0, -t), at(a1, r0, -t), at(a1, r0, t), at(a0, r0, t)],
      WOOD,
      {
        normal: mul(out, -1),
      },
    );
  };
  for (let i = 0; i < segs; i++) {
    let a0 = (i / segs) * Math.PI * 2;
    let a1 = ((i + 1) / segs) * Math.PI * 2;
    if (hit) {
      if (a0 >= gapB || a1 <= gapA) {
        // whole
      } else if (a0 < gapA) a1 = gapA;
      else if (a1 > gapB) a0 = gapB;
      else continue;
    }
    if (
      Math.max(cy + Math.sin(a0) * r1, cy + Math.sin(a1) * r1) >
      ceiling + 0.2
    )
      continue;
    ring(a0, a1);
  }
  if (hit) {
    // The rim's broken ends: their end grain pale, long splinters standing out.
    for (const [a, s] of [
      [gapA, 1],
      [gapB, -1],
    ] as const) {
      m.face(
        [at(a, r0, -t), at(a, r1, -t), at(a, r1, t), at(a, r0, t)],
        SPLINTER,
        {
          normal: [0, Math.cos(a) * s, -Math.sin(a) * s],
        },
      );
      const tang: V3 = [0, Math.cos(a) * s, -Math.sin(a) * s];
      for (const [r, dx, len] of [
        [rim + 0.018, -0.025, 0.13],
        [rim - 0.005, 0.02, 0.08],
        [rim - 0.03, -0.01, 0.1],
      ] as const)
        shard(m, at(a, r, dx), add(at(a, r, dx), mul(tang, len)), 0.014);
    }
  }
  // The nave, round the barrel.
  m.tube([x - 0.11, cy, 0], [x + 0.11, cy, 0], 0.13, 0.13, WOOD_DARK, 12, true);
  const rng = k.rng("deck-wheel");
  // A spoke's splintered end at r, pointing on along its own line (sign 1) or back (-1).
  const splinters = (a: number, r: number, sign: number) => {
    for (const dx of [-0.012, 0, 0.012]) {
      const len = 0.04 + rng() * 0.07;
      const da = (rng() - 0.5) * 0.12;
      shard(m, at(a, r, dx), at(a + da, r + sign * len, dx), 0.011);
    }
  };
  for (let i = 0; i < 10; i++) {
    const a = i * 36 * deg;
    if (gone(i)) {
      // Broken off short at the nave, a pale splintered stub.
      m.tube(at(a, 0.12), at(a, 0.2), 0.024, 0.024, WOOD, 6);
      splinters(a, 0.2, 1);
      // Where the rim still stands, the spoke's stub in it.
      if (i === 2 || i === 5) {
        m.tube(at(a, r0 + 0.005), at(a, rim - 0.11), 0.024, 0.024, WOOD, 6);
        splinters(a, rim - 0.11, -1);
      }
      continue;
    }
    m.tube(at(a, 0.12), at(a, r0), 0.022, 0.026, WOOD, 6);
    // The handle, turned: a neck, a swell, a knob.
    const tip = at(a, reach);
    if (tip[1] > ceiling) continue;
    m.tube(at(a, r1), at(a, r1 + 0.04), 0.026, 0.022, WOOD, 6);
    m.tube(at(a, r1 + 0.04), at(a, reach - 0.06), 0.022, 0.032, WOOD, 6);
    m.tube(at(a, reach - 0.06), at(a, reach - 0.015), 0.032, 0.026, WOOD, 6);
    m.tube(at(a, reach - 0.015), tip, 0.026, 0.012, WOOD, 6);
  }
}

// ---- The binnacle ----------------------------------------------------------

/**
 * The binnacle's centre across the ship: the plan's 0.95 m would stand its
 * metre-wide case within the walk's clear 1.6 m; set out so that its inboard
 * side keeps to the walk's bound.
 */
function binnacleZ(plan: DeckPlan): number {
  return Math.max(plan.binnacle.z, plan.walk.z + 1.6 + 0.5);
}

function binnacle(k: Kit, plan: DeckPlan): void {
  const m = k.parts.solid;
  const L = k.parts.lines;
  const x = plan.binnacle.x;
  const z = binnacleZ(plan);
  const y = plan.y(x, z);
  const hx = 0.225;
  const hz = 0.5;
  // Short legs, the case, its cornice and roof.
  for (const sx of [-1, 1])
    for (const sz of [-1, 1])
      bx(
        m,
        x + sx * (hx - 0.07) - 0.035,
        x + sx * (hx - 0.07) + 0.035,
        y - 0.02,
        y + 0.16,
        z + sz * (hz - 0.07) - 0.035,
        z + sz * (hz - 0.07) + 0.035,
        WOOD_DARK,
      );
  bx(m, x - hx, x + hx, y + 0.15, y + 1.04, z - hz, z + hz, WOOD);
  bx(
    m,
    x - hx - 0.035,
    x + hx + 0.035,
    y + 1.04,
    y + 1.09,
    z - hz - 0.035,
    z + hz + 0.035,
    WOOD_DARK,
  );
  // The roof's ridge: a low pitch across the ship.
  m.face(
    [
      [x - hx - 0.03, y + 1.09, z - hz - 0.03],
      [x - hx - 0.03, y + 1.15, z],
      [x + hx + 0.03, y + 1.15, z],
      [x + hx + 0.03, y + 1.09, z - hz - 0.03],
    ],
    WOOD_DARK,
  );
  m.face(
    [
      [x - hx - 0.03, y + 1.09, z + hz + 0.03],
      [x + hx + 0.03, y + 1.09, z + hz + 0.03],
      [x + hx + 0.03, y + 1.15, z],
      [x - hx - 0.03, y + 1.15, z],
    ],
    WOOD_DARK,
  );
  for (const s of [-1, 1])
    m.face(
      [
        [x + s * (hx + 0.03), y + 1.09, z - hz - 0.03],
        [x + s * (hx + 0.03), y + 1.15, z],
        [x + s * (hx + 0.03), y + 1.09, z + hz + 0.03],
      ],
      WOOD_DARK,
      { normal: [s, 0, 0] },
    );
  // The two compass windows in its after face, toward the wheel, framed.
  const xf = x - hx - 0.006;
  for (const c of [z - 0.24, z + 0.24]) {
    const a = 0.15;
    const yb = y + 0.62;
    const yt = y + 0.86;
    m.face(
      [
        [xf, yb, c - a],
        [xf, yb, c + a],
        [xf, yt, c + a],
        [xf, yt, c - a],
      ],
      GLASS,
      { normal: [-1, 0, 0] },
    );
    L.path(
      [
        [xf - 0.004, yb, c - a],
        [xf - 0.004, yb, c + a],
        [xf - 0.004, yt, c + a],
        [xf - 0.004, yt, c - a],
        [xf - 0.004, yb, c - a],
      ],
      0.03,
      "#2c2017",
    );
    L.seg([xf - 0.004, yb, c], [xf - 0.004, yt, c], 0.018, "#2c2017");
  }
  // Panels drawn on the lower case, after and forward, and on the forward
  // face's door to the compasses and the lamp.
  for (const [px, y0, y1] of [
    [xf - 0.004, 0.24, 0.52],
    [x + hx + 0.01, 0.26, 0.94],
  ] as const)
    L.path(
      [
        [px, y + y0, z - hz + 0.08],
        [px, y + y0, z + hz - 0.08],
        [px, y + y1, z + hz - 0.08],
        [px, y + y1, z - hz + 0.08],
        [px, y + y0, z - hz + 0.08],
      ],
      0.022,
      "#3a2a1c",
      0.8,
    );
  // The lamp's chimney, its cap.
  m.tube([x, y + 1.13, z], [x, y + 1.36, z], 0.045, 0.04, IRON, 6, true);
  m.tube([x, y + 1.36, z], [x, y + 1.4, z], 0.07, 0.03, IRON, 6, true);
}

// ---- The cabin ladderway ---------------------------------------------------

function ladderway(k: Kit, plan: DeckPlan): void {
  const m = k.parts.solid;
  const L = k.parts.lines;
  const { a, b, half } = plan.ladderway;
  const y = plan.y((a + b) / 2, 0);
  const h = 0.22;
  const t = 0.09;
  const yb = y - 0.1;
  // The coaming.
  bx(m, a, a + t, yb, y + h, -half, half, WOOD);
  bx(m, b - t, b, yb, y + h, -half, half, WOOD);
  bx(m, a + t, b - t, yb, y + h, -half, -half + t, WOOD);
  bx(m, a + t, b - t, yb, y + h, half - t, half, WOOD);
  // The opening's dark, laid on the deck with its sheer and round, and the
  // ladder's head going down aft: its stringers' tops and its first treads,
  // lit, then lost in the dark.
  const flat = (
    x0: number,
    x1: number,
    z0: number,
    z1: number,
    up: number,
    c: Colour,
  ) =>
    m.grid(
      1,
      1,
      (i, j) => {
        const x = i === 0 ? x0 : x1;
        const z = j === 0 ? z0 : z1;
        return [x, plan.y(x, z) + up, z];
      },
      c,
    );
  flat(a + t, b - t, -half + t, half - t, 0.012, HALL);
  const lw = 0.36;
  for (const s of [-1, 1])
    flat(b - t - 0.9, b - t, s * lw, s * (lw + 0.05), 0.015, WOOD_DARK);
  const treads = [
    { x: b - t - 0.06, c: WOOD_LIGHT },
    { x: b - t - 0.32, c: WOOD },
    { x: b - t - 0.58, c: WOOD_DARK },
  ];
  for (const { x, c } of treads) flat(x - 0.1, x, -lw, lw, 0.016, c);
  // Two iron stanchions at its head, a hand-rope between them.
  const ys = y + h;
  const sa: V3 = [b - t / 2, ys + 0.72, -lw - 0.1];
  const sb: V3 = [b - t / 2, ys + 0.72, lw + 0.1];
  m.tube([sa[0], ys, sa[2]], sa, 0.02, 0.018, IRON, 5);
  m.tube([sb[0], ys, sb[2]], sb, 0.02, 0.018, IRON, 5);
  L.path([sa, [sa[0], ys + 0.66, 0], sb], 0.028, HEMP);
}

// ---- The fore-brace bitts --------------------------------------------------

function bitts(k: Kit, plan: DeckPlan, deck: DeckState): void {
  const m = k.parts.solid;
  const L = k.parts.lines;
  const rng = k.rng("deck-bitts");
  const struck = deck.minute >= BITTS_SHOT;
  const x = plan.bitts.x;
  const hp = 0.11;
  const tall = 1.15;
  const sep = 0.38;
  for (const side of SIDES) {
    const z = side * plan.bitts.z;
    const y = plan.y(x, z);
    const broke = struck && side === -1;
    // The forward post (toward the shot) and the after one.
    const fx = x + sep;
    const ax = x - sep;
    bx(m, ax - hp, ax + hp, y - 0.02, y + tall, z - hp, z + hp, WOOD_DARK);
    bx(
      m,
      ax - hp - 0.02,
      ax + hp + 0.02,
      y + tall,
      y + tall + 0.04,
      z - hp - 0.02,
      z + hp + 0.02,
      WOOD_DARK,
    );
    const cy0 = y + 0.66;
    const cy1 = y + 0.84;
    if (!broke) {
      bx(m, fx - hp, fx + hp, y - 0.02, y + tall, z - hp, z + hp, WOOD_DARK);
      bx(
        m,
        fx - hp - 0.02,
        fx + hp + 0.02,
        y + tall,
        y + tall + 0.04,
        z - hp - 0.02,
        z + hp + 0.02,
        WOOD_DARK,
      );
      bx(
        m,
        ax - hp - 0.05,
        fx + hp + 0.12,
        cy0,
        cy1,
        z - 0.075,
        z + 0.075,
        WOOD,
      );
    } else {
      // The post shot through above the cross-piece's foot: a jagged head of
      // fresh-split wood, its long splinters leaning aft.
      const yb = y + 0.5;
      bx(m, fx - hp, fx + hp, y - 0.02, yb, z - hp, z + hp, WOOD_DARK);
      prismX(
        m,
        [
          [z - hp, yb],
          [z + hp, yb],
          [z + hp, yb + 0.09],
          [z + 0.03, yb + 0.05],
          [z - 0.04, yb + 0.16],
          [z - hp, yb + 0.07],
        ],
        fx - hp,
        fx + hp,
        SPLINTER,
      );
      for (const [dz, len, lean] of [
        [-0.06, 0.32, -0.1],
        [0.05, 0.22, -0.05],
        [0.0, 0.17, -0.02],
      ] as const)
        shard(
          m,
          [fx + 0.03, yb + 0.06, z + dz],
          [fx + lean, yb + len, z + dz * 1.4],
          0.03,
        );
      // The cross-piece, its forward end gone, split and pale.
      const ce = fx - 0.05;
      bx(m, ax - hp - 0.05, ce, cy0, cy1, z - 0.075, z + 0.075, WOOD);
      prismX(
        m,
        [
          [z - 0.075, cy0],
          [z + 0.075, cy0],
          [z + 0.075, cy1],
          [z - 0.075, cy1],
        ],
        ce,
        ce + 0.01,
        SPLINTER,
      );
      for (const [dy, dz, len] of [
        [0.03, -0.04, 0.26],
        [0.12, 0.03, 0.18],
        [0.08, 0.05, 0.12],
      ] as const)
        shard(
          m,
          [ce, cy0 + dy, z + dz],
          [ce + len, cy0 + dy + 0.02, z + dz + 0.02],
          0.028,
        );
      // Long splinters lying on the deck aft of it, the way the shot flew.
      for (let i = 0; i < 6; i++) {
        const len = 0.35 + rng() * 0.6;
        const px = x - 0.7 - rng() * 1.5;
        const pz = z + side * 0.1 + (rng() - 0.5) * 0.6;
        const a = (rng() - 0.5) * 0.9;
        const yy = plan.y(px, pz) + 0.015;
        const d: V3 = [Math.cos(a) * len * 0.5, 0, Math.sin(a) * len * 0.5];
        m.box(
          [px, yy, pz],
          d,
          [0, 0.014, 0],
          mul(unit3([-d[2], 0, d[0]]), 0.02 + rng() * 0.02),
          i % 3 === 0 ? WOOD : SPLINTER,
        );
      }
    }
    // The fore brace belayed in turns round the after post under the
    // cross-piece, its fall coiled on the deck.
    const h = hp + 0.014;
    let last: V3 = [ax - h, cy0, z];
    for (let n = 0; n < 3; n++) {
      const y0 = cy0 - 0.05 - n * 0.055;
      const turn: V3[] = [
        [ax - h, y0, z - h],
        [ax + h, y0 + 0.025, z - h],
        [ax + h, y0 + 0.035, z + h],
        [ax - h, y0 + 0.01, z + h],
        [ax - h, y0 - 0.005, z - h],
      ];
      L.path(turn, 0.032, HEMP);
      last = turn[4];
    }
    L.path(
      [
        last,
        [ax - h - 0.12, y + 0.22, z - side * 0.05],
        [x - 0.62, y + 0.03, z + side * 0.12],
      ],
      0.032,
      HEMP,
    );
    coil(L, [x - 0.75, y, z + side * 0.3], 0.22);
    // The brace itself, rising forward to its lead.
    L.seg(
      [ax + h, cy0 - 0.03, z - side * 0.05],
      [x + 2.6, y + 4.2, z - side * 0.4],
      0.035,
      HEMP,
    );
  }
}

// ---- The 12-pounders -------------------------------------------------------

/** A short 12-pounder's barrel, from the breech's face outward: (s, r), m. */
const BARREL: readonly P2[] = [
  [-0.19, 0.0],
  [-0.17, 0.045],
  [-0.13, 0.05],
  [-0.1, 0.03],
  [-0.06, 0.04],
  [-0.03, 0.12],
  [0.0, 0.165],
  [0.07, 0.175],
  [0.07, 0.165],
  [0.62, 0.158],
  [0.62, 0.168],
  [0.67, 0.168],
  [0.67, 0.148],
  [1.05, 0.142],
  [1.05, 0.152],
  [1.09, 0.152],
  [1.09, 0.135],
  [2.0, 0.118],
];
/** The trunnions' place from the breech, and from the bulwark's inner face. */
const TRUNNION = { s: 0.95, in: 0.5 };

function gun(k: Kit, plan: DeckPlan, x: number, side: Side): void {
  const m = k.parts.solid;
  const L = k.parts.lines;
  const P = k.spec.paint;
  const port = k.spec.gunDecks.find((d) => d.id === "quarterdeck")?.port ?? {
    width: 0.74,
    height: 0.68,
  };
  const yd = plan.y(x, side * plan.half(x));
  const ya = yd + plan.guns.up;
  const zi = k.inner(x, ya);
  // Along the gun, outward: z = side * (zi - d), d from the inner face.
  const zAt = (d: number): number => side * (zi - d);
  const dT = TRUNNION.in;
  const dB = dT + TRUNNION.s;
  // The port in the bulwark's inner face, dark, with its red lining.
  const sill = ya - port.height * 0.42;
  const head = sill + port.height;
  const pw = port.width / 2;
  const face = (xx: number, yy: number, off: number): V3 => [
    xx,
    yy,
    side * (k.inner(xx, yy) - off),
  ];
  const quad = (
    x0: number,
    x1: number,
    y0: number,
    y1: number,
    off: number,
    c: Colour,
  ) =>
    m.face(
      [
        face(x0, y0, off),
        face(x1, y0, off),
        face(x1, y1, off),
        face(x0, y1, off),
      ],
      c,
      {
        normal: [0, 0, -side],
      },
    );
  quad(x - pw, x + pw, sill, head, 0.012, "#120f0e");
  const q = 0.07;
  quad(x - pw, x + pw, sill, sill + q, 0.018, P.portLining);
  quad(x - pw, x + pw, head - q, head, 0.018, P.portLining);
  quad(x - pw, x - pw + q, sill + q, head - q, 0.018, P.portLining);
  quad(x + pw - q, x + pw, sill + q, head - q, 0.018, P.portLining);
  // The barrel, black iron, its rings and cascabel; it runs out through the port.
  for (let i = 1; i < BARREL.length; i++) {
    const [sa, ra] = BARREL[i - 1];
    const [sb, rb] = BARREL[i];
    if (sb - sa < 1e-6) continue;
    const da = dB - sa;
    const db = Math.max(-0.08, dB - sb);
    if (da <= -0.08) break;
    m.tube(
      [x, ya, zAt(da)],
      [x, ya, zAt(db)],
      Math.max(ra, 0.004),
      Math.max(rb, 0.004),
      IRON,
      10,
      ra !== rb && i > 6,
    );
  }
  m.tube(
    [x - 0.2, ya, zAt(dT)],
    [x + 0.2, ya, zAt(dT)],
    0.058,
    0.058,
    IRON,
    8,
    true,
  );
  // The carriage: two stepped cheeks, the bed, axletrees and four trucks, the quoin.
  const front = 0.1;
  const rear = dB - 0.05;
  const ax = 0.075;
  const cw = 0.24;
  const yAx = yd + 0.2;
  const cheek: P2[] = [
    [zAt(front), yAx - 0.05],
    [zAt(rear), yAx - 0.05],
    [zAt(rear), ya - 0.25],
    [zAt(dT + 0.55), ya - 0.25],
    [zAt(dT + 0.55), ya - 0.14],
    [zAt(dT + 0.2), ya - 0.14],
    [zAt(dT + 0.2), ya - 0.04],
    [zAt(front + 0.08), ya - 0.04],
    [zAt(front), ya - 0.1],
  ];
  for (const s of [-1, 1])
    prismX(m, cheek, x + s * cw - ax / 2, x + s * cw + ax / 2, CARRIAGE);
  // The trunnions' cap-squares.
  for (const s of [-1, 1])
    bx(
      m,
      x + s * cw - ax / 2 - 0.005,
      x + s * cw + ax / 2 + 0.005,
      ya + 0.02,
      ya + 0.05,
      Math.min(zAt(dT - 0.08), zAt(dT + 0.08)),
      Math.max(zAt(dT - 0.08), zAt(dT + 0.08)),
      IRON,
    );
  const zb0 = zAt(front + 0.05);
  const zb1 = zAt(rear - 0.05);
  bx(
    m,
    x - cw,
    x + cw,
    yAx - 0.02,
    yAx + 0.06,
    Math.min(zb0, zb1),
    Math.max(zb0, zb1),
    CARRIAGE,
  );
  for (const [d, r] of [
    [front + 0.2, 0.2],
    [rear - 0.18, 0.17],
  ] as const) {
    const z = zAt(d);
    bx(
      m,
      x - cw - 0.13,
      x + cw + 0.13,
      yd + r - 0.05,
      yd + r + 0.05,
      z - 0.07,
      z + 0.07,
      CARRIAGE,
    );
    for (const s of [-1, 1])
      m.tube(
        [x + s * (cw + ax / 2 + 0.005), yd + r, z],
        [x + s * (cw + ax / 2 + 0.085), yd + r, z],
        r,
        r,
        TRUCK,
        10,
        true,
      );
  }
  // The quoin under the breech.
  const zq0 = zAt(dB - 0.05);
  const zq1 = zAt(dB - 0.5);
  prismX(
    m,
    [
      [zq0, yAx + 0.06],
      [zq1, yAx + 0.06],
      [zq1, ya - 0.17],
      [zq0, yAx + 0.11],
    ],
    x - 0.12,
    x + 0.12,
    WOOD_LIGHT,
  );
  // The breeching: from a ring each side of the port round the cascabel,
  // slack with the gun run out, hanging in a bight along each cheek.
  const casc = zAt(dB + 0.12);
  const half = (s: number): V3[] => [
    face(x + s * (pw + 0.15), ya - 0.08, 0.03),
    [x + s * (pw + 0.02), yd + 0.44, zAt(0.3)],
    [x + s * (cw + 0.09), yd + 0.36, zAt(dT + 0.3)],
    [x + s * (cw + 0.07), ya - 0.1, zAt(dB - 0.15)],
    [x + s * 0.1, ya, casc],
  ];
  L.path(
    [...half(-1), [x, ya + 0.02, zAt(dB + 0.17)], ...half(1).reverse()],
    0.042,
    ROPE,
  );
  // The side tackles, hooked to the carriage's sides: two parts each, a block at each end.
  for (const s of [-1, 1]) {
    const bw = face(x + s * (pw + 0.4), yd + 0.5, 0.05);
    const bc: V3 = [x + s * (cw + 0.1), yd + 0.4, zAt(rear - 0.15)];
    for (const o of [-0.02, 0.02])
      L.seg([bw[0], bw[1] + o, bw[2]], [bc[0], bc[1] + o, bc[2]], 0.018, ROPE);
    for (const p of [bw, bc])
      m.box(p, [0.035, 0, 0], [0, 0.06, 0], [0, 0, 0.03], WOOD_DARK);
  }
}

// ---- Along the bulwarks and the break --------------------------------------

/** A ball of shot, a few flat facets. */
function ball(m: MeshBuilder, c: V3, r: number): void {
  m.grid(
    6,
    4,
    (i, j) => {
      const lon = (i / 6) * Math.PI * 2;
      const lat = (j / 4) * Math.PI;
      return [
        c[0] + Math.cos(lon) * Math.sin(lat) * r,
        c[1] + Math.cos(lat) * r,
        c[2] + Math.sin(lon) * Math.sin(lat) * r,
      ];
    },
    IRON,
  );
}

/**
 * Between the guns, by period practice: a rail of belaying pins on the
 * bulwark's inner face, coils of the running rigging hung from its pins,
 * and a shot garland at its foot, the 12-pound shot in it.
 */
function alongside(k: Kit, plan: DeckPlan, side: Side): void {
  const m = k.parts.solid;
  const L = k.parts.lines;
  const rng = k.rng(`deck-alongside-${side}`);
  const xs = plan.guns.xs;
  for (let g = 1; g < xs.length; g++) {
    const xc = (xs[g - 1] + xs[g]) / 2;
    const x0 = xc - 0.62;
    const x1 = xc + 0.62;
    const yd = plan.y(xc, side * plan.half(xc));
    // The pin rail, a board standing out from the inner face.
    const yr = yd + 1.12;
    const zi = (x: number, y: number, off: number): number =>
      side * (k.inner(x, y) - off);
    m.grid(
      1,
      1,
      (i, j) => {
        const x = j === 0 ? x0 : x1;
        return [x, yr, zi(x, yr, i === 0 ? -0.02 : 0.13)];
      },
      WOOD,
    );
    m.grid(
      1,
      1,
      (i, j) => {
        const x = j === 0 ? x0 : x1;
        const y = i === 0 ? yr - 0.07 : yr;
        return [x, y, zi(x, y, 0.13)];
      },
      WOOD,
    );
    const pins = along(x0 + 0.12, x1 - 0.12, 0.2);
    pins.forEach((x, i) => {
      const z = zi(x, yr, 0.07);
      m.tube([x, yr - 0.12, z], [x, yr + 0.15, z], 0.016, 0.02, WOOD_DARK, 5);
      if (i % 2 === 1) return;
      // A coil hung from the pin: a few loops falling against the bulwark.
      // A hank: loops of near one size laid together, a turn round its neck.
      const drop = 0.4 + rng() * 0.1;
      const wide = 0.16 + rng() * 0.03;
      for (let n = 0; n < 6; n++) {
        const d = drop + (rng() - 0.5) * 0.07;
        const w = wide * (0.8 + rng() * 0.3);
        const dx = (rng() - 0.5) * 0.035;
        const pts: V3[] = [];
        for (let q = 0; q <= 14; q++) {
          const t = (q / 14) * Math.PI * 2;
          const y = yr + 0.1 - (d / 2) * (1 - Math.cos(t));
          const xx = x + dx + Math.sin(t) * w * (0.3 + 0.7 * Math.sin(t / 2));
          pts.push([xx, y, zi(xx, y, 0.1 + n * 0.008)]);
        }
        L.path(pts, 0.02, n % 2 ? HEMP : ROPE);
      }
      for (const f of [0.17, 0.22]) {
        const y = yr + 0.1 - drop * f;
        const a = wide * 0.42;
        L.seg(
          [x - a, y, zi(x, y, 0.16)],
          [x + a, y - 0.02, zi(x, y, 0.16)],
          0.026,
          HEMP,
        );
      }
    });
    // The shot garland at the bulwark's foot.
    const yg = yd + 0.1;
    m.grid(
      1,
      1,
      (i, j) => {
        const x = j === 0 ? x0 : x1;
        return [x, i === 0 ? yd - 0.02 : yg, zi(x, yg, 0.2)];
      },
      WOOD_DARK,
    );
    m.grid(
      1,
      1,
      (i, j) => {
        const x = j === 0 ? x0 : x1;
        return [x, yg, zi(x, yg, i === 0 ? 0.0 : 0.2)];
      },
      WOOD_DARK,
    );
    for (const x of along(x0 + 0.08, x1 - 0.08, 0.135))
      ball(m, [x, yg + 0.04, zi(x, yg, 0.1)], 0.058);
  }
}

/** A row of leather fire buckets hung on the poop's beam, clear of the wheel and the ladders. */
function buckets(k: Kit, plan: DeckPlan): void {
  const m = k.parts.solid;
  const x = plan.overhangX + 0.11;
  const under = poopFlat(plan, plan.overhangX) - POOP_DECK;
  const top = under - BEAM.deep + 0.12;
  const w = Math.min(plan.half(plan.breakX), plan.half(plan.overhangX));
  const outer = w - LADDER.off - LADDER.wide - 0.35;
  for (const s of [-1, 1])
    for (const z of along(s * 1.15, s * outer, 0.4)) {
      m.tube([x, top - 0.3, z], [x, top, z], 0.085, 0.105, "#3a281c", 8, true);
      m.tube([x, top - 0.005, z], [x, top + 0.02, z], 0.11, 0.11, "#3b2a1d", 8);
      // Its handle.
      k.parts.lines.path(
        [
          [x, top, z - 0.1],
          [x, top + 0.08, z],
          [x, top, z + 0.1],
        ],
        0.015,
        "#1d1712",
      );
    }
}
