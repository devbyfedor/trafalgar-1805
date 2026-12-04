import {
  DepthFormat,
  DepthTexture,
  Group,
  LinearSRGBColorSpace,
  Matrix4,
  NearestFilter,
  OrthographicCamera,
  PerspectiveCamera,
  RedFormat,
  Scene,
  type ShaderMaterial,
  UnsignedByteType,
  UnsignedShortType,
  WebGLRenderer,
  WebGLRenderTarget,
} from "three";
import { shipLook } from "@/scenes/03-fleets/look/catalog";
import type { V3 } from "@/scenes/03-fleets/look/math";
import type { LookType } from "@/scenes/03-fleets/look/types";
import { type ShipAt, shipsAt, sunAt, victoryAt } from "./chrono";
import { DrawnBoards, requestFor } from "./drawn/Boards";
import { DrawnPainter } from "./drawn/painter";
import type { DrawnReply } from "./drawn/protocol";
import { farRequest } from "./far";
import {
  applyFrame,
  type EyeId,
  FRAMES,
  type FrameId,
  frameView,
  pxPerMetre,
} from "./frames";
import { nearStateAt } from "./near";
import { type Depth, NOON, type NoonLight, Painting } from "./paint";
import { NoonSea, type SeaShip } from "./sea/NoonSea";
import { NoonSky } from "./sea/NoonSky";
import { type BuiltShip, buildShip, buildVictory, SHADOW_LAYER } from "./ship";
import { alongBearing, bearingDir, shipYaw } from "./space";
import { VICTORY_SAMPLE, VICTORY_TYPE, type VictoryState } from "./victory";

/**
 * The stage of scene 4's look (A2 part 1): one WebGL canvas with the sky,
 * the sea and the Victory at noon as painted geometry, seen through one of
 * the chronology's frames. The lab page drives it on the shared ticker; it
 * owns no clock and allocates nothing per frame.
 *
 * The ways of painting compared in A2 part 1 (`way`): "gpu", her armature
 * as geometry painted on the GPU; "drawn", one drawing of her by scene 3's
 * painter in a worker, on a board, drawn again when the eye moves; "svg",
 * no ship here at all: the lab lays scene 1's SVG over the frame. The far
 * ships of the quarter frame are worker drawings on boards in every way.
 */

export type Way = "gpu" | "drawn" | "svg";

/**
 * The cast shadows (depth 2, her geometry only): her surfaces' depth from
 * the sun, drawn every frame into a square map of this size (16 bits of
 * depth and the one-byte colour buffer WebGL asks for), over a box this
 * far round her middle, m.
 */
const SHADOW_SIZE = 2048;
const SHADOW_REACH = 60;
const SHADOW_BYTES = SHADOW_SIZE * SHADOW_SIZE * 3;

/** The far ships are drawn this many times larger than they are shown, and the texture keeps its smaller copies. */
const FAR_OVER = 2;

/** The far ships drawn at all: within this range of the eye, m (beyond it the haze has them). */
const FAR_REACH = 11000;

/** The minute the samples show unless told otherwise: 12.00, Tizard's frame (minutes after 11.40). */
export const NOON_MINUTE = 20;

/**
 * The drawings scene 4 builds as geometry (`hull/`, `rig/`): a ship of
 * another drawing stays a worker's drawing however near she comes.
 */
const BUILT_DRAWINGS = new Set([
  "british-three-decker",
  "french-74",
  "french-80",
]);

/** A ship nearer the Victory than this is built as geometry, if her drawing is built, m. */
export const NEAR_RANGE = 300;

/** Whether a ship of the roster is built as geometry when near. */
export function isBuilt(id: string): boolean {
  const look = shipLook(id);
  return !!look && BUILT_DRAWINGS.has(look.entry.id);
}

/** A ship near the Victory, built as geometry: where she is and her idle life. */
interface NearShip {
  at: ShipAt;
  type: LookType;
  built: BuiltShip;
  motion: Group;
  /** Her own phase on the swell, so no two ships roll as one. */
  phase: number;
}

export interface StageOptions {
  frame: FrameId;
  eye: EyeId;
  depth: Depth;
  /** Fleet time as minutes after 11.40 (0 to 75): the ships' places, her head, the sun. 12.00 unless told otherwise. */
  minute?: number;
  light?: NoonLight;
  state?: VictoryState;
  /** The other ships built as geometry (roster ids); by default every one within `NEAR_RANGE` whose drawing is built. */
  near?: readonly string[];
  /** Overrides of the frame, for looking about: the eye's bearing from her bow, its distance and height. */
  bearing?: number;
  distance?: number;
  height?: number;
  /** The sea and the sky drawn (off: the ship alone on a flat ground, for counting her own cost). */
  setting?: boolean;
  way?: Way;
  /** The far ships at their noon places (the quarter frame has them unless told otherwise). */
  far?: boolean;
  /** The frame shifted so that she stands this far right of its middle, in half frames (the lab's comparison). */
  shift?: number;
  /** The cast shadows of depth 2 (on unless told otherwise). */
  shadows?: boolean;
}

/** A set of worker drawings as laid: how many, the worker's time, the texture. */
export interface DrawnStats {
  drawings: number;
  /** The worker's time a drawing, ms: all of them, and the longest. */
  ms: number;
  msMax: number;
  width: number;
  height: number;
  bytes: number;
}

export interface StageStats {
  calls: number;
  triangles: number;
  way: Way;
  /** The ship's own figures (`ship.ts`); none of them in the drawn and SVG ways. */
  ship: BuiltShip["stats"];
  /** The other ships built as geometry: their ids and their figures summed. */
  near: { ids: string[]; stats: BuiltShip["stats"] };
  /** The minute shown (after 11.40) and her head then. */
  minute: number;
  heading: number;
  /** The Victory's drawing (the drawn way) and the far ships' drawings. */
  drawn: DrawnStats | null;
  far: DrawnStats | null;
  /** Bytes on the GPU: the ship's buffers and atlas, the sea's and the sky's textures, the shadow's map. */
  bytes: {
    geometry: number;
    atlas: number;
    setting: number;
    shadow: number;
    drawn: number;
    total: number;
  };
  /** Device px a metre at the ship's middle, and her rig's height as a share of the frame's. */
  pxPerMetre: number;
  rigShare: number;
  width: number;
  height: number;
}

const NO_SHIP: BuiltShip["stats"] = {
  triangles: 0,
  lineSegments: 0,
  vertices: 0,
  geometryBytes: 0,
  atlasBytes: 0,
  buildMs: 0,
};

export class LookStage {
  readonly renderer: WebGLRenderer;
  readonly scene = new Scene();
  readonly camera = new PerspectiveCamera(40, 16 / 9, 2, 60000);
  readonly painting: Painting;
  readonly options: StageOptions;
  private readonly way: Way;
  private readonly ship: BuiltShip | null;
  private painter: DrawnPainter | null = null;
  private readonly board: DrawnBoards | null;
  private readonly farBoards: DrawnBoards | null;
  /** The eye and the scale her drawing was last asked for; the far ships' likewise, in coarse steps. */
  private readonly boardFor = [Number.NaN, 0, 0, 0];
  private readonly farFor = [Number.NaN, 0, 0, 0, 0];
  private drawing = false;
  private farDrawing = false;
  private drawnStats: DrawnStats | null = null;
  private farStats: DrawnStats | null = null;
  private disposed = false;
  private readonly shadow: WebGLRenderTarget | null;
  private readonly shadowDepth: ShaderMaterial | null;
  private readonly sunCamera = new OrthographicCamera(
    -SHADOW_REACH,
    SHADOW_REACH,
    SHADOW_REACH,
    -SHADOW_REACH,
    1,
    SHADOW_REACH * 2 + 20,
  );
  private readonly sunMatrix = new Matrix4();
  private readonly eye: [number, number, number] = [0, 0, 0];
  private readonly yaw = new Group();
  private readonly motion = new Group();
  private readonly sea: NoonSea | null;
  private readonly sky: NoonSky | null;
  private width = 1;
  private height = 1;
  private readonly at: V3 = [0, 0, 0];
  private readonly truck: number;
  /** The minute shown and the Victory's head and way then. */
  readonly minute: number;
  readonly heading: number;
  private readonly knots: number;
  private readonly near: NearShip[] = [];
  /** Every other ship the chronology carries, not built: the far ships' worker drawings. */
  private readonly farShips: ShipAt[];

  constructor(canvas: HTMLCanvasElement, options: StageOptions) {
    this.options = options;
    this.minute = options.minute ?? NOON_MINUTE;
    const her = victoryAt(this.minute);
    this.heading = her.heading;
    this.knots = her.knots;
    const renderer = new WebGLRenderer({
      canvas,
      antialias: true,
      alpha: false,
      stencil: false,
      powerPreference: "high-performance",
    });
    // The painting writes sRGB itself (`paint.ts`).
    renderer.outputColorSpace = LinearSRGBColorSpace;
    renderer.setClearColor(0x93a4b4, 1);
    this.renderer = renderer;
    // The sun where it stands at the minute (history-notes: 173° at 11.40,
    // south at 12.00, 198° at 12.55; 41.4° to 43.2° up).
    const sun = sunAt(this.minute);
    this.painting = new Painting(
      options.light ?? {
        ...NOON,
        sunAzimuth: sun.azimuth,
        sunElevation: sun.elevation,
      },
      options.depth,
    );

    const setting = options.setting !== false;
    this.sky = setting ? new NoonSky(this.painting) : null;
    this.sea = setting ? new NoonSea(this.painting) : null;
    if (this.sky) this.scene.add(this.sky.object);
    if (this.sea) this.scene.add(this.sea.object);
    const anisotropy = renderer.capabilities.getMaxAnisotropy();
    this.way = options.way ?? "gpu";
    this.ship =
      this.way === "gpu"
        ? buildVictory(
            this.painting,
            { ...(options.state ?? VICTORY_SAMPLE), heading: this.heading },
            anisotropy,
          )
        : null;

    // The other ships: the near ones as geometry, the rest as far drawings.
    const others = shipsAt(this.minute);
    const nearIds =
      options.near ??
      others
        .filter((s) => s.range < NEAR_RANGE && isBuilt(s.id))
        .map((s) => s.id);
    for (const id of nearIds) {
      const at = others.find((s) => s.id === id);
      const look = shipLook(id);
      const state = at ? nearStateAt(at, this.minute) : null;
      if (!at || !look || !state) continue;
      const built = buildShip(this.painting, look.type, state, anisotropy);
      built.object.position.set(-look.type.spec.hull.waterlineLength / 2, 0, 0);
      const motion = new Group();
      motion.add(built.object);
      const yaw = new Group();
      yaw.add(motion);
      yaw.position.set(at.x, 0, at.z);
      yaw.rotation.y = shipYaw(at.heading);
      this.scene.add(yaw);
      let h = 0;
      for (const c of id) h = (h * 31 + c.charCodeAt(0)) % 997;
      this.near.push({ at, built, motion, phase: h / 997, type: look.type });
    }
    this.farShips = others.filter(
      (s) => !this.near.some((n) => n.at.id === s.id),
    );
    // Every ship's marks on the water: hers, the near ones', the far ones'.
    const seaShips: SeaShip[] = [
      {
        x: 0,
        z: 0,
        heading: this.heading,
        knots: this.knots,
        type: VICTORY_TYPE,
        near: true,
      },
      ...this.near.map((n) => ({
        x: n.at.x,
        z: n.at.z,
        heading: n.at.heading,
        knots: n.at.knots,
        type: n.type,
        near: true,
      })),
    ];
    for (const s of this.farShips) {
      const look = s.range < FAR_REACH ? shipLook(s.id) : null;
      if (look)
        seaShips.push({
          x: s.x,
          z: s.z,
          heading: s.heading,
          knots: s.knots,
          type: look.type,
          near: false,
        });
    }
    this.sea?.setShips(seaShips);
    const spec = VICTORY_TYPE.spec;
    this.truck = Math.max(...spec.rig.masts.map((m) => m.truckY));
    // Her middle on the waterline is the group's origin: she heaves, rolls
    // and pitches about it.
    if (this.ship) {
      this.ship.object.position.set(-spec.hull.waterlineLength / 2, 0, 0);
      this.motion.add(this.ship.object);
    }
    if (this.ship && options.depth === 2 && options.shadows !== false) {
      const depth = new DepthTexture(SHADOW_SIZE, SHADOW_SIZE);
      depth.format = DepthFormat;
      depth.type = UnsignedShortType;
      depth.minFilter = NearestFilter;
      depth.magFilter = NearestFilter;
      this.shadow = new WebGLRenderTarget(SHADOW_SIZE, SHADOW_SIZE, {
        format: RedFormat,
        type: UnsignedByteType,
        depthTexture: depth,
        stencilBuffer: false,
        generateMipmaps: false,
        minFilter: NearestFilter,
        magFilter: NearestFilter,
      });
      const pass = this.painting.depthPass();
      pass.polygonOffset = true;
      pass.polygonOffsetFactor = 1.5;
      pass.polygonOffsetUnits = 2;
      this.shadowDepth = pass;
      this.sunCamera.layers.set(SHADOW_LAYER);
    } else {
      this.shadow = null;
      this.shadowDepth = null;
    }
    this.renderer.info.autoReset = false;
    this.board = this.way === "drawn" ? new DrawnBoards(this.painting) : null;
    if (this.board) this.scene.add(this.board.object);
    const far = options.far ?? true;
    this.farBoards = far && setting ? new DrawnBoards(this.painting) : null;
    if (this.farBoards) this.scene.add(this.farBoards.object);
    this.yaw.add(this.motion);
    this.yaw.rotation.y = shipYaw(this.heading);
    this.scene.add(this.yaw);
  }

  /** The canvas's size, CSS px, and the device's pixel ratio. */
  resize(cssWidth: number, cssHeight: number, dpr: number): void {
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(cssWidth, cssHeight, false);
    this.width = Math.round(cssWidth * dpr);
    this.height = Math.round(cssHeight * dpr);
    this.painting.setViewport(this.width, this.height, 1);
  }

  /** Draws the frame at `time` seconds of the idle clock. */
  render(time: number): void {
    const o = this.options;
    const f = FRAMES[o.frame];
    this.painting.setTime(time);

    // Her idle life on the swell: a slow heave, a little roll and pitch.
    const heave = this.sea ? this.sea.heightAt(0, 0, time) * 0.6 : 0;
    this.motion.position.y = heave;
    this.motion.rotation.x = 0.016 * Math.sin(time * 0.52 + 0.4);
    this.motion.rotation.z = 0.006 * Math.sin(time * 0.41 + 1.3);
    // The near ships' idle life, each on her own phase; the allied ships,
    // lying to beam-on to the swell, roll more (history-notes, "The other
    // ships": rolling heavily on the beam swell).
    for (const n of this.near) {
      const p = n.phase * 2 * Math.PI;
      const roll = n.at.side === "allied" ? 0.028 : 0.016;
      n.motion.position.y = this.sea
        ? this.sea.heightAt(n.at.x, n.at.z, time) * 0.6
        : 0;
      n.motion.rotation.x = roll * Math.sin(time * 0.5 + p);
      n.motion.rotation.z = 0.006 * Math.sin(time * 0.43 + p * 1.7);
    }

    const view = frameView(f, o.eye, this.at, this.heading, {
      bearing: o.bearing,
      distance: o.distance,
      eye: o.height,
    });
    applyFrame(
      this.camera,
      view,
      f.vfov,
      f.horizon[o.eye],
      this.width / this.height,
    );
    if (o.shift) {
      // The same shift sideways: she stands off the frame's middle.
      this.camera.projectionMatrix.elements[8] -= o.shift;
      this.camera.projectionMatrixInverse
        .copy(this.camera.projectionMatrix)
        .invert();
    }
    this.eye[0] = view.eye[0];
    this.eye[1] = view.eye[1];
    this.eye[2] = view.eye[2];
    if (this.board) {
      this.board.object.position.y = heave;
      this.drawVictory(view.look);
    }
    if (this.farBoards) this.drawFar(view.look);
    this.sky?.update(time, this.camera);
    this.sea?.update(time, this.camera);
    this.renderer.info.reset();
    this.castShadows();
    this.renderer.render(this.scene, this.camera);
  }

  /** Her surfaces' depth as the sun sees them, for this frame's shadows. */
  private castShadows(): void {
    const target = this.shadow;
    if (!target || !this.shadowDepth) return;
    const sun = this.painting.sun;
    const cam = this.sunCamera;
    const cy = this.truck * 0.45;
    const far = SHADOW_REACH + 10;
    cam.position.set(
      this.at[0] + sun[0] * far,
      cy + sun[1] * far,
      this.at[2] + sun[2] * far,
    );
    cam.up.set(0, 1, 0);
    cam.lookAt(this.at[0], cy, this.at[2]);
    cam.updateMatrixWorld(true);
    this.sunMatrix.multiplyMatrices(
      cam.projectionMatrix,
      cam.matrixWorldInverse,
    );
    this.painting.setShadow(null);
    this.scene.overrideMaterial = this.shadowDepth;
    this.renderer.setRenderTarget(target);
    this.renderer.clear();
    this.renderer.render(this.scene, cam);
    this.renderer.setRenderTarget(null);
    this.scene.overrideMaterial = null;
    this.painting.setShadow(
      target.depthTexture,
      target.texture,
      this.sunMatrix,
      SHADOW_SIZE,
    );
  }

  private get worker(): DrawnPainter {
    if (!this.painter) this.painter = new DrawnPainter();
    return this.painter;
  }

  /** Device px a metre at world point `p`, by its depth along the eye's line `look`. */
  private scaleAt(p: V3, look: number): number {
    const d = bearingDir(look);
    const depth =
      (p[0] - this.eye[0]) * d[0] + (p[2] - this.eye[2]) * d[2] || 1;
    return pxPerMetre(FRAMES[this.options.frame].vfov, this.height, depth);
  }

  /** The drawn way: her drawing asked of the worker again whenever the eye or the size has changed. */
  private drawVictory(look: number): void {
    const board = this.board;
    if (!board) return;
    if (this.drawing) return;
    const k = this.scaleAt(this.at, look);
    const e = this.eye;
    const was = this.boardFor;
    if (
      Math.abs(e[0] - was[0]) < 0.05 &&
      Math.abs(e[1] - was[1]) < 0.05 &&
      Math.abs(e[2] - was[2]) < 0.05 &&
      Math.abs(k - was[3]) < 0.001
    )
      return;
    was[0] = e[0];
    was[1] = e[1];
    was[2] = e[2];
    was[3] = k;
    // One drawing in the worker at a time: while it is made the board
    // keeps the last one, drawn for where the eye was.
    this.drawing = true;
    const eye: V3 = [e[0], e[1], e[2]];
    this.worker
      .paint(
        requestFor(
          "victory",
          "noon",
          this.at,
          this.heading,
          eye,
          k,
          this.painting.light,
        ),
      )
      .then((reply) => {
        this.drawing = false;
        if (this.disposed) return;
        board.lay([{ reply, at: this.at }], eye);
        this.drawnStats = {
          drawings: 1,
          ms: reply.ms,
          msMax: reply.ms,
          width: reply.w,
          height: reply.h,
          bytes: board.bytes,
        };
      })
      .catch((err) => {
        this.drawing = false;
        console.error(err);
      });
  }

  /** The far ships: one drawing each for this eye, on one texture. */
  private drawFar(look: number): void {
    const boards = this.farBoards;
    if (!boards) return;
    if (this.farDrawing) return;
    const e = this.eye;
    // A far ship's look hardly changes while the eye moves a ship's length:
    // they are drawn again only when it has moved 25 m, turned 10° or the
    // frame's size has changed.
    const was = this.farFor;
    const turn = Math.round(look / 10);
    if (
      Math.abs(e[0] - was[0]) < 25 &&
      Math.abs(e[1] - was[1]) < 25 &&
      Math.abs(e[2] - was[2]) < 25 &&
      turn === was[3] &&
      this.height === was[4]
    )
      return;
    was[0] = e[0];
    was[1] = e[1];
    was[2] = e[2];
    was[3] = turn;
    was[4] = this.height;
    this.farDrawing = true;
    const eye: V3 = [e[0], e[1], e[2]];
    // Only the ships before the eye, within the frame and a little beyond:
    // a ship beside or behind it is not drawn at all.
    const ahead = bearingDir(look);
    const ships = this.farShips
      .map((s) => ({ ship: s, at: [s.x, 0, s.z] as V3 }))
      .filter(({ at }) => {
        const dx = at[0] - e[0];
        const dz = at[2] - e[2];
        const d = Math.hypot(dx, dz);
        return d < FAR_REACH && dx * ahead[0] + dz * ahead[2] > 0.55 * d;
      });
    Promise.all(
      ships.map(({ ship, at }) =>
        this.worker.paint(
          farRequest(
            ship,
            this.minute,
            eye,
            Math.abs(this.scaleAt(at, look)) * FAR_OVER,
            this.painting.light,
          ),
        ),
      ),
    )
      .then((replies: DrawnReply[]) => {
        this.farDrawing = false;
        if (this.disposed) return;
        boards.lay(
          replies.map((reply, i) => ({ reply, at: ships[i].at })),
          eye,
          true,
        );
        this.farStats = {
          drawings: replies.length,
          ms: replies.reduce((s, r) => s + r.ms, 0),
          msMax: Math.max(...replies.map((r) => r.ms)),
          width: boards.width,
          height: boards.height,
          bytes: boards.bytes,
        };
      })
      .catch((err) => {
        this.farDrawing = false;
        console.error(err);
      });
  }

  /** Whether every drawing asked of the worker is laid. */
  get settled(): boolean {
    return (
      (!this.board || this.drawnStats !== null) &&
      (!this.farBoards || this.farStats !== null)
    );
  }

  /**
   * The worker's time for her drawing at this frame's scale from `n` bearings
   * round her (the drawn way's cost of a moving camera), ms each. Rough: the
   * machine's state is in it.
   */
  async bench(n = 12): Promise<number[]> {
    const f = FRAMES[this.options.frame];
    const dist = this.options.distance ?? f.distance;
    const k = pxPerMetre(f.vfov, this.height, dist);
    const out: number[] = [];
    for (let i = 0; i < n; i++) {
      const eye = alongBearing(
        [this.at[0], this.eye[1], this.at[2]],
        this.heading + (i * 360) / n + 15,
        dist,
      );
      const r = await this.worker.paint(
        requestFor(
          "victory",
          "noon",
          this.at,
          this.heading,
          eye,
          k,
          this.painting.light,
        ),
      );
      out.push(r.ms);
    }
    return out;
  }

  stats(): StageStats {
    const o = this.options;
    const f = FRAMES[o.frame];
    const info = this.renderer.info.render;
    const k = pxPerMetre(f.vfov, this.height, o.distance ?? f.distance);
    const setting = (this.sea?.bytes ?? 0) + (this.sky?.bytes ?? 0);
    const s = this.ship?.stats ?? NO_SHIP;
    const drawn = (this.board?.bytes ?? 0) + (this.farBoards?.bytes ?? 0);
    const near = { ...NO_SHIP };
    for (const n of this.near) {
      const t = n.built.stats;
      near.triangles += t.triangles;
      near.lineSegments += t.lineSegments;
      near.vertices += t.vertices;
      near.geometryBytes += t.geometryBytes;
      near.atlasBytes += t.atlasBytes;
      near.buildMs += t.buildMs;
    }
    const geometry = s.geometryBytes + near.geometryBytes;
    const atlas = s.atlasBytes + near.atlasBytes;
    return {
      way: this.way,
      calls: info.calls,
      triangles: info.triangles,
      ship: s,
      near: { ids: this.near.map((n) => n.at.id), stats: near },
      minute: this.minute,
      heading: this.heading,
      drawn: this.drawnStats,
      far: this.farStats,
      bytes: {
        geometry,
        atlas,
        setting,
        shadow: this.shadow ? SHADOW_BYTES : 0,
        drawn,
        total:
          geometry + atlas + setting + drawn + (this.shadow ? SHADOW_BYTES : 0),
      },
      pxPerMetre: k,
      rigShare: (this.truck * k) / this.height,
      width: this.width,
      height: this.height,
    };
  }

  dispose(): void {
    this.disposed = true;
    this.ship?.dispose();
    for (const n of this.near) n.built.dispose();
    this.shadow?.depthTexture?.dispose();
    this.shadow?.dispose();
    this.shadowDepth?.dispose();
    this.board?.dispose();
    this.farBoards?.dispose();
    this.painter?.dispose();
    this.sea?.dispose();
    this.sky?.dispose();
    this.renderer.dispose();
  }
}
