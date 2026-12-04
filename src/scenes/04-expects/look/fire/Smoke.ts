import {
  BufferAttribute,
  GLSL3,
  InstancedBufferGeometry,
  InstancedInterleavedBuffer,
  InterleavedBufferAttribute,
  Mesh,
  type Object3D,
  type PerspectiveCamera,
  ShaderMaterial,
  Vector2,
} from "three";
import { victoryPlaceAt } from "../chrono";
import { PAINT_GLSL } from "../paint";
import { bearingDir } from "../space";
import { driftBetween, SMOKE_TOWARD } from "./schedule";
import {
  buildSmokePlan,
  MASS_FLOATS,
  type SmokePlan,
  shotsBy,
} from "./smokePlan";
import type { FireContext, FireLayer } from "./types";

/**
 * The powder smoke of the scene's hour, painted: every gun's and every
 * broadside's of `schedule.ts`, as it stands at a fleet minute.
 *
 * Painted, not simulated, and not the sky's cloud (the owner's remark 1 of
 * part 2c: session 88's smoke was clusters of equal round balls in the
 * clouds' own cream and read as cotton wool, and as cloud). A bank is a
 * few large, unequal masses. Each mass is one flat painted shape standing
 * on the water: long along the air's way and low; its base lying on the
 * sea; its top a row of unequal billows that lean downwind, the air
 * carrying its top on before its foot; its upwind end a thin tail torn
 * into wisps. Inside it are the painting's flat tones with crisp edges and
 * no blur: the top in the sun a warm light, a half tone in the folds, the
 * underside and the shade a grey-brown; fresh smoke at the ports denser
 * and darker, paling as it ages. A cloud of the sky is a white heap with
 * a blue-grey base, high and far; the smoke is warm, low, long and torn.
 *
 * A mass has a place and a size in the world (its length along its own
 * axis, its breadth across it, its height), so it is long from abeam of
 * the air's way and short from along it, and what the eye sees of it
 * changes evenly as the eye goes round it. It is drawn on an upright card
 * turned to the eye, whose depth swells toward the eye in its middle, so
 * masses cut into one another, into the hulls and into the sails along
 * soft curves, and nothing depends on the order they are drawn in.
 *
 * A mass's life is a function of its age alone (`smokePlan.ts`): born
 * small at its gun's port, it shoots out, swells, hangs and lengthens; the
 * air carries it (`carried`); over the last third of its life it sinks and
 * tears into wisps, each mass of a bank at its own minute, never a blurry
 * fade. A gun's own jet is a cone along the gun's line that is at its
 * length in half a second, with a short flash at the muzzle; the billow it
 * leaves is larger than its port within a few seconds.
 *
 * Its idle life: each mass swells and settles by a few hundredths of its
 * height on the idle clock; its outline moves by no more.
 *
 * One instanced mesh, one draw call, drawn after the opaque ships and the
 * sea and before the rigging's lines and the far ships' boards (which are
 * tested against its depth). Its edges are cut by the multisampled
 * coverage (alpha to coverage): crisp, a pixel wide. The depth is the
 * card's own (no depth written a pixel), so what is hidden is not painted.
 *
 * Not the chart's smoke (`components/chart/fx/Smoke.ts`): that one is
 * engraved puffs in ink outlines laid on the chart's ship glyphs in screen
 * space; only its idea of a puff whose whole life is a pure function of its
 * age is kept here.
 */

/** The card's grid: columns across, rows up (its depth swells between them). */
const COLS = 6;
const ROWS = 3;

const VERT = /* glsl */ `
in vec4 aBirth;
in vec4 aMotion;
in vec4 aShape;
in vec4 aSize;
in vec4 aOffset;
in vec4 aTimes;
in vec4 aAxis;
uniform float uMinute;
uniform vec2 uCarry;
uniform float uTime;
uniform vec3 uSun;
out vec3 vP;
flat out vec4 vA;
flat out vec4 vB;
flat out vec4 vC;
flat out vec3 vD;
void main() {
  float age = (uMinute - aBirth.w) * 60.0;
  float life = aShape.w;
  float kind = aTimes.w;
  vB = vec4(0.0, 0.0, 0.0, kind);
  if (age < 0.0 || age >= life) {
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    return;
  }
  vec3 dir = vec3(aMotion.x, 0.0, aMotion.y);
  vec3 base = aBirth.xyz + vec3(uCarry.x, 0.0, uCarry.y);
  if (kind > 0.5 && kind < 1.5) {
    // The flash: a tongue of flame from the muzzle along the gun's line.
    vec2 corner = vec2(position.x, position.y * 2.0 - 1.0);
    vec4 a = modelViewMatrix * vec4(base, 1.0);
    vec4 b = modelViewMatrix * vec4(base + dir * aShape.y, 1.0);
    vec2 ax = b.xy / max(-b.z, 0.01) - a.xy / max(-a.z, 0.01);
    float l = length(ax);
    ax = l > 1e-6 ? ax / l : vec2(0.0, 1.0);
    vec2 across = vec2(-ax.y, ax.x);
    // Its length as the eye sees it, never less than its breadth.
    float seen = max(length(b.xy - a.xy), aShape.x);
    vec3 mid = mix(a.xyz, b.xyz, 0.5);
    vec3 p = mid + vec3(ax * corner.x * seen * 0.5 + across * corner.y * aShape.x * 0.5, 0.0);
    vP = vec3(corner, length(mid));
    gl_Position = projectionMatrix * vec4(p, 1.0);
    // Before its own jet's root: the flame is seen at the muzzle.
    float zf = min(mid.z + 7.0, -0.6);
    gl_Position.z = (projectionMatrix[2][2] * zf + projectionMatrix[3][2]) / -zf * gl_Position.w;
    return;
  }
  float jet = aMotion.z * (1.0 - exp(-age / aTimes.x));
  float grow = 1.0 - exp(-age / aTimes.y);
  float rise = aMotion.w * (1.0 - exp(-age / aTimes.z));
  // Its end: over the last third of its life it sinks and tears.
  float end = 1.0 - smoothstep(life * 0.66, life, age);
  float root = sqrt(age);
  float halfLen = aShape.x + (aShape.y - aShape.x) * grow + aShape.z * root;
  float halfH = (aSize.x + (aSize.y - aSize.x) * grow + 0.1 * aShape.z * root) *
    mix(0.4, 1.0, end);
  // Idle life: a slow swell of a few hundredths.
  halfH *= 1.0 + 0.02 * sin(uTime * 0.37 + aOffset.w);
  float halfC = max(halfLen * aSize.z, 0.05);
  vec3 c = base + dir * jet + aOffset.xyz * grow + vec3(0.0, rise, 0.0);
  // It lies on the water: its foot never under the sea.
  float foot = max(0.2, c.y - halfH);
  vec3 W = vec3(aAxis.x, 0.0, aAxis.y);
  vec3 X = vec3(-aAxis.y, 0.0, aAxis.x);
  vec3 R = normalize(vec3(viewMatrix[0][0], 0.0, viewMatrix[2][0]));
  vec3 toEye = cameraPosition - c;
  vec3 F = normalize(vec3(toEye.x, 0.0, toEye.z) + vec3(1e-4, 0.0, 0.0));
  // What the eye sees of it across the frame and how deep it is along
  // the eye's line: its own length and breadth, by where the eye stands.
  float aw = halfLen * dot(R, W);
  float cw = halfC * dot(R, X);
  float seen = sqrt(aw * aw + cw * cw);
  // How far the eye sees it from its side (1, its downwind end to the
  // right; −1 to the left) or from its end (0).
  float q = aw / seen;
  float af = halfLen * dot(F, W);
  float cf = halfC * dot(F, X);
  float deep = sqrt(af * af + cf * cf);
  // The air carries its top on before its foot: the lean grows with age.
  float lean = aAxis.z * (1.0 - exp(-age / 90.0)) * q;
  float wide = seen * (1.0 + abs(lean));
  float s = position.x * wide;
  float y = position.y * 2.0 * halfH;
  vec4 v = modelViewMatrix * vec4(vec3(c.x, foot, c.z) + R * s + vec3(0.0, y, 0.0), 1.0);
  gl_Position = projectionMatrix * v;
  // The card's depth swells toward the eye in its middle.
  float dome = sqrt(max(0.0, 1.0 - position.x * position.x)) *
    sin(3.14159 * (0.15 + 0.7 * position.y));
  float z = min(v.z + deep * dome * 0.8, -0.6);
  gl_Position.z = (projectionMatrix[2][2] * z + projectionMatrix[3][2]) / -z * gl_Position.w;
  vP = vec3(s, y, length(v.xyz));
  vA = vec4(1.0 / seen, q, 0.5 / halfH, aOffset.w);
  // Fresh smoke is dense and dark; it pales as it ages, to its own floor.
  float dense = aSize.w + (1.0 - aSize.w) * exp(-age / 45.0);
  vB = vec4(lean, aAxis.w, dense, kind);
  // Seen from the sun's side most of it is in the light; against the sun,
  // its rims alone. The sun's side of each billow is the lit one.
  vec2 sunH = normalize(uSun.xz + vec2(1e-5, 0.0));
  float front = dot(F.xz, sunH);
  float toward = smoothstep(-0.7, 0.5, front);
  // Clear of the water it is round beneath; lying on it, level.
  float air = smoothstep(0.3, 1.6, c.y - halfH - 0.2);
  vC = vec4(mix(0.16, 0.8, toward), dot(R.xz, sunH),
    0.08 + 0.42 * fract(aOffset.w * 7.31), air);
  vD = vec3(1.0 - end, 1.0 - toward, seen / (2.2 * halfH));
}
`;

const FRAG = /* glsl */ `
${PAINT_GLSL}
in vec3 vP;
flat in vec4 vA;
flat in vec4 vB;
flat in vec4 vC;
flat in vec3 vD;
out vec4 outColour;

// A row of billows along t: each a rounded head leaning on (its rise long,
// its fall short), a crisp cusp between two.
float bil(float t) {
  float f = fract(t);
  float u = f < 0.57 ? f / 0.57 : (1.0 - f) / 0.43;
  return sqrt(u * (2.0 - u));
}

// A crisp step at t, a pixel wide, its width held to most: where a
// billow's side stands upright the measure's own rate of change is without
// bound, and the step would smear down the whole mass.
float cut(float t, float v, float most) {
  float w = clamp(fwidth(v), 1e-5, most);
  return smoothstep(t - w, t + w, v);
}

void main() {
  float rich = step(1.5, uDepth);
  float kind = vB.w;
  if (kind > 0.5 && kind < 1.5) {
    // The tongue: wide at the muzzle, tapering to its tip.
    float u = vP.x * 0.5 + 0.5;
    float w = 1.0 - 0.75 * u;
    float q = length(vec2(vP.x, vP.y / max(w, 0.05)));
    float cover = clamp((1.0 - q) / max(fwidth(q), 1e-4), 0.0, 1.0);
    if (cover <= 0.0) discard;
    float core = 1.0 - edge(0.55, q + 0.35 * u);
    vec3 flame = mix(vec3(0.97, 0.56, 0.2), vec3(1.0, 0.88, 0.56), core);
    outColour = vec4(toSrgb(aerial(toLinear(flame), vP.z)), cover);
    return;
  }
  float jetK = step(1.5, kind) * step(kind, 2.5);
  float highK = step(2.5, kind);
  float seed = vA.w;
  // Up the mass (0 its foot, 1 its top), along it (−1 its upwind end, 1
  // its downwind end; the top carried on by the lean) and across it.
  float yn = vP.y * vA.z;
  float ts = vP.x * vA.x - vB.x * yn;
  float inside = 1.0 - ts * ts;
  if (inside <= 0.0) discard;
  float q = vA.y;
  float xl = q < 0.0 ? -ts : ts;
  // A billow is about as broad as the mass is high, from wherever it is
  // seen: a long bank is a row of many.
  float u = ts * vD.z;
  // Its billows: unequal heads (the row is bent so no two are a size),
  // and a smaller row on them.
  float w1 = u + seed + 0.27 * sin(1.9 * u + seed * 1.7);
  float b1 = bil(w1);
  float heads = 0.78 * b1 + 0.22 * bil(2.3 * w1 + seed * 2.1);
  // Its height along it: a low tail upwind rising to its head, which
  // falls steeply at the downwind end. A jet is a cone widening from the
  // muzzle to a round head.
  float peak = vC.z;
  float up = clamp((xl + 1.0) / (peak + 1.0), 0.0, 1.0);
  float down = (xl - peak) / (1.0 - peak);
  float along = xl < peak
    ? pow(up, mix(0.42, 0.9, vB.y))
    : sqrt(max(0.0, 1.0 - down * down));
  float nose = max(0.0, (xl - 0.45) / 0.55);
  float cone = mix(0.1, 1.0, pow(smoothstep(-1.0, 0.45, xl), 1.25)) *
    sqrt(max(0.0, 1.0 - nose * nose)) * smoothstep(-1.0, -0.96, xl);
  // Seen from its end it is a plain mound; from its side, its own form.
  float body = mix(sqrt(inside), mix(along, cone, jetK), abs(q)) *
    (0.52 + 0.48 * heads);
  // Torn: the tail, and the whole of it at its life's end, parts into
  // wisps at the cusps of a third row.
  float rag = bil(1.7 * u + seed * 3.3);
  float torn = vB.y * 0.3 * (1.0 - smoothstep(-1.0, peak, xl)) * (1.0 - jetK) + vD.x * 0.85;
  // (And nothing thinner than a few hundredths of its height: a tail ends
  // in a point, never in a hair.)
  body -= torn * (1.0 - rag) + 0.04 * (1.0 - jetK);
  float lump = bil(2.1 * w1 + seed * 5.3 + 0.37);
  // A mass on the water has a level foot; one that hangs higher a lumpy
  // underside; a jet is round about the gun's line.
  float inAir = max(jetK, vC.w);
  float top = mix(body, 0.5 + 0.5 * body, inAir);
  float bot = mix(highK * body * (0.14 + 0.2 * lump),
    0.5 - 0.5 * body * mix(0.72 + 0.28 * lump, 1.0, jetK), inAir);
  float d = max(yn - top, bot - yn);
  float px = fwidth(yn);
  float cover = clamp(0.5 - d / clamp(fwidth(d), 1e-5, 4.0 * px), 0.0, 1.0);
  if (cover <= 0.0) discard;
  // The tones, flat, their edges crisp. Two rolls of smoke, one before the
  // other: the nearer one lower, its own crest catching the sun; over the
  // crest a crease of half tone under the far roll's heads; the foot in
  // shade. The lit caps are deeper on each billow's sunward flank.
  float lit = vC.x;
  float thick = max(top - bot, 1e-3);
  float bs = bil(w1 + 0.16 * vC.y);
  float roll = bil(1.25 * w1 + seed * 4.1 + 0.5);
  float fold = mix(bot + thick * (0.42 + 0.18 * roll),
    0.5 + body * (0.3 * roll - 0.2), inAir);
  float inFar = (yn - fold) / max(top - fold, 1e-3);
  float inNear = (yn - bot) / max(fold - bot, 1e-3);
  float crease = 1.0 - lit * (0.58 + 0.27 * bs);
  float toneFar = 1.0 + cut(crease, inFar, 3.0 * px / max(top - fold, 1e-3));
  // The nearer roll: its foot in shade, its flank a half tone, its crest
  // in the sun (against the sun the shade climbs it).
  float shadeTop = mix(0.85, 0.56, lit) + 0.2 * bs;
  float halfTop = mix(1.2, 0.62, lit) + 0.2 * lump;
  float mostNear = 3.0 * px / max(fold - bot, 1e-3);
  float toneNear = cut(shadeTop, inNear, mostNear) + cut(halfTop, inNear, mostNear);
  float tone = mix(toneNear, toneFar, cut(fold, yn, 3.0 * px));
  // Depth 1: in the light or out of it.
  tone = mix(2.0 * step(1.0, tone), tone, rich);
  float dense = vB.z;
  vec3 light = mix(vec3(0.975, 0.935, 0.84), vec3(0.92, 0.865, 0.76), dense);
  vec3 halfTone = mix(vec3(0.82, 0.765, 0.68), vec3(0.67, 0.61, 0.53), dense);
  vec3 shade = mix(vec3(0.64, 0.585, 0.52), vec3(0.44, 0.40, 0.35), dense);
  // Far off against the sun the light comes through it: its shade a pale
  // grey, never the brown of a shore. Near, it keeps its own grey-brown.
  float through = vD.y * (1.0 - 0.6 * dense) * smoothstep(250.0, 1100.0, vP.z);
  halfTone = mix(halfTone, vec3(0.84, 0.82, 0.78), through);
  shade = mix(shade, vec3(0.73, 0.71, 0.68), through);
  vec3 c = mix(shade, halfTone, clamp(tone, 0.0, 1.0));
  c = mix(c, light, clamp(tone - 1.0, 0.0, 1.0));
  outColour = vec4(toSrgb(aerial(toLinear(c), vP.z)), cover);
}
`;

const DRIFT = bearingDir(SMOKE_TOWARD);

/** The card: a grid across and up, x −1 to 1, y 0 to 1. */
function card(): { positions: Float32Array; index: Uint16Array } {
  const positions = new Float32Array((COLS + 1) * (ROWS + 1) * 3);
  let n = 0;
  for (let r = 0; r <= ROWS; r++) {
    for (let k = 0; k <= COLS; k++) {
      positions[n++] = (k / COLS) * 2 - 1;
      positions[n++] = r / ROWS;
      positions[n++] = 0;
    }
  }
  const index = new Uint16Array(COLS * ROWS * 6);
  n = 0;
  for (let r = 0; r < ROWS; r++) {
    for (let k = 0; k < COLS; k++) {
      const a = r * (COLS + 1) + k;
      const b = a + COLS + 1;
      index[n++] = a;
      index[n++] = a + 1;
      index[n++] = b + 1;
      index[n++] = a;
      index[n++] = b + 1;
      index[n++] = b;
    }
  }
  return { positions, index };
}

export class NoonSmoke implements FireLayer {
  readonly object: Object3D;
  readonly bytes: number;
  private readonly plan: SmokePlan;
  private readonly geometry: InstancedBufferGeometry;
  private readonly material: ShaderMaterial;
  private readonly place: [number, number] = [0, 0];
  private minute = 0;

  constructor(readonly context: FireContext) {
    const plan = buildSmokePlan();
    this.plan = plan;
    const g = new InstancedBufferGeometry();
    const { positions, index } = card();
    g.setAttribute("position", new BufferAttribute(positions, 3));
    g.setIndex(new BufferAttribute(index, 1));
    const buffer = new InstancedInterleavedBuffer(plan.data, MASS_FLOATS, 1);
    const names = [
      "aBirth",
      "aMotion",
      "aShape",
      "aSize",
      "aOffset",
      "aTimes",
      "aAxis",
    ];
    names.forEach((name, i) => {
      g.setAttribute(name, new InterleavedBufferAttribute(buffer, 4, i * 4));
    });
    g.instanceCount = 0;
    this.geometry = g;
    this.material = new ShaderMaterial({
      glslVersion: GLSL3,
      uniforms: {
        ...context.painting.uniforms,
        uMinute: { value: 0 },
        uCarry: { value: new Vector2() },
      },
      vertexShader: VERT,
      fragmentShader: FRAG,
      // Opaque, its edges by the samples' coverage: drawn after the ships
      // and the sea (render order), before the transparent lines and boards.
      alphaToCoverage: true,
      depthWrite: true,
      depthTest: true,
    });
    const mesh = new Mesh(g, this.material);
    mesh.frustumCulled = false;
    mesh.renderOrder = 20;
    // The edge's share of a pixel goes to the samples' coverage alone: it is
    // not written as the frame's alpha (an edge pixel then came out paler
    // than the smoke on both sides of it: a light hair along every outline).
    mesh.onBeforeRender = (renderer) => {
      renderer.getContext().colorMask(true, true, true, false);
    };
    mesh.onAfterRender = (renderer) => {
      renderer.getContext().colorMask(true, true, true, true);
    };
    this.object = mesh;
    this.bytes = plan.data.byteLength + positions.byteLength + index.byteLength;
  }

  set(minute: number): void {
    this.minute = minute;
    const u = this.material.uniforms;
    u.uMinute.value = minute;
    // `carried`'s part that belongs to the minute shown: her place then and
    // how far the air has gone (the mass's own part is in its birth).
    victoryPlaceAt(minute, this.place);
    const run = driftBetween(0, minute);
    (u.uCarry.value as Vector2).set(
      -(this.place[0] - this.plan.ref[0]) + DRIFT[0] * run,
      this.place[1] - this.plan.ref[1] + DRIFT[2] * run,
    );
    // The masses are sorted by birth: those not yet born are not drawn.
    const births = this.plan.births;
    let lo = 0;
    let hi = this.plan.count;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (births[mid] <= minute) lo = mid + 1;
      else hi = mid;
    }
    this.geometry.instanceCount = lo;
  }

  update(_time: number, _camera: PerspectiveCamera): void {}

  get figures(): string {
    return `smoke: ${shotsBy(this.minute)} shots fired, ${this.geometry.instanceCount} of ${this.plan.count} masses born`;
  }

  dispose(): void {
    this.geometry.dispose();
    this.material.dispose();
  }
}
