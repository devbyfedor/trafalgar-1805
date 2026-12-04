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
const f = glslFloat;
const dir = (m: SystemMean) => `vec2(${f(m.dx)}, ${f(m.dz)})`;

const VERTEX = /* glsl */ `
uniform float uTime;
out vec3 vWorld;
${systemGlsl("swellA", SWELL)}
void main() {
  vec4 w = modelMatrix * vec4(position, 1.0);
  float h;
  float crest;
  vec2 grad;
  swellA(w.xz, uTime, h, grad, crest);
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

// How much of a system is still drawn where a pixel holds this much of
// its phase, radians: it goes before the pixels cannot hold its lines.
float resolved(float turn) {
  return 1.0 - smoothstep(0.5, 1.8, turn);
}

// The swell's crest line and the fainter line under it, on the eye's side
// (x, y: how much of the pixel each covers). "psi" is the crests' phase; a
// line is as wide as "metres" of water, within a brush's limits, thinner
// where the crest stands low, as scene 1 draws it, and laid in long
// strokes along the crest that taper to nothing ("along": the strokes'
// rate, rad/m; "gate": how much of a crest is left bare), each crest's in
// its own places.
vec2 crestLines(float psi, float h, vec2 run, float amp, float metres,
    float along, vec2 gate, float foot, vec2 p, vec3 toCam, float px) {
  float turn = max(length(vec2(dFdx(psi), dFdy(psi))), 1e-9);
  float d = cos(psi) / turn;
  float n = floor(psi / 6.2831853 + 0.25);
  float s = dot(p, vec2(-run.y, run.x)) * along;
  float stroke = 0.5 + 0.5 * sin(s + n * 2.399 + 1.3 * sin(s * 0.37 + n * 1.7));
  float body = smoothstep(gate.x, gate.y, stroke);
  float lift = clamp(h / (0.75 * amp), 0.0, 1.0);
  float swell = 0.5 + 0.5 * sin(s * 2.7 + n * 4.1 + 1.1 * sin(s * 1.3 + n));
  float hw = clamp(0.5 * metres / foot, 0.5 * px, 2.0 * px) * (0.3 + 0.7 * lift)
    * (0.4 + 0.6 * swell) * body;
  float on = smoothstep(0.2, 0.6, sin(psi)) * smoothstep(0.0, 0.35 * px, hw);
  float crest = (1.0 - smoothstep(hw - 0.5, hw + 0.5, abs(d))) * on;
  float side = clamp(dot(run, normalize(toCam.xz)) * 4.0, -1.0, 1.0);
  float hwi = hw * 1.5;
  float off = hw + hwi;
  float inner = (1.0 - smoothstep(hwi - 0.5, hwi + 0.5, abs(d + side * off))) * on;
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
  vec2 runA = ${dir(A)};
  vec2 runB = ${dir(B)};

  float hA;
  float hB;
  vec2 gA;
  vec2 gB;
  float cA;
  float cB;
  swellA(p, uTime, hA, gA, cA);
  swellB(p, uTime, hB, gB, cB);
  // The crests bend a little along their length, as long backs do.
  float across = dot(p, vec2(-runA.y, runA.x));
  cA += 0.13 * sin(across * 0.0149 + 0.8 * sin(across * 0.0063 + 2.0) - uTime * 0.04);

  // Metres of water a pixel holds along each system's run.
  float footA = length(vec2(dot(dpx, runA), dot(dpy, runA)));
  float footB = length(vec2(dot(dpx, runB), dot(dpy, runB)));
  float seenA = resolved(footA * ${f(A.k)});
  float seenB = resolved(footB * ${f(B.k)});

  // The bands: the angle the eye meets the water at, in steps (three to a
  // doubling at depth 2, about half as many at depth 1). The swell bends
  // their edges: a face turned to the eye shows the deeper water farther
  // out, a back turned away the paler. Each bend follows the crests'
  // phase alone, so an edge waves along the backs and never closes on
  // itself.
  float down = max(V.y, 1e-4);
  float turned = -${f(A.slope)} * cos(cA) * dot(runA, V.xz) / down;
  float per = mix(0.8, 1.5, rich);
  float b = log2(down / 0.004) * per
    + seenA * (0.42 * turned / (1.0 + abs(turned)) + 0.12 * sin(cA))
    + seenB * 0.1 * sin(cB);
  float w = clamp(fwidth(b), 1e-4, 1.0);
  float q = floor(b) + smoothstep(1.0 - w, 1.0, fract(b));
  float tone = clamp(q / (6.64 * per), 0.0, 1.0);
  vec3 far = toLinear(vec3(0.44, 0.61, 0.70));
  vec3 mid = toLinear(vec3(0.15, 0.36, 0.47));
  vec3 near = toLinear(vec3(0.07, 0.22, 0.29));
  vec3 c = mix(mix(far, mid, clamp(tone * 2.0, 0.0, 1.0)), near,
    clamp(tone * 2.0 - 1.0, 0.0, 1.0));

  // Depth 2: the swell's sunlit backs and shaded faces, a step each way,
  // in long stripes along the crests.
  vec2 sunward = normalize(uSun.xz);
  float tilt = -cos(cA) * clamp(dot(runA, sunward) * 4.0, -1.0, 1.0);
  float lit = edge(0.4, tilt) + edge(-0.4, tilt) - 1.0;
  c *= 1.0 + rich * 0.085 * lit * seenA;

  // The crests' lines: the swell's long backs only.
  vec2 lA = crestLines(cA, hA, runA, ${f(A.amp)}, 6.0, ${f(A.k / 3.1)},
    vec2(0.04, 0.4), footA, p, toCam, px) * seenA
    * (1.0 - 0.6 * smoothstep(500.0, 3000.0, dist));
  vec3 light = toLinear(vec3(0.84, 0.92, 0.95));
  c = mix(c, mix(c, light, 0.15), lA.y * 0.55);
  c = mix(c, mix(c, light, 0.34), lA.x * 0.75);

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
