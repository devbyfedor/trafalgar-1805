import type { V3 } from "@/scenes/03-fleets/look/math";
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
export function buildHead(k: Kit): void {
  bulkhead(k);
  knee(k);
  figurehead(k);
  catheads(k);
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
function figurehead(k: Kit): void {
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
