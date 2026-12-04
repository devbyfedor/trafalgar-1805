import {
  BufferAttribute,
  DoubleSide,
  DynamicDrawUsage,
  GLSL3,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  Mesh,
  NormalBlending,
  type PerspectiveCamera,
  ShaderMaterial,
} from "three";
import { PAINT_GLSL } from "../paint";
import { carried } from "./schedule";
import { SPLASH_LIFE, type SplashEvent, splashPlan } from "./splashPlan";
import type { FireContext, FireLayer } from "./types";

/**
 * The round shot striking the swell about the Victory (A2 part 2b): every
 * splash of `splashPlan.ts` alive at a fleet minute, painted as scene 1
 * paints at noon: flat tones and crisp edges.
 *
 * A splash's whole life is a pure function of its age in fleet seconds
 * (the minute shown less the minute it struck): a narrow column and crown
 * of white water thrown up some metres in well under a second (its top
 * slowing as a thrown thing slows), falling back within a second or two
 * as a widening skirt, sinking into the sea; under it a patch of churned
 * white, and a ring of foam that widens, breaks into arcs and fades over
 * some forty seconds, lying on the swell and falling astern as she sails
 * on. Nothing pops: at its first instant the column is wholly under the
 * water and at its last it has sunk back into it; the ring fades in from
 * nothing and out to nothing. Only the swell under it reads the idle clock.
 *
 * Painted: the column's sunward side the lit white of noon, its shaded side
 * and its foot a cool blue-grey, with a crisp edge between (a body of
 * revolution turned to the eye, its tone by the sun as the painting's
 * surfaces have it); the ring and the slick inside it in the sea's own
 * crest white at the weight of the sea's lines (`sea/NoonSea.ts`: the
 * hull's lapping line, the wake's tongue). No mist, no glints.
 *
 * One instanced draw: a quad turned to the eye about the vertical (the
 * column, leaning a little along the shot's way) and a quad on the water
 * (the ring), four triangles a splash. The column writes depth and is drawn
 * after the opaque ships and the sea and before the rigging's lines and
 * the far ships' boards (`renderOrder` −2; the boards are 5), so a rope or
 * a far ship before it stays before it, and anything drawn later behind
 * it is hidden by it.
 */

/** At most this many splashes alive at once (the plan's busiest minute has about twenty). */
const MAX = 64;

const VERT = /* glsl */ `
in vec4 iPlace;
in vec4 iForm;
in vec2 iTilt;
out vec2 vLocal;
out vec3 vWorld;
flat out float vPart;
flat out vec4 vForm;
flat out vec3 vRight;
void main() {
  float part = position.z;
  float H = iForm.x;
  vec3 c = iPlace.xyz;
  vec3 w;
  vec3 right = vec3(1.0, 0.0, 0.0);
  if (part < 0.5) {
    // The ring's quad, on the water: its plane laid on the swell's slope
    // there, a hand's breadth over it.
    float R = 0.85 * H + 7.5;
    vec2 o = position.xy * R;
    w = vec3(c.x + o.x, c.y + dot(iTilt, o) + 0.08, c.z + o.y);
    vLocal = o;
  } else {
    // The column's quad, turned to the eye about the vertical, from under
    // the water to over its crown; leaning along the shot's way.
    vec3 back = cameraPosition - c;
    back.y = 0.0;
    float b = length(back);
    back = b > 1e-3 ? back / b : vec3(0.0, 0.0, 1.0);
    right = vec3(back.z, 0.0, -back.x);
    float W = 0.62 * H + 1.3;
    float s = position.x * W;
    float y = mix(-1.6, 1.2 * H + 0.8, position.y * 0.5 + 0.5);
    float lean = (0.08 + 0.08 * iForm.y) * dot(iForm.zw, right.xz);
    w = c + right * (s + lean * (y + 1.6)) + vec3(0.0, y, 0.0);
    vLocal = vec2(s, y);
  }
  vPart = part;
  vForm = vec4(H, iForm.y, iPlace.w, 0.0);
  vRight = right;
  vec4 wp = modelMatrix * vec4(w, 1.0);
  vWorld = wp.xyz;
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`;

const FRAG = /* glsl */ `
${PAINT_GLSL}
in vec2 vLocal;
in vec3 vWorld;
flat in float vPart;
flat in vec4 vForm;
flat in vec3 vRight;
out vec4 outColour;

const float TAU = 6.2831853;

/** An ellipse's signed distance, about (m): negative inside. */
float ellipse(vec2 p, vec2 r) {
  vec2 q = p / max(r, vec2(1e-3));
  return (length(q) - 1.0) * min(r.x, r.y);
}

/**
 * The column at an age: its signed distance at p (across, up; m), the
 * half breadth of the body there and how far up its rounded top p stands
 * (for the tone), and whether p is in its foot.
 */
/** A column's rise and fall, seconds: up in well under a second, down in about one. */
void lifeTimes(float H, out float T, out float tf) {
  T = 0.4 + 0.05 * H;
  tf = 1.15 * sqrt(2.0 * H / 9.8);
}

/** A pointed tongue of water at x = at, w wide each way: 1 at its tip. */
float tongue(float x, float at, float w) {
  float t = clamp(1.0 - abs(x - at) / w, 0.0, 1.0);
  return t * t;
}

float column(vec2 p, float a, float H, float seed, float least, out float hw, out float cx, out float upness) {
  float T;
  float tf;
  lifeTimes(H, T, tf);
  float u = clamp(a / T, 0.0, 1.0);
  float k = clamp((a - T) / tf, 0.0, 1.0);
  // The top: thrown up and slowing as a thrown thing slows, then falling
  // back, then sunk (from under the water at its first instant to under it
  // again at its last).
  float top = a < T ? mix(-0.2, H, 1.0 - (1.0 - u) * (1.0 - u)) : H * (1.0 - k * k);
  top -= 2.5 * max(0.0, a - T - tf);
  float y = p.y;
  float f = clamp(y / max(top, 0.05), 0.0, 1.0);
  // The plume: narrow at the water, flaring toward its crown; falling back,
  // its water comes down as a bell, wide at the water.
  float wBase = 0.2 + 0.028 * H;
  float wTop = H * (0.1 + 0.13 * u + 0.07 * k) * (0.85 + 0.3 * seed);
  // (A little waisted above the water, as a jet is, then flaring.)
  float plume = mix(wBase * (1.0 + 0.5 * (1.0 - smoothstep(0.0, 0.3, f))), wTop, pow(f, 2.4));
  float bell = 0.4 * wTop + (0.7 * wTop + 0.26 * H * k) * pow(1.0 - 0.75 * f, 1.6);
  // (Never under a pixel across: far off, a white tick.)
  float w = max(mix(plume, bell, k * k * (3.0 - 2.0 * k)), least);
  // Its crown: rounded down to the sides and torn into a few tongues, which
  // fall away as it falls.
  float xs = p.x / max(wTop, 1e-3);
  float s1 = fract(seed * 7.13);
  float s2 = fract(seed * 13.7);
  float tongues = 0.6 * tongue(xs, -0.6 + 0.25 * s1, 0.42)
    + 1.0 * tongue(xs, -0.08 + 0.25 * s2, 0.45)
    + 0.7 * tongue(xs, 0.52 - 0.2 * s1 * s2, 0.4);
  float torn = 0.16 * H * u * (1.0 - 0.75 * k);
  float ytop = top - torn - 0.35 * wTop * xs * xs + torn * tongues;
  float dPlume = max(abs(p.x) - w, y - ytop);
  // The foot: a low heap of white where the shot went in, thrown up at
  // once, then the water falling back on it, then sunk.
  float sheet = (0.2 + 0.07 * H) * smoothstep(0.0, 0.12, a) * (1.0 - smoothstep(0.35, 1.3, a));
  float heap = 0.1 * H * k * (1.0 - smoothstep(T + tf, T + tf + 1.4, a));
  float hf = sheet + heap;
  float wf = 0.4 + 0.3 * H * smoothstep(0.0, 0.45, a) + 0.12 * H * k;
  float dFoot = ellipse(p - vec2(0.0, -0.5), vec2(wf, 0.42 + hf));
  // A few separate drops thrown off the crown: each rides in it until the
  // crown slows, then flies on its own arc, out and up a little and back
  // into the sea (under the water at its last, as the column).
  float t0 = T * 0.55;
  float vTop = (H + 0.2) * 0.9 / T;
  float w0 = H * (0.1 + 0.13 * 0.55) * (0.85 + 0.3 * seed);
  float y0 = (H + 0.2) * 0.7975 - 0.2 - 0.1 * H;
  float dDrops = 1e3;
  vec2 dropAt = vec2(0.0);
  float dropR = 1.0;
  for (int i = 0; i < 3; i++) {
    float fi = float(i);
    float h1 = fract(seed * (3.1 + fi * 5.7) + fi * 0.37);
    float h2 = fract(seed * (8.3 + fi * 2.9) + fi * 0.61);
    float side = i == 0 ? -1.0 : (i == 2 ? 1.0 : sign(h1 - 0.5));
    float x0 = side * w0 * (0.3 + 0.45 * h1);
    float s = max(0.0, a - t0);
    vec2 c = vec2(x0 + side * (0.5 + 1.1 * h2) * s,
      y0 + vTop * (0.6 + 0.25 * h2) * s - 4.9 * s * s);
    if (a < t0) {
      float v = a / T;
      c = vec2(x0 * a / t0, mix(-0.2, H, 1.0 - (1.0 - v) * (1.0 - v)) - 0.1 * H);
    }
    float r = H * (0.022 + 0.018 * h1);
    float di = ellipse(p - c, vec2(r, r * 1.18));
    if (di < dDrops) {
      dDrops = di;
      dropAt = c;
      dropR = r;
    }
  }
  float d = min(min(dPlume, dFoot), dDrops);
  // The body's half breadth at this height, its middle, and how far up its
  // rounded top p stands (the crown looks up at the noon sun).
  cx = 0.0;
  if (dDrops < min(dPlume, dFoot)) {
    cx = dropAt.x;
    hw = dropR;
    upness = 0.7 * clamp((y - dropAt.y) / (1.18 * dropR), 0.0, 1.0);
  } else if (dPlume <= dFoot) {
    hw = max(w, 1e-3);
    upness = 0.8 * clamp(1.0 - (ytop - y) / (0.45 * wTop + 0.25), 0.0, 1.0);
  } else {
    float qy = clamp((y + 0.5) / (0.42 + hf), -1.0, 1.0);
    hw = wf * sqrt(max(0.0, 1.0 - qy * qy)) + 1e-3;
    upness = 0.6 * max(0.0, qy);
  }
  return d;
}

void main() {
  float H = vForm.x;
  // A far splash (about the Royal Sovereign) carries 2 on its seed.
  bool far = vForm.y > 1.5;
  float seed = fract(vForm.y);
  float a = vForm.z;
  float dist = distance(vWorld, cameraPosition);
  // The noon's light on white water, as the painting lights its surfaces.
  vec3 white = toLinear(vec3(0.93, 0.965, 1.0));
  vec3 litL = uSunCol * (uStrength.x * 0.8) + uSkyCol * (uStrength.y * 1.0)
    + vec3(uStrength.w);
  vec3 shadeL = uSkyCol * (uStrength.y * 0.8) + uSeaCol * (uStrength.z * 0.6)
    + uSunCol * (uStrength.x * 0.07) + vec3(uStrength.w);

  if (vPart > 0.5) {
    float hw;
    float cx;
    float upness;
    vec2 p = vLocal;
    float least = 0.6 * fwidth(p.x);
    float d = column(p, a, H, seed, least, hw, cx, upness);
    float cover = clamp(0.5 - d / max(fwidth(d), 1e-4), 0.0, 1.0);
    if (cover < 0.004) discard;
    // A body of revolution turned to the eye: across it the normal turns
    // from the eye's right to its left; its rounded top looks up.
    vec3 back = vec3(-vRight.z, 0.0, vRight.x);
    float t = clamp((p.x - cx) / hw, -1.0, 1.0);
    vec3 n = vRight * t + back * sqrt(1.0 - t * t);
    n = normalize(n * sqrt(1.0 - upness * upness) + vec3(0.0, upness, 0.0));
    // In the sun or out of it, and at depth 2 a second, cooler tone where
    // it turns from the sun (as the painting's many steps).
    float dn = dot(n, uSun);
    float lit = edge(0.04, dn);
    float full = mix(1.0, edge(0.42, dn), step(1.5, uDepth));
    // Its foot, the water thrown up thick and grey-green, a step cooler.
    float foot = 1.0 - edge(0.1 + 0.02 * H, p.y);
    vec3 pigment = mix(white, white * toLinear(vec3(0.86, 0.92, 0.95)), foot);
    vec3 light = mix(shadeL, litL,
      lit * mix(0.58, 1.0, full) * (1.0 - 0.25 * foot));
    vec3 c = shoulder(pigment * light * uExposure);
    c = aerial(c, dist);
    outColour = vec4(toSrgb(c) * cover, cover);
    return;
  }

  // The water about it (none drawn far off: under a pixel, it would only
  // shimmer).
  if (far) discard;
  vec2 o = vLocal;
  float rho = length(o);
  float mpp = max(fwidth(rho), 1e-4);
  float ang = atan(o.y, o.x);
  float T;
  float tf;
  lifeTimes(H, T, tf);
  float grow = 1.0 - exp(-a / 11.0);
  // The ring: from the column's foot outward, a little uneven.
  float rr = 0.9 + (0.72 * H + 2.4) * grow
    + 0.22 * grow * sin(ang * 4.0 + seed * 17.0);
  float hwPx = max((0.18 + 0.16 * grow) / mpp, 0.55);
  float ring = 1.0 - smoothstep(hwPx - 0.5, hwPx + 0.5, abs(rho - rr) / mpp);
  // It breaks into arcs as it ages, the gaps opening.
  float wav = 0.6 * sin(ang * 3.0 + seed * TAU + 1.3 * sin(ang * 2.0 + seed * 11.0))
    + 0.4 * sin(ang * 5.0 + seed * 23.0);
  ring *= edge(mix(-1.2, 0.5, smoothstep(5.0, 40.0, a)), wav);
  float ringOn = smoothstep(0.2, 1.4, a) * (1.0 - smoothstep(30.0, ${SPLASH_LIFE.toFixed(1)} - 1.0, a));
  // Inside it, smoother water (the wake's tongue's tone).
  float slick = (1.0 - edge(rr, rho)) * ringOn
    * (1.0 - smoothstep(18.0, 36.0, a));
  // The churned white where the column fell back: it spreads as the water
  // comes down and shrinks to nothing within some seconds.
  float pr = (0.5 + 0.3 * H) * smoothstep(0.05, T + tf, a)
    * (1.0 - smoothstep(T + tf + 0.5, T + tf + 7.0, a));
  pr *= 1.0 + 0.16 * sin(ang * 5.0 + seed * 31.0) + 0.08 * sin(ang * 9.0 + seed * 7.0);
  float patch_ = 1.0 - smoothstep(-0.5, 0.5, (rho - pr) / mpp);
  patch_ *= step(0.02, pr);

  // The sea's crest white (NoonSea: the lines on the water mix toward it).
  vec3 crest = toLinear(vec3(0.86, 0.93, 0.96));
  vec3 foam = shoulder(white * litL * uExposure);
  float aSlick = 0.07 * slick;
  float aRing = 0.34 * ring * ringOn;
  float aPatch = 0.82 * patch_;
  // Laid one over another: the slick, the ring, the patch.
  vec3 c = crest * aSlick;
  float al = aSlick;
  c = crest * aRing + c * (1.0 - aRing);
  al = aRing + al * (1.0 - aRing);
  c = foam * aPatch + c * (1.0 - aPatch);
  al = aPatch + al * (1.0 - aPatch);
  if (al < 0.003) discard;
  vec3 col = aerial(c / al, dist);
  outColour = vec4(toSrgb(col) * al, al);
}
`;

export class NoonSplashes implements FireLayer {
  readonly object: Mesh;
  readonly bytes: number;
  private readonly plan: readonly SplashEvent[];
  /** The minute each of the plan's splashes strikes, in order. */
  private readonly strikes: Float64Array;
  private readonly geometry = new InstancedBufferGeometry();
  private readonly material: ShaderMaterial;
  private readonly place: InstancedBufferAttribute;
  private readonly form: InstancedBufferAttribute;
  private readonly tilt: InstancedBufferAttribute;
  private count = 0;
  private columns = 0;
  private readonly at: [number, number] = [0, 0];

  constructor(readonly context: FireContext) {
    this.plan = splashPlan();
    this.strikes = Float64Array.from(this.plan, (e) => e.minute);
    // Two quads: the ring's on the water (z 0), the column's turned to the
    // eye (z 1).
    const corners = new Float32Array([
      -1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0, -1, -1, 1, 1, -1, 1, 1, 1, 1, -1,
      1, 1,
    ]);
    this.geometry.setAttribute("position", new BufferAttribute(corners, 3));
    this.geometry.setIndex(
      new BufferAttribute(
        new Uint16Array([0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7]),
        1,
      ),
    );
    const attr = (size: number) => {
      const a = new InstancedBufferAttribute(
        new Float32Array(MAX * size),
        size,
      );
      a.setUsage(DynamicDrawUsage);
      return a;
    };
    this.place = attr(4);
    this.form = attr(4);
    this.tilt = attr(2);
    this.geometry.setAttribute("iPlace", this.place);
    this.geometry.setAttribute("iForm", this.form);
    this.geometry.setAttribute("iTilt", this.tilt);
    this.geometry.instanceCount = 0;
    this.material = new ShaderMaterial({
      glslVersion: GLSL3,
      uniforms: { ...context.painting.uniforms },
      vertexShader: VERT,
      fragmentShader: FRAG,
      transparent: true,
      premultipliedAlpha: true,
      blending: NormalBlending,
      depthWrite: true,
      depthTest: true,
      side: DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -2,
    });
    this.object = new Mesh(this.geometry, this.material);
    this.object.frustumCulled = false;
    this.object.renderOrder = -2;
    this.object.visible = false;
    this.object.name = "splashes";
    this.bytes =
      corners.byteLength +
      12 * 2 +
      MAX * (4 + 4 + 2) * Float32Array.BYTES_PER_ELEMENT;
  }

  set(minute: number): void {
    const s = this.strikes;
    const from = minute - SPLASH_LIFE / 60;
    // The first splash still alive: the first to strike after `from`.
    let lo = 0;
    let hi = s.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (s[mid] <= from) lo = mid + 1;
      else hi = mid;
    }
    const place = this.place.array as Float32Array;
    const form = this.form.array as Float32Array;
    let n = 0;
    let columns = 0;
    for (let i = lo; i < s.length && s[i] <= minute && n < MAX; i++) {
      const e = this.plan[i];
      const age = (minute - e.minute) * 60;
      carried(e.x, e.z, e.from, minute, this.at, 0);
      place[n * 4] = this.at[0];
      place[n * 4 + 2] = this.at[1];
      place[n * 4 + 3] = age;
      form[n * 4] = e.height;
      form[n * 4 + 1] = e.seed + (e.far ? 2 : 0);
      form[n * 4 + 2] = e.dx;
      form[n * 4 + 3] = e.dz;
      if (age < 4) columns++;
      n++;
    }
    this.count = n;
    this.columns = columns;
    this.geometry.instanceCount = n;
    this.object.visible = n > 0;
    if (n > 0) {
      this.place.clearUpdateRanges();
      this.place.addUpdateRange(0, n * 4);
      this.place.needsUpdate = true;
      this.form.clearUpdateRanges();
      this.form.addUpdateRange(0, n * 4);
      this.form.needsUpdate = true;
    }
  }

  update(time: number, _camera: PerspectiveCamera): void {
    const n = this.count;
    if (n === 0) return;
    const place = this.place.array as Float32Array;
    const tilt = this.tilt.array as Float32Array;
    const h = this.context.heightAt;
    for (let i = 0; i < n; i++) {
      const x = place[i * 4];
      const z = place[i * 4 + 2];
      // The sea's height there and its slope (over two metres each way).
      place[i * 4 + 1] = h(x, z, time);
      tilt[i * 2] = (h(x + 2, z, time) - h(x - 2, z, time)) / 4;
      tilt[i * 2 + 1] = (h(x, z + 2, time) - h(x, z - 2, time)) / 4;
    }
    this.place.clearUpdateRanges();
    this.place.addUpdateRange(0, n * 4);
    this.place.needsUpdate = true;
    this.tilt.clearUpdateRanges();
    this.tilt.addUpdateRange(0, n * 2);
    this.tilt.needsUpdate = true;
  }

  /** What is drawn at this minute (made when asked: the lab's panel). */
  get figures(): string {
    return this.count
      ? `splashes ${this.count} (columns ${this.columns}), 1 draw, ${this.count * 4} tris`
      : "splashes 0";
  }

  dispose(): void {
    this.geometry.dispose();
    this.material.dispose();
  }
}
