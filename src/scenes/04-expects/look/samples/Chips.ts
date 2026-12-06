import {
  BufferAttribute,
  DoubleSide,
  GLSL3,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  Mesh,
  type PerspectiveCamera,
  ShaderMaterial,
} from "three";
import type { V3 } from "@/scenes/03-fleets/look/math";
import type { FireContext } from "../fire/types";
import { PAINT_GLSL } from "../paint";
import type { SampleLayer } from "./types";

/**
 * Splinters and broken openings, painted (session 97's samples): flat
 * chips of wood and cloth thrown from a shot's strike, and the ragged dark
 * openings a raking shot leaves in a stern's windows and woodwork.
 *
 * As everything of the fire (`../fire/types.ts`), a piece's whole life is a
 * function of the fleet minute: a chip leaves its place at its shot's
 * second with its own throw, turns as it flies, falls and is gone at the
 * water or at its life's end; an opening is there from its shot's second
 * and stays. Going back in minutes puts every piece back.
 *
 * By the brief's avoid-list: no sparks, no glow, no blur. A chip is a flat
 * splinter in one of the ship's own pigments with crisp edges; an opening
 * is a flat dark shape with a ragged edge of raw wood.
 *
 * One instanced mesh in a ship's own space, one draw call.
 */

/** A chip: thrown from `at` at `minute` with `throw` (m/s), `life` seconds; its half sizes (m), its turning (rad/s), its pigment (sRGB). */
export interface Chip {
  minute: number;
  at: V3;
  throw: V3;
  life: number;
  half: readonly [number, number];
  spin: number;
  seed: number;
  tone: V3;
}

/** An opening: on the surface at `at` (ship space) with its outward normal, its half sizes across and up (m), from `minute` on. */
export interface Opening {
  minute: number;
  at: V3;
  normal: V3;
  half: readonly [number, number];
  seed: number;
}

const VERT = /* glsl */ `
in vec4 aOrigin;
in vec4 aThrow;
in vec4 aForm;
in vec4 aTone;
uniform float uMinute;
out vec2 vCorner;
out float vDist;
flat out vec4 vTone;
flat out float vSeed;
void main() {
  float age = (uMinute - aOrigin.w) * 60.0;
  float kind = aTone.w;
  vTone = aTone;
  vSeed = aForm.w;
  vCorner = position.xy;
  vDist = 0.0;
  if (age < 0.0) {
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    return;
  }
  if (kind > 0.5) {
    // An opening: laid on the surface, a hand's breadth off it; it opens
    // in a tenth of a second.
    vec3 n = normalize(aThrow.xyz);
    vec3 t = normalize(cross(vec3(0.0, 1.0, 0.0), n) + vec3(1e-4, 0.0, 0.0));
    vec3 b = cross(n, t);
    float grow = smoothstep(0.0, 0.1, age);
    vec3 p = aOrigin.xyz + n * 0.08 +
      (t * position.x * aForm.x + b * position.y * aForm.y) * grow;
    vec4 v = modelViewMatrix * vec4(p, 1.0);
    vDist = length(v.xyz);
    gl_Position = projectionMatrix * v;
    return;
  }
  float life = aThrow.w;
  if (age >= life) {
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    return;
  }
  // A chip: thrown, slowed by the air, falling; gone at the water.
  float k = 0.7;
  float run = (1.0 - exp(-k * age)) / k;
  vec3 p = aOrigin.xyz + aThrow.xyz * run + vec3(0.0, -4.9 * age * age, 0.0);
  if (p.y < 0.15) {
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    return;
  }
  vec4 c = modelViewMatrix * vec4(p, 1.0);
  float a = aForm.w * 6.283 + aForm.z * age;
  vec2 q = vec2(position.x * aForm.x, position.y * aForm.y);
  // It turns end over end: its length swings, its breadth shows and hides.
  q = vec2(q.x * cos(a) - q.y * sin(a), q.x * sin(a) + q.y * cos(a));
  vec4 v = c + vec4(q, 0.0, 0.0);
  vDist = length(v.xyz);
  gl_Position = projectionMatrix * v;
}
`;

const FRAG = /* glsl */ `
${PAINT_GLSL}
in vec2 vCorner;
in float vDist;
flat in vec4 vTone;
flat in float vSeed;
out vec4 outColour;
void main() {
  if (vTone.w > 0.5) {
    // The opening: a lumpy round broken in, its edge splintered: long
    // teeth of raw wood standing into the dark.
    float a = atan(vCorner.y, vCorner.x);
    float s = vSeed * 40.0;
    float r = length(vCorner);
    float rim = 0.8 + 0.07 * sin(2.0 * a + s) + 0.05 * sin(5.0 * a + 1.7 * s) +
      0.03 * sin(11.0 * a + 2.9 * s);
    float w = max(fwidth(r), 1e-4);
    float cover = clamp((rim - r) / w + 0.5, 0.0, 1.0);
    if (cover <= 0.0) discard;
    // A few broken ends of raw wood stand in from its edge.
    float teeth = abs(fract(a * (3.0 + floor(3.0 * fract(vSeed * 7.3))) / 6.283 + vSeed) - 0.5) * 2.0;
    float wood = step(rim - 0.3 * smoothstep(0.72, 1.0, teeth), r) * step(0.72, teeth);
    vec3 c = mix(vec3(0.085, 0.07, 0.06), vec3(0.74, 0.62, 0.43), wood);
    // A broken frame's bar across some of them.
    float bar = step(abs(vCorner.y - 0.3 * sin(s) - 0.5 * vCorner.x * cos(s)), 0.07) *
      step(0.5, fract(vSeed * 3.7)) * step(r, rim - 0.1);
    c = mix(c, vec3(0.62, 0.52, 0.36), bar);
    outColour = vec4(toSrgb(aerial(toLinear(c), vDist)), cover);
    return;
  }
  vec2 d = abs(vCorner);
  vec2 w = max(fwidth(vCorner), vec2(1e-4));
  // A splinter: one end broken to a point.
  float taper = 1.0 - 0.75 * smoothstep(0.1, 1.0, vCorner.x) * step(0.3, fract(vSeed * 5.1));
  float cover = clamp((1.0 - d.x) / w.x + 0.5, 0.0, 1.0) *
    clamp((taper - d.y) / w.y + 0.5, 0.0, 1.0);
  if (cover <= 0.0) discard;
  outColour = vec4(toSrgb(aerial(toLinear(vTone.rgb), vDist)), cover);
}
`;

export class SampleChips implements SampleLayer {
  readonly object: Mesh;
  readonly bytes: number;
  private readonly geometry = new InstancedBufferGeometry();
  private readonly material: ShaderMaterial;
  private readonly births: Float32Array;
  private readonly ends: Float32Array;
  private readonly total: number;
  private minute = 0;

  constructor(
    context: FireContext,
    readonly on: string,
    private readonly name: string,
    chips: readonly Chip[],
    openings: readonly Opening[] = [],
  ) {
    // The openings first (drawn under the chips), each set in order of its minute.
    const o = [...openings].sort((a, b) => a.minute - b.minute);
    const c = [...chips].sort((a, b) => a.minute - b.minute);
    const n = o.length + c.length;
    this.total = n;
    const origin = new Float32Array(n * 4);
    const thrown = new Float32Array(n * 4);
    const form = new Float32Array(n * 4);
    const tone = new Float32Array(n * 4);
    this.births = new Float32Array(n);
    this.ends = new Float32Array(n);
    o.forEach((x, i) => {
      origin.set([x.at[0], x.at[1], x.at[2], x.minute], i * 4);
      thrown.set([x.normal[0], x.normal[1], x.normal[2], 0], i * 4);
      form.set([x.half[0], x.half[1], 0, x.seed], i * 4);
      tone.set([0, 0, 0, 1], i * 4);
      this.births[i] = x.minute;
      this.ends[i] = Number.POSITIVE_INFINITY;
    });
    c.forEach((x, k) => {
      const i = o.length + k;
      origin.set([x.at[0], x.at[1], x.at[2], x.minute], i * 4);
      thrown.set([x.throw[0], x.throw[1], x.throw[2], x.life], i * 4);
      form.set([x.half[0], x.half[1], x.spin, x.seed], i * 4);
      tone.set([x.tone[0], x.tone[1], x.tone[2], 0], i * 4);
      this.births[i] = x.minute;
      this.ends[i] = x.minute + x.life / 60;
    });
    const g = this.geometry;
    g.setAttribute(
      "position",
      new BufferAttribute(
        new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]),
        3,
      ),
    );
    g.setIndex(new BufferAttribute(new Uint16Array([0, 1, 2, 0, 2, 3]), 1));
    g.setAttribute("aOrigin", new InstancedBufferAttribute(origin, 4));
    g.setAttribute("aThrow", new InstancedBufferAttribute(thrown, 4));
    g.setAttribute("aForm", new InstancedBufferAttribute(form, 4));
    g.setAttribute("aTone", new InstancedBufferAttribute(tone, 4));
    g.instanceCount = n;
    this.material = new ShaderMaterial({
      glslVersion: GLSL3,
      uniforms: { ...context.painting.uniforms, uMinute: { value: 0 } },
      vertexShader: VERT,
      fragmentShader: FRAG,
      side: DoubleSide,
      // Crisp edges by the samples' coverage, as the smoke's: nothing blended.
      alphaToCoverage: true,
      depthWrite: true,
      depthTest: true,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -4,
    });
    const mesh = new Mesh(g, this.material);
    mesh.frustumCulled = false;
    mesh.renderOrder = 2;
    mesh.onBeforeRender = (renderer) => {
      renderer.getContext().colorMask(true, true, true, false);
    };
    mesh.onAfterRender = (renderer) => {
      renderer.getContext().colorMask(true, true, true, true);
    };
    mesh.visible = n > 0;
    this.object = mesh;
    this.bytes = n * 16 * Float32Array.BYTES_PER_ELEMENT + 60;
  }

  set(minute: number): void {
    this.minute = minute;
    this.material.uniforms.uMinute.value = minute;
  }

  update(_time: number, _camera: PerspectiveCamera): void {}

  get figures(): string {
    let seen = 0;
    for (let i = 0; i < this.total; i++)
      if (this.births[i] <= this.minute && this.minute < this.ends[i]) seen++;
    return `${this.name}: ${seen} of ${this.total} pieces, 1 draw`;
  }

  dispose(): void {
    this.geometry.dispose();
    this.material.dispose();
  }
}
