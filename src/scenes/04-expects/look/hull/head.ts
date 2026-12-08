import type { V3 } from "@/scenes/03-fleets/look/math";
import type { Steps } from "../../slices";
import {
  add,
  along,
  bar,
  circlePts,
  cross3,
  cubicPts,
  disc,
  fillPoly,
  type Kit,
  lerp,
  mul,
  type P2,
  quadPts,
  SIDES,
  slab,
  sub,
  unit3,
} from "./kit";

/**
 * The Victory's head, in three dimensions from scene 1's elevation: the
 * beakhead bulkhead across the bow, the head's platform, the knee of the
 * head with its trailboard, the head rails running from the bow's sides in
 * to the figure's back, the timbers, the cheeks, the hawse holes, the
 * figurehead (the crowned arms held by two cupids), the catheads and the
 * catted anchors.
 */
/** In steps (`../../slices.ts`). */
export function* buildHead(k: Kit): Steps {
  bulkhead(k);
  yield "head: the bulkhead";
  knee(k);
  yield "head: the knee";
  figurehead(k);
  yield "head: the figurehead";
  catheads(k);
  yield "head: the catheads";
}

/** The figure's foot on the knee (scene 1's `figBase`). */
function figBase(k: Kit): P2 {
  const head = k.spec.details.head;
  const y = k.h.beakBottom - 0.2;
  return [k.h.stemX(y) + head.length - 1.6, head.figureheadBase];
}

function bulkhead(k: Kit): void {
  const { h, parts } = k;
  const P = k.type.paint;
  const x = h.beakX;
  const yb = h.beakBottom;
  const yt = h.rail(x);
  const at = (y: number, s: number, fwd = 0): V3 => [
    x + fwd,
    y,
    s * k.hb(x, y),
  ];
  const ys = along(yb, yt, 0.4);
  parts.solid.grid(
    12,
    ys.length - 1,
    (i, j) => at(ys[j], -1 + i / 6),
    P.beakhead,
  );
  const piece = (
    s0: number,
    s1: number,
    y0: number,
    y1: number,
    colour: string,
    fwd: number,
  ): void => {
    const cols = Math.max(1, Math.ceil((s1 - s0) * 5));
    parts.solid.grid(
      cols,
      2,
      (i, j) => at(lerp(y0, y1, j / 2), lerp(s0, s1, i / cols), fwd),
      colour,
    );
  };
  // Two round-houses and the doors between them.
  for (const [s, w] of [
    [-0.62, 0.2],
    [0.62, 0.2],
    [-0.16, 0.1],
    [0.16, 0.1],
  ])
    piece(s - w, s + w, yb + 0.12, yb + 1.7, P.hull, 0.04);
  piece(-1, 1, yt - 0.42, yt - 0.28, P.band, 0.05);
  piece(-1, 1, yb, yb + 0.1, P.band, 0.05);
  // Its cap, and its inner face over the forecastle.
  const deckY = k.deckY(x - 1);
  parts.solid.grid(
    12,
    1,
    (i, j) => {
      const p = at(yt, -1 + i / 6);
      return j === 0 ? p : [p[0] - 0.35, p[1], p[2] * 0.97];
    },
    P.hull,
  );
  parts.solid.grid(
    12,
    1,
    (i, j) => {
      const p = at(j === 0 ? deckY : yt, -1 + i / 6);
      return [p[0] - 0.35, p[1], p[2] * 0.97];
    },
    P.inboard,
  );
  // The head's platform, forward to the stem.
  const xe = h.stemX(yb);
  const xs = along(x, xe, 0.4);
  parts.solid.grid(
    xs.length - 1,
    2,
    (i, j) => [xs[i], yb, (j - 1) * k.hb(xs[i], yb)],
    "#7d6b52",
  );
  for (const xg of xs.slice(1, -1))
    parts.lines.seg(
      [xg, yb + 0.02, -k.hb(xg, yb) * 0.9],
      [xg, yb + 0.02, k.hb(xg, yb) * 0.9],
      0.05,
      "#000000",
      0.35,
    );
}

function knee(k: Kit): void {
  const { h, spec, parts } = k;
  const P = k.type.paint;
  const head = spec.details.head;
  const yb = h.beakBottom;
  const sBase: P2 = [h.stemX(0.8), 0.8];
  const sTop: P2 = [h.stemX(yb - 0.2), yb - 0.2];
  const fig = figBase(k);
  // The knee of the head: a curved cutwater from the stem up to the figure.
  const lower = cubicPts(
    sBase,
    [sBase[0] + head.length * 0.45, 1.2],
    [fig[0] + 0.4, fig[1] - 2.6],
    [fig[0] + 0.55, fig[1] - 0.2],
    16,
  );
  const upper = cubicPts(
    [fig[0] - 0.45, fig[1] + 0.15],
    [fig[0] - 0.9, fig[1] - 1.9],
    [sTop[0] + 0.6, 2.4],
    [h.stemX(3.2), 3.2],
    16,
  );
  const stem = along(3.2, 0.8, 0.6)
    .slice(1, -1)
    .map((y): P2 => [h.stemX(y) - 0.25, y]);
  const thick = 0.22;
  slab(parts.solid, [...lower, ...upper, ...stem], -thick, thick, P.hull);
  // The stem above the knee, up to the platform.
  const post = along(3.0, yb, 0.5);
  slab(
    parts.solid,
    [
      ...post.map((y): P2 => [h.stemX(y) - 0.5, y]),
      ...[...post].reverse().map((y): P2 => [h.stemX(y) + 0.28, y]),
    ],
    -thick,
    thick,
    P.hull,
  );

  for (const side of SIDES) {
    // The trailboard's line along the knee.
    const trail = cubicPts(
      [h.stemX(2.6) + 0.4, 2.7],
      [sBase[0] + head.length * 0.42, 2.9],
      [fig[0] - 0.3, fig[1] - 2.0],
      [fig[0], fig[1] - 0.4],
      14,
    );
    // (Solid, like the cheeks below: a bright line would not take the
    // side's shade.)
    bar(
      parts.solid,
      trail.map(([x, y]): V3 => [x, y, side * (thick + 0.03)]),
      0.085,
      P.band,
      5,
    );
    // Head rails: from the bow under the cathead, sweeping down in a deep
    // curve and in to the back of the figure.
    const rails: V3[][] = [];
    for (let r = 0; r < head.rails; r++) {
      const start: P2 = [h.beakX - 0.15 + r * 0.1, 10.05 - r * 1.05];
      const end: P2 = [fig[0] - 0.55, fig[1] + 1.55 - r * 0.52];
      const sag = 2.3 - r * 0.5;
      const z0 = k.hb(start[0], start[1]) + 0.05;
      const z1 = 0.3 + r * 0.04;
      const pts = cubicPts(
        start,
        [start[0] + 1.1, start[1] - sag],
        [end[0] - 2.8, end[1] - sag * 0.75],
        end,
        18,
      ).map(
        ([x, y], i): V3 => [
          x,
          y,
          side * (z1 + (z0 - z1) * (1 - i / 18) ** 1.5),
        ],
      );
      rails.push(pts);
      bar(parts.solid, pts, 0.085, P.band, 6);
    }
    // Head timbers: uprights between the lowest rail and the upper one.
    const top = rails[0];
    const low = rails[rails.length - 1];
    if (top && low && rails.length > 1)
      for (const i of [4, 7, 10, 13]) {
        const a = low[i];
        const b = top.reduce((best, p) =>
          Math.abs(p[0] - a[0] - 0.12) < Math.abs(best[0] - a[0] - 0.12)
            ? p
            : best,
        );
        parts.lines.seg(a, b, 0.14, P.hull);
      }
    // Cheeks: two curved knees along the bow above and below the hawse.
    for (const cy of [3.0, 4.6]) {
      const sx = h.stemX(cy);
      const pts = quadPts(
        // (From the stem's own side: scene 1's elevation runs them 1.4 m
        // on along the knee, which here would stand clear of it.)
        [sx + 0.3, cy + 0.2],
        [sx - 0.8, cy + 0.1],
        [sx - 3.6, cy + 0.55],
        12,
      ).map(([x, y]): V3 => {
        const onBow = x < h.stemX(y);
        const z = onBow
          ? Math.max(k.hb(x, y) + 0.07, thick + 0.04)
          : thick + 0.04;
        return [x, y, side * z];
      });
      bar(parts.solid, pts, 0.1, P.band, 6);
    }
    for (const hh of spec.details.hawse ?? [])
      disc(
        parts.solid,
        k.pt(hh.x, hh.y, side, 0.09),
        k.nrm(hh.x, hh.y, side),
        0.26,
        "#0e0d0c",
        10,
      );
  }
}

/**
 * The figurehead (1801–03): the royal arms, crowned, held by two cupids,
 * the starboard one's sash blue, the larboard one's red; a carved scroll
 * bracket below. Scene 1's flat shapes given their thickness across the
 * ship, so the group reads from abeam as scene 1 drew it and from ahead as
 * a shield between two figures.
 */
/**
 * The figurehead by its kind: the Victory's crowned arms held by two
 * cupids (her type's own: scene 3's british three-decker is hers); one
 * draped figure (scene 3's default: the French ships' and the other British
 * three-deckers'); a crowned rampant lion, gilt (the Spanish ships'); a
 * group of three draped figures (the Trinidad's Holy Trinity); or none.
 */
function figurehead(k: Kit): void {
  const kind =
    k.build.figure?.kind ??
    k.type.figure?.kind ??
    (k.type.id === "british-three-decker" ? "arms" : "figure");
  if (kind === "none") return;
  if (kind === "arms") {
    arms(k);
    return;
  }
  const head = k.spec.details.head;
  const [fx, fy] = figBase(k);
  const H =
    Math.max(1.6, head.figureheadTop - head.figureheadBase) *
    (k.type.figure?.scale ?? 1);
  const foot: V3 = [fx + 0.2, fy, 0];
  const colour = k.type.paint.figurehead;
  if (kind === "lion") carved(k, LION, foot, H, H * 0.2, colour, false);
  else if (kind === "group") {
    // The two at the sides a little lower and behind, the middle one taller.
    for (const z of [-1, 1])
      carved(
        k,
        DRAPED,
        add(foot, [-0.25, 0, z * H * 0.17]),
        H * 0.84,
        H * 0.13,
        colour,
        false,
      );
    carved(k, DRAPED, foot, H, H * 0.15, colour, true);
  } else carved(k, DRAPED, foot, H, H * 0.17, colour, true);
  scroll(k, fx, fy);
}

/**
 * A carved figure's outline (scene 3's, `03-fleets/look/figure.ts`), by
 * height share t: forward and aft of its axis and half its breadth, in
 * half-widths; its head's height, reach forward and radius.
 */
interface Carving {
  front: readonly P2[];
  back: readonly P2[];
  sym: readonly P2[];
  head: { t: number; fwd: number; r: number };
}

const DRAPED: Carving = {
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
const LION: Carving = {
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

function contour(c: readonly P2[], t: number): number {
  for (let i = 1; i < c.length; i++) {
    const [t1, w1] = c[i];
    if (t <= t1) {
      const [t0, w0] = c[i - 1];
      return w0 + ((w1 - w0) * (t - t0)) / Math.max(1e-6, t1 - t0);
    }
  }
  return c[c.length - 1][1];
}

/**
 * One carved body, painted: rings about an axis leaning out about 22° with
 * the head (scene 3's), its outline scene 3's from abeam and from ahead,
 * a round head, and (a draped figure's) an arm reaching forward.
 */
function carved(
  k: Kit,
  shape: Carving,
  foot: V3,
  H: number,
  hw: number,
  colour: string,
  arm: boolean,
): void {
  const { parts } = k;
  const axis = unit3([0.4, 1, 0]);
  const fwd = unit3([1, -0.4, 0]);
  const top = shape.sym[shape.sym.length - 1][0];
  const ring = (t: number, s: number): V3 => {
    const f = contour(shape.front, t);
    const b = contour(shape.back, t);
    const w = contour(shape.sym, t);
    const mid = ((f + b) / 2) * hw;
    const half = ((f - b) / 2) * hw;
    const a = s * Math.PI * 2;
    return add(
      add(foot, mul(axis, t * H)),
      add(mul(fwd, mid + Math.cos(a) * half), [0, 0, Math.sin(a) * w * hw]),
    );
  };
  const rows = k.light ? 6 : 10;
  const cols = k.light ? 8 : 10;
  parts.solid.grid(
    cols,
    rows,
    (i, j) => ring((top * j) / rows, i / cols),
    colour,
  );
  // The crown of the body closed, and the head over it.
  const cap: V3[] = [];
  for (let i = 0; i < cols; i++) cap.push(ring(top, i / cols));
  parts.solid.face(cap, colour, { normal: axis });
  const hc = add(
    add(foot, mul(axis, shape.head.t * H)),
    mul(fwd, shape.head.fwd * hw),
  );
  const hr = shape.head.r * H;
  for (let j = 0; j < 4; j++) {
    const a0 = (j / 4) * Math.PI - Math.PI / 2;
    const a1 = ((j + 1) / 4) * Math.PI - Math.PI / 2;
    parts.solid.tube(
      add(hc, mul(axis, Math.sin(a0) * hr)),
      add(hc, mul(axis, Math.sin(a1) * hr)),
      Math.cos(a0) * hr + 0.01,
      Math.cos(a1) * hr + 0.01,
      colour,
      8,
      j === 3,
    );
  }
  if (!arm) return;
  // An arm reaching forward from each shoulder.
  for (const z of [-1, 1]) {
    const sh = add(add(foot, mul(axis, 0.76 * H)), [0, 0, z * 0.55 * hw]);
    const hand = add(
      add(sh, mul(fwd, 1.5 * hw)),
      add(mul(axis, 0.05 * H), [0, 0, z * 0.2 * hw]),
    );
    parts.solid.tube(sh, hand, 0.06 * H, 0.04 * H, colour, 6, true);
  }
}

/** The carved scroll under a figure's foot, in the trim's colour. */
function scroll(k: Kit, fx: number, fy: number): void {
  const [x0, y0] = [fx - 0.5, fy - 0.15];
  slab(
    k.parts.solid,
    [
      ...cubicPts(
        [x0, y0 + 0.1],
        [x0 + 0.4, y0 - 0.12],
        [x0 + 0.9, y0 - 0.08],
        [x0 + 1.15, y0 + 0.12],
        6,
      ),
      ...quadPts(
        [x0 + 1.15, y0 + 0.12],
        [x0 + 1.2, y0 + 0.26],
        [x0 + 1.0, y0 + 0.3],
        3,
        true,
      ),
      [x0 + 0.1, y0 + 0.32],
    ],
    -0.3,
    0.3,
    k.type.paint.sternTrim,
  );
}

/** The Victory's: the crowned arms held by two cupids (her research's figurehead of 1801–03). */
function arms(k: Kit): void {
  const { spec, parts } = k;
  const head = spec.details.head;
  const paint = spec.paint;
  const [fx, fy] = figBase(k);
  const fh = head.figureheadTop - head.figureheadBase;
  const at = (dx: number, q: number): P2 => [fx + dx, fy + fh * q];
  const white = k.type.paint.figurehead;
  const red = "#8e2c22";
  const acc = paint.figureAccents;
  const gold = acc?.crown ?? "#c9a24a";
  // The bracket: a carved scroll curling under the group.
  slab(
    parts.solid,
    [
      ...cubicPts(
        at(-0.75, 0.06),
        at(-0.2, -0.08),
        at(0.55, -0.04),
        at(0.95, 0.12),
        8,
      ),
      ...quadPts(at(0.95, 0.12), at(1.05, 0.22), at(0.9, 0.26), 4, true),
      ...cubicPts(
        at(0.9, 0.26),
        at(0.5, 0.12),
        at(-0.2, 0.1),
        at(-0.68, 0.22),
        8,
        true,
      ),
    ],
    -0.36,
    0.36,
    acc?.scroll ?? "#3b5a8a",
  );
  // The shield of the royal arms, and the crown over it.
  const shield: P2[] = [
    at(-0.6, 0.84),
    ...quadPts(at(0.22, 0.88), at(0.3, 0.55), at(-0.12, 0.28), 6),
    ...quadPts(at(-0.12, 0.28), at(-0.62, 0.5), at(-0.6, 0.84), 6, true).slice(
      0,
      -1,
    ),
  ];
  slab(parts.solid, shield, -0.42, 0.42, red);
  for (const z of [-0.43, 0.43])
    parts.lines.path(
      [...shield, shield[0]].map(([x, y]): V3 => [x, y, z]),
      0.06,
      gold,
    );
  // Its face, seen from ahead: the arms' quarters in gold.
  const front = quadPts(at(0.22, 0.88), at(0.3, 0.55), at(-0.12, 0.28), 6);
  parts.lines.path(
    front.map(([x, y]): V3 => [x + 0.02, y, 0]),
    0.07,
    gold,
  );
  for (const z of [-0.41, 0.41])
    parts.lines.path(
      front.map(([x, y]): V3 => [x + 0.02, y, z]),
      0.06,
      gold,
    );
  slab(
    parts.solid,
    [
      at(-0.52, 0.86),
      at(0.16, 0.89),
      at(0.2, 0.97),
      at(0.02, 0.94),
      at(-0.14, 1.02),
      at(-0.3, 0.93),
      at(-0.5, 0.96),
    ],
    -0.38,
    0.38,
    gold,
  );
  for (const side of SIDES) {
    // A cupid: head, body leaning forward, raised arm.
    const body: P2[] = [
      ...cubicPts(
        at(0.05, 0.16),
        at(0.55, 0.12),
        at(0.95, 0.38),
        at(0.78, 0.6),
        8,
      ),
      ...quadPts(at(0.78, 0.6), at(0.55, 0.66), at(0.32, 0.6), 4, true),
      at(0.1, 0.82),
      at(-0.02, 0.78),
      at(0.2, 0.52),
      ...quadPts(at(0.2, 0.52), at(-0.05, 0.4), at(0.05, 0.16), 4, true).slice(
        0,
        -1,
      ),
    ];
    const z0 = side * 0.45;
    const z1 = side * 0.8;
    slab(parts.solid, body, z0, z1, white);
    slab(parts.solid, circlePts(at(0.58, 0.69), 0.26, 10), z0, z1, white);
    fillPoly(
      parts.solid,
      [at(0.18, 0.22), at(0.8, 0.52), at(0.74, 0.6), at(0.1, 0.31)].map(
        ([x, y]): V3 => [x, y, side * 0.815],
      ),
      [0, 0, side],
      side === 1 ? (acc?.sashStarboard ?? "#34508a") : red,
    );
  }
}

function catheads(k: Kit): void {
  const { spec, parts } = k;
  const P = k.type.paint;
  const cat = spec.details.cathead;
  const iron = "#252321";
  for (const side of SIDES) {
    const zs = k.hb(cat.x, cat.y);
    const root: V3 = [cat.x - 0.5, cat.y - 0.05, side * (zs - 0.5)];
    const tip: V3 = [cat.x + 1.2, cat.y + 0.4, side * (zs + 1.5)];
    const axis = mul(sub(tip, root), 0.5);
    const dir = unit3(axis);
    const across = unit3(cross3(dir, [0, 1, 0]));
    const up = cross3(across, dir);
    parts.solid.box(
      add(root, axis),
      axis,
      mul(up, 0.21),
      mul(across, 0.21),
      P.band,
    );
    // The bower anchor, catted and fished: its ring under the cathead, its
    // crown lashed aft along the side.
    const ring: V3 = [tip[0] - 0.15, tip[1] - 0.75, tip[2] - side * 0.15];
    parts.lines.seg(tip, ring, 0.09, "#2a221c");
    const cx = cat.x - 3.7;
    const cy = cat.y - 2.9;
    const crown: V3 = [cx, cy, side * (k.hb(cx, cy) + 0.38)];
    parts.solid.tube(ring, crown, 0.12, 0.16, iron, 6, true);
    const u = unit3(sub(crown, ring));
    // The stock stands roughly upright just below the ring.
    const s = add(ring, mul(u, 0.55));
    parts.solid.box(
      [s[0], s[1] - 0.15, s[2]],
      [0.13, 0, 0],
      [0, 1.35, 0],
      [0, 0, 0.13],
      iron,
    );
    // Arms and palms against the bill-board.
    const n = unit3([-u[1], u[0], 0]);
    for (const sign of [1, -1]) {
      const mid = add(crown, add(mul(n, sign * 0.9), mul(u, -0.05)));
      const end = add(crown, add(mul(n, sign * 1.45), mul(u, -0.4)));
      bar(parts.solid, [crown, mid, end], 0.1, iron, 6);
      parts.solid.face(
        [
          add(end, mul(n, sign * 0.12)),
          add(end, add(mul(u, -0.55), mul(n, sign * -0.12))),
          add(end, add(mul(u, -0.3), mul(n, sign * 0.3))),
        ],
        iron,
        { normal: [0, 0, side] },
      );
    }
  }
}
