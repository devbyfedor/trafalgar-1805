import {
  BufferAttribute,
  BufferGeometry,
  GLSL3,
  Mesh,
  type Object3D,
  type PerspectiveCamera,
  ShaderMaterial,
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
 *   toward the horizon and gone before the pixels cannot hold them;
 * - the ship's marks (`setShip`): the lighter line where her hull meets
 *   the water, her wake, her shadow; and toward the sun a faint sheen and
 *   a sparkle on the near water.
 *
 * Depth 1, "as scene 1": a few flat bands and the crest lines, no air.
 * Depth 2, "richer": twice the bands, the swell's sunlit backs and shaded
 * faces a step each way in long stripes, her shadow, and the air:
 * everything goes to the haze far off.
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
// (x, y: how much of the pixel each covers). "psi" is the crests' phase; a
// line is as wide as "metres" of water, within a brush's limits, thinner
// where the crest stands low, as scene 1 draws it, and laid in long
// strokes along the crest that taper to nothing ("along": the strokes'
// rate, rad/m; "gate": how much of a crest is left bare), each crest's in
// its own places.
vec2 crestLines(float psi, float h, vec2 run, float amp, float metres,
    float along, vec2 gate, float foot, vec2 p, vec3 toCam, float px) {
  float turn = max(length(vec2(dFdx(psi), dFdy(psi))), 1e-9);
  float d = cos(psi) / turn;
  float n = floor(psi / 6.2831853 + 0.25);
  float s = dot(p, vec2(-run.y, run.x)) * along;
  float stroke = 0.5 + 0.5 * sin(s + n * 2.399 + 1.3 * sin(s * 0.37 + n * 1.7));
  float body = smoothstep(gate.x, gate.y, stroke);
  float lift = clamp(h / (0.75 * amp), 0.0, 1.0);
  float swell = 0.5 + 0.5 * sin(s * 2.7 + n * 4.1 + 1.1 * sin(s * 1.3 + n));
  float hw = clamp(0.5 * metres / foot, 0.5 * px, 2.0 * px) * (0.3 + 0.7 * lift)
    * (0.4 + 0.6 * swell) * body;
  float on = smoothstep(0.2, 0.6, sin(psi)) * smoothstep(0.0, 0.35 * px, hw);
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
  // in long stripes along the crests.
  float tilt = -cos(cA) * clamp(dot(runA, sunward) * 4.0, -1.0, 1.0);
  float lit = edge(0.4, tilt) + edge(-0.4, tilt) - 1.0;
  c *= 1.0 + rich * 0.085 * lit * seenA;

  // The crests' lines: the swell's long backs only.
  vec2 lA = crestLines(cA, hA, runA, ${f(A.amp)}, 6.0, ${f(A.k / 3.1)},
    vec2(0.04, 0.4), footA, p, toCam, px) * seenA
    * (1.0 - 0.6 * smoothstep(500.0, 3000.0, dist))
    // Seen end on, a far crest's least bend is drawn out into a hook: the
    // line goes before that.
    * (1.0 - smoothstep(28.0, 70.0,
      abs(dot(vec2(-runA.y, runA.x), normalize(V.xz))) / down));
  vec3 light = toLinear(vec3(0.84, 0.92, 0.95));
  c = mix(c, mix(c, light, 0.12), edgeInner * 0.55);
  c = mix(c, mix(c, light, 0.27), edgeCrest * 0.75);
  c = mix(c, mix(c, light, 0.15), lA.y * 0.55);
  c = mix(c, mix(c, light, 0.34), lA.x * 0.75);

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
  float tongue = (1.0 - edge(0.0, abs(own.y) - tongueHalf)) * wake;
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
