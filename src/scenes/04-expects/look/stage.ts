import {
  Group,
  LinearSRGBColorSpace,
  PerspectiveCamera,
  Scene,
  WebGLRenderer,
} from "three";
import type { V3 } from "@/scenes/03-fleets/look/math";
import {
  applyFrame,
  type EyeId,
  FRAMES,
  type FrameId,
  frameView,
  pxPerMetre,
} from "./frames";
import { type Depth, NOON, type NoonLight, Painting } from "./paint";
import { NoonSea } from "./sea/NoonSea";
import { NoonSky } from "./sea/NoonSky";
import { type BuiltShip, buildVictory } from "./ship";
import { shipYaw } from "./space";
import {
  VICTORY_HEADING,
  VICTORY_SAMPLE,
  VICTORY_TYPE,
  type VictoryState,
} from "./victory";

/**
 * The stage of scene 4's look (A2 part 1): one WebGL canvas with the sky,
 * the sea and the Victory at noon as painted geometry, seen through one of
 * the chronology's frames. The lab page drives it on the shared ticker; it
 * owns no clock and allocates nothing per frame.
 */

export interface StageOptions {
  frame: FrameId;
  eye: EyeId;
  depth: Depth;
  light?: NoonLight;
  state?: VictoryState;
  /** Overrides of the frame, for looking about: the eye's bearing from her bow, its distance and height. */
  bearing?: number;
  distance?: number;
  height?: number;
  /** The sea and the sky drawn (off: the ship alone on a flat ground, for counting her own cost). */
  setting?: boolean;
}

export interface StageStats {
  calls: number;
  triangles: number;
  /** The ship's own figures (`ship.ts`). */
  ship: BuiltShip["stats"];
  /** Bytes on the GPU: the ship's buffers and atlas, the sea's and the sky's textures, the shadow's map. */
  bytes: {
    geometry: number;
    atlas: number;
    setting: number;
    shadow: number;
    total: number;
  };
  /** Device px a metre at the ship's middle, and her rig's height as a share of the frame's. */
  pxPerMetre: number;
  rigShare: number;
  width: number;
  height: number;
}

export class LookStage {
  readonly renderer: WebGLRenderer;
  readonly scene = new Scene();
  readonly camera = new PerspectiveCamera(40, 16 / 9, 2, 60000);
  readonly painting: Painting;
  readonly options: StageOptions;
  private readonly ship: BuiltShip;
  private readonly yaw = new Group();
  private readonly motion = new Group();
  private readonly sea: NoonSea | null;
  private readonly sky: NoonSky | null;
  private width = 1;
  private height = 1;
  private readonly at: V3 = [0, 0, 0];
  private readonly truck: number;

  constructor(canvas: HTMLCanvasElement, options: StageOptions) {
    this.options = options;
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
    this.painting = new Painting(options.light ?? NOON, options.depth);

    const setting = options.setting !== false;
    this.sky = setting ? new NoonSky(this.painting) : null;
    this.sea = setting ? new NoonSea(this.painting) : null;
    if (this.sky) this.scene.add(this.sky.object);
    if (this.sea) this.scene.add(this.sea.object);

    this.ship = buildVictory(
      this.painting,
      options.state ?? VICTORY_SAMPLE,
      renderer.capabilities.getMaxAnisotropy(),
    );
    const spec = VICTORY_TYPE.spec;
    this.truck = Math.max(...spec.rig.masts.map((m) => m.truckY));
    // Her middle on the waterline is the group's origin: she heaves, rolls
    // and pitches about it.
    this.ship.object.position.set(-spec.hull.waterlineLength / 2, 0, 0);
    this.motion.add(this.ship.object);
    this.yaw.add(this.motion);
    this.yaw.rotation.y = shipYaw(VICTORY_HEADING);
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

    const view = frameView(f, o.eye, this.at, VICTORY_HEADING, {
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
    this.sky?.update(time, this.camera);
    this.sea?.update(time, this.camera);
    this.renderer.render(this.scene, this.camera);
  }

  stats(): StageStats {
    const o = this.options;
    const f = FRAMES[o.frame];
    const info = this.renderer.info.render;
    const k = pxPerMetre(f.vfov, this.height, o.distance ?? f.distance);
    const setting = (this.sea?.bytes ?? 0) + (this.sky?.bytes ?? 0);
    const s = this.ship.stats;
    return {
      calls: info.calls,
      triangles: info.triangles,
      ship: s,
      bytes: {
        geometry: s.geometryBytes,
        atlas: s.atlasBytes,
        setting,
        shadow: 0,
        total: s.geometryBytes + s.atlasBytes + setting,
      },
      pxPerMetre: k,
      rigShare: (this.truck * k) / this.height,
      width: this.width,
      height: this.height,
    };
  }

  dispose(): void {
    this.ship.dispose();
    this.sea?.dispose();
    this.sky?.dispose();
    this.renderer.dispose();
  }
}
