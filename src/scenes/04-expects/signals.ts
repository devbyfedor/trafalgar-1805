import {
  type Camera,
  CanvasTexture,
  Group,
  LinearFilter,
  LinearMipmapLinearFilter,
  Mesh,
  NoColorSpace,
  Vector3,
} from "three";
import type { V3 } from "@/scenes/03-fleets/look/math";
import { expectsClock } from "./beats";
import {
  AtlasBuilder,
  LineBuilder,
  type MeshBuilder,
  makeParts,
} from "./look/builders";
import type { Painting } from "./look/paint";
import { layHoist, signalPatchesSteps } from "./look/rig/flags";
import { makeRig } from "./look/rig/layout";
import { SHADOW_LAYER } from "./look/ship";
import {
  ENGLAND_EXPECTS,
  SIGNAL_PLAN,
  type SignalFlag,
  VICTORY_TYPE,
  type VictoryState,
} from "./look/victory";
import type { Steps } from "./slices";

/**
 * The Victory's signals by the minute (A3 part 2; docs/decisions.md, "Scene
 * 4, stage A: A3 part 2", "The signals"; remade in session 95, "Scene 4:
 * the flags of beats 1 and 2"): every hoist of her plan (`SIGNAL_PLAN`:
 * Popham's telegraph flag and the twelve hoists of "England expects", No.
 * 63, No. 269 with the pendants, No. 16) laid once at its masthead as A2
 * lays it, a mesh a flag, and set by the minute: a hoist runs up its
 * halyard from the rail, flies, and is hauled down, each flag coming out
 * over the rail as the halyard draws it up and going back the same way.
 *
 * **Each hoist flies until the next is run up** (the research: the
 * telegraph flag goes up first and stays; each hoist is kept up until it is
 * repeated; how long each flew was not found): at a change the old hoist
 * comes down its halyard while the new one goes up the mast's second
 * halyard beside it, so the masthead is never bare between two signals,
 * and no flag comes or goes in a frame. The telegraph flag and the
 * message's last hoist fly until No. 63 goes up; No. 63 until No. 269; No.
 * 269 and her own pendants until No. 16 (a liberty in the minutes,
 * `decisions.md`).
 *
 * **Laid out by the scroll** (`SIGNAL_SHOW`): each run up and each haul
 * down takes RUN screens of the scroll, so the eye can follow it at any
 * size (the scene's clock runs unevenly through beat 1: by the plan's own
 * half minutes the last four hoists of the message came 60 to 70 px of
 * scroll apart at 1280x720, and a hoist ran up in twelve seconds, some 20
 * to 50 px), and each hoist stands at the masthead at least STAND screens
 * before the next is run up. Its minutes are read off the scene's clock at
 * those screens, and the layer stays a pure function of the minute,
 * nothing allocated when it is set. Her own build carries no hoist
 * (`stage.ts`); this layer rides on her, in her ship space.
 *
 * **Slower than life, by the owner's choice** (his answer 4 of 6 December
 * 2026): a hoist ran up its halyard in some seconds; here each run takes a
 * quarter of a screen and each hoist stands a fifth of one or more, so the
 * eye follows every hoist (`decisions.md`, session 96).
 */

/**
 * A run up or a haul down, in screens of the scroll: half as long again as
 * session 95's 0.17 (the owner's answer 4: about a quarter of a screen),
 * some 184 px at 1280x720.
 */
export const RUN = 0.255;
/**
 * The least stand of a hoist at the masthead, screens (the owner's answer
 * 4: at least 0.2; `scripts/dev/expects-flags.mjs` measures it from the
 * first position at rest to the last, so up to two of its steps short of
 * the true stand: 0.225 passes it at steps of 0.01).
 */
export const STAND = 0.225;
/**
 * The twelve hoists of the message begin a run up this many screens apart
 * (a run up and a stand), the first at FIRST_HOIST (a little after 11.42),
 * the last a little after 11.48. FIRST_HOIST is set so that beat 1's still
 * (the middle of the `expects` caption's stretch, screen 6.075:
 * `layers/stills.ts`) falls where a hoist (the sixth) stands at the
 * masthead, between its run up and its haul down (the unit test holds it).
 */
const HOIST_EVERY = RUN + STAND;
const FIRST_HOIST = 3.31;
/**
 * Each mast's two signal halyards: how far forward of A2's place (19.4 m
 * abaft the main, 6 m abaft the mizzen) each comes down to the rail, m.
 * The main's two stand 6 m apart, so two hoists pass each other clear. The
 * mizzen's hoists run on its forward one alone, HALYARD_MIZZEN m forward:
 * on the after one, and abreast of the mast, a hoist passed behind the
 * White Ensign on its way up, seen from her quarter (found by
 * `scripts/dev/expects-flags.mjs`: the telegraph flag hidden over 14 px of
 * scroll at 1280x720).
 */
const HALYARD_MIZZEN = 12;
const HALYARDS = { main: [0, 6], mizzen: [0, HALYARD_MIZZEN] } as const;
/** A flag is drawn only above this far short of the halyard's end at the rail, m (behind the hammock nettings below it). */
const CLEAR = 1.6;

/** A hoist's times, fleet minutes after 11.40: it leaves the rail at `up`, is at the masthead from `upBy` to `down`, back at the rail by `downBy` (`down` infinite: it flies to the end). */
export interface HoistRun {
  up: number;
  upBy: number;
  down: number;
  downBy: number;
}

/** A hoist of the scene: which of the plan's, on which of its mast's two halyards, and the screens of the scroll where its run up and its haul down begin (each RUN long). */
export interface HoistShow {
  /** Its place in `SIGNAL_PLAN`. */
  plan: number;
  line: 0 | 1;
  up: number;
  /** Infinite: it flies to the end. */
  down: number;
}

/**
 * Her signals by the scroll, in `SIGNAL_PLAN`'s order. The chronology's
 * minutes stand at each run's middle or beginning (the unit test holds
 * each within a minute and a half of the plan's):
 * - the telegraph flag at the mizzen first, at the masthead as the first
 *   hoist of the message leaves the rail (11.42);
 * - the twelve hoists at the main, one every HOIST_EVERY screens, on the
 *   main's two halyards in turn, each hauled down as the next goes up;
 * - No. 63 up through 11.56, the message's last hoist and the telegraph
 *   flag coming down with it;
 * - No. 269 to the Téméraire up as No. 63 comes down, through noon, and
 *   the Victory's own pendants at the mizzen with it (the chronology:
 *   once it is answered, about 12.03; by then the camera is forward of
 *   her beam, her own sails before the mizzen's flags: run up then, the
 *   pendants showed through her rig for a frame at a time);
 * - No. 16 up through 12.07, No. 269 and the pendants coming down with it.
 * The mizzen's hoists run on its forward halyard (`HALYARDS`).
 */
export const SIGNAL_SHOW: readonly HoistShow[] = (() => {
  // The message's last hoist at the masthead by 8.845, standing 0.405
  // screens under the `confides` caption's coming in; No. 63 standing
  // STAND before No. 269 goes up; No. 16 in beat 2 (session 95's screen
  // moved with the beat, 7.83 + 3.4).
  const no63 = 9.25;
  const no269 = no63 + RUN + STAND;
  const no16 = 11.23;
  const message = ENGLAND_EXPECTS.map(
    (_, k): HoistShow => ({
      plan: 1 + k,
      line: (k % 2) as 0 | 1,
      up: FIRST_HOIST + HOIST_EVERY * k,
      down:
        k === ENGLAND_EXPECTS.length - 1
          ? no63
          : FIRST_HOIST + HOIST_EVERY * (k + 1),
    }),
  );
  const n = ENGLAND_EXPECTS.length;
  return [
    { plan: 0, line: 1, up: FIRST_HOIST - RUN, down: no63 },
    ...message,
    { plan: n + 1, line: 0, up: no63, down: no269 },
    { plan: n + 2, line: 1, up: no269, down: no16 },
    { plan: n + 3, line: 1, up: no269, down: no16 },
    { plan: n + 4, line: 0, up: no16, down: Number.POSITIVE_INFINITY },
  ];
})();

/** A show's times on the scene's clock. */
export function hoistRun(s: HoistShow): HoistRun {
  const ends = Number.isFinite(s.down);
  return {
    up: expectsClock(s.up),
    upBy: expectsClock(s.up + RUN),
    down: ends ? expectsClock(s.down) : Number.POSITIVE_INFINITY,
    downBy: ends ? expectsClock(s.down + RUN) : Number.POSITIVE_INFINITY,
  };
}

interface FlagPiece {
  /** For the checks: its mast, its hoist's place in the plan and its place in the hoist. */
  id: string;
  mesh: Mesh;
  /** Its upper corner at the masthead, ship space. */
  top: V3;
  /** That corner's distance down the halyard from the truck, and the flag's hoist, m. */
  at: number;
  hoist: number;
}

interface HoistPiece {
  run: HoistRun;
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
 * How far up its halyard a hoist stands at a fleet minute: 1 at the
 * masthead, 0 with its uppermost flag at the rail; it runs up from
 * `up` to `upBy` and is hauled down from `down` to `downBy` (never, for
 * a hoist that flies to the end). Continuous in the minute: no hoist jumps
 * (tests/unit/expects-scene.test.ts).
 */
export function hoistUp(r: HoistRun, minute: number): number {
  if (!(minute > r.up && minute < r.downBy)) return 0;
  const rise = smooth((minute - r.up) / (r.upBy - r.up));
  const fall = Number.isFinite(r.down)
    ? 1 - smooth((minute - r.down) / (r.downBy - r.down))
    : 1;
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
  /** The flags (the halyards stand in `object` beside it). */
  private readonly cloth = new Group();
  private readonly hoists: HoistPiece[] = [];
  private readonly disposers: (() => void)[] = [];

  /**
   * Lays her signals, in steps (`slices.ts`), once, before anything else
   * is asked of them. `state`: her state as she is built (her moment and
   * head lay the flags as her own).
   */
  *lay(painting: Painting, state: VictoryState, anisotropy = 8): Steps {
    const parts = makeParts();
    const rig = makeRig(parts, VICTORY_TYPE, state);
    const atlas = new AtlasBuilder(1024);
    const used: SignalFlag[] = SIGNAL_PLAN.flatMap((s) => s.hoist.flags);
    yield "signals: the rig";
    const places = yield* signalPatchesSteps(atlas, used);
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
    this.object.add(this.cloth);
    // Her halyards, two at the main and one at the mizzen, rove whether a
    // hoist flies or not.
    const lines = new LineBuilder();
    const rove = new Set<string>();
    // The flags' seeds run on from her colours', as `buildFlags` lays them.
    let seed = 0.37 + 1.93 * state.moment.flags.length;
    for (const show of SIGNAL_SHOW) {
      yield "signals: a hoist";
      const s = SIGNAL_PLAN[show.plan];
      const builders = new Map<number, MeshBuilder>();
      const laid = layHoist(
        rig,
        s.hoist,
        places,
        seed,
        (k) => {
          const b = makeParts().mapped;
          builders.set(k, b);
          return b;
        },
        s.hoist.mast === "mizzen"
          ? HALYARDS.mizzen[show.line]
          : HALYARDS.main[show.line],
      );
      if (!laid) continue;
      seed = laid.seed;
      const halyard = `${s.hoist.mast}-${show.line}`;
      if (!rove.has(halyard)) {
        rove.add(halyard);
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
        this.layersOf = mesh.layers.mask;
        mesh.visible = false;
        this.cloth.add(mesh);
        this.disposers.push(() => g.dispose());
        flags.push({
          id: `${s.hoist.mast}-${show.plan}-${f.k}`,
          mesh,
          top: f.top,
          at: f.at,
          hoist: f.hoist,
        });
      }
      if (!flags.length) continue;
      this.hoists.push({
        run: hoistRun(show),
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

  /** The minute last set. */
  private minute = 0;

  /** The hoists at a fleet minute (after 11.40, with its fraction). */
  setMinute(minute: number): void {
    this.minute = minute;
    for (const h of this.hoists) {
      const up = hoistUp(h.run, minute);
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

  /** For the checks (`scripts/dev/expects-flags.mjs`): the frame drawn without the flags ("all"), or without some of them (their ids), the halyards kept; null: all drawn. Read by the stage about its colour pass alone (the flags' shadows stay). */
  hidden: "all" | readonly string[] | null = null;

  /** For the stage's colour pass: hides what `hidden` names (true), or shows the flags as the minute has them again (false). */
  veil(on: boolean): void {
    const which = this.hidden;
    if (which === null) return;
    if (which === "all") {
      this.cloth.visible = !on;
      return;
    }
    for (const h of this.hoists)
      for (const f of h.flags)
        if (which.includes(f.id)) f.mesh.layers.mask = on ? 0 : this.layersOf;
  }

  /** A flag's layers as it is built (the frame's and the shadows'). */
  private layersOf = 0;

  /**
   * For the checks: every flag at the minute last set: how far up its hoist
   * stands (0 to 1), the part of it drawn over the rail (0 to 1), whether
   * it is drawn, and its cloth's box on the screen, CSS px (the view and
   * the world matrices as last drawn).
   */
  probe(
    camera: Camera,
    width: number,
    height: number,
  ): {
    id: string;
    up: number;
    shown: number;
    drawn: boolean;
    box: [number, number, number, number];
  }[] {
    const v = new Vector3();
    const out = [];
    for (const h of this.hoists) {
      const up = hoistUp(h.run, this.minute);
      const off = (1 - up) * h.travel;
      for (const f of h.flags) {
        const g = f.mesh.geometry;
        if (!g.boundingBox) g.computeBoundingBox();
        const bb = g.boundingBox;
        const box: [number, number, number, number] = [
          Number.POSITIVE_INFINITY,
          Number.POSITIVE_INFINITY,
          Number.NEGATIVE_INFINITY,
          Number.NEGATIVE_INFINITY,
        ];
        if (bb && f.mesh.visible) {
          f.mesh.updateWorldMatrix(true, false);
          for (let c = 0; c < 8; c++) {
            v.set(
              c & 1 ? bb.max.x : bb.min.x,
              c & 2 ? bb.max.y : bb.min.y,
              c & 4 ? bb.max.z : bb.min.z,
            )
              .applyMatrix4(f.mesh.matrixWorld)
              .project(camera);
            const x = (v.x * 0.5 + 0.5) * width;
            const y = (-v.y * 0.5 + 0.5) * height;
            box[0] = Math.min(box[0], x);
            box[1] = Math.min(box[1], y);
            box[2] = Math.max(box[2], x);
            box[3] = Math.max(box[3], y);
          }
        }
        out.push({
          id: f.id,
          up,
          shown: up > 0 ? flagShown(h.length, f.at, f.hoist, off) : 0,
          drawn: f.mesh.visible,
          box,
        });
      }
    }
    return out;
  }

  dispose(): void {
    for (const d of this.disposers) d();
  }
}
