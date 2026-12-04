import {
  buildRig as buildLayout,
  type MastLayout,
  type RigLayout,
} from "@/components/ship/geometry/rig";
import type {
  MastId,
  MastSpec,
  ShipSpec,
  YardId,
  YardSpec,
} from "@/components/ship/types";
import { forkRng, type Rng } from "@/lib/random";
import { HullModel } from "@/scenes/03-fleets/look/form";
import { RAD, type V3 } from "@/scenes/03-fleets/look/math";
import type {
  LookPaint,
  LookType,
  SquareState,
} from "@/scenes/03-fleets/look/types";
import type { ShipParts } from "../builders";
import { VICTORY_HEADING, type VictoryState } from "../victory";

/**
 * Where the rig's parts stand, ship space (m; x from the aft perpendicular
 * toward the bow, y up from the waterline, z to starboard): scene 3's
 * armature (`03-fleets/look/rig.ts`, `places`) in three dimensions. The
 * masts' axes are scene 1's elevation; each yard is braced about its mast
 * by the moment's angle and stands before it, clear of the mast's round.
 */

export interface YardPlace {
  spec: YardSpec;
  mast: MastId;
  /** The yard's middle, on its own axis. */
  centre: V3;
  /** Along the yard, toward its starboard arm. */
  s: V3;
  /** The fore face's normal (the way the sail bellies). */
  n: V3;
  half: number;
  state: SquareState;
}

export interface MastPlace {
  id: MastId;
  spec: MastSpec;
  lay: MastLayout;
  yards: YardPlace[];
  /** The top's breadth, athwartships. */
  topBreadth: number;
}

export interface Rig {
  parts: ShipParts;
  type: LookType;
  state: VictoryState;
  spec: ShipSpec;
  paint: LookPaint;
  hull: HullModel;
  layout: RigLayout;
  masts: MastPlace[];
  /** The way the wind blows, ship space, level. */
  wind: V3;
  lee: 1 | -1;
  rng(part: string): Rng;
}

export const v3 = (p: readonly [number, number], z = 0): V3 => [p[0], p[1], z];

/** The mast's own diameter at a height (the section that carries a yard there). */
export function mastDiameterAt(m: MastSpec, id: YardId): number {
  if (id === "course" || id === "crossjack") return m.diameters.lower * 0.9;
  if (id === "topsail" || id === "mizzenTopsail")
    return m.diameters.topmast * 0.8;
  return m.diameters.topgallant * 0.8;
}

export function makeRig(
  parts: ShipParts,
  type: LookType,
  state: VictoryState,
): Rig {
  const spec = type.spec;
  const layout = buildLayout(spec);
  const moment = state.moment;
  const masts: MastPlace[] = [];
  for (const m of spec.rig.masts) {
    const lay = layout.masts.get(m.id);
    if (!lay) continue;
    const yards: YardPlace[] = [];
    for (const y of m.yards) {
      const st = moment.square[`${m.id}.${y.id}`] ?? { set: true };
      if (st.crossed === false) continue;
      const onLower = y.id === "course" || y.id === "crossjack";
      const onTop = y.id === "topsail" || y.id === "mizzenTopsail";
      const axis = onLower
        ? lay.lowerAt(y.y)
        : onTop
          ? lay.topmastAt(y.y)
          : lay.topgallantAt(y.y);
      const b = (moment.brace[m.id] ?? 0) * RAD;
      const fwd = mastDiameterAt(m, y.id) / 2 + y.diameter / 2 + 0.06;
      yards.push({
        spec: y,
        mast: m.id,
        centre: [axis[0] + fwd, y.y, 0],
        s: [-Math.sin(b), 0, Math.cos(b)],
        n: [Math.cos(b), 0, Math.sin(b)],
        half: y.length / 2,
        state: st,
      });
    }
    masts.push({ id: m.id, spec: m, lay, yards, topBreadth: m.topWidth * 1.3 });
  }
  const rel = (moment.windTo - VICTORY_HEADING) * RAD;
  const wind: V3 = [Math.cos(rel), 0, Math.sin(rel)];
  return {
    parts,
    type,
    state,
    spec,
    paint: type.paint,
    hull: new HullModel(spec, type.form),
    layout,
    masts,
    wind,
    lee: wind[2] >= 0 ? 1 : -1,
    rng: (part) => forkRng(spec.seed, `expects-rig-${part}`),
  };
}

export const mastOf = (r: Rig, id: MastId): MastPlace | undefined =>
  r.masts.find((m) => m.id === id);

export const yardOf = (m: MastPlace, id: YardId): YardPlace | undefined =>
  m.yards.find((y) => y.spec.id === id);
