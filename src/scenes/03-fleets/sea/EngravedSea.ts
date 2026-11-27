import {
  BufferAttribute,
  BufferGeometry,
  CustomBlending,
  DoubleSide,
  DynamicDrawUsage,
  GLSL3,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  Matrix4,
  Mesh,
  OneFactor,
  OneMinusSrcAlphaFactor,
  ShaderMaterial,
  Vector2,
  Vector3,
} from "three";
import type { ChartLayer, FrameInfo } from "@/components/chart";
import type { TerrainField } from "@/components/chart/terrain/field";
import { keptRanges, sendRange } from "../ranges";
import type { ShipSprites } from "../sprites/ShipSprites";
import {
  HULL_FRAGMENT,
  HULL_VERTEX,
  SEA_FRAGMENT,
  SEA_VERTEX,
} from "./shaders";

/**
 * Scene 3's engraved sea (docs/scene-03-sea-and-close-ups-brief.md): a
 * layer over the chart's own sea, which it does not touch. Two draws, both
 * named "engraved-sea":
 *
 * - the surface: one triangle over the screen; each pixel finds its own
 *   point of the sea plane along its ray (no mesh, so nothing swims) and
 *   draws the swell, the chop and the sun's road there (`shaders.ts`);
 * - the water at each hull: a quad on the sea under each ship whose drawing
 *   shows, with her ripple strokes and her shade in the wash, measured in
 *   pixels from her waterline as it lies on screen, so they ride with her.
 *
 * The engraved water lives where the chart's sea reads as a flat gradient:
 * with the eye under `BAND[0]` km it is whole, by `BAND[1]` it has faded
 * into the chart's sea, and above that it is not drawn at all (scene 2's
 * last frame, 6.5 km up, has nothing of it).
 *
 * One scroll position, one frame: the swell's phase is the host's `phase`
 * (the scroll), nothing here reads the clock. The one thing that depends
 * on the way there is the smear of the strokes by the eye's own motion
 * since the last frame (a shutter's blur, so a fast scroll softens the
 * strokes to tone instead of strobing them); `resting` leaves it out, for
 * frames and checks.
 */

/** The eye's heights between which the engraved water gives way to the chart's sea, km. */
export const BAND: readonly [number, number] = [1.1, 3.2];
/** The swell's run to the east for one unit of `phase` (a screen of scroll), km. */
const DRIFT_KM = 0.03;
/** A ship's main truck on screen from which her water shows, and by which it is whole, CSS px. */
const HULL_FROM: readonly [number, number] = [32, 64];
const MAX_HULLS = 80;
const DEG = Math.PI / 180;

export interface SeaShip {
  /** World km. */
  x: number;
  y: number;
  /** Her head, degrees from north. */
  heading: number;
  /** Her waterline's length and her breadth, m. */
  length: number;
  beam: number;
  /** Her way through the water, 0 (lying to) to 1 (about three knots). */
  way: number;
}

export interface SeaOptions {
  /** A point near the fleets, world km: the strokes are reckoned from it. */
  origin: readonly [number, number];
  /** Latitude of the ships, degrees: real metres per world km. */
  latitude: number;
}

/** out = a ka + b kb. */
const mix3 = (
  out: Vector3,
  a: Vector3,
  ka: number,
  b: Vector3,
  kb: number,
): Vector3 =>
  out.set(a.x * ka + b.x * kb, a.y * ka + b.y * kb, a.z * ka + b.z * kb);

const smooth = (e0: number, e1: number, x: number): number => {
  const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
};

const BLEND = {
  glslVersion: GLSL3,
  transparent: true,
  depthTest: false,
  depthWrite: false,
  blending: CustomBlending,
  blendSrc: OneFactor,
  blendDst: OneMinusSrcAlphaFactor,
  blendSrcAlpha: OneFactor,
  blendDstAlpha: OneMinusSrcAlphaFactor,
} as const;

export class EngravedSea implements ChartLayer {
  readonly surface: Mesh<BufferGeometry, ShaderMaterial>;
  readonly hulls: Mesh<InstancedBufferGeometry, ShaderMaterial>;
  /** The scroll, in screens: the swell's phase. Set by the host each frame. */
  phase = 0;
  /**
   * How far the sea's wash has come in under the strokes, 0 to 1 (1 the
   * finished print): the wash's body and the swell's shade and light; the
   * strokes are the ink's, and stay. Set by the host (scene 3's way down
   * from the chart).
   */
  colour = 1;
  /** Each frame by its view alone (no smear by the eye's motion): for frames and checks. */
  resting = false;
  /** Measurement only: false leaves the whole layer undrawn (its cost A/B, a frame with and without). */
  enabled = true;
  /** How far the engraved water shows this frame (0 above the band). */
  strength = 0;
  /** Hulls with their water drawn this frame. */
  hullCount = 0;

  private readonly origin: Vector2;
  private readonly kmPerM: number;
  private ships: SeaShip[] = [];
  private sprites: ShipSprites | null = null;
  private readonly viewProj = new Matrix4();
  private readonly prevViewProj = new Matrix4();
  private readonly shift = new Matrix4();
  private hasPrev = false;
  private readonly eye = new Vector3();
  private readonly right = new Vector3();
  private readonly up = new Vector3();
  private readonly fwd = new Vector3();
  private readonly dark = new Vector3();
  private readonly pale = new Vector3();
  private readonly glint = new Vector3();
  private readonly wash = new Vector3();
  private readonly shade = new Vector3();
  private readonly sunXY = new Vector2();
  private readonly aPlace: Float32Array;
  private readonly aDims: Float32Array;
  private readonly aLook: Float32Array;
  private readonly attrs: InstancedBufferAttribute[];
  private readonly ranges = keptRanges(3);

  constructor(field: TerrainField, options: SeaOptions) {
    this.origin = new Vector2(options.origin[0], options.origin[1]);
    this.kmPerM = 1 / (1000 * Math.cos(options.latitude * DEG));

    const triangle = new BufferGeometry();
    triangle.setAttribute(
      "position",
      new BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3),
    );
    this.surface = new Mesh(
      triangle,
      new ShaderMaterial({
        ...BLEND,
        vertexShader: SEA_VERTEX,
        fragmentShader: SEA_FRAGMENT,
        uniforms: {
          ...field.uniforms,
          uEye: { value: this.eye },
          uRight: { value: this.right },
          uUp: { value: this.up },
          uFwd: { value: this.fwd },
          uTan: { value: new Vector2(1, 1) },
          uOrigin: { value: this.origin },
          uViewport: { value: new Vector2(1, 1) },
          uPrevViewProj: { value: this.prevViewProj },
          uDpr: { value: 1 },
          uHazeVisibility: { value: 100 },
          uStrength: { value: 0 },
          uDrift: { value: 0 },
          uSunDir: { value: new Vector3(0, 1, 0.07) },
          uSunPath: { value: 1 },
          uLit: { value: 0 },
          uDark: { value: this.dark },
          uPale: { value: this.pale },
          uGlint: { value: this.glint },
          uWash: { value: this.wash },
          uColour: { value: 1 },
        },
      }),
    );
    this.surface.name = "engraved-sea";
    this.surface.frustumCulled = false;
    // Over the chart's sea and the sky, under everything laid on the sea.
    this.surface.renderOrder = 11;
    this.surface.visible = false;

    const quad = new InstancedBufferGeometry();
    quad.setAttribute(
      "position",
      new BufferAttribute(
        new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]),
        3,
      ),
    );
    quad.setIndex(new BufferAttribute(new Uint16Array([0, 1, 2, 0, 2, 3]), 1));
    this.aPlace = new Float32Array(MAX_HULLS * 4);
    this.aDims = new Float32Array(MAX_HULLS * 4);
    this.aLook = new Float32Array(MAX_HULLS * 4);
    this.attrs = [
      new InstancedBufferAttribute(this.aPlace, 4),
      new InstancedBufferAttribute(this.aDims, 4),
      new InstancedBufferAttribute(this.aLook, 4),
    ];
    for (const a of this.attrs) a.setUsage(DynamicDrawUsage);
    quad.setAttribute("aPlace", this.attrs[0]);
    quad.setAttribute("aDims", this.attrs[1]);
    quad.setAttribute("aLook", this.attrs[2]);
    quad.instanceCount = 0;
    this.hulls = new Mesh(
      quad,
      new ShaderMaterial({
        ...BLEND,
        // Seen from either side of the quad's winding, whatever her head.
        side: DoubleSide,
        vertexShader: HULL_VERTEX,
        fragmentShader: HULL_FRAGMENT,
        uniforms: {
          uViewProj: { value: this.viewProj },
          uEye: { value: this.eye },
          uDpr: { value: 1 },
          uHazeVisibility: { value: 100 },
          uStrength: { value: 0 },
          uSunXY: { value: this.sunXY },
          uDark: { value: this.dark },
          uPale: { value: this.pale },
          uShade: { value: this.shade },
        },
      }),
    );
    this.hulls.name = "engraved-sea";
    this.hulls.frustumCulled = false;
    this.hulls.renderOrder = 12;
    this.hulls.visible = false;
  }

  /**
   * The ships whose water is drawn, in the drawings' layer's order: each
   * shows her water as far as her drawing shows at her own size and place.
   * Add this layer to the chart after the drawings' layer, so it reads this
   * frame's.
   */
  setShips(ships: SeaShip[], sprites: ShipSprites | null): void {
    this.ships = ships.slice(0, MAX_HULLS);
    this.sprites = sprites;
  }

  /** Moves ship i (world km, heading degrees), as the drawings' layer's `place`. */
  place(i: number, x: number, y: number, heading: number): void {
    const s = this.ships[i];
    if (!s) return;
    s.x = x;
    s.y = y;
    s.heading = heading;
  }

  update(frame: FrameInfo): void {
    const z = frame.eye.z;
    const strength = 1 - smooth(BAND[0], BAND[1], z);
    this.strength = strength;
    if (strength <= 0) {
      this.surface.visible = false;
      this.hulls.visible = false;
      this.hullCount = 0;
      this.hasPrev = false;
      return;
    }
    const camera = frame.camera;
    const ox = this.origin.x;
    const oy = this.origin.y;
    // The view of the sea plane as reckoned from the origin; the last
    // frame's is this one's "before", for the strokes' smear.
    if (this.hasPrev) this.prevViewProj.copy(this.viewProj);
    this.viewProj
      .multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
      .multiply(this.shift.makeTranslation(ox, oy, 0));
    if (this.resting || !this.hasPrev) this.prevViewProj.copy(this.viewProj);
    this.hasPrev = true;
    const e = camera.matrixWorld.elements;
    this.right.set(e[0], e[1], e[2]);
    this.up.set(e[4], e[5], e[6]);
    this.fwd.set(-e[8], -e[9], -e[10]);
    this.eye.set(frame.eye.x - ox, frame.eye.y - oy, z);

    // (Switched off for a measurement, it still follows the view, so the
    // next frame drawn with it has its "before".)
    this.surface.visible = this.enabled;
    if (!this.enabled) {
      this.hulls.visible = false;
      this.hullCount = 0;
      return;
    }

    const light = frame.light;
    // The strokes' inks and the washes, from the chart's own light: the
    // dark ink a deepened sea with a little of the chart's ink, the pale
    // ink the chart's pale ink warmed by the hour.
    mix3(this.dark, light.seaDeep, 0.45 * 0.75, light.ink, 0.25);
    mix3(this.pale, light.inkPale, 0.75, light.glowColor, 0.25);
    mix3(this.glint, light.glowColor, 0.65, light.glowColor, 0).addScalar(0.35);
    this.wash.copy(light.seaShallow);
    mix3(this.shade, light.seaDeep, 0.3 * 0.5, light.ink, 0.5);
    const sun = light.sunDir;
    const flat = Math.hypot(sun.x, sun.y) || 1;
    this.sunXY.set(sun.x / flat, sun.y / flat);

    const tan = Math.tan((camera.fov * Math.PI) / 360);
    const u = this.surface.material.uniforms;
    (u.uTan.value as Vector2).set(tan * camera.aspect, tan);
    (u.uViewport.value as Vector2).set(frame.width, frame.height);
    u.uDpr.value = frame.dpr;
    u.uHazeVisibility.value = frame.hazeVisibility;
    u.uStrength.value = strength;
    u.uColour.value = this.colour;
    u.uDrift.value = this.phase * DRIFT_KM;
    (u.uSunDir.value as Vector3).copy(sun);
    u.uSunPath.value = 1 - light.night;
    // The swell runs east: its faces toward a sun in the east are lit.
    u.uLit.value = (Math.PI / 2) * 0.6 * sun.x;

    this.updateHulls(frame, strength);
  }

  /** The water at the hulls: one quad for each ship whose drawing shows at her own size. */
  private updateHulls(frame: FrameInfo, strength: number): void {
    const sprites = this.sprites;
    let count = 0;
    if (sprites) {
      const from = HULL_FROM[0] * frame.dpr;
      const full = HULL_FROM[1] * frame.dpr;
      const ex = frame.eye.x;
      const ey = frame.eye.y;
      const ez = frame.eye.z;
      const n = Math.min(this.ships.length, sprites.truckPx.length);
      for (let i = 0; i < n; i++) {
        const truck = sprites.truckPx[i];
        const drawn = sprites.drawnAlpha[i];
        if (drawn <= 0.004 || truck <= from) continue;
        // Only as far as her drawing stands at her own size and place (on
        // the way in it stands at her glyph's).
        const shownTruck = sprites.dispTruck[i];
        const ratio = shownTruck > 0 ? Math.abs(shownTruck / truck - 1) : 1;
        const off =
          Math.hypot(
            sprites.dispX[i] - sprites.ownX[i],
            sprites.dispY[i] - sprites.ownY[i],
          ) / truck;
        const alpha =
          drawn *
          smooth(from, full, truck) *
          (1 - smooth(0.06, 0.2, ratio)) *
          (1 - smooth(0.04, 0.12, off));
        if (alpha <= 0.004) continue;
        const sh = this.ships[i];
        const dh = Math.hypot(ex - sh.x, ey - sh.y);
        const dist = Math.hypot(dh, ez);
        // The quad reaches as far over the sea as her strokes reach on
        // screen, seen at this slant.
        const kmPerPx = dist / frame.pxPerRadian;
        const slant = Math.max(0.03, ez / Math.max(dist, 1e-6));
        const reach = Math.min(0.6, (0.21 * truck * kmPerPx) / slant) * 1.15;
        const h = sh.heading * DEG;
        const o = count * 4;
        this.aPlace[o] = sh.x - this.origin.x;
        this.aPlace[o + 1] = sh.y - this.origin.y;
        this.aPlace[o + 2] = Math.sin(h);
        this.aPlace[o + 3] = Math.cos(h);
        this.aDims[o] = 0.5 * sh.length * this.kmPerM;
        this.aDims[o + 1] = 0.5 * sh.beam * this.kmPerM;
        this.aDims[o + 2] = reach;
        this.aDims[o + 3] = alpha;
        this.aLook[o] = truck;
        this.aLook[o + 1] = i * 7 + 3;
        this.aLook[o + 2] = sh.way;
        this.aLook[o + 3] = 1 / kmPerPx;
        count++;
      }
    }
    this.hullCount = count;
    this.hulls.geometry.instanceCount = count;
    this.hulls.visible = count > 0;
    if (count > 0) {
      for (let j = 0; j < this.attrs.length; j++)
        sendRange(this.attrs[j], this.ranges[j], count * 4);
      const u = this.hulls.material.uniforms;
      u.uDpr.value = frame.dpr;
      u.uHazeVisibility.value = frame.hazeVisibility;
      u.uStrength.value = strength;
    }
  }

  dispose(): void {
    this.surface.geometry.dispose();
    this.surface.material.dispose();
    this.hulls.geometry.dispose();
    this.hulls.material.dispose();
  }
}
