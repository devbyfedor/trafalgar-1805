import type { V3 } from "@/scenes/03-fleets/look/math";
import type { Steps } from "../../slices";
import { type Colour, mixColour } from "../builders";
import { along, type Kit, lerp, type P2, SIDES, type Side, slab } from "./kit";

/**
 * The Victory's stern: the counter and the three tiers of lights across it
 * (scene 3's design), the taffrail and its three lanterns, the rudder, and
 * the quarter galleries standing out from the sides, their lights in the
 * stern's own tiers so the two meet at the quarter.
 */

const DROP = 2.1;

/** The counter's letters as strokes in a unit box (u across, v up). */
const LETTERS: Record<
  string,
  readonly (readonly (readonly [number, number])[])[]
> = {
  V: [
    [
      [0, 1],
      [0.5, 0],
      [1, 1],
    ],
  ],
  I: [
    [
      [0.5, 0],
      [0.5, 1],
    ],
  ],
  C: [
    [
      [0.95, 0.8],
      [0.7, 1],
      [0.3, 1],
      [0.05, 0.75],
      [0.05, 0.25],
      [0.3, 0],
      [0.7, 0],
      [0.95, 0.2],
    ],
  ],
  T: [
    [
      [0, 1],
      [1, 1],
    ],
    [
      [0.5, 1],
      [0.5, 0],
    ],
  ],
  O: [
    [
      [0.3, 0],
      [0.05, 0.25],
      [0.05, 0.75],
      [0.3, 1],
      [0.7, 1],
      [0.95, 0.75],
      [0.95, 0.25],
      [0.7, 0],
      [0.3, 0],
    ],
  ],
  R: [
    [
      [0.05, 0],
      [0.05, 1],
      [0.65, 1],
      [0.9, 0.85],
      [0.9, 0.62],
      [0.65, 0.5],
      [0.05, 0.5],
    ],
    [
      [0.5, 0.5],
      [0.95, 0],
    ],
  ],
  Y: [
    [
      [0, 1],
      [0.5, 0.5],
      [1, 1],
    ],
    [
      [0.5, 0.5],
      [0.5, 0],
    ],
  ],
  // The other near ships' names (A2 part 2a).
  A: [
    [
      [0, 0],
      [0.5, 1],
      [1, 0],
    ],
    [
      [0.2, 0.4],
      [0.8, 0.4],
    ],
  ],
  B: [
    [
      [0.05, 0],
      [0.05, 1],
      [0.65, 1],
      [0.85, 0.88],
      [0.85, 0.62],
      [0.65, 0.52],
      [0.05, 0.52],
    ],
    [
      [0.65, 0.52],
      [0.92, 0.4],
      [0.92, 0.12],
      [0.7, 0],
      [0.05, 0],
    ],
  ],
  D: [
    [
      [0.05, 0],
      [0.05, 1],
      [0.55, 1],
      [0.9, 0.75],
      [0.9, 0.25],
      [0.55, 0],
      [0.05, 0],
    ],
  ],
  E: [
    [
      [0.9, 1],
      [0.05, 1],
      [0.05, 0],
      [0.9, 0],
    ],
    [
      [0.05, 0.52],
      [0.7, 0.52],
    ],
  ],
  F: [
    [
      [0.9, 1],
      [0.05, 1],
      [0.05, 0],
    ],
    [
      [0.05, 0.52],
      [0.7, 0.52],
    ],
  ],
  G: [
    [
      [0.95, 0.8],
      [0.7, 1],
      [0.3, 1],
      [0.05, 0.75],
      [0.05, 0.25],
      [0.3, 0],
      [0.7, 0],
      [0.95, 0.2],
      [0.95, 0.45],
      [0.55, 0.45],
    ],
  ],
  H: [
    [
      [0.05, 0],
      [0.05, 1],
    ],
    [
      [0.95, 0],
      [0.95, 1],
    ],
    [
      [0.05, 0.52],
      [0.95, 0.52],
    ],
  ],
  L: [
    [
      [0.05, 1],
      [0.05, 0],
      [0.9, 0],
    ],
  ],
  M: [
    [
      [0.05, 0],
      [0.05, 1],
      [0.5, 0.35],
      [0.95, 1],
      [0.95, 0],
    ],
  ],
  N: [
    [
      [0.05, 0],
      [0.05, 1],
      [0.95, 0],
      [0.95, 1],
    ],
  ],
  P: [
    [
      [0.05, 0],
      [0.05, 1],
      [0.65, 1],
      [0.9, 0.85],
      [0.9, 0.62],
      [0.65, 0.48],
      [0.05, 0.48],
    ],
  ],
  S: [
    [
      [0.92, 0.85],
      [0.7, 1],
      [0.3, 1],
      [0.08, 0.82],
      [0.1, 0.6],
      [0.9, 0.4],
      [0.92, 0.18],
      [0.7, 0],
      [0.3, 0],
      [0.08, 0.15],
    ],
  ],
  U: [
    [
      [0.05, 1],
      [0.05, 0.25],
      [0.3, 0],
      [0.7, 0],
      [0.95, 0.25],
      [0.95, 1],
    ],
  ],
  X: [
    [
      [0.05, 1],
      [0.95, 0],
    ],
    [
      [0.05, 0],
      [0.95, 1],
    ],
  ],
};
const DOME = 1.05;

interface Gallery {
  bottom: number;
  top: number;
  out: number;
  /** Its after and fore edges at height y (the drop and the dome close in). */
  xa: (y: number) => number;
  xf: (y: number) => number;
  /** How far it stands out from the side at (x, y). */
  bulge: (x: number, y: number) => number;
  /** The share of its full breadth the stern's face takes at height y. */
  atStern: (y: number) => number;
}

const clamp01 = (t: number): number => Math.min(1, Math.max(0, t));
/** A quarter round: 0 at the edge, 1 a full radius in. */
const round = (s: number): number => Math.sqrt(1 - (1 - clamp01(s)) ** 2);

function galleryShape(k: Kit): Gallery | null {
  const gs = k.spec.details.quarterGallery;
  if (!gs) return null;
  const { h } = k;
  const tiers = k.type.stern.tiers;
  const H = gs.top - gs.bottom;
  // Scene 1's gallery, raised so its lights are the stern's tiers.
  const bottom = tiers.length ? tiers[0].y0 - 0.6 : gs.bottom;
  const top = bottom + H;
  const out = k.type.stern.galleryOut;
  const fore = (y: number): number =>
    gs.endX -
    (y - bottom) * 0.07 +
    0.4 * Math.sin(Math.PI * clamp01((y - bottom) / H));
  // Its after edge is the stern's own, all the way down: the lower
  // finishing sweeps down and aft to a point against the counter's edge.
  const xa = (y: number): number => h.sternX(y);
  const xf = (y: number): number => {
    if (y > top)
      return lerp(fore(top), h.sternX(top) + 1.6, clamp01((y - top) / DOME));
    if (y >= bottom) return fore(y);
    return lerp(
      fore(bottom),
      h.sternX(bottom - DROP) + 1.1,
      clamp01((bottom - y) / DROP),
    );
  };
  const swell = (y: number): number => {
    if (y > top) return Math.cos((clamp01((y - top) / DOME) * Math.PI) / 2);
    if (y >= bottom) return 1;
    return (1 - clamp01((bottom - y) / DROP)) ** 1.3;
  };
  return {
    bottom,
    top,
    out,
    xa,
    xf,
    bulge: (x, y) => out * swell(y) * round((xf(y) - x) / 1.3),
    atStern: swell,
  };
}

/** In steps (`../../slices.ts`). */
export function* buildStern(k: Kit): Steps {
  const g = galleryShape(k);
  yield "stern: the gallery's shape";
  sternFace(k, g);
  yield "stern: its face";
  rudder(k);
  yield "stern: the rudder";
  if (g)
    for (const side of SIDES) {
      gallery(k, side, g);
      yield "stern: a gallery";
    }
}

// ---- The stern's face ------------------------------------------------------------

function sternFace(k: Kit, g: Gallery | null): void {
  const { h, parts } = k;
  const P = k.type.paint;
  const design = k.type.stern;
  const yTop = h.taffrailY;
  const sx = (y: number): number => h.sternX(y);
  const half = (y: number): number =>
    k.hb(sx(y) + 0.02, y) + (g ? g.out * g.atStern(y) : 0);
  const arch = (s: number): number => 0.3 * (1 - s * s);
  const at = (y: number, s: number, aft = 0, lift = 0): V3 => [
    sx(y) - aft,
    y + lift,
    s * half(y),
  ];
  const copperTop = k.spec.hull.copperAbove;
  const ys = [
    ...along(-1, copperTop, 0.7),
    ...along(copperTop, design.counter[0], 0.3).slice(1),
    ...along(design.counter[0], yTop, 0.3).slice(1),
  ];
  const ns = 14;
  const last = ys.length - 1;
  parts.solid.grid(
    ns,
    last,
    (i, j) => {
      const s = -1 + (2 * i) / ns;
      return at(ys[j], s, 0, j === last ? arch(s) : 0);
    },
    (_i, j) => {
      const y = (ys[j] + ys[j + 1]) / 2;
      if (y < copperTop) return P.copper;
      return y < design.counter[0] ? P.hull : P.sternGround;
    },
    { perCell: true },
  );

  /** A piece laid on the face, `aft` proud of it. */
  const piece = (
    s0: number,
    s1: number,
    y0: number,
    y1: number,
    colour: Colour,
    aft: number,
    arched = false,
  ): void => {
    const cols = Math.max(1, Math.ceil(((s1 - s0) * half(y0)) / 0.9));
    const rows = Math.max(1, Math.ceil((y1 - y0) / 0.3));
    parts.solid.grid(
      cols,
      rows,
      (i, j) => {
        const s = lerp(s0, s1, i / cols);
        return at(
          lerp(y0, y1, j / rows),
          s,
          aft,
          arched ? (arch(s) * j) / rows : 0,
        );
      },
      colour,
    );
  };
  const trim = P.sternTrim;
  const bar = mixColour(trim, P.glass, 0.25);

  // The counter's name: her letters, drawn, on a carved band.
  if (design.name) {
    const yn = (design.counter[0] + design.counter[1]) / 2;
    piece(-0.62, 0.62, yn - 0.24, yn + 0.24, trim, 0.05);
    const w = half(yn);
    const tall = 0.28;
    const wide = 0.2;
    const gap = 0.11;
    const word = (
      k.build.name ?? k.spec.name.replace(/^HMS\s+/i, "")
    ).toUpperCase();
    let z = -(word.length * (wide + gap) - gap) / 2;
    for (const ch of word) {
      for (const stroke of LETTERS[ch] ?? [])
        parts.lines.path(
          stroke.map(([u, v]) =>
            at(yn - tall / 2 + v * tall, (z + u * wide) / w, 0.08),
          ),
          0.045,
          P.sternGround,
        );
      z += wide + gap;
    }
  }
  // The knuckle under the lights.
  piece(-1, 1, design.counter[1] - 0.14, design.counter[1], trim, 0.05);

  for (const tier of design.tiers) {
    // The carved rail under the lights, the lights, the cornice over them.
    piece(-1, 1, tier.y0 - 0.38, tier.y0, trim, 0.07);
    // Its balusters, drawn.
    for (const sb of along(-0.97, 0.97, 0.26 / half(tier.y0)))
      parts.lines.seg(
        at(tier.y0 - 0.32, sb, 0.09),
        at(tier.y0 - 0.06, sb, 0.09),
        0.05,
        P.sternGround,
        0.5,
      );
    const n = tier.lights;
    const spread = 0.92;
    const pitch = (2 * spread) / n;
    for (let i = 0; i < n; i++) {
      const s0 = -spread + pitch * (i + 0.14);
      const s1 = s0 + pitch * 0.72;
      piece(s0, s1, tier.y0 + 0.1, tier.y1, P.glass, 0.03);
      // Its glazing bars.
      const sm = (s0 + s1) / 2;
      parts.lines.seg(
        at(tier.y0 + 0.1, sm, 0.05),
        at(tier.y1, sm, 0.05),
        0.04,
        bar,
        0.85,
      );
      for (const v of [1 / 3, 2 / 3]) {
        const y = lerp(tier.y0 + 0.1, tier.y1, v);
        parts.lines.seg(at(y, s0, 0.05), at(y, s1, 0.05), 0.04, bar, 0.85);
      }
    }
    // The mullions between the lights.
    for (let i = 0; i <= n; i++) {
      const sc = -spread + pitch * i;
      piece(sc - pitch * 0.07, sc + pitch * 0.07, tier.y0, tier.y1, trim, 0.06);
    }
    piece(-1, 1, tier.y1, tier.y1 + 0.22, trim, 0.08);
  }
  // The quarter pieces at the face's edges, and the taffrail's carving.
  for (const s of [-1, 1])
    piece(
      Math.min(s, s * 0.945),
      Math.max(s, s * 0.945),
      design.counter[1],
      yTop - 0.75,
      trim,
      0.06,
    );
  piece(-1, 1, yTop - 0.75, yTop, trim, 0.06, true);
  // Its mouldings, drawn (a plain carved band, as scene 3's).
  for (const [dy, alpha] of [
    [0.03, 0.6],
    [0.5, 0.35],
  ] as const)
    parts.lines.path(
      along(-1, 1, 0.1).map((s) =>
        at(yTop - 0.75 + dy, s, 0.09, (arch(s) * dy) / 0.75),
      ),
      0.045,
      "#000000",
      alpha,
    );

  // The taffrail's cap and its inner face over the poop.
  const deckY = k.deckY(sx(yTop) + 1);
  parts.solid.grid(
    ns,
    1,
    (i, j) => {
      const s = -1 + (2 * i) / ns;
      const p = at(yTop, s, 0, arch(s));
      return j === 0 ? p : [p[0] + 0.35, p[1], p[2] * 0.96];
    },
    P.hull,
  );
  parts.solid.grid(
    ns,
    1,
    (i, j) => {
      const s = -1 + (2 * i) / ns;
      const y = j === 0 ? deckY : yTop;
      const p = at(y, s, 0, j === 0 ? 0 : arch(s));
      return [p[0] + 0.35, p[1], p[2] * 0.96];
    },
    P.inboard,
  );

  // Three lanterns on the taffrail, the middle one the largest.
  const n = design.lanterns;
  for (let i = 0; i < n; i++) {
    const s = n === 1 ? 0 : -1 + (2 * i) / (n - 1);
    const big = n > 1 && i === (n - 1) / 2;
    lantern(
      k,
      [sx(yTop) - 0.12, yTop + arch(s * 0.62), s * half(yTop) * 0.62],
      big,
    );
  }
}

function lantern(k: Kit, base: V3, big: boolean): void {
  const { parts } = k;
  const trim = k.type.paint.sternTrim;
  const glass = mixColour(trim, "#e8d7a6", 0.75);
  const s = big ? 1.25 : 1;
  const r = 0.42 * s;
  const H = 1.3 * s;
  const up = (dy: number): V3 => [base[0], base[1] + dy, base[2]];
  const y0 = 0.45;
  parts.solid.tube(up(-0.15), up(y0), 0.05, 0.05, trim, 5);
  parts.solid.tube(up(y0 - 0.04), up(y0 + 0.08), r * 0.66, r * 0.68, trim, 6);
  parts.solid.tube(up(y0 + 0.08), up(y0 + H * 0.62), r * 0.62, r, glass, 6);
  parts.solid.tube(
    up(y0 + H * 0.62),
    up(y0 + H * 0.7),
    r * 1.06,
    r * 1.06,
    trim,
    6,
  );
  parts.solid.tube(
    up(y0 + H * 0.7),
    up(y0 + H * 0.98),
    r * 0.95,
    r * 0.2,
    trim,
    6,
    true,
  );
  parts.solid.tube(up(y0 + H * 0.98), up(y0 + H * 1.22), 0.05, 0.03, trim, 4);
  // The frame between its panes.
  for (let e = 0; e < 6; e++) {
    const a = (e / 6) * Math.PI * 2;
    const c = Math.cos(a);
    const d = Math.sin(a);
    parts.lines.seg(
      [base[0] + c * r * 0.63, base[1] + y0 + 0.08, base[2] + d * r * 0.63],
      [base[0] + c * r * 1.01, base[1] + y0 + H * 0.62, base[2] + d * r * 1.01],
      0.05,
      trim,
    );
  }
}

// ---- The rudder -------------------------------------------------------------------

function rudder(k: Kit): void {
  const { h, parts } = k;
  const P = k.type.paint;
  const top = k.type.stern.counter[0] + 0.3;
  const copperTop = k.spec.hull.copperAbove;
  const width = (y: number): number => 0.55 + (2.7 - y) * 0.12;
  const part = (y0: number, y1: number, colour: Colour): void => {
    const ys = along(y0, y1, 0.5);
    const outline: P2[] = [
      ...ys.map((y): P2 => [h.sternX(y) + 0.05, y]),
      ...[...ys].reverse().map((y): P2 => [h.sternX(y) - width(y), y]),
    ];
    slab(parts.solid, outline, -0.2, 0.2, colour);
  };
  part(-1, copperTop, P.copper);
  part(copperTop, top, P.hull);
  // Its irons.
  for (const y of [0.9, 1.7, 2.5])
    for (const z of [-0.21, 0.21])
      parts.lines.seg(
        [h.sternX(y) + 0.3, y, z * 1.6],
        [h.sternX(y) - width(y) * 0.8, y - 0.05, z],
        0.07,
        "#1f1d1b",
      );
}

// ---- The quarter galleries ----------------------------------------------------------

function gallery(k: Kit, side: Side, g: Gallery): void {
  const { parts } = k;
  const P = k.type.paint;
  const gs = k.spec.details.quarterGallery;
  if (!gs) return;
  const G = (x: number, y: number, extra = 0): V3 =>
    k.pt(x, y, side, g.bulge(x, y) + extra);
  const ys = [
    ...along(g.bottom - DROP, g.bottom, 0.35),
    ...along(g.bottom, g.top, 0.4).slice(1),
    ...along(g.top, g.top + DOME, 0.18).slice(1),
  ];
  const nu = 16;
  parts.solid.grid(
    nu,
    ys.length - 1,
    (i, j) => {
      const y = ys[j];
      const u = 1 - (1 - i / nu) ** 1.7;
      return G(lerp(g.xa(y), g.xf(y), u), y);
    },
    P.sternGround,
  );
  /** A piece laid on the body: from d0 to d1 forward of its after edge. */
  const piece = (
    d0: number,
    d1: number,
    y0: number,
    y1: number,
    colour: Colour,
    extra: number,
  ): void => {
    const cols = Math.max(1, Math.ceil((d1 - d0) / 0.3));
    const rows = Math.max(1, Math.ceil((y1 - y0) / 0.35));
    parts.solid.grid(
      cols,
      rows,
      (i, j) => {
        const y = lerp(y0, y1, j / rows);
        const x = Math.min(g.xa(y) + lerp(d0, d1, i / cols), g.xf(y));
        return G(x, y, extra);
      },
      colour,
    );
  };
  const trim = P.sternTrim;
  const bar = mixColour(trim, P.glass, 0.25);
  const len = (y: number): number => g.xf(y) - g.xa(y);
  const tiers = k.type.stern.tiers;
  piece(0, len(g.bottom) + 0.1, g.bottom, g.bottom + 0.16, trim, 0.06);
  for (const tier of tiers) {
    const full = len(tier.y0) + 0.15;
    piece(0, full, tier.y0 - 0.38, tier.y0, trim, 0.07);
    piece(0, full, tier.y1, tier.y1 + 0.22, trim, 0.08);
    const n = gs.windowsPerTier;
    const w = (len(tier.y0) - 0.95) / n;
    for (let i = 0; i < n; i++) {
      const d0 = 0.35 + i * w + 0.13;
      const d1 = 0.35 + (i + 1) * w - 0.13;
      piece(d0, d1, tier.y0 + 0.1, tier.y1, P.glass, 0.03);
      const dm = (d0 + d1) / 2;
      const ya = tier.y0 + 0.1;
      const ym = (ya + tier.y1) / 2;
      parts.lines.path(
        [ya, ym, tier.y1].map((y) => G(g.xa(y) + dm, y, 0.06)),
        0.04,
        bar,
        0.85,
      );
      parts.lines.path(
        [d0, dm, d1].map((d) => G(g.xa(ym) + d, ym, 0.06)),
        0.04,
        bar,
        0.85,
      );
    }
    // Carved pilasters between the lights.
    for (let i = 0; i <= n; i++) {
      const d = 0.35 + i * w;
      piece(d - 0.07, d + 0.07, tier.y0, tier.y1, trim, 0.06);
    }
  }
  piece(0, len(g.top) + 0.1, g.top - 0.1, g.top + 0.12, trim, 0.07);
  // A finial on the dome (the drop ends in a plain point under the counter).
  const domeY = g.top + DOME;
  parts.solid.box(
    k.pt(g.xa(domeY) + 0.8, domeY + 0.12, side, 0.1),
    [0.08, 0, 0],
    [0, 0.24, 0],
    [0, 0, 0.08],
    trim,
  );
}
