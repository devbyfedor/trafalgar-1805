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
  LOBE_FLOATS,
  type SmokePlan,
  shotsBy,
} from "./smokePlan";
import type { FireContext, FireLayer } from "./types";

/**
 * The powder smoke of the scene's hour, painted: every gun's and every
 * broadside's of `schedule.ts`, as it stands at a fleet minute.
 *
 * Painted, not simulated: a puff and a bank are clusters of round lobes,
 * each a ball of smoke drawn in the painting's flat tones with crisp edges
 * (the lit top and sunward side, a half tone, the shaded body, the darker
 * underside), lit by the painting's own sun and sky (`paint.ts`), cooled
 * and paled by its air with distance. Each lobe takes a share of its
 * cluster's facing as well as its own, so a bank reads as one mass lit
 * from above and shaded beneath. The lobes are balls in the depth buffer
 * (each pixel's depth is the ball's own), so they cut into one another,
 * into the near ships' hulls and into the sea as round things do, and
 * nothing depends on the order they are drawn in: no lobe ever jumps in
 * front of another as the minute or the eye moves.
 *
 * A lobe's life is a function of its age alone (`smokePlan.ts`): born
 * small at its gun's port, it shoots out, grows, rises toward the lower
 * yards and hangs; the air carries it (`carried`); at its end it shrinks
 * away, each lobe of a bank at its own minute, so a bank thins by breaking
 * into a ragged edge, never by a blurry fade. Its edges are cut by the
 * multisampled coverage (alpha to coverage): crisp, a pixel wide.
 *
 * Its idle life: each lobe swells and settles by a few hundredths of its
 * size on the idle clock; its outline moves by no more.
 *
 * One instanced mesh, one draw call, drawn after the opaque ships and the
 * sea and before the rigging's lines and the far ships' boards (which are
 * tested against its depth: a far ship stands before the smoke or is hidden
 * in it by her board's place).
 *
 * Not the chart's smoke (`components/chart/fx/Smoke.ts`): that one is
 * engraved puffs in ink outlines laid on the chart's ship glyphs in screen
 * space; only its idea of a puff whose whole life is a pure function of its
 * age is kept here.
 */

const VERT = /* glsl */ `
in vec4 aBirth;
in vec4 aMotion;
in vec4 aShape;
in vec4 aOffset;
in vec4 aTimes;
uniform float uMinute;
uniform vec2 uCarry;
uniform float uTime;
out vec2 vUv;
out vec3 vCentre;
out float vRadius;
out float vKind;
out vec3 vBias;
flat out vec4 vBall[6];
void main() {
  float age = (uMinute - aBirth.w) * 60.0;
  float life = aShape.w;
  vKind = aTimes.w;
  if (age < 0.0 || age >= life) {
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    return;
  }
  vec2 corner = position.xy;
  vUv = corner;
  vec3 dir = vec3(aMotion.x, 0.0, aMotion.y);
  vec3 base = aBirth.xyz + vec3(uCarry.x, 0.0, uCarry.y);
  if (vKind > 0.5) {
    // The flash: a tongue of flame from the muzzle along the gun's line.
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
    vCentre = mid;
    vRadius = 0.0;
    vBias = vec3(0.0);
    gl_Position = projectionMatrix * vec4(p, 1.0);
    return;
  }
  float jet = aMotion.z * (1.0 - exp(-age / aTimes.x));
  float grow = 1.0 - exp(-age / aTimes.y);
  float rise = aMotion.w * (1.0 - exp(-age / aTimes.z));
  // Its end: it shrinks away over the last third of its life, as its
  // cloud's other lobes do, so the cloud breaks up into ragged pieces.
  float end = 1.0 - smoothstep(life * 0.66, life, age);
  float r = (aShape.x + (aShape.y - aShape.x) * grow + aShape.z * sqrt(age)) * end;
  // Idle life: a slow swell of a few hundredths.
  r *= 1.0 + 0.03 * sin(uTime * 0.37 + aOffset.w);
  vec3 c = base + dir * jet + aOffset.xyz * grow + vec3(0.0, rise, 0.0);
  vec4 v = modelViewMatrix * vec4(c, 1.0);
  vCentre = v.xyz;
  vRadius = r;
  vBias = normalize(aOffset.xyz + vec3(0.0, 0.4, 0.0) + dir * 0.3);
  // A lobe is a billow, never a lone disc: a core and five smaller balls
  // about it (fewer and smaller beneath, as smoke's underside is flatter),
  // laid by the lobe's own seed. Laid here, once a lobe, not in every
  // pixel: their places and sizes (x, y, radius, how far before the core).
  float seed = aOffset.w;
  vBall[0] = vec4(0.0, -0.08, 0.6, 0.0);
  for (int i = 1; i < 6; i++) {
    float k = float(i);
    float a = seed + k * 1.2566 + 0.35 * sin(seed * 3.7 + k * 2.3);
    vec2 at = vec2(cos(a), sin(a) * 0.82) * 0.42;
    float rb = (0.44 + 0.12 * sin(seed * 2.9 + k * 1.9)) *
      mix(0.72, 1.0, smoothstep(-0.35, 0.1, at.y));
    vBall[i] = vec4(at, rb, 0.18 * sin(seed * 1.7 + k * 2.6));
  }
  gl_Position = projectionMatrix * vec4(v.xy + corner * r, v.z, 1.0);
}
`;

const FRAG = /* glsl */ `
${PAINT_GLSL}
in vec2 vUv;
in vec3 vCentre;
in float vRadius;
in float vKind;
in vec3 vBias;
flat in vec4 vBall[6];
uniform mat4 projectionMatrix;
out vec4 outColour;

float depthOf(float z) {
  float clipZ = projectionMatrix[2][2] * z + projectionMatrix[3][2];
  float clipW = -z;
  return (clipZ / clipW) * 0.5 + 0.5;
}

void main() {
  float rich = step(1.5, uDepth);
  if (vKind > 0.5) {
    // The tongue: wide at the muzzle, tapering to its tip.
    float u = vUv.x * 0.5 + 0.5;
    float w = 1.0 - 0.75 * u;
    float q = length(vec2(vUv.x, vUv.y / max(w, 0.05)));
    float cover = clamp((1.0 - q) / max(fwidth(q), 1e-4), 0.0, 1.0);
    if (cover <= 0.0) discard;
    float core = 1.0 - edge(0.55, q + 0.35 * u);
    vec3 flame = mix(vec3(1.0, 0.80, 0.48), vec3(1.0, 0.95, 0.80), core);
    vec3 c = aerial(toLinear(flame), length(vCentre));
    outColour = vec4(toSrgb(c), cover);
    gl_FragDepth = depthOf(vCentre.z);
    return;
  }
  // The billow's balls (the vertex stage lays them): the core and five
  // about it, so its outline is scalloped and each ball takes its own
  // share of the light from its first second.
  // Beyond every ball and its pixel of fringe: the quad's corners.
  float lim = 1.0 + fwidth(vUv.x);
  if (dot(vUv, vUv) > lim * lim) discard;
  // The loop keeps two numbers and two indices alone (the nearest ball's
  // edge for the outline, the foremost ball for the light); the facing is
  // worked once, after it. (Carrying the facing through the loop, with a
  // division a ball, was a quarter of the smoke's cost.)
  float dmin = 1e9;
  float best = -1e9;
  int fore = -1;
  int near = 0;
  for (int i = 0; i < 6; i++) {
    vec4 b = vBall[i];
    vec2 o = vUv - b.xy;
    float rr = dot(o, o);
    float r2 = b.z * b.z;
    float dist = sqrt(rr) - b.z;
    if (dist < dmin) {
      dmin = dist;
      near = i;
    }
    if (rr < r2) {
      float z = sqrt(r2 - rr) + b.w;
      if (z > best) {
        best = z;
        fore = i;
      }
    }
  }
  float cover = clamp(0.5 - dmin / max(fwidth(dmin), 1e-5), 0.0, 1.0);
  if (cover <= 0.0) discard;
  // The foremost ball's facing here; on the fringe just outside the balls,
  // the nearest ball's edge.
  vec4 ball = vBall[fore < 0 ? near : fore];
  vec2 q = (vUv - ball.xy) / ball.z;
  if (fore < 0) {
    q /= max(1.0, length(q));
    best = ball.w;
  }
  vec3 nq = vec3(q, sqrt(max(0.0, 1.0 - dot(q, q))));
  float bulge = best;
  // The ball's own facing, eye space to world, then its cluster's share.
  vec3 own = nq * mat3(viewMatrix);
  vec3 n = normalize(own + vBias * 1.3);
  float d = dot(n, uSun);
  // The sun's tone in flat steps: the lit top and sunward side, a half
  // tone, the shaded body (depth 1: in the light or out of it). Smoke is
  // not a solid: the sun it takes is scattered through it, so its shade
  // keeps a share of the sun's light and is a grey, never a hole.
  // (The lead, session 88: with the shade at 0.3 of the sun the near
  // banks' shaded lobes were dark grey balls with pale caps and read as
  // boulders; powder smoke under a high sun is pale all through, its
  // shade a light warm grey.)
  float sun = mix(0.3 + 0.7 * edge(0.12, d),
    0.52 + 0.2 * edge(-0.15, d) + 0.28 * edge(0.34, d), rich);
  float up = n.y;
  // The sky's light from above; beneath, the underside a step darker, lit
  // a little by the sea.
  float sky = mix(0.7, 0.5 + 0.18 * edge(-0.3, up) + 0.14 * edge(0.4, up), rich);
  float sea = mix(0.2, 0.16 * edge(0.35, -up), rich);
  float below = mix(1.0, 1.0 - 0.12 * edge(0.5, -up), rich);
  vec3 light = (uSunCol * (uStrength.x * sun) + uSkyCol * (uStrength.y * sky) +
    uSeaCol * (uStrength.z * sea) + vec3(uStrength.w)) * below;
  // Black powder's smoke: a white a little warm, never brown, never black.
  vec3 pigment = toLinear(vec3(0.88, 0.89, 0.9));
  vec3 c = shoulder(pigment * light * uExposure);
  c = aerial(c, length(vCentre));
  outColour = vec4(toSrgb(c), cover);
  gl_FragDepth = depthOf(vCentre.z + vRadius * bulge);
}
`;

const DRIFT = bearingDir(SMOKE_TOWARD);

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
    g.setAttribute(
      "position",
      new BufferAttribute(
        new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]),
        3,
      ),
    );
    g.setIndex(new BufferAttribute(new Uint16Array([0, 1, 2, 0, 2, 3]), 1));
    const buffer = new InstancedInterleavedBuffer(plan.data, LOBE_FLOATS, 1);
    const names = ["aBirth", "aMotion", "aShape", "aOffset", "aTimes"];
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
    this.object = mesh;
    this.bytes = plan.data.byteLength + 4 * 12 + 2 * 6;
  }

  set(minute: number): void {
    this.minute = minute;
    const u = this.material.uniforms;
    u.uMinute.value = minute;
    // `carried`'s part that belongs to the minute shown: her place then and
    // how far the air has gone (the lobe's own part is in its birth).
    victoryPlaceAt(minute, this.place);
    const run = driftBetween(0, minute);
    (u.uCarry.value as Vector2).set(
      -(this.place[0] - this.plan.ref[0]) + DRIFT[0] * run,
      this.place[1] - this.plan.ref[1] + DRIFT[2] * run,
    );
    // The lobes are sorted by birth: those not yet born are not drawn.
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
    return `smoke: ${shotsBy(this.minute)} shots fired, ${this.geometry.instanceCount} of ${this.plan.count} lobes born`;
  }

  dispose(): void {
    this.geometry.dispose();
    this.material.dispose();
  }
}
