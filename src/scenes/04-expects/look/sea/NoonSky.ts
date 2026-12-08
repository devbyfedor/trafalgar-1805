import {
  BufferAttribute,
  BufferGeometry,
  DoubleSide,
  GLSL3,
  Group,
  Mesh,
  type Object3D,
  type PerspectiveCamera,
  ShaderMaterial,
} from "three";
import { NOON, PAINT_GLSL, type Painting } from "../paint";
import { buildClouds } from "./clouds";

/**
 * The sky at noon, 21 October 1805 (docs/history-notes.md, "Smoke, fire and
 * the sea at noon": a misty, sunny noon, broken cloud, a hazy horizon all
 * round), as scene 1 paints a sky: flat gradients and flat-shaded cloud
 * shapes.
 *
 * - The air: one triangle over the whole frame, behind everything: a pale,
 *   slightly milky blue, lighter and warmer toward the horizon, where it is
 *   the haze's own colour (what the far sea goes to, so the two meet
 *   without a seam). At depth 2 the haze lies on the horizon as two flat
 *   bands with crisp upper edges, and the sky is lighter round the sun (no
 *   disc, no rays: in the samples' frames the sun stands behind the
 *   camera and above the frame).
 * - The clouds (`clouds.ts`): geometry standing in the world, drawn before
 *   the sea and the ships; they drift round very slowly on the idle clock.
 */

/** The clouds' drift, radians a second about the scene's middle. */
const DRIFT = 0.00022;

const SKY_VERTEX = /* glsl */ `
out vec3 vDir;
void main() {
  vec4 far = inverse(projectionMatrix) * vec4(position.xy, 1.0, 1.0);
  vDir = mat3(inverse(viewMatrix)) * (far.xyz / far.w);
  gl_Position = vec4(position.xy, 1.0, 1.0);
}`;

/**
 * The sky's colour along a direction, by its height above the horizon as
 * the frame shows it (the camera is level, so the gradient lies straight
 * across the frame, as scene 1's does, however wide the frame).
 */
const AIR_GLSL = /* glsl */ `
float frameHeight(vec3 d) {
  vec3 ahead = normalize(vec3(-viewMatrix[0][2], 0.0, -viewMatrix[2][2]));
  return degrees(atan(d.y / max(dot(d, ahead), 0.05)));
}
vec3 airColour(vec3 d, float rich) {
  float e = max(frameHeight(d), 0.0);
  vec3 warm = mix(uHazeCol, toLinear(vec3(0.90, 0.89, 0.86)), 0.55);
  vec3 low = toLinear(vec3(0.73, 0.83, 0.90));
  vec3 mid = toLinear(vec3(0.57, 0.72, 0.86));
  vec3 high = toLinear(vec3(0.42, 0.62, 0.83));
  vec3 c = mix(uHazeCol, warm, smoothstep(0.0, 2.2, e));
  c = mix(c, low, smoothstep(1.5, 9.0, e));
  c = mix(c, mid, smoothstep(6.0, 24.0, e));
  c = mix(c, high, smoothstep(20.0, 60.0, e));
  // Toward the sun's azimuth, and gone some 60° to either side of it.
  vec2 flat_ = d.xz / max(length(d.xz), 1e-5);
  float sunward = dot(flat_, normalize(uSun.xz));
  float toward = smoothstep(0.5, 0.985, sunward);
  // Depth 2: the haze on the horizon, two flat bands under the warm air,
  // their upper edges crisp; on the sun's half of the horizon, where the
  // haze is bright, they melt upward into the air instead (below). They
  // melt over a wider arc than the haze brightens, so that a frame turned
  // to the sun holds no band at all: one that stopped in mid-frame left
  // half a stripe beside the ships.
  float melt = smoothstep(-0.2, 0.5, sunward);
  vec3 band = mix(mix(uHazeCol, warm, 0.42), mix(uHazeCol, warm, 0.8),
    mix(edge(0.8, e), smoothstep(0.2, 1.8, e), melt));
  c = mix(c, band, rich * mix(1.0 - edge(1.9, e), 1.0 - smoothstep(0.7, 3.4, e), melt));
  // Toward the sun the haze on the horizon is brighter: the bright haze of
  // the south the Royal Sovereign stood dark against (A1's ruling):
  // brightest on the horizon and melting upward into the air over some
  // four degrees, with no edge (the owner's fix 3 of session 88: under two
  // crisp level tops, 2.1° and 0.95° up, it read as a stripe behind the
  // ships), brightening toward the sun's azimuth and gone some 60° to
  // either side of it, smoothly along the horizon as scene 1's sky changes;
  // no path, no glow. (Tops that rose toward the sun lay as one slanted
  // line across a frame turned some 30° from it, a tilted horizon: session
  // 87, the lead.)
  float under = 1.0 - smoothstep(0.5, 4.2, e);
  float core = 1.0 - smoothstep(0.0, 2.2, e);
  vec3 glare = toLinear(vec3(0.955, 0.95, 0.925));
  vec3 bright = mix(mix(uHazeCol, warm, 0.6), glare, 0.4);
  c = mix(c, bright, under * toward);
  c = mix(c, glare, core * toward * toward * 0.55);
  return c;
}`;

const SKY_FRAGMENT = /* glsl */ `
${PAINT_GLSL}
${AIR_GLSL}
in vec3 vDir;
out vec4 outColour;
void main() {
  vec3 d = normalize(vDir);
  float rich = step(1.5, uDepth);
  vec3 c = airColour(d, rich);
  // Lighter round the sun: a patch of bright sky, no disc.
  float toSun = max(dot(d, uSun), 0.0);
  vec3 glow = mix(uSunCol, vec3(1.0), 0.5);
  c = mix(c, glow, 0.5 * pow(toSun, 5.0) + 0.25 * pow(toSun, 40.0));
  outColour = vec4(toSrgb(c), 1.0);
}`;

const CLOUD_VERTEX = /* glsl */ `
uniform float uDepth;
in vec2 aTone;
out vec3 vWorld;
out vec2 vTone;
void main() {
  vec4 w = modelMatrix * vec4(position, 1.0);
  vWorld = w.xyz;
  vTone = aTone;
  gl_Position = projectionMatrix * viewMatrix * w;
  // The half tone is depth 2's alone.
  if (aTone.x > 0.5 && aTone.x < 1.5 && uDepth < 1.5) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
}`;

const CLOUD_FRAGMENT = /* glsl */ `
${PAINT_GLSL}
${AIR_GLSL}
in vec3 vWorld;
in vec2 vTone;
out vec4 outColour;
void main() {
  float rich = step(1.5, uDepth);
  // A cloud standing toward the sun shows its shaded side.
  float back = max(vTone.y, 0.0);
  vec3 lit = mix(toLinear(vec3(0.965, 0.955, 0.925)), toLinear(vec3(0.90, 0.92, 0.94)), back);
  vec3 halfTone = mix(toLinear(vec3(0.86, 0.89, 0.92)), toLinear(vec3(0.80, 0.84, 0.89)), back);
  vec3 shade = mix(toLinear(vec3(0.70, 0.76, 0.84)), toLinear(vec3(0.63, 0.70, 0.79)), back);
  vec3 c = vTone.x < 0.5 ? lit : (vTone.x < 1.5 ? halfTone : shade);
  // Depth 2: the air takes a far cloud toward the sky behind it.
  vec3 from = vWorld - cameraPosition;
  float dist = length(from);
  vec3 behind = airColour(from / dist, rich);
  c = mix(c, behind, rich * (1.0 - exp(-dist * uAir * 0.3)));
  outColour = vec4(toSrgb(c), 1.0);
}`;

export class NoonSky {
  readonly object: Object3D;
  private readonly air: Mesh;
  private readonly clouds: Mesh;
  private readonly size: number;

  constructor(painting: Painting) {
    const g = new BufferGeometry();
    g.setAttribute(
      "position",
      new BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3),
    );
    this.air = new Mesh(
      g,
      new ShaderMaterial({
        glslVersion: GLSL3,
        uniforms: painting.uniforms,
        vertexShader: SKY_VERTEX,
        fragmentShader: SKY_FRAGMENT,
        depthTest: false,
        depthWrite: false,
      }),
    );
    this.air.frustumCulled = false;
    this.air.renderOrder = -10;

    const field = buildClouds({
      seed: 1805,
      count: 30,
      sunAzimuth: NOON.sunAzimuth,
    });
    const cg = new BufferGeometry();
    cg.setAttribute("position", new BufferAttribute(field.positions, 3));
    cg.setAttribute("aTone", new BufferAttribute(field.tones, 2));
    cg.setIndex(new BufferAttribute(field.index, 1));
    this.clouds = new Mesh(
      cg,
      new ShaderMaterial({
        glslVersion: GLSL3,
        uniforms: painting.uniforms,
        vertexShader: CLOUD_VERTEX,
        fragmentShader: CLOUD_FRAGMENT,
        depthTest: false,
        depthWrite: false,
        side: DoubleSide,
      }),
    );
    this.clouds.frustumCulled = false;
    this.clouds.renderOrder = -9;
    this.size =
      field.positions.byteLength +
      field.tones.byteLength +
      field.index.byteLength +
      36;

    const group = new Group();
    group.add(this.air, this.clouds);
    this.object = group;
  }

  /** Once a frame, before the render. */
  update(time: number, _camera: PerspectiveCamera): void {
    this.clouds.rotation.y = -time * DRIFT;
  }

  /** Bytes it holds on the GPU (the clouds' geometry; it has no texture). */
  get bytes(): number {
    return this.size;
  }

  /** Triangles it draws. */
  get triangles(): number {
    return (this.clouds.geometry.getIndex()?.count ?? 0) / 3 + 1;
  }

  /**
   * The sky drawn after the ships and the sea, only where nothing nearer
   * stands (the quarterdeck's close-up, where the frame is nearly all ship
   * and the sky under her was painted for nothing): its air lies on the far
   * plane and its clouds beyond every ship, so the picture is the same.
   */
  behind(order: number): void {
    this.air.renderOrder = order;
    this.clouds.renderOrder = order + 1;
    (this.air.material as ShaderMaterial).depthTest = true;
    (this.clouds.material as ShaderMaterial).depthTest = true;
  }

  dispose(): void {
    for (const m of [this.air, this.clouds]) {
      m.geometry.dispose();
      (m.material as ShaderMaterial).dispose();
    }
  }
}
