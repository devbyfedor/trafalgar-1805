import {
  CanvasTexture,
  Group,
  LinearFilter,
  LinearMipmapLinearFilter,
  Mesh,
  NoColorSpace,
} from "three";
import type { V3 } from "@/scenes/03-fleets/look/math";
import {
  AtlasBuilder,
  LineBuilder,
  type MeshBuilder,
  makeParts,
} from "./look/builders";
import type { Painting } from "./look/paint";
import { layHoist, signalPatches } from "./look/rig/flags";
import { makeRig } from "./look/rig/layout";
import { SHADOW_LAYER } from "./look/ship";
import {
  SIGNAL_PLAN,
  type SignalFlag,
  VICTORY_TYPE,
  type VictoryState,
} from "./look/victory";

/**
 * The Victory's signals by the minute (A3 part 2; docs/decisions.md, "Scene
 * 4, stage A: A3 part 2", "The signals"): every hoist of her plan
 * (`SIGNAL_PLAN`: Popham's telegraph flag and the twelve hoists of "England
 * expects", No. 63, No. 269 with the pendants, No. 16) laid once at its
 * masthead as A2 lays it, a mesh a flag, and set by the minute: a hoist runs
 * up its halyard from the rail at its minute, flies, and is hauled down at
 * the end of its time, each flag coming out over the rail as the halyard
 * draws it up and going back the same way. A pure function of the minute,
 * nothing allocated when it is set. Her own build carries no hoist
 * (`stage.ts`); this layer rides on her, in her ship space.
 */

/** A hoist runs up in this many minutes (twelve seconds) and is hauled down in this many (six): some 50 and 25 px of scroll at 1280x720, so the run up reads as one. */
const RISE = 0.2;
const FALL = 0.1;
/** A flag is drawn only above this far short of the halyard's end at the rail, m (behind the hammock nettings below it). */
const CLEAR = 1.6;

interface FlagPiece {
  mesh: Mesh;
  /** Its upper corner at the masthead, ship space. */
  top: V3;
  /** That corner's distance down the halyard from the truck, and the flag's hoist, m. */
  at: number;
  hoist: number;
}

interface HoistPiece {
  up: number;
  down: number;
  /** Down the halyard, from the truck toward the rail. */
  dir: V3;
  /** The halyard's length from the truck to the rail, m. */
  length: number;
  /** How far the hoist runs: its uppermost flag from the rail to its place. */
  travel: number;
  flags: FlagPiece[];
}

const smooth = (x: number) => {
  const t = Math.min(1, Math.max(0, x));
  return t * t * (3 - 2 * t);
};

/**
 * How far up its halyard a hoist stands at a fleet minute, `up` and `down`
 * its minutes at the masthead: 1 there, 0 with its uppermost flag at the
 * rail; it runs up over RISE from `up` and is hauled down over FALL before
 * `down` (none for a hoist that flies to the end). Continuous in the
 * minute: no hoist jumps (tests/unit/expects-scene.test.ts).
 */
export function hoistUp(up: number, down: number, minute: number): number {
  if (!(minute >= up && minute < down)) return 0;
  const rise = smooth((minute - up) / RISE);
  const fall = Number.isFinite(down) ? smooth((down - minute) / FALL) : 1;
  return Math.min(rise, fall);
}

/**
 * The part of a flag the halyard has drawn up over the rail, 0 to 1: its
 * upper corner `at` m down the halyard from the truck at the masthead, the
 * hoist run down by `off` m, the halyard `length` m from the truck to the
 * rail, the flag's hoist `hoist` m.
 */
export function flagShown(
  length: number,
  at: number,
  hoist: number,
  off: number,
): number {
  return Math.min(1, Math.max(0, (length - CLEAR - (at + off)) / hoist));
}

/** How far a hoist runs: its uppermost flag from the rail to its place at the masthead, m. */
export function hoistTravel(length: number, firstAt: number): number {
  return Math.max(0, length - CLEAR - firstAt);
}

export class VictorySignals {
  readonly object = new Group();
  private readonly hoists: HoistPiece[] = [];
  private readonly disposers: (() => void)[] = [];

  /** `state`: her state as she is built (her moment and head lay the flags as her own). */
  constructor(painting: Painting, state: VictoryState, anisotropy = 8) {
    const parts = makeParts();
    const rig = makeRig(parts, VICTORY_TYPE, state);
    const atlas = new AtlasBuilder(1024);
    const used: SignalFlag[] = SIGNAL_PLAN.flatMap((s) => s.hoist.flags);
    const places = signalPatches(atlas, used);
    if (!atlas.image) throw new Error("no signal flags to draw");
    const tex = new CanvasTexture(atlas.image);
    tex.colorSpace = NoColorSpace;
    tex.generateMipmaps = true;
    tex.minFilter = LinearMipmapLinearFilter;
    tex.magFilter = LinearFilter;
    tex.anisotropy = anisotropy;
    const material = painting.surface(tex, false);
    this.disposers.push(() => {
      material.dispose();
      tex.dispose();
    });
    // Her halyards, one a mast, rove whether a hoist flies or not.
    const lines = new LineBuilder();
    const rove = new Set<string>();
    // The flags' seeds run on from her colours', as `buildFlags` lays them.
    let seed = 0.37 + 1.93 * state.moment.flags.length;
    for (const s of SIGNAL_PLAN) {
      const builders = new Map<number, MeshBuilder>();
      const laid = layHoist(rig, s.hoist, places, seed, (k) => {
        const b = makeParts().mapped;
        builders.set(k, b);
        return b;
      });
      if (!laid) continue;
      seed = laid.seed;
      if (!rove.has(s.hoist.mast)) {
        rove.add(s.hoist.mast);
        lines.seg(laid.truck, laid.deck, 0.04, rig.paint.running, 0.7);
      }
      const length = Math.hypot(
        laid.deck[0] - laid.truck[0],
        laid.deck[1] - laid.truck[1],
        laid.deck[2] - laid.truck[2],
      );
      const flags: FlagPiece[] = [];
      for (const f of laid.flags) {
        const b = builders.get(f.k);
        if (!b || b.triangles === 0) continue;
        const g = b.build();
        // The flag's own origin at its upper corner, so it can be drawn
        // smaller about it as it comes out over the rail.
        g.translate(-f.top[0], -f.top[1], -f.top[2]);
        const mesh = new Mesh(g, material);
        mesh.layers.enable(SHADOW_LAYER);
        mesh.visible = false;
        this.object.add(mesh);
        this.disposers.push(() => g.dispose());
        flags.push({ mesh, top: f.top, at: f.at, hoist: f.hoist });
      }
      if (!flags.length) continue;
      this.hoists.push({
        up: s.up,
        down: s.down,
        dir: laid.down,
        length,
        travel: hoistTravel(length, flags[0].at),
        flags,
      });
    }
    if (lines.segments > 0) {
      const g = lines.build();
      const mat = painting.lines(false);
      const mesh = new Mesh(g, mat);
      mesh.frustumCulled = false;
      mesh.renderOrder = 10;
      this.object.add(mesh);
      this.disposers.push(() => {
        g.dispose();
        mat.dispose();
      });
    }
  }

  /** The hoists at a fleet minute (after 11.40, with its fraction). */
  setMinute(minute: number): void {
    for (const h of this.hoists) {
      const up = hoistUp(h.up, h.down, minute);
      const off = (1 - up) * h.travel;
      for (const f of h.flags) {
        const shown = flagShown(h.length, f.at, f.hoist, off);
        f.mesh.visible = up > 0 && shown > 0.002;
        if (!f.mesh.visible) continue;
        f.mesh.position.set(
          f.top[0] + h.dir[0] * off,
          f.top[1] + h.dir[1] * off,
          f.top[2] + h.dir[2] * off,
        );
        f.mesh.scale.setScalar(shown);
      }
    }
  }

  dispose(): void {
    for (const d of this.disposers) d();
  }
}
