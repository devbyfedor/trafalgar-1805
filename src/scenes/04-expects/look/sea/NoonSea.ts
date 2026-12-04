import {
  BufferAttribute,
  BufferGeometry,
  GLSL3,
  Mesh,
  type Object3D,
  type PerspectiveCamera,
  ShaderMaterial,
} from "three";
import { PAINT_GLSL, type Painting } from "../paint";
import {
  glslFloat,
  RUFFLE,
  SWELL,
  type SystemMean,
  swellHeight,
  systemGlsl,
  systemMean,
  UNDULATION,
} from "./swell";

/**
 * The sea at noon, in scene 1's painting, under a camera that moves
 * (docs/history-notes.md, "Smoke, fire and the sea at noon"; the swell:
 * `swell.ts`).
 *
 * Scene 1's sea is strips of flat colour, darker toward the eye, each with
 * a swell's profile, a crest line and a fainter line under it. Here it is
 * one surface in the world:
 *
 * - the swell moves the surface itself, so a ship's waterline rises and
 *   falls on her side; the grid is fine round the camera (8 m for 320 m
 *   each way), coarser and coarser beyond, and it follows the camera in
 *   steps of its fine cell, so its points never slide over the water;
 * - the colour is worked for every pixel from the world's own point, never
 *   from the grid: flat bands by the angle the eye meets the water at
 *   (the deep blue-green under the eye, the paler, greyer blue far off),
 *   their edges crisp and bent by the swell's backs, since a face turned
 *   to the eye shows the deeper water and a back turned away the sky's
 *   light; the crests as thin lighter lines with a fainter line under
 *   each, of the swell, of its lesser backs and of the light air's ruffle,
 *   each fading before it is too fine for the pixels to hold.
 *
 * Depth 1, "as scene 1": a few flat bands and the crest lines, no air.
 * Depth 2, "richer": twice the bands, the swell's sunlit backs and shaded
 * faces a step each way, and the air: everything goes to the haze far off.
 */

/** The fine cell, m: the grid's step and the step it follows the camera in. */
const STEP = 8;
/** Fine cells each way from the middle. */
const FINE = 40;
/** Each cell beyond is this much wider than the one before. */
const GROWTH = 1.4;
/** How far the surface reaches each way, m. */
const REACH = 48000;
/** The swell moves the surface out to here, m, and dies away by there. */
const MOVED: readonly [number, number] = [700, 1500];

function axis(): number[] {
  const side: number[] = [];
  let x = 0;
  for (let i = 0; i < FINE; i++) {
    x += STEP;
    side.push(x);
  }
  let step = STEP;
  while (x < REACH) {
    step *= GROWTH;
    x += step;
    side.push(x);
  }
  return [...side.map((v) => -v).reverse(), 0, ...side];
}

function grid(): BufferGeometry {
  const a = axis();
  const n = a.length;
  const positions = new Float32Array(n * n * 3);
  for (let j = 0; j < n; j++) {
    for (let i = 0; i < n; i++) {
      const o = (j * n + i) * 3;
      positions[o] = a[i];
      positions[o + 1] = 0;
      positions[o + 2] = a[j];
    }
  }
  const cells = n - 1;
  const index = new Uint16Array(cells * cells * 6);
  let k = 0;
  for (let j = 0; j < cells; j++) {
    for (let i = 0; i < cells; i++) {
      const p = j * n + i;
      index[k++] = p;
      index[k++] = p + n;
      index[k++] = p + 1;
      index[k++] = p + 1;
      index[k++] = p + n;
      index[k++] = p + n + 1;
    }
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(positions, 3));
  g.setIndex(new BufferAttribute(index, 1));
  return g;
}

const A = systemMean(SWELL);
const B = systemMean(UNDULATION);
const C = systemMean(RUFFLE);
const f = glslFloat;
const dir = (m: SystemMean) => `vec2(${f(m.dx)}, ${f(m.dz)})`;

const VERTEX = /* glsl */ `
uniform float uTime;
out vec3 vWorld;
${systemGlsl("swellA", SWELL)}
void main() {
  vec4 w = modelMatrix * vec4(position, 1.0);
  float h;
  vec2 grad;
  swellA(w.xz, uTime, h, grad);
  float keep = 1.0 - smoothstep(${f(MOVED[0])}, ${f(MOVED[1])}, distance(w.xz, cameraPosition.xz));
  w.y = h * keep;
  vWorld = w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;

const FRAGMENT = /* glsl */ `
${PAINT_GLSL}
uniform float uTime;
uniform vec2 uViewport;
in vec3 vWorld;
out vec4 outColour;

${systemGlsl("swellA", SWELL)}
${systemGlsl("swellB", UNDULATION)}
${systemGlsl("swellC", RUFFLE)}

// How much of a system is still drawn where a pixel holds this much of
// its phase, radians: it goes before the pixels cannot hold its lines.
float resolved(float turn) {
  return 1.0 - smoothstep(0.5, 1.8, turn);
}

// A system's crest line and the fainter line under it, on the eye's side
// (x, y: how much of the pixel each covers). The crest is where the height
// stops rising along the system's run; a line is as wide as "metres" of
// water, within a brush's limits, and thinner where the crest stands low,
// as scene 1 draws it.
vec2 crestLines(float h, vec2 grad, vec2 run, float amp, float metres,
    float foot, vec3 toCam, float px) {
  float g = dot(grad, run);
  float gw = max(length(vec2(dFdx(g), dFdy(g))), 1e-9);
  float lift = clamp(h / (0.75 * amp), 0.0, 1.0);
  float up = smoothstep(0.03, 0.22, h / amp);
  float hw = clamp(0.5 * metres / foot, 0.55 * px, 2.4 * px) * (0.35 + 0.65 * lift);
  float d = g / gw;
  float crest = (1.0 - smoothstep(hw - 0.5, hw + 0.5, abs(d))) * up;
  float side = clamp(dot(run, normalize(toCam.xz)) * 4.0, -1.0, 1.0);
  float hwi = hw * 1.5;
  float off = hw + hwi + 1.2 * px;
  float inner = (1.0 - smoothstep(hwi - 0.5, hwi + 0.5, abs(d + side * off))) * up;
  return vec2(crest, inner);
}

void main() {
  vec2 p = vWorld.xz;
  vec3 toCam = cameraPosition - vWorld;
  float dist = length(toCam);
  vec3 V = toCam / dist;
  float rich = step(1.5, uDepth);
  float px = uViewport.y / 1080.0;
  vec2 dpx = dFdx(p);
  vec2 dpy = dFdy(p);

  float hA;
  float hB;
  float hC;
  vec2 gA;
  vec2 gB;
  vec2 gC;
  swellA(p, uTime, hA, gA);
  swellB(p, uTime, hB, gB);
  swellC(p, uTime, hC, gC);

  // Metres of water a pixel holds along each system's run.
  float footA = length(vec2(dot(dpx, ${dir(A)}), dot(dpy, ${dir(A)})));
  float footB = length(vec2(dot(dpx, ${dir(B)}), dot(dpy, ${dir(B)})));
  float footC = length(vec2(dot(dpx, ${dir(C)}), dot(dpy, ${dir(C)})));
  float keep = 1.0 - smoothstep(${f(MOVED[0])}, ${f(MOVED[1])}, distance(p, cameraPosition.xz));
  float seenA = resolved(footA * ${f(A.k)});
  float seenB = resolved(footB * ${f(B.k)});
  float seenC = resolved(footC * ${f(C.k)}) * (1.0 - smoothstep(110.0, 300.0, dist));

  // The bands: the angle the eye meets the water at, in steps of a
  // doubling (depth 2) or of two doublings (depth 1).
  vec2 slope = gA * (keep * seenA) + gB * seenB + gC * (seenC * 0.6);
  vec3 N = normalize(vec3(-slope.x, 1.0, -slope.y));
  float mu = max(dot(N, V), 1e-4);
  float per = mix(0.5, 1.0, rich);
  float b = log2(mu / 0.004) * per;
  float w = clamp(fwidth(b), 1e-4, 1.0);
  float q = floor(b) + smoothstep(1.0 - w, 1.0, fract(b));
  float tone = clamp(q / (6.64 * per), 0.0, 1.0);
  vec3 far = toLinear(vec3(0.44, 0.61, 0.70));
  vec3 mid = toLinear(vec3(0.15, 0.36, 0.47));
  vec3 near = toLinear(vec3(0.07, 0.22, 0.29));
  vec3 c = mix(mix(far, mid, clamp(tone * 2.0, 0.0, 1.0)), near,
    clamp(tone * 2.0 - 1.0, 0.0, 1.0));

  // Depth 2: the swell's sunlit backs and shaded faces, a step each way.
  vec2 sunward = normalize(uSun.xz);
  float tilt = -dot(gA * (keep * seenA) + gB * seenB, sunward) / ${f(A.slope)};
  float lit = edge(0.3, tilt) + edge(-0.3, tilt) - 1.0;
  c *= 1.0 + rich * 0.1 * lit;

  // The crests' lines.
  vec2 lA = crestLines(hA, gA, ${dir(A)}, ${f(A.amp)}, 0.9, footA, toCam, px) * seenA;
  vec2 lB = crestLines(hB, gB, ${dir(B)}, ${f(B.amp)}, 0.4, footB, toCam, px * 0.8) * seenB * 0.7;
  vec2 lC = crestLines(hC, gC, ${dir(C)}, ${f(C.amp)}, 0.14, footC, toCam, px * 0.6) * seenC * 0.5;
  float crest = max(lA.x, max(lB.x, lC.x));
  float inner = max(lA.y, max(lB.y, lC.y));
  vec3 light = toLinear(vec3(0.84, 0.92, 0.95));
  c = mix(c, mix(c, light, 0.2), inner * 0.55);
  c = mix(c, mix(c, light, 0.42), crest * 0.75);

  c = aerial(c, dist);
  outColour = vec4(toSrgb(c), 1.0);
}`;

export class NoonSea {
  readonly object: Object3D;
  private readonly mesh: Mesh;
  private readonly size: number;

  constructor(painting: Painting) {
    const g = grid();
    const m = new ShaderMaterial({
      glslVersion: GLSL3,
      uniforms: painting.uniforms,
      vertexShader: VERTEX,
      fragmentShader: FRAGMENT,
    });
    this.mesh = new Mesh(g, m);
    this.mesh.frustumCulled = false;
    this.object = this.mesh;
    this.size =
      (g.getAttribute("position").array as Float32Array).byteLength +
      (g.getIndex()?.array as Uint16Array).byteLength;
  }

  /** Once a frame, before the render: the idle clock's seconds and the camera. */
  update(_time: number, camera: PerspectiveCamera): void {
    // In steps of the fine cell: the grid's points keep their places on the
    // water, so nothing slides as the camera moves.
    this.mesh.position.set(
      Math.round(camera.position.x / STEP) * STEP,
      0,
      Math.round(camera.position.z / STEP) * STEP,
    );
  }

  /** The sea's height at a world point, m (for a ship's heave). */
  heightAt(x: number, z: number, time: number): number {
    return swellHeight(x, z, time);
  }

  /** Bytes it holds on the GPU (its grid; it has no texture). */
  get bytes(): number {
    return this.size;
  }

  /** Triangles it draws. */
  get triangles(): number {
    return (this.mesh.geometry.getIndex()?.count ?? 0) / 3;
  }

  dispose(): void {
    this.mesh.geometry.dispose();
    (this.mesh.material as ShaderMaterial).dispose();
  }
}
