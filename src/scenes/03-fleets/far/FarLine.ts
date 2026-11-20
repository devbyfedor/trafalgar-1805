import {
  BufferAttribute,
  DoubleSide,
  DynamicDrawUsage,
  GLSL3,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  Mesh,
  RawShaderMaterial,
  Sphere,
  Vector2,
  Vector3,
} from "three";
import type { ChartLayer, FrameInfo, Glyphs } from "@/components/chart";

/**
 * The enemy on the horizon, against the light (docs/decisions.md, "Scene 3,
 * A4 part 2", "The enemy against the light"): in scene 3's low views of the
 * first two hours the combined fleet lies 17 to 28 km off, toward the sun.
 * The chart's glyph layout lays none of its ships there (each is a few
 * pixels tall, deep in the haze, and of a crowd the smaller yields), so the
 * hero view had an empty horizon where scene 1 shows a line of dark ships
 * under the glow. Here each far ship of that fleet is a small dark
 * silhouette at her own place: three masts of sail over a hull, backlit
 * (the nearer the darker, the farther the paler, as scene 1's enemy line is
 * filled), a little larger than life as scene 1's is, never under 5 CSS px.
 *
 * Only while the fleet is seen against the light and far off: from an eye
 * low over the sea (`LOW_KM`), for ships beyond `FAR_KM`, and until the
 * fleet wears (`strength`, the host's, by the clock: after the wear its
 * sails are lit from the British side and its ships are the chart's glyphs
 * and the drawings, as before). Where a silhouette shows, the ship's glyph
 * gives way to it through the glyph layer's veil (the drawings' layer's:
 * this layer's update comes after it and before the glyphs'), so no ship is
 * drawn twice.
 *
 * One draw call, the mesh named "far-line"; placed on the CPU each frame in
 * screen space; no allocation per frame.
 */

/** The eye's heights between which the silhouettes give way to the chart's glyphs, world km. */
const LOW_KM: readonly [number, number] = [0.6, 1.4];
/** A ship's distance from the eye from which she is a silhouette, and by which wholly, world km. */
const FAR_KM: readonly [number, number] = [9, 13];
/** Her silhouette's height against her own on screen, and its least, CSS px. */
const LARGER = 1.7;
const LEAST_PX = 5;
/** The haze's reach for a silhouette, in the chart's visibility distances (backlit masts read farther than a lit hull's detail). */
const HAZE_REACH = 1.6;
/** The least a silhouette narrows to end-on. */
const NARROW = 0.35;
/** Scene 1's enemy line: its nearer and its farther fill (01-dawn/layers/Fleets.tsx, enemyFill). */
const NEAR_FILL = 0x545866;
const FAR_FILL = 0x7a7a86;
/** The distances between which the fill goes from the nearer to the farther, world km. */
const FILL_KM: readonly [number, number] = [14, 28];

const VERTEX = /* glsl */ `
precision highp float;
in vec2 position;
// Her waterline amidships (device px from the top left), her height and her
// width (negative: bows to the left).
in vec4 iAt;
// Opacity, and how far toward the farther fill.
in vec2 iLook;
uniform vec2 uViewport;
out vec2 vP;
out vec2 vSize;
flat out vec2 vLook;
void main() {
  float w = abs(iAt.w);
  // A pixel of margin for the edge's coverage.
  vec2 size = vec2(w, iAt.z) + 2.0;
  vec2 local = vec2(position.x - 0.5, position.y) * size - vec2(0.0, 1.0);
  vec2 px = iAt.xy + vec2(local.x, -local.y);
  vP = vec2(local.x * sign(iAt.w), local.y);
  vSize = vec2(w, iAt.z);
  vLook = iLook;
  gl_Position = vec4(px.x / uViewport.x * 2.0 - 1.0, 1.0 - px.y / uViewport.y * 2.0, 0.0, 1.0);
}
`;

const FRAGMENT = /* glsl */ `
precision highp float;
uniform vec3 uNear;
uniform vec3 uFar;
in vec2 vP;
in vec2 vSize;
flat in vec2 vLook;
out vec4 fragColor;

// A mast's sails: a column from the hull to its truck, narrowing upward.
float mast(vec2 p, float x, float top) {
  float foot = 0.15 * vSize.y;
  float head = top * vSize.y;
  float t = clamp((p.y - foot) / max(head - foot, 1e-3), 0.0, 1.0);
  float hw = vSize.x * mix(0.15, 0.07, t);
  float d = max(abs(p.x - x * vSize.x) - hw, max(foot - p.y, p.y - head));
  return clamp(0.5 - d, 0.0, 1.0);
}

void main() {
  // The hull, then the three masts (bows to the right).
  vec2 h = abs(vP - vec2(0.0, 0.085 * vSize.y)) - vec2(0.47 * vSize.x, 0.075 * vSize.y);
  float cover = clamp(0.5 - max(h.x, h.y), 0.0, 1.0);
  cover = max(cover, mast(vP, 0.27, 0.9));
  cover = max(cover, mast(vP, 0.0, 1.0));
  cover = max(cover, mast(vP, -0.28, 0.78));
  float a = cover * vLook.x;
  if (a < 0.004) discard;
  fragColor = vec4(mix(uNear, uFar, vLook.y) * a, a);
}
`;

const smooth = (e0: number, e1: number, x: number): number => {
  const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
};

const hex = (out: Vector3, value: number): Vector3 =>
  out.set(
    ((value >> 16) & 255) / 255,
    ((value >> 8) & 255) / 255,
    (value & 255) / 255,
  );

/** A ship as the layer reads her each frame (the host's own records, moved by it). */
export interface FarShip {
  /** World km. */
  x: number;
  y: number;
  /** Degrees from north. */
  heading: number;
}

export class FarLine implements ChartLayer {
  readonly mesh: Mesh<InstancedBufferGeometry, RawShaderMaterial>;
  /** How far the layer shows, 0 to 1: the host's, by the story's clock. */
  strength = 0;
  /** Silhouettes drawn this frame, and each ship's share this frame (checks). */
  count = 0;
  readonly shown: Float32Array;

  private readonly aAt: Float32Array;
  private readonly aLook: Float32Array;
  private readonly attrs: InstancedBufferAttribute[];
  private readonly v = new Vector3();

  /**
   * `ships` in the host's order, `far[i]` 1 for a ship the layer may draw
   * (the combined fleet's), `marks[i]` her mark among `glyphs` (or -1) and
   * `truck[i]` her main truck's height above the water, m; `mPerKm` real
   * metres a world km at the fleets' latitude.
   */
  constructor(
    private readonly ships: readonly FarShip[],
    private readonly far: Uint8Array,
    private readonly marks: Int32Array,
    private readonly truck: Float32Array,
    private readonly glyphs: Glyphs,
    private readonly mPerKm: number,
  ) {
    const n = ships.length;
    this.shown = new Float32Array(n);
    const g = new InstancedBufferGeometry();
    g.setAttribute(
      "position",
      new BufferAttribute(new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), 2),
    );
    g.setIndex([0, 2, 1, 1, 2, 3]);
    this.aAt = new Float32Array(n * 4);
    this.aLook = new Float32Array(n * 2);
    this.attrs = [
      new InstancedBufferAttribute(this.aAt, 4),
      new InstancedBufferAttribute(this.aLook, 2),
    ];
    for (const a of this.attrs) a.setUsage(DynamicDrawUsage);
    g.setAttribute("iAt", this.attrs[0]);
    g.setAttribute("iLook", this.attrs[1]);
    g.instanceCount = 0;
    // Placed in screen space by its own vertex shader: never culled, never measured.
    g.boundingSphere = new Sphere(new Vector3(), Number.POSITIVE_INFINITY);
    this.mesh = new Mesh(
      g,
      new RawShaderMaterial({
        glslVersion: GLSL3,
        vertexShader: VERTEX,
        fragmentShader: FRAGMENT,
        transparent: true,
        premultipliedAlpha: true,
        depthTest: false,
        depthWrite: false,
        // (Its quad runs up the screen: either winding.)
        side: DoubleSide,
        uniforms: {
          uViewport: { value: new Vector2(1, 1) },
          uNear: { value: hex(new Vector3(), NEAR_FILL) },
          uFar: { value: hex(new Vector3(), FAR_FILL) },
        },
      }),
    );
    this.mesh.name = "far-line";
    this.mesh.frustumCulled = false;
    // With the ships' glyphs (25), under the drawings (25.5).
    this.mesh.renderOrder = 24.9;
    this.mesh.visible = false;
  }

  update(frame: FrameInfo): void {
    const eye = frame.eye;
    const all =
      this.strength *
      (1 - smooth(LOW_KM[0], LOW_KM[1], eye.z)) *
      (1 - smooth(0.5, 0.95, frame.light.night));
    let k = 0;
    if (all > 0.004) {
      const camera = frame.camera;
      const w = camera.matrixWorld.elements;
      const across = Math.hypot(w[0], w[1]) || 1;
      const rx = w[0] / across;
      const ry = w[1] / across;
      const reach = frame.hazeVisibility * HAZE_REACH;
      const least = LEAST_PX * frame.dpr;
      const veil = this.glyphs.veil;
      for (let i = 0; i < this.ships.length; i++) {
        this.shown[i] = 0;
        if (!this.far[i]) continue;
        const sh = this.ships[i];
        const dx = sh.x - eye.x;
        const dy = sh.y - eye.y;
        const dist = Math.hypot(dx, dy, eye.z);
        const share = all * smooth(FAR_KM[0], FAR_KM[1], dist);
        if (share <= 0.004) continue;
        // Her glyph gives way as far as her silhouette shows.
        const m = this.marks[i];
        if (veil && m >= 0) veil[m] *= 1 - share;
        const p = this.v
          .set(sh.x, sh.y, 0)
          .applyMatrix4(camera.matrixWorldInverse);
        const depth = -p.z;
        if (depth <= 0.001) continue;
        p.applyMatrix4(camera.projectionMatrix);
        const sx = ((p.x + 1) / 2) * frame.width;
        const sy = ((1 - p.y) / 2) * frame.height;
        const own = (this.truck[i] * frame.pxPerRadian) / (depth * this.mPerKm);
        const h = Math.max(least, own * LARGER);
        if (sx < -h || sx > frame.width + h || sy < -h || sy > frame.height + h)
          continue;
        const hz = dist / reach;
        const alpha = share * Math.exp(-hz * hz);
        if (alpha <= 0.004) continue;
        const a = sh.heading * (Math.PI / 180);
        const facing = Math.sin(a) * rx + Math.cos(a) * ry;
        const width =
          h *
          0.95 *
          (NARROW + (1 - NARROW) * Math.abs(facing)) *
          (facing < 0 ? -1 : 1);
        const o = k * 4;
        // (On whole pixels: a silhouette a few pixels tall keeps its edges.)
        this.aAt[o] = Math.round(sx);
        this.aAt[o + 1] = Math.round(sy);
        this.aAt[o + 2] = h;
        this.aAt[o + 3] = width;
        this.aLook[k * 2] = alpha;
        this.aLook[k * 2 + 1] = smooth(FILL_KM[0], FILL_KM[1], dist);
        this.shown[i] = alpha;
        k++;
      }
    } else if (this.count > 0) this.shown.fill(0);
    this.count = k;
    this.mesh.geometry.instanceCount = k;
    this.mesh.visible = k > 0;
    if (k > 0) {
      (this.mesh.material.uniforms.uViewport.value as Vector2).set(
        frame.width,
        frame.height,
      );
      this.attrs[0].clearUpdateRanges();
      this.attrs[0].addUpdateRange(0, k * 4);
      this.attrs[0].needsUpdate = true;
      this.attrs[1].clearUpdateRanges();
      this.attrs[1].addUpdateRange(0, k * 2);
      this.attrs[1].needsUpdate = true;
    }
  }

  dispose(): void {
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
  }
}
