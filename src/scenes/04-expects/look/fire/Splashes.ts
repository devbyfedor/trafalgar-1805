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
 * The round shot striking the swell about the Victory (A2 part 2b, remade
 * in 2c by the owner's remarks): every splash of `splashPlan.ts` alive at a
 * fleet minute, painted as scene 1 paints at noon: flat tones and crisp
 * edges.
 *
 * A splash's whole life is a pure function of its age in fleet seconds
 * (the minute shown less the minute it struck). The shot of the half hour
 * under fire (`idle` in the plan; the owner's correction 4 of session 98:
 * the splashes stood as white posts, and the water must fly up, scatter as
 * spray and fall) has its age from the idle clock instead: at the scroll's
 * pace a column's two seconds are a few pixels of scroll, so by the scroll
 * alone a splash is either not there or stands still. Each of them within
 * half of `SPLASH_LIFE` of the minute shown plays its whole life over and
 * over, each on its own phase (its own second of the hour): the shot keeps
 * falling about her at its true rate while the reader rests. With the idle
 * clock held the frame is the same to the bit, as the rule has it for all
 * idle life. A liberty (docs/decisions.md, session 98). Its age:
 *
 * - **the column:** a tall narrow column of white water, several times
 *   taller than wide, tapering from its foot to a rounded head, a little
 *   irregular up its height, leaning a little along the shot's way. Its
 *   top is thrown up and slows as a thrown thing slows; its profile is
 *   fixed in the water and the top rises through it, so it never scales.
 *   At its height its top sinks back faster than its spray falls, its upper
 *   part torn into slugs of water with gaps opening between them;
 * - **the spray:** twenty drops and streaks torn off its jets' heads on the
 *   way up and as it tops out, each on its own arc (up, slowing, down, out
 *   to the side as far as the column is high), drawn along its way, longer
 *   the faster it falls, gone into the sea. The column's jets open as a fan
 *   and taper to points, so at its height it is a burst of water with its
 *   spray about it, not a post (session 98);
 * - **the foam:** a low ragged heap of white at its foot while the water
 *   comes down on it, and on the water a small ragged patch where it stood
 *   and the spray fell back, which breaks into flecks and opens out from
 *   the middle into the ring;
 * - **the ring** (session 88's, unchanged): a ring of foam that widens,
 *   breaks into arcs and fades over some forty seconds, lying on the swell
 *   and falling astern as she sails on.
 *
 * A skip of a ricocheting shot (`bounce` above 0) is the same splash, low,
 * thrown forward along its way. Nothing pops: at its first instant the
 * column is wholly under the water, its spray rides inside it until torn
 * off, and everything ends under the water or faded to nothing. Only the
 * swell under it reads the idle clock. Nothing round hangs in the air: the
 * drops are streaks along their way, a drop at the top of its arc no more
 * than a fleck.
 *
 * Painted: the column's sunward side the lit white of noon, its shaded side
 * a cool blue-grey, with a crisp edge between (a body of revolution turned
 * to the eye, its tone by the sun as the painting's surfaces have it); the
 * ring and the slick inside it in the sea's own crest white at the weight
 * of the sea's lines (`sea/NoonSea.ts`). No mist, no glints.
 *
 * One instanced draw: a quad turned to the eye about the vertical (the
 * column, its spray and its foot) and a quad on the water (the foam and the
 * ring), four triangles a splash. The column writes depth and is drawn
 * after the opaque ships and the sea and before the rigging's lines and
 * the far ships' boards (`renderOrder` −2; the boards are 5), so a rope or
 * a far ship before it stays before it, and anything drawn later behind
 * it is hidden by it.
 */

/** At most this many splashes alive at once (the plan's busiest minute has about thirty, and a dozen of the idle ones). */
export const SPLASH_MAX = 64;
/** The idle strikes' turn, s: each plays its whole life once in it. */
const IDLE_PERIOD = SPLASH_LIFE;
const MAX = SPLASH_MAX;

/** A splash's instance flags, carried on its seed's whole part: far off (2), a ricochet's skip (4). */
const FAR = 2;
const SKIP = 4;

const LIFE_GLSL = /* glsl */ `
/** The column's rise, s: a ball's plunge throws its water up, the top slowing as a thrown thing slows. */
float riseTime(float H) {
  return 0.85 * sqrt(2.0 * H / 9.8);
}
`;

const VERT = /* glsl */ `
${LIFE_GLSL}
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
  float flags = floor(iForm.y);
  float seed = fract(iForm.y);
  bool skip = flags > ${(SKIP - 0.5).toFixed(1)};
  vec3 c = iPlace.xyz;
  vec3 w;
  vec3 right = vec3(1.0, 0.0, 0.0);
  float fwd = 0.0;
  if (part < 0.5) {
    // The water's quad, on the water: its plane laid on the swell's slope
    // there, a hand's breadth over it.
    float R = 0.85 * H + 7.5;
    vec2 o = position.xy * R;
    w = vec3(c.x + o.x, c.y + dot(iTilt, o) + 0.08, c.z + o.y);
    vLocal = o;
  } else {
    // The column's quad, turned to the eye about the vertical, from under
    // the water to over its spray's highest; leaning along the shot's way
    // (a skip, thrown forward, more).
    vec3 back = cameraPosition - c;
    back.y = 0.0;
    float b = length(back);
    back = b > 1e-3 ? back / b : vec3(0.0, 0.0, 1.0);
    right = vec3(back.z, 0.0, -back.x);
    fwd = dot(iForm.zw, right.xz);
    // It holds what can be there at this age and no more (its fragments
    // are the layer's cost): the sheaf and its foot's heap, the spray as
    // far out as it can have flown and as high as it can still be (every
    // drop tops out by 1.2 of the rise; the drops fall as the top does);
    // nothing once all of it is back in the sea. A pure function of the
    // age, never smaller than what it holds, so nothing is clipped.
    float a = iPlace.w;
    float tp = riseTime(H);
    float g = 2.0 * H / (tp * tp);
    float w0 = 0.12 + 0.07 * H;
    float vyMax = 1.25 * H / tp + 0.8;
    float vxMax = 1.4 * (0.95 + 0.22 * H) + 0.2 * vyMax
      + abs(fwd) * (skip ? 1.4 : 0.3) * (0.5 + 0.1 * H);
    float W = min(1.15 * H + 2.8,
      2.9 * w0 + 0.2 * H + 0.5 + vxMax * max(0.0, a - 0.3 * tp));
    float u = clamp(a / tp, 0.0, 1.0);
    float top = 1.22 * H + 0.8;
    float rising = a < tp ? mix(-0.3, H, u * (2.0 - u)) + 0.3 * H + 0.6 : top;
    float sunk = max(0.0, a - 1.2 * tp - 0.1);
    float falling = top + 0.6 - 0.5 * g * sunk * sunk;
    float Y = max(min(top, min(rising, falling)), a < 1.8 * tp + 1.2 ? 0.8 : -2.0);
    if (Y < -1.0) W = 0.0;
    float s = position.x * W;
    float y = mix(-1.2, Y, position.y * 0.5 + 0.5);
    float lean = (skip ? 0.32 : 0.05 + 0.07 * seed) * fwd;
    w = c + right * (s + lean * (y + 1.2)) + vec3(0.0, y, 0.0);
    vLocal = vec2(s, y);
  }
  vPart = part;
  vForm = vec4(H, iForm.y, iPlace.w, fwd);
  vRight = right;
  vec4 wp = modelMatrix * vec4(w, 1.0);
  vWorld = wp.xyz;
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`;

const FRAG = /* glsl */ `
${PAINT_GLSL}
${LIFE_GLSL}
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
 * One of the column's jets (j 0 the main one, the tallest), fixed in the
 * water: its height's share of the column's, its foot's offset from the
 * middle (m), its lean out from the middle (m across a metre up), its
 * breadth's share of the column's, and which way it leans.
 */
void jetForm(int j, float seed, float w0, out float share, out float x0, out float k, out float wide, out float side) {
  float fj = float(j);
  float h1 = fract(seed * (2.3 + fj * 3.7) + fj * 0.29);
  float h2 = fract(seed * (6.1 + fj * 1.9) + fj * 0.53);
  float h3 = fract(seed * (4.7 + fj * 2.3) + fj * 0.71);
  side = j == 0 ? sign(h2 - 0.5) : (j == 2 ? 1.0 : -1.0);
  if (j == 3) side = sign(h3 - 0.5);
  share = j == 0 ? 1.0 : 0.84 + 0.13 * h1;
  x0 = j == 0 ? 0.0 : side * w0 * (0.08 + 0.18 * h2);
  k = side * (j == 0 ? 0.035 * h3 : 0.07 + 0.11 * h3);
  wide = j == 0 ? 0.52 : 0.3 + 0.12 * h1;
}

/** A jet's middle and half breadth at height y, m (its profile fixed in the water: the top rises and sinks through it, so it never scales). */
float jetMid(float y, float Hj, float x0, float k, float w0, float seed, float fj) {
  float f = clamp(y / Hj, 0.0, 1.0);
  return x0 + k * y + w0 * f * 0.16 * sin(f * 7.0 + seed * 13.0 + fj * 2.1);
}
/** (drain: 0 to 1 as it falls back, the stream thinning over its foot.) */
float jetHalf(float y, float Hj, float wide, float w0, float seed, float fj, float drain) {
  float f = clamp(y / Hj, 0.0, 1.0);
  float w = w0 * wide * (1.0 - 0.82 * f);
  // Flaring into the sea at the water.
  float foot = 1.0 - smoothstep(0.0, 0.06 * Hj + 0.3, y);
  w *= 1.0 + 0.6 * foot * foot;
  w *= 1.0 - 0.5 * drain * (1.0 - foot);
  return w * (1.0 + 0.12 * sin(f * 11.0 + seed * 21.0 + fj) + 0.07 * sin(f * 23.0 + seed * 7.0 + fj * 3.0));
}

/** A jet's top at an age: thrown up and slowing to its height, then sinking back faster than its spray falls (it drains as it tears), under the water. */
float jetTop(float a, float tp, float g, float Hj) {
  float u = clamp(a / tp, 0.0, 1.0);
  float s = max(0.0, a - tp);
  return a < tp ? mix(-0.3, Hj, u * (2.0 - u)) : Hj - 0.8 * g * s * s;
}

/**
 * The splash above the water at an age: its signed distance at p (across,
 * up; m); the half breadth of the shape there, its middle, how far up its
 * rounded top p stands (for the tone); whether p is its foot's heap.
 */
float column(vec2 p, float a, float H, float seed, float fwd, bool skip, float least,
    out float hw, out float cx, out float upness, out float heap) {
  float tp = riseTime(H);
  // (One fall for all its water: the top's own.)
  float g = 2.0 * H / (tp * tp);
  float w0 = 0.12 + 0.07 * H;
  float y = p.y;
  float s = max(0.0, a - tp);
  float kc = clamp(s / (0.79 * tp), 0.0, 1.0);

  // A sheaf of four slender jets from one foot, a little apart as they
  // rise, each its own height: one column whose head splits into a few
  // tips, thrown water, not a post. It is lit as one body: across the
  // sheaf's whole breadth at each height.
  float dBody = 1e3;
  float lo = 1e3;
  float hi = -1e3;
  float bUp = 0.0;
  // (Only where the sheaf can be: under its tallest top, within its
  // widest reach, while any of it stands above the water.)
  // Outside it, the distance to that reach and some pixels more (never
  // less than the true one, so the edge's cover is the same either way).
  float tallest = jetTop(a, tp, g, H);
  float reach = max(abs(p.x) - 2.0 * w0 - 0.2 * H - 0.05, y - tallest - 0.3);
  bool sheaf = tallest > -0.35 && reach < 0.0;
  if (!sheaf) dBody = max(reach, 0.0) + max(0.1, 4.0 * least);
  for (int j = 0; j < 4; j++) {
    if (!sheaf) break;
    float fj = float(j);
    float share;
    float x0;
    float k;
    float wide;
    float side;
    jetForm(j, seed, w0, share, x0, k, wide, side);
    float Hj = H * share;
    float top = jetTop(a, tp, g, Hj);
    float mj = jetMid(y, Hj, x0, k, w0, seed, fj);
    float wj = max(jetHalf(y, Hj, wide, w0, seed, fj, kc), least);
    float xn = clamp((p.x - mj) / wj, -1.0, 1.0);
    // Its head rounded over; falling back, flattened and broken.
    float capH = min(1.1 * wj, 0.45 * max(top, 0.05)) * (1.0 - 0.5 * kc);
    float ytop = top - capH * xn * xn + kc * 0.4 * capH * sin(xn * 5.0 + seed * 11.0 + fj);
    // Its sides ragged, each its own way.
    float f = clamp(y / Hj, 0.0, 1.0);
    float rag = 1.0 + 0.1 * sin(f * 13.0 + seed * 9.0 + fj * 1.7 + (p.x > mj ? 1.1 : 0.0))
      + 0.12 * sin(f * 29.0 + seed * 3.0 + fj + (p.x > mj ? 2.1 : 0.0))
      + 0.07 * sin(f * 53.0 + seed * 17.0 + (p.x > mj ? 0.0 : 1.3));
    float dj = max(abs(p.x - mj) - wj * rag, y - ytop);
    if (dj < dBody) {
      dBody = dj;
      bUp = 0.8 * clamp(1.0 - (ytop - y) / (capH + 0.2), 0.0, 1.0);
    }
    if (y < top) {
      lo = min(lo, mj - wj);
      hi = max(hi, mj + wj);
    }
  }
  float mid = hi > lo ? 0.5 * (lo + hi) : p.x;
  float w = hi > lo ? 0.5 * (hi - lo) : 1.0;

  // The foam's heap at its foot: low, ragged on top, rising as the water
  // comes down on it, then sinking into the sea.
  float heapOn = smoothstep(0.0, 0.3 * tp, a) * (1.0 - smoothstep(1.8 * tp, 1.8 * tp + 1.1, a));
  float hf = (0.08 + 0.03 * H) * (0.5 + 0.9 * kc) * heapOn;
  float wf = w0 * (1.5 + 1.3 * kc) * (0.5 + 0.5 * heapOn);
  float xr = p.x / max(wf, 1e-3);
  float hump = 0.62 + 0.38 * sin(xr * 4.2 + seed * 17.0) * sin(xr * 2.3 + seed * 5.0 + 1.0);
  float dFoot = ellipse(p - vec2(0.0, -0.1), vec2(wf, max(hf * hump + 0.1, 0.02)));

  // The spray: drops and short streaks torn off its head as it tops out,
  // each riding inside it until torn off, then on its own arc, out and
  // down, drawn along its way (longer the faster it goes), into the sea.
  float dDrops = 1e3;
  vec2 dropAt = vec2(0.0);
  float dropR = 1.0;
  for (int i = 0; i < 20; i++) {
    float fi = float(i);
    float h1 = fract(seed * (3.1 + fi * 5.7) + fi * 0.37);
    float h2 = fract(seed * (8.3 + fi * 2.9) + fi * 0.61);
    float h3 = fract(seed * (5.9 + fi * 4.3) + fi * 0.13);
    // Torn off the head of one of the jets: the first four as it tops out,
    // the rest shed on the way up, slower than the head and farther out.
    int j = i - 4 * (i / 4);
    float fj = float(j);
    float share;
    float jx;
    float k;
    float wide;
    float side;
    jetForm(j, seed, w0, share, jx, k, wide, side);
    float Hj = H * share;
    bool shed = i >= 4;
    float tr = tp * (shed ? 0.3 + 0.55 * h1 : 0.62 + 0.4 * h1);
    float sr = a - tr;
    if (sr <= 0.0) continue;
    float ur = min(tr / tp, 1.0);
    float yt = mix(-0.3, Hj, ur * (2.0 - ur));
    float vt = 2.0 * Hj / tp * (1.0 - ur);
    float y0 = yt - (0.03 + 0.12 * h2) * Hj;
    float out_ = (i / 4) - 2 * (i / 8) == 1 ? -side : side;
    float x0 = jetMid(y0, Hj, jx, k, w0, seed, fj)
      + out_ * 0.4 * h3 * jetHalf(y0, Hj, wide, w0, seed, fj, 0.0);
    float vy = vt * (shed ? 0.55 + 0.3 * h2 : 0.8 + 0.4 * h2) + 0.8 * h1;
    float vx = out_ * (shed ? 0.5 + 0.9 * h3 : 0.2 + 0.9 * h3) * (0.95 + 0.22 * H) + k * vy
      + fwd * (skip ? 1.4 : 0.3) * (0.5 + 0.1 * H);
    vec2 c = vec2(x0 + vx * sr, y0 + vy * sr - 0.5 * g * sr * sr);
    if (c.y < -1.0) continue;
    vec2 v = vec2(vx, vy - g * sr);
    float sp = length(v);
    vec2 dir = v / max(sp, 1e-3);
    float r = max((0.05 + 0.13 * h2 * h2) * (0.55 + 0.1 * H), least);
    float L = max(sp * (0.05 + 0.06 * h1), 2.6 * r);
    // A thin streak from the drop back up its way, thinning to its tail.
    vec2 pa = p - c;
    vec2 ba = -dir * L;
    float t = clamp(dot(pa, ba) / (L * L), 0.0, 1.0);
    float di = length(pa - ba * t) - r * (1.0 - 0.6 * t);
    if (di < dDrops) {
      dDrops = di;
      dropAt = c;
      dropR = r;
    }
  }

  float d = min(min(dBody, dFoot), dDrops);
  cx = 0.0;
  heap = 0.0;
  if (dDrops < min(dBody, dFoot)) {
    cx = dropAt.x;
    hw = dropR;
    upness = 0.6;
    heap = 2.0;
  } else if (dBody <= dFoot) {
    cx = mid;
    hw = w;
    upness = bUp;
  } else {
    float qy = clamp((y + 0.1) / (hf * hump + 0.1), -1.0, 1.0);
    hw = wf * sqrt(max(0.0, 1.0 - qy * qy)) + 1e-3;
    upness = 0.6 * max(0.0, qy);
    heap = 1.0;
  }
  return d;
}

void main() {
  float H = vForm.x;
  float flags = floor(vForm.y);
  bool far = mod(flags, 4.0) > 1.5;
  bool skip = flags > 3.5;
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
    float heap;
    vec2 p = vLocal;
    // (Never under a pixel across: far off, a white tick.)
    float least = 0.6 * fwidth(p.x);
    float d = column(p, a, H, seed, vForm.w, skip, least, hw, cx, upness, heap);
    // Its edge a pixel wide: by the pixel's size in metres (its shapes are
    // distances in metres), not by d's own change, which jumps where one
    // shape gives way to another.
    float px = max(0.75 * length(fwidth(p)), 1e-4);
    float cover = clamp(0.5 - d / px, 0.0, 1.0);
    if (cover < 0.004) discard;
    // A body turned to the eye: across it the normal turns from the eye's
    // right to its left (flattened toward the sides, as a painter models a
    // column: its side away from the sun shaded even with the sun behind
    // the eye); its rounded top looks up.
    vec3 back = vec3(-vRight.z, 0.0, vRight.x);
    float t = clamp((p.x - cx) / hw, -1.0, 1.0);
    // The column fluted by the streams in it: its turn from the sun wanders
    // across it as it rises, so the shade runs up it in streaks.
    float body = 1.0 - step(0.5, heap);
    t = clamp(t + body * 0.3 * sin(5.0 * t + 5.0 * p.y / H + seed * 9.0), -1.0, 1.0);
    vec3 n = normalize(vRight * t + back * (0.45 * sqrt(1.0 - t * t)));
    n = normalize(n * sqrt(1.0 - upness * upness) + vec3(0.0, upness, 0.0));
    // In the sun or out of it, and at depth 2 a second, cooler tone where
    // it turns from the sun (as the painting's many steps). The sun's
    // reach across the view is drawn out threefold for the splash alone
    // (a painter's modelling of a narrow white body: its side away from the
    // sun reads even with the sun near behind the eye; continuous as the
    // eye goes round).
    vec3 sunP = normalize(vRight * (3.0 * dot(uSun, vRight)) + vec3(0.0, uSun.y, 0.0)
      + back * dot(uSun, back));
    float dn = dot(n, sunP);
    float lit = edge(0.12, dn);
    float full = mix(1.0, edge(0.42, dn), step(1.5, uDepth));
    // The spray's drops flat white (too small to model).
    float drop = step(1.5, heap);
    lit = max(lit, drop);
    full = max(full, drop);
    // Its foot, the water thrown up thick, a step cooler.
    float foot = max(step(0.5, heap) - step(1.5, heap), 1.0 - edge(0.06 + 0.012 * H, p.y));
    vec3 pigment = mix(white, white * toLinear(vec3(0.88, 0.93, 0.96)), foot);
    vec3 light = mix(shadeL, litL,
      lit * mix(0.58, 1.0, full) * (1.0 - 0.2 * foot));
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
  float tp = riseTime(H);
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
  // The foam where it stood and its spray fell back: small and ragged,
  // spreading as the water comes down, then breaking into flecks and
  // opening from the middle out into the ring, and gone.
  float open = smoothstep(2.0 * tp, 2.0 * tp + 4.0, a);
  float patch_ = 0.0;
  // (Only while it lasts: one way for the whole quad.)
  if (a < 2.0 * tp + 4.0) {
    float spread = smoothstep(0.0, 2.2 * tp, a);
    float rag = 1.0 + 0.12 * sin(ang * 3.0 + seed * 31.0) + 0.07 * sin(ang * 7.0 + seed * 7.0);
    float pr = mix((0.25 + 0.11 * H) * spread, rr, 0.5 * open) * rag;
    float pin = pr * 0.7 * open * open;
    patch_ = (1.0 - smoothstep(-0.5, 0.5, (rho - pr) / mpp))
      * smoothstep(-0.5, 0.5, (rho - pin) / mpp) * step(0.02, pr);
    // Broken foam, not a sheet: crisp-edged blotches, nearly whole at
    // first, thinning to flecks.
    vec2 fq = o / (0.12 + 0.025 * H);
    float n = sin(fq.x * 2.3 + seed * 17.0 + sin(fq.y * 1.7 + seed * 5.0))
      * sin(fq.y * 2.7 + seed * 11.0 + 0.8 * sin(fq.x * 1.3 + seed * 3.0));
    float thr = mix(-0.75, 0.55, smoothstep(0.6 * tp, 2.0 * tp + 3.0, a));
    patch_ *= clamp(0.5 + (n - thr) / max(fwidth(n), 1e-4), 0.0, 1.0);
  }

  // The sea's crest white (NoonSea: the lines on the water mix toward it).
  vec3 crest = toLinear(vec3(0.86, 0.93, 0.96));
  vec3 foam = shoulder(white * litL * uExposure);
  float aSlick = 0.07 * slick;
  float aRing = 0.34 * ring * ringOn;
  float aPatch = 0.8 * patch_ * (1.0 - smoothstep(0.3, 1.0, open));
  // Laid one over another: the slick, the ring, the foam.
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
  /** The plan's rows shown, in the instances' order. */
  private readonly shown = new Int32Array(MAX);
  private minute = 0;
  private idle = false;

  /** `plan`: the schedule's own unless a lab's sample gives one with its strikes added (session 97), in order of their minutes. */
  constructor(
    readonly context: FireContext,
    plan: readonly SplashEvent[] = splashPlan(),
  ) {
    this.plan = plan;
    this.strikes = Float64Array.from(this.plan, (e) => e.minute);
    // Two quads: the water's on the water (z 0), the column's turned to the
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
    const half = IDLE_PERIOD / 120;
    let n = 0;
    let columns = 0;
    let idle = false;
    for (let i = lo; i < s.length && s[i] < minute + half && n < MAX; i++) {
      const e = this.plan[i];
      if (e.idle) {
        // Its age is the idle clock's (`update`).
        if (s[i] <= minute - half) continue;
        idle = true;
      } else {
        if (s[i] > minute) continue;
        const age = (minute - e.minute) * 60;
        carried(e.x, e.z, e.from, minute, this.at, 0);
        place[n * 4] = this.at[0];
        place[n * 4 + 2] = this.at[1];
        place[n * 4 + 3] = age;
        if (age < 4) columns++;
      }
      this.shown[n] = i;
      form[n * 4] = e.height;
      form[n * 4 + 1] = e.seed + (e.far ? FAR : 0) + (e.skip ? SKIP : 0);
      form[n * 4 + 2] = e.dx;
      form[n * 4 + 3] = e.dz;
      n++;
    }
    this.minute = minute;
    this.idle = idle;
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
    if (this.idle) {
      // The idle strikes: each at its own age of the idle clock, where it
      // stands on the water at that age (falling astern as she sails on).
      for (let i = 0; i < n; i++) {
        const e = this.plan[this.shown[i]];
        if (!e.idle) continue;
        const turn = (time - e.minute * 60) % IDLE_PERIOD;
        const age = turn < 0 ? turn + IDLE_PERIOD : turn;
        carried(e.x, e.z, e.from, e.from + age / 60, this.at, 0);
        place[i * 4] = this.at[0];
        place[i * 4 + 2] = this.at[1];
        place[i * 4 + 3] = age;
      }
    }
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
