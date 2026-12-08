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
import { LAST_MINUTE, victoryPlaceAt } from "../chrono";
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
 * Painted, not simulated, and not the sky's cloud. Session 88's smoke was
 * clusters of equal round balls (cotton wool); part 2c's masses read as
 * snowdrifts and ice floes, their edges rows of the same half-round arcs,
 * their feet level on the water, solid, in a cream (the owner's remarks).
 * Part 2d: a bank is a few large, unequal masses standing about the hulls
 * up to the lower yards. Each mass is one flat painted shape: its top
 * billows of very different breadth, height and form, no two alike and no
 * row of equals, the cusps between them now shallow, now deep, now down
 * to its foot where it parts; its ends billowed too; its foot lifted off
 * the water and torn into arches and tongues, the water and the hulls seen
 * through its breaks; its upwind end a tail torn into wisps. Inside it the
 * painting's flat tones with crisp edges and no blur: each head white on
 * its crown and down its flank turned to the sun, grey on the flank turned
 * away and beneath (the research: white only where the sun strikes, grey
 * within and below; no cream, no brown); fresh smoke denser and darker.
 * A cloud of the sky has a blue-grey shade; the smoke's is grey.
 *
 * Its thin places are half seen through, in layers with crisp edges (a
 * band over the torn foot and along the tail at a half, a band over that
 * at three quarters, a dying mass at a half), by the samples' coverage, so
 * the depth stays right in every sample and nothing is blended or sorted:
 * the owner's choice of 5 December 2026 (part 2d's variant b; variant a,
 * the same masses opaque, left the code).
 *
 * A lone gun's billow (her own from 12.43) rises over her side toward the
 * lower yards, hangs there, and only then settles and draws out downwind
 * (the owner's answer 1 of part 2c).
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
/** How long the old smoke about the gap takes to clear as the pass begins, s (`set`). */
const PASS_CLEARS = 2.5;

const VERT = /* glsl */ `
in vec4 aBirth;
in vec4 aMotion;
in vec4 aShape;
in vec4 aSize;
in vec4 aOffset;
in vec4 aTimes;
in vec4 aAxis;
in vec4 aLift;
uniform float uMinute;
uniform vec2 uCarry;
uniform float uPass;
uniform float uTime;
uniform vec3 uSun;
out vec3 vP;
flat out vec4 vA;
flat out vec4 vB;
flat out vec4 vC;
flat out vec4 vD;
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
  // It rises (a lone gun's billow over her side), hangs there, and only
  // then settles, about the time aLift.y.
  float rise = aMotion.w * (1.0 - exp(-age / aTimes.z)) -
    aLift.x * smoothstep(0.3 * aLift.y, 1.7 * aLift.y, age);
  // Its end: over the last third of its life it sinks a little and tears.
  float end = 1.0 - smoothstep(life * 0.66, life, age);
  // A mass marked to clear away as the first broadside begins (kit.ts,
  // clearNear: its thin is 2 more) tears and is gone by uPass, as at its
  // life's end.
  float clears = step(1.5, aLift.z);
  end = min(end, 1.0 - clears * uPass);
  if (end <= 0.0) {
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    return;
  }
  float root = sqrt(age);
  float halfLen = aShape.x + (aShape.y - aShape.x) * grow + aShape.z * root;
  float halfH = (aSize.x + (aSize.y - aSize.x) * grow + 0.1 * aShape.z * root) *
    mix(0.7, 1.0, end);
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
  float lean = 0.4 * aAxis.z * (1.0 - exp(-age / 90.0)) * q;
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
  // Well clear of the water (a billow risen over her side) it is ragged
  // beneath all round; low over it, its foot is lifted and torn.
  float air = smoothstep(3.0, 6.0, c.y - halfH);
  vC = vec4(mix(0.28, 0.85, toward), dot(R.xz, sunH),
    0.08 + 0.42 * fract(aOffset.w * 7.31), air);
  vD = vec4(1.0 - end, 1.0 - toward, seen / (2.2 * halfH), aLift.z - 2.0 * clears);
}
`;

const FRAG = /* glsl */ `
${PAINT_GLSL}
in vec3 vP;
flat in vec4 vA;
flat in vec4 vB;
flat in vec4 vC;
flat in vec4 vD;
out vec4 outColour;

float hash1(float n) {
  n = fract(n * 0.1031);
  n *= n + 33.33;
  n *= n + n;
  return fract(n);
}

// A coordinate along the mass whose unit cells differ in width some three
// times over, from mass to mass by its seed.
float warp(float u, float s) {
  return u + 0.42 * sin(0.6 * u + s) + 0.18 * sin(1.43 * u + 2.7 * s);
}

// A row of billows along w, one a unit cell, none like the next (the owner's
// remark of part 2c: rows of the same half-round arcs read as the sky's
// clouds): each head its own height, the place of its crown and its form,
// from round to peaked; a cusp between two. The head's height, 0 at the
// cusps, at most 1; r, the cell's own draw; side, where in its head the
// point stands (−1 at its left cusp, 0 at its crown, 1 at its right cusp).
// One draw a cell, its crown's place and its form taken from it.
float headsS(float w, float salt, out float r, out float side) {
  float id = floor(w);
  float f = w - id;
  r = hash1(id * 7.13 + salt);
  float a = 0.28 + 0.46 * fract(r * 7.37);
  float e = mix(0.45, 0.7, fract(r * 13.71));
  side = f < a ? f / a - 1.0 : (f - a) / (1.0 - a);
  float x = f < a ? f / a : (1.0 - f) / (1.0 - a);
  return pow(max(x * (2.0 - x), 0.0), e) * (0.25 + 0.75 * r);
}
float heads(float w, float salt, out float r) {
  float side;
  return headsS(w, salt, r, side);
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
  // A billow of the first broadside (smokePlan.ts, BILLOW): a mass drawn
  // with fewer rows of heads. (By the mass: the same over all its pixels.)
  bool plain = kind > 2.5;
  float seed = vA.w;
  // Up the mass (0 its foot, 1 its top), along it (−1 its upwind end, 1
  // its downwind end; the top carried on by the lean) and across it.
  float yn = vP.y * vA.z;
  float ts = vP.x * vA.x - vB.x * yn;
  // Its two ends billow too, a few unequal lobes one over another (a plain
  // rounded end reads as a pillow).
  float re;
  float lobe = heads(warp(2.6 * yn + 17.0, seed * 6.1), seed * 97.0, re);
  float te = ts * (1.0 + 0.2 * (0.4 - lobe) * (1.0 - jetK));
  float inside = 1.0 - te * te;
  if (inside <= 0.0) discard;
  float q = vA.y;
  float xl = q < 0.0 ? -te : te;
  // A billow is about as broad as the mass is high, from wherever it is
  // seen; but a mass that draws out downwind draws its billows out with
  // it (a long one is not a row of many).
  float u = ts * min(vD.z, 1.2 + 1.3 * fract(seed * 5.13)) * (1.0 + 0.35 * vC.w);
  // Its height along it: a low tail upwind rising to its head, which
  // falls steeply at the downwind end. A jet is a cone widening from the
  // muzzle to a round head.
  float peak = vC.z;
  float up = clamp((xl + 1.0) / (peak + 1.0), 0.0, 1.0);
  float down = (xl - peak) / (1.0 - peak);
  float along = xl < peak
    ? pow(up, mix(0.28, 0.6, vB.y))
    : sqrt(max(0.0, 1.0 - down * down));
  float nose = max(0.0, (xl - 0.45) / 0.55);
  float cone = mix(0.1, 1.0, pow(smoothstep(-1.0, 0.45, xl), 1.25)) *
    sqrt(max(0.0, 1.0 - nose * nose)) * smoothstep(-1.0, -0.96, xl);
  // Seen from its end it is a plain mound; from its side, its own form.
  float env = mix(sqrt(inside), mix(along, cone, jetK), abs(q));
  // Its billows: large heads of unequal breadth, height and form; on some
  // stretches a row of small ones on them; the cusps between them now
  // shallow, now deep, and here and there down nearly to the foot, where
  // the mass parts.
  float r1;
  float w1 = warp(1.35 * u, seed) + seed * 3.1;
  float sideB;
  float big = headsS(w1, seed * 13.0, r1, sideB);
  float r2;
  float small = 0.0;
  if (!plain) small = heads(warp(2.4 * u + 5.0, seed * 1.9), seed * 29.0, r2);
  float some = smoothstep(0.45, 0.8, 0.5 + 0.5 * sin(0.9 * u + seed * 4.3));
  float parts = smoothstep(0.74, 0.96, 0.5 + 0.5 * sin(0.41 * u + 5.7 * seed));
  float notch = mix(0.55 + 0.17 * sin(0.33 * u + 2.1 * seed), 0.74, vC.w) *
    (1.0 - 0.85 * parts * (1.0 - jetK));
  float crown = min(1.0, big + 0.26 * small * some * min(1.0, 3.0 * big));
  float body = env * (notch + (1.0 - notch) * crown);
  // Torn: the tail, and the whole of it at its life's end, parts into
  // wisps at the cusps of a row of narrow teeth.
  float r3;
  float rag = 0.5;
  if (!plain) rag = heads(warp(3.2 * u + 11.0, seed * 2.7), seed * 47.0, r3);
  float torn = vB.y * 0.35 * (1.0 - smoothstep(-1.0, peak, xl)) * (1.0 - jetK) + vD.x * 0.85;
  // (And nothing thinner than a few hundredths of its height: a tail ends
  // in a point, never in a hair.)
  body -= torn * (1.0 - rag) + 0.04 * (1.0 - jetK);
  // Its foot: never a level line on the water (the owner's remark: ice lies
  // so). Low over the water it is lifted and ragged: arches through which
  // the water and the hulls show, tongues hanging between them. Risen clear
  // of the water, it is ragged beneath all round; a jet is round about the
  // gun's line.
  float inAir = max(jetK, vC.w);
  // (Each row worked out only for the masses that use it: the branches go
  // by the mass, so they are the same over every pixel of it.)
  float rf = 0.0;
  float arch = 0.0;
  if (inAir < 1.0) arch = heads(warp(0.95 * u + 2.0, seed * 2.3), seed * 37.0, rf);
  float lift = 0.1 + 0.22 * fract(seed * 3.71);
  float r4;
  float lump = 0.5;
  if (!plain) lump = heads(warp(1.8 * u + 7.0, seed * 3.3), seed * 53.0, r4);
  // Beneath, a risen mass has a ragged line of its own, not its top's
  // mirror (a level or a mirrored underside reads as a cloud).
  float rb;
  float under = 0.0;
  if (inAir > 0.0) under = heads(warp(1.5 * u + 13.0, seed * 3.9), seed * 83.0, rb);
  float below = env * (0.2 + 0.8 * min(1.0, under + 0.3 * lump)) -
    0.6 * torn * (1.0 - rag) - 0.1 * env * (1.0 - lump);
  float top = mix(body, 0.5 + 0.5 * body, inAir);
  // (Its tongues end at heights of their own, not in a row of points.)
  float reach = 0.5 + 0.5 * sin(0.7 * u + seed * 3.3);
  float bot = mix(lift * (0.12 + 0.7 * reach * reach + 1.5 * arch * (0.4 + 0.6 * rf)),
    0.5 - 0.5 * mix(below, body, jetK), inAir);
  float d = max(yn - top, bot - yn);
  float px = fwidth(yn);
  float cover = clamp(0.5 - d / clamp(fwidth(d), 1e-5, 4.0 * px), 0.0, 1.0);
  if (cover <= 0.0) discard;
  // The tones, flat, their edges crisp. Two rolls of smoke, one before the
  // other: the nearer one lower, its own crest catching the sun; over the
  // crest a half tone under the far roll's heads; the foot in shade. The
  // lit caps are deeper on each billow's sunward flank.
  float lit = vC.x;
  float thick = max(top - bot, 1e-3);
  // The tones' lines are drawn on the mass's smooth levels, each broken by
  // a row of its own, not laid parallel to its outline (crescents under
  // every head read as petals and as the crests of waves).
  float refTop = mix(env, 0.5 + 0.5 * env, inAir);
  // (Risen clear of the water, its shade follows its own ragged underside:
  // a level grey base is a cloud's.)
  float refBot = mix(lift * 0.6, bot, inAir);
  float refH = max(refTop - refBot, 1e-3);
  float rs;
  float bs = 0.4;
  if (!plain) bs = heads(warp(1.1 * u + 21.0, seed * 7.7) + 0.12 * vC.y, seed * 89.0, rs);
  float r5;
  float sideR;
  float roll = headsS(warp(1.2 * u + 3.3, seed * 4.1), seed * 61.0, r5, sideR);
  float fold = refBot + mix(refH * (0.3 + 0.32 * roll), thick * (0.16 + 0.2 * roll), inAir);
  float inNear = (yn - refBot) / max(fold - refBot, 1e-3);
  // The sun's white on each head: on its crown, and down the flank that
  // is turned to the sun, deeper the more the eye has the sun behind it;
  // the flank turned away, and what lies under the heads, grey. (A band of
  // white along the whole top read as snow on grey hills.)
  float spanF = max(top - fold, 1e-3);
  float depthF = (top - yn) / spanF;
  float litF = sideB * vC.y * 0.7 + lit * 0.72 - depthF * 1.6 + 0.2 * (bs - 0.4);
  float toneFar = 1.0 + cut(0.0, litF, 4.5 * px / spanF);
  // The nearer roll: its foot in shade, its flank a half tone, its crest
  // in the sun (against the sun the shade climbs it).
  float shadeTop = mix(0.72, 0.4, lit) + 0.25 * bs;
  float halfTop = mix(1.25, 0.72, lit) + 0.25 * lump;
  float mostNear = 3.0 * px / max(fold - refBot, 1e-3);
  // Its crest's light, as the far roll's, on the sunward flank of its own
  // heads.
  float depthN = (fold - yn) / max(fold - refBot, 1e-3);
  float litN = sideR * vC.y * 0.7 + lit * 0.7 - depthN * 2.2 + 0.25 * (lump - 0.5);
  float toneNear = cut(shadeTop, inNear, mostNear) +
    max(cut(halfTop, inNear, mostNear), cut(0.0, litN, 4.5 * px / max(fold - refBot, 1e-3)));
  float tone = mix(toneNear, toneFar, cut(fold, yn, 3.0 * px));
  // Depth 1: in the light or out of it.
  tone = mix(2.0 * step(1.0, tone), tone, rich);
  // Its colours (the owner's remark of part 2c, by the research): the top
  // in the sun white, within it and beneath a grey; no cream and no brown.
  // A cloud of the sky has a blue-grey shade; the smoke's is grey.
  float dense = vB.z;
  vec3 light = mix(vec3(0.975, 0.972, 0.962), vec3(0.945, 0.94, 0.93), dense);
  vec3 halfTone = mix(vec3(0.835, 0.835, 0.828), vec3(0.72, 0.72, 0.713), dense);
  vec3 shade = mix(vec3(0.68, 0.68, 0.674), vec3(0.53, 0.53, 0.526), dense);
  // Far off against the sun the light comes through it: its shade a pale
  // grey.
  float through = vD.y * (1.0 - 0.6 * dense) * smoothstep(250.0, 1100.0, vP.z);
  halfTone = mix(halfTone, vec3(0.85, 0.85, 0.845), through);
  shade = mix(shade, vec3(0.75, 0.75, 0.745), through);
  vec3 c = mix(shade, halfTone, clamp(tone, 0.0, 1.0));
  c = mix(c, light, clamp(tone - 1.0, 0.0, 1.0));
  // Its thin places half seen through (the owner's choice of 5 December
  // 2026, part 2d's variant b: through them the hulls and the sails show,
  // which is what tells the smoke from the sky's clouds), in layers with crisp
  // edges: a band over its ragged foot and along its torn tail through
  // which what stands behind shows at half, a band over that at three
  // quarters, and the whole of it at half before it tears at its life's
  // end. By the samples' coverage: no blending, nothing to sort, the depth
  // right in every sample (a mast behind a thin place is muted, a mast
  // before it is not).
  float tb = vD.w * (1.0 - jetK);
  float alpha = 1.0;
  // (Its rate across a pixel outside the branch: no derivative in it.)
  float above = (yn - bot) / thick;
  float wA = clamp(fwidth(above), 1e-5, 3.0 * px / thick);
  if (tb > 0.0) {
    float r6;
    float veil = heads(warp(1.6 * u + 9.0, seed * 5.1), seed * 71.0, r6);
    float tail = 1.0 - smoothstep(-1.0, peak, xl);
    float band1 = 0.14 + 0.24 * veil + 0.35 * tail * (1.0 - inAir);
    float band2 = band1 + 0.14 + 0.12 * r6;
    alpha = 1.0 - tb * (0.25 * (1.0 - smoothstep(band2 - wA, band2 + wA, above)) +
      0.25 * (1.0 - smoothstep(band1 - wA, band1 + wA, above)));
    alpha = min(alpha, 1.0 - tb * 0.5 * step(0.3, vD.x));
  }
  outColour = vec4(toSrgb(aerial(toLinear(c), vP.z)), cover * alpha);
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

  /** `plan`: the schedule's own unless a lab's sample gives one with its masses added (session 97). */
  constructor(
    readonly context: FireContext,
    plan: SmokePlan = buildSmokePlan(),
  ) {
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
      "aLift",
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
        uPass: { value: 0 },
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
    // The pass's first two and a half seconds: what hung about the gap
    // clears away while the eye still stands off, where the end frame
    // has it (the eye is close under the Redoutable's stern three seconds
    // in, and a mass tearing there read as panes of glass: the owner's
    // correction 1).
    const pass = Math.min(
      1,
      Math.max(0, ((minute - LAST_MINUTE) * 60) / PASS_CLEARS),
    );
    u.uPass.value = pass * pass * (3 - 2 * pass);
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
