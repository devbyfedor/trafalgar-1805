import type { V3 } from "@/scenes/03-fleets/look/math";
import type { LookType } from "@/scenes/03-fleets/look/types";
import { type Steps, whole } from "../../slices";
import type { ShipParts } from "../builders";
import { TOPMAST_PIECE, TOPSAIL_PIECE } from "../damage";
import { TOPMAST_SHOT } from "../fire/schedule";
import type { VictoryState } from "../victory";
import { buildFlags } from "./flags";
import { makeRig, mastOf, type Rig, yardOf } from "./layout";
import { buildRigging } from "./rigging";
import { buildSails, topmastBreak } from "./sails";
import { buildSpars } from "./spars";

/**
 * The Victory's rig at noon as painted geometry (A2 part 1): scene 3's
 * armature in three dimensions, at scene 1's level of detail. Spars into
 * `parts.solid`, sails into `parts.cloth`, the flags' designs onto the
 * atlas and their cloths into `parts.mapped`, every rope and drawn detail
 * into `parts.lines`. Built once, in ship space; the idle life is in the
 * vertices' attributes.
 */
export function buildRig(
  parts: ShipParts,
  type: LookType,
  state: VictoryState,
): void {
  whole(buildRigSteps(parts, type, state));
}

/** `buildRig` in steps (`../../slices.ts`). */
export function* buildRigSteps(
  parts: ShipParts,
  type: LookType,
  state: VictoryState,
): Steps {
  const rig = makeRig(parts, type, state);
  yield "rig: layout";
  yield* buildSpars(rig);
  yield* buildSails(rig);
  yield* buildRigging(rig);
  yield* buildFlags(rig);
  yield "rig: flags";
  if (parts.damage) {
    mizzenTopmast(rig);
    yield "rig: the mizzen topmast";
  }
}

/**
 * Her damage at 12.42 (`damage.ts`): all that stands above the mizzen
 * topmast's break (its head, the crosstrees and cap, the topgallant mast,
 * its yard and sail, any flag there) is one piece, which topples; a rope
 * from what stands to it, or to the topsail's yard (lifts, braces, the
 * stays and backstays, the shrouds of the topmast, the main's braces led
 * to it), parts and is left out as it goes. The sails and the topsail's
 * yard were tagged as they were built (`sails.ts`, `spars.ts`).
 */
function mizzenTopmast(r: Rig): void {
  const rec = r.parts.damage;
  const m = mastOf(r, "mizzen");
  if (!rec || !m) return;
  const brk = topmastBreak(m);
  const lowAxis = m.lay.topmastAt(brk.y)[0];
  const highAxis = m.lay.topmastAt(m.spec.truckY)[0];
  const axisAt = (y: number) =>
    lowAxis +
    ((highAxis - lowAxis) * (y - brk.y)) / (m.spec.truckY - brk.y || 1);
  const above = (p: V3) =>
    p[1] > brk.y + 0.02 &&
    Math.abs(p[0] - axisAt(p[1])) < 5.5 &&
    Math.abs(p[2]) < 11;
  const piece = (p: V3) => (above(p) ? TOPMAST_PIECE : 0);
  r.parts.solid.classify(piece);
  r.parts.cloth.classify(piece);
  r.parts.mapped.classify(piece);
  // The topsail's yard, which comes down on its own.
  const ts = yardOf(m, "mizzenTopsail");
  const nearYard = (p: V3) => {
    if (!ts) return false;
    const d: V3 = [
      p[0] - ts.centre[0],
      p[1] - ts.centre[1],
      p[2] - ts.centre[2],
    ];
    const along = d[0] * ts.s[0] + d[1] * ts.s[1] + d[2] * ts.s[2];
    if (Math.abs(along) > ts.half + 0.3) return false;
    const off = Math.hypot(
      d[0] - ts.s[0] * along,
      d[1] - ts.s[1] * along,
      d[2] - ts.s[2] * along,
    );
    return off < 0.9;
  };
  // The topmast shrouds' ratlines below the break: short rungs between
  // the shrouds over the top, which part with them.
  const rung = (a: V3, b: V3) =>
    a[1] > m.spec.topY + 0.4 &&
    b[1] > m.spec.topY + 0.4 &&
    a[1] < brk.y + 0.1 &&
    b[1] < brk.y + 0.1 &&
    Math.abs(a[1] - b[1]) < 0.4 &&
    Math.hypot(a[0] - b[0], a[2] - b[2]) < 2.6 &&
    Math.abs(a[0] - axisAt(a[1])) < 3.5 &&
    Math.min(Math.abs(a[2]), Math.abs(b[2])) > 0.2;
  r.parts.lines.classify((a, b) => {
    if (rung(a, b)) return { piece: TOPMAST_PIECE, cut: true };
    const ia = above(a);
    const ib = above(b);
    if (!ia && !ib) return null;
    const rigid = ia && ib && !nearYard(a) && !nearYard(b);
    return { piece: TOPMAST_PIECE, cut: !rigid };
  });
  rec.moves[TOPMAST_PIECE] = {
    kind: "topmast",
    shot: TOPMAST_SHOT,
    pivot: brk.pivot,
  };
  rec.moves[TOPSAIL_PIECE] = { kind: "topsail", shot: TOPMAST_SHOT };
}
