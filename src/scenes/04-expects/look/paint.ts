import {
  Color,
  DoubleSide,
  GLSL3,
  Matrix4,
  type Mesh,
  NormalBlending,
  type Object3D,
  ShaderMaterial,
  type Texture,
  Vector2,
  Vector3,
  Vector4,
} from "three";
import type { V3 } from "@/scenes/03-fleets/look/math";
import {
  type DamageUniforms,
  damageUniforms,
  HOLE_GROUPS,
  HOLES,
  holeSlots,
  PIECES,
} from "./damage";
import { skyDir } from "./space";

/**
 * Scene 4's painting on the GPU (docs/decisions.md, "Scene 4, stage A: A2
 * part 1", "The way of painting"): scene 1's flat-shaded illustration, kept
 * while the camera moves round the ships. A surface has a pigment (a flat
 * colour, as scene 1's fills) and the light sets its tone in steps, with a
 * crisp edge between two tones, never a soft gradient:
 *
 * - depth 1, "as scene 1": two tones a pigment, in the light and out of it;
 *   no air between the eye and the ship;
 * - depth 2, "richer": more steps of the sun's tone, the sky's light from
 *   above and the sea's from below, canvas glowing where the sun stands
 *   behind it, cast shadows, and aerial perspective (a far thing goes
 *   toward the haze's colour and loses contrast).
 *
 * The light is worked in linear light, as scene 3's print is
 * (`03-fleets/look/light.ts`): pigment × (sun + sky + sea + fill) ×
 * exposure, a soft shoulder, then sRGB. One set of uniforms is shared by
 * every material of the scene, so a change of light, depth or time is one
 * write.
 */

export type Depth = 1 | 2;

/** The cast shadows' uniforms, the painting's own or a ship's own. */
export interface ShadowUniforms {
  uShadow: { value: Texture | null };
  uShadowPiece: { value: Texture | null };
  uShadowMat: { value: Matrix4 };
  uShadowOn: { value: number };
  uShadowTexel: { value: Vector2 };
}

export interface NoonLight {
  /** The sun: degrees from north, clockwise, and above the horizon. */
  sunAzimuth: number;
  sunElevation: number;
  sun: string;
  sky: string;
  sea: string;
  /** The haze at the horizon: what far things turn toward. */
  haze: string;
  strength: { sun: number; sky: number; sea: number; fill: number };
  exposure: number;
  /** The distance at which the air has taken 63 % of a thing's own colour, m. */
  airReach: number;
}

/**
 * Noon, 21 October 1805 (docs/history-notes.md, "Smoke, fire and the sea at
 * noon"): the sun 43° up, due south at 12.00; a misty, sunny noon, broken
 * cloud, a hazy horizon all round. A white sun, a little warm; a pale blue
 * sky; the sea's blue thrown up under the tops and the counter.
 */
export const NOON: NoonLight = {
  sunAzimuth: 180,
  sunElevation: 43.2,
  sun: "#fff3df",
  sky: "#bfd3ec",
  sea: "#5e8aa8",
  haze: "#cfd9e2",
  strength: { sun: 1.5, sky: 0.62, sea: 0.3, fill: 0.1 },
  exposure: 0.66,
  airReach: 9000,
};

const lin = (hex: string): Vector3 => {
  const c = new Color(hex).convertSRGBToLinear();
  return new Vector3(c.r, c.g, c.b);
};

const COMMON = /* glsl */ `
uniform vec3 uSun;
uniform vec3 uSunCol;
uniform vec3 uSkyCol;
uniform vec3 uSeaCol;
uniform vec3 uHazeCol;
uniform vec4 uStrength;
uniform float uExposure;
uniform float uDepth;
uniform float uAir;

vec3 toLinear(vec3 c) {
  return mix(c / 12.92, pow((c + 0.055) / 1.055, vec3(2.4)), step(0.04045, c));
}
vec3 toSrgb(vec3 c) {
  c = clamp(c, 0.0, 1.0);
  return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
}
vec3 shoulder(vec3 v) {
  return mix(v, 0.8 + 0.2 * tanh((v - 0.8) / 0.2), step(0.8, v));
}
/** A crisp step at t, as wide as a pixel. */
float edge(float t, float v) {
  float w = max(fwidth(v), 1e-5);
  return smoothstep(t - w, t + w, v);
}
/** The air between the eye and a thing dist metres off (depth 2 only). */
vec3 aerial(vec3 c, float dist) {
  float a = (1.0 - exp(-dist * uAir)) * step(1.5, uDepth);
  return mix(c, uHazeCol, a);
}
`;

/**
 * The Victory's damage (A2 part 2b, `damage.ts`), in her own materials
 * alone (`DAMAGE` defined): each vertex names its piece (0: she stands) and
 * its fold, and a piece is moved by its matrix and folded by its state's x
 * (the uniforms are written by the minute, `damageAt`). A shot hole is a
 * true hole: the cloth and the lines on it are not drawn inside its ragged
 * edge (ship space, so it moves with the cloth), and what stands behind the
 * sail is seen through it; its edge is laid by the samples' coverage and
 * ringed by the torn lip's dark tone (`holeCover`).
 */
const PIECE_GLSL = /* glsl */ `
uniform mat4 uPieceMat[${PIECES}];
uniform vec4 uPieceState[${PIECES}];
/**
 * A vertex's damage code (\`damage.ts\`, \`PieceCode\`): its piece k, and
 * what it is to it: 0 moved by it; 1 the whole spar as she stands, until
 * k's shot; 2 the stub left standing, from it; 3 the part shot off, moved
 * by it, from it. Sets \`at\` to its place; false: as she stands (\`at\`
 * untouched, so she is drawn as before to the bit).
 */
bool damaged(float code, vec3 rest, vec3 fold, vec3 wave, inout vec3 at, out int k, out float f) {
  int c = int(code + 0.5);
  k = c & 31;
  f = 0.0;
  if (c <= 0) return false;
  int kind = c >> 5;
  vec4 st = uPieceState[k];
  bool shot = st.w > 0.5;
  if ((kind == 1 && shot) || (kind >= 2 && !shot)) {
    at = vec3(0.0, -60.0, 0.0);
    return true;
  }
  if (kind == 1 || kind == 2) return false;
  mat4 m = uPieceMat[k];
  f = st.x;
  at = (m * vec4(rest + fold * f, 1.0)).xyz + mat3(m) * wave;
  return true;
}
`;

const HOLE_GLSL = /* glsl */ `
uniform mat4 uHoles[${HOLES}];
uniform int uHoleCount;
uniform vec4 uHoleGroup[${HOLE_GROUPS}];
uniform vec2 uHoleRange[${HOLE_GROUPS}];
/**
 * The nearest shot hole to a point of her cloth: how far the point stands
 * from its open edge, m (below 0 inside the opening, where the cloth is
 * gone), and the hole's own round's radius, m (\`holeCover\`). A hole's
 * columns: its centre, radius; across, aspect; down, seed; normal,
 * thickness.
 */
vec2 holeAt(vec3 p) {
  vec2 near = vec2(1e3, 1.0);
  // By groups of neighbours (layHoles, damage.ts): outside a group's ball none of
  // its holes reaches the point.
  for (int g = 0; g < ${HOLE_GROUPS}; g++) {
    vec2 range = uHoleRange[g];
    vec4 ball = uHoleGroup[g];
    vec3 dg = p - ball.xyz;
    if (range.y <= range.x || dot(dg, dg) > ball.w) continue;
    int end = int(range.y + 0.5);
    for (int i = int(range.x + 0.5); i < end; i++) {
    mat4 h = uHoles[i];
    vec3 d = p - h[0].xyz;
    if (abs(dot(d, h[3].xyz)) > h[3].w) continue;
    // In the hole's own measure (its radius 1): x across the cloths, y
    // down them (the seams' way).
    vec2 q = vec2(dot(d, h[1].xyz) * h[1].w, dot(d, h[2].xyz)) / h[0].w;
    if (dot(q, q) > 4.0) continue;
    float s = h[2].w;
    float a = atan(q.y, q.x);
    // A round shot's hole in canvas: a lumpy round, its edge frayed...
    float core = 0.62 + 0.06 * sin(3.0 * a + s) + 0.04 * sin(7.0 * a + s * 1.7) +
      0.025 * sin(17.0 * a + s * 2.9) + 0.015 * sin(31.0 * a + s * 4.1);
    float e = length(q) - core;
    // ...a rent running from it along the cloths, up or down, narrowing,
    // long or short (the canvas parts along its threads)...
    float dir = sin(s * 1.3) > 0.0 ? 1.0 : -1.0;
    float len = mix(0.75, 1.75, 0.5 + 0.5 * sin(s * 0.924));
    float t = q.y * dir;
    float w = 0.16 * (1.0 - t / len) + 0.025 * sin(q.y * 23.0 + s);
    e = min(e, max(abs(q.x - 0.06 * sin(t * 5.0 + s)) - w, max(-t, t - len)));
    // ...in some a shorter one the other way, a cross of tears...
    if (fract(s * 0.53 + 0.1) > 0.58) {
      float w3 = 0.12 * (1.0 + t / 0.95) + 0.02 * sin(q.y * 27.0 + s);
      e = min(e, max(abs(q.x + 0.05 * sin(t * 6.0 + s)) - w3, max(t, -t - 0.95)));
    }
    // ...and in some a short one across the weave...
    if (fract(s * 0.37) > 0.45) {
      float u = q.x * (cos(s) > 0.0 ? 1.0 : -1.0);
      float w2 = 0.09 * (1.0 - u / 1.2) + 0.015 * sin(q.x * 29.0 + s);
      e = min(e, max(abs(q.y - 0.05 * sin(u * 6.0 + s)) - w2, max(-u, u - 1.2)));
    }
    // ...with a flap of the cloth torn from its upper edge, hanging into it,
    // here or there along it, broad or narrow.
    vec2 f = q - vec2(0.12 * sin(s * 2.1) + 0.14 * sin(s * 3.7), -0.62);
    float fl = f.y / 0.74;
    float fw = 0.24 * (0.7 + 0.45 * fract(s * 0.71 + 0.15));
    float flap = max(abs(f.x) - fw * (1.0 - fl) - 0.025 * sin(f.y * 19.0 + s),
      0.74 * max(-fl, fl - 1.0));
    e = max(e, -flap) * h[0].w;
    if (e < near.x) near = vec2(e, 0.62 * h[0].w);
    }
  }
  return near;
}
/**
 * A hole's cut, worked to the pixel (\`holeAt\`'s distance and its change
 * across the pixel, \`fw\`; the pixel's own size on the cloth, \`px\`, m):
 * x the share of the pixel the opening takes (0 to 1), its edge smooth
 * across one pixel, so it is laid by the samples' coverage and neither
 * crawls nor sparkles as the eye moves; y the torn lip's share, a dark band
 * a pixel or some five centimetres wide round the opening (the canvas's
 * cut edge and its frayed threads in shade). A hole under some two pixels
 * across closes smoothly, its lip with it.
 */
vec2 holeCover(vec2 h, float fw, float px) {
  fw = clamp(fw, 0.25 * px, 1.5 * px);
  float keep = smoothstep(0.6, 1.4, h.y / px);
  float open = clamp(0.5 - h.x / fw, 0.0, 1.0) * keep;
  float lip = clamp(0.5 - (h.x - max(0.05, 1.15 * px)) / fw, 0.0, 1.0) * keep;
  return vec2(open, lip);
}
`;

const PAINT_VERT = /* glsl */ `
in vec4 aColour;
in vec3 aWave;
in vec2 aMotion;
uniform float uTime;
out vec3 vWorld;
out vec3 vNormal;
out vec3 vPigment;
out float vKind;
out vec2 vUv;
#ifdef DAMAGE
in vec4 aDamage;
${PIECE_GLSL}
out vec3 vShip;
out float vFacet;
#endif
void main() {
  vec3 p = position + aWave * sin(uTime * aMotion.y + aMotion.x);
  vec3 nrm = normal;
#ifdef DAMAGE
  vShip = position;
  vFacet = 0.0;
  int k;
  float f;
  if (damaged(aDamage.x, position, aDamage.yzw,
      aWave * sin(uTime * aMotion.y + aMotion.x), p, k, f)) {
    nrm = mat3(uPieceMat[k]) * normal;
    // Folded cloth is lit by its own facets (the fragment's).
    vFacet = dot(aDamage.yzw, aDamage.yzw) > 1e-6 ? f : 0.0;
  }
#endif
  vec4 w = modelMatrix * vec4(p, 1.0);
  vWorld = w.xyz;
  vNormal = normalize(mat3(modelMatrix) * nrm);
  vPigment = aColour.rgb / 255.0;
  vKind = aColour.a;
  vUv = uv;
  gl_Position = projectionMatrix * viewMatrix * w;
}
`;

const PAINT_FRAG = /* glsl */ `
${COMMON}
uniform sampler2D uMap;
uniform float uMapOn;
uniform sampler2D uShadow;
uniform sampler2D uShadowPiece;
uniform mat4 uShadowMat;
uniform float uShadowOn;
uniform vec2 uShadowTexel;
in vec3 vWorld;
in vec3 vNormal;
in vec3 vPigment;
in float vKind;
in vec2 vUv;
out vec4 outColour;
#ifdef DAMAGE
in vec3 vShip;
in float vFacet;
${HOLE_GLSL}
#endif

/** One look into the sun's map: 1 if nothing stands before the point (its own piece of cloth is nothing). */
float shadowLook(vec2 at, float z, bool sail, float piece) {
  float open = step(z, texture(uShadow, at).r);
  if (sail && open < 0.5) {
    float first = texture(uShadowPiece, at).r * 255.0;
    if (abs(first - piece) < 0.5) open = 1.0;
  }
  return open;
}

float shadowAt(vec3 world, vec3 n, float facing, float kind, float piece) {
  if (uShadowOn < 0.5) return 1.0;
  // The lookup stands off the surface on the sun's side of it, and toward
  // the sun by more where the sun grazes it (a texel of the map covers a
  // longer run of depth there), so a surface never shades itself, and a
  // cloth seen from behind is shaded only by what stands before it.
  // A sail never casts on itself (its own belly is the tone's work, by
  // its normals: a shadow of its own facets is a comb of teeth along its
  // cloths): what the sun sees first at the lookup is passed over if it is
  // this same piece of cloth. A flag has no number, so its lookup stands
  // half a metre toward the sun.
  vec3 sunward = facing >= 0.0 ? n : -n;
  float graze = sqrt(max(0.0, 1.0 - facing * facing)) / max(abs(facing), 0.12);
  bool sail = kind > 0.5 && kind < 1.5 && piece > 0.5;
  vec3 off = kind > 0.5
    ? uSun * (sail ? 0.12 : 0.55)
    : sunward * 0.06 + uSun * (0.14 + 0.1 * min(graze, 6.0));
  vec4 s = uShadowMat * vec4(world + off, 1.0);
  vec3 c = s.xyz * 0.5 + 0.5;
  if (c.x < 0.0 || c.x > 1.0 || c.y < 0.0 || c.y > 1.0 || c.z > 1.0) return 1.0;
  // Sixteen looks at the map's own texels, weighed as the point lies
  // among them (three texels across, about 18 cm): the mean then changes
  // evenly as the point moves, so the tone's step cuts a shadow's edge
  // crisp and straight where the texels alone would cut it in stairs (a
  // texel is a hand's breadth of the map and a foot of a sail the sun
  // grazes). No wider: a yard's or a topgallant mast's shadow is four or
  // five texels across, and a wider mean leaves of it a scatter of dots.
  // Most of a ship is wholly in the sun or wholly out of it: five looks
  // (the middle and the corners) that agree settle it without the rest.
  float step_ = uShadowTexel.x;
  float first5 = 0.0;
  for (int k = 0; k < 5; k++) {
    vec2 o = k == 4 ? vec2(0.0) : vec2(k == 0 || k == 2 ? -1.5 : 1.5, k < 2 ? -1.5 : 1.5);
    first5 += shadowLook(c.xy + o * step_, c.z, sail, piece);
  }
  if (first5 < 0.5) return 0.0;
  if (first5 > 4.5) return 1.0;
  vec2 t = c.xy / uShadowTexel - 0.5;
  vec2 base = floor(t);
  vec2 fr = t - base;
  float lit = 0.0;
  for (int i = 0; i < 4; i++)
    for (int j = 0; j < 4; j++) {
      float w = (i == 0 ? 1.0 - fr.x : i == 3 ? fr.x : 1.0) *
        (j == 0 ? 1.0 - fr.y : j == 3 ? fr.y : 1.0);
      lit += w * shadowLook((base + vec2(float(i), float(j)) - 0.5) * uShadowTexel,
        c.z, sail, piece);
    }
  return lit / 9.0;
}

void main() {
#ifdef DAMAGE
  // A shot hole is a true cut in her sail: what stands behind it is seen
  // through it. Its edge is laid by the samples' coverage (the material's
  // alpha to coverage): the cloth's share of the pixel is its alpha.
  vec2 hole = vec2(0.0);
  if (uHoleCount > 0) {
    vec3 fx = dFdx(vShip);
    vec3 fy = dFdy(vShip);
    // A branch, not a choice of two (both sides of which a compiler may work).
    vec2 h = vec2(1e3, 1.0);
    if (vKind > 0.5 && vKind < 1.5) h = holeAt(vShip);
    hole = holeCover(h, fwidth(h.x), max(length(fx), length(fy)));
    if (hole.x > 0.998) discard;
  }
#endif
  vec3 n = normalize(vNormal);
  if (!gl_FrontFacing) n = -n;
#ifdef DAMAGE
  if (vFacet > 0.001) {
    vec3 facet = normalize(cross(dFdx(vWorld), dFdy(vWorld)));
    if (dot(facet, n) < 0.0) facet = -facet;
    n = normalize(mix(n, facet, clamp(vFacet, 0.0, 1.0)));
  }
#endif
  float d = dot(n, uSun);
  bool cloth = vKind > 0.5;
  bool sail = vKind > 0.5 && vKind < 1.5;
  float rich = step(1.5, uDepth);

  // The sun's tone, in steps.
  float two = edge(0.06, d);
  float many = 0.34 * edge(0.04, d) + 0.26 * edge(0.3, d) +
    0.22 * edge(0.58, d) + 0.18 * edge(0.84, d);
  // Canvas keeps depth 1's warm light at depth 2 (the owner's decision 2
  // of 4 December 2026): a square sail meets the noon sun at a slant, and
  // the many steps left it a grey of the sky's blue. In the sun or out of
  // it, by its side, and one step brighter where it turns to the sun.
  float canvas = 0.86 * two + 0.14 * edge(0.5, d);
  float sun = mix(two * 0.86, sail ? canvas : many, rich);
  float shade = mix(1.0, shadowAt(vWorld, n, d, vKind, vUv.x), rich);
  // Both edges are worked here, where every pixel of the quad runs.
  float crisp = edge(0.5, shade);
  float firm = mix(shade, smoothstep(0.35, 0.65, shade), 0.85);

  vec3 pigment = toLinear(vPigment);
  if (uMapOn > 0.5) {
    vec4 t = texture(uMap, vUv);
    if (t.a < 0.5) discard;
    pigment = toLinear(t.rgb);
  }

  if (sail) {
    // A shadow on a sail is laid as a brush lays it: one crisp edge, a
    // pixel wide, where the filter's mean crosses a half (no soft fringe
    // to read as a smudge), and inside it the canvas a warm step darker:
    // thin cloth in a noon light keeps a share of the sun through it and
    // from the sails about it, not a dark stain.
    shade = crisp;
    sun *= mix(0.32, 1.0, shade);
  } else {
    // A crisp shadow's edge, whatever the filter gave.
    shade = firm;
    sun *= shade;
    // Dark paint out of the sun is painted a step darker, as the light
    // paints are, never a hole: the sky's blue alone left the black side
    // a blue-black void where a boat's shadow fell on it (the owner's note
    // of 4 December 2026, the black oval under her quarter boat). Out of
    // the sun, a dark pigment keeps a share of the sun's own warm light,
    // the noon's bounce from the sea and her own side (depth 2).
    float lum = dot(pigment, vec3(0.2126, 0.7152, 0.0722));
    float lift = 0.2 * (1.0 - smoothstep(0.03, 0.16, lum)) * rich;
    sun = max(sun, lift);
  }

  // The sky from above and the sea from below.
  float up = n.y;
  float sky = mix(0.78, 0.5 + 0.2 * edge(-0.25, up) + 0.3 * edge(0.45, up), rich);
  float sea = mix(0.3, max(0.0, 0.2 - up * 0.8), rich);

  vec3 light = uSunCol * (uStrength.x * sun) + uSkyCol * (uStrength.y * sky) +
    uSeaCol * (uStrength.z * sea) + vec3(uStrength.w);

  // Canvas against the sun: the light coming through it, warm. At depth 2
  // a sail seen against the sun glows a warm buff, as a painter has it (the
  // owner's decision 2: the side view 28° before her beam sees the sails'
  // fore faces with the noon sun behind them, and a weaker glow left them
  // grey), and a shadow on it is the same canvas a step darker.
  if (cloth) {
    float glow = vKind > 1.5 ? 0.5 : mix(0.3, 0.55, rich);
    float back = mix(edge(0.1, -d), edge(0.02, -d), rich);
    float through = glow * back * (0.55 + 0.45 * shade);
    light += uSunCol * vec3(1.0, 0.9, 0.72) * (uStrength.x * through);
  }

  vec3 c = shoulder(pigment * light * uExposure);
#ifdef DAMAGE
  // The torn lip: the canvas's cut edge in shade, a flat tone darker.
  c *= 1.0 - 0.72 * hole.y;
#endif
  c = aerial(c, distance(vWorld, cameraPosition));
#ifdef DAMAGE
  outColour = vec4(toSrgb(c), 1.0 - hole.x);
#else
  outColour = vec4(toSrgb(c), 1.0);
#endif
}
`;

/** The surfaces as the sun sees them: their depth alone, moved as the painting moves them. */
const DEPTH_VERT = /* glsl */ `
in vec4 aColour;
in vec3 aWave;
in vec2 aMotion;
uniform float uTime;
flat out float vPiece;
// The Victory's damage: her own meshes set uDamageOn while the sun's map
// draws them (\`ship.ts\`); nothing else carries aDamage.
in vec4 aDamage;
uniform float uDamageOn;
${PIECE_GLSL}
void main() {
  vec3 p = position + aWave * sin(uTime * aMotion.y + aMotion.x);
  if (uDamageOn > 0.5) {
    int k;
    float f;
    damaged(aDamage.x, position, aDamage.yzw,
      aWave * sin(uTime * aMotion.y + aMotion.x), p, k, f);
  }
  // A plain cloth's number (MeshBuilder.grid); nothing else has one.
  vPiece = aColour.a > 0.5 && aColour.a < 1.5 ? uv.x : 0.0;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}
`;

const DEPTH_FRAG = /* glsl */ `
flat in float vPiece;
out vec4 outColour;
void main() {
  outColour = vec4(vPiece / 255.0, 0.0, 0.0, 1.0);
}
`;

const LINE_VERT = /* glsl */ `
in vec3 aA;
in vec3 aB;
in vec2 aStyle;
in vec4 aColour;
in vec3 aWaveA;
in vec3 aWaveB;
in vec2 aSway;
uniform float uTime;
uniform vec2 uViewport;
uniform float uMinPx;
out vec3 vPigment;
out float vAlpha;
out float vAcross;
out float vHalf;
out float vDist;
out vec3 vWorld;
#ifdef DAMAGE
in vec2 aDmg;
in vec3 aFoldA;
in vec3 aFoldB;
${PIECE_GLSL}
out vec3 vShip;
#endif
void main() {
  mat4 vp = projectionMatrix * viewMatrix * modelMatrix;
  float sway = sin(uTime * aSway.y + aSway.x);
  vec3 la = aA + aWaveA * sway;
  vec3 lb = aB + aWaveB * sway;
  float keep = 1.0;
#ifdef DAMAGE
  vShip = mix(aA, aB, position.x);
  int k = int(aDmg.x + 0.5);
  if (k > 0) {
    mat4 m = uPieceMat[k];
    vec4 st = uPieceState[k];
    la = (m * vec4(aA + aFoldA * st.x, 1.0)).xyz + mat3(m) * aWaveA * sway;
    lb = (m * vec4(aB + aFoldB * st.x, 1.0)).xyz + mat3(m) * aWaveB * sway;
    // A rope that parts with its piece fades out; a piece gone, all of it.
    keep = st.z * (aDmg.y > 0.5 ? st.y : 1.0);
  }
#endif
  vec4 a = vp * vec4(la, 1.0);
  vec4 b = vp * vec4(lb, 1.0);
  // A line that passes behind the eye is cut where it meets the eye's own
  // plane (the quarterdeck's close-up stands among the shrouds: an end
  // behind the eye threw its width across the whole frame).
  if (a.w < 0.05 && b.w > 0.05) a = mix(a, b, (0.05 - a.w) / (b.w - a.w));
  else if (b.w < 0.05 && a.w > 0.05) b = mix(b, a, (0.05 - b.w) / (a.w - b.w));
  vWorld = (modelMatrix * vec4(mix(la, lb, position.x), 1.0)).xyz;
  vec2 half_ = uViewport * 0.5;
  vec2 sa = a.xy / max(a.w, 1e-4) * half_;
  vec2 sb = b.xy / max(b.w, 1e-4) * half_;
  vec2 dir = sb - sa;
  float len = length(dir);
  dir = len > 1e-5 ? dir / len : vec2(1.0, 0.0);
  vec2 nrm = vec2(-dir.y, dir.x);
  vec4 clip = mix(a, b, position.x);
  // Device px a metre at this depth.
  float pxPerM = half_.y * projectionMatrix[1][1] / max(clip.w, 1e-4);
  float wpx = aStyle.x * pxPerM;
  float drawn = max(wpx, uMinPx);
  vAlpha = aStyle.y * min(1.0, wpx / uMinPx) * keep;
  vHalf = drawn * 0.5;
  float reach = vHalf + 1.0;
  vAcross = position.y * reach;
  // A little past each end, so two segments of a run meet without a gap.
  vec2 off = nrm * position.y * reach + dir * (position.x * 2.0 - 1.0) * min(vHalf, 1.5);
  clip.xy += off / half_ * clip.w;
  vPigment = aColour.rgb;
  vDist = clip.w;
  gl_Position = clip;
}
`;

const LINE_FRAG = /* glsl */ `
${COMMON}
uniform float uLineLight;
uniform sampler2D uShadow;
uniform mat4 uShadowMat;
uniform float uShadowOn;
uniform vec2 uShadowTexel;
in vec3 vPigment;
in float vAlpha;
in float vAcross;
in float vHalf;
in float vDist;
in vec3 vWorld;
out vec4 outColour;
#ifdef DAMAGE
in vec3 vShip;
// A device pixel's size at the line's depth (a shot hole's cut): worked
// here, so the vertex stage is compiled as before to the bit.
uniform mat4 projectionMatrix;
uniform vec2 uViewport;
${HOLE_GLSL}
#endif

/**
 * A line in a cast shadow (depth 2): a seam on a shaded sail, a rope under
 * a top, darken with what they lie on. A line has no side, so its lookup
 * stands well toward the sun: the cloth it lies on never shades it.
 */
float lineShade() {
  if (uShadowOn < 0.5 || uDepth < 1.5) return 1.0;
  vec4 s = uShadowMat * vec4(vWorld + uSun * 0.6, 1.0);
  vec3 c = s.xyz * 0.5 + 0.5;
  if (c.x < 0.0 || c.x > 1.0 || c.y < 0.0 || c.y > 1.0 || c.z > 1.0) return 1.0;
  float lit = 0.0;
  for (int i = 0; i <= 1; i++)
    for (int j = 0; j <= 1; j++) {
      float near = texture(uShadow, c.xy + (vec2(float(i), float(j)) - 0.5) * uShadowTexel).r;
      lit += step(c.z, near);
    }
  return smoothstep(0.3, 0.7, lit * 0.25);
}

void main() {
  float cover = clamp(vHalf + 0.5 - abs(vAcross), 0.0, 1.0);
  float alpha = vAlpha * cover;
  if (alpha < 0.004) discard;
#ifdef DAMAGE
  // A line on a holed sail (a seam, a band) is cut with the cloth.
  if (uHoleCount > 0) {
    vec2 h = holeAt(vShip);
    float metre = vDist / (0.5 * uViewport.y * projectionMatrix[1][1]);
    alpha *= 1.0 - holeCover(h, fwidth(h.x), metre).x;
    if (alpha < 0.004) discard;
  }
#endif
  // Out of the sun a line keeps the sky's share of its light.
  float light = uLineLight * mix(0.52, 1.0, lineShade());
  vec3 c = shoulder(toLinear(vPigment) * light * uExposure);
  c = aerial(c, vDist);
  outColour = vec4(toSrgb(c) * alpha, alpha);
}
`;

/**
 * The scene's light and its materials. One of it a page; `setLight`,
 * `setDepth`, `setTime` and `setViewport` write the shared uniforms.
 */
export class Painting {
  readonly uniforms = {
    uSun: { value: new Vector3(0, 1, 0) },
    uSunCol: { value: new Vector3(1, 1, 1) },
    uSkyCol: { value: new Vector3(1, 1, 1) },
    uSeaCol: { value: new Vector3(1, 1, 1) },
    uHazeCol: { value: new Vector3(1, 1, 1) },
    /** sun, sky, sea, fill. */
    uStrength: { value: new Vector4(1, 1, 1, 0) },
    uExposure: { value: 0.6 },
    uDepth: { value: 2 },
    uAir: { value: 0 },
    uTime: { value: 0 },
    uViewport: { value: new Vector2(1, 1) },
    uMinPx: { value: 1 },
    uLineLight: { value: 1 },
    uShadow: { value: null as Texture | null },
    uShadowPiece: { value: null as Texture | null },
    uShadowMat: { value: new Matrix4() },
    uShadowOn: { value: 0 },
    uShadowTexel: { value: new Vector2(1 / 2048, 1 / 2048) },
  };
  /**
   * The Victory's damage at the minute (`damage.ts`, written by her
   * `setMinute`): read by her own materials and by the sun's map.
   */
  readonly damage: DamageUniforms = damageUniforms();
  light: NoonLight = NOON;
  depth: Depth = 2;

  constructor(light: NoonLight = NOON, depth: Depth = 2) {
    this.setLight(light);
    this.setDepth(depth);
  }

  setLight(l: NoonLight): void {
    this.light = l;
    const u = this.uniforms;
    const s = skyDir(l.sunAzimuth, l.sunElevation);
    u.uSun.value.set(s[0], s[1], s[2]);
    u.uSunCol.value.copy(lin(l.sun));
    u.uSkyCol.value.copy(lin(l.sky));
    u.uSeaCol.value.copy(lin(l.sea));
    u.uHazeCol.value.copy(lin(l.haze));
    u.uStrength.value.set(
      l.strength.sun,
      l.strength.sky,
      l.strength.sea,
      l.strength.fill,
    );
    u.uExposure.value = l.exposure;
    u.uAir.value = 1 / l.airReach;
    // Rope and drawn lines take the day's light whole: they have no side.
    u.uLineLight.value =
      l.strength.sun * 0.55 + l.strength.sky * 0.7 + l.strength.fill;
  }

  setDepth(d: Depth): void {
    this.depth = d;
    this.uniforms.uDepth.value = d;
  }

  setTime(seconds: number): void {
    this.uniforms.uTime.value = seconds;
  }

  /** The drawing buffer's size, device px; a line's least width, device px. */
  setViewport(w: number, h: number, minPx = 1): void {
    this.uniforms.uViewport.value.set(w, h);
    this.uniforms.uMinPx.value = minPx;
  }

  /** Toward the sun, world space. */
  get sun(): V3 {
    const s = this.uniforms.uSun.value;
    return [s.x, s.y, s.z];
  }

  /** Paint and cloth: flat pigments toned by the light. `map`: the pigment from an atlas (a texel under half alpha is cut). */
  surface(map: Texture | null = null, damage = false): ShaderMaterial {
    return new ShaderMaterial({
      glslVersion: GLSL3,
      uniforms: {
        ...this.uniforms,
        ...(damage ? this.damage : {}),
        uMap: { value: map },
        uMapOn: { value: map ? 1 : 0 },
      },
      ...(damage ? { defines: { DAMAGE: "" } } : {}),
      vertexShader: PAINT_VERT,
      fragmentShader: damage ? holeSized(PAINT_FRAG) : PAINT_FRAG,
      side: DoubleSide,
      // Her shot holes' edges by the samples' coverage (alpha 1 elsewhere:
      // every sample, as before).
      alphaToCoverage: damage,
    });
  }

  /** The surfaces' depth from the sun, for the cast shadows (`stage.ts`). */
  depthPass(): ShaderMaterial {
    return new ShaderMaterial({
      glslVersion: GLSL3,
      uniforms: {
        uTime: this.uniforms.uTime,
        ...this.damage,
        uDamageOn: { value: 0 },
      },
      vertexShader: DEPTH_VERT,
      fragmentShader: DEPTH_FRAG,
      side: DoubleSide,
    });
  }

  /**
   * The sun's depth map, the pieces of cloth it saw first, and the matrix
   * into it (world to its clip space); none: no cast shadows. Into the
   * painting's own uniforms (the Victory's map, which the sea reads too),
   * or into a ship's own set (`shadowUniforms`).
   */
  setShadow(
    map: Texture | null,
    pieces: Texture | null = null,
    matrix?: Matrix4,
    size = 2048,
    into: ShadowUniforms = this.uniforms,
  ): void {
    const u = into;
    u.uShadow.value = map;
    u.uShadowPiece.value = pieces;
    u.uShadowOn.value = map ? 1 : 0;
    if (matrix) u.uShadowMat.value.copy(matrix);
    u.uShadowTexel.value.set(1 / size, 1 / size);
  }

  /**
   * A ship's own shadow uniforms (A2 part 2a: a near ship with a map of her
   * own): laid over her materials' shared ones before their first draw
   * (`layShadow`), so her surfaces and her lines look into her map.
   */
  shadowUniforms(): ShadowUniforms {
    return {
      uShadow: { value: null },
      uShadowPiece: { value: null },
      uShadowMat: { value: new Matrix4() },
      uShadowOn: { value: 0 },
      uShadowTexel: { value: new Vector2(1 / 2048, 1 / 2048) },
    };
  }

  /** Points every painting material under `root` at `u` (before the first draw: three.js keeps a material's uniform objects from its first compile). */
  static layShadow(root: Object3D, u: ShadowUniforms): void {
    root.traverse((o) => {
      const m = (o as Mesh).material as ShaderMaterial | undefined;
      if (m?.uniforms && "uShadow" in m.uniforms) Object.assign(m.uniforms, u);
    });
  }

  /** The lines' material (`LineBuilder`): drawn after the surfaces, tested against them. */
  lines(damage = false): ShaderMaterial {
    return new ShaderMaterial({
      glslVersion: GLSL3,
      // Its own table of the shared uniforms, so a ship's own shadow map
      // can be laid over it (`layShadow`).
      uniforms: { ...this.uniforms, ...(damage ? this.damage : {}) },
      ...(damage ? { defines: { DAMAGE: "" } } : {}),
      vertexShader: LINE_VERT,
      fragmentShader: damage ? holeSized(LINE_FRAG) : LINE_FRAG,
      transparent: true,
      premultipliedAlpha: true,
      blending: NormalBlending,
      depthWrite: false,
      side: DoubleSide,
    });
  }
}

/**
 * A fragment shader with as many shot holes' slots as her holes' plan has
 * (`damage.ts`, `holeSlots`: the plan's own and the half hour's under
 * fire, session 98).
 */
function holeSized(source: string): string {
  const n = holeSlots();
  if (n === HOLES) return source;
  return source.replaceAll(
    `uniform mat4 uHoles[${HOLES}];`,
    `uniform mat4 uHoles[${n}];`,
  );
}

/** The shared GLSL of the painting, for the sea's and the sky's own shaders. */
export const PAINT_GLSL = COMMON;
