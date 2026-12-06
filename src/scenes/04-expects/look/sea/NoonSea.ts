import {
  BufferAttribute,
  BufferGeometry,
  GLSL3,
  Matrix4,
  Mesh,
  type Object3D,
  type PerspectiveCamera,
  ShaderMaterial,
  type Texture,
  Vector2,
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
 *   each band's far edge carries scene 1's crest line, thin and light, a
 *   fainter line under it, paler toward the horizon and gone where the
 *   bands crowd (the owner's decision of session 87);
 *   by the water those are the sea's only lines (session 88, the owner's
 *   fix 1: the swell's own crests, straight on the water, lay as ruled
 *   slanted lines across them where one passed under the eye). From a
 *   height (the eye 6 m up and more, in full from 14 m) the swell's crests
 *   are a brush's short strokes: some 40 to 150 m with as much bare crest
 *   between, pointed at both ends, bowed, in the water's own tone a few
 *   bands lighter, and fewer near the eye;
 * - every ship's marks (`setShips`): for a ship built near the eye, the
 *   lighter line where her hull meets the water, her wake by her way, her
 *   shadow (from her own map from the sun, the stage's shared map, or her
 *   hull's outline), her side's reflection; for a far ship, a touch at her
 *   foot (light where her side is lit, her shadow where it falls toward
 *   the eye) and a short wake if she is under way; and toward the sun a
 *   faint sheen and a sparkle on the near water.
 *
 * Depth 1, "as scene 1": a few flat bands and the crest lines, no air.
 * Depth 2, "richer": twice the bands, the swell's sunlit backs and shaded
 * faces a step each way in long stripes (the eye by the water only), the
 * ships' shadows and reflections, and the air: everything goes to the
 * haze far off.
 */

/**
 * 1: each band's far edge carries a crest line and a fainter line under
 * it, as each of scene 1's strips does (lines across the frame from every
 * side, also where the eye looks along the swell's crests): the owner's
 * decision of session 87, in every view.
 */
const BAND_CRESTS: 0 | 1 = 1;

/** Stations along a ship's waterline, sternpost to stem, less one. */
const STATIONS = 24;
/** The ships built near the eye whose marks are drawn in full, the camera's own first. */
const NEAR_MAX = 6;
/** The far ships whose marks are drawn. */
const FAR_MAX = 64;
/** The near ships' own maps from the sun the water can take their shadows from. */
const MAPS = 4;
/** The far ships' marks are drawn within this reach of the eye, m (beyond, the haze has them). */
const FAR_REACH = 12000;
/** The far ships beyond the frame's own breadth still drawn: a shifted frame's share, radians. */
const FAR_MARGIN = 0.35;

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
const W = STATIONS + 1;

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
uniform mat4 projectionMatrix;
in vec3 vWorld;
out vec4 outColour;

${systemGlsl("swellA", SWELL)}

// The ships near the eye (setShips), the camera's own first: each one's
// middle (x, z) and her heading's unit vector on (x, z); her waterline's
// ends from her middle along her keel, her wake's strength, her side's
// height against the Victory's; her own map's number (less than nothing:
// none) and her freeboard amidships, m; her waterline's half-breadths at
// ${W} stations from her sternpost to her stem.
uniform int uNearCount;
uniform vec4 uNearPos[${NEAR_MAX}];
uniform vec4 uNearForm[${NEAR_MAX}];
uniform vec4 uNearMore[${NEAR_MAX}];
uniform float uNearWater[${NEAR_MAX * W}];
// The far ships: each one's middle and heading as above; her waterline's
// half length and half breadth, her wake's strength, her freeboard.
uniform int uFarCount;
// The nearest and the farthest of them from the eye, m (only water that
// far off can bear their marks).
uniform vec2 uFarSpan;
uniform vec4 uFarPos[${FAR_MAX}];
uniform vec4 uFarForm[${FAR_MAX}];
// The stage's shared map from the sun (the Victory's round), and the near
// ships' own maps.
uniform sampler2D uShadow;
uniform mat4 uShadowMat;
uniform float uShadowOn;
${Array.from({ length: MAPS }, (_, i) => `uniform sampler2D uShipMap${i};`).join("\n")}
uniform mat4 uShipMapMat[${MAPS}];

// Metres from a near ship's waterline outline to a point of her own frame
// (x ahead of her middle, y off her keel, either side alike), and the
// outward unit normal there.
float hullDistance(int s, vec2 q, out vec2 nrm) {
  vec4 F = uNearForm[s];
  float x0 = F.x;
  float span = F.y - F.x;
  int base = s * ${W};
  vec2 a = vec2(x0, 0.0);
  float d = 1e3;
  nrm = vec2(0.0, 1.0);
  for (int i = 0; i <= ${W}; i++) {
    vec2 b = i > ${STATIONS}
      ? vec2(F.y, 0.0)
      : vec2(x0 + span * float(i) / ${f(STATIONS)}, uNearWater[base + min(i, ${STATIONS})]);
    vec2 ab = b - a;
    float t = clamp(dot(q - a, ab) / max(dot(ab, ab), 1e-6), 0.0, 1.0);
    vec2 off = q - a - ab * t;
    float l = length(off);
    if (l < d) {
      d = l;
      nrm = off / max(l, 1e-6);
    }
    a = b;
  }
  return d;
}

// A level ray from a point of a near ship's own frame (o) along a unit
// vector (r), against her waterline's outline: metres along it to her near
// side (x; to the nearest of her outline when it passes her by), how far
// inside her outline's two ends it passes, m, less than nothing when it
// misses her (y), and 1 when she lies ahead of it (z).
vec3 hullAhead(int s, vec2 o, vec2 r) {
  vec4 F = uNearForm[s];
  float x0 = F.x;
  float span = F.y - F.x;
  int base = s * ${W};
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
  for (int i = 0; i <= ${W}; i++) {
    float bx = i > ${STATIONS} ? F.y : x0 + span * float(i) / ${f(STATIONS)};
    float by = i > ${STATIONS} ? 0.0 : uNearWater[base + min(i, ${STATIONS})];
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

// How much of the sun a map's caster keeps off a point of the water, taken
// at four places down the pixel so a yard's thin shadow does not flicker.
float darkIn(sampler2D map, mat4 mat, vec3 world, vec3 down) {
  float dark = 0.0;
  for (int i = 0; i < 4; i++) {
    vec3 at = world + down * (float(i) - 1.5) * 0.25 + uSun * 0.3;
    vec4 s = mat * vec4(at, 1.0);
    vec3 m = s.xyz * 0.5 + 0.5;
    float inside = step(0.0, m.x) * step(m.x, 1.0) * step(0.0, m.y) * step(m.y, 1.0) * step(m.z, 1.0);
    dark += inside * (1.0 - step(m.z, textureLod(map, m.xy, 0.0).r));
  }
  return dark * 0.25;
}

float shipMapDark(int k, vec3 world, vec3 down) {
${Array.from(
  { length: MAPS },
  (_, i) =>
    `  if (k == ${i}) return darkIn(uShipMap${i}, uShipMapMat[${i}], world, down);`,
).join("\n")}
  return 0.0;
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

// How much of a pixel a line covers that lies from 0 to "wide" px along a
// measure on which the pixel's middle stands at "at" px: the pixel taken as
// a box one px across, so the line is smooth on both its sides as it moves
// over the pixels. A line is drawn at least one device pixel wide so that
// it never shimmers: where it would be thinner, it is fainter instead.
float lineCover(float at, float wide) {
  float drawn = max(wide, 1.0);
  return clamp(min(at + 0.5, drawn) - max(at - 0.5, 0.0), 0.0, 1.0) * min(1.0, wide);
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
  // Each band's edge has its own swell's profile, as each of scene 1's
  // strips has (seaGeometry.ts: a few sines, the crests peaked and the
  // troughs broad, its length some five times the strip's height, its
  // height about a hundred and fiftieth of its length). The profile goes
  // by the bearing of the eye's ray, in whole waves round the horizon, so
  // it stays with the world as the camera turns and has no seam; it does
  // not go by the water's own place, which far off changes by hundreds of
  // metres from one row of pixels to the next and would close an edge on
  // itself in rings. Four waves of set lengths in the frame, each band
  // taking those near five times its own height (far off the short ones,
  // close to the long), none shorter than a hundred pixels (no moiré),
  // each band's set off from the next, all drifting slowly as scene 1's do.
  float fPx = 0.5 * uViewport.y * projectionMatrix[1][1];
  float bandPx = max(level * 0.6931472 * fPx / per, 1e-3);
  vec2 rayXZ = normalize(-V.xz);
  float bearing = atan(rayXZ.x, -rayXZ.y);
  vec4 wl = vec4(1800.0, 700.0, 270.0, 105.0) * px;
  vec4 turns = floor(6.2831853 * fPx / wl + 0.5);
  vec4 phase = turns * bearing
    + vec4(2.1, -1.3, 0.9, -1.7) * base + vec4(0.0, 2.3, 4.1, 0.6)
    + vec4(-0.07, 0.05, -0.11, 0.13) * uTime;
  vec4 fit = log2(wl / (5.0 * bandPx));
  vec4 ampPx = wl / 150.0 * exp(-fit * fit * 0.78);
  float total = max(ampPx.x + ampPx.y + ampPx.z + ampPx.w, 1e-4);
  float s0 = dot(ampPx, sin(phase)) / total;
  // Peaked crests (up, toward the horizon), broad troughs.
  float peaked = s0 + 0.35 * (s0 * s0 - 0.33);
  float wavesPx = peaked * total;
  float waves = wavesPx / bandPx;
  float b = base + waves - 0.87 * per * lobe;
  // Each step a crisp edge, the pixel on it shared as a box shares it.
  float bandTurn = max(fwidth(b), 1e-5);
  float nb = floor(b + 0.5);
  float dEdge = (b - nb) / bandTurn;
  float q = nb - 1.0 + clamp(dEdge + 0.5, 0.0, 1.0);
  float tone = clamp(q / (6.64 * per), 0.0, 1.0);
  vec3 far = toLinear(vec3(0.44, 0.61, 0.70));
  vec3 mid = toLinear(vec3(0.15, 0.36, 0.47));
  vec3 near = toLinear(vec3(0.07, 0.22, 0.29));
  vec3 c = mix(mix(far, mid, clamp(tone * 2.0, 0.0, 1.0)), near,
    clamp(tone * 2.0 - 1.0, 0.0, 1.0));

  // Scene 1's strips: each band's far edge its crest, a thin light line
  // that is thicker where the edge's own wave stands high (about a third
  // as thick in its troughs) and toward the eye, and below it, deeper in
  // the band, a faint darker line that echoes the profile at half its
  // height; paler toward the horizon and gone where the bands crowd
  // there. Every line is drawn at least a device pixel wide and fainter
  // where it would be thinner, so none shimmers as the camera moves.
  float into = fract(b) / bandTurn;
  float edgeLift = clamp(peaked / 1.23, 0.0, 1.0);
  float edgeWide = mix(0.75, 2.6, tone * tone) * px * (0.35 + 0.65 * edgeLift);
  float edgeOn = ${f(BAND_CRESTS)} * step(0.0, b) * step(b, 6.64 * per + 1.0)
    * (1.0 - smoothstep(0.07, 0.15, bandTurn))
    * mix(0.3, 1.0, smoothstep(0.05, 0.6, tone));
  float edgeCrest = lineCover(dEdge, edgeWide) * edgeOn;
  // Scene 1's inner band: three times the profile's height and three line
  // widths below the edge (at most four tenths of the band), half as
  // waved, a line and a half thick.
  float innerWide = mix(0.75, 2.6, tone * tone) * px * 1.5;
  float innerOff = min(0.4 * (1.0 / bandTurn), 3.0 * total + 3.0 * innerWide);
  float innerAt = into - innerOff - 0.5 * wavesPx;
  float edgeInner = lineCover(innerAt, innerWide) * edgeOn;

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

  // The crests' lines: the swell's long backs only, and only from a
  // height, where they are short quiet strokes. By the water they are left
  // out (A2 part 2b, the owner's fix 1): there a crest is one line straight
  // on the water for hundreds of metres, and one that passes close under
  // the eye a little off the frame's level lay as a ruled slanted line
  // from edge to edge, across the bands' waving crests (the frame quarter-1207-low).
  // By the water every band's edge has scene 1's crest line (his decision
  // 3 of part 2a), and those are the sea's lines.
  vec2 lA = crestLines(cA, hA, runA, ${f(A.amp)}, 6.0, ${f(A.k / 3.1)},
    vec2(0.04, 0.4), footA, p, toCam, px, high) * seenA * high
    * (1.0 - 0.6 * smoothstep(500.0, 3000.0, dist))
    // Seen end on, a far crest's least bend is drawn out into a hook: the
    // line goes before that (sooner from a height, where the strokes bow).
    * (1.0 - smoothstep(mix(28.0, 8.0, high), mix(70.0, 16.0, high),
      abs(dot(vec2(-runA.y, runA.x), normalize(V.xz))) / down));
  // Noon's light on a crest: a cool white, never dawn's gold.
  vec3 light = toLinear(vec3(0.86, 0.93, 0.96));
  // (Scene 1's inner band is a little darker than its strip.)
  c *= 1.0 - 0.08 * edgeInner;
  c = mix(c, mix(c, light, 0.3), edgeCrest * 0.8);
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

  // ---- The ships' marks on the water. ----
  // No derivative is taken past here: the ships' loops are not the same
  // for every pixel, so a pixel's steps across and down the frame are
  // carried into each ship's own frame by hand.
  vec3 pixDown = vec3(dpy.x, 0.0, dpy.y);
  vec2 view = normalize(-V.xz);
  // The sun's way on the water: toward it, and metres of shadow a metre of
  // height throws.
  vec2 sunXZ = normalize(uSun.xz);
  float run = length(uSun.xz) / max(uSun.y, 0.05);
  float flatDist = max(length(toCam.xz), 1.0);
  float rise = down / max(length(V.xz), 1e-4);

  // Depth 2: the shadows, a flat darker tone: the darkest of the stage's
  // shared map (about the Victory), a near ship's own map, or a near
  // ship's hull by its outline where no map has her.
  float shade = 0.0;
  float sharedIn = 0.0;
  if (rich * uShadowOn > 0.5) {
    vec3 m0 = (uShadowMat * vec4(vWorld, 1.0)).xyz * 0.5 + 0.5;
    sharedIn = step(0.0, m0.x) * step(m0.x, 1.0) * step(0.0, m0.y) * step(m0.y, 1.0) * step(m0.z, 1.0);
    if (sharedIn > 0.5) shade = darkIn(uShadow, uShadowMat, vWorld, pixDown);
  }

  float mirror = 0.0;
  float tongue = 0.0;
  float arms = 0.0;
  float along1 = 0.0;
  float along2 = 0.0;
  for (int s = 0; s < ${NEAR_MAX}; s++) {
    if (s >= uNearCount) break;
    vec4 P = uNearPos[s];
    vec4 F = uNearForm[s];
    vec4 M = uNearMore[s];
    vec2 ax = P.zw;
    vec2 sx = vec2(-P.w, P.z);
    vec2 rel = p - P.xy;
    vec2 own = vec2(dot(rel, ax), dot(rel, sx));
    float halfLength = 0.5 * (F.y - F.x);
    if (abs(own.x) > halfLength + 80.0 || abs(own.y) > 80.0) continue;
    // This pixel's steps across and down the frame, in her frame.
    vec2 ox = vec2(dot(dpx, ax), dot(dpx, sx));
    vec2 oy = vec2(dot(dpy, ax), dot(dpy, sx));
    float side = own.y < 0.0 ? -1.0 : 1.0;

    if (rich > 0.5) {
      if (M.x > -0.5) {
        shade = max(shade, shipMapDark(int(M.x + 0.5), vWorld, pixDown));
      } else if (sharedIn < 0.5) {
        // Her hull's shadow, by her outline: a point is in it where a ray
        // from it toward the sun meets her side within her freeboard's
        // throw (tried only where that ray can pass her at all).
        vec2 ts = vec2(dot(sunXZ, ax), dot(sunXZ, sx));
        float lat = abs(ts.x * own.y - ts.y * own.x);
        float along = -dot(own, ts);
        float throw_ = M.y * run;
        if (lat < halfLength * abs(ts.y) + 9.0 * abs(ts.x) + 1.0
            && along > -halfLength && along < halfLength + throw_ + 2.0) {
          vec3 hit = hullAhead(s, own, ts);
          float within = min(hit.y, throw_ - hit.x);
          float foot = max(0.5 * (length(ox) + length(oy)), 1e-3);
          shade = max(shade, hit.z * clamp(within / foot + 0.5, 0.0, 1.0));
        }
      }
    }

    // Depth 2: her side mirrored in the smooth water between the swells: a
    // darker tone close under her, breaking into strokes further from her,
    // gone where the water no longer holds a mirror. The water is taken as
    // level: what a point shows is her side as high as the eye's ray, turned
    // up off the water, meets it.
    vec2 rayOwn = normalize(vec2(dot(view, ax), dot(view, sx)));
    // (Tried only where the eye's ray, past the point, can meet her side
    // within the mirror's reach.)
    float rayLat = abs(rayOwn.x * own.y - rayOwn.y * own.x);
    float rayAlong = -dot(own, rayOwn);
    if (rich > 0.5 && rayLat < halfLength * abs(rayOwn.y) + 9.0 * abs(rayOwn.x) + 1.0
        && rayAlong > -halfLength && rayAlong < halfLength + 62.0) {
      vec2 sideways = vec2(-rayOwn.y, rayOwn.x);
      float lateral = max(length(vec2(dot(sideways, ox), dot(sideways, oy))), 1e-4);
      vec3 hit = hullAhead(s, own, rayOwn);
      float reach = hit.z > 0.5 ? hit.x : 1e3;
      float inside = hit.y;
      float seenUp = reach * rise;
      float seenAt = (own.x + rayOwn.x * reach) / halfLength;
      float sideTop = F.w * (9.3 + 3.7 * smoothstep(0.1, -0.9, seenAt) + 1.5 * smoothstep(0.5, 1.0, seenAt));
      // The mirror ends about six tenths of the way up her side: 1 there.
      float up = seenUp / (0.62 * sideTop);
      // Its ends draw in as it goes from her, and waver with the strokes.
      float margin = inside - 5.0 * up * up + 0.5 * sin(seenUp * 7.0 + uTime * 0.6);
      float covered = clamp(margin / (lateral * (1.0 + reach / flatDist)) + 0.5, 0.0, 1.0);
      // The strokes: uneven in their spacing, each broken along its length.
      float beat = seenUp * 6.0 + 1.6 * sin(seenUp * 1.7 + 0.7)
        + 1.3 * sin(seenAt * 9.0 + uTime * 0.8) + uTime * 0.6;
      // A pixel's step in these measures: the water point moves toward or
      // from her side by its step along the ray.
      float stepReach = abs(dot(ox, rayOwn)) + abs(dot(oy, rayOwn));
      float dUp = rise * stepReach;
      float dAt = (abs(ox.x) + abs(oy.x) + abs(rayOwn.x) * stepReach) / halfLength;
      float dBeat = (6.0 + 2.72 * abs(cos(seenUp * 1.7 + 0.7))) * dUp
        + 11.7 * abs(cos(seenAt * 9.0 + uTime * 0.8)) * dAt;
      float wUp = max(dUp / (0.62 * sideTop), 1e-5);
      float broken = 0.45 * smoothstep(0.15, 0.5, up)
        * sin(seenAt * 21.0 + floor(beat / 6.2831853 + 0.25) * 2.4 + uTime * 0.3);
      float cut = mix(-0.5, 1.0, clamp((up - 0.15) / 0.85, 0.0, 1.0)) + broken;
      float wBeat = max(abs(cos(beat)) * dBeat, 1e-5);
      float bars = smoothstep(cut - wBeat, cut + wBeat, sin(beat));
      float close = 1.0 - smoothstep(0.15 - wUp, 0.15 + wUp, up);
      float within = 1.0 - smoothstep(1.0 - wUp, 1.0 + wUp, up);
      mirror = max(mirror, max(close, bars * within) * covered
        * (1.0 - smoothstep(25.0, 60.0, reach)));
    }

    // Where her hull meets the water: a quiet line of lighter water along
    // her side, lapping a little, and a fainter one outside it.
    vec2 nearHer = own / vec2(halfLength + 7.0, 16.0);
    if (dot(nearHer, nearHer) < 1.0) {
      vec2 nrm;
      float hullD = hullDistance(s, vec2(own.x, abs(own.y)), nrm);
      nrm.y *= side;
      float hullTurn = max(length(vec2(dot(nrm, ox), dot(nrm, oy))), 1e-6);
      float beside = step(hullD, 6.0);
      float lap = 0.42 * (0.75 + 0.35 * sin(own.x * 0.55 + uTime * 0.8 + side * 1.7));
      float lapPx = max(lap / hullTurn, 1.1 * px);
      float outPx = max((lap + 0.7) / hullTurn, lapPx + 1.3 * px);
      along1 = max(along1, (1.0 - smoothstep(lapPx - 0.5, lapPx + 0.5, hullD / hullTurn)) * beside);
      along2 = max(along2, (1.0 - smoothstep(outPx - 0.5, outPx + 0.5, hullD / hullTurn)) * beside);
    }

    // Her wake by her way (a knot and a half draws it in full): a tongue
    // of smoother water astern, its edges waving, and a thin line running
    // off each quarter.
    float astern = F.x - own.x;
    float wake = F.z * step(0.0, astern);
    if (wake > 0.0 && astern < 60.0 && abs(own.y) < 20.0) {
      float tongueHalf = (1.9 + 0.1 * astern) * (1.0 - smoothstep(24.0, 46.0, astern))
        * (0.8 + 0.22 * sin(astern * 0.42 - uTime * 0.7));
      // (Gone before its breadth is: an edge of no breadth would leave a
      // hairline down her keel's line astern.)
      float wy = max(length(vec2(ox.y, oy.y)), 1e-5);
      tongue = max(tongue, (1.0 - smoothstep(-wy, wy, abs(own.y) - tongueHalf)) * wake
        * (1.0 - smoothstep(36.0, 45.0, astern)));
      float arm = abs(abs(own.y) - (1.4 + 0.27 * astern));
      vec2 armDir = vec2(0.27, side);
      float armTurn = max(length(vec2(dot(armDir, ox), dot(armDir, oy))), 1e-6);
      float armPx = max(0.2 / armTurn, 0.55 * px);
      float strokes = smoothstep(0.25, 0.6,
        0.5 + 0.5 * sin(astern * 0.33 - uTime * 0.5 + side * 2.0));
      arms = max(arms, (1.0 - smoothstep(armPx - 0.5, armPx + 0.5, arm / armTurn)) * wake
        * strokes * (1.0 - smoothstep(16.0, 58.0, astern)));
    }
  }

  // The far ships: at their size a touch at the foot of each, where her
  // hull meets the water: light where her side toward the eye is lit, dark
  // where her shadow falls toward the eye (the sun beyond her), at least a
  // device pixel deep; and a short wake if she is under way.
  float footLight = 0.0;
  float footDark = 0.0;
  float pixFoot = length(dpx) + length(dpy);
  if (flatDist > uFarSpan.x - 3.0 * pixFoot && flatDist < uFarSpan.y + 3.0 * pixFoot) {
    for (int s = 0; s < ${FAR_MAX}; s++) {
      if (s >= uFarCount) break;
      vec4 P = uFarPos[s];
      vec2 rel = p - P.xy;
      float bound = 90.0 + 3.0 * pixFoot;
      if (abs(rel.x) > bound || abs(rel.y) > bound) continue;
      vec4 G = uFarForm[s];
      vec2 ax = P.zw;
      vec2 sx = vec2(-P.w, P.z);
      vec2 own = vec2(dot(rel, ax), dot(rel, sx));
      vec2 ox = vec2(dot(dpx, ax), dot(dpx, sx));
      vec2 oy = vec2(dot(dpy, ax), dot(dpy, sx));
      // Her waterline as an ellipse: metres outside it, about (true along
      // her sides, where it is seen), and its outward normal.
      vec2 e = own / G.xy;
      float r = max(length(e), 1e-4);
      float outside = (r - 1.0) * G.y;
      vec2 nrm = normalize(e / G.xy);
      // Pixels from her outline along the frame's own steps.
      float turn = max(length(vec2(dot(nrm, ox), dot(nrm, oy))), 1e-5);
      float at = outside / turn;
      // Which way her side toward this point faces: to the eye (it is seen
      // here), and how it stands to the sun.
      float facing = dot(nrm, normalize(vec2(dot(view, ax), dot(view, sx))));
      float sunSide = dot(nrm, vec2(dot(sunXZ, ax), dot(sunXZ, sx)));
      float seen = step(at, 0.0) * smoothstep(0.1, 0.4, -facing)
        + step(0.0, at) * smoothstep(0.1, 0.4, -facing);
      // Her shadow's depth on the water, px: her freeboard's throw.
      float throwPx = G.w * run * max(-sunSide, 0.0) / turn;
      float darkPx = max(throwPx, 1.2 * px) * smoothstep(0.0, 0.3, -sunSide);
      float lightPx = max(0.45 / turn, 0.9 * px) * smoothstep(-0.1, 0.3, sunSide);
      float fade = 1.0 - smoothstep(3500.0, 9000.0, dist);
      footDark = max(footDark, lineCover(at, darkPx) * seen * fade);
      footLight = max(footLight, lineCover(at, lightPx) * seen * fade * 0.8);
      // A short wake astern, if she is under way.
      float astern = -G.x - own.x;
      if (G.z > 0.05 && astern > 0.0 && astern < 50.0 * G.z) {
        float half_ = (1.6 + 0.08 * astern) * (1.0 - smoothstep(30.0 * G.z, 50.0 * G.z, astern));
        float wy = max(length(vec2(ox.y, oy.y)), 1e-5);
        float spread = max(half_ / wy, 0.7 * px);
        tongue = max(tongue, G.z * 0.8 * fade * lineCover(abs(own.y) / wy, spread));
      }
    }
  }

  c *= 1.0 - 0.3 * shade;
  c = mix(c, toLinear(vec3(0.06, 0.12, 0.16)), 0.42 * mirror);
  c = mix(c, mix(c, light, 0.07), tongue);
  c = mix(c, mix(c, light, 0.15), max(along2 * 0.6, arms * 0.7));
  c = mix(c, mix(c, light, 0.36), along1 * 0.8);
  c *= 1.0 - 0.3 * footDark;
  c = mix(c, mix(c, light, 0.3), footLight * (1.0 - footDark));

  c = aerial(c, dist);
  outColour = vec4(toSrgb(c), 1.0);
}`;

/** What the water keeps of a hull: her waterline's ends and breadths, her side's height. */
interface Hull {
  /** The sternpost's and the stem's foot from her middle along her keel, m. */
  x0: number;
  x1: number;
  /** Her waterline's middle from her middle, m. */
  mid: number;
  /** Half-breadths at the stations. */
  water: Float32Array;
  halfBeam: number;
  /** Her side's height amidships above the water, m. */
  freeboard: number;
}

const HULLS = new WeakMap<LookType, Hull>();

function hullOf(type: LookType): Hull {
  const known = HULLS.get(type);
  if (known) return known;
  const model = new HullModel(type.spec, type.form);
  const middle = type.spec.hull.waterlineLength / 2;
  const x0 = model.sternX(0);
  const x1 = model.stemX(0);
  const water = new Float32Array(STATIONS + 1);
  let halfBeam = 0;
  for (let i = 0; i <= STATIONS; i++) {
    const x = x0 + ((x1 - x0) * i) / STATIONS;
    water[i] = model.hb(x, 0.05);
    halfBeam = Math.max(halfBeam, water[i]);
  }
  const hull: Hull = {
    x0: x0 - middle,
    x1: x1 - middle,
    mid: (x0 + x1) / 2 - middle,
    water,
    halfBeam,
    freeboard: Math.max(3, model.rail(middle)),
  };
  HULLS.set(type, hull);
  return hull;
}

export class NoonSea {
  readonly object: Object3D;
  private readonly mesh: Mesh;
  private readonly size: number;
  private readonly nearPos = Array.from(
    { length: NEAR_MAX },
    () => new Vector4(),
  );
  private readonly nearForm = Array.from(
    { length: NEAR_MAX },
    () => new Vector4(),
  );
  private readonly nearMore = Array.from(
    { length: NEAR_MAX },
    () => new Vector4(-1, 0, 0, 0),
  );
  private readonly nearWater = new Float32Array(NEAR_MAX * W);
  private readonly farPos = Array.from(
    { length: FAR_MAX },
    () => new Vector4(),
  );
  private readonly farForm = Array.from(
    { length: FAR_MAX },
    () => new Vector4(),
  );
  private readonly mapMats = Array.from({ length: MAPS }, () => new Matrix4());
  private readonly mapFrom: (SeaShadow | null)[] = new Array(MAPS).fill(null);
  /** Every far ship given, before the frame's culling: her place and heading, her form. */
  private readonly farAllPos = Array.from(
    { length: FAR_MAX },
    () => new Vector4(),
  );
  private readonly farAllForm = Array.from(
    { length: FAR_MAX },
    () => new Vector4(),
  );
  private farAll = 0;
  private readonly farSpan = new Vector2(0, -1);
  private readonly uniforms: Record<string, { value: unknown }>;
  /** The Victory's side amidships: the reflection's heights are hers, scaled for another ship. */
  private readonly victoryFreeboard = hullOf(VICTORY_TYPE).freeboard;

  constructor(painting: Painting) {
    const g = grid();
    this.uniforms = {
      // The painting's own uniforms, shared as they are, and the ships'.
      ...painting.uniforms,
      uNearCount: { value: 0 },
      uNearPos: { value: this.nearPos },
      uNearForm: { value: this.nearForm },
      uNearMore: { value: this.nearMore },
      uNearWater: { value: this.nearWater },
      uFarCount: { value: 0 },
      uFarSpan: { value: this.farSpan },
      uFarPos: { value: this.farPos },
      uFarForm: { value: this.farForm },
      uShipMapMat: { value: this.mapMats },
    };
    for (let i = 0; i < MAPS; i++)
      this.uniforms[`uShipMap${i}`] = { value: null };
    const m = new ShaderMaterial({
      glslVersion: GLSL3,
      uniforms: this.uniforms,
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
   * The ships' maps' matrices taken anew, as the stage has them this frame
   * (`setShips` takes them when the ships are laid; a stage that carries a
   * map with its ship between its makings moves the matrix every frame).
   */
  syncMaps(): void {
    for (let i = 0; i < MAPS; i++) {
      const from = this.mapFrom[i];
      if (from) this.mapMats[i].copy(from.matrix);
    }
  }

  /** One ship's marks only (the camera's own); null: none. */
  setShip(ship: SeaShip | null): void {
    this.setShips(ship ? [{ ...ship, near: true }] : []);
  }

  /**
   * Every ship on this water, the camera's own first: for each one built
   * near the eye (up to six), the lighter line where her hull meets the
   * water, her wake by her way, her side's reflection and her shadow (from
   * her own map from the sun if she has one, up to four, else from the
   * stage's shared map, else by her hull's outline); for each far ship (up
   * to 64), a touch at her foot and a short wake if she is under way.
   */
  setShips(ships: readonly SeaShip[]): void {
    const u = this.uniforms;
    let near = 0;
    let far = 0;
    let maps = 0;
    for (const s of ships) {
      const hull = hullOf(s.type);
      const ahead = bearingDir(s.heading);
      // A knot and a half draws the wake in full; a ship lying still has none.
      const wake = Math.min(1, Math.max(0, (s.knots - 0.4) / 1.1));
      if (s.near !== false && near < NEAR_MAX) {
        const i = near++;
        this.nearPos[i].set(s.x, s.z, ahead[0], ahead[2]);
        this.nearForm[i].set(
          hull.x0,
          hull.x1,
          i === 0 ? Math.min(1, Math.max(0, s.knots / 1.5)) : wake,
          hull.freeboard / this.victoryFreeboard,
        );
        let map = -1;
        if (s.shadow && maps < MAPS) {
          map = maps++;
          u[`uShipMap${map}`].value = s.shadow.depth;
          this.mapMats[map].copy(s.shadow.matrix);
          this.mapFrom[map] = s.shadow;
        }
        this.nearMore[i].set(map, hull.freeboard, 0, 0);
        this.nearWater.set(hull.water, i * W);
      } else if (s.near === false && far < FAR_MAX) {
        const i = far++;
        // Her waterline's own middle, a little off her hull's.
        this.farAllPos[i].set(
          s.x + ahead[0] * hull.mid,
          s.z + ahead[2] * hull.mid,
          ahead[0],
          ahead[2],
        );
        this.farAllForm[i].set(
          (hull.x1 - hull.x0) / 2,
          hull.halfBeam,
          wake,
          hull.freeboard,
        );
      }
    }
    for (let i = maps; i < MAPS; i++) {
      u[`uShipMap${i}`].value = null;
      this.mapFrom[i] = null;
    }
    u.uNearCount.value = near;
    this.farAll = far;
    u.uFarCount.value = 0;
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
    this.cullFar(camera);
  }

  /**
   * The far ships the frame can hold, for the shader's loop: those before
   * the eye within the frame's breadth and a margin (the frame may be
   * shifted sideways), and within reach. Each pixel near the horizon then
   * looks at a few ships, not every ship of both fleets.
   */
  private cullFar(camera: PerspectiveCamera): void {
    const e = camera.matrixWorld.elements;
    let fx = -e[8];
    let fz = -e[10];
    const fl = Math.hypot(fx, fz) || 1;
    fx /= fl;
    fz /= fl;
    const halfV = (camera.fov * Math.PI) / 360;
    const halfH = Math.atan(Math.tan(halfV) * camera.aspect) + FAR_MARGIN;
    const cx = camera.position.x;
    const cz = camera.position.z;
    let n = 0;
    let near = Number.POSITIVE_INFINITY;
    let far = 0;
    for (let i = 0; i < this.farAll; i++) {
      const p = this.farAllPos[i];
      const dx = p.x - cx;
      const dz = p.y - cz;
      const d = Math.hypot(dx, dz);
      if (d > FAR_REACH || d < 1) continue;
      // Her own breadth in the frame, and her wake's, widen the test.
      const reach = (this.farAllForm[i].x + 60) / d;
      const ahead = (dx * fx + dz * fz) / d;
      if (ahead < Math.cos(Math.min(Math.PI, halfH + reach))) continue;
      this.farPos[n].copy(p);
      this.farForm[n].copy(this.farAllForm[i]);
      n++;
      near = Math.min(near, d);
      far = Math.max(far, d);
    }
    this.uniforms.uFarCount.value = n;
    // Her marks reach some 100 m from her middle (her half length, her wake).
    if (n > 0) this.farSpan.set(near - 100, far + 100);
    else this.farSpan.set(0, -1);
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
