import {
  Float32BufferAttribute,
  GLSL3,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  Mesh,
  NormalBlending,
  RawShaderMaterial,
  Vector3,
  type WebGLRenderer,
} from "three";
import type { ChartLayer, FrameInfo, Glyphs } from "@/components/chart";
import { CELLS, type Cell, SpriteAtlas } from "./atlas";
import {
  BEARING_STEP,
  BEARINGS,
  DEPRESSIONS,
  depressionBin,
  HEADING_STEP,
  headingBin,
  type KeyParts,
  lookRegistry,
  packKey,
  STATES,
  unpackKey,
} from "./keys";
import { PainterPool } from "./pool";
import type { SpriteState } from "./protocol";

/**
 * Scene 3's ships as engravings on the chart (A3 part 1; the way chosen in
 * docs/research/scene-03/sprites-method.md). Each ship is one quad facing
 * the eye, its anchor on her waterline amidships, sized by her real height
 * at her distance; its picture is mixed in the shader from up to four of
 * the painter's own drawings: the two bearings around the eye's (sixteen
 * around) and the two drawn sizes around her size on screen (48, 96, 192
 * device px for the main truck, 432 for the fly-to), mixed premultiplied,
 * so the sea never shows through a change. The drawings come from workers
 * (`pool.ts`) and go up into an array texture (`atlas.ts`) in a slice of
 * each frame; what the eye will need next is asked ahead by the page
 * (`prefetch`), at a lower priority than what it needs now.
 *
 * Scene 2's glyph carries a ship until her drawing is ready and she is
 * large enough: the drawing comes in over the glyph, then the glyph goes
 * out under it (`glyphAlpha`), so at no frame is neither there. A change of
 * the eye's depression step crosses the same way, the new over the old,
 * then the old out under the new.
 */

export interface SpriteShip {
  id: string;
  /** World km (Mercator; see geo/mercator.ts). */
  x: number;
  y: number;
  heading: number;
  /** Her size against her drawing's (the Thémis is 0.9 of the French type). */
  scale: number;
}

export interface SpriteOptions {
  state: SpriteState;
  /** 1 the finished print, 0 the engraving alone. */
  colour: number;
  /** Latitude of the ships, degrees: real metres per world km. */
  latitude: number;
  /** Atlas layers (16 MB each). */
  layers: number;
  workers: number;
  /** The main thread's slice for uploads, ms a frame. */
  uploadMs: number;
  /**
   * Her main truck's own height on screen, device px: from [0] her drawing
   * comes in over her glyph at the glyph's scale and place, and by [1] it
   * has grown to her own (the glyph gone out under it on the way).
   */
  handover: [number, number];
}

export const SPRITE_DEFAULTS: SpriteOptions = {
  state: "dawn",
  colour: 1,
  latitude: 36.2,
  layers: 6,
  workers: 2,
  uploadMs: 3,
  handover: [36, 58],
};

interface Sprite {
  key: number;
  cell: Cell | null;
  ready: boolean;
  w: number;
  h: number;
  ox: number;
  oy: number;
  k: number;
  used: number;
}

/** One ship's view, as numbers (no allocation). */
interface View {
  visible: boolean;
  /** Screen anchor, device px from the top left. */
  sx: number;
  sy: number;
  /** Device px a metre at her distance. */
  s: number;
  /** Her main truck's height on screen, device px. */
  truckPx: number;
  bearing: number;
  depression: number;
  dep: number;
  hdg: number;
  b0: number;
  b1: number;
  wb: number;
  c0: number;
  c1: number;
  wc: number;
  depth: number;
}

const newView = (): View => ({
  visible: false,
  sx: 0,
  sy: 0,
  s: 0,
  truckPx: 0,
  bearing: 0,
  depression: 0,
  dep: 0,
  hdg: 0,
  b0: 0,
  b1: 0,
  wb: 0,
  c0: 0,
  c1: 0,
  wc: 0,
  depth: 0,
});

export const MAX_SHIPS = 80;
const MAX_QUADS = MAX_SHIPS * 2 + 2;
const SIZE_PX = CELLS.map((c) => c.px);
const DEG = Math.PI / 180;
/** Scene 2's glyph cell (glyphs/atlas.ts, FOOT): its waterline over the cell's foot, in cell heights. */
const GLYPH_FOOT = 1 / 12;

const VERTEX = /* glsl */ `
precision highp float;
in vec2 position;
in vec4 aRect;
in vec2 aAnchor;
in vec4 aW;
in vec4 aR0; in vec4 aR1; in vec4 aR2; in vec4 aR3;
in vec4 aB0; in vec4 aB1; in vec4 aB2; in vec4 aB3;
in float aAlpha;
uniform vec2 uViewport;
out vec2 vOff;
flat out vec4 vW;
flat out vec4 vR0; flat out vec4 vR1; flat out vec4 vR2; flat out vec4 vR3;
flat out vec4 vB0; flat out vec4 vB1; flat out vec4 vB2; flat out vec4 vB3;
flat out float vAlpha;
void main() {
  vec2 px = mix(aRect.xy, aRect.zw, position);
  vOff = px - aAnchor;
  vW = aW; vR0 = aR0; vR1 = aR1; vR2 = aR2; vR3 = aR3;
  vB0 = aB0; vB1 = aB1; vB2 = aB2; vB3 = aB3;
  vAlpha = aAlpha;
  gl_Position = vec4(px.x / uViewport.x * 2.0 - 1.0, 1.0 - px.y / uViewport.y * 2.0, 0.0, 1.0);
}
`;

const FRAGMENT = /* glsl */ `
precision highp float;
precision highp sampler2DArray;
uniform sampler2DArray uAtlas;
uniform float uAtlasSize;
in vec2 vOff;
flat in vec4 vW;
flat in vec4 vR0; flat in vec4 vR1; flat in vec4 vR2; flat in vec4 vR3;
flat in vec4 vB0; flat in vec4 vB1; flat in vec4 vB2; flat in vec4 vB3;
flat in float vAlpha;
out vec4 outColor;
vec4 pick(vec4 r, vec4 b) {
  vec2 t = clamp(r.xy + vOff * r.z, b.xy + 0.5, b.zw - 0.5);
  return texture(uAtlas, vec3(t / uAtlasSize, r.w));
}
void main() {
  vec4 c = vec4(0.0);
  if (vW.x > 0.0) c += vW.x * pick(vR0, vB0);
  if (vW.y > 0.0) c += vW.y * pick(vR1, vB1);
  if (vW.z > 0.0) c += vW.z * pick(vR2, vB2);
  if (vW.w > 0.0) c += vW.w * pick(vR3, vB3);
  c *= vAlpha;
  if (c.a < 0.002) discard;
  outColor = c;
}
`;

const smooth = (e0: number, e1: number, x: number): number => {
  const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
};

export interface SpriteStats {
  ships: number;
  /** Ships whose drawing shows this frame (wholly or coming in). */
  shown: number;
  /** Ships large enough for a drawing that still show their glyph alone. */
  waiting: number;
  sprites: number;
  ready: number;
  queued: number;
  inFlight: number;
  drawn: number;
  failed: number;
  evicted: number;
  workMs: number;
  maxWorkMs: number;
  uploads: number;
  uploadMs: number;
  maxUploadMs: number;
  /** This frame's main-thread time in the layer (the views, the plan, the uploads), ms. */
  frameMs: number;
  /** This frame's upload time, ms. */
  frameUploadMs: number;
  atlasMB: number;
  cellsUsed: number[];
  /** Ships shown whose view has every drawing it wants ready. */
  complete: number;
}

export class ShipSprites implements ChartLayer {
  readonly mesh: Mesh;
  readonly atlas: SpriteAtlas;
  readonly pool: PainterPool;
  readonly options: SpriteOptions;
  /** Per ship: how far scene 2's glyph shows (0 to 1), for the glyph layer. */
  readonly glyphAlpha: Float32Array;
  /** Per ship: how far her drawing shows. */
  readonly drawAlpha: Float32Array;
  /** Per ship: her main truck's own height on screen this frame, device px. */
  readonly truckPx: Float32Array;
  /** Per ship, this frame: where her drawing stands (its anchor, device px from the top left) and how tall its main truck is drawn (device px); her own place on screen; 1 if her foot is in the frame. */
  readonly dispX: Float32Array;
  readonly dispY: Float32Array;
  readonly dispTruck: Float32Array;
  readonly ownX: Float32Array;
  readonly ownY: Float32Array;
  readonly inFrame: Uint8Array;
  /** Per ship: 1 if every drawing her view wants this frame is ready. */
  readonly complete: Uint8Array;
  readonly stats: SpriteStats;

  private ships: SpriteShip[] = [];
  private readonly lookOf: Int32Array;
  private readonly truckM: Float32Array;
  private readonly views: View[];
  private readonly scratch = newView();
  /** The depression step each ship's drawing shows, the one it leaves, and the crossing (0 to 2). */
  private readonly depShown: Int32Array;
  private readonly depOld: Int32Array;
  private readonly depFade: Float32Array;
  /** How far her handover from the glyph's scale to her own has gone, 0 to 1. */
  private readonly grow: Float32Array;
  /** The glyph's opacity handed to the glyph layer last frame. */
  private readonly glyphShown: Float32Array;
  /** Her glyph's ink top over its waterline, in cell heights (its type's, at its size). */
  private readonly topOf: Float32Array;
  private link: { glyphs: Glyphs; marks: Int32Array } | null = null;
  private readonly sprites = new Map<number, Sprite>();
  private readonly geometry: InstancedBufferGeometry;
  private readonly material: RawShaderMaterial;
  private readonly attrs: InstancedBufferAttribute[] = [];
  private readonly aRect: Float32Array;
  private readonly aAnchor: Float32Array;
  private readonly aW: Float32Array;
  private readonly aR: Float32Array[] = [];
  private readonly aB: Float32Array[] = [];
  private readonly aAlpha: Float32Array;
  private readonly order: number[] = [];
  private readonly byDepth = (p: number, q: number) =>
    this.views[q].depth - this.views[p].depth;
  private readonly w4 = new Float32Array(4);
  private readonly w4b = new Float32Array(4);
  private readonly refs: (Sprite | null)[] = [null, null, null, null];
  private readonly refsB: (Sprite | null)[] = [null, null, null, null];
  private readonly parts: KeyParts = {
    look: 0,
    state: 0,
    heading: 0,
    bearing: 0,
    depression: 0,
    size: 0,
    colour: 0,
  };
  private wasComplete = false;
  private readonly v3 = new Vector3();
  private readonly dir = new Vector3();
  private readonly stateIndex: number;
  private readonly mPerKm: number;
  private frameNo = 0;
  private lastTime = -1;
  private readyCount = 0;
  /** The last frame's drawing buffer, device px. */
  private width = 1;
  private height = 1;

  constructor(renderer: WebGLRenderer, options: Partial<SpriteOptions> = {}) {
    this.options = { ...SPRITE_DEFAULTS, ...options };
    this.stateIndex = STATES.indexOf(this.options.state);
    this.mPerKm = 1000 * Math.cos(this.options.latitude * DEG);
    this.atlas = new SpriteAtlas(renderer, this.options.layers);
    this.pool = new PainterPool(this.options.workers);
    this.glyphAlpha = new Float32Array(MAX_SHIPS).fill(1);
    this.drawAlpha = new Float32Array(MAX_SHIPS);
    this.truckPx = new Float32Array(MAX_SHIPS);
    this.dispX = new Float32Array(MAX_SHIPS);
    this.dispY = new Float32Array(MAX_SHIPS);
    this.dispTruck = new Float32Array(MAX_SHIPS);
    this.ownX = new Float32Array(MAX_SHIPS);
    this.ownY = new Float32Array(MAX_SHIPS);
    this.inFrame = new Uint8Array(MAX_SHIPS);
    this.complete = new Uint8Array(MAX_SHIPS);
    this.lookOf = new Int32Array(MAX_SHIPS);
    this.truckM = new Float32Array(MAX_SHIPS);
    this.depShown = new Int32Array(MAX_SHIPS).fill(-1);
    this.depOld = new Int32Array(MAX_SHIPS).fill(-1);
    this.depFade = new Float32Array(MAX_SHIPS).fill(2);
    this.grow = new Float32Array(MAX_SHIPS);
    this.glyphShown = new Float32Array(MAX_SHIPS).fill(1);
    this.topOf = new Float32Array(MAX_SHIPS);
    this.views = Array.from({ length: MAX_SHIPS }, newView);
    this.stats = {
      ships: 0,
      shown: 0,
      waiting: 0,
      sprites: 0,
      ready: 0,
      queued: 0,
      inFlight: 0,
      drawn: 0,
      failed: 0,
      evicted: 0,
      workMs: 0,
      maxWorkMs: 0,
      uploads: 0,
      uploadMs: 0,
      maxUploadMs: 0,
      frameMs: 0,
      frameUploadMs: 0,
      atlasMB: this.atlas.bytes / 1048576,
      cellsUsed: this.atlas.used,
      complete: 0,
    };

    const g = new InstancedBufferGeometry();
    g.setAttribute(
      "position",
      new Float32BufferAttribute([0, 0, 1, 0, 0, 1, 1, 1], 2),
    );
    g.setIndex([0, 2, 1, 1, 2, 3]);
    const attr = (name: string, size: number): Float32Array => {
      const array = new Float32Array(MAX_QUADS * size);
      const at = new InstancedBufferAttribute(array, size);
      at.setUsage(35048); // DYNAMIC_DRAW
      g.setAttribute(name, at);
      this.attrs.push(at);
      return array;
    };
    this.aRect = attr("aRect", 4);
    this.aAnchor = attr("aAnchor", 2);
    this.aW = attr("aW", 4);
    for (let i = 0; i < 4; i++) {
      this.aR.push(attr(`aR${i}`, 4));
      this.aB.push(attr(`aB${i}`, 4));
    }
    this.aAlpha = attr("aAlpha", 1);
    g.instanceCount = 0;
    this.geometry = g;
    this.material = new RawShaderMaterial({
      glslVersion: GLSL3,
      vertexShader: VERTEX,
      fragmentShader: FRAGMENT,
      uniforms: {
        uAtlas: { value: this.atlas.texture },
        uAtlasSize: { value: 2048 },
        uViewport: { value: [1, 1] },
      },
      transparent: true,
      depthTest: false,
      depthWrite: false,
      premultipliedAlpha: true,
      blending: NormalBlending,
    });
    this.mesh = new Mesh(g, this.material);
    this.mesh.name = "ship-sprites";
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 25.5;
  }

  get available(): boolean {
    return this.pool.available;
  }

  setShips(ships: SpriteShip[]): void {
    const reg = lookRegistry();
    this.ships = ships.slice(0, MAX_SHIPS);
    for (let i = 0; i < this.ships.length; i++) {
      const info = reg.byShip.get(this.ships[i].id);
      this.lookOf[i] = info ? info.index : -1;
      this.truckM[i] = (info?.truck ?? 50) * this.ships[i].scale;
    }
    this.stats.ships = this.ships.length;
  }

  /**
   * Scene 2's glyphs of these ships (`marks[i]` the mark of ship i, or -1;
   * `types[i]` its glyph type): each drawing comes in at its glyph's place
   * and scale (its waterline, and its trucks where the glyph's ink tops),
   * and its glyph's drawn alpha is multiplied by `glyphAlpha` each frame.
   * Its update must come after the glyph layout's and before the glyphs'
   * (`chart.add` order), so the glyph shows this frame what it decides.
   */
  linkGlyphs(
    glyphs: Glyphs,
    marks: Int32Array,
    types: readonly string[],
  ): void {
    this.link = { glyphs, marks };
    for (let i = 0; i < Math.min(MAX_SHIPS, types.length); i++)
      this.topOf[i] = glyphs.atlas.extents.get(types[i])?.top ?? 0.8;
  }

  /** Moves ship i (world km, heading degrees). */
  place(i: number, x: number, y: number, heading: number): void {
    const s = this.ships[i];
    s.x = x;
    s.y = y;
    s.heading = heading;
  }

  /**
   * The view of ship i from an eye (world km). With `frame`, projected by
   * its camera (screen position, depth along the view, culled); without, by
   * distance alone (a plan ahead).
   */
  private viewOf(
    i: number,
    eye: Vector3,
    pxPerRadian: number,
    frame: FrameInfo | null,
    out: View,
  ): View {
    const sh = this.ships[i];
    const dx = eye.x - sh.x;
    const dy = eye.y - sh.y;
    const dh = Math.hypot(dx, dy);
    const dist = Math.hypot(dh, eye.z);
    out.depression = Math.atan2(eye.z, dh) / DEG;
    const az = Math.atan2(dx, dy) / DEG;
    out.bearing = (((az - sh.heading) % 360) + 360) % 360;
    let depth = dist;
    out.visible = true;
    if (frame) {
      const v = this.v3
        .set(sh.x, sh.y, 0)
        .applyMatrix4(frame.camera.matrixWorldInverse);
      depth = -v.z;
      out.visible = depth > 0.001;
      if (out.visible) {
        const p = v.applyMatrix4(frame.camera.projectionMatrix);
        out.sx = ((p.x + 1) / 2) * frame.width;
        out.sy = ((1 - p.y) / 2) * frame.height;
        const m = 0.5 * frame.height;
        if (
          out.sx < -m ||
          out.sx > frame.width + m ||
          out.sy < -m ||
          out.sy > frame.height + 2 * m
        )
          out.visible = false;
      }
    }
    out.depth = depth;
    out.s = pxPerRadian / (depth * this.mPerKm);
    out.truckPx = this.truckM[i] * out.s;
    const b = out.bearing / BEARING_STEP;
    const b0 = Math.floor(b);
    out.b0 = b0 % BEARINGS;
    out.b1 = (b0 + 1) % BEARINGS;
    out.wb = b - b0;
    this.sizeView(out, out.truckPx);
    out.hdg = headingBin(sh.heading);
    out.dep = depressionBin(out.depression);
    return out;
  }

  private keyOf(
    i: number,
    hdg: number,
    bearing: number,
    dep: number,
    size: number,
  ): number {
    return packKey(
      this.lookOf[i],
      this.stateIndex,
      hdg,
      bearing,
      dep,
      size,
      this.options.colour >= 0.5 ? 1 : 0,
    );
  }

  /** Asks for a drawing unless it is ready; keeps it from eviction this frame. */
  private want(key: number, priority: number): void {
    let sp = this.sprites.get(key);
    if (!sp) {
      sp = {
        key,
        cell: null,
        ready: false,
        w: 0,
        h: 0,
        ox: 0,
        oy: 0,
        k: 0,
        used: this.frameNo,
      };
      this.sprites.set(key, sp);
    }
    sp.used = this.frameNo;
    if (sp.ready) return;
    if (this.pool.touch(key, priority, this.frameNo)) return;
    const p = unpackKey(key, this.parts);
    const look = lookRegistry().looks[p.look];
    if (!look) return;
    this.pool.ask(key, this.askOf(look.ship, p), priority, this.frameNo);
  }

  private askOf(ship: string, p: KeyParts) {
    return {
      ship,
      state: STATES[p.state],
      heading: p.heading * HEADING_STEP,
      bearing: p.bearing * BEARING_STEP,
      depression: DEPRESSIONS[p.depression],
      truckPx: SIZE_PX[p.size],
      colour: p.colour,
    };
  }

  private wantView(i: number, v: View, dep: number, priority: number): void {
    for (let bi = 0; bi < 2; bi++) {
      if (bi === 1 && v.wb <= 0) continue;
      const b = bi === 0 ? v.b0 : v.b1;
      this.want(this.keyOf(i, v.hdg, b, dep, v.c0), priority);
      if (v.wc > 0) this.want(this.keyOf(i, v.hdg, b, dep, v.c1), priority + 5);
    }
  }

  /**
   * Asks ahead for what an eye at `eye` looking at `target` (world km) will
   * need, below the frame's own priority (`rank` 1, 2, ... for later points).
   */
  prefetch(eye: Vector3, target: Vector3, fov: number, rank: number): void {
    const v = this.scratch;
    const d = this.dir.subVectors(target, eye).normalize();
    // Within the view's diagonal half-angle and a margin.
    const aspect = this.width / Math.max(1, this.height);
    const half = Math.atan(Math.tan((fov * DEG) / 2) * Math.hypot(1, aspect));
    const cosMax = Math.cos(Math.min(Math.PI / 2, half + 10 * DEG));
    const pxPerRadian = this.height / (2 * Math.tan((fov * DEG) / 2));
    for (let i = 0; i < this.ships.length; i++) {
      if (this.lookOf[i] < 0) continue;
      const sh = this.ships[i];
      const tx = sh.x - eye.x;
      const ty = sh.y - eye.y;
      const tz = -eye.z;
      const len = Math.hypot(tx, ty, tz);
      if ((tx * d.x + ty * d.y + tz * d.z) / len < cosMax) continue;
      this.viewOf(i, eye, pxPerRadian, null, v);
      if (v.truckPx < this.options.handover[0] * 0.8) continue;
      this.wantView(i, v, v.dep, 1000 * rank - v.truckPx);
    }
  }

  /** Asks first of all for ship i's drawings as an eye at `eye` (world km, `fov`) will see her. */
  prefetchShip(i: number, eye: Vector3, fov: number): void {
    const v = this.scratch;
    const pxPerRadian = this.height / (2 * Math.tan((fov * DEG) / 2));
    this.viewOf(i, eye, pxPerRadian, null, v);
    this.wantView(i, v, v.dep, -1e6);
  }

  /** Ship i's index by her id, or -1. */
  indexOf(id: string): number {
    return this.ships.findIndex((s) => s.id === id);
  }

  /** The eye's depression step and bearing for ship i this frame (for tests). */
  viewInfo(i: number): { dep: number; bearing: number; truckPx: number } {
    const v = this.views[i];
    return { dep: this.depShown[i], bearing: v.bearing, truckPx: v.truckPx };
  }

  /**
   * Forgets every drawing (the atlas's cells freed, the queue emptied; what
   * the workers are drawing now is thrown away when it lands): for a
   * measurement of the preparation from nothing.
   */
  clear(): void {
    for (const sp of this.sprites.values())
      if (sp.cell) this.atlas.give(sp.cell);
    this.sprites.clear();
    this.readyCount = 0;
    this.pool.cancel();
    this.drawAlpha.fill(0);
    this.grow.fill(0);
    this.glyphAlpha.fill(1);
    this.glyphShown.fill(1);
    this.depShown.fill(-1);
    this.depFade.fill(2);
  }

  update(frame: FrameInfo): void {
    const t0 = performance.now();
    this.frameNo++;
    const dt =
      this.lastTime < 0
        ? 0
        : Math.min(0.1, Math.max(0, frame.time - this.lastTime));
    this.lastTime = frame.time;
    const [hA, hB] = this.options.handover;
    this.width = frame.width;
    this.height = frame.height;
    const st = this.stats;
    st.shown = 0;
    st.waiting = 0;
    st.complete = 0;
    let quads = 0;
    const order = this.order;
    order.length = 0;
    for (let i = 0; i < this.ships.length; i++) {
      const v = this.viewOf(
        i,
        frame.eye,
        frame.pxPerRadian,
        frame,
        this.views[i],
      );
      this.truckPx[i] = v.truckPx;
      this.ownX[i] = v.sx;
      this.ownY[i] = v.sy;
      this.inFrame[i] =
        v.visible &&
        v.sx >= 0 &&
        v.sx <= frame.width &&
        v.sy >= 0 &&
        v.sy <= frame.height
          ? 1
          : 0;
      this.complete[i] = 0;
      order.push(i);
    }
    // Far to near, so nearer drawings lie over farther ones.
    order.sort(this.byDepth);
    const link = this.link;

    for (let n = 0; n < order.length; n++) {
      const i = order[n];
      const v = this.views[i];
      if (this.lookOf[i] < 0 || !v.visible) {
        this.drawAlpha[i] = 0;
        this.grow[i] = 0;
        this.glyphAlpha[i] = 1;
        this.glyphShown[i] = 1;
        this.dispTruck[i] = 0;
        continue;
      }
      // Her glyph this frame: its waterline on screen and its scale.
      let gx = v.sx;
      let gy = v.sy;
      let gs = v.s;
      if (link) {
        const m = link.marks[i];
        const h = m >= 0 ? link.glyphs.drawn.height[m] : 0;
        if (h > 0.5) {
          const p = this.v3
            .set(link.glyphs.drawn.x[m], link.glyphs.drawn.y[m], 0)
            .project(frame.camera);
          gx = ((p.x + 1) / 2) * frame.width;
          gy = ((1 - p.y) / 2) * frame.height - GLYPH_FOOT * h;
          gs = (this.topOf[i] * h) / this.truckM[i];
        }
      }
      // The depression step: kept until the eye is well into the next one.
      const shown = this.depShown[i];
      if (shown < 0) this.depShown[i] = v.dep;
      else if (v.dep !== shown && this.depFade[i] >= 2) {
        const mid = (DEPRESSIONS[shown] + DEPRESSIONS[v.dep]) / 2;
        if (Math.abs(v.depression - mid) > 0.6) {
          this.depOld[i] = shown;
          this.depShown[i] = v.dep;
          this.depFade[i] = 0;
        }
      }
      const dep = this.depShown[i];
      // The handover: shown at her glyph's scale and place when she comes
      // in, then grown to her own as the eye comes nearer.
      const own = v.truckPx;
      const g = this.grow[i];
      const sDisp = gs + (v.s - gs) * g;
      const ax = gx + (v.sx - gx) * g;
      const ay = gy + (v.sy - gy) * g;
      this.sizeView(v, this.truckM[i] * sDisp);
      const big = own >= hA * 0.8;
      if (big) this.wantView(i, v, dep, -own);
      const ready = big && this.readyWeights(i, v, dep, this.w4, this.refs);
      this.complete[i] = ready && this.wasComplete ? 1 : 0;
      const want = ready && own >= hA ? 1 : 0;
      const da = this.drawAlpha[i];
      if (want > da) this.drawAlpha[i] = Math.min(1, da + dt * 4);
      else if (want < da) {
        // Her glyph back first (it shows from the next frame), then she goes.
        if (this.glyphShown[i] >= 0.999)
          this.drawAlpha[i] = Math.max(0, da - dt * 6);
      }
      // She grows only once wholly in; she shrinks back with the eye.
      const gt =
        want > 0 && this.drawAlpha[i] >= 0.999 ? smooth(hA, hB, own) : 0;
      this.grow[i] = gt > g ? Math.min(gt, g + dt * 2.5) : gt;
      // The glyph goes out under her once she is wholly in and growing; it
      // comes back at once whenever she is not.
      this.glyphAlpha[i] =
        want > 0 && this.drawAlpha[i] >= 0.999
          ? 1 - smooth(0.08, 0.4, this.grow[i])
          : 1;
      this.glyphShown[i] = this.glyphAlpha[i];
      if (link) {
        const m = link.marks[i];
        if (m >= 0) link.glyphs.drawn.alpha[m] *= this.glyphAlpha[i];
      }
      this.dispX[i] = ax;
      this.dispY[i] = ay;
      this.dispTruck[i] = this.drawAlpha[i] > 0.001 ? v.truckPx : 0;
      if (this.drawAlpha[i] <= 0.001) {
        if (big && own >= hA) st.waiting++;
        continue;
      }
      st.shown++;
      // The haze over the sea, as on the glyphs (the 3D distance, world km).
      const hz = v.depth / frame.hazeVisibility;
      const alpha = this.drawAlpha[i] * Math.exp(-hz * hz);
      if (this.depFade[i] < 2) {
        // The new step comes in over the old, then the old goes out under it.
        this.depFade[i] = Math.min(2, this.depFade[i] + dt * 6);
        const f = this.depFade[i];
        const old = this.depOld[i];
        if (
          old >= 0 &&
          f < 2 &&
          this.readyWeights(i, v, old, this.w4b, this.refsB)
        )
          quads = this.writeQuad(
            quads,
            ax,
            ay,
            sDisp,
            this.w4b,
            this.refsB,
            alpha * Math.min(1, 2 - f),
          );
        quads = this.writeQuad(
          quads,
          ax,
          ay,
          sDisp,
          this.w4,
          this.refs,
          alpha * smooth(0, 1, Math.min(1, f)),
        );
      } else
        quads = this.writeQuad(quads, ax, ay, sDisp, this.w4, this.refs, alpha);
    }
    this.geometry.instanceCount = quads;
    for (const at of this.attrs) {
      at.clearUpdateRanges();
      at.addUpdateRange(0, Math.max(1, quads) * at.itemSize);
      at.needsUpdate = true;
    }
    const vp = this.material.uniforms.uViewport.value as number[];
    vp[0] = frame.width;
    vp[1] = frame.height;

    this.uploadSlice();
    this.pool.prune(this.frameNo, 20);
    this.pool.pump();
    const ps = this.pool.stats;
    st.sprites = this.sprites.size;
    st.ready = this.readyCount;
    st.queued = this.pool.queued;
    st.inFlight = this.pool.inFlight;
    st.drawn = ps.drawn;
    st.failed = ps.failed;
    st.workMs = ps.workMs;
    st.maxWorkMs = ps.maxMs;
    st.frameMs = performance.now() - t0;
  }

  /** The drawn sizes around a height on screen (device px of the main truck). */
  private sizeView(v: View, t: number): void {
    v.truckPx = t;
    if (t <= SIZE_PX[0]) {
      v.c0 = 0;
      v.c1 = 0;
      v.wc = 0;
    } else if (t >= SIZE_PX[3]) {
      v.c0 = 3;
      v.c1 = 3;
      v.wc = 0;
    } else {
      let c = 0;
      while (t > SIZE_PX[c + 1]) c++;
      v.c0 = c;
      v.c1 = c + 1;
      v.wc = Math.log2(t / SIZE_PX[c]) / Math.log2(SIZE_PX[c + 1] / SIZE_PX[c]);
    }
  }

  /**
   * The weights of the four drawings of her view at a depression step, a
   * missing size replaced by the other and a bearing with nothing ready
   * giving its weight to the other; false if neither bearing has any.
   */
  private readyWeights(
    i: number,
    v: View,
    dep: number,
    w: Float32Array,
    refs: (Sprite | null)[],
  ): boolean {
    let complete = true;
    for (let bi = 0; bi < 2; bi++) {
      const b = bi === 0 ? v.b0 : v.b1;
      const bw = bi === 0 ? 1 - v.wb : v.wb;
      const s0 = this.sprites.get(this.keyOf(i, v.hdg, b, dep, v.c0));
      const s1 =
        v.wc > 0 ? this.sprites.get(this.keyOf(i, v.hdg, b, dep, v.c1)) : s0;
      const r0 = s0?.ready ? s0 : null;
      const r1 = s1?.ready ? s1 : null;
      if (bw > 0 && (!r0 || !r1)) complete = false;
      refs[bi * 2] = r0 ?? r1;
      refs[bi * 2 + 1] = r1 ?? r0;
      const ok = r0 !== null || r1 !== null;
      w[bi * 2] = ok ? bw * (1 - v.wc) : 0;
      w[bi * 2 + 1] = ok ? bw * v.wc : 0;
    }
    const sum = w[0] + w[1] + w[2] + w[3];
    if (sum <= 1e-4) return false;
    for (let k = 0; k < 4; k++) w[k] /= sum;
    this.wasComplete = complete;
    if (complete && w === this.w4) this.stats.complete++;
    return true;
  }

  private writeQuad(
    q: number,
    sx: number,
    sy: number,
    s: number,
    w: Float32Array,
    refs: (Sprite | null)[],
    alpha: number,
  ): number {
    if (q >= MAX_QUADS) return q;
    // The quad covers every drawing it mixes, device px about the anchor.
    let left = 0;
    let right = 0;
    let top = 0;
    let bottom = 0;
    for (let r = 0; r < 4; r++) {
      const sp = refs[r];
      const R = this.aR[r];
      const B = this.aB[r];
      if (!sp?.cell || w[r] <= 0) {
        R[q * 4 + 2] = 0;
        continue;
      }
      // Atlas texels a screen px: the drawing's px a metre over the screen's.
      const tpp = sp.k / s;
      R[q * 4] = sp.cell.x + sp.ox;
      R[q * 4 + 1] = sp.cell.y + sp.oy;
      R[q * 4 + 2] = tpp;
      R[q * 4 + 3] = sp.cell.layer;
      B[q * 4] = sp.cell.x;
      B[q * 4 + 1] = sp.cell.y;
      B[q * 4 + 2] = sp.cell.x + sp.w;
      B[q * 4 + 3] = sp.cell.y + sp.h;
      left = Math.min(left, -sp.ox / tpp);
      top = Math.min(top, -sp.oy / tpp);
      right = Math.max(right, (sp.w - sp.ox) / tpp);
      bottom = Math.max(bottom, (sp.h - sp.oy) / tpp);
    }
    const W = this.aW;
    for (let r = 0; r < 4; r++) W[q * 4 + r] = refs[r]?.cell ? w[r] : 0;
    this.aRect[q * 4] = sx + left;
    this.aRect[q * 4 + 1] = sy + top;
    this.aRect[q * 4 + 2] = sx + right;
    this.aRect[q * 4 + 3] = sy + bottom;
    this.aAnchor[q * 2] = sx;
    this.aAnchor[q * 2 + 1] = sy;
    this.aAlpha[q] = alpha;
    return q + 1;
  }

  /** Puts finished drawings on the GPU, within the frame's slice. */
  private uploadSlice(): void {
    const done = this.pool.done;
    const st = this.stats;
    const t0 = performance.now();
    let n = 0;
    while (n < done.length && performance.now() - t0 < this.options.uploadMs) {
      const { key, reply } = done[n++];
      this.pool.landed.delete(key);
      const sp = this.sprites.get(key);
      if (!sp || sp.ready || !reply.ok || !reply.bitmap) {
        reply.bitmap?.close();
        continue;
      }
      const size = unpackKey(key, this.parts).size;
      const c = CELLS[size];
      if (reply.w > c.w || reply.h > c.h) {
        reply.bitmap.close();
        continue;
      }
      const cell = this.atlas.take(size) ?? this.evict(size);
      if (!cell) {
        reply.bitmap.close();
        continue;
      }
      const ms = this.atlas.upload(cell, reply.bitmap);
      reply.bitmap.close();
      sp.cell = cell;
      sp.ready = true;
      sp.w = reply.w;
      sp.h = reply.h;
      sp.ox = reply.ox;
      sp.oy = reply.oy;
      sp.k = reply.k;
      this.readyCount++;
      st.uploads++;
      st.uploadMs += ms;
      st.maxUploadMs = Math.max(st.maxUploadMs, ms);
    }
    if (n > 0) done.splice(0, n);
    st.frameUploadMs = performance.now() - t0;
  }

  /** Frees the cell of the drawing of this size used longest ago (not in the last frame). */
  private evict(size: number): Cell | null {
    let oldest: Sprite | null = null;
    for (const sp of this.sprites.values()) {
      if (!sp.ready || !sp.cell || sp.cell.size !== size) continue;
      if (sp.used >= this.frameNo - 1) continue;
      if (!oldest || sp.used < oldest.used) oldest = sp;
    }
    if (!oldest?.cell) return null;
    const cell = oldest.cell;
    oldest.cell = null;
    oldest.ready = false;
    this.sprites.delete(oldest.key);
    this.readyCount--;
    this.stats.evicted++;
    return cell;
  }

  /** Is every drawing wanted by the views of these ships (indices) ready? */
  readyFor(indices: readonly number[]): boolean {
    for (const i of indices) {
      const v = this.views[i];
      if (!v.visible || this.truckPx[i] < this.options.handover[0]) continue;
      if (this.drawAlpha[i] < 0.999) return false;
    }
    return true;
  }

  dispose(): void {
    this.pool.dispose();
    this.atlas.dispose();
    this.geometry.dispose();
    this.material.dispose();
  }
}
