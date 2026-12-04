import { buildRig, type RigLayout } from "@/components/ship/geometry/rig";
import { type Gfx, Layer } from "@/scenes/03-fleets/look/gfx";
import { hair, ink, wash } from "@/scenes/03-fleets/look/kit";
import { canvasTone } from "@/scenes/03-fleets/look/light";
import {
  add,
  cross,
  dot,
  mul,
  norm,
  RAD,
  sub,
  type V3,
} from "@/scenes/03-fleets/look/math";
import type { FlagShow, LookType } from "@/scenes/03-fleets/look/types";
import type { FarFlag, FarFlagDesign } from "../farMoments";

/**
 * The far ships' colours that scene 3's painter has no design for (A2 part
 * 2a): the Spanish naval ensign of 1785, its pendant and the flags of
 * command of 1802, and the French pendant. Each is laid into the drawing
 * as one of its own parts (scene 3's `Gfx`, `Layer.Rig`, by depth), cut
 * and toned as scene 3's flags are (`03-fleets/look/rig.ts`, `flags`):
 * a cloth streaming slack to leeward in the light air, waved and drooping,
 * each cell's colour from its design and toned by the light on its face.
 * Scene 3's modules are used as they are.
 */

const WHITE = "#ECE6D8";
const RED = "#B3261E";
const BLUE = "#1F2F5C";
const YELLOW = "#DDB13C";
/** The crown's gold over the arms, a darker yellow so it reads on the yellow. */
const GOLD = "#B8892E";

/**
 * The crowned arms of Castile and León at their size here: an oval shield
 * quartered red (Castile) and white (León), its crown a band of gold above.
 * `x`, `y` in hoists from the cell's middle of the arms.
 */
function arms(x: number, y: number, r: number): string | null {
  const ry = r;
  const rx = r * 0.8;
  if ((x / rx) ** 2 + (y / ry) ** 2 <= 1) return x * y < 0 ? WHITE : RED;
  if (y < -ry && y > -ry * 1.45 && Math.abs(x) < rx * 0.75) return GOLD;
  return null;
}

/**
 * A design's colour at (u along the fly, v down the hoist, both 0..1);
 * `aspect` fly over hoist. Also the geometry's atlas (`rig/flags.ts`), so a
 * ship's colours are one design whether she is drawn or built.
 */
export function colourOf(
  d: FarFlagDesign,
  u: number,
  v: number,
  aspect: number,
): string {
  const x = u * aspect;
  switch (d) {
    case "spanish-ensign": {
      // Red a quarter, yellow a half, red a quarter; the arms in the yellow
      // toward the hoist (the decree of 1785; the San Ildefonso's ensign).
      const a = arms(x - aspect * 0.3, v - 0.5, 0.22);
      if (a) return a;
      return v < 0.25 || v > 0.75 ? RED : YELLOW;
    }
    case "spanish-command": {
      const a = arms(x - aspect * 0.5, v - 0.5, 0.24);
      if (a) return a;
      return v < 0.25 || v > 0.75 ? RED : YELLOW;
    }
    case "spanish-pendant": {
      // The arms on a yellow square at the hoist, then the stripes along it.
      if (x < 1) {
        const a = arms(x - 0.5, v - 0.5, 0.3);
        return a ?? YELLOW;
      }
      return v < 0.25 || v > 0.75 ? RED : YELLOW;
    }
    case "french-pendant":
      return u < 0.2 ? BLUE : u < 0.4 ? WHITE : RED;
  }
}

const rigs = new WeakMap<LookType, RigLayout>();

function rigOf(type: LookType): RigLayout {
  let r = rigs.get(type);
  if (!r) {
    r = buildRig(type.spec);
    rigs.set(type, r);
  }
  return r;
}

/**
 * Where a flag's head is, ship space: a masthead's truck, or the gaff's
 * peak as scene 3 sets the spanker (eased to leeward). Null where her type
 * has no such place (a small craft's gaffs).
 */
export function flagTop(
  type: LookType,
  at: FlagShow["at"],
  lee: 1 | -1,
): V3 | null {
  const rig = rigOf(type);
  const spec = type.spec;
  if (at.kind === "masthead") {
    const m = rig.masts.get(at.mast);
    const ms = spec.rig.masts.find((x) => x.id === at.mast);
    if (!m || !ms) return null;
    const p = m.topgallantAt(ms.truckY - 0.35);
    return [p[0], p[1], 0];
  }
  if (at.kind === "gaffPeak") {
    if (type.gaffs) return null;
    const miz = rig.masts.get("mizzen");
    if (!miz) return null;
    const sp = spec.rig.spanker;
    const ease = (sp.easeDeg || 20) * RAD * lee;
    const t = miz.lowerAt(sp.gaffThroatY);
    const ga = sp.gaffAngleDeg * RAD;
    const dir = norm([
      -Math.cos(ga) * Math.cos(ease),
      Math.sin(ga),
      Math.cos(ga) * Math.sin(ease),
    ]);
    return add([t[0], t[1], 0], mul(dir, sp.gaffLength));
  }
  return null;
}

/** How a cloth of this kind hangs in the light air: its wave and its droop, m. */
function hangOf(f: FarFlag): { wave: number; droop: number; taper: number } {
  const pendant =
    f.design === "spanish-pendant" || f.design === "french-pendant";
  return pendant
    ? // A long streamer in a light air: it sags and curls along its length.
      { wave: 0.1 * f.fly, droop: 0.16 * f.fly, taper: 0.88 }
    : // As scene 3's flags: a deep slow wave, the fly drooping.
      { wave: 0.17 * f.fly, droop: 0.42 * f.hoist, taper: 0 };
}

/**
 * The flag as scene 3's reach counts it (`rigReach`): the same place, a
 * hoist deep enough for the droop, so the drawing's box holds the cloth.
 */
export function reachStandIn(f: FarFlag): FlagShow {
  const h = hangOf(f);
  return {
    design: "union-flag",
    at: f.at,
    hoist: Math.max(f.hoist, (f.hoist + h.droop) / 1.42),
    fly: f.fly,
  };
}

/** Lays scene 4's own flags into a drawing being made by scene 3's painter. */
export function addFarFlags(g: Gfx, flags: readonly FarFlag[]): void {
  const lee: 1 | -1 = g.wind[2] >= 0 ? 1 : -1;
  const wind = g.wind;
  const side = norm(cross(wind, [0, 1, 0]));
  for (const f of flags) {
    const top = flagTop(g.type, f.at, lee);
    if (!top) continue;
    const hang = hangOf(f);
    const pendant = hang.taper > 0;
    // As fine a mesh as the size wants: the arms need a few cells.
    const nu = g.k > 3 ? 48 : pendant ? 20 : 16;
    const nv = g.k > 3 ? 22 : pendant ? 2 : 8;
    const seed = f.design.length * 7.3 + f.fly;
    const grid: V3[][] = [];
    for (let j = 0; j <= nv; j++) {
      const v = j / nv;
      const row: V3[] = [];
      for (let i = 0; i <= nu; i++) {
        const u = i / nu;
        const deep = f.hoist * (1 - hang.taper * u);
        const wave =
          hang.wave *
          u ** 1.05 *
          Math.sin(2 * Math.PI * (1.15 * u) + seed + v * 0.9);
        const droop = hang.droop * (pendant ? u ** 1.6 : u * u);
        row.push(
          add(
            add(add(top, [0, -v * deep, 0]), mul(wind, u * f.fly * 0.92)),
            add(mul(side, wave), [0, -droop, 0]),
          ),
        );
      }
      grid.push(row);
    }
    const mid = grid[Math.floor(nv / 2)][Math.floor(nu / 2)];
    g.add(Layer.Rig, g.P.near(mid) + 0.5, () => {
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
          const pig = colourOf(
            f.design,
            (i + 0.5) / nu,
            (j + 0.5) / nv,
            f.fly / f.hoist,
          );
          const col = g.fill("flags", canvasTone(g.L, pig, n, 0.25));
          wash(
            ctx,
            [P[j][i], P[j][i + 1], P[j + 1][i + 1], P[j + 1][i]],
            col,
            0.6,
          );
        }
      }
      const edge = [
        ...P[0],
        ...P.map((r) => r[nu]),
        ...[...P[nv]].reverse(),
        ...P.map((r) => r[0]).reverse(),
      ];
      ink(ctx, edge, g.L.ink, g.pen(0.45), 0.85, true);
      hair(ctx, P[0][0], P[nv][0], g.L.ink, g.pen(0.4), 0.8);
    });
  }
}
