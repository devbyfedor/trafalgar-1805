import type { V3 } from "@/scenes/03-fleets/look/math";
import type { Colour } from "../builders";
import { bar, fillPoly, type Kit, SIDES, type Side } from "./kit";

/**
 * The Victory's boats: the launch and two more on the skid beams in the
 * waist, and her two sea boats, hanging in the quarter davits by the poop
 * or towed astern on their painters (`state.seaBoats`).
 */

interface Boat {
  /** Midships at the gunwale's level. */
  c: V3;
  length: number;
  beam: number;
  depth: number;
  /** The bottom, the upper strake, the inside. */
  out: Colour;
  strake: Colour;
  inside: Colour;
}

function boat(k: Kit, b: Boat): void {
  const { parts } = k;
  const nu = 12;
  const nv = 5;
  const half = (u: number): number =>
    (b.beam / 2) *
    (u > 0 ? (1 - Math.min(1, u) ** 2.3) ** 0.62 : 1 - 0.42 * Math.abs(u) ** 3);
  const gunwale = (u: number): number =>
    b.c[1] + b.depth * (u > 0 ? 0.22 : 0.13) * Math.abs(u) ** 2.2;
  const keel = (u: number): number =>
    b.c[1] - b.depth * (1 - 0.28 * Math.abs(u) ** 3);
  /** A point of the shell: u along her, v from the keel up to the gunwale. */
  const shell = (u: number, v: number, side: Side, shrink = 1): V3 => {
    const a = (v * Math.PI) / 2;
    const yk = keel(u);
    const yg = gunwale(u);
    return [
      b.c[0] + (u * b.length) / 2,
      yk + (yg - yk) * (1 - Math.cos(a) ** 1.4) + (1 - shrink) * (1 - v) * 0.5,
      b.c[2] + side * half(u) * Math.sin(a) ** 0.8 * shrink,
    ];
  };
  for (const side of SIDES) {
    parts.solid.grid(
      nu,
      nv,
      (i, j) => shell(-1 + (2 * i) / nu, j / nv, side),
      (_i, j) => (j >= nv - 2 ? b.strake : b.out),
      { perCell: true },
    );
    // Her inside, and the gunwale between the two.
    parts.solid.grid(
      nu,
      nv,
      (i, j) => shell(-1 + (2 * i) / nu, j / nv, side, 0.88),
      b.inside,
    );
    parts.solid.grid(
      nu,
      1,
      (i, j) => shell(-1 + (2 * i) / nu, 1, side, j === 0 ? 1 : 0.88),
      b.strake,
    );
  }
  // The transom.
  const stern: V3[] = [];
  for (let j = 0; j <= nv; j++) stern.push(shell(-1, j / nv, 1));
  for (let j = nv; j >= 1; j--) stern.push(shell(-1, j / nv, -1));
  fillPoly(parts.solid, stern, [-1, 0, 0], b.strake);
  // The thwarts.
  for (const u of [-0.6, -0.25, 0.1, 0.45]) {
    const y = gunwale(u) - b.depth * 0.22;
    parts.solid.box(
      [b.c[0] + (u * b.length) / 2, y, b.c[2]],
      [0.11, 0, 0],
      [0, 0.02, 0],
      [0, 0, half(u) * 0.84],
      b.strake,
    );
  }
}

export function buildBoats(k: Kit): void {
  boomBoats(k);
  // The quarter davits by the poop are the British ships' (the Victory's
  // own, and the Téméraire's on her type); an allied ship's boats lie on
  // her booms in the waist.
  if (k.type.id.startsWith("british") && k.state.seaBoats !== "apart")
    seaBoats(k);
}

/** Her two sea boats alone, where her state has them (scene 4's stage lays them by the minute, `boats.ts`). */
export function buildSeaBoats(k: Kit): void {
  seaBoats(k);
}

/** The boats on the booms: the launch amidships, a boat on either hand. */
function boomBoats(k: Kit): void {
  const { spec } = k;
  const boats = spec.details.boats;
  if (!boats) return;
  const P = k.type.paint;
  const cx = (boats.startX + boats.endX) / 2;
  const len = boats.endX - boats.startX;
  const skids = k.h.rail(cx) - 0.02;
  const lay = [
    { z: 0, l: len, w: 2.7, d: 1.02, c: P.boats[0] ?? "#d9d4c7" },
    { z: -2.45, l: len * 0.78, w: 2.0, d: 0.86, c: P.boats[1] ?? "#c9a253" },
    { z: 2.45, l: len * 0.72, w: 1.9, d: 0.8, c: P.boats[2] ?? "#56603f" },
  ];
  for (const bt of lay)
    boat(k, {
      c: [cx + (len - bt.l) * 0.15, skids + 0.1 + bt.d, bt.z],
      length: bt.l,
      beam: bt.w,
      depth: bt.d,
      out: bt.c,
      strake: bt.c,
      inside: "#7b6a52",
    });
}

/** The two sea boats, chiefly yellow and white. */
function seaBoats(k: Kit): void {
  const { h, spec, parts } = k;
  const white = "#e9e3d3";
  const yellow = "#c9a253";
  const inside = "#b3a078";
  const rope = k.type.paint.rope;
  const length = 7.6;
  const beam = 1.9;
  const depth = 0.8;
  if (k.state.seaBoats === "towed") {
    SIDES.forEach((side, i) => {
      const x = h.sternX(0) - 16 - i * 13;
      const c: V3 = [x, 0.5, side * 2.6];
      boat(k, { c, length, beam, depth, out: white, strake: yellow, inside });
      // Her painter up to the stern.
      const a: V3 = [x + length / 2, 0.62, c[2]];
      const z: V3 = [h.sternX(4.4), 4.4, side * 1.6];
      const pts: V3[] = [];
      for (let n = 0; n <= 10; n++) {
        const t = n / 10;
        pts.push([
          a[0] + (z[0] - a[0]) * t,
          a[1] + (z[1] - a[1]) * t - Math.sin(Math.PI * t) * 1.1,
          a[2] + (z[2] - a[2]) * t,
        ]);
      }
      parts.lines.path(pts, 0.05, rope, 0.9);
    });
    return;
  }
  // In the quarter davits: outboard of the mizzen's shrouds, by the poop.
  const ch = spec.details.channels.find((c) => c.mast === "mizzen");
  const x0 = ch ? ch.startX + 0.6 : 1.4;
  const cx = x0 + length / 2;
  for (const side of SIDES) {
    const chY = ch ? k.channelY(ch.y, cx) : 7;
    const cz = k.hb(cx, chY) + 1.2 + beam / 2;
    const gunwale = h.rail(cx) - 1.25;
    boat(k, {
      c: [cx, gunwale, side * cz],
      length,
      beam,
      depth,
      out: white,
      strake: yellow,
      inside,
    });
    for (const dx of [-length * 0.36, length * 0.36]) {
      const x = cx + dx;
      const rail = h.rail(x);
      const zs = k.hb(x, rail - 0.4);
      // The davit: up the side and out over the boat.
      const pts: V3[] = [
        [x, rail - 2.6, side * (k.hb(x, rail - 2.6) + 0.08)],
        [x, rail - 0.6, side * (zs + 0.12)],
        [x, rail + 0.25, side * (zs + 0.7)],
        [x, rail + 0.55, side * cz],
      ];
      bar(parts.solid, pts, 0.11, "#2a2826", 6);
      // Its fall down to the boat.
      parts.lines.seg(
        pts[3],
        [x, gunwale - depth * 0.3, side * cz],
        0.05,
        rope,
        0.9,
      );
    }
  }
}
