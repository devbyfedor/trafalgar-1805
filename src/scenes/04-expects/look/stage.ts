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
import { setSampleHoles } from "./damage";
import type { PeopleWay } from "./deck/plan";
import { DrawnBoards } from "./drawn/Boards";
import { DrawnPainter } from "./drawn/painter";
import type { DrawnReply } from "./drawn/protocol";
import { farRequest } from "./far";
import { NoonSmoke } from "./fire/Smoke";
import { NoonSplashes } from "./fire/Splashes";
import type { FireLayer } from "./fire/types";
import {
  applyFrame,
  type EyeId,
  FRAMES,
  type FrameId,
  frameView,
  pxPerMetre,
  shipToWorld,
} from "./frames";
import { LIGHT_BEYOND, nearStateAt } from "./near";
import {
  type Depth,
  NOON,
  type NoonLight,
  Painting,
  type ShadowUniforms,
} from "./paint";
import type { SampleLayer, SampleShip, StageSample } from "./samples/types";
import { NoonSea, type SeaShip } from "./sea/NoonSea";
import { NoonSky } from "./sea/NoonSky";
import { type BuiltShip, buildShip, buildVictory, SHADOW_LAYER } from "./ship";
import { bearingDir, shipYaw } from "./space";
import { VICTORY_TYPE, type VictoryState, victoryStateAt } from "./victory";

/**
 * The stage of scene 4's look (A2 part 1): one WebGL canvas with the sky,
 * the sea and the Victory at noon as painted geometry, seen through one of
 * the chronology's frames at one of its minutes. The lab page drives it on
 * the shared ticker; it owns no clock and allocates nothing per frame.
 *
 * The way of painting the owner accepted (4 December 2026): the Victory
 * and every ship near her as geometry painted on the GPU, the far ships as
 * worker drawings on boards; scene 1's SVG is not used. The two ways not
 * chosen for her (one worker drawing of her, scene 1's SVG) left the code
 * after A2 part 1, as the brief has it.
 */

/**
 * The cast shadows (depth 2, the ships built as geometry): the surfaces'
 * depth from the sun, drawn every frame into a square map (16 bits of
 * depth and the one-byte buffer of the cloths' numbers) over a box this
 * far round a ship's middle, m. The Victory has one of 2048 texels; a near
 * ship has one of her own (A2 part 2a, `decisions.md`) if she stands
 * within `SHADOW_NEAR` of the eye: 2048 texels within `SHADOW_FINE`, 1024
 * beyond, where her yards are a few pixels across and the coarser map
 * still cuts their shadows clean. Four maps at the most.
 */
const SHADOW_REACH = 60;
const SHADOW_NEAR = 260;
const SHADOW_FINE = 160;
const SHADOW_MAPS = 4;
/**
 * The quarterdeck's close-up (A2 part 3): the Victory's map is laid about
 * her quarterdeck and poop alone, finer (2048 texels over 28 m, 1.4 cm a
 * texel: a man's arm casts a shadow a hand's breadth wide on the planks),
 * its eye far enough toward the sun to hold the sails that shade the deck.
 * It is the frame's one map: no other ship stands in it near enough to
 * want her own, and every map is a pass over the whole of the geometry
 * (4096 texels over 44 m and the Téméraire's own map beside it cost the
 * frame about a fifth more, rough).
 */
const DECK_SHADOW = { at: [15.5, 9, 0] as V3, reach: 14, back: 95, size: 2048 };

/** Toward the sun in the Victory's own space (x to her bow, z to starboard), unit. */
function shipSun(azimuth: number, elevation: number, heading: number): V3 {
  const r = ((azimuth - heading) * Math.PI) / 180;
  const e = (elevation * Math.PI) / 180;
  return [Math.cos(r) * Math.cos(e), Math.sin(e), Math.sin(r) * Math.cos(e)];
}
/** The first of the ships' own layers (the Victory's, then the near ones'), which the sun's maps draw. */
const CASTER_LAYER = 2;

/** A map of the sun's view about one ship, for her cast shadows (her surfaces and whatever else stands in its box). */
export interface ShadowSlot {
  id: string;
  /** The box's middle: her middle on the water, raised to about half her rig. */
  centre: V3;
  size: number;
  /** How far the sun's eye stands from the middle, m (its box is twice as deep). */
  back: number;
  target: WebGLRenderTarget;
  camera: OrthographicCamera;
  /** World to the map's clip space, written every frame. */
  matrix: Matrix4;
  /** Her materials' shadow uniforms (the Victory's are the painting's own). */
  uniforms: ShadowUniforms;
  /** The ships it draws: hers, and those whose shadows can reach her. */
  casters: string[];
}

export function shadowSlot(
  id: string,
  centre: V3,
  size: number,
  uniforms: ShadowUniforms,
  reach = SHADOW_REACH,
  back = SHADOW_REACH + 10,
): ShadowSlot {
  const depth = new DepthTexture(size, size);
  depth.format = DepthFormat;
  depth.type = UnsignedShortType;
  depth.minFilter = NearestFilter;
  depth.magFilter = NearestFilter;
  const target = new WebGLRenderTarget(size, size, {
    format: RedFormat,
    type: UnsignedByteType,
    depthTexture: depth,
    stencilBuffer: false,
    generateMipmaps: false,
    minFilter: NearestFilter,
    magFilter: NearestFilter,
  });
  const camera = new OrthographicCamera(
    -reach,
    reach,
    reach,
    -reach,
    1,
    back * 2,
  );
  camera.layers.set(SHADOW_LAYER);
  return {
    id,
    centre,
    size,
    back,
    target,
    camera,
    matrix: new Matrix4(),
    uniforms,
    casters: [id],
  };
}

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
  // The Spanish types (session 87: their hulls and figures by the near
  // ships' helper, their colours on the atlas from the far ships' designs).
  "four-decker",
  "spanish-three-decker",
  "spanish-80",
  "spanish-74",
  "rayo",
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
  /** Her place and head in the world (a sample may move her). */
  yaw: Group;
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
  /** The far ships at their places (on unless told otherwise). */
  far?: boolean;
  /** The frame shifted so that she stands this far right of its middle, in half frames (the lab's comparison). */
  shift?: number;
  /** The cast shadows of depth 2 (on unless told otherwise). */
  shadows?: boolean;
  /** At most this many sun's maps, the Victory's among them (four unless told otherwise; for weighing their cost). */
  maps?: number;
  /** The fire of A2 part 2b, each on unless told otherwise: the smoke, the shot's splashes, her damage. */
  smoke?: boolean;
  splashes?: boolean;
  damage?: boolean;
  /** The quarterdeck's close-up (A2 part 3, the frames `deck` and `deck-wide`): how its people are drawn ("built" unless told). */
  people?: PeopleWay;
  /** Overrides of a close frame, for looking about: its eye and its aim in ship space, its height as an angle, where its aim lies in the frame. */
  deckEye?: V3;
  deckAt?: V3;
  vfov?: number;
  aim?: number;
  /** One of the lab's samples (session 97, `samples/`): its holes, smoke, splashes, layers, places and eye. None: the stage as it was. */
  sample?: StageSample;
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
  /** The Victory's own figures (`ship.ts`). */
  ship: BuiltShip["stats"];
  /** The other ships built as geometry: their ids and their figures summed. */
  near: { ids: string[]; stats: BuiltShip["stats"] };
  /** The sun's maps: whose, and their size in texels. */
  shadowMaps: string[];
  /** The minute shown (after 11.40) and her head then. */
  minute: number;
  heading: number;
  /** The far ships' drawings. */
  far: DrawnStats | null;
  /** The fire's layers at this minute, a line each (the smoke's puffs, the splashes). */
  fire: string[];
  /** Bytes on the GPU: the ship's buffers and atlas, the sea's and the sky's textures, the shadow's map, the fire's layers. */
  bytes: {
    geometry: number;
    atlas: number;
    setting: number;
    shadow: number;
    drawn: number;
    fire: number;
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
  private readonly ship: BuiltShip;
  private painter: DrawnPainter | null = null;
  private readonly farBoards: DrawnBoards | null;
  /** The eye and the frame's size the far ships were last drawn for, in coarse steps. */
  private readonly farFor = [Number.NaN, 0, 0, 0, 0];
  private farDrawing = false;
  private farStats: DrawnStats | null = null;
  private disposed = false;
  /** The sun's maps: the Victory's first, then the near ships' that have one. */
  private readonly shadows: ShadowSlot[] = [];
  private readonly shadowDepth: ShaderMaterial | null;
  private readonly eye: [number, number, number] = [0, 0, 0];
  private readonly yaw = new Group();
  private readonly motion = new Group();
  private readonly sea: NoonSea | null;
  private readonly sky: NoonSky | null;
  private width = 1;
  private height = 1;
  private readonly at: [number, number, number] = [0, 0, 0];
  private readonly truck: number;
  /** The minute shown and the Victory's head and way then. */
  readonly minute: number;
  readonly heading: number;
  private readonly knots: number;
  private readonly near: NearShip[] = [];
  /** Every other ship the chronology carries, not built: the far ships' worker drawings. */
  private readonly farShips: ShipAt[];
  /** The fire's layers (A2 part 2b): the smoke, the splashes. */
  private readonly fire: FireLayer[] = [];
  /**
   * The fleet minute the fire shows (the smoke, the splashes, her damage):
   * the stage's own minute unless set. Everything of the fire is a function
   * of it alone; the ships stand where the stage was built.
   */
  fireMinute: number;
  /** A sample's own (session 97): every ship's marks on the water, kept to move them; the frame's height as an angle now. */
  private seaShips: SeaShip[] = [];
  private vfovNow = 0;

  constructor(canvas: HTMLCanvasElement, options: StageOptions) {
    this.options = options;
    const sample = options.sample;
    // A sample's holes are laid while the Victory is built, and no longer.
    setSampleHoles(sample?.holes ?? null);
    this.minute = options.minute ?? NOON_MINUTE;
    this.fireMinute = this.minute;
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
    const close = FRAMES[options.frame].ship;
    if (close) {
      // The close-up's frame is nearly all ship: the sea and the sky are
      // drawn after her (before the smoke), where she leaves them seen, not
      // painted whole under her (rough: about a quarter of the frame's cost).
      if (this.sea) this.sea.object.renderOrder = 15;
      this.sky?.behind(16);
    }
    this.ship = buildVictory(
      this.painting,
      {
        ...(options.state
          ? { ...options.state, heading: this.heading }
          : victoryStateAt(this.minute, this.heading)),
        damage: options.damage !== false,
        // The quarterdeck's furniture and people, in the close-up's frames.
        deck: close
          ? {
              people: options.people ?? "built",
              eye: options.deckEye ?? close.eye,
              minute: this.minute,
              sun: shipSun(sun.azimuth, sun.elevation, this.heading),
            }
          : undefined,
      },
      anisotropy,
    );

    // Where the frame's eye stands (the orbit of the lab moves it later; the
    // ships' builds and maps are chosen from here).
    const frame0 = frameView(
      FRAMES[options.frame],
      options.eye,
      this.at,
      this.heading,
      this.over(),
    );
    const view0 = sample?.view?.(this.minute) ?? frame0;
    const eyeAt = view0.eye;
    const fromEye = (s: ShipAt) => Math.hypot(s.x - eyeAt[0], s.z - eyeAt[2]);
    // Whether a ship can stand in the frame at all: within half the widest
    // frame's breadth (3440×1440, 2.39 to 1) of the eye's line, give or take
    // her own half length (35 m with her bowsprit) as the eye sees it.
    const halfWide =
      Math.atan(
        Math.tan(((FRAMES[options.frame].vfov / 2) * Math.PI) / 180) * 2.39,
      ) *
      (180 / Math.PI);
    const inFrame = (s: ShipAt) => {
      const d = Math.max(1, fromEye(s));
      const b = (Math.atan2(s.x - eyeAt[0], -(s.z - eyeAt[2])) * 180) / Math.PI;
      const off = Math.abs(((b - view0.look + 540) % 360) - 180);
      return off - (Math.atan(35 / d) * 180) / Math.PI < halfWide;
    };

    // The other ships: the near ones as geometry, the rest as far drawings.
    const others = shipsAt(this.minute);
    // A sample's own places (the ships are built and their maps chosen there).
    if (sample?.place)
      for (const s of others) {
        const p = sample.place(s.id, this.minute);
        if (!p) continue;
        s.x = p.x;
        s.z = p.z;
        s.heading = p.heading;
      }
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
      // Light beyond `LIGHT_BEYOND` of the eye (`near.ts`); an allied ship's
      // few flags on a quarter of the atlas.
      const built = buildShip(this.painting, look.type, state, anisotropy, {
        detail: fromEye(at) > LIGHT_BEYOND ? "light" : "full",
        atlas: look.side === "allied" ? 512 : 1024,
      });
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
      this.near.push({
        at,
        built,
        motion,
        yaw,
        phase: h / 997,
        type: look.type,
      });
    }
    this.farShips = others.filter(
      (s) => !this.near.some((n) => n.at.id === s.id),
    );
    const spec = VICTORY_TYPE.spec;
    this.truck = Math.max(...spec.rig.masts.map((m) => m.truckY));
    // Her middle on the waterline is the group's origin: she heaves, rolls
    // and pitches about it.
    this.ship.object.position.set(-spec.hull.waterlineLength / 2, 0, 0);
    this.motion.add(this.ship.object);

    // The sun's maps (depth 2): hers, and a near ship's own where she
    // stands near enough the eye for her shadows to read.
    if (options.depth === 2 && options.shadows !== false) {
      const pass = this.painting.depthPass();
      pass.polygonOffset = true;
      pass.polygonOffsetFactor = 1.5;
      pass.polygonOffsetUnits = 2;
      this.shadowDepth = pass;
      this.shadows.push(
        close
          ? shadowSlot(
              "victory",
              shipToWorld(DECK_SHADOW.at, this.at, this.heading),
              DECK_SHADOW.size,
              this.painting.uniforms,
              DECK_SHADOW.reach,
              DECK_SHADOW.back,
            )
          : shadowSlot(
              "victory",
              [0, this.truck * 0.45, 0],
              2048,
              this.painting.uniforms,
            ),
      );
      const byEye = this.near
        .map((n) => ({ n, d: fromEye(n.at) }))
        .filter((x) => x.d < SHADOW_NEAR && inFrame(x.n.at))
        .sort((a, b) => a.d - b.d)
        .slice(0, Math.max(1, close ? 1 : (options.maps ?? SHADOW_MAPS)) - 1);
      for (const { n, d } of byEye) {
        const truck = Math.max(...n.type.spec.rig.masts.map((m) => m.truckY));
        const u = this.painting.shadowUniforms();
        Painting.layShadow(n.built.object, u);
        this.shadows.push(
          shadowSlot(
            n.at.id,
            [n.at.x, truck * 0.45, n.at.z],
            d < SHADOW_FINE ? 2048 : 1024,
            u,
          ),
        );
      }
      // A near ship without a map of her own takes none: the painting's own
      // uniforms are the Victory's map, and a ship partly inside its box
      // would be shaded on that part alone, cut by its edge.
      const unmapped = this.painting.shadowUniforms();
      for (const n of this.near)
        if (!this.shadows.some((x) => x.id === n.at.id))
          Painting.layShadow(n.built.object, unmapped);
      // Each map draws only the ships whose shadows can reach the ship it is
      // for: her own, and any other within the sun's throw of her (a
      // shadow runs away from the sun about the rig's height over the
      // tangent of the sun's height, some 70 m at noon). At 12.55 none of
      // the near ships can shade another, and each map drew three (session
      // 87: the three maps were 3.7 ms of the end frame's 7.4, rough).
      const casters = [
        {
          id: "victory",
          x: 0,
          z: 0,
          heading: this.heading,
          length: VICTORY_TYPE.spec.hull.waterlineLength,
          obj: this.ship.object,
        },
        ...this.near.map((n) => ({
          id: n.at.id,
          x: n.at.x,
          z: n.at.z,
          heading: n.at.heading,
          length: n.type.spec.hull.waterlineLength,
          obj: n.built.object,
        })),
      ];
      casters.forEach((c, i) => {
        c.obj.traverse((o) => {
          o.layers.enable(CASTER_LAYER + i);
        });
      });
      // Points along a ship, from her stern to her jib-boom's end (her
      // bowsprit and headsails reach some 0.9 of her length ahead of her
      // middle): a long ship's head can shade a ship her middle is far from.
      const along = (c: (typeof casters)[number]): [number, number][] => {
        const d = bearingDir(c.heading);
        return [-0.5, -0.25, 0, 0.25, 0.5, 0.7, 0.9].map((t) => [
          c.x + d[0] * t * c.length,
          c.z + d[2] * t * c.length,
        ]);
      };
      const sun = this.painting.sun;
      const level = Math.hypot(sun[0], sun[2]) || 1;
      const away: [number, number] = [-sun[0] / level, -sun[2] / level];
      // A shadow runs the rig's height over the sun's tangent; across, a
      // yardarm's reach to either side.
      const reach = (this.truck * level) / Math.max(0.2, sun[1]) + 10;
      const casts = (
        c: (typeof casters)[number],
        r: (typeof casters)[number],
      ) =>
        along(c).some(([px, pz]) =>
          along(r).some(([qx, qz]) => {
            const vx = qx - px;
            const vz = qz - pz;
            const run = vx * away[0] + vz * away[1];
            const side = Math.abs(vx * away[1] - vz * away[0]);
            return run > -20 && run < reach && side < 26;
          }),
        );
      for (const slot of this.shadows) {
        const self = casters.find((c) => c.id === slot.id);
        if (!self) continue;
        slot.camera.layers.disableAll();
        casters.forEach((c, i) => {
          if (c === self || casts(c, self)) {
            slot.camera.layers.enable(CASTER_LAYER + i);
            if (c !== self) slot.casters.push(c.id);
          }
        });
      }
    } else {
      this.shadowDepth = null;
    }
    const mapOf = (id: string): SeaShip["shadow"] => {
      const slot = this.shadows.find((x) => x.id === id);
      return slot
        ? {
            depth: slot.target.depthTexture as DepthTexture,
            matrix: slot.matrix,
            texel: 1 / slot.size,
          }
        : null;
    };
    // Every ship's marks on the water: hers, the near ones', the far ones'.
    const seaShips: SeaShip[] = [
      {
        x: 0,
        z: 0,
        heading: this.heading,
        knots: this.knots,
        type: VICTORY_TYPE,
        near: true,
        shadow: mapOf("victory"),
      },
      ...this.near.map((n) => ({
        x: n.at.x,
        z: n.at.z,
        heading: n.at.heading,
        knots: n.at.knots,
        type: n.type,
        near: true,
        shadow: mapOf(n.at.id),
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
    this.seaShips = seaShips;
    this.sea?.setShips(seaShips);
    this.renderer.info.autoReset = false;
    const far = options.far ?? true;
    this.farBoards = far && setting ? new DrawnBoards(this.painting) : null;
    if (this.farBoards) this.scene.add(this.farBoards.object);
    this.yaw.add(this.motion);
    this.yaw.rotation.y = shipYaw(this.heading);
    this.scene.add(this.yaw);

    // The fire (A2 part 2b), over the ships and the sea.
    if (setting) {
      const sea = this.sea;
      const context = {
        painting: this.painting,
        heightAt: (x: number, z: number, time: number) =>
          sea ? sea.heightAt(x, z, time) : 0,
      };
      if (options.splashes !== false)
        this.fire.push(new NoonSplashes(context, sample?.splashes?.()));
      if (options.smoke !== false)
        this.fire.push(new NoonSmoke(context, sample?.smoke?.()));
      for (const layer of this.fire) this.scene.add(layer.object);
      // A sample's own layers, each in the world or in a ship's own space
      // (after the sun's maps are laid out: they cast nothing).
      if (sample?.layers) {
        this.scene.updateMatrixWorld(true);
        const ships = new Map<string, SampleShip>();
        ships.set("victory", {
          id: "victory",
          object: this.ship.object,
          type: VICTORY_TYPE,
          place: { x: 0, z: 0, heading: this.heading },
        });
        for (const n of this.near)
          ships.set(n.at.id, {
            id: n.at.id,
            object: n.built.object,
            type: n.type,
            place: { x: n.at.x, z: n.at.z, heading: n.at.heading },
          });
        const layers: SampleLayer[] = sample.layers({
          ...context,
          ships,
          minute: this.minute,
        });
        for (const layer of layers) {
          const on = layer.on ? ships.get(layer.on) : null;
          (on ? on.object : this.scene).add(layer.object);
          this.fire.push(layer);
        }
      }
    }
    setSampleHoles(null);
  }

  /** A sample's places at the fire's minute: the Victory's and the near ships', their maps and their marks on the water. */
  private placeShips(sample: StageSample): void {
    if (!sample.place) return;
    const m = this.fireMinute;
    const her = sample.place("victory", m);
    if (her) {
      this.yaw.position.set(her.x, 0, her.z);
      this.yaw.rotation.y = shipYaw(her.heading);
      this.at[0] = her.x;
      this.at[2] = her.z;
      const slot = this.shadows.find((x) => x.id === "victory");
      if (slot && !FRAMES[this.options.frame].ship)
        slot.centre = [her.x, slot.centre[1], her.z];
      const mark = this.seaShips[0];
      if (mark) {
        mark.x = her.x;
        mark.z = her.z;
        mark.heading = her.heading;
      }
    }
    this.near.forEach((n, i) => {
      const p = sample.place?.(n.at.id, m);
      if (!p) return;
      n.at.x = p.x;
      n.at.z = p.z;
      n.at.heading = p.heading;
      n.yaw.position.set(p.x, 0, p.z);
      n.yaw.rotation.y = shipYaw(p.heading);
      const slot = this.shadows.find((x) => x.id === n.at.id);
      if (slot) slot.centre = [p.x, slot.centre[1], p.z];
      const mark = this.seaShips[i + 1];
      if (mark) {
        mark.x = p.x;
        mark.z = p.z;
        mark.heading = p.heading;
      }
    });
    this.sea?.setShips(this.seaShips);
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

    const sample = o.sample;
    if (sample) this.placeShips(sample);

    // Her idle life on the swell: a slow heave, a little roll and pitch.
    const heave = this.sea
      ? this.sea.heightAt(this.at[0], this.at[2], time) * 0.6
      : 0;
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

    const own = sample?.view?.(this.fireMinute) ?? null;
    const view =
      own ?? frameView(f, o.eye, this.at, this.heading, this.overrides);
    this.vfovNow = own?.vfov ?? o.vfov ?? f.vfov;
    applyFrame(
      this.camera,
      view,
      this.vfovNow,
      view.horizon ?? f.horizon[o.eye],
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
    if (this.farBoards) this.drawFar(view.look);
    this.sky?.update(time, this.camera);
    this.sea?.update(time, this.camera);
    // The fire at its minute: her damage, the smoke, the splashes.
    this.ship.setMinute?.(this.fireMinute);
    for (const layer of this.fire) {
      layer.set(this.fireMinute);
      layer.update(time, this.camera);
    }
    this.renderer.info.reset();
    this.castShadows();
    this.renderer.render(this.scene, this.camera);
  }

  /** The lab's overrides of the frame's eye, made once (nothing is made per frame). */
  private overrides: Parameters<typeof frameView>[4] = {};
  private over(): Parameters<typeof frameView>[4] {
    const o = this.options;
    this.overrides = {
      bearing: o.bearing,
      distance: o.distance,
      eye: o.height,
      shipEye: o.deckEye,
      shipAt: o.deckAt,
      vfov: o.vfov,
      aim: o.aim,
    };
    return this.overrides;
  }

  /** The surfaces' depth as the sun sees them about each ship with a map, for this frame's shadows. */
  private castShadows(): void {
    if (!this.shadowDepth) return;
    // The uniform itself: the `sun` getter makes a new array, and nothing is made per frame.
    const sun = this.painting.uniforms.uSun.value;
    this.scene.overrideMaterial = this.shadowDepth;
    for (const slot of this.shadows) {
      const cam = slot.camera;
      const c = slot.centre;
      const far = slot.back;
      cam.position.set(
        c[0] + sun.x * far,
        c[1] + sun.y * far,
        c[2] + sun.z * far,
      );
      cam.up.set(0, 1, 0);
      cam.lookAt(c[0], c[1], c[2]);
      cam.updateMatrixWorld(true);
      slot.matrix.multiplyMatrices(
        cam.projectionMatrix,
        cam.matrixWorldInverse,
      );
      this.painting.setShadow(null, null, undefined, slot.size, slot.uniforms);
      this.renderer.setRenderTarget(slot.target);
      this.renderer.clear();
      this.renderer.render(this.scene, cam);
    }
    this.renderer.setRenderTarget(null);
    this.scene.overrideMaterial = null;
    for (const slot of this.shadows)
      this.painting.setShadow(
        slot.target.depthTexture,
        slot.target.texture,
        slot.matrix,
        slot.size,
        slot.uniforms,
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
    return pxPerMetre(
      this.vfovNow || (this.options.vfov ?? FRAMES[this.options.frame].vfov),
      this.height,
      depth,
    );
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
    return !this.farBoards || this.farStats !== null;
  }

  stats(): StageStats {
    const o = this.options;
    const f = FRAMES[o.frame];
    const info = this.renderer.info.render;
    const k = pxPerMetre(f.vfov, this.height, o.distance ?? f.distance);
    const setting = (this.sea?.bytes ?? 0) + (this.sky?.bytes ?? 0);
    const s = this.ship.stats;
    const drawn = this.farBoards?.bytes ?? 0;
    const shadow = this.shadows.reduce((a, x) => a + x.size * x.size * 3, 0);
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
    const fire = this.fire.reduce((a, x) => a + x.bytes, 0);
    return {
      calls: info.calls,
      triangles: info.triangles,
      ship: s,
      near: { ids: this.near.map((n) => n.at.id), stats: near },
      shadowMaps: this.shadows.map(
        (x) =>
          `${x.id} ${x.size}${x.casters.length > 1 ? ` (with ${x.casters.slice(1).join(" and ")})` : ""}`,
      ),
      minute: this.minute,
      heading: this.heading,
      far: this.farStats,
      fire: this.fire.map((x) => x.figures).filter(Boolean),
      bytes: {
        geometry,
        atlas,
        setting,
        shadow,
        drawn,
        fire,
        total: geometry + atlas + setting + drawn + shadow + fire,
      },
      pxPerMetre: k,
      rigShare: (this.truck * k) / this.height,
      width: this.width,
      height: this.height,
    };
  }

  dispose(): void {
    this.disposed = true;
    this.ship.dispose();
    for (const n of this.near) n.built.dispose();
    for (const slot of this.shadows) {
      slot.target.depthTexture?.dispose();
      slot.target.dispose();
    }
    this.shadowDepth?.dispose();
    this.farBoards?.dispose();
    for (const layer of this.fire) layer.dispose();
    this.painter?.dispose();
    this.sea?.dispose();
    this.sky?.dispose();
    this.renderer.dispose();
  }
}
