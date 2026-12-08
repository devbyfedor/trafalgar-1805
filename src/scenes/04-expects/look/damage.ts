import { Matrix4, Vector2, Vector4 } from "three";
import type { V3 } from "@/scenes/03-fleets/look/math";
import {
  AT_VICTORY,
  BROADSIDES_OPEN,
  FIRST_HIT,
  TOPMAST_SHOT,
} from "./fire/schedule";

/**
 * The Victory's damage by the minute (A2 part 2b; docs/history-notes.md,
 * "Her damage, in order"): the shot through her main topgallant sail at
 * 12.23; her sails holed from 12.25 with the broadsides, the foremast's
 * most; every studding-sail boom on the foremast shot off close to the
 * yardarm between 12.30 and 12.45, the sails hanging and then cut away;
 * her mizzen topmast shot away two thirds up at 12.42.
 *
 * A ship built with `damage` in her state (`victory.ts`, `ShipState`)
 * carries her whole hour's damage in her geometry: each vertex and line
 * names the piece that moves it (`builders.ts`, `DamageTag`) and how far
 * its cloth folds; a piece is moved by a matrix and folded by a share, and
 * a shot hole is cut by the shader (`paint.ts`). `damageAt` writes those
 * uniforms at a fleet minute: a pure function of the minute, with no
 * rebuild and nothing allocated, so a scroll can call it every frame
 * (`BuiltShip.setMinute`, `ship.ts`). Every motion is continuous in the
 * minute, true to the fleet's second: a hole appears at its shot's instant
 * and stays; a boom swings down in a second, its sail falls slack in two,
 * hangs a minute and is cut away into the sea; the topmast leans, parts
 * and comes down in some three seconds and swings to rest. Going back in
 * minutes puts all of it up again.
 */

/** The first minute any damage shows (12.23, minutes after 11.40). */
export const DAMAGE_FROM = FIRST_HIT;

/** The pieces' slots (`uPieceMat`, `uPieceState`); 0 stands. */
export const PIECES = 16;

/**
 * A vertex's damage code is its piece k plus what it is to it (`paint.ts`,
 * `damaged`): k alone, moved by it; `WHOLE + k`, a spar whole as she
 * stands until k's shot (so she is drawn as before to the bit), then gone;
 * `STUB + k`, the stub of it left standing from the shot; `AFTER + k`, the
 * part shot off, moved by k from the shot.
 */
export const PieceCode = { WHOLE: 32, STUB: 64, AFTER: 96 } as const;
/** The shot holes' slots (`uHoles`). */
export const HOLES = 16;
/** The holes' groups (`uHoleGroup`): a fragment looks at a group's holes only inside the group's ball. */
export const HOLE_GROUPS = 8;

/** The studding sails, in the order they are shot away (the order and the minutes a liberty). */
export type StuddingWhich = "lower" | "topmast" | "topgallant";

/** A ball's flight to her from the broadsides' range (`schedule.ts`: some three seconds), minutes. */
const FLIGHT = 0.05;

/** The broadsides' balls arriving at her from 12.25, minutes (`AT_VICTORY`). */
const ARRIVALS: readonly number[] = AT_VICTORY.filter(
  (s) => s.minute >= BROADSIDES_OPEN,
).map((s) => s.minute + FLIGHT);

/** The first arrival at or after a minute. */
const arrivalFrom = (m: number): number => ARRIVALS.find((a) => a >= m) ?? m;

/**
 * The six studding sails' booms shot away, each with a broadside's balls
 * (the history: "about 12.30 to 12.45, one after another, both sides"):
 * on each side the lower first, then the topmast, then the topgallant (a
 * sail cannot hang from a boom already gone), the sides by turns.
 */
export const STUDDING_SHOTS: readonly {
  which: StuddingWhich;
  side: 1 | -1;
  minute: number;
}[] = [
  { which: "lower", side: 1, minute: arrivalFrom(50.6) },
  { which: "lower", side: -1, minute: arrivalFrom(52.3) },
  { which: "topmast", side: 1, minute: arrivalFrom(54.3) },
  { which: "topmast", side: -1, minute: arrivalFrom(56.2) },
  { which: "topgallant", side: 1, minute: arrivalFrom(58.2) },
  { which: "topgallant", side: -1, minute: arrivalFrom(59.7) },
];

/** How long a studding sail hangs by its gear before it is cut away, seconds of fleet time. */
export const HANG_SECONDS = 70;

/** A studding sail's cloth (and its yard) and its boom's outer part: their pieces. */
export const studdingPieces = (
  which: StuddingWhich,
  side: 1 | -1,
): { cloth: number; boom: number } | null => {
  const k = STUDDING_SHOTS.findIndex(
    (s) => s.which === which && s.side === side,
  );
  return k < 0 ? null : { cloth: 1 + 2 * k, boom: 2 + 2 * k };
};

/** The mizzen topmast's head and all above the break: one piece. */
export const TOPMAST_PIECE = 13;
/** The mizzen topsail and its yard, fallen onto the top: one piece (folded, not moved). */
export const TOPSAIL_PIECE = 14;
/** The mizzen topmast's break, from its heel to its head (the history: about two thirds up). */
export const TOPMAST_BREAK = 2 / 3;
/** The topsail's lifts part as the head goes: its fall begins this much after the shot, seconds. */
const TOPSAIL_LAG = 0.35;

/**
 * Where the topmast's head comes to rest (a liberty: no source says): with
 * the wind nearly aft, a little on her larboard quarter, it goes forward
 * and a little to leeward, and hangs head down in its rigging on her
 * starboard side, outside the top, where her starboard quarter and side
 * (the camera's) see it. The direction it topples toward, level (ship
 * space: x forward, z starboard). Mostly forward, so that the side frame
 * (28° before her beam) sees it go over forward: toward [0.36, 0, 0.93],
 * the first draft's, it fell almost straight at that eye and read there
 * as leaning aft (the lead, session 88).
 */
const TOPPLE: V3 = [0.9, 0, 0.436];
/** How far it turns over, rad, as it comes to rest (hanging head down, a little outboard). */
const TOPPLE_ANGLE = (152 * Math.PI) / 180;
/** Its heel's slide off the stump as it falls: out to starboard, forward and down, m. */
const TOPPLE_SLIDE: V3 = [0.7, -2.4, 2.9];
/** The time it takes to come down, seconds. */
const TOPPLE_SECONDS = 3.2;

/** A shot hole as placed on her (`DamageRecord.hole`). */
export interface HolePlace {
  minute: number;
  centre: V3;
  /** Across the sail and down it, unit, and its normal. */
  across: V3;
  down: V3;
  normal: V3;
  radius: number;
  /** Its stretch across (1 round). */
  aspect: number;
  seed: number;
  /** How far from its plane a point of the cloth still belongs to it, m (half a metre unless told: a long rent on a bellied sail wants more). */
  thickness?: number;
}

/**
 * The holes: where on which sail (u across from the starboard arm... as the
 * sail's sheet runs, v from the head down), how big (m), and with which
 * shot. The first is the history's (the main topgallant at 12.23, seen at a
 * mile and a quarter: a rent of some size, its size and form a liberty);
 * the rest a modest share of the riddling from 12.25, one with each of the
 * first broadsides, most in the foremast's sails (the full riddling is
 * stage B's).
 */
export const HOLE_PLAN: readonly {
  mast: "fore" | "main";
  yard: "course" | "topsail" | "topgallant" | "royal";
  u: number;
  v: number;
  radius: number;
  aspect: number;
  minute: number;
}[] = [
  {
    mast: "main",
    yard: "topgallant",
    u: 0.62,
    v: 0.4,
    radius: 0.85,
    aspect: 1,
    minute: FIRST_HIT,
  },
  // Fewer and larger than session 88's thirteen (the owner's remark of
  // session 89: they read as white specks): torn canvas opens, so a ball's
  // hole with its rents and its hanging flap reads larger than the ball,
  // and each of these is seen as a shape from the side frame (some 10.6
  // device px a metre at 140 m at 1280×720 at 1.5), not as a dot.
  ...(
    [
      ["fore", "topsail", 0.3, 0.32, 0.62, 1],
      ["fore", "course", 0.68, 0.42, 0.7, 0.9],
      ["fore", "topsail", 0.64, 0.6, 0.52, 1.1],
      ["fore", "topgallant", 0.42, 0.55, 0.5, 1],
      ["main", "topsail", 0.72, 0.36, 0.6, 0.92],
      ["fore", "topsail", 0.46, 0.8, 0.72, 1.05],
      ["fore", "course", 0.26, 0.62, 0.56, 1],
      ["main", "course", 0.36, 0.3, 0.7, 0.9],
      ["fore", "course", 0.48, 0.24, 0.58, 1.1],
      ["main", "topsail", 0.3, 0.66, 0.55, 1],
    ] as const
  ).map(([mast, yard, u, v, radius, aspect], i) => ({
    mast,
    yard,
    u,
    v,
    // The hole's own round is 0.62 of this (`paint.ts`, `holeAt`): a
    // ball's hole torn open, its frayed edge some 0.6 to 0.9 m across, and
    // its rents along the cloths, so a metre or more in all.
    radius,
    aspect,
    minute: ARRIVALS[Math.min(i, ARRIVALS.length - 1)],
  })),
];

/** A row of the holes' plan, with its own depth for a long rent. */
export type HoleRow = (typeof HOLE_PLAN)[number] & { thickness?: number };

/** Minutes after 11.40 of a fleet time. */
const at = (h: number, m: number, s = 0) => (h - 11) * 60 + m - 40 + s / 60;

/**
 * Half an hour under fire (session 97's sample, the owner's choice of 6
 * December 2026: the denser, variant B; docs/decisions.md, session 98;
 * history-notes, "Her damage, in order", item 3: her sails riddled from
 * 12.25, the foremast's worst, 80 to 100 yards of the foresail stripped
 * from the yard by the end): more shot holes, each from its own minute,
 * most in the foremast's sails, and her foresail torn in strips from 12.44.
 * Laid after the plan's own eleven, in the order of their minutes. Where
 * and when each falls is a liberty; they are drawn half as large again as
 * the plan's (a rent a metre and a half or two across), to read as riddled
 * from eighty metres.
 */
export const UNDER_FIRE_HOLES: readonly HoleRow[] = [
  ...(
    [
      ["fore", "topsail", 0.78, 0.3, 0.6, 1, at(12, 27, 10)],
      ["fore", "topgallant", 0.66, 0.36, 0.48, 1.1, at(12, 28, 30)],
      ["main", "topsail", 0.5, 0.5, 0.62, 0.95, at(12, 29, 40)],
      ["fore", "topsail", 0.16, 0.62, 0.66, 1, at(12, 31, 20)],
      ["fore", "course", 0.84, 0.28, 0.72, 0.9, at(12, 32, 30)],
      ["main", "topgallant", 0.3, 0.6, 0.5, 1, at(12, 33, 50)],
      ["fore", "topsail", 0.56, 0.2, 0.58, 1.05, at(12, 35, 10)],
      ["fore", "royal", 0.5, 0.5, 0.4, 1, at(12, 36, 20)],
      ["main", "course", 0.66, 0.56, 0.75, 0.9, at(12, 37, 30)],
      ["fore", "topsail", 0.86, 0.72, 0.7, 1, at(12, 38, 40)],
      ["fore", "topgallant", 0.2, 0.3, 0.46, 1, at(12, 39, 50)],
      ["fore", "course", 0.14, 0.26, 0.68, 1.1, at(12, 40, 40)],
      ["main", "topsail", 0.84, 0.74, 0.66, 1, at(12, 41, 30)],
      ["fore", "topsail", 0.38, 0.52, 0.8, 0.9, at(12, 42, 40)],
      ["main", "topsail", 0.14, 0.3, 0.56, 1, at(12, 43, 30)],
      ["fore", "topgallant", 0.8, 0.7, 0.5, 1, at(12, 45, 20)],
      ["fore", "topsail", 0.7, 0.44, 0.74, 0.95, at(12, 47, 30)],
      ["main", "course", 0.16, 0.6, 0.7, 1, at(12, 49, 10)],
      ["fore", "topsail", 0.24, 0.16, 0.6, 1.1, at(12, 50, 50)],
      ["main", "topgallant", 0.7, 0.3, 0.5, 1, at(12, 52, 20)],
      ["fore", "topsail", 0.5, 0.64, 0.86, 0.9, at(12, 53, 30)],
    ] as const
  ).map(([mast, yard, u, v, radius, aspect, minute]) => ({
    mast,
    yard,
    u,
    v,
    radius: radius * 1.45,
    aspect,
    minute,
    thickness: 1,
  })),
  // The foresail torn in strips by the end: long rents down its cloths.
  ...(
    [
      [0.5, 0.5, 4.6, 2.3, at(12, 44, 20)],
      [0.22, 0.56, 4.2, 2.8, at(12, 46, 40)],
      [0.78, 0.5, 4.6, 2.5, at(12, 48, 30)],
      [0.36, 0.46, 4.0, 3.0, at(12, 50, 10)],
      [0.64, 0.56, 4.4, 2.7, at(12, 51, 40)],
      [0.09, 0.5, 3.8, 3.0, at(12, 53, 5)],
      [0.91, 0.54, 3.9, 2.8, at(12, 54, 10)],
    ] as const
  ).map(([u, v, radius, aspect, minute]) => ({
    mast: "fore" as const,
    yard: "course" as const,
    u,
    v,
    radius,
    aspect,
    minute,
    thickness: 3,
  })),
].sort((a, b) => a.minute - b.minute);

/** The holes she is built with: the plan's, and the half hour's after them. */
export function holePlan(): readonly HoleRow[] {
  return HOLE_SET;
}
const HOLE_SET: readonly HoleRow[] = [...HOLE_PLAN, ...UNDER_FIRE_HOLES];

/** The shot holes' slots of her shaders: one a hole of `holePlan`. */
export function holeSlots(): number {
  return Math.max(HOLES, HOLE_SET.length);
}

/** How a piece moves (as built: its hinge, its axis, its height). */
export type PieceMove =
  | { kind: "hang"; shot: number; height: number }
  | { kind: "boom"; shot: number; hinge: V3; axis: V3; height: number }
  | { kind: "topmast"; shot: number; pivot: V3 }
  | { kind: "topsail"; shot: number };

/**
 * What the build records of her damage (`ShipParts.damage`): each piece's
 * motion and the holes' places. Filled by the rig as it builds her.
 */
export class DamageRecord {
  readonly moves: (PieceMove | null)[] = new Array(PIECES).fill(null);
  readonly holes: HolePlace[] = [];
  /** The holes as laid into the uniforms (`layHoles`): each group's first slot and its holes' minutes, in order. */
  groups: { start: number; minutes: number[] }[] = [];

  hole(h: HolePlace): void {
    if (this.holes.length < holeSlots()) this.holes.push(h);
    this.holes.sort((a, b) => a.minute - b.minute);
  }
}

/** The uniforms of her damage (`Painting.damage`, `paint.ts`). */
export interface DamageUniforms {
  /** Each piece's matrix, ship space (0: identity, she stands). */
  uPieceMat: { value: Matrix4[] };
  /** Each piece's state: x its fold (0 to 1), y its parting ropes' share, z its whole share (0: gone), w 1 once shot. */
  uPieceState: { value: Vector4[] };
  /** Each hole: columns (centre, radius), (across, aspect), (down, seed), (normal, thickness). */
  uHoles: { value: Matrix4[] };
  /** How many holes stand at the minute. */
  uHoleCount: { value: number };
  /** Each group's ball, ship space: its centre and its radius squared. */
  uHoleGroup: { value: Vector4[] };
  /** Each group's slots that stand at the minute: from, to (not included). */
  uHoleRange: { value: Vector2[] };
}

export function damageUniforms(): DamageUniforms {
  return {
    uPieceMat: {
      value: Array.from({ length: PIECES }, () => new Matrix4()),
    },
    uPieceState: {
      value: Array.from({ length: PIECES }, () => new Vector4(0, 1, 1, 0)),
    },
    uHoles: {
      value: Array.from({ length: holeSlots() }, () => new Matrix4()),
    },
    uHoleCount: { value: 0 },
    uHoleGroup: {
      value: Array.from({ length: HOLE_GROUPS }, () => new Vector4()),
    },
    uHoleRange: {
      value: Array.from({ length: HOLE_GROUPS }, () => new Vector2()),
    },
  };
}

/**
 * Lays the holes' places into the uniforms (once, after the build).
 *
 * In groups of neighbours (session 98): a fragment of her cloth or of a
 * line looked at every hole, 39 of them since the half hour under fire,
 * and that loop was two or three milliseconds of her frame. The holes are
 * gathered into `HOLE_GROUPS` groups by their places (farthest-first
 * centres, each hole to its nearest), a group's slots stand together in
 * the uniforms in order of their shots, and each group has a ball that
 * holds everything its holes can reach (a hole is passed over beyond twice
 * its radius in its own measure and beyond its thickness: `holeAt`). A
 * fragment outside a ball skips the group; inside, it looks at the same
 * holes by the same sums as before, so the cut is the same to the bit.
 */
export function layHoles(u: DamageUniforms, rec: DamageRecord): void {
  const holes = rec.holes;
  const dist = (a: V3, b: V3) =>
    Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  const seeds: V3[] = [];
  if (holes.length) seeds.push(holes[0].centre);
  while (seeds.length < Math.min(HOLE_GROUPS, holes.length)) {
    let best = holes[0].centre;
    let far = -1;
    for (const h of holes) {
      const d = Math.min(...seeds.map((c) => dist(c, h.centre)));
      if (d > far) {
        far = d;
        best = h.centre;
      }
    }
    seeds.push(best);
  }
  const members: HolePlace[][] = seeds.map(() => []);
  for (const h of holes) {
    let g = 0;
    for (let k = 1; k < seeds.length; k++)
      if (dist(seeds[k], h.centre) < dist(seeds[g], h.centre)) g = k;
    members[g].push(h);
  }
  const order: HolePlace[] = [];
  rec.groups = [];
  for (let g = 0; g < HOLE_GROUPS; g++) {
    const set = members[g] ?? [];
    const ball = u.uHoleGroup.value[g];
    rec.groups.push({ start: order.length, minutes: set.map((h) => h.minute) });
    if (!set.length) {
      ball.set(0, 0, 0, -1);
      continue;
    }
    const c: [number, number, number] = [0, 0, 0];
    for (const h of set)
      for (let k = 0; k < 3; k++) c[k] += h.centre[k] / set.length;
    let r = 0;
    for (const h of set) {
      // Its reach in its own plane (twice its radius down the cloths, that
      // over its aspect across them), and its thickness off it; half as
      // much again for an across and a down that are not quite square.
      const flat = 2 * h.radius * Math.max(1, 1 / h.aspect);
      const reach = 1.5 * Math.hypot(flat, h.thickness ?? 0.5);
      r = Math.max(r, dist(c, h.centre) + reach);
    }
    ball.set(c[0], c[1], c[2], r * r);
    order.push(...set);
  }
  order.forEach((h, i) => {
    const e = u.uHoles.value[i].elements;
    e[0] = h.centre[0];
    e[1] = h.centre[1];
    e[2] = h.centre[2];
    e[3] = h.radius;
    e[4] = h.across[0];
    e[5] = h.across[1];
    e[6] = h.across[2];
    e[7] = h.aspect;
    e[8] = h.down[0];
    e[9] = h.down[1];
    e[10] = h.down[2];
    e[11] = h.seed;
    e[12] = h.normal[0];
    e[13] = h.normal[1];
    e[14] = h.normal[2];
    e[15] = h.thickness ?? 0.5;
  });
}

// ---- The motions, functions of the seconds since a shot ---------------------

const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);
const smooth = (a: number, b: number, x: number) => {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};

/**
 * A fall: 0 before, rising as a body falls (from rest, faster and faster)
 * to 1 at `dur` seconds, then a small swing about its rest that dies away.
 * Continuous in t.
 */
export function fall(t: number, dur: number, swing = 0.05): number {
  if (t <= 0) return 0;
  if (t < dur) return (t / dur) ** 2;
  const u = t - dur;
  return 1 + swing * Math.exp(-2.2 * u) * Math.sin(4.5 * u);
}

/** The cut-away: how far the wreck has dropped toward the sea, m, `t` seconds after the cut. */
const dropAfterCut = (t: number) => (t <= 0 ? 0 : 0.5 * 9.8 * t * t);

/** Sets `m` to a turn by `angle` about the unit `axis` through `o`, then moved by `shift` (no allocation). */
function hingeTo(m: Matrix4, o: V3, axis: V3, angle: number, shift: V3): void {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  const t = 1 - c;
  const [x, y, z] = axis;
  // Rodrigues's rotation, then the translation that keeps o fixed.
  const r00 = t * x * x + c;
  const r01 = t * x * y - s * z;
  const r02 = t * x * z + s * y;
  const r10 = t * x * y + s * z;
  const r11 = t * y * y + c;
  const r12 = t * y * z - s * x;
  const r20 = t * x * z - s * y;
  const r21 = t * y * z + s * x;
  const r22 = t * z * z + c;
  const tx = o[0] - (r00 * o[0] + r01 * o[1] + r02 * o[2]) + shift[0];
  const ty = o[1] - (r10 * o[0] + r11 * o[1] + r12 * o[2]) + shift[1];
  const tz = o[2] - (r20 * o[0] + r21 * o[1] + r22 * o[2]) + shift[2];
  m.set(r00, r01, r02, tx, r10, r11, r12, ty, r20, r21, r22, tz, 0, 0, 0, 1);
}

/** Everything of a gone piece drawn to one point under the sea. */
function gone(m: Matrix4): void {
  m.set(0, 0, 0, 0, 0, 0, 0, -60, 0, 0, 0, 0, 0, 0, 0, 1);
}

/** The level axis a topple toward `TOPPLE` turns about. */
export const TOPPLE_AXIS: V3 = (() => {
  const l = Math.hypot(TOPPLE[0], TOPPLE[2]);
  return [TOPPLE[2] / l, 0, -TOPPLE[0] / l];
})();

/** A shift reused by every call (nothing is allocated by the minute). */
const scratch: [number, number, number] = [0, 0, 0];

/** The topmast's matrix `t` seconds after the shot (rest: t large). */
export function topmastMatrix(m: Matrix4, pivot: V3, t: number): void {
  if (t <= 0) {
    m.identity();
    return;
  }
  // It leans, parts and comes down faster and faster, then swings to rest
  // in its rigging.
  const k =
    t < TOPPLE_SECONDS
      ? (t / TOPPLE_SECONDS) ** 2.4
      : 1 +
        0.07 *
          Math.exp(-1.4 * (t - TOPPLE_SECONDS)) *
          Math.sin(3.2 * (t - TOPPLE_SECONDS));
  const slide = smooth(0.3, TOPPLE_SECONDS * 0.95, t);
  scratch[0] = TOPPLE_SLIDE[0] * slide;
  scratch[1] = TOPPLE_SLIDE[1] * slide;
  scratch[2] = TOPPLE_SLIDE[2] * slide;
  hingeTo(m, pivot, TOPPLE_AXIS, TOPPLE_ANGLE * k, scratch);
}

/**
 * Her damage at a fleet minute (minutes after 11.40, with its fraction),
 * into the uniforms: each piece's matrix and state, and how many holes
 * stand. A pure function of the minute.
 */
export function damageAt(
  u: DamageUniforms,
  rec: DamageRecord,
  minute: number,
): void {
  let holes = 0;
  while (holes < rec.holes.length && rec.holes[holes].minute <= minute) holes++;
  u.uHoleCount.value = holes;
  for (let g = 0; g < rec.groups.length; g++) {
    const group = rec.groups[g];
    let n = 0;
    while (n < group.minutes.length && group.minutes[n] <= minute) n++;
    u.uHoleRange.value[g].set(group.start, group.start + n);
  }
  for (let i = 1; i < PIECES; i++) {
    const mv = rec.moves[i];
    const m = u.uPieceMat.value[i];
    const st = u.uPieceState.value[i];
    st.set(0, 1, 1, 0);
    if (!mv) {
      m.identity();
      continue;
    }
    const t = (minute - mv.shot) * 60;
    if (t <= 0) {
      m.identity();
      continue;
    }
    switch (mv.kind) {
      case "hang":
      case "boom": {
        // Cut away after a while: the wreck drops into the sea alongside.
        const cut = t - HANG_SECONDS;
        const drop = dropAfterCut(cut);
        if (drop > mv.height + 6) {
          gone(m);
          st.set(1, 0, 0, 0);
          break;
        }
        scratch[0] = cut > 0 ? -0.7 * cut : 0;
        scratch[1] = -drop;
        scratch[2] = 0;
        if (mv.kind === "hang") {
          m.makeTranslation(scratch[0], scratch[1], scratch[2]);
          // The cloth falls slack in about two seconds; its halyard parts at the cut.
          st.set(fall(t, 1.8), 1 - smooth(0, 0.3, cut), 1, 0);
        } else {
          // The boom's outer part swings down on its last fibres in a second.
          hingeTo(
            m,
            mv.hinge,
            mv.axis,
            (80 * Math.PI * fall(t, 1.0, 0.08)) / 180,
            scratch,
          );
          // Its guys and lift part with it.
          st.set(0, 1 - smooth(0, 0.3, t), 1, 0);
        }
        break;
      }
      case "topmast": {
        topmastMatrix(m, mv.pivot, t);
        // Its sails crumple as it comes down; the ropes to it part at the shot.
        st.set(
          smooth(0.6, TOPPLE_SECONDS + 0.6, t),
          1 - smooth(0, 0.35, t),
          1,
          0,
        );
        break;
      }
      case "topsail": {
        m.identity();
        const f = fall(t - TOPSAIL_LAG, 1.35, 0.04);
        st.set(f, 1 - smooth(0, 0.3, t), 1, 0);
        break;
      }
    }
    // Shot: its whole spar gives way to the stub and the part shot off.
    st.w = 1;
  }
}

/** The minutes of her damage, for the lead's samples and the tests. */
export const DAMAGE_MINUTES = {
  hit: FIRST_HIT,
  holes: HOLE_PLAN.map((h) => h.minute),
  studding: STUDDING_SHOTS.map((s) => ({
    ...s,
    cut: s.minute + HANG_SECONDS / 60,
  })),
  topmast: TOPMAST_SHOT,
  topsail: TOPMAST_SHOT + TOPSAIL_LAG / 60,
};
