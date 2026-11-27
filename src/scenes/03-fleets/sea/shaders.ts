import { GLSL_FIELD, GLSL_LINES } from "@/components/chart/shaders/common";

/**
 * The engraved sea of scene 3's low and middle views
 * (docs/scene-03-sea-and-close-ups-brief.md, `<concept>`): the chart's sea,
 * drawn to be seen from above, is a smooth gradient when seen low; here it
 * is water as an engraver cut it under a sea fight and a colourist washed
 * it: the long westerly swell in long, gently curved strokes, a little
 * chop here and there, broken light strokes on the sun's road, and at each
 * hull a few ripple strokes and a faint shade in the wash.
 *
 * Every stroke is drawn analytically per pixel, as the chart's waterlining
 * is (terrain/shaders.ts): it stays where it is in the world, its sets nest
 * by octaves chosen from the pixel's own footprint, so their spacing on
 * screen is always a few pixels and never forms moiré, and a line fades in
 * or out between octaves instead of popping.
 */

/** Hashes and one family of strokes, shared by the surface. */
const GLSL_STROKES = /* glsl */ `
// The finest spacing of strokes and the shortest dash period, km.
const float S0 = 0.00025;
const float D0 = 0.002;

uint hashU(uint n) {
  n = (n ^ 61u) ^ (n >> 16u);
  n *= 9u;
  n ^= n >> 4u;
  n *= 0x27d4eb2du;
  n ^= n >> 15u;
  return n;
}

// One dash period's stroke at V along a line (P the period, km; aV km a
// pixel along the line; blur the eye's own motion along it, px): x its
// presence, soft at its ends, y the graver's pressure (the stroke swells
// toward its middle).
vec2 dashAt(float V, float P, float aV, float blur, uint id, uint oct, float presence) {
  uint h0 = hashU(id * 0x9E3779B9u + oct * 0x85EBCA6Bu + 0x1234567u);
  float t = V / P + float(h0 & 0xffffu) / 65535.0;
  float c = floor(t);
  float f = t - c;
  uint hc = hashU(h0 ^ (uint(int(c) + 0x8000000) * 0xC2B2AE35u));
  float on = step(float(hc & 0xffu) / 255.0, presence);
  float len = mix(0.5, 0.96, float((hc >> 8u) & 0xffu) / 255.0);
  float start = (1.0 - len) * float((hc >> 16u) & 0xffu) / 255.0;
  float q = (f - start) / len;
  float pxq = len * P / aV;
  float ends = clamp(min(q, 1.0 - q) * pxq / (1.0 + blur) + 0.5, 0.0, 1.0);
  float body = 0.45 + 0.55 * sin(3.14159265 * clamp(q, 0.0, 1.0));
  return vec2(on * ends, body);
}

// A family of strokes along the lines U = n s (U across them, V along
// them, km; gU, gV their change a pixel). The spacing s is the octave of
// S0 that puts the lines spacingPx to twice that apart on screen: lines of
// the octave's odd places fade out as the next octave nears, so nothing
// pops. Each line is broken into dashes whose period is the octave of D0
// nearest dashPx on screen, two octaves cross-faded. A line keeps its hand
// (weight, presence) in every octave: it is hashed from its own place.
// motion: the eye's motion since the last frame at this pixel, px (the
// strokes are smeared by it as a shutter would smear them, so a fast
// scroll softens them to tone instead of strobing them). s: the spacing.
float strokes(float U, float V, vec2 gU, vec2 gV, vec2 motion, float spacingPx, float dashPx, float presence, float widthPx, uint seed, out float s) {
  float aU = max(length(gU), 1e-9);
  float Z = clamp(log2(spacingPx * aU / S0), 0.0, 18.0);
  float zf = floor(Z);
  float z = Z - zf;
  s = S0 * exp2(zf);
  float m = floor(U / s + 0.5);
  float dpx = abs(U - m * s) / aU;
  vec2 across = gU / aU;
  float smear = abs(dot(motion, across));
  float sPx = s / aU;
  float w = min(widthPx + smear, sPx + 1.0);
  if (dpx > 0.5 * w + 1.5) return 0.0;
  int mi = int(m);
  int level = (mi & 1) != 0 ? 0 : ((mi & 2) != 0 ? 1 : ((mi & 4) != 0 ? 2 : 3));
  float r = float(level) - z;
  float strength = clamp(1.0 + r, 0.0, 1.0) * (1.0 + 0.3 * smoothstep(1.0, 2.0, r));
  uint id = uint(mi * (1 << int(zf)) + 0x20000000) + seed * 0x632BE5ABu;
  uint hl = hashU(id);
  float hand = float(hl & 0xffu) / 255.0;
  float there = step(0.14, float((hl >> 8u) & 0xffu) / 255.0);
  vec2 along = vec2(-across.y, across.x);
  float aV = max(abs(dot(gV, along)), 1e-9);
  float blur = abs(dot(motion, along));
  float Zd = clamp(log2(dashPx * aV / D0), 0.0, 20.0);
  float jf = floor(Zd);
  float zd = Zd - jf;
  float P = D0 * exp2(jf);
  vec2 a = dashAt(V, P, aV, blur, id, uint(jf), presence);
  vec2 b = dashAt(V, 2.0 * P, aV, blur, id, uint(jf) + 1u, presence);
  vec2 d = mix(a, b, smoothstep(0.0, 1.0, zd));
  float own = widthPx * d.y * (0.8 + 0.4 * hand);
  // The smeared line: as wide as its smear, as much fainter.
  float wide = min(own + smear, sPx + 1.0);
  float cov = lineCov(dpx, wide) * min(1.0, own / max(min(own + smear, sPx), 1e-3));
  return cov * d.x * strength * there * (0.8 + 0.3 * hand);
}
`;

export const SEA_VERTEX = /* glsl */ `
out vec2 vNdc;
void main() {
  vNdc = position.xy;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;

export const SEA_FRAGMENT = /* glsl */ `
precision highp float;
precision highp int;
${GLSL_FIELD}
${GLSL_LINES}
${GLSL_STROKES}
in vec2 vNdc;
out vec4 fragColor;

// The eye from the layer's origin (xy) and above the sea (z), km; the
// camera's axes; the lens (tan of half the view, across and up).
uniform vec3 uEye;
uniform vec3 uRight;
uniform vec3 uUp;
uniform vec3 uFwd;
uniform vec2 uTan;
uniform vec2 uOrigin;
uniform vec2 uViewport;
// The last frame's view of the sea plane (from the origin), for the smear.
uniform mat4 uPrevViewProj;
uniform float uDpr;
uniform float uHazeVisibility;
uniform float uStrength;
// The swell's run to the east, km, by the scroll.
uniform float uDrift;
uniform vec3 uSunDir;
uniform float uSunPath;
// How far the swell's lit face leads its crest, radians.
uniform float uLit;
uniform vec3 uDark;
uniform vec3 uPale;
uniform vec3 uGlint;
uniform vec3 uWash;
// How far the sea's wash has come in under the strokes (1 the finished print).
uniform float uColour;

// The swell's length, crest to crest, and its groups', km.
const float LAMBDA = 0.19;
const float LAMBDA2 = 0.83;

void over(inout vec4 acc, vec3 c, float a) {
  acc.rgb = acc.rgb * (1.0 - a) + c * a;
  acc.a = acc.a * (1.0 - a) + a;
}

// One of the eight families of strokes: its lines run on the bearing k x
// 22.5 degrees (k = 0: north and south, as the westerly swell's crests do),
// bent gently by hand. U across the lines, V along them, km, and their
// change a pixel (px, py: the sea point's change a pixel across and down
// the screen).
void familyAt(int k, vec2 p, vec2 px, vec2 py, out float U, out float V, out vec2 gU, out vec2 gV) {
  float a = float(k) * 0.39269908;
  vec2 t = vec2(sin(a), cos(a));
  vec2 n = vec2(t.y, -t.x);
  float c = float(k) * 1.7;
  float U0 = dot(p, n);
  V = dot(p, t);
  float A = V * 2.1 + 0.9 * sin(U0 * 0.83) + c;
  float B = V * 7.3 + U0 * 1.9 + 1.3 + c;
  U = U0 + 0.045 * sin(A) + 0.012 * sin(B);
  float dV = 0.0945 * cos(A) + 0.0876 * cos(B);
  float dU = 0.0336 * cos(A) * cos(U0 * 0.83) + 0.0228 * cos(B);
  vec2 grad = n * (1.0 + dU) + t * dV;
  gU = vec2(dot(grad, px), dot(grad, py));
  gV = vec2(dot(t, px), dot(t, py));
}

// A family's strokes at a point, by its weight w: the dark ones gathered
// on the swell's faces turned from the light, the pale ones on those
// toward it (L1, L2: the swell's and its groups' light there, each already
// given up where it cannot be held), the chop's short strokes (chop), and
// the sun's road's (road).
void hatch(int k, float w, vec2 p, vec2 px, vec2 py, vec2 motion, float spacing, float width, float L1, float L2, float chop, float road, inout float aD, inout float aP, inout float aC, inout float aG) {
  float U;
  float V;
  vec2 gU;
  vec2 gV;
  familyAt(k, p, px, py, U, V, gU, gV);
  uint seed = uint(k) * 16u;
  float s;
  float cD = strokes(U, V, gU, gV, motion, spacing, uDpr * 150.0, 0.8, width, seed + 1u, s);
  // The family that runs with the swell samples its light line by line:
  // only while several lines fall on each face.
  float f1 = k == 0 ? smoothstep(2.5, 5.0, LAMBDA / s) : 1.0;
  float f2 = k == 0 ? smoothstep(2.5, 5.0, LAMBDA2 / s) : 1.0;
  aD += w * cD * clamp(0.5 - 0.55 * (0.75 * L1 * f1 + 0.35 * L2 * f2), 0.06, 1.0);
  float cP = strokes(U + 0.0137, V + 0.31, gU, gV, motion, spacing * 1.25, uDpr * 110.0, 0.6, width * 0.9, seed + 2u, s);
  f1 = k == 0 ? smoothstep(2.5, 5.0, LAMBDA / s) : 1.0;
  f2 = k == 0 ? smoothstep(2.5, 5.0, LAMBDA2 / s) : 1.0;
  aP += w * cP * clamp(0.1 + 0.75 * (0.75 * L1 * f1 + 0.35 * L2 * f2), 0.0, 1.0);
  if (chop > 0.01)
    aC += w * chop * strokes(U + 0.0291 + 0.004 * sin(V * 67.0), V + 0.53, gU, gV, motion, spacing * 1.6, uDpr * 30.0, 0.45, width * 0.85, seed + 4u, s);
  if (road > 0.02)
    aG += w * road * strokes(U - 0.0071, V + 0.77, gU, gV, motion, spacing * 0.6, uDpr * 46.0, 0.62, width * 1.15, seed + 3u, s);
}

void main() {
  vec3 dir = normalize(uFwd + uRight * (vNdc.x * uTan.x) + uUp * (vNdc.y * uTan.y));
  float down = max(-dir.z, 1e-5);
  float dist = uEye.z / down;
  vec2 p = uEye.xy + dir.xy * dist;
  vec2 px = dFdx(p);
  vec2 py = dFdy(p);
  if (dir.z > -1e-4 || uStrength <= 0.0) discard;
  float below = asin(clamp(-dir.z, 0.0, 1.0));
  float near = smoothstep(0.0, 0.3, below);

  // Open water only: nothing within a few kilometres of a coast, where the
  // chart's own waterlining stands.
  float coast = sampleFieldLod(uOrigin + p, vec3(1.0)).y;
  float open = smoothstep(0.4, 3.0, coast);
  float haze = dist / uHazeVisibility;
  float clear = exp(-haze * haze);
  float vis = uStrength * open * clear * smoothstep(0.0012, 0.012, below);
  if (vis < 0.003) discard;

  // The eye's motion at this point of the sea since the last frame, px.
  vec4 was = uPrevViewProj * vec4(p, 0.0, 1.0);
  vec2 motion = was.w > 1e-6 ? (vNdc - was.xy / was.w) * 0.5 * uViewport : vec2(0.0);
  motion = clamp(motion, vec2(-400.0), vec2(400.0));

  // The whole sea runs east with the scroll.
  vec2 q = p - vec2(uDrift, 0.0);

  // The swell as light and shade: its length, and its groups' longer one,
  // each given up where a pixel can no longer hold it, or where the eye's
  // motion crosses it too fast to follow.
  float Us;
  float Vs;
  vec2 gUs;
  vec2 gVs;
  familyAt(0, q, px, py, Us, Vs, gUs, gVs);
  float aU = max(length(gUs), 1e-9);
  float crossing = abs(dot(motion, gUs / aU)) * aU;
  float ph = 6.2831853 * Us / LAMBDA + 1.1 * sin(Vs * 1.7 + q.x * 0.6) + 0.8 * sin(Vs * 4.3 + q.x * 0.9 + 2.0);
  // No two swells of one height: each rises and falls along its crest.
  float height = 0.62 + 0.38 * sin(Vs * 1.1 + 2.0 * sin(q.x * 0.7) + floor((ph - uLit) / 6.2831853) * 2.4);
  float band = smoothstep(3.0, 9.0, LAMBDA / aU) * (1.0 - smoothstep(0.1, 0.3, crossing / LAMBDA));
  float L1 = sin(ph - uLit) * band * height;
  float ph2 = 6.2831853 * Us / LAMBDA2 + 2.3 * sin(Vs * 0.9 + 0.4);
  float band2 = smoothstep(3.0, 9.0, LAMBDA2 / aU) * (1.0 - smoothstep(0.1, 0.3, crossing / LAMBDA2));
  float L2 = sin(ph2 - uLit) * band2;
  // A swell shows its faces to an eye that looks across it, hardly to one
  // that looks along its crests.
  float seen = mix(0.3, 1.0, abs(dir.x) / max(length(dir.xy), 1e-6));
  L1 *= seen;
  L2 *= seen;
  float tone = 0.8 * L1 + 0.4 * L2;

  float spacing = uDpr * mix(4.0, 13.0, pow(near, 0.8));
  float width = uDpr * mix(0.75, 1.35, near);

  // The chop, in patches, near the eye.
  float chop = sin(q.x * 1.9 + 1.7 * sin(q.y * 1.3)) * sin(q.y * 2.3 + 1.3 * sin(q.x * 1.1 + 0.7));
  chop = smoothstep(0.25, 0.6, chop) * smoothstep(0.05, 0.3, near);

  // The sun's road: broken light strokes under the sun, narrow at the
  // horizon and widening toward the eye.
  vec3 refl = vec3(dir.xy, -dir.z);
  float dAz = abs(mod(atan(refl.x, refl.y) - atan(uSunDir.x, uSunDir.y) + 3.14159265, 6.2831853) - 3.14159265);
  float sunEl = asin(clamp(uSunDir.z, 0.0, 1.0));
  float halfWidth = radians(2.2) + 0.42 * below + 0.12 * sunEl;
  float off = abs(below - sunEl) / (radians(11.0) + 0.5 * sunEl);
  // A low sun lays a road to the eye; a high one only a scatter of light
  // under itself, most of it below the low views' frame.
  float high = smoothstep(radians(10.0), radians(40.0), sunEl);
  float road = exp(-dAz * dAz / (halfWidth * halfWidth)) * exp(-off * off) * uSunPath * mix(1.0, 0.5, high);

  // Water seen low shows the waves that lie across the line of sight: of
  // the eight families, the one whose strokes lie most nearly across this
  // pixel's ray, and its neighbour where the ray falls between two.
  float x = mod(atan(dir.x, dir.y) / 0.39269908 + 4.0, 8.0);
  float kf = floor(x);
  int k0 = int(kf) & 7;
  int k1 = (k0 + 1) & 7;
  float w1 = smoothstep(0.35, 0.65, x - kf);
  float w0 = 1.0 - w1;
  float aD = 0.0;
  float aP = 0.0;
  float aC = 0.0;
  float aG = 0.0;
  if (w0 > 0.02) hatch(k0, w0, q, px, py, motion, spacing, width, L1, L2, chop, road, aD, aP, aC, aG);
  if (w1 > 0.02) hatch(k1, w1, q, px, py, motion, spacing, width, L1, L2, chop, road, aD, aP, aC, aG);

  vec4 acc = vec4(0.0);
  // The wash: a little body in the middle distance, then the swell's shade
  // and light.
  over(acc, uWash, uColour * 0.16 * smoothstep(0.0, 0.05, below) * (1.0 - smoothstep(0.12, 0.45, below)));
  over(acc, uDark, uColour * 0.14 * max(-tone, 0.0));
  over(acc, uPale, uColour * 0.06 * max(tone, 0.0));
  over(acc, uDark, min(aD, 1.0) * 0.55 * mix(0.55, 1.0, near));
  over(acc, uPale, min(aC, 1.0) * 0.3);
  over(acc, uPale, min(aP, 1.0) * 0.42);
  over(acc, uGlint, min(aG, 1.0) * 0.85);
  acc *= vis;
  if (acc.a < 0.002) discard;
  fragColor = acc;
}
`;

export const HULL_VERTEX = /* glsl */ `
// The ship's place from the origin (xy) and her head's unit vector (zw).
in vec4 aPlace;
// Her waterline's half length and half breadth, the quad's reach, km, and
// how far her water shows.
in vec4 aDims;
// Her main truck on screen (px), her seed, her way through the water, and
// the pixels a km across the view at her distance.
in vec4 aLook;
uniform mat4 uViewProj;
out vec2 vLocal;
out vec2 vRel;
flat out vec4 vDims;
flat out vec4 vLook;
flat out vec2 vHead;
void main() {
  vec2 head = aPlace.zw;
  vec2 beam = vec2(head.y, -head.x);
  vLocal = position.xy * (aDims.xy + aDims.z);
  vRel = aPlace.xy + head * vLocal.x + beam * vLocal.y;
  vDims = aDims;
  vLook = aLook;
  vHead = head;
  gl_Position = uViewProj * vec4(vRel, 0.0, 1.0);
}
`;

export const HULL_FRAGMENT = /* glsl */ `
precision highp float;
precision highp int;
${GLSL_LINES}
in vec2 vLocal;
in vec2 vRel;
flat in vec4 vDims;
flat in vec4 vLook;
flat in vec2 vHead;
out vec4 fragColor;

uniform vec3 uEye;
uniform float uDpr;
uniform float uHazeVisibility;
uniform float uStrength;
uniform vec2 uSunXY;
uniform vec3 uDark;
uniform vec3 uPale;
uniform vec3 uShade;

uint hashU(uint n) {
  n = (n ^ 61u) ^ (n >> 16u);
  n *= 9u;
  n ^= n >> 4u;
  n *= 0x27d4eb2du;
  n ^= n >> 15u;
  return n;
}

void over(inout vec4 acc, vec3 c, float a) {
  acc.rgb = acc.rgb * (1.0 - a) + c * a;
  acc.a = acc.a * (1.0 - a) + a;
}

void main() {
  // Her waterline's plan, a little fuller than an ellipse; f: how far out
  // of it, in its own measure.
  const float N = 2.5;
  vec2 ab = vDims.xy;
  vec2 e = vLocal / ab;
  vec2 ae = max(abs(e), vec2(1e-5));
  float sum = pow(ae.x, N) + pow(ae.y, N);
  float f = pow(sum, 1.0 / N) - 1.0;
  vec2 gradE = sign(e) * pow(ae, vec2(N - 1.0)) / pow(sum, (N - 1.0) / N);
  // How far below (or above) her waterline's edge this pixel lies on
  // screen, px: the strokes follow that edge, one under another.
  float fy = dot(gradE / ab, dFdy(vLocal));
  float truck = vLook.x;
  float reach = 0.21 * truck;
  float dPx = f / max(abs(fy), 1e-9);
  float u = dPx / reach;
  if (u >= 1.0 || vDims.w <= 0.0) discard;

  // Across the view from her middle, px, and her waterline's half width so.
  vec2 offset = vHead * vLocal.x + vec2(vHead.y, -vHead.x) * vLocal.y;
  vec2 toEye = normalize(uEye.xy - (vRel - offset));
  vec2 across = vec2(toEye.y, -toEye.x);
  float xPx = dot(offset, across) * vLook.w;
  float half_ = length(vec2(ab.x * dot(vHead, across), ab.y * dot(vec2(vHead.y, -vHead.x), across))) * vLook.w;
  float ends = 1.0 - smoothstep(half_ + 0.01 * truck, half_ + 0.2 * truck, abs(xPx));
  if (ends <= 0.0) discard;

  float fall = pow(clamp(1.0 - u, 0.0, 1.0), 1.3) * ends;
  // Toward the eye (her reflection's side) or away from it.
  float under = smoothstep(-0.3, 0.7, dot(normalize(offset + 1e-9), toEye));
  // Away from the sun her shade lies a little deeper.
  float shadeSide = 0.85 + 0.25 * clamp(dot(normalize(offset + 1e-9), -uSunXY), -1.0, 1.0);
  float shade = 0.85 * exp(-2.1 * max(u, 0.0)) * fall * mix(0.4, 1.0, under) * shadeSide;

  // The ripple strokes: every few pixels below her waterline, the first
  // on it, light and dark by turns, each broken into strokes along her.
  float sp = clamp(0.036 * truck, 2.6 * uDpr, 7.0 * uDpr);
  float line = floor(max(dPx, 0.0) / sp + 0.5);
  float dLine = abs(dPx - line * sp);
  float width = clamp(0.007 * truck, 0.8 * uDpr, 1.5 * uDpr);
  uint id = (uint(int(line)) + 17u) * 0x9E3779B9u + uint(vLook.y) * 0x85EBCA6Bu;
  uint hl = hashU(id);
  float cell = max(0.17 * truck, 10.0 * uDpr) * (0.8 + 0.5 * float(hl & 0xffu) / 255.0);
  float t = xPx / cell + float((hl >> 8u) & 0xffu) / 255.0 + 64.0;
  float c = floor(t);
  float fr = t - c;
  uint hc = hashU(id ^ (uint(int(c)) * 0xC2B2AE35u + 0x51ED270Bu));
  float len = mix(0.45, 0.92, float((hc >> 8u) & 0xffu) / 255.0);
  float start = (1.0 - len) * float((hc >> 16u) & 0xffu) / 255.0;
  float q = (fr - start) / len;
  float tips = clamp(min(q, 1.0 - q) * len * cell + 0.5, 0.0, 1.0);
  float body = 0.5 + 0.5 * sin(3.14159265 * clamp(q, 0.0, 1.0));
  float on = step(float(hc & 0xffu) / 255.0, line < 0.5 ? 0.95 : 0.8);
  float stroke = lineCov(dLine, width * body) * tips * on * fall;
  // A ship with way on her: the light strokes at her bow a little stronger.
  float bow = vLook.z * smoothstep(0.3, 1.0, e.x);
  // Her reflection is dark: two dark strokes to each light one, the
  // first, on her waterline, light.
  bool pale = mod(line, 3.0) < 0.5;

  float dist = length(vec3(vRel - uEye.xy, uEye.z));
  float haze = dist / uHazeVisibility;
  float vis = uStrength * vDims.w * exp(-haze * haze);

  vec4 acc = vec4(0.0);
  over(acc, uShade, shade);
  over(acc, pale ? uPale : uDark, stroke * (pale ? 0.5 + 0.4 * bow : 0.8) * mix(0.6, 1.0, under));
  acc *= vis;
  if (acc.a < 0.002) discard;
  fragColor = acc;
}
`;
