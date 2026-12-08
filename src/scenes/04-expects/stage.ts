import {
  type CanvasTexture,
  type DepthTexture,
  Group,
  LinearSRGBColorSpace,
  Matrix4,
  Mesh,
  type Object3D,
  PerspectiveCamera,
  Scene,
  type ShaderMaterial,
  Vector3,
  WebGLRenderer,
  WebGLRenderTarget,
} from "three";
import { shipLook } from "@/scenes/03-fleets/look/catalog";
import type { V3 } from "@/scenes/03-fleets/look/math";
import type { LookType } from "@/scenes/03-fleets/look/types";
import { VictoryBoats } from "./boats";
import {
  END_MINUTE,
  leeStopsSteps,
  type ShipAt,
  shipsAt,
  sunAt,
  victoryAt,
} from "./look/chrono";
import { DrawnBoards } from "./look/drawn/Boards";
import { DrawnPainter } from "./look/drawn/painter";
import type { DrawnReply } from "./look/drawn/protocol";
import { farRequest } from "./look/far";
import { BANK_COVERS } from "./look/fire/broadside";
import {
  fireShipLayersSteps,
  fireShips,
  fireSmokeSteps,
  fireSplashesSteps,
} from "./look/fire/plan";
import { NoonSmoke } from "./look/fire/Smoke";
import { NoonSplashes } from "./look/fire/Splashes";
import type { FireLayer } from "./look/fire/types";
import { pxPerMetre } from "./look/frames";
import { nearStateAt } from "./look/near";
import { type Depth, NOON, Painting, type ShadowUniforms } from "./look/paint";
import { NoonSea, type SeaShip } from "./look/sea/NoonSea";
import { NoonSky } from "./look/sea/NoonSky";
import { type BuiltShip, buildShipSteps, buildVictorySteps } from "./look/ship";
import { bearingDir, shipYaw } from "./look/space";
import { NEAR_RANGE, type ShadowSlot, shadowSlot } from "./look/stage";
import { VICTORY_TYPE, victoryStateAt } from "./look/victory";
import {
  aboutFrame,
  formOf,
  layView,
  mayHoldMap,
  type NearSpan,
  type NearSwap,
  nearSpansSteps,
  wantsMap,
} from "./nearSwap";
import { VictorySignals } from "./signals";
import { inSlices, type SliceLog, type Steps } from "./slices";

/**
 * Scene 4's stage on the site (A3 part 1; docs/decisions.md, "Scene 4,
 * stage A: A3 part 1", "The stage"): the look of A2 (`look/`), the painting
 * the owner approved, put together for a camera that moves and a fleet
 * minute that runs with the scroll. Where A2's sample stage (`look/stage.ts`)
 * is made for one frame at one minute, this one is made once and set every
 * frame: the Victory at the world's origin, turned to her head at the
 * minute; the ships that come within `NEAR_RANGE` of her at any minute of
 * the scene built once as geometry and shown from a screen where they are
 * out of the frame, at or before they come within it (`nearSwap.ts`, A3
 * part 3), a drawing before it;
 * every other ship a worker's drawing for the eye, moved on the water by
 * her way between two drawings; the sea's marks, the sun, the smoke, the
 * shot's splashes and her damage at the minute. One position of the scroll,
 * one frame: everything the story shows is a function of the minute and
 * the camera, the idle life (the swell, the ships' heave) of the idle clock.
 *
 * Roughed in (A3 part 1, the owner's order): the Victory is built once in
 * one state, her signals and her sea boats riding on her by the minute
 * (`signals.ts`, `boats.ts`, A3 part 2; the second jack's minute and her
 * larboard lids wait for the second version, `backlog.md`); a near ship is
 * built once, in her state
 * at the middle of her time near (until A3 part 3 she changed from a
 * drawing to geometry in one frame where she crossed `NEAR_RANGE`, in the
 * frame for the Héros); the far drawings follow the
 * eye a second or so behind on a moving camera. Nothing here is timed.
 */

/** The cast shadows' near maps: at most this many ships besides the Victory (`nearSwap.ts`, `wantsMap`: within its SHADOW_NEAR of the eye, or in the frame). */
const NEAR_MAPS = 2;
/** The far ships drawn at all: within this range of the eye, m. */
const FAR_REACH = 11000;
/** The slot whose map is made in each frame of a round: the Victory's every other frame, each near ship's every fourth. */
const SHADOW_TURNS = [0, 1, 0, 2] as const;
/** In the scene's last minute, the bank of smoke closing over the ships, a map is made every other frame only. */
const SHADOW_SPARE_FROM = END_MINUTE - 1;

/** The far drawings are made this many times larger than shown. */
const FAR_OVER = 2;
/** A far drawing is made again when the eye has moved this far (m) or turned this much (°), the frame's size changed, or the minute moved this much. */
const FAR_MOVE = 25;
const FAR_TURN = 10;
const FAR_MINUTE = 1;
/** A far drawings' set is sent to the GPU this many bytes a frame (`DrawnBoards.advance`; session 101): some 60 MB for beat 2's and 3's long lens, half a second. */
const FAR_FRAME_BYTES = 2 << 20;

/** The layer of the lens that sees one part at a time as its buffers are sent ahead (`sendAhead`). */
const SEND_LAYER = 31;

/** How long the stage waits for its programs' links before it is ready, ms (`compilePrograms`). */
const LINK_WAIT = 20000;

/** A program of three.js's as it is (its types leave out `isReady`). */
interface Linked {
  isReady(): boolean;
  getUniforms(): unknown;
  getAttributes(): unknown;
}

/** The minute at which the Victory is built (12.10: the second jack up, the boats towed); her signals and her boats ride on her by the minute (`signals.ts`, `boats.ts`). */
const VICTORY_BUILD_MINUTE = 30;

/** A view of the scene: the eye in the world, the bearing it looks along, its pitch, the frame's height as an angle and where the horizon's level lies in it. */
export interface StageView {
  eye: [number, number, number];
  /** True bearing of the line of sight, degrees. */
  look: number;
  /** Degrees up (+) or down (−); 0 for the painting's level camera. */
  pitch: number;
  vfov: number;
  /** The frame shifted so that the eye's level lies here (0 the top, 0.5 the middle: no shift). */
  horizon: number;
}

interface NearShip {
  id: string;
  type: LookType;
  built: BuiltShip;
  yaw: Group;
  motion: Group;
  phase: number;
  shadow: ShadowUniforms;
  truck: number;
  /** Her waterline's length and her trucks' height (`nearSwap.ts`, `inFrame`). */
  form: { length: number; truck: number };
  /** Where she is at the minute shown. */
  now: ShipAt | null;
  /** Where she is at the minute shown if she is geometry at the screen shown (null: a drawing, or not in the chronology). */
  at: ShipAt | null;
  /** The screens where she is geometry (`nearSwap.ts`); null until the director sets them: by her range then. */
  swap: NearSwap | null;
}

interface FarLaid {
  id: string;
  /** Where she stood when her drawing was asked for. */
  x: number;
  z: number;
}

export class ExpectsStage {
  readonly renderer: WebGLRenderer;
  readonly scene = new Scene();
  readonly camera = new PerspectiveCamera(40, 16 / 9, 2, 60000);
  readonly painting: Painting;
  private sky: NoonSky | null = null;
  private sea: NoonSea | null = null;
  private victory: BuiltShip | null = null;
  private signals: VictorySignals | null = null;
  private boats: VictoryBoats | null = null;
  private readonly yaw = new Group();
  private readonly motion = new Group();
  private truck = 60;
  private readonly near: NearShip[] = [];
  /** Their spans of time near her (`nearSwap.ts`). */
  private readonly built: NearSpan[] = [];
  private readonly fire: FireLayer[] = [];
  /** Each slot's map as it was made: world to its clip space then, its ship's own frame then, and the ship it was made about (`castShadows`). */
  private readonly slotMade: Matrix4[] = [];
  private readonly slotFrame: Matrix4[] = [];
  private readonly slotHeld: (Object3D | null)[] = [];
  private shadowTurn = 0;
  private boards: DrawnBoards | null = null;
  private painter: DrawnPainter | null = null;
  private readonly slots: ShadowSlot[] = [];
  private slotOf: (NearShip | null)[] = [];
  private depthPass: ShaderMaterial | null = null;
  private width = 1;
  private height = 1;
  private dpr = 1;
  private disposed = false;
  /** Made whole by `prepare`. */
  ready = false;

  // The minute and the screen shown and what was set for them.
  private minute = Number.NaN;
  private screens = Number.NaN;
  private heading = 0;
  private knots = 1.5;
  private ships: ShipAt[] = [];
  private sunKey = Number.NaN;
  private readonly seaShips: SeaShip[] = [];
  private readonly seaPool: SeaShip[] = [];
  private readonly seaShadows: SeaShip["shadow"][] = [];
  /** The sea's marks to be laid anew (the minute or the near maps changed). */
  private marksDirty = true;
  private readonly eye = new Vector3();
  private lookNow = 0;
  // The far drawings: the set laid, the set being sent to the GPU, the set
  // asked for, and when.
  private farLaid: FarLaid[] = [];
  private farComing: FarLaid[] | null = null;
  private readonly farOffsets = new Float32Array(256);
  private farBusy = false;
  private readonly farFor = [Number.NaN, 0, 0, 0, 0, 0, 0];

  constructor(
    canvas: HTMLCanvasElement,
    readonly depth: Depth = 2,
  ) {
    const renderer = new WebGLRenderer({
      canvas,
      antialias: true,
      alpha: false,
      stencil: false,
      powerPreference: "high-performance",
    });
    // The painting writes sRGB itself (`look/paint.ts`).
    renderer.outputColorSpace = LinearSRGBColorSpace;
    renderer.setClearColor(0x93a4b4, 1);
    renderer.info.autoReset = false;
    // As the chart's (`Chart.create`): reading each program's logs is three
    // round trips to the GPU's process a program (one of 28 ms under a
    // scroll, session 103).
    renderer.debug.checkShaderErrors = process.env.NODE_ENV !== "production";
    this.renderer = renderer;
    const sun = sunAt(0);
    this.painting = new Painting(
      { ...NOON, sunAzimuth: sun.azimuth, sunElevation: sun.elevation },
      depth,
    );
    this.yaw.add(this.motion);
    this.scene.add(this.yaw);
  }

  /**
   * Makes everything the scene shows, in slices of a few milliseconds in
   * the browser's idle moments (`slices.ts`; session 103, the brief's
   * `<technology>`): the sky and the sea, the Victory, each ship that
   * comes near her, the fire, the programs, and what the first frame would
   * send to the GPU. A reader scrolling scene 3 meanwhile loses no frame to
   * it. `log` takes the record of the slices (for the checks); `after`
   * is the director's own steps, run once the ships are made and before
   * the GPU is given anything (the near ships' changes, `nearSwap.ts`).
   */
  async prepare(
    signal?: AbortSignal,
    log?: SliceLog,
    after?: () => Steps,
  ): Promise<void> {
    await inSlices(
      this.make(after),
      () => !signal?.aborted && !this.disposed,
      log,
    );
    this.ready = true;
  }

  /** The making, in steps (`prepare`). */
  private *make(after?: () => Steps): Steps {
    // The chronology's one scan, which its first question would make whole.
    yield* leeStopsSteps();
    const painting = this.painting;
    this.sky = new NoonSky(painting);
    yield "the sky";
    this.sea = new NoonSea(painting);
    // The frame's order (session 98, for its cost; the picture is the same
    // to the sample, each layer opaque and tested by depth): the smoke
    // first, then the ships, then the sea and the sky where nothing nearer
    // stands. What the smoke hides is not painted under it (at the first
    // broadside's end, the whole frame), nor the sea and the sky under the
    // ships.
    this.sea.object.renderOrder = 15;
    this.sky.behind(16);
    this.scene.add(this.sky.object, this.sea.object);
    yield "the sea";
    const anisotropy = this.renderer.capabilities.getMaxAnisotropy();
    const her = victoryAt(VICTORY_BUILD_MINUTE);
    const built = victoryStateAt(VICTORY_BUILD_MINUTE, her.heading);
    yield "her state";
    this.victory = yield* buildVictorySteps(
      painting,
      { ...built, hoists: [], seaBoats: "apart", damage: true },
      anisotropy,
    );
    // Her signals by the minute, in her ship space (A3 part 2).
    this.signals = new VictorySignals();
    yield* this.signals.lay(painting, built, anisotropy);
    this.victory.object.add(this.signals.object);
    yield "her signals";
    // Her sea boats by the minute: in the davits, then towed (A3 part 2).
    this.boats = new VictoryBoats(painting, built);
    this.victory.object.add(this.boats.object);
    yield "her boats";
    const spec = VICTORY_TYPE.spec;
    this.truck = Math.max(...spec.rig.masts.map((m) => m.truckY));
    this.victory.object.position.set(-spec.hull.waterlineLength / 2, 0, 0);
    this.motion.add(this.victory.object);

    // The ships that come within NEAR_RANGE of her at any minute, each
    // built once in her state at the middle of her time near.
    const spans = yield* nearSpansSteps();
    yield "the near spans";
    for (const span of spans) {
      const { id, from, to } = span;
      const m = (from + to) / 2;
      const at = shipsAt(m).find((s) => s.id === id);
      const look = shipLook(id);
      const state = at ? nearStateAt(at, m) : null;
      if (!at || !look || !state) continue;
      this.built.push(span);
      yield "a near ship's state";
      const built = yield* buildShipSteps(
        painting,
        look.type,
        state,
        anisotropy,
        {
          detail: "full",
          atlas: look.side === "allied" ? 512 : 1024,
        },
      );
      built.object.position.set(-look.type.spec.hull.waterlineLength / 2, 0, 0);
      const shadow = painting.shadowUniforms();
      Painting.layShadow(built.object, shadow);
      const motion = new Group();
      motion.add(built.object);
      const yaw = new Group();
      yaw.add(motion);
      yaw.visible = false;
      this.scene.add(yaw);
      let h = 0;
      for (const c of id) h = (h * 31 + c.charCodeAt(0)) % 997;
      this.near.push({
        id,
        type: look.type,
        built,
        yaw,
        motion,
        phase: h / 997,
        shadow,
        truck: Math.max(...look.type.spec.rig.masts.map((x) => x.truckY)),
        form: formOf(look.type),
        now: null,
        at: null,
        swap: null,
      });
      yield "a near ship laid";
    }

    // The sun's maps: the Victory's (the painting's own uniforms, which the
    // sea reads too) and NEAR_MAPS for the near ships that ask for one.
    if (this.depth === 2) {
      const pass = painting.depthPass();
      pass.polygonOffset = true;
      pass.polygonOffsetFactor = 1.5;
      pass.polygonOffsetUnits = 2;
      this.depthPass = pass;
      this.slots.push(
        shadowSlot(
          "victory",
          [0, this.truck * 0.45, 0],
          2048,
          painting.uniforms,
        ),
      );
      for (let i = 0; i < NEAR_MAPS; i++)
        this.slots.push(
          shadowSlot(`near-${i}`, [0, 0, 0], 2048, painting.shadowUniforms()),
        );
      this.slotOf = this.slots.map(() => null);
      for (let i = 0; i < this.slots.length; i++) {
        this.slotMade.push(new Matrix4());
        this.slotFrame.push(new Matrix4());
        this.slotHeld.push(null);
      }
    }

    yield "the sun's maps";
    // The far ships' drawings, and the fire over everything.
    this.boards = new DrawnBoards(painting);
    this.scene.add(this.boards.object);
    yield "the boards";
    const sea = this.sea;
    const context = {
      painting,
      heightAt: (x: number, z: number, time: number) =>
        sea.heightAt(x, z, time),
    };
    const splashes = yield* fireSplashesSteps();
    yield "the splashes' plan";
    this.fire.push(new NoonSplashes(context, splashes));
    yield "the splashes";
    const smokePlan = yield* fireSmokeSteps();
    yield "the smoke's plan";
    const smoke = new NoonSmoke(context, smokePlan);
    smoke.object.renderOrder = 5;
    this.fire.push(smoke);
    for (const layer of this.fire) this.scene.add(layer.object);
    yield "the smoke";
    // The layers laid on the ships themselves, each in its ship's own space
    // (`look/fire/plan.ts`): her parted ropes, the splinters over her
    // bulwarks, the Bucentaure's stern breaking.
    this.scene.updateMatrixWorld(true);
    yield "the world's matrices";
    this.fire.push(
      ...(yield* fireShipLayersSteps(
        context,
        fireShips(
          { object: this.victory.object, type: VICTORY_TYPE },
          this.near.map((n) => ({
            id: n.id,
            object: n.built.object,
            type: n.type,
          })),
        ),
      )),
    );
    yield "the fire on the ships";
    if (after) yield* after();
    yield* this.compilePrograms();
    yield* this.sendAhead();
  }

  /**
   * What the first frame would send to the GPU, sent ahead a piece a frame
   * (session 103), once every program is made: each ship's atlas, and each
   * part's buffers, by drawing that part alone, wherever it stands and
   * shown or not, into a target of a few pixels. The first frame then finds
   * everything in place (it was one task of 50 to 250 ms, the stage's
   * heaviest, where the reader was).
   */
  private *sendAhead(): Steps {
    const renderer = this.renderer;
    const leaves: Mesh[] = [];
    this.scene.traverse((o) => {
      const m = o as Mesh;
      if (m.isMesh && m.geometry && m.material) leaves.push(m);
    });
    yield "the parts listed";
    const sent = new Set<CanvasTexture>();
    for (const leaf of leaves) {
      const uniforms = (leaf.material as ShaderMaterial).uniforms;
      if (!uniforms) continue;
      for (const key in uniforms) {
        const t = uniforms[key]?.value as CanvasTexture | null | undefined;
        if (!t?.isCanvasTexture || sent.has(t)) continue;
        sent.add(t);
        renderer.initTexture(t);
        yield "~~an atlas sent";
      }
    }
    const tiny = new WebGLRenderTarget(4, 4);
    const lens = new PerspectiveCamera(40, 1, 2, 60000);
    lens.layers.set(SEND_LAYER);
    const shown: Object3D[] = [];
    for (const leaf of leaves) {
      // Seen by this lens alone, wherever it is and whatever hides it.
      shown.length = 0;
      for (let p: Object3D | null = leaf; p; p = p.parent)
        if (!p.visible) {
          shown.push(p);
          p.visible = true;
        }
      const mask = leaf.layers.mask;
      const culled = leaf.frustumCulled;
      leaf.layers.enable(SEND_LAYER);
      leaf.frustumCulled = false;
      renderer.setRenderTarget(tiny);
      renderer.render(this.scene, lens);
      renderer.setRenderTarget(null);
      leaf.layers.mask = mask;
      leaf.frustumCulled = culled;
      for (const p of shown) p.visible = false;
      yield "~~a part sent";
    }
    tiny.dispose();
  }

  /**
   * Every program the stage draws with, compiled, linked and read before
   * the stage is ready (session 101, the owner's order of 8 December 2026).
   * three.js makes a program where its material is first drawn and reads
   * it at once, and the read waits for the GPU's compile: on a reader's
   * first pass that held the main thread 225 ms at the first gun (screen
   * 10.97, beat 2's fire), 36 ms as the painting comes in (the far
   * drawings) and 30 ms at 15.1. Here each of the scene's parts is compiled
   * in turn between the browser's idle moments (three's `compile`: every
   * material of the part, shown or not), the links are waited for without
   * blocking (KHR_parallel_shader_compile, as three's `compileAsync`), and
   * each program is read (its uniforms and attributes: three's first use)
   * a few at a time. The shadow maps' pass, one material over every part
   * (`castShadows`), is made with the first frame, drawn unseen
   * (Scene04Expects.tsx).
   */
  private *compilePrograms(): Steps {
    const renderer = this.renderer;
    const gl = renderer.getContext();
    for (const part of [...this.scene.children]) {
      renderer.compile(part, this.camera, this.scene);
      // Sent now: the stage draws nothing yet, and nothing else would send
      // its context's commands to the GPU's process (the links wait for it).
      gl.flush();
      yield "~a part's programs";
    }
    // The sun's maps' pass: one material over every part that casts a
    // shadow (`castShadows`), so its program for each of them, asked for
    // as that pass will ask (session 103; it was compiled, and waited for,
    // within the first frame).
    const pass = this.depthPass;
    if (pass && this.slots.length) {
      for (const slot of this.slots) {
        renderer.initRenderTarget(slot.target);
        yield "~~a sun's map's target";
      }
      const slot = this.slots[0];
      const proxy = new Mesh(undefined, pass);
      const casters: Mesh[] = [];
      this.scene.traverse((o) => {
        const m = o as Mesh;
        if (m.isMesh && m.geometry && m.layers.test(slot.camera.layers))
          casters.push(m);
      });
      for (const m of casters) {
        proxy.geometry = m.geometry;
        renderer.setRenderTarget(slot.target);
        renderer.compile(proxy, slot.camera, this.scene);
        renderer.setRenderTarget(null);
        yield "the maps' pass for a part";
      }
      gl.flush();
      yield "~the maps' pass";
    }
    const programs = (renderer.info.programs ?? []) as unknown as Linked[];
    // The links, without blocking (at most LINK_WAIT ms: a program still
    // being linked then is waited for where it is first read).
    const t0 = performance.now();
    while (
      programs.some((p) => !p.isReady()) &&
      performance.now() - t0 < LINK_WAIT
    ) {
      gl.flush();
      yield "~~the links";
    }
    for (let i = 0; i < programs.length; i++) {
      programs[i].getUniforms();
      programs[i].getAttributes();
      yield "a program read";
    }
  }

  /** The canvas's width over its height. */
  get aspect(): number {
    return this.width / this.height;
  }

  /** The canvas's size, CSS px, and the device's pixel ratio. */
  resize(cssWidth: number, cssHeight: number, dpr: number): void {
    // In one step, as the chart's (`Chart.applyQuality`): three's
    // setPixelRatio sets the canvas's size and setSize sets it again, and
    // each change makes the multisampled buffer anew. The page makes the
    // canvas at this size to begin with (`context.ts`), so the
    // first call changes nothing of the buffer.
    this.renderer.setDrawingBufferSize(cssWidth, cssHeight, dpr);
    this.dpr = dpr;
    this.width = Math.round(cssWidth * dpr);
    this.height = Math.round(cssHeight * dpr);
    this.painting.setViewport(this.width, this.height, 1);
  }

  /** The fleet minute shown (after 11.40): her head, the ships' places, the sun, the fire. */
  setMinute(minute: number): void {
    if (minute === this.minute) return;
    this.minute = minute;
    const her = victoryAt(minute);
    this.heading = her.heading;
    this.knots = her.knots;
    this.yaw.rotation.y = shipYaw(her.heading);
    // The sun, by tenths of a degree, set at the tenths themselves (each
    // setting makes the light anew; set at the minute's own value, the
    // light within a tenth was the first minute's of it that the scroll
    // came to, and a frame depended on the way it was come to).
    const sun = sunAt(minute);
    const az = Math.round(sun.azimuth * 10);
    const el = Math.round(sun.elevation * 10);
    const key = az * 1000 + el;
    if (key !== this.sunKey) {
      this.sunKey = key;
      this.painting.setLight({
        ...NOON,
        sunAzimuth: az / 10,
        sunElevation: el / 10,
      });
    }
    this.ships = shipsAt(minute);
    for (const n of this.near)
      n.now = this.ships.find((s) => s.id === n.id) ?? null;
    this.layNear();
    this.victory?.setMinute?.(minute);
    this.signals?.setMinute(minute);
    this.boats?.setMinute(minute);
    for (const layer of this.fire) layer.set(minute);
    this.marksDirty = true;
  }

  /**
   * The screen of the scroll shown (after `setMinute`): which near ships
   * are geometry now (`nearSwap.ts`).
   */
  setScreen(screens: number): void {
    if (screens === this.screens) return;
    this.screens = screens;
    this.layNear();
  }

  /**
   * The screens where each near ship is geometry, for the window's aspect
   * (the director's, from the scene's camera and clock: `nearSwap.ts`).
   */
  setSwaps(swaps: readonly NearSwap[]): void {
    for (const n of this.near)
      n.swap = swaps.find((s) => s.id === n.id) ?? null;
    // The far drawings asked anew: which near ships a set must hold follows
    // the swaps (a window's width changed alone keeps the grid's cell).
    this.farFor[0] = Number.NaN;
    this.layNear();
  }

  /** For the checks (`scripts/dev/expects-swap.mjs`): one near ship shown as geometry or as her drawing whatever the screen, to see what her change would look like here; null: none. */
  private probe: { id: string; geometry: boolean } | null = null;

  /** For the checks: sets the probe (above) and lays the near ships anew. */
  probeNear(id: string | null, geometry = true): void {
    this.probe = id ? { id, geometry } : null;
    this.layNear();
  }

  /** The near ships' spans of time near her, as built (for the director's `nearSwaps`). */
  get spans(): readonly NearSpan[] {
    return this.built;
  }

  /**
   * Each near ship shown as geometry, or left to her drawing, at the minute
   * and the screen shown: geometry within her swap's screens (by her range
   * until the director has set them). The sea's marks laid anew on a change.
   */
  private layNear(): void {
    const s = this.screens;
    const probe = this.probe;
    for (const n of this.near) {
      const now = n.now;
      const geometry =
        !!now &&
        (probe?.id === n.id
          ? probe.geometry
          : n.swap
            ? s >= n.swap.fromScreen && s <= n.swap.toScreen
            : now.range < NEAR_RANGE);
      const at = geometry ? now : null;
      if (at !== n.at) this.marksDirty = true;
      n.at = at;
      n.yaw.visible = !!at;
      if (at) {
        n.yaw.position.set(at.x, 0, at.z);
        n.yaw.rotation.y = shipYaw(at.heading);
      }
    }
  }

  /**
   * Whether a near ship is a drawing at some frame whose minute rounds to
   * `minute` (a far drawings' set is asked for the grid's whole minute: a
   * set without her where she is still a drawing would leave her out of
   * sight). By her range at that minute until the swaps are set.
   */
  private drawnNear(id: string, at: ShipAt, minute: number): boolean {
    const n = this.near.find((x) => x.id === id);
    if (!n) return true;
    const w = n.swap;
    if (!w) return at.range >= NEAR_RANGE;
    const half = FAR_MINUTE / 2 + 1e-9;
    return (
      (w.fromScreen > 0 && minute <= w.fromMinute + half) ||
      (Number.isFinite(w.toScreen) && minute >= w.toMinute - half)
    );
  }

  /** Lays the camera on a view. */
  setView(v: StageView): void {
    layView(this.camera, v, this.width / this.height);
    this.eye.set(v.eye[0], v.eye[1], v.eye[2]);
    this.lookNow = v.look;
  }

  /** Draws the frame at `time` seconds of the idle clock (`setMinute` and `setView` first). */
  render(time: number): void {
    if (!this.ready || !this.sea || !this.sky) return;
    const sea = this.sea;
    this.painting.setTime(time);
    // Her idle life on the swell: a slow heave, a little roll and pitch.
    this.motion.position.y = sea.heightAt(0, 0, time) * 0.6;
    this.motion.rotation.x = 0.016 * Math.sin(time * 0.52 + 0.4);
    this.motion.rotation.z = 0.006 * Math.sin(time * 0.41 + 1.3);
    for (const n of this.near) {
      if (!n.at) continue;
      const p = n.phase * 2 * Math.PI;
      const roll = n.at.side === "allied" ? 0.028 : 0.016;
      n.motion.position.y = sea.heightAt(n.at.x, n.at.z, time) * 0.6;
      n.motion.rotation.x = roll * Math.sin(time * 0.5 + p);
      n.motion.rotation.z = 0.006 * Math.sin(time * 0.43 + p * 1.7);
    }
    this.assignMaps();
    this.drawFar();
    this.sky.update(time, this.camera);
    for (const layer of this.fire) layer.update(time, this.camera);
    this.renderer.info.reset();
    // Every near ship stands in the sun's maps; in the frame itself one
    // that stands neither near the eye nor in or about the frame is not
    // drawn (session 98; the maps' own rule, `wantsMap`: the frame and
    // half as much again; her hull's and her rigging's vertices were
    // worked every frame wherever she stood). One that can hold no map is
    // drawn only in or about the frame, however near the eye (session 99).
    for (const n of this.near) n.yaw.visible = !!n.at;
    this.castShadows();
    for (const n of this.near)
      if (
        n.at &&
        !(mayHoldMap(n.id)
          ? wantsMap(this.camera, this.eye, n.at, n.form)
          : aboutFrame(this.camera, n.at, n.form))
      )
        n.yaw.visible = false;
    // After the maps (the sea takes a copy of each one's matrix as they
    // are laid), and before the sea's own frame (it culls the far ships'
    // marks by the list).
    this.layShips();
    sea.syncMaps();
    sea.update(time, this.camera);
    // For the checks: the frame without her signal flags, or without one.
    this.signals?.veil(true);
    const boards = this.boards?.object;
    const shown = boards?.visible ?? false;
    // Behind the bank of smoke that closes the frame at the scene's end
    // (session 99, the owner's order of 7 December 2026): a ship the bank
    // has wholly covered, and the far drawings once it has covered them,
    // are not drawn in the frame itself (`BANK_COVERS`); her shadow maps,
    // cast above, and her marks on the water stay, so the frame is the
    // same to the pixel (hidden, her hull's and rig's vertices still cost
    // some 4 ms of it on the owner's GPU). Of the Victory her sails stay:
    // their shot holes' rims leave faint traces through the bank's depth
    // (13 levels of 255 at most), which would go with them.
    const her = this.victory;
    const herKids = this.herKids;
    const herOut = !!her && !this.hideShips && this.covered("victory");
    if (her && herOut) {
      const kids = her.object.children;
      herKids.length = kids.length;
      for (let i = 0; i < kids.length; i++) {
        herKids[i] = kids[i].visible;
        if (kids[i] !== her.cloth) kids[i].visible = false;
      }
    }
    for (const n of this.near)
      if (n.yaw.visible && this.covered(n.id)) n.yaw.visible = false;
    if (boards && this.covered("far")) boards.visible = false;
    // For the checks: the same frame without the ships (their shadows, cast
    // above, and their marks on the water kept), so that the difference of
    // two frames is their silhouettes as drawn.
    if (this.hideShips) {
      if (her) her.object.visible = false;
      for (const n of this.near) n.yaw.visible = false;
      if (boards) boards.visible = false;
    }
    this.renderer.render(this.scene, this.camera);
    if (her) her.object.visible = true;
    if (her && herOut) {
      const kids = her.object.children;
      for (let i = 0; i < kids.length; i++) kids[i].visible = herKids[i];
    }
    if (boards) boards.visible = shown;
    this.signals?.veil(false);
  }

  /** Her children's own visibility while the bank covers her (`render`; kept, not made a frame). */
  private readonly herKids: boolean[] = [];

  /**
   * Whether a ship ("victory", a near ship's id, or "far" for the far
   * drawings) is left out of the frame itself: the bank has covered her
   * (`BANK_COVERS`, from its minute), or the checks leave her out.
   */
  private covered(id: string): boolean {
    if (this.leaveOut?.has(id)) return true;
    if (!this.bankHides) return false;
    const from = BANK_COVERS[id];
    return from !== undefined && this.minute >= from;
  }

  /** For the checks (`expects-check.mjs text`): draw the frames without the ships. */
  hideShips = false;
  /** For the checks: false draws the ships behind the bank at the scene's end too (`BANK_COVERS`). */
  bankHides = true;
  /** For the checks: these ships left out of the frame itself ("victory", a near ship's id, "far"), their shadow maps and marks kept; null: none. */
  leaveOut: ReadonlySet<string> | null = null;

  /** For the checks (`scripts/dev/expects-flags.mjs`): draw the frames without her signal flags ("all"), without some (their ids), or with all (null); their shadows stay. */
  hideFlags(which: "all" | readonly string[] | null): void {
    if (this.signals) this.signals.hidden = which;
  }

  /** For the checks: each of her signal flags as last drawn (`VictorySignals.probe`), its box in CSS px. */
  flags(): ReturnType<VictorySignals["probe"]> {
    return (
      this.signals?.probe(
        this.camera,
        this.width / this.dpr,
        this.height / this.dpr,
      ) ?? []
    );
  }

  /**
   * The near maps to the near ships shown as geometry that ask for one
   * (`nearSwap.ts`, `wantsMap`: within SHADOW_NEAR of the eye, or in the
   * frame), in the order of their time near (`this.near`'s: the Téméraire,
   * then the allied ships as they come within 300 m), so that no ship gains
   * or loses her shadows while she shows (A3 part 3; till then the maps
   * went to the nearest the eye, and changed hands between two ships in the
   * frame). A function of the minute, the screen and the view; the sea's
   * marks laid anew if they changed. Nothing is allocated.
   */
  private assignMaps(): void {
    if (this.slots.length < 2) return;
    let k = 1;
    for (const n of this.near) {
      if (k >= this.slots.length) break;
      if (
        !n.at ||
        !mayHoldMap(n.id) ||
        !wantsMap(this.camera, this.eye, n.at, n.form)
      )
        continue;
      if (this.slotOf[k] !== n) this.marksDirty = true;
      this.slotOf[k] = n;
      const c = this.slots[k].centre as [number, number, number];
      c[0] = n.at.x;
      c[1] = n.truck * 0.45;
      c[2] = n.at.z;
      k++;
    }
    for (; k < this.slots.length; k++) {
      if (this.slotOf[k] !== null) this.marksDirty = true;
      this.slotOf[k] = null;
    }
    for (const n of this.near)
      if (!this.slotOf.includes(n))
        this.painting.setShadow(null, null, undefined, 2048, n.shadow);
  }

  /** A ship's marks on the water from the pool, the `k`-th of the frame. */
  private seaShip(k: number): SeaShip {
    let s = this.seaPool[k];
    if (!s) {
      s = { x: 0, z: 0, heading: 0, knots: 0, type: VICTORY_TYPE };
      this.seaPool[k] = s;
    }
    return s;
  }

  /** A slot's map as the sea reads it (made once a slot). */
  private seaShadow(i: number): SeaShip["shadow"] {
    if (i < 0 || i >= this.slots.length) return null;
    let m = this.seaShadows[i];
    if (!m) {
      const slot = this.slots[i];
      m = {
        depth: slot.target.depthTexture as DepthTexture,
        matrix: slot.matrix,
        texel: 1 / slot.size,
      };
      this.seaShadows[i] = m;
    }
    return m;
  }

  /**
   * Every ship's marks on the water at the minute: hers, the near ones', the
   * far ones'; laid when the minute or the near maps have changed, from a
   * pool (nothing allocated once the pool is full).
   */
  private layShips(): void {
    const sea = this.sea;
    if (!sea || !this.marksDirty) return;
    this.marksDirty = false;
    const list = this.seaShips;
    let k = 0;
    const her = this.seaShip(k);
    her.x = 0;
    her.z = 0;
    her.heading = this.heading;
    her.knots = this.knots;
    her.type = VICTORY_TYPE;
    her.near = true;
    her.shadow = this.seaShadow(0);
    list[k++] = her;
    for (const n of this.near) {
      if (!n.at) continue;
      const s = this.seaShip(k);
      s.x = n.at.x;
      s.z = n.at.z;
      s.heading = n.at.heading;
      s.knots = n.at.knots;
      s.type = n.type;
      s.near = true;
      s.shadow = this.seaShadow(this.slotOf.indexOf(n));
      list[k++] = s;
    }
    for (const at of this.ships) {
      if (at.range > FAR_REACH) continue;
      let near = false;
      for (const n of this.near) if (n.at && n.id === at.id) near = true;
      if (near) continue;
      const look = shipLook(at.id);
      if (!look) continue;
      const s = this.seaShip(k);
      s.x = at.x;
      s.z = at.z;
      s.heading = at.heading;
      s.knots = at.knots;
      s.type = look.type;
      s.near = false;
      s.shadow = null;
      list[k++] = s;
    }
    list.length = k;
    sea.setShips(list);
  }

  /**
   * The surfaces' depth as the sun sees them about each ship with a map.
   *
   * One map a frame at most (session 98; the maps were the frame's dearest
   * part, some 5 to 7 ms of it on the owner's GPU with three made every
   * frame): the Victory's every other frame, each near ship's every fourth
   * (`SHADOW_TURNS`). A map is made about its ship as she stands in that
   * frame, and between its makings it rides with her: the matrix into it
   * is carried by her own motion since (her place and head by the minute,
   * her heave and roll by the idle clock), so her shadows stay on her and
   * under her to the bit of that motion. What a map can be late by is what
   * changes within it in a frame or three: the flutter of her cloth, the
   * sun's bearing from her as she turns. At rest on a held idle clock every
   * map is of the frame's own state within four frames (eight in the
   * scene's last minute, `SHADOW_SPARE_FROM`), and the frame is
   * then the same to the bit as with every map made every frame. A map
   * whose ship has changed, or that was never made, is made at once.
   */
  private castShadows(): void {
    const pass = this.depthPass;
    if (!pass) return;
    const sun = this.painting.uniforms.uSun.value;
    this.scene.updateMatrixWorld();
    const n = this.shadowTurn++;
    const spare = this.minute > SHADOW_SPARE_FROM;
    const turn =
      spare && n % 2 === 1
        ? -1
        : SHADOW_TURNS[(spare ? n >> 1 : n) % SHADOW_TURNS.length];
    let made = false;
    for (let i = 0; i < this.slots.length; i++) {
      const slot = this.slots[i];
      const holder = i === 0 ? this.victory : this.slotOf[i]?.built;
      if (!holder) {
        this.slotHeld[i] = null;
        continue;
      }
      const root = holder.object;
      if (i === turn || this.slotHeld[i] !== root) {
        this.slotHeld[i] = root;
        const cam = slot.camera;
        const c = slot.centre;
        cam.position.set(
          c[0] + sun.x * slot.back,
          c[1] + sun.y * slot.back,
          c[2] + sun.z * slot.back,
        );
        cam.up.set(0, 1, 0);
        cam.lookAt(c[0], c[1], c[2]);
        cam.updateMatrixWorld(true);
        this.slotMade[i].multiplyMatrices(
          cam.projectionMatrix,
          cam.matrixWorldInverse,
        );
        this.slotFrame[i].copy(root.matrixWorld);
        this.painting.setShadow(
          null,
          null,
          undefined,
          slot.size,
          slot.uniforms,
        );
        if (!made) this.scene.overrideMaterial = pass;
        made = true;
        this.renderer.setRenderTarget(slot.target);
        this.renderer.clear();
        this.renderer.render(this.scene, cam);
      }
      // World to the map now: back to where she stood when it was made
      // (the map's own matrix where she has not moved since: the product
      // of a matrix and its inverse is not the identity to the bit).
      if (root.matrixWorld.equals(this.slotFrame[i]))
        slot.matrix.copy(this.slotMade[i]);
      else
        slot.matrix
          .copy(root.matrixWorld)
          .invert()
          .premultiply(this.slotFrame[i])
          .premultiply(this.slotMade[i]);
    }
    if (made) {
      this.renderer.setRenderTarget(null);
      this.scene.overrideMaterial = null;
    }
    this.painting.setShadow(
      this.slots[0].target.depthTexture,
      this.slots[0].target.texture,
      this.slots[0].matrix,
      this.slots[0].size,
      this.slots[0].uniforms,
    );
    for (let i = 1; i < this.slots.length; i++) {
      const n = this.slotOf[i];
      if (!n) continue;
      const slot = this.slots[i];
      this.painting.setShadow(
        slot.target.depthTexture,
        slot.target.texture,
        slot.matrix,
        slot.size,
        n.shadow,
      );
    }
  }

  private get worker(): DrawnPainter {
    if (!this.painter) this.painter = new DrawnPainter();
    return this.painter;
  }

  /**
   * The far ships: one drawing each, on one texture, asked of the worker for
   * a view on a grid (the eye's place by 25 m and its height by a fifth of
   * itself, its bearing by 10 degrees, the lens by a twelfth of itself, the
   * minute whole), and asked again when the view leaves its cell; so one
   * position of the scroll gives the same drawings whichever way it is come
   * to (A3 part 1: drawings made for the eye as it passed differed from
   * take to take). Between two sets each drawing is moved on the water by
   * her way since the minute it was made for, and a ship drawn so that has
   * come near (built as geometry now) is put out of sight.
   */
  private drawFar(): void {
    const boards = this.boards;
    if (!boards) return;
    // Before this frame's shift, so a set comes in where its ships stand now.
    this.takeFar();
    const laid = this.farLaid;
    if (laid.length) {
      const off = this.farOffsets;
      for (let i = 0; i < laid.length && i < 128; i++) {
        const id = laid[i].id;
        let now: ShipAt | undefined;
        for (const s of this.ships) if (s.id === id) now = s;
        let near = false;
        for (const n of this.near) if (n.at && n.id === id) near = true;
        off[i * 2] = !now || near ? 1e7 : now.x - laid[i].x;
        off[i * 2 + 1] = !now || near ? 1e7 : now.z - laid[i].z;
      }
      boards.shift(off);
    }
    if (this.farBusy) return;
    const e = this.eye;
    const key = this.farFor;
    const kx = Math.round(e.x / FAR_MOVE);
    const kz = Math.round(e.z / FAR_MOVE);
    const ky = Math.round(Math.log2(Math.max(1, e.y)) * 4);
    const turn = Math.round(this.lookNow / FAR_TURN);
    const kv = Math.round(Math.log2(this.camera.fov) * 8);
    const km = Math.round(this.minute / FAR_MINUTE);
    if (
      kx === key[0] &&
      ky === key[1] &&
      kz === key[2] &&
      turn === key[3] &&
      this.height === key[4] &&
      km === key[5] &&
      kv === key[6]
    )
      return;
    key[0] = kx;
    key[1] = ky;
    key[2] = kz;
    key[3] = turn;
    key[4] = this.height;
    key[5] = km;
    key[6] = kv;
    // The cell's own view.
    const eye: V3 = [kx * FAR_MOVE, 2 ** (ky / 4), kz * FAR_MOVE];
    const minute = Math.min(END_MINUTE, Math.max(0, km * FAR_MINUTE));
    const ahead = bearingDir(turn * FAR_TURN);
    const vfov = 2 ** (kv / 8);
    const sun = sunAt(minute);
    const light = {
      ...NOON,
      sunAzimuth: Math.round(sun.azimuth * 10) / 10,
      sunElevation: Math.round(sun.elevation * 10) / 10,
    };
    const ships = shipsAt(minute).filter((s) => {
      // A near ship that is geometry at every frame of the grid's minute
      // needs no drawing (one that is a drawing at any frame of it does).
      if (!this.drawnNear(s.id, s, minute)) return false;
      if (!shipLook(s.id)) return false;
      const dx = s.x - eye[0];
      const dz = s.z - eye[2];
      const d = Math.hypot(dx, dz);
      return d < FAR_REACH && dx * ahead[0] + dz * ahead[2] > 0.3 * d;
    });
    if (!ships.length) {
      boards.object.visible = false;
      this.farLaid = [];
      return;
    }
    this.farBusy = true;
    const scale = (s: ShipAt) => {
      const depth = Math.max(
        1,
        (s.x - eye[0]) * ahead[0] + (s.z - eye[2]) * ahead[2],
      );
      return pxPerMetre(vfov, this.height, depth);
    };
    Promise.all(
      ships.map((s) =>
        this.worker.paint(
          farRequest(s, minute, eye, scale(s) * FAR_OVER, light),
        ),
      ),
    )
      .then((replies: DrawnReply[]) => {
        if (this.disposed) {
          this.farBusy = false;
          return;
        }
        // Busy till the set is shown (above): the checks wait for it.
        boards.begin(
          replies.map((reply, i) => ({
            reply,
            at: [ships[i].x, 0, ships[i].z] as V3,
          })),
          eye,
          true,
        );
        this.farComing = ships.map((s) => ({ id: s.id, x: s.x, z: s.z }));
      })
      .catch((err) => {
        this.farBusy = false;
        console.error(err);
      });
  }

  /**
   * A far drawings' set come from the worker, sent to the GPU a slice a
   * frame (`DrawnBoards.begin`, `advance`), and shown whole in place of the
   * set before it, which is shown till then.
   */
  private takeFar(): void {
    const coming = this.farComing;
    if (coming && this.boards?.advance(this.renderer, FAR_FRAME_BYTES)) {
      this.farLaid = coming;
      this.farComing = null;
      this.farBusy = false;
    }
  }

  /**
   * In a frame that draws nothing of the stage (Scene04Expects.tsx's tick:
   * the reader away from the scene), a far drawings' set coming is sent on
   * to the GPU all the same (`takeFar`), so none waits for the stage to be
   * drawn again (the set the first frame, drawn unseen, asks for).
   */
  pump(): void {
    if (this.ready && !this.disposed) this.takeFar();
  }

  /** Whether a far drawings' set is being made, or sent to the GPU (the checks wait for it). */
  get drawing(): boolean {
    return this.farBusy;
  }

  /**
   * The ships in the frame, CSS px boxes (left, top, right, bottom) of each
   * one's hull and rig as the camera lays them: for the checks (no text on
   * a ship, no ship on another).
   */
  shipBoxes(): {
    id: string;
    box: [number, number, number, number];
    range: number;
  }[] {
    const out: {
      id: string;
      box: [number, number, number, number];
      range: number;
    }[] = [];
    const w = this.width / this.dpr;
    const h = this.height / this.dpr;
    const v = new Vector3();
    const box = (
      id: string,
      x: number,
      z: number,
      heading: number,
      type: LookType,
    ) => {
      const spec = type.spec;
      const half = spec.hull.waterlineLength * 0.65;
      const truck = Math.max(...spec.rig.masts.map((m) => m.truckY));
      const d = bearingDir(heading);
      let l = Number.POSITIVE_INFINITY;
      let t = Number.POSITIVE_INFINITY;
      let r = Number.NEGATIVE_INFINITY;
      let b = Number.NEGATIVE_INFINITY;
      let behind = false;
      for (const a of [-half, half])
        for (const s of [-8, 8])
          for (const y of [0, truck]) {
            v.set(x + d[0] * a - d[2] * s, y, z + d[2] * a + d[0] * s);
            v.applyMatrix4(this.camera.matrixWorldInverse);
            if (v.z > -1) behind = true;
            v.applyMatrix4(this.camera.projectionMatrix);
            const px = (v.x * 0.5 + 0.5) * w;
            const py = (0.5 - v.y * 0.5) * h;
            l = Math.min(l, px);
            r = Math.max(r, px);
            t = Math.min(t, py);
            b = Math.max(b, py);
          }
      if (behind || r < 0 || l > w || b < 0 || t > h) return;
      out.push({
        id,
        box: [l, t, r, b],
        range: Math.hypot(x - this.eye.x, z - this.eye.z),
      });
    };
    box("victory", 0, 0, this.heading, VICTORY_TYPE);
    for (const s of this.ships) {
      if (s.range > FAR_REACH) continue;
      const look = shipLook(s.id);
      if (look) box(s.id, s.x, s.z, s.heading, look.type);
    }
    return out;
  }

  /**
   * For the checks (`expects-steps.mjs`): each far ship's drawing as the
   * camera lays it now, its opaque part's box, CSS px (left, top, right,
   * bottom); a ship near now (built as geometry) is left out.
   */
  farBoxes(): { id: string; box: [number, number, number, number] }[] {
    const boards = this.boards;
    if (!boards?.object.visible) return [];
    const boxes = boards.opaqueBoxes(
      this.camera,
      this.width / this.dpr,
      this.height / this.dpr,
    );
    const out: { id: string; box: [number, number, number, number] }[] = [];
    this.farLaid.forEach((f, i) => {
      const box = boxes[i];
      const near = this.near.some((n) => n.at && n.id === f.id);
      if (box && !near) out.push({ id: f.id, box });
    });
    return out;
  }

  /** Draw calls and triangles of the last frame, and the near ships shown. */
  stats(): {
    calls: number;
    triangles: number;
    near: string[];
    far: number;
    minute: number;
    /** Each near ship's screens as geometry (`nearSwap.ts`; Infinity written as null by JSON). */
    swaps: { id: string; from: number; to: number; seenThrough: boolean }[];
    /** The near ships holding the near shadow maps, in the slots' order. */
    maps: (string | null)[];
  } {
    const info = this.renderer.info.render;
    return {
      calls: info.calls,
      triangles: info.triangles,
      near: this.near.filter((n) => n.at).map((n) => n.id),
      far: this.farLaid.length,
      minute: this.minute,
      swaps: this.near.map((n) => ({
        id: n.id,
        from: n.swap?.fromScreen ?? Number.NaN,
        to: n.swap?.toScreen ?? Number.NaN,
        seenThrough: n.swap?.seenThrough ?? false,
      })),
      maps: this.slotOf.slice(1).map((n) => n?.id ?? null),
    };
  }

  dispose(): void {
    this.disposed = true;
    this.victory?.dispose();
    this.signals?.dispose();
    this.boats?.dispose();
    for (const n of this.near) n.built.dispose();
    for (const slot of this.slots) {
      slot.target.depthTexture?.dispose();
      slot.target.dispose();
    }
    this.depthPass?.dispose();
    this.boards?.dispose();
    for (const layer of this.fire) layer.dispose();
    this.painter?.dispose();
    this.sea?.dispose();
    this.sky?.dispose();
    this.renderer.dispose();
  }
}
