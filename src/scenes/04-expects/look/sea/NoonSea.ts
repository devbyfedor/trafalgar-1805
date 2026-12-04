import {
  BufferAttribute,
  BufferGeometry,
  GLSL3,
  type Matrix4,
  Mesh,
  type Object3D,
  type PerspectiveCamera,
  ShaderMaterial,
  type Texture,
  Vector4,
} from "three";
import { HullModel } from "@/scenes/03-fleets/look/form";
import type { LookType } from "@/scenes/03-fleets/look/types";
import { PAINT_GLSL, type Painting } from "../paint";
import { bearingDir } from "../space";
import { VICTORY_HEADING, VICTORY_TYPE } from "../victory";
import {
  glslFloat,
  SWELL,
  type SystemMean,
  swellHeight,
  systemGlsl,
  systemMean,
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
 *   from the grid: flat bands by how steeply the eye meets the water (the
 *   deep blue-green under the eye, the paler, greyer blue far off), lying
 *   straight across the frame as scene 1's strips do, their edges crisp,
 *   each waving a little along the crests and never closing on itself;
 *   the swell's crests as long, thin lighter lines with a fainter line
 *   under each, on the eye's side, laid in strokes that taper, thinning
 *   toward the horizon and gone before the pixels cannot hold them. That
 *   is the eye by the water. From a height (the eye 6 m up and more, in
 *   full from 14 m) long lines would lie as rules on a chart, so there
 *   they are a brush's short strokes: some 40 to 150 m with as much bare
 *   crest between, pointed at both ends, bowed, in the water's own tone a
 *   few bands lighter, and fewer near the eye;
 * - the ship's marks (`setShip`): the lighter line where her hull meets
 *   the water, her wake, her shadow, her side's reflection; and toward
 *   the sun a faint sheen and a sparkle on the near water.
 *
 * Depth 1, "as scene 1": a few flat bands and the crest lines, no air.
 * Depth 2, "richer": twice the bands, the swell's sunlit backs and shaded
 * faces a step each way in long stripes (the eye by the water only), her
 * shadow, her side mirrored close under her and breaking into strokes,
 * and the air: everything goes to the haze far off.
 */

/**
 * 1: each band's far edge carries a crest line and a fainter line under
 * it, as each of scene 1's strips does (lines across the frame from every
 * side, also where the eye looks along the swell's crests); 0: the only
 * crest lines are the swell's own, as the lead asked (session 86).
 */
const BAND_CRESTS: 0 | 1 = 0;

/** Stations along a ship's waterline, sternpost to stem, less one. */
const STATIONS = 24;

/** A ship on this water: where she is, how she heads and moves, what she is. */
export interface SeaShip {
  /** Her middle on the waterline, world metres (x east, z south). */
  x: number;
  z: number;
  /** Degrees from north. */
  heading: number;
  /** Her speed through the water. */
  knots: number;
  type: LookType;
  /** Built as geometry near the eye (true), or one of the far ships' drawings. */
  near?: boolean;
  /** Her own depth map from the sun, if the stage gives her one (her shadow on the water). */
  shadow?: SeaShadow | null;
}

/** A ship's depth map from the sun (`stage.ts`): the map, world to its clip space, one texel's share. */
export interface SeaShadow {
  depth: Texture;
  matrix: Matrix4;
  texel: number;
}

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

// The ship on this water (setShip): her middle (x, z) and her heading's
// unit vector on (x, z); her waterline's ends from her middle along her
// keel, the wake's strength, and 1 when there is a ship; her waterline's
// half-breadths at ${STATIONS + 1} stations from her sternpost to her stem.
uniform vec4 uShip;
uniform vec4 uShipForm;
uniform float uWater[${STATIONS + 1}];
uniform sampler2D uShadow;
uniform mat4 uShadowMat;
uniform float uShadowOn;

// Metres from her waterline's outline to a point of her own frame (x
// ahead of her middle, y off her keel, either side alike).
float hullDistance(vec2 q) {
  float x0 = uShipForm.x;
  float span = uShipForm.y - uShipForm.x;
  vec2 a = vec2(x0, 0.0);
  float d = 1e3;
  for (int i = 0; i <= ${STATIONS + 1}; i++) {
    vec2 b = i > ${STATIONS}
      ? vec2(uShipForm.y, 0.0)
      : vec2(x0 + span * float(i) / ${f(STATIONS)}, uWater[min(i, ${STATIONS})]);
    vec2 ab = b - a;
    float t = clamp(dot(q - a, ab) / max(dot(ab, ab), 1e-6), 0.0, 1.0);
    d = min(d, length(q - a - ab * t));
    a = b;
  }
  return d;
}

// A level ray from a point of her own frame (o) along a unit vector (r),
// against her waterline's outline: metres along it to her near side (x; to
// the nearest of her outline when it passes her by), how far inside her
// outline's two ends it passes, m, less than nothing when it misses her
// (y), and 1 when she lies ahead of it (z).
vec3 hullAhead(vec2 o, vec2 r) {
  float x0 = uShipForm.x;
  float span = uShipForm.y - uShipForm.x;
  vec2 n = vec2(-r.y, r.x);
  vec2 v = vec2(x0, 0.0) - o;
  float la = dot(n, v);
  float da = dot(r, v);
  float lc = la;
  float dc = da;
  float lo = la;
  float hi = la;
  float t = 1e4;
  float nearest = abs(la);
  float nearestAt = da;
  for (int i = 0; i <= ${STATIONS + 1}; i++) {
    float bx = i > ${STATIONS} ? uShipForm.y : x0 + span * float(i) / ${f(STATIONS)};
    float by = i > ${STATIONS} ? 0.0 : uWater[min(i, ${STATIONS})];
    vec2 vs = vec2(bx, by) - o;
    vec2 vp = vec2(bx, -by) - o;
    float lb = dot(n, vs);
    float db = dot(r, vs);
    float ld = dot(n, vp);
    float dd = dot(r, vp);
    if (la * lb < 0.0) {
      float at = mix(da, db, la / (la - lb));
      if (at > 0.0) t = min(t, at);
    }
    if (lc * ld < 0.0) {
      float at = mix(dc, dd, lc / (lc - ld));
      if (at > 0.0) t = min(t, at);
    }
    if (abs(lb) < nearest) { nearest = abs(lb); nearestAt = db; }
    if (abs(ld) < nearest) { nearest = abs(ld); nearestAt = dd; }
    lo = min(lo, min(lb, ld));
    hi = max(hi, max(lb, ld));
    la = lb;
    da = db;
    lc = ld;
    dc = dd;
  }
  if (t > 9e3) t = nearestAt;
  return vec3(t, min(-lo, hi), step(0.0, t));
}

// How much of the sun her hull, masts and sails keep off a point of the
// water (the stage's map of her from the sun, depth 2), taken at four
// places down the pixel so a yard's thin shadow does not flicker.
float castOn(vec3 world, vec3 down) {
  float dark = 0.0;
  for (int i = 0; i < 4; i++) {
    vec3 at = world + down * (float(i) - 1.5) * 0.25 + uSun * 0.3;
    vec4 s = uShadowMat * vec4(at, 1.0);
    vec3 m = s.xyz * 0.5 + 0.5;
    float inside = step(0.0, m.x) * step(m.x, 1.0) * step(0.0, m.y) * step(m.y, 1.0) * step(m.z, 1.0);
    dark += inside * (1.0 - step(m.z, textureLod(uShadow, m.xy, 0.0).r));
  }
  return dark * 0.25;
}

// How much of a system is still drawn where a pixel holds this much of
// its phase, radians: it goes before the pixels cannot hold its lines.
float resolved(float turn) {
  return 1.0 - smoothstep(0.5, 1.8, turn);
}

// The swell's crest line and the fainter line under it, on the eye's side
// (x, y: how much of the pixel each covers). "psi0" is the crests' phase; a
// line is as wide as "metres" of water, within a brush's limits, thinner
// where the crest stands low, as scene 1 draws it, and laid in long
// strokes along the crest that taper to nothing ("along": the strokes'
// rate, rad/m; "gate": how much of a crest is left bare), each crest's in
// its own places.
//
// From a height ("high": 0 by the water, 1 from a mast's height) the long
// strokes would be rules laid on a chart, so there the brush is shorter:
// strokes of some 40 to 150 m with as much bare crest between them, each
// pointed at both ends and bowed over its length, and fewer of them near
// the eye.
//
// "STEEP": a line's slope in the frame where it begins to go, and where it
// is gone (scene 1's crest lines lie across the frame, every one).
const vec2 STEEP = vec2(0.04, 0.09);
vec2 crestLines(float psi0, float h, vec2 run, float amp, float metres,
    float along, vec2 gate, float foot, vec2 p, vec3 toCam, float px, float high) {
  float n = floor(psi0 / 6.2831853 + 0.25);
  float m = dot(p, vec2(-run.y, run.x));
  float sb = m * 0.0262 + n * 2.1 + 1.2 * sin(m * 0.0081 + n * 1.3);
  float arc = sin(sb);
  float psi = psi0 + high * 0.34 * sign(sin(n * 1.9 + 0.4)) * arc;
  vec2 grad = vec2(dFdx(psi), dFdy(psi));
  float turn = max(length(grad), 1e-9);
  float d = cos(psi) / turn;
  // A crest that runs at the eye stands steep in the frame: a scratch down
  // the water, a rope from her stem, a rule from her stern. A line is
  // drawn only while it lies across the frame (its slope there, as drawn).
  float lying = 1.0 - smoothstep(STEEP.x, STEEP.y,
    abs(grad.x) / max(abs(grad.y), 1e-9));
  float s = m * along;
  float stroke = 0.5 + 0.5 * sin(s + n * 2.399 + 1.3 * sin(s * 0.37 + n * 1.7));
  float chance = fract(sin(floor(sb / 6.2831853) * 12.9898 + n * 78.233) * 43758.5453);
  float kept = mix(0.55, 1.0, smoothstep(60.0, 350.0, length(toCam.xz)));
  float brush = smoothstep(0.12, 0.85, arc) * smoothstep(chance - 0.15, chance + 0.15, kept);
  float body = smoothstep(gate.x, gate.y, stroke) * mix(1.0, brush, high);
  float lift = clamp(h / (0.75 * amp), 0.0, 1.0);
  float swell = 0.5 + 0.5 * sin(s * 2.7 + n * 4.1 + 1.1 * sin(s * 1.3 + n));
  // (A quiet stroke needs more breadth than a white line to be seen.)
  float hw = clamp(0.5 * metres * mix(1.0, 1.8, high) / foot,
      mix(0.5, 1.0, high) * px, mix(2.0, 2.6, high) * px)
    * (0.3 + 0.7 * lift) * (0.4 + 0.6 * swell) * body;
  float on = smoothstep(0.2, 0.6, sin(psi)) * smoothstep(0.0, 0.35 * px, hw) * lying;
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
  // How high the eye stands: 0 by the water, 1 from a mast's height.
  float high = smoothstep(6.0, 14.0, cameraPosition.y);
  float px = uViewport.y / 1080.0;
  vec2 dpx = dFdx(p);
  vec2 dpy = dFdy(p);
  vec2 runA = ${dir(A)};

  float hA;
  vec2 gA;
  float cA;
  swellA(p, uTime, hA, gA, cA);
  // The crests bend a little along their length, as long backs do.
  float across = dot(p, vec2(-runA.y, runA.x));
  cA += 0.05 * sin(across * 0.0149 + 0.8 * sin(across * 0.0063 + 2.0) - uTime * 0.04);

  // Metres of water a pixel holds along the swell's run.
  float footA = length(vec2(dot(dpx, runA), dot(dpy, runA)));
  float seenA = resolved(footA * ${f(A.k)});

  // The bands: how steeply the eye meets the water, in steps (three to
  // two doublings at depth 2, about half as many at depth 1).
  float down = max(V.y, 1e-4);
  // Looking toward the sun over the near water, the bands step lighter: a
  // faint sheen, never a path to the horizon (the sun stands 43° up: its
  // glitter lies near the eye).
  vec2 sunward = normalize(uSun.xz);
  float lobe = pow(max(dot(normalize(-V.xz), sunward), 0.0), 14.0)
    * smoothstep(0.05, 0.24, down);
  float per = mix(0.8, 1.5, rich);
  // The steps go by the water's depth into the frame (the camera is
  // level), so the bands lie straight across it, as scene 1's strips do.
  vec3 ahead = normalize(vec3(-viewMatrix[0][2], 0.0, -viewMatrix[2][2]));
  float level = down / max(dot(-V, ahead), 0.05);
  float base = log2(level / 0.004) * per;
  // Each band's edge waves along the crests, as each of scene 1's strips
  // has its own profile: two long waves, each band's set off from the
  // next, and never so steep that an edge could turn back on itself.
  float waves = min(0.2, 18.0 * per / dist)
      * sin(across * 0.0331 + 2.1 * base - uTime * 0.07)
    + min(0.1, 8.0 * per / dist)
      * sin(across * 0.0757 - 1.3 * base + 2.3 + uTime * 0.05);
  float b = base + waves - 0.87 * per * lobe;
  float w = clamp(fwidth(b), 1e-4, 1.0);
  float q = floor(b) + smoothstep(1.0 - w, 1.0, fract(b));
  float tone = clamp(q / (6.64 * per), 0.0, 1.0);
  vec3 far = toLinear(vec3(0.44, 0.61, 0.70));
  vec3 mid = toLinear(vec3(0.15, 0.36, 0.47));
  vec3 near = toLinear(vec3(0.07, 0.22, 0.29));
  vec3 c = mix(mix(far, mid, clamp(tone * 2.0, 0.0, 1.0)), near,
    clamp(tone * 2.0 - 1.0, 0.0, 1.0));

  // Scene 1's strips: each band's far edge its crest, a lighter line that
  // is thicker where the edge's own wave stands high and thicker toward
  // the eye, and a fainter line under it.
  float bandTurn = max(fwidth(b), 1e-5);
  float into = fract(b) / bandTurn;
  float edgeLift = max(0.0, waves / (min(0.2, 18.0 * per / dist) + min(0.1, 8.0 * per / dist)));
  float edgeWide = (1.0 + 3.0 * tone) * px * (0.35 + 0.65 * edgeLift);
  float edgeOn = ${f(BAND_CRESTS)} * step(0.0, b) * step(b, 6.64 * per + 1.0)
    * (1.0 - smoothstep(0.1, 0.3, bandTurn));
  float edgeCrest = (1.0 - smoothstep(edgeWide - 0.5, edgeWide + 0.5, into)) * edgeOn;
  float edgeInner = (1.0 - smoothstep(edgeWide * 2.6 - 0.5, edgeWide * 2.6 + 0.5, into)) * edgeOn;

  // Depth 2: the swell's sunlit backs and shaded faces, a step each way,
  // in long stripes along the crests. They are the low eye's: from a
  // height they would lie as straight-edged wedges, and are left out.
  // Nor where the eye looks along the crests (from abeam of her at noon):
  // a stripe's edge then runs straight at the eye, a seam across the bands.
  float tilt = -cos(cA) * clamp(dot(runA, sunward) * 4.0, -1.0, 1.0);
  float lit = edge(0.4, tilt) + edge(-0.4, tilt) - 1.0;
  float endOn = smoothstep(0.6, 0.85,
    abs(dot(vec2(-runA.y, runA.x), normalize(V.xz))));
  c *= 1.0 + rich * 0.085 * lit * seenA * (1.0 - high) * (1.0 - endOn);

  // The crests' lines: the swell's long backs only.
  vec2 lA = crestLines(cA, hA, runA, ${f(A.amp)}, 6.0, ${f(A.k / 3.1)},
    vec2(0.04, 0.4), footA, p, toCam, px, high) * seenA
    * (1.0 - 0.6 * smoothstep(500.0, 3000.0, dist))
    // Seen end on, a far crest's least bend is drawn out into a hook: the
    // line goes before that (sooner from a height, where the strokes bow).
    * (1.0 - smoothstep(mix(28.0, 8.0, high), mix(70.0, 16.0, high),
      abs(dot(vec2(-runA.y, runA.x), normalize(V.xz))) / down));
  vec3 light = toLinear(vec3(0.84, 0.92, 0.95));
  c = mix(c, mix(c, light, 0.12), edgeInner * 0.55);
  c = mix(c, mix(c, light, 0.27), edgeCrest * 0.75);
  // From a height the strokes are quiet: the water's own tone two or
  // three bands lighter, not a white line.
  float toneUp = clamp((q - 1.7 * per) / (6.64 * per), 0.0, 1.0);
  vec3 lighter = mix(mix(far, mid, clamp(toneUp * 2.0, 0.0, 1.0)), near,
    clamp(toneUp * 2.0 - 1.0, 0.0, 1.0));
  c = mix(c, mix(mix(c, light, 0.15), mix(c, lighter, 0.5), high), lA.y * 0.55);
  c = mix(c, mix(mix(c, light, 0.34), lighter, high), lA.x * mix(0.75, 0.9, high));

  // The sparkle under the sun: short glints on the near water, each
  // flickering on its own beat.
  vec2 sunGrid = vec2(dot(p, sunward) / 1.3, dot(p, vec2(-sunward.y, sunward.x)) / 1.1);
  vec2 cell = floor(sunGrid);
  vec2 within = fract(sunGrid);
  float chance = fract(sin(dot(cell, vec2(127.1, 311.7))) * 43758.5453);
  float other = fract(chance * 57.31);
  float tall = max(0.07, 0.75 * fwidth(sunGrid.x));
  float glint = (1.0 - smoothstep(tall * 0.6, tall, abs(within.x - 0.5)))
    * (1.0 - smoothstep(0.06 + 0.14 * other, 0.09 + 0.14 * other, abs(within.y - 0.5)))
    * step(1.0 - 0.6 * smoothstep(0.12, 0.7, lobe), chance)
    * step(fract(other * 7.3 + uTime * (0.5 + chance)), 0.4)
    * (1.0 - smoothstep(0.25, 0.5, fwidth(sunGrid.x)));
  c = mix(c, mix(uSunCol, vec3(1.0), 0.5) * 0.85, glint * 0.7);

  // The ship's marks on the water, in her own frame: x ahead of her
  // middle, y to starboard.
  vec2 rel = p - uShip.xy;
  vec2 own = vec2(dot(rel, uShip.zw), dot(rel, vec2(-uShip.w, uShip.z)));
  float shipOn = uShipForm.w;
  float halfLength = 0.5 * (uShipForm.y - uShipForm.x);

  // Depth 2: her shadow, a flat darker tone.
  if (rich * uShadowOn * shipOn > 0.5 && abs(own.x) < 150.0 && abs(own.y) < 150.0) {
    c *= 1.0 - 0.3 * castOn(vWorld, vec3(dpy.x, 0.0, dpy.y));
  }

  // Depth 2: her side mirrored in the smooth water between the swells: a
  // darker tone close under her, breaking into strokes further from her,
  // gone where the water no longer holds a mirror. The water is taken as
  // level: what a point shows is her side as high as the eye's ray, turned
  // up off the water, meets it.
  vec2 rayOwn = normalize(vec2(dot(-V.xz, uShip.zw), dot(-V.xz, vec2(-uShip.w, uShip.z))));
  vec2 sideways = vec2(-rayOwn.y, rayOwn.x);
  float lateral = max(length(vec2(dot(sideways, dFdx(own)), dot(sideways, dFdy(own)))), 1e-4);
  float flatDist = max(length(toCam.xz), 1.0);
  float rise = down / max(length(V.xz), 1e-4);
  float reach = 1e3;
  float inside = -1.0;
  if (rich * shipOn > 0.5 && abs(own.x) < halfLength + 70.0 && abs(own.y) < 75.0) {
    vec3 hit = hullAhead(own, rayOwn);
    reach = hit.z > 0.5 ? hit.x : 1e3;
    inside = hit.y;
  }
  float seenUp = reach * rise;
  float seenAt = (own.x + rayOwn.x * reach) / halfLength;
  float sideTop = 9.3 + 3.7 * smoothstep(0.1, -0.9, seenAt) + 1.5 * smoothstep(0.5, 1.0, seenAt);
  // The mirror ends about six tenths of the way up her side: 1 there.
  float up = seenUp / (0.62 * sideTop);
  // Its ends draw in as it goes from her, and waver with the strokes.
  float margin = inside - 5.0 * up * up + 0.5 * sin(seenUp * 7.0 + uTime * 0.6);
  float covered = clamp(margin / (lateral * (1.0 + reach / flatDist)) + 0.5, 0.0, 1.0);
  // The strokes: uneven in their spacing, each broken along its length.
  float beat = seenUp * 6.0 + 1.6 * sin(seenUp * 1.7 + 0.7)
    + 1.3 * sin(seenAt * 9.0 + uTime * 0.8) + uTime * 0.6;
  float broken = 0.45 * smoothstep(0.15, 0.5, up)
    * sin(seenAt * 21.0 + floor(beat / 6.2831853 + 0.25) * 2.4 + uTime * 0.3);
  float bars = edge(mix(-0.5, 1.0, clamp((up - 0.15) / 0.85, 0.0, 1.0)) + broken, sin(beat));
  float mirror = max(1.0 - edge(0.15, up), bars * (1.0 - edge(1.0, up)))
    * covered * (1.0 - smoothstep(25.0, 60.0, reach));
  c = mix(c, toLinear(vec3(0.06, 0.12, 0.16)), 0.42 * mirror);

  // Where her hull meets the water: a quiet line of lighter water along
  // her side, lapping a little, and a fainter one outside it.
  float hullD = 1e3;
  if (shipOn > 0.5 && abs(own.x) < halfLength + 12.0 && abs(own.y) < 22.0) {
    hullD = hullDistance(vec2(own.x, abs(own.y)));
  }
  float hullTurn = max(length(vec2(dFdx(hullD), dFdy(hullD))), 1e-6);
  float beside = step(hullD, 6.0) * shipOn;
  float lap = 0.42 * (0.75 + 0.35 * sin(own.x * 0.55 + uTime * 0.8 + sign(own.y) * 1.7));
  float lapPx = max(lap / hullTurn, 1.1 * px);
  float outPx = max((lap + 0.7) / hullTurn, lapPx + 1.3 * px);
  float along1 = (1.0 - smoothstep(lapPx - 0.5, lapPx + 0.5, hullD / hullTurn)) * beside;
  float along2 = (1.0 - smoothstep(outPx - 0.5, outPx + 0.5, hullD / hullTurn)) * beside;

  // Her wake at a knot and a half: a tongue of smoother water astern, its
  // edges waving, and a thin line running off each quarter.
  float astern = uShipForm.x - own.x;
  float wake = uShipForm.z * shipOn * step(0.0, astern);
  float tongueHalf = (1.9 + 0.1 * astern) * (1.0 - smoothstep(24.0, 46.0, astern))
    * (0.8 + 0.22 * sin(astern * 0.42 - uTime * 0.7));
  // (Gone before its breadth is: an edge of no breadth would leave a
  // hairline down her keel's line astern.)
  float tongue = (1.0 - edge(0.0, abs(own.y) - tongueHalf)) * wake
    * (1.0 - smoothstep(36.0, 45.0, astern));
  float arm = abs(abs(own.y) - (1.4 + 0.27 * astern));
  float armTurn = max(length(vec2(dFdx(arm), dFdy(arm))), 1e-6);
  float armPx = max(0.2 / armTurn, 0.55 * px);
  float strokes = smoothstep(0.25, 0.6,
    0.5 + 0.5 * sin(astern * 0.33 - uTime * 0.5 + sign(own.y) * 2.0));
  float arms = (1.0 - smoothstep(armPx - 0.5, armPx + 0.5, arm / armTurn)) * wake
    * strokes * (1.0 - smoothstep(16.0, 58.0, astern));

  c = mix(c, mix(c, light, 0.07), tongue);
  c = mix(c, mix(c, light, 0.15), max(along2 * 0.6, arms * 0.7));
  c = mix(c, mix(c, light, 0.36), along1 * 0.8);

  c = aerial(c, dist);
  outColour = vec4(toSrgb(c), 1.0);
}`;

export class NoonSea {
  readonly object: Object3D;
  private readonly mesh: Mesh;
  private readonly size: number;
  private readonly ship = new Vector4(0, 0, 0, -1);
  private readonly shipForm = new Vector4(0, 0, 0, 0);
  private readonly water = new Float32Array(STATIONS + 1);

  constructor(painting: Painting) {
    const g = grid();
    const m = new ShaderMaterial({
      glslVersion: GLSL3,
      // The painting's own uniforms, shared as they are, and the ship's.
      uniforms: {
        ...painting.uniforms,
        uShip: { value: this.ship },
        uShipForm: { value: this.shipForm },
        uWater: { value: this.water },
      },
      vertexShader: VERTEX,
      fragmentShader: FRAGMENT,
    });
    this.mesh = new Mesh(g, m);
    this.mesh.frustumCulled = false;
    this.object = this.mesh;
    this.size =
      (g.getAttribute("position").array as Float32Array).byteLength +
      ((g.getIndex()?.array as Uint16Array | undefined)?.byteLength ?? 0);
    // The samples' ship, until the stage says otherwise.
    this.setShip({
      x: 0,
      z: 0,
      heading: VICTORY_HEADING,
      knots: 1.5,
      type: VICTORY_TYPE,
    });
  }

  /**
   * The ship whose marks the water bears: the lighter line where her hull
   * meets it, her wake, and (depth 2, from the stage's map of her from the
   * sun) her shadow. Null: none. One ship: the camera's own.
   */
  setShip(ship: SeaShip | null): void {
    if (!ship) {
      this.shipForm.set(0, 0, 0, 0);
      return;
    }
    const model = new HullModel(ship.type.spec, ship.type.form);
    const middle = ship.type.spec.hull.waterlineLength / 2;
    const x0 = model.sternX(0);
    const x1 = model.stemX(0);
    for (let i = 0; i <= STATIONS; i++) {
      const x = x0 + ((x1 - x0) * i) / STATIONS;
      this.water[i] = model.hb(x, 0.05);
    }
    const ahead = bearingDir(ship.heading);
    this.ship.set(ship.x, ship.z, ahead[0], ahead[2]);
    // A knot and a half draws the wake in full; a ship lying still has none.
    this.shipForm.set(
      x0 - middle,
      x1 - middle,
      Math.min(1, Math.max(0, ship.knots / 1.5)),
      1,
    );
  }

  /**
   * Every ship on this water (A2 part 2a), the camera's own first: their
   * marks, by what each is (near or far). For now the first ship's only,
   * as `setShip`.
   */
  setShips(ships: readonly SeaShip[]): void {
    this.setShip(ships[0] ?? null);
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
