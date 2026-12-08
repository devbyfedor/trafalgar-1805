import { Matrix4, Vector3 } from "three";
import type { HeadsailId, YardId } from "@/components/ship/types";
import {
  add,
  cross,
  dot,
  len,
  lerp3,
  mul,
  norm,
  RAD,
  sub,
  type V3,
} from "@/scenes/03-fleets/look/math";
import type { Steps } from "../../slices";
import { type Colour, Kind, mixColour } from "../builders";
import {
  holePlan,
  PieceCode,
  STUDDING_SHOTS,
  type StuddingWhich,
  studdingPieces,
  TOPMAST_BREAK,
  TOPMAST_PIECE,
  TOPSAIL_PIECE,
  topmastMatrix,
} from "../damage";
import { channelLevel } from "../hull/kit";
import {
  type MastPlace,
  mastOf,
  type Rig,
  v3,
  type YardPlace,
  yardOf,
} from "./layout";
import { spankerPlace } from "./spars";

/**
 * The sails at noon, as painted cloth: every square sail between its yard
 * and the yard below (its clews at the yardarms), full but soft in the
 * dying air; the foremast's six studding sails with their booms and yards;
 * the jibs and the staysail hanging slack before the wind; the spanker.
 * Each is a smooth grid, a column to a cloth (each cloth its own slight
 * tone), with its bands of doubled canvas (reef bands, the middle band,
 * the leech linings, the buntline cloths) as cells of the grid, and its
 * seams, reef points and bolt rope as lines that breathe with it.
 */

/** A sail's surface: u across (0..1), v from the head down (0..1). */
export interface Sheet {
  at(u: number, v: number): V3;
  /** The way it bellies. */
  n: V3;
  /** How far the cloth breathes here, m (nothing where a spar holds it). */
  breath(u: number, v: number): number;
  height: number;
}

interface Dress {
  cloths: number;
  rows: number;
  reefs: number;
  reefStep: number;
  middle: boolean;
  buntlines: number;
  linings: boolean;
  seed: string;
}

const CLOTH = 0.57;
const LIFT = 0.045;
/** The tallest a cell of a sail's grid may be, m. */
const ROW = 0.6;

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

function normalAt(sheet: Sheet, u: number, v: number): V3 {
  const e = 0.012;
  const du = sub(
    sheet.at(Math.min(1, u + e), v),
    sheet.at(Math.max(0, u - e), v),
  );
  const dv = sub(
    sheet.at(u, Math.min(1, v + e)),
    sheet.at(u, Math.max(0, v - e)),
  );
  const c = cross(du, dv);
  if (len(c) < 1e-7) return sheet.n;
  const n = norm(c);
  return dot(n, sheet.n) < 0 ? mul(n, -1) : n;
}

/**
 * A seam's line. The lines take the day's light whole (they have no
 * side), so scene 1's seam colour would read lighter than the canvas on
 * a shaded face: a tone nearer the bolt rope's, laid thinner, reads as
 * scene 1's seam does, a shade under the cloth, on both faces.
 */
const SEAM_ALPHA = 0.6;
const seamOf = (r: Rig): Colour =>
  mixColour(r.spec.paint.canvas.seam, r.spec.paint.canvas.boltRope, 0.8);

interface Motion {
  phase: number;
  rate: number;
}

/** A line drawn on the cloth (both faces unless `face` names one), moving with it. */
function drawn(
  r: Rig,
  sheet: Sheet,
  uv: (t: number) => readonly [number, number],
  steps: number,
  width: number,
  colour: Colour,
  alpha: number,
  m: Motion,
  face: 0 | 1 | -1 = 0,
): void {
  const pts: { p: V3; n: V3; w: V3 }[] = [];
  for (let k = 0; k <= steps; k++) {
    const [u, v] = uv(k / steps);
    pts.push({
      p: sheet.at(u, v),
      n: normalAt(sheet, u, v),
      w: mul(sheet.n, sheet.breath(u, v)),
    });
  }
  for (const f of face === 0 ? [1, -1] : [face]) {
    for (let k = 1; k <= steps; k++) {
      const a = pts[k - 1];
      const b = pts[k];
      r.parts.lines.waving(
        add(a.p, mul(a.n, f * LIFT)),
        add(b.p, mul(b.n, f * LIFT)),
        width,
        colour,
        alpha,
        a.w,
        b.w,
        m.phase,
        m.rate,
      );
    }
  }
}

/** Lays a sail: its cloths, its bands, its seams, reef points and bolt rope (in steps: `slices.ts`). */
function* lay(r: Rig, sheet: Sheet, d: Dress): Steps<Motion> {
  const rng = r.rng(`sail-${d.seed}`);
  const canvas = r.spec.paint.canvas;
  const m: Motion = { phase: rng() * Math.PI * 2, rate: 0.42 + rng() * 0.2 };
  const tones: Colour[] = [];
  for (let c = 0; c < d.cloths; c++)
    tones.push(mixColour(r.paint.canvas, canvas.shade, 0.04 + rng() * 0.2));
  // The rows: even ones, and the edges of every band of doubled canvas.
  const bands: { v: number; h: number; mix: number }[] = [];
  const bandH = 0.15 / sheet.height;
  for (let k = 1; k <= d.reefs; k++) {
    const v = k * d.reefStep;
    if (v < 0.9) bands.push({ v, h: bandH, mix: 0.5 });
  }
  if (d.middle)
    bands.push({ v: (d.reefs * d.reefStep + 1) / 2, h: bandH, mix: 0.38 });
  const vs: number[] = [];
  // No cell taller than about 0.6 m, so the tone's steps and the cast
  // shadows run clean across the cloths (a ship built light, far off:
  // 1.2 m, and her reef points left out).
  const light = r.parts.build.detail === "light";
  const span = Math.max(
    len(sub(sheet.at(0, 0), sheet.at(0, 1))),
    len(sub(sheet.at(0.5, 0), sheet.at(0.5, 1))),
    len(sub(sheet.at(1, 0), sheet.at(1, 1))),
  );
  const rows = light
    ? Math.max(Math.ceil(d.rows / 2), Math.ceil(span / (ROW * 2)))
    : Math.max(d.rows, Math.ceil(span / ROW));
  const along = Math.max(light ? 3 : 5, Math.ceil(rows / 2));
  for (let j = 0; j <= rows; j++) {
    const v = j / rows;
    if (bands.every((b) => Math.abs(v - b.v) > b.h * 1.6)) vs.push(v);
  }
  for (const b of bands) vs.push(b.v - b.h, b.v + b.h);
  vs.sort((a, b) => a - b);
  const bandOf = (j: number) => {
    const mid = (vs[j] + vs[j + 1]) / 2;
    return bands.find((b) => Math.abs(mid - b.v) < b.h);
  };
  const buntAt = new Set<number>();
  for (let k = 0; k < d.buntlines; k++)
    buntAt.add(Math.round(((k + 1) / (d.buntlines + 1)) * d.cloths - 0.5));
  yield* r.parts.cloth.gridSteps(
    d.cloths,
    vs.length - 1,
    (i, j) => sheet.at(i / d.cloths, vs[j]),
    (i, j) => {
      let c = tones[i];
      const b = bandOf(j);
      if (b) c = mixColour(c, canvas.reef, b.mix);
      if (d.linings && (i === 0 || i === d.cloths - 1))
        c = mixColour(c, canvas.seam, 0.24);
      else if (buntAt.has(i) && (vs[j] + vs[j + 1]) / 2 > 0.5)
        c = mixColour(c, canvas.seam, 0.18);
      return c;
    },
    {
      kind: Kind.Cloth,
      perCell: true,
      rate: m.rate,
      motionAt: (i, j) => ({
        wave: mul(sheet.n, sheet.breath(i / d.cloths, vs[j])),
        phase: m.phase,
      }),
    },
  );
  // The seams between the cloths.
  for (let c = 1; c < d.cloths; c++) {
    const u = c / d.cloths;
    drawn(r, sheet, (t) => [u, t], along, 0.04, seamOf(r), SEAM_ALPHA, m);
    if (c % 4 === 0) yield "sails: a sail's seams";
  }
  yield "sails: a sail's seams";
  // The reef points: a row of short ends hanging under each band.
  const hang = 0.62 / sheet.height;
  for (const b of bands) {
    if (b.mix < 0.45 || light) continue;
    for (let c = 0; c < d.cloths; c++) {
      const u = (c + 0.5) / d.cloths;
      drawn(
        r,
        sheet,
        (t) => [u, b.v + t * hang],
        1,
        0.045,
        canvas.boltRope,
        0.8,
        m,
      );
    }
    yield "sails: a band's reef points";
  }
  // The buntlines, on the fore face, from the foot up to the yard.
  for (const c of buntAt) {
    const u = (c + 0.5) / d.cloths;
    drawn(r, sheet, (t) => [u, t], along, 0.04, r.paint.running, 0.45, m, 1);
  }
  yield "sails: a sail's buntlines";
  // The bolt rope round it.
  const edge = (uv: (t: number) => readonly [number, number], steps: number) =>
    drawn(r, sheet, uv, steps, 0.09, canvas.boltRope, 1, m);
  edge((t) => [t, 0], 4);
  edge((t) => [1, t], along);
  yield "sails: a sail's bolt rope";
  edge((t) => [t, 1], Math.max(10, Math.ceil(d.cloths / 2)));
  edge((t) => [0, t], along);
  return m;
}

// ---- Square sails ----------------------------------------------------------

export interface SquarePlace {
  sheet: Sheet;
  head: [V3, V3];
  foot: [V3, V3];
  cloths: number;
}

function sheetOf(
  head: [V3, V3],
  foot: [V3, V3],
  n: V3,
  belly: number,
  roach: number,
  breath: number,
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
      const b =
        belly *
        height *
        (Math.sin(Math.PI * v ** 0.8) + 0.25 * v ** 4 * su) *
        su ** 0.75 *
        1.55;
      const lift = roach * v ** 6 * su ** 1.2;
      return [p[0] + n[0] * b, p[1] + n[1] * b + lift, p[2] + n[2] * b];
    },
    breath(u, v) {
      const su = Math.sin(Math.PI * u);
      return (
        breath *
        height *
        su ** 0.8 *
        (Math.sin(Math.PI * v ** 0.8) + 0.4 * v ** 3)
      );
    },
  };
}

/** Where a square sail hangs: its head on its yard, its clews at the yardarms below. */
export function squarePlace(
  r: Rig,
  m: MastPlace,
  i: number,
): SquarePlace | null {
  const y = m.yards[i];
  const sail = y.spec.sail;
  if (!sail || !y.state.set) return null;
  const marg = YARDARM[y.spec.id] ?? 0.07;
  const hh = y.half * (1 - 2 * marg);
  const before = (d: number): V3 => mul(y.n, d / 2 + 0.05);
  const hOff = add(before(y.spec.diameter), [0, 0.02, 0]);
  const H0 = add(add(y.centre, mul(y.s, -hh)), hOff);
  const H1 = add(add(y.centre, mul(y.s, hh)), hOff);
  let F0: V3;
  let F1: V3;
  let roach = sail.footRoach;
  const below = m.yards[i - 1];
  const isCourse = y.spec.id === "course" || y.spec.id === "crossjack";
  if (isCourse || !below) {
    const rail = r.hull.rail(y.centre[0]);
    const footY = Math.max(rail + 0.9, y.spec.y - (sail.drop ?? 10));
    const flare = hh + 0.3;
    F0 = add(
      [y.centre[0] - y.s[0] * flare, footY, -y.s[2] * flare],
      before(y.spec.diameter),
    );
    F1 = add(
      [y.centre[0] + y.s[0] * flare, footY, y.s[2] * flare],
      before(y.spec.diameter),
    );
  } else {
    const lowerBelow =
      below.spec.id === "course" || below.spec.id === "crossjack";
    const mf = lowerBelow ? 0.05 : 0.062;
    const fh = below.half * (1 - 2 * mf);
    const fOff = add(before(below.spec.diameter), [
      0,
      0.16 + below.spec.diameter / 2,
      0,
    ]);
    F0 = add(add(below.centre, mul(below.s, -fh)), fOff);
    F1 = add(add(below.centre, mul(below.s, fh)), fOff);
    // The foot arched to clear the top (a topsail) or the crosstrees.
    const clear = lowerBelow
      ? m.spec.topY + 0.75 - F0[1]
      : y.spec.id === "royal"
        ? 0.25
        : m.spec.crosstreesY + 0.3 - F0[1];
    roach = Math.max(roach, clear);
  }
  const fore = norm(below && !isCourse ? add(y.n, below.n) : y.n);
  // Aback (lying to): the wind on its fore face presses it back against
  // the mast, a shallower belly aft. Shivering: set but lifting, its belly
  // lost, the cloth astir.
  const aback = !!y.state.aback;
  const shiver = !aback && !!y.state.shiver;
  const nAvg = aback ? mul(fore, -1) : fore;
  const belly = (BELLY[y.spec.id] ?? 0.055) * (aback ? 0.5 : shiver ? 0.16 : 1);
  return {
    sheet: sheetOf(
      [H0, H1],
      [F0, F1],
      nAvg,
      belly,
      roach,
      shiver ? 0.028 : 0.011,
    ),
    head: [H0, H1],
    foot: [F0, F1],
    cloths: Math.max(4, Math.round((hh * 2) / CLOTH)),
  };
}

function* squareSails(r: Rig): Steps {
  for (const m of r.masts) {
    for (let i = 0; i < m.yards.length; i++) {
      const place = squarePlace(r, m, i);
      const y = m.yards[i];
      const sail = y.spec.sail;
      if (!place || !sail) continue;
      const isCourse = y.spec.id === "course";
      // Her damage: the shot holes in this sail; the mizzen topsail and
      // what is set above the topmast's break fall at 12.42.
      if (r.parts.damage) {
        holesIn(r, m.id, y.spec.id, place.sheet);
        tagMizzenSail(r, m, y, place);
      }
      yield* lay(r, place.sheet, {
        cloths: place.cloths,
        rows: 14,
        reefs: sail.reefBands,
        reefStep: sail.reefStep ?? (isCourse ? 1 / 6 : 1 / 8),
        middle: !!sail.middleBand,
        buntlines: sail.buntlineCloths ?? 0,
        linings: true,
        seed: `${m.id}-${y.spec.id}`,
      });
      untag(r);
      yield "sails: a square sail";
    }
  }
}

// ---- Her damage (`damage.ts`) ----------------------------------------------------

function untag(r: Rig): void {
  r.parts.solid.tag = null;
  r.parts.cloth.tag = null;
  r.parts.lines.tag = null;
}

/** The planned shot holes in one sail, placed on its sheet. */
function holesIn(r: Rig, mast: string, yard: string, sheet: Sheet): void {
  const rec = r.parts.damage;
  if (!rec) return;
  holePlan().forEach((h, i) => {
    if (h.mast !== mast || h.yard !== yard) return;
    const e = 0.01;
    const across = norm(sub(sheet.at(h.u + e, h.v), sheet.at(h.u - e, h.v)));
    const n = normalAt(sheet, h.u, h.v);
    const down = norm(cross(n, across));
    const d0 = sub(sheet.at(h.u, h.v + e), sheet.at(h.u, h.v - e));
    rec.hole({
      minute: h.minute,
      centre: sheet.at(h.u, h.v),
      across,
      down: dot(down, d0) < 0 ? mul(down, -1) : down,
      normal: n,
      radius: h.radius,
      aspect: h.aspect,
      seed: 1.7 + i * 2.39,
      thickness: h.thickness,
    });
  });
}

/**
 * The mizzen's sails at 12.42: its topsail's yard, hoisted above the
 * break, comes down onto the cap and the top, a little askew (its lee arm
 * lower), the canvas falling slack and heaped between it and the crossjack
 * (folded, `TOPSAIL_PIECE`); a sail set above (the topgallant) goes with
 * the topmast's head, and as it comes to rest hangs down from its yard,
 * crumpled (`TOPMAST_PIECE`, its fold reckoned from the head's rest).
 */
function tagMizzenSail(
  r: Rig,
  m: MastPlace,
  y: YardPlace,
  place: SquarePlace,
): void {
  if (m.id !== "mizzen") return;
  const brk = topmastBreak(m);
  if (y.spec.id === "mizzenTopsail") {
    const fold = topsailFold(m, y, place);
    r.parts.cloth.tag = { piece: TOPSAIL_PIECE, fold: fold.cloth };
    r.parts.lines.tag = { piece: TOPSAIL_PIECE, fold: fold.cloth };
  } else if (y.spec.y > brk.y) {
    const headY = (place.head[0][1] + place.head[1][1]) / 2;
    const rest = new Matrix4();
    topmastMatrix(rest, brk.pivot, 1e3);
    const back = rest.clone().invert();
    const v = new Vector3();
    // The yard's way at rest, and across it, level: the hanging cloth's
    // gathers run along the one and its folds stand out along the other.
    const along = new Vector3(y.s[0], y.s[1], y.s[2]).transformDirection(rest);
    along.y = 0;
    along.normalize();
    const out = new Vector3(-along.z, 0, along.x);
    const mid = y.centre[2];
    const fold = (p: V3): V3 => {
      const d = Math.max(0, headY - p[1]);
      const k = Math.min(1, d / 2.5);
      const across = p[2] - mid;
      // The point of the head above it, where it comes to rest...
      v.set(p[0], headY, p[2]).applyMatrix4(rest);
      // ...and the cloth hanging down from it, gathered in toward its
      // middle and folded deep, its foot swinging a little out.
      const gather = -across * 0.42 * k;
      const pleat =
        0.55 * Math.sin(p[2] * 2.7 + 0.8 + d * 0.35) * k +
        0.22 * Math.sin(p[2] * 6.1 + d * 0.9) * k;
      const swing = 0.1 * d;
      v.set(
        v.x + along.x * gather + out.x * (pleat + swing),
        v.y - d * 0.8,
        v.z + along.z * gather + out.z * (pleat + swing),
      ).applyMatrix4(back);
      return [v.x - p[0], v.y - p[1], v.z - p[2]];
    };
    r.parts.cloth.tag = { piece: TOPMAST_PIECE, fold };
    r.parts.lines.tag = { piece: TOPMAST_PIECE, fold };
  }
}

/** The topsail's fold: the yard down onto the cap, askew; the cloth heaped below it. */
export function topsailFold(m: MastPlace, y: YardPlace, place: SquarePlace) {
  const rest = m.spec.lowerHeadY + 0.8;
  const drop = y.centre[1] - rest;
  const yHead = (place.head[0][1] + place.head[1][1]) / 2;
  const yFoot = (place.foot[0][1] + place.foot[1][1]) / 2;
  const n = place.sheet.n;
  const askew = (p: V3) => 0.55 * (p[2] / y.half);
  const spar = (p: V3): V3 => [0, -drop - askew(p), 0];
  const cloth = (p: V3): V3 => {
    const w = Math.min(1, Math.max(0, (p[1] - yFoot) / (yHead - yFoot)));
    const slack = Math.sin(Math.PI * w);
    const out =
      1.25 * slack + 0.34 * Math.sin(p[2] * 3.3 + 1.1) * slack * (0.4 + w);
    return [n[0] * out, -(drop + askew(p)) * w - 0.25 * slack, n[2] * out];
  };
  return { spar, cloth };
}

/** Where the mizzen topmast breaks (`TOPMAST_BREAK` up from its heel), and the point it pivots on. */
export function topmastBreak(m: MastPlace): { y: number; pivot: V3 } {
  const heel = m.spec.topY - 0.6;
  const y = heel + (m.spec.topmastHeadY - heel) * TOPMAST_BREAK;
  return { y, pivot: v3(m.lay.topmastAt(y)) };
}

/**
 * A studding sail's cloth as it hangs by its head once its boom is gone:
 * each point drops below the head above it by its run down the cloth (the
 * cloth beyond the head's outer end swings in under it), slack and pleated.
 */
function hangFold(H: [V3, V3], s: 1 | -1, seed: number) {
  const z0 = Math.min(H[0][2], H[1][2]);
  const z1 = Math.max(H[0][2], H[1][2]);
  const outer = s > 0 ? z1 : z0;
  const headAt = (z: number) => {
    const t = Math.min(1, Math.max(0, (z - H[0][2]) / (H[1][2] - H[0][2])));
    return H[0][1] + (H[1][1] - H[0][1]) * t;
  };
  return (p: V3): V3 => {
    const z = Math.min(z1, Math.max(z0, p[2]));
    const beyond = Math.max(0, (p[2] - outer) * s);
    const top = headAt(z);
    const d = Math.max(0, top - p[1]) + beyond * 0.85;
    const pleat =
      0.36 * Math.sin(p[2] * 4.1 + seed) * Math.min(1, d / 1.2) +
      0.14 * Math.sin(p[1] * 2.3 + seed * 1.7) * Math.min(1, d / 2);
    const y = top - d * 0.86;
    return [pleat - 0.08 * d, y - p[1], z - p[2] + s * 0.05 * d];
  };
}

// ---- Studding sails ----------------------------------------------------------

/**
 * Her damage: a studding sail's pieces (`damage.ts`), if she carries it
 * and this sail is one of the foremast's six.
 */
function studdingDamage(r: Rig, mast: string, which: StuddingWhich, s: 1 | -1) {
  const rec = r.parts.damage;
  if (!rec || mast !== "fore") return null;
  const p = studdingPieces(which, s);
  const shot = STUDDING_SHOTS.find((x) => x.which === which && x.side === s);
  return p && shot ? { rec, ...p, shot: shot.minute } : null;
}

/** A boom's outer part shot off close to its iron: it swings down about the break (`damage.ts`, "boom"). */
function boomMove(hinge: V3, out: V3): { hinge: V3; axis: V3 } {
  return { hinge, axis: norm(cross(out, [0, -1, 0])) };
}

function* studdingSails(r: Rig): Steps {
  const { solid, lines } = r.parts;
  const paint = r.paint;
  const boomsDone = new Set<string>();
  for (const st of r.state.moment.studding) {
    const m = mastOf(r, st.mast);
    if (!m) continue;
    const course = yardOf(m, "course");
    const topsail = yardOf(m, "topsail");
    const tg = yardOf(m, "topgallant");
    const s = st.side;
    for (const which of st.sails) {
      yield "sails: a studding sail";
      const dmg = studdingDamage(r, st.mast, which, s);
      let head: [V3, V3] | null = null;
      let foot: [V3, V3] | null = null;
      let n: V3 = [1, 0, 0];
      let boomOn = course;
      let reach = 1.9;
      if (which === "topmast" && topsail && course) {
        const hi = add(topsail.centre, mul(topsail.s, s * topsail.half));
        const lo = add(course.centre, mul(course.s, s * course.half));
        head = [
          add(hi, mul(topsail.s, s * 0.35)),
          add(hi, mul(topsail.s, s * topsail.half * 0.62)),
        ];
        foot = [
          add(lo, mul(course.s, s * 0.5)),
          add(lo, mul(course.s, s * course.half * 0.9)),
        ];
        n = topsail.n;
      } else if (which === "topgallant" && tg && topsail) {
        const hi = add(tg.centre, mul(tg.s, s * tg.half));
        const lo = add(topsail.centre, mul(topsail.s, s * topsail.half));
        head = [
          add(hi, mul(tg.s, s * 0.3)),
          add(hi, mul(tg.s, s * tg.half * 0.6)),
        ];
        foot = [
          add(lo, mul(topsail.s, s * 0.4)),
          add(lo, mul(topsail.s, s * topsail.half * 0.55)),
        ];
        n = tg.n;
        boomOn = topsail;
        reach = 1.6;
      } else if (which === "lower" && course) {
        const arm = add(course.centre, mul(course.s, s * course.half));
        const hiOut = add(arm, mul(course.s, s * course.half * 0.9));
        head = [add(arm, mul(course.s, s * 0.6)), add(hiOut, [0, -0.6, 0])];
        // Its foot on the swinging boom, out from the fore channel.
        const footY = channelLevel(
          r.spec,
          r.spec.details.channels.find((c) => c.mast === st.mast)?.y ?? 7,
          arm[0],
        );
        const side = r.hull.hb(arm[0], footY) + 0.4;
        foot = [
          [arm[0] - 0.8, footY + 1.0, s * side],
          [arm[0] - 1.8, footY, s * (side + course.half * 0.95)],
        ];
        n = course.n;
        // The swinging boom, out from the side.
        const outer = foot[1];
        const root: V3 = [
          outer[0] + 0.4,
          outer[1] + 0.3,
          s * (r.hull.hb(outer[0], outer[1]) + 0.2),
        ];
        const end = add(outer, [0, -0.05, 0]);
        if (dmg) {
          // Shot through near its heel: the stub stays at the side, the
          // rest swings down and its guys and lift part.
          // Whole until the shot, so she is drawn as before to the bit.
          const brk = lerp3(root, end, 0.14);
          solid.tag = { piece: PieceCode.WHOLE + dmg.boom };
          solid.tube(root, end, 0.12, 0.09, paint.spar, 6, true);
          solid.tag = { piece: PieceCode.STUB + dmg.boom };
          solid.tube(root, brk, 0.12, 0.12 - 0.03 * 0.14, paint.spar, 6, true);
          solid.tag = { piece: PieceCode.AFTER + dmg.boom };
          lines.tag = { piece: dmg.boom, cut: true };
          solid.tube(brk, end, 0.12 - 0.03 * 0.14, 0.09, paint.spar, 6, true);
          dmg.rec.moves[dmg.boom] = {
            kind: "boom",
            shot: dmg.shot,
            ...boomMove(brk, norm(sub(end, root))),
            height: brk[1],
          };
        } else solid.tube(root, end, 0.12, 0.09, paint.spar, 6, true);
        // Its guys: forward to the bow, aft to the side, and the topping lift.
        lines.seg(
          outer,
          [r.hull.bowX(8) - 2, 9, s * 2.2],
          0.05,
          paint.running,
          0.7,
        );
        lines.seg(
          outer,
          [arm[0] - 16, 8.4, s * (side - 0.2)],
          0.05,
          paint.running,
          0.7,
        );
        lines.seg(
          outer,
          add(arm, mul(course.s, -s * course.half * 0.4)),
          0.05,
          paint.running,
          0.6,
        );
        untag(r);
      }
      if (!head || !foot || !boomOn) continue;
      // A little before the square sails, clear of the yards and booms.
      const fwd = mul(n, 0.42);
      const H: [V3, V3] = [add(head[0], fwd), add(head[1], fwd)];
      const F: [V3, V3] = [add(foot[0], fwd), add(foot[1], fwd)];
      // The corners in order: starboard's inner first, larboard's outer first.
      const sheet = sheetOf(
        s > 0 ? H : [H[1], H[0]],
        s > 0 ? F : [F[1], F[0]],
        n,
        0.05,
        0,
        0.014,
      );
      const width = (len(sub(H[1], H[0])) + len(sub(F[1], F[0]))) / 2;
      if (dmg) {
        // Its boom gone, it falls slack and hangs by its head, then is cut away.
        const fold = hangFold(H, s, dmg.cloth * 1.37);
        r.parts.cloth.tag = { piece: dmg.cloth, fold };
        lines.tag = { piece: dmg.cloth, fold };
        dmg.rec.moves[dmg.cloth] = {
          kind: "hang",
          shot: dmg.shot,
          height: Math.max(H[0][1], H[1][1]),
        };
      }
      yield* lay(r, sheet, {
        cloths: Math.max(4, Math.round(width / CLOTH)),
        rows: 10,
        reefs: 0,
        reefStep: 0,
        middle: false,
        buntlines: 0,
        linings: false,
        seed: `studding-${which}-${s}`,
      });
      // Its yard along the head, slung from the boom's end or the yardarm above.
      const along = norm(sub(H[1], H[0]));
      r.parts.cloth.tag = null;
      lines.tag = null;
      if (dmg) solid.tag = { piece: dmg.cloth };
      solid.tube(
        add(H[0], mul(along, -0.35)),
        add(H[1], mul(along, 0.35)),
        0.07,
        0.06,
        paint.spar,
        6,
        true,
      );
      solid.tag = null;
      // Its boom, run out along the yard below it.
      const key = `${boomOn.mast}-${boomOn.spec.id}-${s}`;
      if (!boomsDone.has(key)) {
        boomsDone.add(key);
        const d = boomOn.spec.diameter;
        const off = add(mul(boomOn.n, d * 0.5 + 0.1), [0, d * 0.42, 0]);
        const at = (t: number) =>
          add(add(boomOn.centre, mul(boomOn.s, s * boomOn.half * t)), off);
        // The boom on the fore yard holds the topmast studding sail's
        // foot, the one on the topsail yard the topgallant's: each is shot
        // off close to the yardarm with its sail (its iron and heel stay).
        const owner = studdingDamage(
          r,
          st.mast,
          boomOn.spec.id === "course" ? "topmast" : "topgallant",
          s,
        );
        if (owner) {
          const brk = 1.04;
          const rb = d * (0.24 - (0.06 * (brk - 0.62)) / (reach - 0.62));
          const sp = paint.spar;
          solid.tag = { piece: PieceCode.WHOLE + owner.boom };
          solid.tube(at(0.62), at(reach), d * 0.24, d * 0.18, sp, 6, true);
          solid.tag = { piece: PieceCode.STUB + owner.boom };
          solid.tube(at(0.62), at(brk), d * 0.24, rb, sp, 6, true);
          solid.tag = { piece: PieceCode.AFTER + owner.boom };
          solid.tube(at(brk), at(reach), rb, d * 0.18, sp, 6, true);
          solid.tag = null;
          owner.rec.moves[owner.boom] = {
            kind: "boom",
            shot: owner.shot,
            ...boomMove(at(brk), mul(boomOn.s, s)),
            height: at(brk)[1],
          };
        } else
          solid.tube(
            at(0.62),
            at(reach),
            d * 0.24,
            d * 0.18,
            paint.spar,
            6,
            true,
          );
      }
      // Halyard and sheets that read: the outer head to the yardarm above,
      // the outer clew along its boom.
      if (which !== "lower") {
        const above = which === "topmast" ? topsail : tg;
        // Its halyard parts when the wreck is cut away.
        if (dmg) lines.tag = { piece: dmg.cloth, cut: true };
        if (above)
          lines.seg(
            lerp3(H[0], H[1], 0.4),
            add(above.centre, mul(above.s, s * above.half * 0.98)),
            0.05,
            paint.running,
            0.7,
          );
      }
      untag(r);
    }
  }
}

// ---- Headsails ---------------------------------------------------------------

/** Rotates p about the axis through o along unit d by angle a (rad). */
function rotate(p: V3, o: V3, d: V3, a: number): V3 {
  const v = sub(p, o);
  const c = Math.cos(a);
  const s = Math.sin(a);
  const k = dot(d, v);
  const x = cross(d, v);
  return add(o, add(add(mul(v, c), mul(x, s)), mul(d, k * (1 - c))));
}

/** The stay a headsail is hanked to, from its head down to its foot. */
export function headsailStay(r: Rig, id: HeadsailId): [V3, V3] | null {
  const rig = r.layout;
  const fore = mastOf(r, "fore") ?? mastOf(r, "main");
  if (!fore) return null;
  const m = fore.spec;
  const bs = r.spec.rig.bowsprit;
  const dir = rig.bowsprit.dir;
  switch (id) {
    case "foreStaysail":
      return [
        v3(fore.lay.lowerAt(m.topY - 0.6)),
        v3([
          rig.bowsprit.heel[0] + dir[0] * bs.length * 0.4,
          rig.bowsprit.heel[1] + dir[1] * bs.length * 0.4,
        ]),
      ];
    case "foreTopmastStaysail":
      return [
        v3(fore.lay.topmastAt(m.crosstreesY - 0.2)),
        v3(rig.bowsprit.cap),
      ];
    case "jib": {
      const j = rig.jibBoom;
      return [
        v3(fore.lay.topmastAt(m.crosstreesY - 0.2)),
        v3([
          j.start[0] + (j.end[0] - j.start[0]) * 0.86,
          j.start[1] + (j.end[1] - j.start[1]) * 0.86,
        ]),
      ];
    }
    case "flyingJib": {
      const f = rig.flyingJibBoom;
      if (!f) return null;
      return [v3(fore.lay.topgallantAt(m.topgallantHeadY - 0.2)), v3(f.end)];
    }
  }
}

function* headsails(r: Rig): Steps {
  const canvas = r.spec.paint.canvas;
  for (const hs of r.spec.rig.headsails) {
    yield "sails: a headsail";
    const set = r.state.moment.headsails[hs.id] ?? hs.set;
    if (!set) continue;
    const stay = headsailStay(r, hs.id);
    if (!stay) continue;
    const [from, to] = stay;
    const tack = lerp3(to, from, 0.03);
    const head = lerp3(to, from, hs.luffFraction);
    const luff = norm(sub(head, tack));
    const luffLen = len(sub(head, tack));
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
    const c1 = rotate(flat, tack, luff, 24 * RAD);
    const c2 = rotate(flat, tack, luff, -24 * RAD);
    const clew = c1[2] * r.lee > c2[2] * r.lee ? c1 : c2;
    const n0 = norm(cross(sub(head, tack), sub(clew, tack)));
    const n = n0[2] * r.lee >= 0 ? n0 : mul(n0, -1);
    const rng = r.rng(`headsail-${hs.id}`);
    const m: Motion = { phase: rng() * 6.28, rate: 0.5 + rng() * 0.25 };
    // u along the luff (tack 0 → head 1), v from the luff to the leech;
    // slack: a soft belly and the leech sagging under its own weight.
    const sheet: Sheet = {
      n,
      height: luffLen,
      at(u, v) {
        const onLuff = lerp3(tack, head, u);
        const onLeech = lerp3(clew, head, u);
        const p = lerp3(onLuff, onLeech, v);
        const b =
          0.072 *
          luffLen *
          Math.sin(Math.PI * v) *
          Math.sin(Math.PI * (u * 0.85 + 0.1));
        const sag = 0.052 * luffLen * Math.sin(Math.PI * v ** 0.7) * (1 - u);
        return [p[0] + n[0] * b, p[1] + n[1] * b - sag, p[2] + n[2] * b];
      },
      breath(u, v) {
        return 0.02 * luffLen * Math.sin(Math.PI * v ** 0.7) * (1 - u) ** 0.6;
      },
    };
    const tone = mixColour(r.paint.canvas, canvas.shade, 0.06 + rng() * 0.16);
    const nu = Math.max(12, Math.ceil(luffLen / ROW));
    const nv = Math.max(9, Math.ceil((luffLen * hs.footRatio) / ROW));
    const top = 0.985;
    r.parts.cloth.grid(
      nu,
      nv,
      (i, j) => sheet.at((i / nu) * top, j / nv),
      tone,
      {
        kind: Kind.Cloth,
        rate: m.rate,
        motionAt: (i, j) => ({
          wave: mul(n, sheet.breath((i / nu) * top, j / nv)),
          phase: m.phase,
        }),
      },
    );
    // The cloths run with the leech: each seam from the foot up to the luff.
    const cloths = Math.max(
      3,
      Math.round((luffLen * hs.footRatio) / (CLOTH * 1.1)),
    );
    for (let c = 1; c < cloths; c++) {
      const q = c / cloths;
      drawn(
        r,
        sheet,
        (t) => {
          const b = Math.min(top, q) * t;
          return [b, (q - b) / (1 - b)];
        },
        Math.max(3, Math.ceil((q * nu) / 2)),
        0.04,
        seamOf(r),
        SEAM_ALPHA,
        m,
      );
    }
    drawn(r, sheet, (t) => [t * top, 0], 4, 0.09, canvas.boltRope, 1, m);
    const half = Math.ceil(nu / 2);
    drawn(r, sheet, (t) => [t * top, 1], half, 0.09, canvas.boltRope, 1, m);
    drawn(
      r,
      sheet,
      (t) => [0, t],
      Math.ceil(nv / 2),
      0.09,
      canvas.boltRope,
      1,
      m,
    );
    // Its sheet, slack, to the forecastle's lee rail.
    const fx = (mastOf(r, "fore")?.spec.x ?? 50) + 1.5;
    const to2: V3 = [fx, r.hull.rail(fx) + 0.3, r.lee * r.hull.hb(fx, 8) * 0.9];
    const cl = sheet.at(0, 1);
    const mid = add(lerp3(cl, to2, 0.5), [0, -0.9, 0]);
    r.parts.lines.path([cl, mid, to2], 0.06, r.paint.running, 0.75);
  }
}

// ---- The spanker ---------------------------------------------------------------

function* spanker(r: Rig): Steps {
  const sp = r.spec.rig.spanker;
  const place = spankerPlace(r);
  if (!place || !sp.set || !r.state.moment.spanker) return;
  const tack = add(place.boomHeel, [0, 0.5, 0]);
  const clew = add(place.boomEnd, mul(place.boomDir, -0.6));
  const pk = add(place.peak, mul(place.gaffDir, -0.4));
  const th = add(place.throat, [0, -0.25, 0]);
  const n0 = norm(cross(sub(pk, th), sub(tack, th)));
  const n = n0[2] * r.lee >= 0 ? n0 : mul(n0, -1);
  const depth = sp.gaffThroatY - sp.boomY;
  const sheet: Sheet = {
    n,
    height: depth,
    at(u, v) {
      // u from the mast aft, v from the gaff down to the boom.
      const top = lerp3(th, pk, u);
      const bot = lerp3(tack, clew, u);
      const p = lerp3(top, bot, v);
      const b = 0.055 * depth * Math.sin(Math.PI * u) * Math.sin(Math.PI * v);
      return add(p, mul(n, b));
    },
    breath(u, v) {
      return 0.014 * depth * Math.sin(Math.PI * u) * Math.sin(Math.PI * v);
    },
  };
  yield* lay(r, sheet, {
    cloths: Math.max(6, Math.round(sp.boomLength / (CLOTH * 1.15))),
    rows: 10,
    reefs: 0,
    reefStep: 0,
    middle: false,
    buntlines: 0,
    linings: false,
    seed: "spanker",
  });
}

/** In steps (`../../slices.ts`). */
export function* buildSails(r: Rig): Steps {
  yield* squareSails(r);
  yield* studdingSails(r);
  yield "sails: the studding sails";
  yield* headsails(r);
  yield "sails: the headsails";
  yield* spanker(r);
  yield "sails: the spanker";
}
