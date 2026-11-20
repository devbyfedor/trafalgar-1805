import {
  BufferAttribute,
  DoubleSide,
  DynamicDrawUsage,
  GLSL3,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  Mesh,
  RawShaderMaterial,
  Sphere,
  Vector2,
  Vector3,
} from "three";
import type { ChartLayer, FrameInfo, Glyphs } from "@/components/chart";
import { FLEETS_LENGTH } from "../../handoff";
import { fleetsClock } from "../beats";
import type { ShipSprites } from "../sprites/ShipSprites";

/**
 * The morning's signals as hoists at the flagships' main trucks, at their
 * hours on the story's clock (docs/history-notes.md, "The morning's
 * signals"; docs/decisions.md, "Scene 3, A4 part 2", "The signals").
 *
 * - **Nelson's four opening hoists on the Victory**, in the logs' order:
 *   No. 72 (form the order of sailing in two columns), 7 over 2; No. 76 with
 *   ENE (bear up and sail large), 7 over 6 with the north-east quarter flag
 *   and a white pendant under it; No. 13 (prepare for battle), 1 over 3; No.
 *   76 with East, 7 over 6 with a red pendant over the south-east quarter
 *   flag. The numerals are those in use from 1804 (Perrin's plate), the
 *   compass flags the 1796 book's.
 * - **Repeated by the Euryalus and the Naiad**, each a little after the
 *   flagship (both are in the logs as repeating her hoists).
 * - **Villeneuve's signal to wear together on the Bucentaure**, from 8.00
 *   until its execution at 8.15. The allied flags' designs were not found:
 *   three plain dabs in the plates' tints, as scene 2 draws No. 370.
 *
 * A hoist stands at her main truck wherever she shows: on her drawing in
 * the low views (the truck's own place, by the chart's camera, at the
 * drawing's place and scale as the drawings' layer shows it), on her glyph
 * from higher up. Each flag a dab of watercolour edged in ink, as scene 2's
 * (fx/Hoists.ts), here with its design. A hoist goes up and comes down over
 * a short stretch of the scroll, never in a frame; one scroll position,
 * one frame. One draw call, the mesh named "morning-signals".
 *
 * Licences, stated in decisions.md: the hoists' minutes within the logs'
 * ranges; the compass flag under its number on the same halyard (where it
 * flew is not recorded); the flags a little larger than life on a small
 * ship, as the plates draw a signal; turned toward the eye by at least
 * four fifths of their fly (from astern a flag streaming down the wind is seen edge
 * on).
 */

/** A flag of a hoist: the numerals 1, 2, 3, 6 and 7; the NE and SE quarter flags; a white and a red pendant; plain dabs. */
type Flag =
  | "n1"
  | "n2"
  | "n3"
  | "n6"
  | "n7"
  | "ne"
  | "se"
  | "pendant-white"
  | "pendant-red"
  | "red"
  | "white"
  | "blue"
  | "yellow";

const KINDS: Record<Flag, number> = {
  n1: 0,
  n2: 1,
  n3: 2,
  n6: 3,
  n7: 4,
  ne: 5,
  se: 6,
  "pendant-white": 7,
  "pendant-red": 8,
  red: 9,
  white: 10,
  blue: 11,
  yellow: 12,
};

interface Signal {
  /** The ship's id (the roster's). */
  ship: string;
  /** Up at, and hauled down at, fleet time, hours. */
  from: number;
  to: number;
  flags: readonly Flag[];
}

const NO_72: readonly Flag[] = ["n7", "n2"];
const NO_76_ENE: readonly Flag[] = ["n7", "n6", "ne", "pendant-white"];
const NO_13: readonly Flag[] = ["n1", "n3"];
const NO_76_EAST: readonly Flag[] = ["n7", "n6", "pendant-red", "se"];
/** The allied signal to wear: its flags not found (a licence: three dabs). */
const WEAR: readonly Flag[] = ["white", "blue", "red"];

const h = (hour: number, minute: number): number => hour + minute / 60;

/** Nelson's four, each flying until the next is made. */
const NELSON: readonly (readonly [number, number, readonly Flag[]])[] = [
  [h(6, 2), h(6, 9), NO_72],
  [h(6, 11), h(6, 19), NO_76_ENE],
  [h(6, 22), h(6, 39), NO_13],
  [h(6, 42), h(7, 0), NO_76_EAST],
];
/** A repeater shows a hoist this long after the flagship, hours. */
const REPEAT_LAG = 1.5 / 60;

export const SIGNALS: readonly Signal[] = [
  ...NELSON.map(([from, to, flags]) => ({ ship: "victory", from, to, flags })),
  ...["euryalus", "naiad"].flatMap((ship) =>
    NELSON.map(([from, to, flags]) => ({
      ship,
      from: from + REPEAT_LAG,
      to: to + REPEAT_LAG / 2,
      flags,
    })),
  ),
  { ship: "bucentaure", from: h(8, 0), to: h(8, 15), flags: WEAR },
];

/** A hoist goes up, and comes down, over this much scroll, screens (about 65 px on the owner's screen, as scene 2's). */
const RUN_SCREENS = 0.09;
/** A hoist shows as her main truck stands this tall on screen, CSS px (gone below the first, whole from the second). */
const SHOW_PX: readonly [number, number] = [7, 10];
/** A flag's hoist against her truck's height on screen; its least hoist, CSS px; its fly against its hoist. */
const FLAG_HOIST = 0.07;
const FLAG_LEAST_PX = 2.2;
const FLAG_FLY = 1.5;
/** The gap between two flags of a hoist, times the hoist. */
const FLAG_GAP = 0.3;
/** The least of its fly a flag shows, however the wind lies to the eye. */
const FLY_LEAST = 0.8;
/** Scene 2's glyph cell: its waterline over the cell's foot, in cell heights (glyphs/atlas.ts, FOOT). */
const GLYPH_FOOT = 1 / 12;
const MAX_FLAGS = 48;

/** The plates' muted tints (fx/Hoists.ts, TINTS): red, white, blue, yellow. */
const TINTS = [0xb24a3c, 0xeee5d0, 0x3f5d8c, 0xd5ad4e];

const VERTEX = /* glsl */ `
precision highp float;
in vec2 position;
// The flag's top at the halyard (device px from the top left), its hoist and
// its fly (negative: streaming to the left).
in vec4 iAt;
// Kind and opacity.
in vec2 iFlag;
uniform vec2 uViewport;
out vec2 vP;
flat out vec2 vSize;
flat out vec2 vFlag;
void main() {
  vec2 size = vec2(abs(iAt.w), iAt.z);
  // A margin for the edge's coverage and the fly's droop.
  vec2 local = position * (size + vec2(2.0, 2.0 + 0.2 * size.y)) - 1.0;
  vec2 px = iAt.xy + vec2(local.x * sign(iAt.w), local.y);
  vP = local;
  vSize = size;
  vFlag = iFlag;
  gl_Position = vec4(px.x / uViewport.x * 2.0 - 1.0, 1.0 - px.y / uViewport.y * 2.0, 0.0, 1.0);
}
`;

const FRAGMENT = /* glsl */ `
precision highp float;
uniform vec3 uTints[4];
uniform vec3 uInk;
uniform float uDpr;
in vec2 vP;
flat in vec2 vSize;
flat in vec2 vFlag;
out vec4 fragColor;

void main() {
  int k = int(vFlag.x + 0.5);
  float u = vP.x / vSize.x;
  // The fly droops a little in the light airs.
  float y = vP.y - 0.18 * vSize.y * clamp(u, 0.0, 1.0) * clamp(u, 0.0, 1.0);
  float v = y / vSize.y;
  // The cloth: a flag's rectangle, or a pendant tapering to its fly.
  float hh = 0.5 * vSize.y * ((k == 7 || k == 8) ? max(0.12, 1.0 - 0.88 * u) : 1.0);
  float dy = abs(y - 0.5 * vSize.y) - hh;
  float dx = max(-vP.x, vP.x - vSize.x);
  float d = max(dx, dy);
  float cover = clamp(0.5 - d, 0.0, 1.0);
  if (cover < 0.004) discard;
  vec3 red = uTints[0];
  vec3 white = uTints[1];
  vec3 blue = uTints[2];
  vec3 yellow = uTints[3];
  vec3 c = white;
  if (k == 0) c = (abs(u - 0.5) < 0.11 || abs(v - 0.5) < 0.15) ? blue : white;
  else if (k == 1) c = (abs(u - 0.5) < 0.24 && abs(v - 0.5) < 0.24) ? white : blue;
  else if (k == 2) c = min(abs(u - v), abs(u + v - 1.0)) < 0.14 ? yellow : blue;
  else if (k == 3) c = v < 0.3333 ? blue : (v < 0.6667 ? white : red);
  else if (k == 4) c = (u < 0.3333 || u > 0.6667) ? blue : white;
  else if (k == 5) c = v < 0.5 ? red : white;
  else if (k == 6) c = v < 0.5 ? blue : yellow;
  else if (k == 7) c = white;
  else if (k == 8) c = red;
  else if (k == 9) c = red;
  else if (k == 10) c = white;
  else if (k == 11) c = blue;
  else c = yellow;
  // Edged in ink, a device pixel wide, on a flag large enough to carry it.
  float edge = clamp(1.0 + d / (0.9 * uDpr), 0.0, 1.0) * smoothstep(3.0, 7.0, vSize.y / uDpr);
  c = mix(c, uInk, 0.55 * edge);
  float a = cover * vFlag.y;
  if (a < 0.004) discard;
  fragColor = vec4(c * a, a);
}
`;

const smooth = (e0: number, e1: number, x: number): number => {
  const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
};

/** The first screen of the scroll at which the clock reads an hour. */
function screenOf(hour: number): number {
  let lo = 0;
  let hi = FLEETS_LENGTH;
  for (let k = 0; k < 40; k++) {
    const mid = (lo + hi) / 2;
    if (fleetsClock(mid) < hour) lo = mid;
    else hi = mid;
  }
  return hi;
}

/** A ship as the layer reads her each frame (the host's own records, moved by it). */
export interface SignalShip {
  id: string;
  /** World km. */
  x: number;
  y: number;
  /** Degrees from north. */
  heading: number;
}

interface Hoist {
  ship: number;
  kinds: number[];
  /** Up between these screens, down between those. */
  up: number;
  down: number;
}

export class MorningSignals implements ChartLayer {
  readonly mesh: Mesh<InstancedBufferGeometry, RawShaderMaterial>;
  /** The scroll's screen and the way the wind blows to (degrees): the host's, each frame. */
  screens = 0;
  windTo = 100;
  /** Flags drawn this frame, and each one's box for the checks: x0, y0, x1, y1 (CSS px), opacity, ship, kind. */
  count = 0;
  readonly rows: Float32Array;

  private readonly hoists: Hoist[] = [];
  private readonly aAt: Float32Array;
  private readonly aFlag: Float32Array;
  private readonly attrs: InstancedBufferAttribute[];
  private readonly tints = TINTS.map(() => new Vector3());
  private readonly ink = new Vector3();
  private readonly v = new Vector3();

  /**
   * `ships` in the host's order; `marks[i]` her mark among `glyphs` (or
   * -1); `truck[i]` her main truck's height above the water, m, `mast[i]`
   * how far ahead of her middle her main mast stands, m, and `top[i]` her
   * glyph's ink top over its waterline, in cell heights; `mPerKm` real
   * metres a world km at the fleets' latitude. Its update must come after
   * the drawings' layer's.
   */
  constructor(
    private readonly ships: readonly SignalShip[],
    private readonly marks: Int32Array,
    private readonly truck: Float32Array,
    private readonly mast: Float32Array,
    private readonly top: Float32Array,
    private readonly sprites: ShipSprites,
    private readonly glyphs: Glyphs,
    private readonly mPerKm: number,
  ) {
    for (const s of SIGNALS) {
      const ship = ships.findIndex((sh) => sh.id === s.ship);
      if (ship < 0) throw new Error(`the morning's signals: no ship ${s.ship}`);
      this.hoists.push({
        ship,
        kinds: s.flags.map((f) => KINDS[f]),
        up: screenOf(s.from),
        down: screenOf(s.to),
      });
    }
    const g = new InstancedBufferGeometry();
    g.setAttribute(
      "position",
      new BufferAttribute(new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), 2),
    );
    g.setIndex([0, 2, 1, 1, 2, 3]);
    this.aAt = new Float32Array(MAX_FLAGS * 4);
    this.aFlag = new Float32Array(MAX_FLAGS * 2);
    this.rows = new Float32Array(MAX_FLAGS * 7);
    this.attrs = [
      new InstancedBufferAttribute(this.aAt, 4),
      new InstancedBufferAttribute(this.aFlag, 2),
    ];
    for (const a of this.attrs) a.setUsage(DynamicDrawUsage);
    g.setAttribute("iAt", this.attrs[0]);
    g.setAttribute("iFlag", this.attrs[1]);
    g.instanceCount = 0;
    // Placed in screen space by its own vertex shader: never culled, never measured.
    g.boundingSphere = new Sphere(new Vector3(), Number.POSITIVE_INFINITY);
    this.mesh = new Mesh(
      g,
      new RawShaderMaterial({
        glslVersion: GLSL3,
        vertexShader: VERTEX,
        fragmentShader: FRAGMENT,
        transparent: true,
        premultipliedAlpha: true,
        depthTest: false,
        depthWrite: false,
        // A flag streaming to the left is its quad mirrored.
        side: DoubleSide,
        uniforms: {
          uViewport: { value: new Vector2(1, 1) },
          uTints: { value: this.tints },
          uInk: { value: this.ink },
          uDpr: { value: 1 },
        },
      }),
    );
    this.mesh.name = "morning-signals";
    this.mesh.frustumCulled = false;
    // Over the ships' drawings (25.5), as scene 2's hoists are over its ships (26).
    this.mesh.renderOrder = 26;
    this.mesh.visible = false;
  }

  /** The hoists' stretches of the scroll, screens: [ship, up, down] (checks). */
  spans(): [string, number, number][] {
    return this.hoists.map((hst) => [
      this.ships[hst.ship].id,
      hst.up,
      hst.down,
    ]);
  }

  update(frame: FrameInfo): void {
    const s = this.screens;
    const dpr = frame.dpr;
    const camera = frame.camera;
    const sprites = this.sprites;
    const d = this.glyphs.drawn;
    const veil = this.glyphs.veil;
    const day = 1 - smooth(0.5, 0.95, frame.light.night);
    const w = camera.matrixWorld.elements;
    const across = Math.hypot(w[0], w[1]) || 1;
    const wind = (this.windTo * Math.PI) / 180;
    // The wind's way across the screen: the flags stream to that side.
    const lee = (Math.sin(wind) * w[0] + Math.cos(wind) * w[1]) / across;
    const fly =
      (lee < 0 ? -1 : 1) * Math.max(FLY_LEAST, Math.min(1, Math.abs(lee)));
    let k = 0;
    for (let n = 0; n < this.hoists.length; n++) {
      const hst = this.hoists[n];
      const up =
        smooth(hst.up, hst.up + RUN_SCREENS, s) *
        (1 - smooth(hst.down, hst.down + RUN_SCREENS, s)) *
        day;
      if (up <= 0.004) continue;
      const i = hst.ship;
      const sh = this.ships[i];
      // Her main truck on screen, device px from the top left, her height
      // there and how far she shows.
      let tx = 0;
      let ty = 0;
      let tall = 0;
      let shown = 0;
      const drawing = sprites.drawnAlpha[i] * sprites.hazeAlpha[i];
      if (
        drawing > 0.02 &&
        sprites.dispTruck[i] > 0 &&
        sprites.truckPx[i] > 0
      ) {
        // On her drawing: the truck's own place by the chart's camera, at
        // the place and scale her drawing shows at.
        const a = (sh.heading * Math.PI) / 180;
        const along = this.mast[i] / this.mPerKm;
        const p = this.v
          .set(
            sh.x + Math.sin(a) * along,
            sh.y + Math.cos(a) * along,
            this.truck[i] / this.mPerKm,
          )
          .project(camera);
        if (p.z > 1) continue;
        const px = ((p.x + 1) / 2) * frame.width;
        const py = ((1 - p.y) / 2) * frame.height;
        const r = sprites.dispTruck[i] / sprites.truckPx[i];
        tx = sprites.dispX[i] + (px - sprites.ownX[i]) * r;
        ty = sprites.dispY[i] + (py - sprites.ownY[i]) * r;
        tall = sprites.dispTruck[i];
        shown = drawing;
      } else {
        const m = this.marks[i];
        if (m < 0 || !(d.alpha[m] > 0.003) || !(d.height[m] > 0.5)) continue;
        const p = this.v.set(d.x[m], d.y[m], 0).project(camera);
        if (p.z > 1) continue;
        const gh = d.height[m];
        tall = this.top[i] * gh;
        tx = ((p.x + 1) / 2) * frame.width;
        ty = ((1 - p.y) / 2) * frame.height - GLYPH_FOOT * gh - tall;
        const dist = Math.hypot(
          d.x[m] - frame.eye.x,
          d.y[m] - frame.eye.y,
          frame.eye.z,
        );
        const hz = dist / frame.hazeVisibility;
        shown =
          Math.min(1, d.alpha[m]) * Math.exp(-hz * hz) * (veil ? veil[m] : 1);
      }
      const alpha =
        up * shown * smooth(SHOW_PX[0] * dpr, SHOW_PX[1] * dpr, tall);
      if (alpha <= 0.004) continue;
      const hoist = Math.max(FLAG_HOIST * tall, FLAG_LEAST_PX * dpr);
      const gap = FLAG_GAP * hoist;
      const flyPx = hoist * FLAG_FLY * fly;
      for (let f = 0; f < hst.kinds.length && k < MAX_FLAGS; f++) {
        const kind = hst.kinds[f];
        // A pendant is half a flag's hoist and longer in the fly.
        const pendant = kind === 7 || kind === 8;
        const fh = pendant ? 0.5 * hoist : hoist;
        const top = ty + f * (hoist + gap) + (pendant ? 0.25 * hoist : 0);
        const o = k * 4;
        this.aAt[o] = tx;
        this.aAt[o + 1] = top;
        this.aAt[o + 2] = fh;
        this.aAt[o + 3] = pendant ? flyPx * 1.5 : flyPx;
        this.aFlag[k * 2] = kind;
        this.aFlag[k * 2 + 1] = alpha;
        const r = k * 7;
        const x1 = tx + this.aAt[o + 3];
        this.rows[r] = Math.min(tx, x1) / dpr;
        this.rows[r + 1] = top / dpr;
        this.rows[r + 2] = Math.max(tx, x1) / dpr;
        this.rows[r + 3] = (top + fh) / dpr;
        this.rows[r + 4] = alpha;
        this.rows[r + 5] = i;
        this.rows[r + 6] = kind;
        k++;
      }
    }
    this.count = k;
    this.mesh.geometry.instanceCount = k;
    this.mesh.visible = k > 0;
    if (k === 0) return;
    const u = this.mesh.material.uniforms;
    (u.uViewport.value as Vector2).set(frame.width, frame.height);
    u.uDpr.value = dpr;
    // The tints in the day's light, a little of the sun's warmth on them
    // (as fx/Hoists.ts has them); the ink the chart's.
    const sun = frame.light.sunColor;
    for (let t = 0; t < TINTS.length; t++) {
      const hex = TINTS[t];
      this.tints[t].set(
        (((hex >> 16) & 255) / 255) * (0.85 + 0.15 * Math.min(1, sun.x)),
        (((hex >> 8) & 255) / 255) * (0.85 + 0.15 * Math.min(1, sun.y)),
        ((hex & 255) / 255) * (0.85 + 0.15 * Math.min(1, sun.z)),
      );
    }
    this.ink.copy(frame.light.ink);
    this.attrs[0].clearUpdateRanges();
    this.attrs[0].addUpdateRange(0, k * 4);
    this.attrs[0].needsUpdate = true;
    this.attrs[1].clearUpdateRanges();
    this.attrs[1].addUpdateRange(0, k * 2);
    this.attrs[1].needsUpdate = true;
  }

  dispose(): void {
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
  }
}
