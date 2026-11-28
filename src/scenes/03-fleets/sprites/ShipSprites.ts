import {
  Float32BufferAttribute,
  GLSL3,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  Mesh,
  NormalBlending,
  RawShaderMaterial,
  Sphere,
  Vector3,
  type WebGLRenderer,
} from "three";
import type { ChartLayer, FrameInfo, Glyphs } from "@/components/chart";
import { chartPixelRatio } from "@/components/chart/engine/quality";
import { CELLS, type Cell, SpriteAtlas, WAIT } from "./atlas";
import {
  BEARING_STEP,
  BEARING_UNIT,
  BEARINGS,
  binUnits,
  DEPRESSIONS,
  depressionBin,
  HEADING_STEP,
  headingBin,
  type KeyParts,
  lookRegistry,
  packKey,
  STAGE_COLOUR,
  STATES,
  unpackKey,
} from "./keys";
import { LargeTexture } from "./large";
import { PainterPool } from "./pool";
import type { PaintReply, SpriteState } from "./protocol";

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
 * then the old out under the new; and so does a change of her heading's
 * step (15°: the side the sun and the wind come from) and of her hour (the
 * sails, the flags and the light of dawn, of the forenoon, of the approach:
 * `setState`, `setShipState`), each ship in her own time (review 1.15).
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
  /** Atlas layers (16 MB each), each a size's own (`atlas.ts`, `layerPlan`). */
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
  /**
   * The atlas's storage is not asked for at the layer's making: the page
   * calls `atlas.ask()` at the head of a frame (`atlas.ts`, `ask`). Until
   * then every ship stays her glyph.
   */
  deferStorage: boolean;
}

export const SPRITE_DEFAULTS: SpriteOptions = {
  state: "dawn",
  colour: 1,
  latitude: 36.2,
  layers: 7,
  workers: 2,
  uploadMs: 3,
  handover: [36, 58],
  deferStorage: false,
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
  /** The last frame that asked for it or showed it for itself (the frame's own view, or a hold on a ship). */
  used: number;
  /** The last frame in which the plan asked for it ahead, and how far ahead: the asking's priority, the larger the farther (`evict`). */
  plan: number;
  far: number;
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
const MAX_QUADS = MAX_SHIPS * 2 + 3;
/**
 * The large drawing (`large.ts`; docs/decisions.md, "Scene 3, A4 part 3",
 * "The large drawing"):
 * - its keys among the painters' (over every key of the atlas's);
 * - asked for first of all;
 * - wanted only where the closest frame shows her main truck over this many
 *   times the atlas's largest drawing (under it the atlas has a texel a
 *   device pixel already);
 * - it comes in over her atlas drawing between these two sizes of her on
 *   screen, in the atlas's largest;
 * - its part of her: the closest frame, and this share of the frame's
 *   height on every side (the soft edge lies in it, out of that frame);
 * - let go when it has not been wanted for this many frames;
 * - how fast it comes in and goes out, a second.
 */
const LARGE_KEY = 2 ** 40;
const LARGE_PRIORITY = -3e6;
const LARGE_OVER = 1.02;
const LARGE_FROM: readonly [number, number] = [1.0, 1.3];
const LARGE_MARGIN = 0.12;
const LARGE_KEEP = 90;
const LARGE_RATE = 8;
/**
 * And its two drawings: the whole of her at this many times the atlas's
 * largest size (so that on the glide in, where the closest frame's part is
 * still only a part of what the screen shows of her, the rest of her is at
 * most as much softer as the frame's size is over this one, and not seven
 * times); "the whole of her", canvas px either way of her anchor (the
 * painter cuts it to her own box); and the two bands of the part's soft
 * edge, each this share of the margin: in the outer one the part comes in
 * over the whole, in the inner one the whole goes out under it.
 */
const LARGE_WIDE = 2.5;
const LARGE_WHOLE = 1e5;
const LARGE_FEATHER = 0.4;

/** One of the large drawing's two (`ShipSprites.large`). */
interface LargeLevel {
  tex: LargeTexture;
  /** Wanted for the view asked for (the part is not, where the whole is as large as the closest frame shows her). */
  want: boolean;
  /** The size it is drawn at: her main truck, canvas px. */
  truckPx: number;
  /** Its part of her, canvas px about her anchor. */
  cx: number;
  cy: number;
  cw: number;
  ch: number;
  /** Its job among the painters' while it is asked for. */
  job: number;
  asked: boolean;
  refused: boolean;
  /** How far it shows, 0 to 1: to a half it comes in, from a half what lies under it goes out. */
  shown: number;
}

const newLevel = (renderer: WebGLRenderer): LargeLevel => ({
  tex: new LargeTexture(renderer),
  want: false,
  truckPx: 0,
  cx: 0,
  cy: 0,
  cw: 0,
  ch: 0,
  job: -1,
  asked: false,
  refused: false,
  shown: 0,
});
const SIZE_PX = CELLS.map((c) => c.px);
const DEG = Math.PI / 180;
/**
 * A ship is shown by one drawing at her own bearing from this height of her
 * main truck on screen (device px), when her bearing turns slower than
 * FINE_RATE degrees a second: there a mix of two bearings 11.25° apart
 * would show two ships a few px apart.
 */
const FINE_PX = 36;
/** The handover's spring, radians a second (critically damped: settles in about 0.4 s). */
const GROW_W = 12;
/**
 * The spring on which a drawing follows her glyph's scale and place
 * (critically damped, as the growth's): at most 0.04 of the way's whole
 * length in a frame's change of speed, so a glyph laid out again at a
 * fifth of her size moves her drawing by under 0.035 of her height.
 */
const GLYPH_W = 12;
/** The most her glyph's opacity changes under her drawing, a second (the crossings' own rate). */
const GLYPH_RATE = 6;
/** Up to this opacity her drawing is not yet seen: its size may be set at once. */
const UNSEEN = 0.02;
/**
 * The most the growth may change the speed of her drawn size's logarithm, a
 * second squared: 0.03 in a frame of a sixtieth of a second, where the
 * measurement's threshold for a jerk of size is 0.05 (`pass-measure.mjs`);
 * 0.018 since session 59, with the glyph's share below.
 */
const GROW_JERK = 0.018 * 3600;
/**
 * And the most her glyph's scale may change it by while her drawing follows
 * it (her glyph laid out again at another size, or laid out of sight and
 * back): 0.01 in a frame. The two together, and the square of the speed
 * her size's logarithm has while it catches up (0.01 at a tenth a frame),
 * stay under the threshold; the glyph's spring had no such hold, and a
 * glyph laid again in the frame her growth turned made a step of 0.056 to
 * 0.11 (the review's jerks of size).
 */
const GLYPH_JERK = 0.01 * 3600;
/**
 * A large ship with nothing of her view ready and nothing shown to keep
 * shows the nearest drawing of hers on the GPU instead of her glyph
 * (`nearestOf`): one within this many degrees of her bearing, drawn at most
 * NEAR_SMALLER times smaller than it was made (the atlas has no mip levels)
 * and at most NEAR_LARGER times larger; a step of the drawn size counts as
 * NEAR_SIZE degrees. Looked for again every NEAR_EVERY frames while none is
 * found.
 */
const NEAR_BEARING = 17;
const NEAR_SMALLER = 4.6;
const NEAR_LARGER = 4;
const NEAR_SIZE = 6;
const NEAR_EVERY = 4;
/** The priority of the first drawing of a ship that shows nothing (the frame's own are minus her size; a close-up's ship's and the large drawing's come before). */
const FIRST_PRIORITY = -1e5;
/**
 * The most a frame writes into the atlas after its first drawing, bytes: a
 * drawing of the largest size is up to 2.8 MB, and two or three landing in
 * one frame are a write the GPU's side feels, as the atlas's strips were
 * when several were written a frame (`director.ts`, the priming).
 */
const UPLOAD_BYTES = 3 * 1048576;
/** And of the one drawing of a ship the plan asks for `first` (`prefetchAt`: the views within a close-up's glide), as of a close-up's closest frame's ships: after those, before the frame's own. */
const NEXT_PRIORITY = -5e4;
/**
 * A drawing the plan asked for ahead is kept while the plan has asked for
 * it within this many frames (it asks every third frame, or every frame by
 * a close-up's glide): until session 60 a drawing was kept only in the
 * frame that asked and the next, so what the plan alone wanted was free to
 * be given up two frames in three, 1,348 of the 1,906 drawn in a pass of
 * the review at 300 px/s (`evict`).
 */
const PLAN_HOLD = 4;
/**
 * A drawing comes in over its glyph at four a second, and faster as she
 * grows faster: IN_GROW times the rate of her size's logarithm (from the
 * handover's 36 px to 40 px is 0.105 of it: half in by then at 4.75 times),
 * at most IN_MOST a second. The large drawing's two the same by LARGE_GROW.
 * And by her size whatever her growth (session 60): from four a second at
 * the handover's start (36 px) to IN_MOST at twice its end (116 px),
 * evenly; half in within three frames at 116 px, five at 58.
 */
const IN_GROW = 6;
const IN_MOST = 24;
const LARGE_GROW = 3;
/** How much stiffer the growth's spring is once she is twice past the handover's end (a fast eye). */
const GROW_FAST = 1.5;
const FINE_RATE = 20;
/** Under this share of FINE_RATE a ship showing her own-bearing drawing asks for no mix behind it. */
const FINE_STEADY = 0.6;
/** The id of a ship's held choice (`update`): never a key, never a step's. */
const HELD = -100000;
/**
 * How far past the edge between two steps of her heading (7.5° from a
 * step's own heading) she must be before she takes the next step's
 * drawings: a heading that wavers at an edge does not cross to and fro.
 */
const HEADING_HOLD = 1.5;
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
in float aMode;
uniform vec2 uViewport;
out vec2 vOff;
flat out vec4 vW;
flat out vec4 vR0; flat out vec4 vR1; flat out vec4 vR2; flat out vec4 vR3;
flat out vec4 vB0; flat out vec4 vB1; flat out vec4 vB2; flat out vec4 vB3;
flat out float vAlpha;
flat out float vMode;
void main() {
  vec2 px = mix(aRect.xy, aRect.zw, position);
  vOff = px - aAnchor;
  vW = aW; vR0 = aR0; vR1 = aR1; vR2 = aR2; vR3 = aR3;
  vB0 = aB0; vB1 = aB1; vB2 = aB2; vB3 = aB3;
  vAlpha = aAlpha;
  vMode = aMode;
  gl_Position = vec4(px.x / uViewport.x * 2.0 - 1.0, 1.0 - px.y / uViewport.y * 2.0, 0.0, 1.0);
}
`;

const FRAGMENT = /* glsl */ `
precision highp float;
precision highp sampler2DArray;
precision highp sampler2D;
uniform sampler2DArray uAtlas;
uniform float uAtlasSize;
in vec2 vOff;
flat in vec4 vW;
flat in vec4 vR0; flat in vec4 vR1; flat in vec4 vR2; flat in vec4 vR3;
flat in vec4 vB0; flat in vec4 vB1; flat in vec4 vB2; flat in vec4 vB3;
flat in float vAlpha;
// The large drawing (large.ts): 0 a quad of the atlas, as ever; under 0,
// the closest frame's part of her; 2 and over, the whole of her, which
// gives way to that part within it by what is over 2.
flat in float vMode;
uniform sampler2D uLarge;
uniform vec2 uLargeSize;
uniform sampler2D uWide;
uniform vec2 uWideSize;
// The part's place on screen, px about her anchor, and each band of its soft edge, px.
uniform vec4 uHole;
uniform float uFeather;
out vec4 outColor;
vec4 pick(vec4 r, vec4 b) {
  vec2 t = clamp(r.xy + vOff * r.z, b.xy + 0.5, b.zw - 0.5);
  return texture(uAtlas, vec3(t / uAtlasSize, r.w));
}
// Within the part, its edge soft over one band, set in by "inset".
float inPart(float inset) {
  vec2 a = smoothstep(uHole.xy + inset, uHole.xy + inset + uFeather, vOff);
  vec2 b = 1.0 - smoothstep(uHole.zw - inset - uFeather, uHole.zw - inset, vOff);
  return a.x * a.y * b.x * b.y;
}
// (A large drawing's texels a screen px are its quad's own: no derivative is asked for in a branch.)
vec4 large(sampler2D map, vec2 size) {
  vec2 t = clamp(vR0.xy + vOff * vR0.z, vec2(0.5), size - 0.5);
  vec2 g = vec2(vR0.z) / size;
  return textureGrad(map, t / size, vec2(g.x, 0.0), vec2(0.0, g.y));
}
void main() {
  vec4 c = vec4(0.0);
  if (vMode < 0.0) {
    // The part comes in over the whole in the outer band of its edge.
    c = large(uLarge, uLargeSize) * inPart(0.0);
  } else if (vMode >= 2.0) {
    // The whole goes out under the part in the inner band.
    c = large(uWide, uWideSize);
    if (vMode > 2.0) c *= 1.0 - (vMode - 2.0) * inPart(uFeather);
  } else {
    if (vW.x > 0.0) c += vW.x * pick(vR0, vB0);
    if (vW.y > 0.0) c += vW.y * pick(vR1, vB1);
    if (vW.z > 0.0) c += vW.z * pick(vR2, vB2);
    if (vW.w > 0.0) c += vW.w * pick(vR3, vB3);
  }
  c *= vAlpha;
  if (c.a < 0.002) discard;
  outColor = c;
}
`;

const smooth = (e0: number, e1: number, x: number): number => {
  const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
};

/**
 * Why a drawing was not put in the atlas. "room": one the plan alone asked
 * for, for a point farther than every drawing it would have pushed out
 * (`evict`): dropped quietly, asked for again by the frame at once or by
 * the plan once a cell is free (`retryNoCell`).
 */
export type Refusal = "painter" | "over" | "cell" | "room";

export interface SpriteStats {
  ships: number;
  /** Ships given to the layer whose id has no look in the roster: they stay their glyphs. None, by the lists' test (review 3.1). */
  noLook: number;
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
  /**
   * Drawings not put in the atlas, by cause, since the page loaded: the
   * painter's error; a drawing larger than its cell; no cell to be had
   * (the atlas full for its size, nothing of that size to give up). Such a
   * key is not asked for again (`refused`: the keys so marked now).
   */
  painterErrors: number;
  overCell: number;
  noCell: number;
  refused: number;
  /** Drawn for the plan alone and dropped for want of room (`Refusal` "room"): not a refusal of the frame's. */
  planDropped: number;
  /** Drawn, then thrown away by `clear` (a measurement's) before their upload. */
  discarded: number;
  /** Drawn for a key the layer no longer wanted when it landed (never, by design). */
  stale: number;
  /** Drawn and waiting for their upload. */
  pending: number;
  /** Frames in which a drawing waited for the atlas's priming to pass its cell. */
  primeWaits: number;
  /** Times a quad meant to show a drawing whose cell had been given up (a ship gone or pale for a frame): never, since a drawing on screen is not evicted. */
  shownLost: number;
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
  /** This frame's drawings written into the atlas, bytes. */
  frameUploadBytes: number;
  /** What else this frame wrote: 1 a large drawing's strip, 2 its mip levels, 4 its storage, 8 the atlas's priming (a sum). */
  frameWrites: number;
  atlasMB: number;
  cellsUsed: number[];
  /** By the drawings' size (`cells.ts`, CELLS), since the page loaded: the most cells in use at once; the drawings given up for another's cell; those refused for want of one. */
  cellsMost: number[];
  evictedOf: number[];
  noCellOf: number[];
  /** Ships shown whose view has every drawing it wants ready. */
  complete: number;
  /**
   * The large drawing (`large.ts`): its video memory now, MB (0 with none);
   * the most it has taken since the page loaded; its size, texels; whether
   * it is ready; how far it shows (0 to 1); the painter's time for the last
   * one, the main thread's in its upload (the sum, and the longest call's)
   * and the time from its asking to its being ready, ms; its texels a
   * device pixel on her quad this frame (0 while it does not show); how
   * many were made and let go.
   */
  largeMB: number;
  largeMaxMB: number;
  largeW: number;
  largeH: number;
  /** The size of its drawing of the whole of her, texels (`largeW`, `largeH`: the closest frame's part). */
  wideW: number;
  wideH: number;
  largeReady: number;
  largeShown: number;
  largePaintMs: number;
  largeUploadMs: number;
  largeUploadMaxMs: number;
  /** Of the upload's calls: the longest asking for storage and the longest making of mip levels, ms. */
  largeStorageMs: number;
  largeMipMs: number;
  largeMadeMs: number;
  largeTexels: number;
  largeMade: number;
  largeReleased: number;
}

export class ShipSprites implements ChartLayer {
  readonly mesh: Mesh;
  readonly atlas: SpriteAtlas;
  readonly pool: PainterPool;
  readonly options: SpriteOptions;
  /** Per ship: how far scene 2's glyph shows (0 to 1), for the glyph layer. */
  readonly glyphAlpha: Float32Array;
  /** Per ship: how far her drawing is meant to show. */
  readonly drawAlpha: Float32Array;
  /**
   * Per ship: how far her drawing really shows this frame: `drawAlpha`
   * times what her quads carry, which is the weights of the drawings that
   * still have their cells (the old and the new through a crossing), and
   * nothing if her quad could not be written. The haze apart. What a
   * measurement must read for "is she on screen" (review 2.1): `drawAlpha`
   * is the layer's meaning, this is what it gave the GPU.
   */
  readonly drawnAlpha: Float32Array;
  /** Per ship: what the haze over the sea leaves of her drawing this frame (1 near, 0 lost in it). */
  readonly hazeAlpha: Float32Array;
  /** Per ship: her main truck's own height on screen this frame, device px. */
  readonly truckPx: Float32Array;
  /** Per ship, this frame: where her drawing stands (its anchor, device px from the top left) and how tall its main truck is drawn (device px); her own place on screen; 1 if her foot is in the frame. */
  readonly dispX: Float32Array;
  readonly dispY: Float32Array;
  readonly dispTruck: Float32Array;
  /** Per ship: her quad's scale in the last frame she was drawn, the frame's px a metre of her drawing (`boxOf`). */
  private readonly dispScale: Float32Array;
  readonly ownX: Float32Array;
  readonly ownY: Float32Array;
  readonly inFrame: Uint8Array;
  /** Per ship: her glyph's alpha as the layout gave it, before her drawing took it. */
  readonly layoutAlpha: Float32Array;
  /** Per ship: 1 if every drawing her view wants this frame is ready. */
  readonly complete: Uint8Array;
  readonly stats: SpriteStats;

  private ships: SpriteShip[] = [];
  private readonly lookOf: Int32Array;
  private readonly truckM: Float32Array;
  /** Per ship: her size against her drawing's (`SpriteShip.scale`). */
  private readonly scaleOf: Float32Array;
  private readonly views: View[];
  private readonly scratch = newView();
  /** The depression step each ship's drawing shows, the one it leaves, and the crossing (0 to 2). */
  private readonly depShown: Int32Array;
  /**
   * The step of her heading and the hour her drawings show (-1: none yet),
   * and the hour she is to show: each change waits for the crossing before
   * it and then crosses itself, the new over the old (review 1.15: before,
   * the drawings of a new heading's step replaced the old in one frame, and
   * the hour was the layer's, set once).
   */
  private readonly hdgShown: Int32Array;
  private readonly stateShown: Int32Array;
  private readonly stateWant: Int32Array;
  /** While a plan ahead is asked for (`prefetch`): keys take the hour each ship is to show, not the one she shows. */
  private planning = false;
  /**
   * What each ship shows: the coarse mix at her depression step (its id the
   * step's, negative) or one drawing at her own bearing (its key); the
   * last frame's drawings and weights, and the ones fading out under a new
   * choice, with the crossing's progress (0 to 2; 2 when none).
   */
  private readonly shownId: Float64Array;
  private readonly curRefs: (Sprite | null)[];
  private readonly curW: Float32Array;
  private readonly oldRefs: (Sprite | null)[];
  private readonly oldW: Float32Array;
  private readonly fade: Float32Array;
  /** Her bearing last frame and how fast it turns, degrees a second (smoothed). */
  private readonly lastBearing: Float32Array;
  private readonly turnRate: Float32Array;
  /** A ship whose own-bearing drawing is wanted whatever her motion (the fly-to's). */
  private focusShip = -1;
  /**
   * At rest, for frames and checks (review 1.6): every frame is what the
   * view alone gives, with no memory of the way there. The depression's
   * step is the eye's own (no hysteresis); a ship's bearing counts as still
   * (her own-bearing drawing wherever she is large enough); and whatever
   * the live scene eases is at its end at once: a drawing coming in or
   * going out, her growth from her glyph's scale, the glyph's scale and
   * place she takes (her own where the layout lays her glyph out of
   * sight), a crossing from one drawing to the next. With the eye still
   * and the workers done, two frames of one place are the same however the
   * eye came there. Never for the reader: the live scene keeps its easing
   * and its hysteresis.
   */
  resting = false;
  /**
   * A fly-to's glide (stage B, B2 part 4; set by the scene's director for
   * its frames): every drawing is to stand at her own size and place, not
   * to grow to them from her glyph's. In a glide a ship far off grows on
   * screen by a fifth a frame; her glyph, laid out by scene 2's own eased
   * layout, is then well behind her true size, and a drawing that came in
   * at the glyph's scale and grew from it caught up in a surge (at 3440 ×
   * 1440 the Victory's drawing 45, 63, 77, 105 px in four frames where her
   * own size was 87 to 120: a jerk of 0.18 by the pass's rule, 0.05
   * allowed). The growth's spring still runs, its aim her own size: a
   * drawing that stood part way at the glide's start goes there from rest,
   * and comes back by the spring after it.
   */
  gliding = false;
  private readonly fineRefs: (Sprite | null)[] = [null, null, null, null];
  private readonly fineW = new Float32Array([1, 0, 0, 0]);
  /** How far her handover from the glyph's scale to her own has gone, 0 to 1. */
  private readonly grow: Float32Array;
  /** The handover's speed (its spring's). */
  private readonly growV: Float32Array;
  /** The glyph's opacity handed to the glyph layer last frame. */
  private readonly glyphShown: Float32Array;
  /**
   * Her glyph's scale over her own, and its waterline's offset from her own
   * place (device px), as her drawing follows them: each on a spring (its
   * speed, `V`) toward the glyph as last laid out (`T`).
   */
  private readonly gRatio: Float32Array;
  private readonly gOffX: Float32Array;
  private readonly gOffY: Float32Array;
  private readonly gRatioV: Float32Array;
  private readonly gOffXV: Float32Array;
  private readonly gOffYV: Float32Array;
  private readonly gRatioT: Float32Array;
  private readonly gOffXT: Float32Array;
  private readonly gOffYT: Float32Array;
  /** The speed `spring` left its value with. */
  private springV = 0;
  /** The weights the last `writeQuad` gave the GPU, summed (0 if it wrote none). */
  private quadW = 0;
  /** Her glyph's ink top over its waterline, in cell heights (its type's, at its size). */
  private readonly topOf: Float32Array;
  private link: { glyphs: Glyphs; marks: Int32Array } | null = null;
  private readonly sprites = new Map<number, Sprite>();
  /**
   * Keys whose drawing could not be put in the atlas, and why: never asked
   * for again (they were drawn, thrown away and asked for again without
   * end: review 1.3), but for "cell", asked again once a cell of the size
   * can be had (`retryNoCell`).
   */
  private readonly refused = new Map<number, Refusal>();
  private noCellKeys = 0;
  private roomChecked = 0;
  private readonly geometry: InstancedBufferGeometry;
  private readonly material: RawShaderMaterial;
  private readonly attrs: InstancedBufferAttribute[] = [];
  /** Each attribute's update range (what of it goes to the GPU a frame), kept. */
  private readonly ranges: { start: number; count: number }[] = [];
  private readonly aRect: Float32Array;
  private readonly aAnchor: Float32Array;
  private readonly aW: Float32Array;
  private readonly aR: Float32Array[] = [];
  private readonly aB: Float32Array[] = [];
  private readonly aAlpha: Float32Array;
  private readonly aMode: Float32Array;
  /** The mode the next quads are written with (the shader's `vMode`). */
  private mode = 0;
  /**
   * The large drawing's slot (`large.ts`, `wantLarge`): the ship it is of
   * (-1: none), the atlas drawing it is the twin of (her own-bearing
   * drawing's key in the closest frame), the size it is drawn at (her main
   * truck, device px), its part of her (canvas px about her anchor) and the
   * soft edge's width in it; its job among the painters' while it is asked
   * for; the frame it was last wanted in; how far it shows.
   */
  private readonly large: {
    ship: number;
    key: number;
    feather: number;
    askedAt: number;
    used: number;
    /** Both ready, and counted in the stats. */
    counted: boolean;
    /** The whole of her, and the closest frame's part. */
    levels: [LargeLevel, LargeLevel];
  };
  private largeSerial = 0;
  /** Told of the large drawing's video memory as it comes and goes, bytes (the chart's count). */
  onLargeBytes: ((delta: number) => void) | null = null;
  private readonly order: number[] = [];
  private readonly byDepth = (p: number, q: number) =>
    this.views[q].depth - this.views[p].depth;
  private readonly w4 = new Float32Array(4);
  private readonly refs: (Sprite | null)[] = [null, null, null, null];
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
  /** Per ship: she showed her own-bearing drawing in the last frame; the drawing `nearOf` found for her, and the frame it last looked. */
  private readonly fineShown = new Uint8Array(MAX_SHIPS);
  private readonly nearRef: (Sprite | null)[] = new Array(MAX_SHIPS).fill(null);
  private readonly nearAt = new Int32Array(MAX_SHIPS).fill(-1000);
  /** The frame the last drawing went up into the atlas. */
  private lastPut = -1;
  /** Per ship: her size on screen in the last frame (device px), and how fast its logarithm grows, a second. */
  private readonly lastOwn = new Float32Array(MAX_SHIPS);
  private readonly ownRate = new Float32Array(MAX_SHIPS);
  private readonly v3 = new Vector3();
  private readonly dir = new Vector3();
  private stateIndex: number;
  private readonly mPerKm: number;
  private frameNo = 0;
  private lastTime = -1;
  private readyCount = 0;
  /** The last frame's drawing buffer, device px. */
  private width = 1;
  private height = 1;
  /**
   * The top rung's device px over this frame's (1 at the chart's top
   * quality rung): the drawings' sizes are reckoned in the top rung's px,
   * whatever rung draws (session 60, `update`).
   */
  private ref = 1;

  constructor(renderer: WebGLRenderer, options: Partial<SpriteOptions> = {}) {
    this.options = { ...SPRITE_DEFAULTS, ...options };
    this.stateIndex = STATES.indexOf(this.options.state);
    this.mPerKm = 1000 * Math.cos(this.options.latitude * DEG);
    this.atlas = new SpriteAtlas(
      renderer,
      this.options.layers,
      this.options.deferStorage,
    );
    this.pool = new PainterPool(this.options.workers);
    this.glyphAlpha = new Float32Array(MAX_SHIPS).fill(1);
    this.drawAlpha = new Float32Array(MAX_SHIPS);
    this.drawnAlpha = new Float32Array(MAX_SHIPS);
    this.hazeAlpha = new Float32Array(MAX_SHIPS).fill(1);
    this.truckPx = new Float32Array(MAX_SHIPS);
    this.dispX = new Float32Array(MAX_SHIPS);
    this.dispY = new Float32Array(MAX_SHIPS);
    this.dispTruck = new Float32Array(MAX_SHIPS);
    this.dispScale = new Float32Array(MAX_SHIPS);
    this.ownX = new Float32Array(MAX_SHIPS);
    this.ownY = new Float32Array(MAX_SHIPS);
    this.inFrame = new Uint8Array(MAX_SHIPS);
    this.layoutAlpha = new Float32Array(MAX_SHIPS);
    this.complete = new Uint8Array(MAX_SHIPS);
    this.lookOf = new Int32Array(MAX_SHIPS);
    this.truckM = new Float32Array(MAX_SHIPS);
    this.scaleOf = new Float32Array(MAX_SHIPS).fill(1);
    this.depShown = new Int32Array(MAX_SHIPS).fill(-1);
    this.hdgShown = new Int32Array(MAX_SHIPS).fill(-1);
    this.stateShown = new Int32Array(MAX_SHIPS).fill(-1);
    this.stateWant = new Int32Array(MAX_SHIPS).fill(this.stateIndex);
    this.shownId = new Float64Array(MAX_SHIPS).fill(Number.NaN);
    this.curRefs = new Array(MAX_SHIPS * 4).fill(null);
    this.curW = new Float32Array(MAX_SHIPS * 4);
    this.oldRefs = new Array(MAX_SHIPS * 4).fill(null);
    this.oldW = new Float32Array(MAX_SHIPS * 4);
    this.fade = new Float32Array(MAX_SHIPS).fill(2);
    this.lastBearing = new Float32Array(MAX_SHIPS).fill(Number.NaN);
    this.turnRate = new Float32Array(MAX_SHIPS);
    this.grow = new Float32Array(MAX_SHIPS);
    this.growV = new Float32Array(MAX_SHIPS);
    this.glyphShown = new Float32Array(MAX_SHIPS).fill(1);
    this.topOf = new Float32Array(MAX_SHIPS);
    this.gRatio = new Float32Array(MAX_SHIPS).fill(Number.NaN);
    this.gOffX = new Float32Array(MAX_SHIPS);
    this.gOffY = new Float32Array(MAX_SHIPS);
    this.gRatioV = new Float32Array(MAX_SHIPS);
    this.gOffXV = new Float32Array(MAX_SHIPS);
    this.gOffYV = new Float32Array(MAX_SHIPS);
    this.gRatioT = new Float32Array(MAX_SHIPS).fill(1);
    this.gOffXT = new Float32Array(MAX_SHIPS);
    this.gOffYT = new Float32Array(MAX_SHIPS);
    this.views = Array.from({ length: MAX_SHIPS }, newView);
    this.stats = {
      ships: 0,
      noLook: 0,
      shown: 0,
      waiting: 0,
      sprites: 0,
      ready: 0,
      queued: 0,
      inFlight: 0,
      drawn: 0,
      failed: 0,
      painterErrors: 0,
      overCell: 0,
      noCell: 0,
      refused: 0,
      planDropped: 0,
      discarded: 0,
      stale: 0,
      pending: 0,
      primeWaits: 0,
      shownLost: 0,
      evicted: 0,
      workMs: 0,
      maxWorkMs: 0,
      uploads: 0,
      uploadMs: 0,
      maxUploadMs: 0,
      frameMs: 0,
      frameUploadMs: 0,
      frameUploadBytes: 0,
      frameWrites: 0,
      atlasMB: this.atlas.bytes / 1048576,
      cellsUsed: this.atlas.used,
      cellsMost: CELLS.map(() => 0),
      evictedOf: CELLS.map(() => 0),
      noCellOf: CELLS.map(() => 0),
      complete: 0,
      largeMB: 0,
      largeMaxMB: 0,
      largeW: 0,
      largeH: 0,
      wideW: 0,
      wideH: 0,
      largeReady: 0,
      largeShown: 0,
      largePaintMs: 0,
      largeUploadMs: 0,
      largeUploadMaxMs: 0,
      largeStorageMs: 0,
      largeMipMs: 0,
      largeMadeMs: 0,
      largeTexels: 0,
      largeMade: 0,
      largeReleased: 0,
    };
    this.large = {
      ship: -1,
      key: -1,
      feather: 0,
      askedAt: 0,
      used: 0,
      counted: false,
      levels: [newLevel(renderer), newLevel(renderer)],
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
      this.ranges.push({ start: 0, count: 0 });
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
    this.aMode = attr("aMode", 1);
    g.instanceCount = 0;
    // Placed in screen space by its own vertex shader: never culled, never measured.
    g.boundingSphere = new Sphere(new Vector3(), Number.POSITIVE_INFINITY);
    this.geometry = g;
    this.material = new RawShaderMaterial({
      glslVersion: GLSL3,
      vertexShader: VERTEX,
      fragmentShader: FRAGMENT,
      uniforms: {
        uAtlas: { value: this.atlas.texture },
        uAtlasSize: { value: 2048 },
        uViewport: { value: [1, 1] },
        uLarge: { value: this.large.levels[1].tex.texture },
        uLargeSize: { value: [1, 1] },
        uWide: { value: this.large.levels[0].tex.texture },
        uWideSize: { value: [1, 1] },
        uHole: { value: [0, 0, 0, 0] },
        uFeather: { value: 1 },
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

  /** Can drawings be made and shown: the workers there, and the atlas's storage had? If not, every ship stays as her glyph. */
  get available(): boolean {
    return this.pool.available && this.atlas.ok;
  }

  /**
   * After a lost context came back (the chart calls every layer's): the
   * atlas made again and every drawing forgotten, for what was on the GPU
   * went with the old context. The ships stand as their glyphs until the
   * workers have drawn what the eye wants again (review 1.1: before, the
   * layer went on showing drawings out of a dead texture).
   */
  restore(): void {
    // (The large drawing's storage went with the context: nothing to delete.)
    for (const level of this.large.levels) {
      if (level.tex.held) this.onLargeBytes?.(-level.tex.bytes);
      level.tex.forget();
    }
    this.clear();
    this.atlas.restore();
  }

  setShips(ships: SpriteShip[]): void {
    const reg = lookRegistry();
    this.ships = ships.slice(0, MAX_SHIPS);
    this.stats.noLook = 0;
    for (let i = 0; i < this.ships.length; i++) {
      const info = reg.byShip.get(this.ships[i].id);
      this.lookOf[i] = info ? info.index : -1;
      if (!info) this.stats.noLook++;
      this.scaleOf[i] = this.ships[i].scale;
      this.truckM[i] = (info?.truck ?? 50) * this.ships[i].scale;
    }
    this.stats.ships = this.ships.length;
  }

  /**
   * Scene 2's glyphs of these ships (`marks[i]` the mark of ship i, or -1;
   * `types[i]` its glyph type): each drawing comes in at its glyph's place
   * and scale (its waterline, and its trucks where the glyph's ink tops),
   * and its glyph shows `glyphAlpha` of what the layout laid, each frame,
   * through the glyph layer's veil (`Glyphs.veil`; the layout's data are
   * not touched). Its update must come after the glyph layout's and before
   * the glyphs' (`chart.add` order), so the glyph shows this frame what it
   * decides.
   */
  linkGlyphs(
    glyphs: Glyphs,
    marks: Int32Array,
    types: readonly string[],
  ): void {
    this.link = { glyphs, marks };
    glyphs.veil = new Float32Array(glyphs.drawn.alpha.length).fill(1);
    for (let i = 0; i < Math.min(MAX_SHIPS, types.length); i++)
      this.topOf[i] = glyphs.atlas.extents.get(types[i])?.top ?? 0.8;
  }

  /**
   * The hour every ship is to show (her sails, flags and light): each
   * crosses to it in her own time, the new drawings over the old, once they
   * are ready; until then she keeps what she shows.
   */
  setState(state: SpriteState): void {
    this.stateIndex = STATES.indexOf(state);
    this.stateWant.fill(this.stateIndex);
  }

  /**
   * The hour ship i is to show (a fleet's ships do not change their sails in
   * one moment), and how far her colour has come in (`keys.ts`, STAGE: the
   * finished print unless the scene says otherwise). The two are one code,
   * the hour's index and four times the stage, so a change of either
   * crosses as a change of the hour does, the new drawings over the old.
   */
  setShipState(i: number, state: SpriteState, stage = 0): void {
    this.stateWant[i] = STATES.indexOf(state) + 4 * stage;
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
        // Out of sight beyond half a screen from the frame's edges, or
        // beyond her own length (as her truck's height and more), were she
        // larger (session 60): close by, a large ship's anchor left the
        // margin while her bow still filled the frame's edge, and she was
        // dropped to nothing for a frame and came back as her glyph (the
        // San Francisco de Asís, 382 px, as the eye rounds the Santísima
        // Trinidad's bow going back: drawn down from 900 px to her glyph's
        // size and up again).
        const m = Math.max(
          0.5 * frame.height,
          (1.5 * this.truckM[i] * pxPerRadian) /
            (Math.max(depth, 1e-6) * this.mPerKm),
        );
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
    const shown = this.stateShown[i];
    // The hour and the colour's stage, one code (`setShipState`).
    const code = this.planning || shown < 0 ? this.stateWant[i] : shown;
    return packKey(
      this.lookOf[i],
      code & 3,
      hdg,
      bearing,
      dep,
      size,
      this.options.colour >= 0.5 ? STAGE_COLOUR[code >> 2] : 0,
    );
  }

  /**
   * Asks for a drawing unless it is ready. The frame's own asking (and a
   * hold's on a ship, at -1e6 and below) keeps it from eviction this frame
   * and the next; the plan's asking ahead marks it the plan's, with how
   * far ahead (its priority: `evict`).
   */
  private want(key: number, priority: number): void {
    if (!this.atlas.ok) return;
    // (A hold on a ship asks at -1e6 and below: `prefetchShip`,
    // `prefetchShipAt`; the plan's own, its first drawings among them,
    // above.)
    const ahead = this.planning && priority > -1e6;
    if (this.refused.size > 0) {
      const why = this.refused.get(key);
      if (why !== undefined) {
        // (Dropped for the plan for want of room: the frame's own asking
        // has it drawn again at once.)
        if (why !== "room" || ahead) return;
        this.refused.delete(key);
        this.noCellKeys--;
        this.stats.refused = this.refused.size;
      }
    }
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
        used: -1,
        plan: -1,
        far: 0,
      };
      this.sprites.set(key, sp);
    }
    if (!ahead) sp.used = this.frameNo;
    else if (sp.plan !== this.frameNo) {
      sp.plan = this.frameNo;
      sp.far = priority;
    } else sp.far = Math.min(sp.far, priority);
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
      bearing: p.bearing * BEARING_UNIT,
      depression: DEPRESSIONS[p.depression],
      truckPx: SIZE_PX[p.size],
      colour: p.colour,
    };
  }

  private wantView(i: number, v: View, dep: number, priority: number): void {
    for (let bi = 0; bi < 2; bi++) {
      if (bi === 1 && v.wb <= 0) continue;
      const b = bi === 0 ? v.b0 : v.b1;
      this.want(this.keyOf(i, v.hdg, binUnits(b), dep, v.c0), priority);
      if (v.wc > 0)
        this.want(this.keyOf(i, v.hdg, binUnits(b), dep, v.c1), priority + 5);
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
    this.planning = true;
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
    this.planning = false;
  }

  /**
   * `prefetch` for a moment still to come on a scene's clock: the ships
   * where they will be then (`x`, `y` world km, `heading` degrees, in the
   * ships' order) and, with `states`, in the hour each will show (an index
   * of STATES). Nothing of the layer's own state changes: each ship is put
   * there for the reckoning and back. `lean`: only each ship's one main
   * drawing there (a far point of the plan: the whole set of every point
   * ahead is more than the atlas holds, and the drawings then pushed each
   * other out before they were shown).
   */
  prefetchAt(
    eye: Vector3,
    target: Vector3,
    fov: number,
    rank: number,
    x: ArrayLike<number>,
    y: ArrayLike<number>,
    heading: ArrayLike<number>,
    states?: ArrayLike<number>,
    lean = false,
    most = 3,
    first = false,
    firstAt = NEXT_PRIORITY,
  ): void {
    const v = this.scratch;
    const d = this.dir.subVectors(target, eye).normalize();
    const aspect = this.width / Math.max(1, this.height);
    const half = Math.atan(Math.tan((fov * DEG) / 2) * Math.hypot(1, aspect));
    const cosMax = Math.cos(Math.min(Math.PI / 2, half + 10 * DEG));
    const pxPerRadian = this.height / (2 * Math.tan((fov * DEG) / 2));
    this.planning = true;
    for (let i = 0; i < this.ships.length; i++) {
      if (this.lookOf[i] < 0) continue;
      const tx = x[i] - eye.x;
      const ty = y[i] - eye.y;
      const tz = -eye.z;
      const len = Math.hypot(tx, ty, tz);
      if ((tx * d.x + ty * d.y + tz * d.z) / len < cosMax) continue;
      const sh = this.ships[i];
      const x0 = sh.x;
      const y0 = sh.y;
      const h0 = sh.heading;
      const s0 = this.stateWant[i];
      sh.x = x[i];
      sh.y = y[i];
      sh.heading = heading[i];
      if (states) this.stateWant[i] = states[i];
      this.viewOf(i, eye, pxPerRadian, null, v);
      if (v.truckPx >= this.options.handover[0] * 0.8) {
        if (lean)
          // The one drawing she will show most of: the nearer bearing, at
          // the size under her own. `first`: before the frame's own second
          // and third of each ship, not after them.
          this.want(
            this.keyOf(
              i,
              v.hdg,
              binUnits(v.wb > 0.5 ? v.b1 : v.b0),
              v.dep,
              Math.min(v.c0, most),
            ),
            first ? firstAt - v.truckPx : 1000 * rank - v.truckPx,
          );
        else this.wantView(i, v, v.dep, 1000 * rank - v.truckPx);
      }
      sh.x = x0;
      sh.y = y0;
      sh.heading = h0;
      this.stateWant[i] = s0;
    }
    this.planning = false;
  }

  /**
   * Asks ahead, first of all, for ship i's atlas drawings as an eye at
   * `eye` (world km, `fov`) will see her where and as a moment to come will
   * have her (world km, degrees, the hour's and the colour's code), and
   * keeps them from being given up while it is called: a close-up's ship
   * at the pose the flight rests in, so that she has her drawing whenever
   * the camera comes there, however fast. No hold on her as `prefetchShip`
   * takes (`focus`).
   */
  prefetchShipAt(
    i: number,
    eye: Vector3,
    fov: number,
    x: number,
    y: number,
    heading: number,
    state: number,
  ): void {
    const sh = this.ships[i];
    const x0 = sh.x;
    const y0 = sh.y;
    const h0 = sh.heading;
    const s0 = this.stateWant[i];
    sh.x = x;
    sh.y = y;
    sh.heading = heading;
    this.stateWant[i] = state;
    const v = this.scratch;
    const pxPerRadian = this.height / (2 * Math.tan((fov * DEG) / 2));
    this.viewOf(i, eye, pxPerRadian, null, v);
    this.planning = true;
    // Her own-bearing drawing there alone: it is what she shows at that
    // rest, and what she shows coming to it if nothing else is ready
    // (`nearestOf`). The mix of two bearings behind it, asked for here
    // too until session 59, held two more cells of the largest size through
    // most of the review, of the atlas's twelve.
    this.want(this.fineKey(i, v, v.dep), -2e6);
    this.planning = false;
    sh.x = x0;
    sh.y = y0;
    sh.heading = h0;
    this.stateWant[i] = s0;
  }

  /** Asks first of all for ship i's drawings as an eye at `eye` (world km, `fov`) will see her. */
  prefetchShip(i: number, eye: Vector3, fov: number): void {
    const v = this.scratch;
    const pxPerRadian = this.height / (2 * Math.tan((fov * DEG) / 2));
    this.viewOf(i, eye, pxPerRadian, null, v);
    this.planning = true;
    this.wantView(i, v, v.dep, -1e6);
    this.want(this.fineKey(i, v, v.dep), -2e6);
    this.planning = false;
    this.focusShip = i;
  }

  /** Ends the fly-to's hold on ship i's own-bearing drawing. */
  unfocus(): void {
    this.focusShip = -1;
  }

  /** Holds ship i's own-bearing drawing whatever her motion (a close-up's ship, as the fly-to's), without asking ahead. */
  focus(i: number): void {
    this.focusShip = i;
  }

  /**
   * The large drawing (`large.ts`): wanted for ship i as the closest frame
   * of a close view will show her, an eye at `eye` looking at `target`
   * (world km) through `fov`. Called every frame while the close view is
   * near, before the camera comes. Two drawings are asked of the painters,
   * first of all: the whole of her at LARGE_WIDE times the atlas's largest
   * size (or at that frame's own, if that is less), and, where that frame
   * shows her larger still, the part of her it shows, with a margin, at
   * that frame's own size, a texel a device pixel. They are let go when
   * this has not been called for LARGE_KEEP frames, or is called for
   * another ship, view or screen size. One ship at a time. Nothing is asked
   * where the atlas's own largest drawing already has a texel a device
   * pixel (a fly-to on a screen of 1920 × 1080 device px or less). True
   * once what was asked is ready.
   *
   * With `x`, `y`, `heading` and `state`, she is reckoned where and as that
   * frame will have her (world km, degrees, the hour's and the colour's
   * code: `setShipState`), put there for the reckoning and back, as
   * `prefetchAt` does.
   */
  wantLarge(
    i: number,
    eye: Vector3,
    target: Vector3,
    fov: number,
    x?: number,
    y?: number,
    heading?: number,
    state?: number,
  ): boolean {
    const L = this.large;
    if (!this.atlas.ok || i < 0 || this.lookOf[i] < 0) return false;
    const v = this.scratch;
    const pxPerRadian = this.height / (2 * Math.tan((fov * DEG) / 2));
    // The frame's own scale and her anchor's place in it: by her depth
    // along the view's axis, as the frame reckons them (`viewOf` with a
    // frame); the camera has no roll.
    const sh = this.ships[i];
    const x0 = sh.x;
    const y0 = sh.y;
    const h0 = sh.heading;
    const s0 = this.stateWant[i];
    if (x !== undefined) sh.x = x;
    if (y !== undefined) sh.y = y;
    if (heading !== undefined) sh.heading = heading;
    if (state !== undefined) this.stateWant[i] = state;
    this.viewOf(i, eye, pxPerRadian, null, v);
    const f = this.dir.subVectors(target, eye).normalize();
    const flat = Math.hypot(f.x, f.y);
    const rx = sh.x - eye.x;
    const ry = sh.y - eye.y;
    const rz = -eye.z;
    const depth = rx * f.x + ry * f.y + rz * f.z;
    const truck =
      depth > 1e-6 ? (this.truckM[i] * pxPerRadian) / (depth * this.mPerKm) : 0;
    this.sizeView(v, truck);
    this.planning = true;
    const key = this.fineKey(i, v, v.dep);
    this.planning = false;
    sh.x = x0;
    sh.y = y0;
    sh.heading = h0;
    this.stateWant[i] = s0;
    if (flat < 1e-6 || truck <= SIZE_PX[3] * LARGE_OVER) {
      if (L.ship === i) this.releaseLarge();
      return false;
    }
    const ex = f.y / flat;
    const ey = -f.x / flat;
    const across = rx * ex + ry * ey;
    const up = rx * (ey * f.z) + ry * (-ex * f.z) + rz * (ex * f.y - ey * f.x);
    const ax = this.width / 2 + (pxPerRadian * across) / depth;
    const ay = this.height / 2 - (pxPerRadian * up) / depth;
    const margin = Math.round(LARGE_MARGIN * this.height);
    const [whole, part] = L.levels;
    const most = part.tex.maxSize;
    const cw = Math.min(most, this.width + 2 * margin);
    const ch = Math.min(most, this.height + 2 * margin);
    const cx = Math.floor(-ax - margin);
    const cy = Math.floor(-ay - margin);
    // The whole of her, and the frame's part where the frame shows her
    // larger than that.
    const wide = Math.min(truck, SIZE_PX[3] * LARGE_WIDE);
    const close = truck > wide * LARGE_OVER;
    L.used = this.frameNo;
    const same =
      L.ship === i &&
      L.key === key &&
      Math.abs(whole.truckPx - wide) <= 0.005 * wide &&
      part.want === close &&
      (!close ||
        (part.cw === cw &&
          part.ch === ch &&
          Math.abs(part.truckPx - truck) <= 0.005 * truck &&
          Math.abs(part.cx - cx) <= 2 &&
          Math.abs(part.cy - cy) <= 2));
    if (!same) {
      this.releaseLarge();
      L.ship = i;
      L.key = key;
      L.feather = margin * LARGE_FEATHER;
      L.askedAt = performance.now();
      L.used = this.frameNo;
      L.counted = false;
      // (The whole of her: the painter cuts the part asked to her own box.)
      this.askLevel(
        whole,
        true,
        wide,
        -LARGE_WHOLE,
        -LARGE_WHOLE,
        2 * LARGE_WHOLE,
        2 * LARGE_WHOLE,
      );
      this.askLevel(part, close, truck, cx, cy, cw, ch);
    }
    let ready = true;
    for (let n = 0; n < 2; n++) {
      const level = L.levels[n];
      if (!level.want) continue;
      if (!level.tex.ready) ready = false;
      if (
        !level.asked ||
        this.pool.touch(level.job, LARGE_PRIORITY + n, this.frameNo) ||
        !this.pool.available
      )
        continue;
      const p = unpackKey(key, this.parts);
      const look = lookRegistry().looks[p.look];
      if (look)
        this.pool.ask(
          level.job,
          {
            ...this.askOf(look.ship, p),
            truckPx: level.truckPx,
            crop: { x: level.cx, y: level.cy, w: level.cw, h: level.ch },
          },
          LARGE_PRIORITY + n,
          this.frameNo,
        );
    }
    return ready;
  }

  /** Sets one of the large drawing's two as wanted (or not), to be asked of the painters. */
  private askLevel(
    level: LargeLevel,
    want: boolean,
    truckPx: number,
    cx: number,
    cy: number,
    cw: number,
    ch: number,
  ): void {
    level.want = want;
    level.truckPx = truckPx;
    level.cx = cx;
    level.cy = cy;
    level.cw = cw;
    level.ch = ch;
    level.job = want ? LARGE_KEY + ++this.largeSerial : -1;
    level.asked = want;
    level.refused = false;
    level.shown = 0;
  }

  /** The large drawing's first write, made ahead (`LargeTexture.warm`); the main thread's ms. */
  warmLarge(): number {
    return this.large.levels[0].tex.warm();
  }

  /** Lets the large drawing go: its storage deleted, its asking forgotten. */
  releaseLarge(): void {
    const L = this.large;
    let held = false;
    for (const level of L.levels) {
      if (level.tex.held) {
        this.onLargeBytes?.(-level.tex.bytes);
        level.tex.release();
        held = true;
      }
      level.want = false;
      level.job = -1;
      level.asked = false;
      level.refused = false;
      level.shown = 0;
      level.truckPx = 0;
    }
    if (held) this.stats.largeReleased++;
    L.ship = -1;
    L.key = -1;
    this.stats.largeMB = 0;
    this.stats.largeReady = 0;
    this.stats.largeShown = 0;
    this.stats.largeTexels = 0;
  }

  /** The painter's answer for a large drawing: taken if it is one still wanted. */
  private landLarge(key: number, reply: PaintReply): void {
    const L = this.large;
    const [whole, part] = L.levels;
    const st = this.stats;
    // (Counted with the atlas's drawings, so the count of what the workers
    // drew still closes, `pass-measure.mjs`: one taken is an upload; one
    // that lands after it was let go was drawn and thrown away.)
    if ((whole.job !== key && part.job !== key) || !reply.ok) {
      if (reply.ok) this.pool.stats.discarded++;
      else st.painterErrors++;
      if (whole.job === key) whole.refused = !reply.ok;
      if (part.job === key) part.refused = !reply.ok;
      if (whole.job === key) whole.asked = false;
      if (part.job === key) part.asked = false;
      return;
    }
    const n = whole.job === key ? 0 : 1;
    const level = n === 0 ? whole : part;
    if (!level.asked) {
      this.pool.stats.discarded++;
      return;
    }
    level.asked = false;
    st.uploads++;
    if (
      !reply.ok ||
      !reply.pixels ||
      !level.tex.begin(
        reply.pixels,
        reply.w,
        reply.h,
        reply.ox,
        reply.oy,
        reply.k,
      )
    ) {
      // Not asked for again while the same one is wanted: she keeps her atlas drawing.
      level.refused = true;
      st.painterErrors++;
      return;
    }
    this.onLargeBytes?.(level.tex.bytes);
    st.largePaintMs = n === 0 ? reply.ms : st.largePaintMs + reply.ms;
    if (n === 0) {
      st.wideW = reply.w;
      st.wideH = reply.h;
    } else {
      st.largeW = reply.w;
      st.largeH = reply.h;
    }
    st.largeMB = (L.levels[0].tex.bytes + L.levels[1].tex.bytes) / 1048576;
    st.largeMaxMB = Math.max(st.largeMaxMB, st.largeMB);
    const size = this.material.uniforms[n === 0 ? "uWideSize" : "uLargeSize"]
      .value as number[];
    size[0] = reply.w;
    size[1] = reply.h;
  }

  /** The large drawing this frame, for checks: the ship's index, its twin's key, the size of the closest frame's drawing, and whether it is asked for, refused, ready and shown. */
  largeInfo(): {
    ship: number;
    key: number;
    truckPx: number;
    asked: boolean;
    refused: boolean;
    ready: boolean;
    shown: number;
  } {
    const L = this.large;
    const [whole, part] = L.levels;
    return {
      ship: L.ship,
      key: L.key,
      truckPx: part.want ? part.truckPx : whole.truckPx,
      asked: whole.asked || part.asked,
      refused: whole.refused || part.refused,
      ready: L.ship >= 0 && whole.tex.ready && (!part.want || part.tex.ready),
      shown: part.want ? Math.min(whole.shown, part.shown) : whole.shown,
    };
  }

  /**
   * The key of ship i's drawing at her own bearing, at the drawn size above
   * her size on screen: the bearing in steps small enough that a change
   * moves her ends by under two device px (191° over her drawn height in
   * px, between half a degree and six).
   */
  private fineKey(i: number, v: View, dep: number): number {
    const step = Math.min(6, Math.max(0.5, 191 / Math.max(1, v.truckPx)));
    const units = Math.max(2, Math.round(step / BEARING_UNIT));
    const full = 360 / BEARING_UNIT;
    const b = (Math.round(v.bearing / BEARING_UNIT / units) * units) % full;
    const size = v.wc > 0 ? v.c1 : v.c0;
    return this.keyOf(i, v.hdg, b, dep, size);
  }

  /** Ship i's index by her id, or -1. */
  indexOf(id: string): number {
    return this.ships.findIndex((s) => s.id === id);
  }

  /** The eye's depression step and bearing for ship i this frame (for tests). */
  viewInfo(i: number): {
    dep: number;
    depression: number;
    bearing: number;
    truckPx: number;
  } {
    const v = this.views[i];
    return {
      dep: this.depShown[i],
      depression: v.depression,
      bearing: v.bearing,
      truckPx: v.truckPx,
    };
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
    this.releaseLarge();
    this.readyCount = 0;
    this.refused.clear();
    this.noCellKeys = 0;
    this.stats.refused = 0;
    this.pool.cancel();
    this.drawAlpha.fill(0);
    this.drawnAlpha.fill(0);
    this.grow.fill(0);
    this.growV.fill(0);
    this.glyphAlpha.fill(1);
    this.glyphShown.fill(1);
    this.depShown.fill(-1);
    this.hdgShown.fill(-1);
    this.stateShown.fill(-1);
    this.shownId.fill(Number.NaN);
    this.curRefs.fill(null);
    this.oldRefs.fill(null);
    this.fade.fill(2);
    this.gRatio.fill(Number.NaN);
    this.fineShown.fill(0);
    this.nearRef.fill(null);
    this.lastOwn.fill(0);
    this.ownRate.fill(0);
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
    // A step of the chart's quality ladder changes the frame's pixel ratio
    // (1.5 to 1.25, 1.0, 0.85 at most) and with it every ship's size in
    // device px at once: the drawings' sizes, the handover, the near
    // drawing's bounds and the large drawing's own size all followed, so a
    // step showed some ships another drawing, sent some back to their
    // glyphs, and had the large drawing made again (scripts/dev/quality-
    // step.mjs, session 60). They are reckoned in the top rung's px; only
    // the quads are the frame's own. At the top rung `ref` is exactly 1.
    this.ref = frame.dpr > 0 ? chartPixelRatio(0) / frame.dpr : 1;
    this.width = frame.width * this.ref;
    this.height = frame.height * this.ref;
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
        frame.pxPerRadian * this.ref,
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
      this.drawnAlpha[i] = 0;
      order.push(i);
    }
    // Far to near, so nearer drawings lie over farther ones.
    order.sort(this.byDepth);
    const link = this.link;
    const rest = this.resting;
    // Without the atlas's storage no drawing can be shown: glyphs alone.
    const usable = this.atlas.ok;

    for (let n = 0; n < order.length; n++) {
      const i = order[n];
      const v = this.views[i];
      if (!usable || this.lookOf[i] < 0 || !v.visible) {
        this.drawAlpha[i] = 0;
        this.grow[i] = 0;
        this.growV[i] = 0;
        this.glyphAlpha[i] = 1;
        this.glyphShown[i] = 1;
        this.dispTruck[i] = 0;
        this.gRatio[i] = Number.NaN;
        this.shownId[i] = Number.NaN;
        this.fade[i] = 2;
        this.hdgShown[i] = -1;
        this.stateShown[i] = -1;
        this.fineShown[i] = 0;
        this.nearRef[i] = null;
        this.lastOwn[i] = 0;
        this.ownRate[i] = 0;
        continue;
      }
      // Her glyph this frame, as her drawing takes its scale and place:
      // its scale over her own and its waterline from her own place. While
      // she shows, her drawing follows them on a critically damped spring,
      // which starts from rest: a first-order ease starts at full speed,
      // and stepped her size by up to a tenth of her height in the frame
      // the layout laid her glyph out again (review 2.3, its first cause).
      // While the layout lays her glyph out of sight the spring's aim is
      // her own scale and place: the frame at a scroll position is then
      // the same however the reader came to it, her true size in the
      // view (stage A's review, 4.2, the owner's answer: the aim stayed
      // where the glyph was last seen, and a ship stood drawn at 0.24, 4.9
      // or 25.4 px at one place by the way the reader came). While she
      // does not show she takes her aim at once.
      const unseen = this.drawAlpha[i] <= 0.001;
      if (link) {
        const m = link.marks[i];
        const h = m >= 0 ? link.glyphs.drawn.height[m] : 0;
        const laid = h > 0.5 && link.glyphs.drawn.alpha[m] >= 0.05;
        const fresh = Number.isNaN(this.gRatio[i]);
        if (laid) {
          const p = this.v3
            .set(link.glyphs.drawn.x[m], link.glyphs.drawn.y[m], 0)
            .project(frame.camera);
          const gx = ((p.x + 1) / 2) * frame.width;
          const gy = ((1 - p.y) / 2) * frame.height - GLYPH_FOOT * h;
          // (Her glyph's height is the frame's own px; her scale the top
          // rung's.)
          this.gRatioT[i] =
            (this.topOf[i] * h * this.ref) / this.truckM[i] / v.s;
          this.gOffXT[i] = gx - v.sx;
          this.gOffYT[i] = gy - v.sy;
        } else {
          this.gRatioT[i] = 1;
          this.gOffXT[i] = 0;
          this.gOffYT[i] = 0;
        }
        if (fresh || rest || unseen) {
          this.gRatio[i] = this.gRatioT[i];
          this.gOffX[i] = this.gOffXT[i];
          this.gOffY[i] = this.gOffYT[i];
          this.gRatioV[i] = 0;
          this.gOffXV[i] = 0;
          this.gOffYV[i] = 0;
        } else if (!unseen) {
          // (Held to what her drawn size's logarithm may change its speed
          // by, as the growth is: GLYPH_JERK.)
          const gw = this.grow[i];
          const was = this.gRatio[i] + (1 - this.gRatio[i]) * gw;
          this.gRatio[i] = this.follow(
            this.gRatio[i],
            this.gRatioV[i],
            this.gRatioT[i],
            GLYPH_W,
            gw < 0.98
              ? (GLYPH_JERK * was) / (1 - gw)
              : Number.POSITIVE_INFINITY,
            dt,
          );
          this.gRatioV[i] = this.springV;
          this.gOffX[i] = this.spring(
            this.gOffX[i],
            this.gOffXV[i],
            this.gOffXT[i],
            GLYPH_W,
            dt,
          );
          this.gOffXV[i] = this.springV;
          this.gOffY[i] = this.spring(
            this.gOffY[i],
            this.gOffYV[i],
            this.gOffYT[i],
            GLYPH_W,
            dt,
          );
          this.gOffYV[i] = this.springV;
        }
      } else {
        this.gRatio[i] = 1;
        this.gOffX[i] = 0;
        this.gOffY[i] = 0;
      }
      // The depression step: kept until the eye is well into the next one
      // (a deliberate departure from "one scroll position, one frame":
      // without it a ship near a step's edge would cross from one drawing
      // to the other and back as the reader's hand wavers; at rest, for
      // frames and checks, the eye's own step: review 1.6).
      const shown = this.depShown[i];
      // The fly-to's ship takes the eye's own step: she must show the
      // drawing made for the glide's end at its end.
      if (shown < 0 || i === this.focusShip || rest) this.depShown[i] = v.dep;
      else if (v.dep !== shown && this.fade[i] >= 1) {
        const mid = (DEPRESSIONS[shown] + DEPRESSIONS[v.dep]) / 2;
        if (Math.abs(v.depression - mid) > 0.6) this.depShown[i] = v.dep;
      }
      const dep = this.depShown[i];
      // Her heading's step and her hour (review 1.15): what she shows is
      // kept until the crossing before it is done and, for the
      // heading, until she is well into the next step; then her view takes
      // the new one, whose drawings cross over the old once they are ready
      // (the choice's id below holds both). At rest, and while she shows
      // nothing, the view's own at once.
      const hdgOwn = v.hdg;
      const fresh = this.drawAlpha[i] <= 0.001;
      const hs = this.hdgShown[i];
      if (hs < 0 || rest || fresh || i === this.focusShip)
        this.hdgShown[i] = hdgOwn;
      else if (hdgOwn !== hs && this.fade[i] >= 2) {
        const off = Math.abs(
          ((((this.ships[i].heading - hs * HEADING_STEP) % 360) + 540) % 360) -
            180,
        );
        if (off > HEADING_STEP / 2 + HEADING_HOLD) this.hdgShown[i] = hdgOwn;
      }
      v.hdg = this.hdgShown[i];
      const ss = this.stateShown[i];
      if (
        ss < 0 ||
        rest ||
        fresh ||
        (ss !== this.stateWant[i] && this.fade[i] >= 2)
      )
        this.stateShown[i] = this.stateWant[i];
      // How fast her bearing turns (the eye passing her), degrees a second.
      const lb = this.lastBearing[i];
      if (dt > 0 && !Number.isNaN(lb)) {
        let d = Math.abs(v.bearing - lb);
        if (d > 180) d = 360 - d;
        this.turnRate[i] += (d / dt - this.turnRate[i]) * Math.min(1, dt * 8);
      }
      this.lastBearing[i] = v.bearing;
      if (rest) this.turnRate[i] = 0;
      // The handover: shown at her glyph's scale and place when she comes
      // in, then grown to her own as the eye comes nearer.
      const own = v.truckPx;
      // How fast she grows on screen (the eye coming at her, a lens
      // narrowing), a second, of her size's logarithm.
      const lo = this.lastOwn[i];
      if (dt > 0 && lo > 0)
        this.ownRate[i] +=
          (Math.log(own / lo) / dt - this.ownRate[i]) * Math.min(1, dt * 10);
      this.lastOwn[i] = own;
      if (rest) this.ownRate[i] = 0;
      const growing = Math.max(0, this.ownRate[i]);
      // (A ship not yet seen takes the growth she comes in at in this very
      // frame, as the spring below sets it for the next (session 60): a
      // drawing that comes in fast showed its first frame at the growth she
      // had while unseen, the San Francisco de Asís at her glyph's 29 px
      // where her own was 360, and her own the frame after.)
      const g =
        this.drawAlpha[i] <= UNSEEN
          ? this.gliding
            ? 1
            : smooth(hB, 2 * hB, own)
          : this.grow[i];
      const ratio = this.gRatio[i] + (1 - this.gRatio[i]) * g;
      const sDisp = v.s * ratio;
      const ax = v.sx + this.gOffX[i] * (1 - g);
      const ay = v.sy + this.gOffY[i] * (1 - g);
      this.sizeView(v, this.truckM[i] * sDisp);
      // Where her glyph is laid out of sight (a lesser ship yields to
      // another on screen, scene 2's rule), her drawing stays down to a
      // smaller size rather than hand her back to nothing.
      const yielded =
        link && link.marks[i] >= 0
          ? link.glyphs.drawn.alpha[link.marks[i]] < 0.5
          : false;
      const from = yielded ? hA * 0.55 : hA;
      const big = own >= from * 0.8;
      // A ship that shows her own-bearing drawing, seen steadily, does not
      // ask for the mix of two bearings behind it: four drawings a ship
      // that nothing showed, and at rest in a close-up's closest frame
      // three cells of the largest size a ship where the atlas has twelve
      // (the drawings refused for want of a cell). Once the eye turns
      // about her faster, or her own-bearing drawing is not to be had, the
      // mix is asked for again, and she keeps what she shows meanwhile.
      const steady =
        this.fineShown[i] === 1 &&
        v.truckPx >= FINE_PX &&
        (this.turnRate[i] < FINE_RATE * FINE_STEADY || i === this.focusShip);
      // A ship that shows nothing has the one drawing she will show most
      // of asked for before any other ship's second, third and fourth: by
      // her size alone, the largest ships' four each came before the first
      // of a ship that had only her glyph.
      if (big && Number.isNaN(this.shownId[i]))
        this.want(
          this.keyOf(
            i,
            v.hdg,
            binUnits(v.wb > 0.5 ? v.b1 : v.b0),
            dep,
            v.wc > 0.5 ? v.c1 : v.c0,
          ),
          FIRST_PRIORITY - own,
        );
      if (big && !steady) {
        this.wantView(i, v, dep, -own);
        // The step her heading is coming to, asked for behind this one's.
        if (hdgOwn !== v.hdg) {
          v.hdg = hdgOwn;
          this.wantView(i, v, dep, 40 - own);
          v.hdg = this.hdgShown[i];
        }
      }
      // What she can show: one drawing at her own bearing when she is large
      // and seen steadily (or flown to); else the coarse mix; else, while
      // her new bearing is drawn, what she showed last frame.
      let refs = this.refs;
      let w = this.w4;
      // The coarse mix's id: its depression step, her heading's step and her hour.
      let id = -1 - (dep + 8 * (v.hdg + 32 * this.stateShown[i]));
      let ready = false;
      let own1 = 0;
      const focus = i === this.focusShip;
      if (
        big &&
        v.truckPx >= FINE_PX &&
        (this.turnRate[i] < FINE_RATE || focus)
      ) {
        const fk = this.fineKey(i, v, dep);
        this.want(fk, focus ? -2e6 : 100 - v.truckPx);
        const sp = this.sprites.get(fk);
        let pick: Sprite | null = sp?.ready ? sp : null;
        // While the next one is drawn, the one shown stays if still near.
        if (!pick && this.shownId[i] >= 0) {
          const cur = this.sprites.get(this.shownId[i]);
          if (cur?.ready && cur.cell && this.nearBearing(cur.key, v, dep))
            pick = cur;
        }
        if (pick) {
          this.fineRefs[0] = pick;
          refs = this.fineRefs;
          w = this.fineW;
          id = pick.key;
          ready = true;
          own1 = 1;
          this.complete[i] = 1;
        }
      }
      this.fineShown[i] = own1;
      if (!ready && big) {
        ready = this.readyWeights(i, v, dep, this.w4, this.refs);
        this.complete[i] = ready && this.wasComplete ? 1 : 0;
      }
      if (!ready && big && this.drawAlpha[i] > 0.001 && this.holdable(i, v)) {
        // A held choice is a choice of its own: the fresh one crosses over it.
        for (let k = 0; k < 4; k++) {
          this.refs[k] = this.curRefs[i * 4 + k];
          this.w4[k] = this.curW[i * 4 + k];
        }
        refs = this.refs;
        w = this.w4;
        id = HELD;
        ready = true;
      }
      // A close-up's ship with nothing of this view ready and nothing shown
      // to keep (the eye came to her faster than her drawings: 800 px a
      // second, back from the approach): the nearest drawing of hers that
      // is on the GPU, which the close-up keeps there (`prefetchShipAt`),
      // rather than her glyph at four hundred metres; her own crosses over
      // it when it comes.
      // And any ship large enough for a drawing, the same within bounds
      // (NEAR_BEARING and after): a close-up's long lens brings ships two
      // kilometres off to two hundred pixels in a second, the eye that
      // rounds a bow has every ship about it on a new bearing every few
      // frames, and one that had not been on screen had nothing to keep:
      // her glyph stood for up to 0.8 s while the painters went after views
      // already past (the review at 300 px a second, screens 15.0 to 15.5).
      if (!ready && big && (focus || own >= from)) {
        const near = focus ? this.nearestOf(i, v, true) : this.nearOf(i, v);
        if (near) {
          this.fineRefs[0] = near;
          refs = this.fineRefs;
          w = this.fineW;
          id = near.key;
          ready = true;
        }
      }
      // And a ship well past the handover (twice its end) that still has
      // nothing keeps what she showed, however far the eye has gone round
      // her, as a close-up's own ship does: without it she was handed back
      // to her glyph, and a drawing goes out at its glyph's size, so the
      // Bucentaure, 278 px tall as the eye rounded the Santísima
      // Trinidad's bow, was drawn down to 84 px and grew again when her
      // new bearing's drawings came (25 jerks of size in one pass, and a
      // ship "drawn at 0.35 of her own" in the pass script's words; seen
      // in part 3's records too, at 0.45).
      if (
        !ready &&
        big &&
        own >= 2 * hB &&
        this.drawAlpha[i] > 0.001 &&
        this.kept(i)
      ) {
        for (let k = 0; k < 4; k++) {
          this.refs[k] = this.curRefs[i * 4 + k];
          this.w4[k] = this.curW[i * 4 + k];
        }
        refs = this.refs;
        w = this.w4;
        id = HELD;
        ready = true;
      }
      // One crossing at a time (review 1.15): a new choice waits until the
      // crossing under way is done, she keeping what she shows meanwhile (a
      // third of a second at most). Cut short, a crossing let go in one
      // frame of what it was crossing from, and of half of what was coming
      // in: a ship that turns, or an eye that goes round her, brings a new
      // choice every few frames. Not the fly-to's ship: she shows the
      // glide's end's drawing the frame it is ready.
      if (
        ready &&
        !rest &&
        !focus &&
        this.fade[i] < 2 &&
        id !== this.shownId[i] &&
        !Number.isNaN(this.shownId[i]) &&
        this.kept(i)
      ) {
        for (let k = 0; k < 4; k++) {
          this.refs[k] = this.curRefs[i * 4 + k];
          this.w4[k] = this.curW[i * 4 + k];
        }
        refs = this.refs;
        w = this.w4;
        id = this.shownId[i];
      }
      const want = ready && own >= from ? 1 : 0;
      const da = this.drawAlpha[i];
      // A ship well past the handover that shows nothing, neither her
      // drawing nor a glyph laid out for her, shows her drawing at once,
      // as at rest (session 61): there is nothing on screen for it to cross
      // over. So a ship coming in over the frame's edge as the eye turns to
      // her, already large: the close-up's own ship as a pass back enters
      // her glide from its far side (the Victory at 174 px at screen 13.34,
      // the Santísima Trinidad at 500 px at 16.4) came in from nothing at
      // ten a second, crossed the edge under half in, and her glyph, laid
      // out for her the frame she was in, stood for a frame or two.
      const unshown =
        da <= UNSEEN && !(this.layoutAlpha[i] > 0.01) && !Number.isNaN(own);
      if (rest || (want > 0 && own >= 2 * hB && unshown))
        this.drawAlpha[i] = want;
      // (A close-up's ship comes in faster: the eye turns to her and
      // glides in at once, a quarter of a second at 800 px a second; and
      // as fast as any ship of her size, if that is faster.)
      // And any ship as fast as she grows: her drawing begins to come in
      // at the handover's size, and at a quarter of a second for it she was
      // past the size at which a glyph is small for her before it was half
      // in, on every fast pass and in every close-up's glide (some six
      // frames a ship: most of the share of large ships seen as glyphs at
      // 800 px a second before the close-ups were made).
      // And a ship past the handover faster by her size, as fast as at the
      // fastest growth at twice its end (session 60): she is not small for a
      // glyph, and coming into the
      // frame already large (by its near edge on a pass back, or out of a
      // close-up's glide entered from its far side) with her drawing
      // ready, she stood as her glyph for seven or eight frames while it
      // came in at four a second: most of the share of large ships seen as
      // glyphs on the passes back, with two painters or four alike.
      else if (want > da) {
        const bySize = Math.min(
          IN_MOST,
          Math.max(
            IN_GROW * growing,
            4 +
              (IN_MOST - 4) *
                Math.min(1, Math.max(0, (own - hA) / (2 * hB - hA))),
          ),
        );
        this.drawAlpha[i] = Math.min(
          1,
          da + dt * (focus ? Math.max(10, bySize) : bySize),
        );
      } else if (want < da) {
        // Her glyph back first (it shows from the next frame), then she goes.
        if (this.glyphShown[i] >= 0.999)
          this.drawAlpha[i] = Math.max(0, da - dt * 6);
      }
      // She grows only once wholly in, and shrinks back with the eye, on a
      // critically damped spring (so the growth's speed never steps). Well
      // past the handover she is not to stay smaller than her own size
      // allows (a fast glide toward her): while she comes in, the spring's
      // aim is that least growth, and a drawing that comes late, the eye
      // already near, starts from it while it is not yet seen (so it
      // comes in at her own size, not at a far glyph's). The least growth
      // is an aim and not a stop: as a stop it followed the eye, and at
      // 800 px/s it carried her size up in six frames and let it go at
      // once (5 to 9 device px in a frame: review 2.3, its second cause).
      const full = want > 0 && this.drawAlpha[i] >= 0.999;
      // (In a fly-to's glide her own size from the first: `gliding`.)
      const least = want > 0 ? (this.gliding ? 1 : smooth(hB, 2 * hB, own)) : 0;
      let g0 = g;
      let gv = this.growV[i];
      // (Set, not only raised: a ship whose drawing had gone out and came
      // back kept the growth she went out with, so a drawing that came in
      // again under the handover's end came in at her own size and was
      // drawn down to her glyph's while it came: thirteen jerks of size at
      // one place of a pass, session 59.)
      if (da <= UNSEEN) {
        g0 = least;
        gv = 0;
      }
      const gt = full && !this.gliding ? smooth(hA, hB, own) : least;
      // The spring is stiffer the further she is past the handover (a fast
      // eye must not leave her small as she passes), and its pull is held
      // to what her drawn size's logarithm may change its speed by.
      const most =
        this.gRatio[i] < 0.999
          ? (GROW_JERK * ratio) / (1 - this.gRatio[i])
          : Number.POSITIVE_INFINITY;
      const gn = this.follow(
        g0,
        gv,
        gt,
        GROW_W * (1 + GROW_FAST * least),
        most,
        dt,
      );
      gv = gn <= 0 || gn >= 1 ? 0 : this.springV;
      this.grow[i] = rest ? gt : Math.min(1, Math.max(0, gn));
      this.growV[i] = rest ? 0 : gv;
      // The glyph goes out under her once she is wholly in and growing, and
      // comes back whenever she is not: as the other changes do, never by
      // more than a tenth in a frame of a sixtieth of a second. (A drawing
      // that came late, the eye already near, is whole with its growth
      // far gone: its glyph went out in the one frame, 1 to 0, under a
      // drawing larger than itself; found in session 53.) A glyph coming
      // back is whole before her drawing begins to go (above). At rest, at
      // once.
      const glyphTo =
        want > 0 && this.drawAlpha[i] >= 0.999
          ? 1 - smooth(0.08, 0.4, this.grow[i])
          : 1;
      const glyphNow = this.glyphShown[i];
      const glyphStep = dt * GLYPH_RATE;
      this.glyphAlpha[i] = rest
        ? glyphTo
        : glyphNow +
          Math.max(-glyphStep, Math.min(glyphStep, glyphTo - glyphNow));
      this.glyphShown[i] = this.glyphAlpha[i];
      if (link) {
        const m = link.marks[i];
        if (m >= 0) this.layoutAlpha[i] = link.glyphs.drawn.alpha[m];
      }
      this.dispX[i] = ax;
      this.dispY[i] = ay;
      this.dispTruck[i] = this.drawAlpha[i] > 0.001 ? v.truckPx : 0;
      if (this.drawAlpha[i] <= 0.001 || !ready) {
        if (this.drawAlpha[i] <= 0.001) {
          if (big && own >= hA) st.waiting++;
          this.shownId[i] = Number.NaN;
          this.fade[i] = 2;
          this.gRatio[i] = Number.NaN;
          continue;
        }
        // Going out with nothing to show this frame: what she showed.
        for (let k = 0; k < 4; k++) {
          this.refs[k] = this.curRefs[i * 4 + k];
          this.w4[k] = this.curW[i * 4 + k];
        }
        refs = this.refs;
        w = this.w4;
        id = this.shownId[i];
      }
      st.shown++;
      if (this.shownId[i] !== id) {
        if (!Number.isNaN(this.shownId[i])) {
          // The last frame's drawings fade out under the new choice.
          for (let k = 0; k < 4; k++) {
            this.oldRefs[i * 4 + k] = this.curRefs[i * 4 + k];
            this.oldW[i * 4 + k] = this.curW[i * 4 + k];
          }
          this.fade[i] = 0;
        }
        this.shownId[i] = id;
      }
      // (At rest the new choice shows at once, no crossing.)
      if (rest) this.fade[i] = 2;
      for (let k = 0; k < 4; k++) {
        this.curRefs[i * 4 + k] = refs[k];
        this.curW[i * 4 + k] = w[k];
      }
      // The large drawing (`large.ts`), once it is ready and she shows its
      // twin (the same drawing at the atlas's size) larger than the atlas
      // drew it: the whole of her comes in over her atlas drawing, which
      // then goes out under it; and where she is drawn larger than that
      // one, the closest frame's part comes in over it, within its part of
      // her, and the whole gives way there under it. Each as her drawing
      // and her glyph change hands: the new one over the old, then the old
      // out under the new, so the sea never shows through her and nothing
      // of her shows twice. By her size on screen, and never faster than
      // LARGE_RATE a second.
      const large = this.large;
      let wideShown = 0;
      let partShown = 0;
      if (i === large.ship) {
        const [whole, part] = large.levels;
        // (Her twin wholly in: from the middle of a crossing to it, where
        // what she showed before only goes out under it. Waited for to its
        // end, a third of a second, the closest frame's part was whole 0.13
        // to 0.2 s after the camera had come at 800 px a second.)
        const twin = id === large.key && this.fade[i] >= 1;
        // (Faster as she grows faster: at 800 px a second back the part
        // was whole one frame after the camera had come.)
        const step = dt * Math.max(LARGE_RATE, LARGE_GROW * growing);
        const toWide =
          twin && whole.tex.ready
            ? smooth(LARGE_FROM[0], LARGE_FROM[1], v.truckPx / SIZE_PX[3])
            : 0;
        whole.shown = rest
          ? toWide
          : whole.shown + Math.max(-step, Math.min(step, toWide - whole.shown));
        // (The part does not wait for the whole to be in: it lies over
        // both, and at 800 px a second the glide is over in a third of a
        // second.)
        const toPart =
          twin && part.want && part.tex.ready && whole.tex.ready
            ? smooth(LARGE_FROM[0], LARGE_FROM[1], v.truckPx / whole.truckPx)
            : 0;
        part.shown = rest
          ? toPart
          : part.shown + Math.max(-step, Math.min(step, toPart - part.shown));
        wideShown = whole.shown;
        partShown = part.shown;
      }
      // The haze over the sea, as on the glyphs (the 3D distance, world km).
      const hz = v.depth / frame.hazeVisibility;
      this.hazeAlpha[i] = Math.exp(-hz * hz);
      const alpha = this.drawAlpha[i] * this.hazeAlpha[i];
      // Her quad in screen px a metre of her drawing: a ship smaller than her
      // drawing's type (the Thémis, 0.9 of the French frigate) is drawn that
      // much smaller, as her own truck's height on screen already is
      // (review 1.14: she was drawn the type's size, 11 % too large).
      // (In the frame's own px: her sizes are the top rung's, `ref`.)
      const sQuad = (sDisp * this.scaleOf[i]) / this.ref;
      this.dispScale[i] = sQuad;
      // Her atlas drawing goes out under the large one of the whole of her
      // once that is wholly in (and is not drawn at all then: a quad
      // larger than the screen, for nothing).
      const below = alpha * (1 - Math.max(0, 2 * wideShown - 1));
      if (below <= 0.002) {
        if (this.fade[i] < 2) this.fade[i] = Math.min(2, this.fade[i] + dt * 6);
        this.drawnAlpha[i] = this.drawAlpha[i];
      } else if (this.fade[i] < 2) {
        this.fade[i] = Math.min(2, this.fade[i] + dt * 6);
        const f = this.fade[i];
        // What is left uncovered by the old drawings and by the new.
        let bare = 1;
        if (f < 2) {
          const share = Math.min(1, 2 - f);
          quads = this.writeQuad(
            quads,
            ax,
            ay,
            sQuad,
            this.oldW,
            this.oldRefs,
            below * share,
            i * 4,
          );
          bare *= 1 - share * this.quadW;
        }
        const share = smooth(0, 1, Math.min(1, f));
        quads = this.writeQuad(quads, ax, ay, sQuad, w, refs, below * share, 0);
        bare *= 1 - share * this.quadW;
        this.drawnAlpha[i] = this.drawAlpha[i] * (1 - bare);
      } else {
        quads = this.writeQuad(quads, ax, ay, sQuad, w, refs, below, 0);
        this.drawnAlpha[i] = this.drawAlpha[i] * this.quadW;
      }
      // (The whole is not drawn where the part, wholly in, covers all the
      // screen shows of it: the closest frame, where it would be a second
      // quad the screen's size for nothing.)
      if (
        wideShown > 0.002 &&
        !(
          partShown >= 0.999 &&
          this.partCovers(ax, ay, sQuad, frame.width, frame.height)
        )
      )
        quads = this.writeLarge(
          quads,
          ax,
          ay,
          sQuad,
          alpha * Math.min(1, 2 * wideShown),
          0,
          Math.max(0, 2 * partShown - 1),
        );
      if (partShown > 0.002)
        quads = this.writeLarge(
          quads,
          ax,
          ay,
          sQuad,
          alpha * Math.min(1, 2 * partShown),
          1,
          0,
        );
    }
    // The large drawing is let go once nobody has wanted it for a while.
    if (this.large.ship >= 0) {
      if (this.frameNo - this.large.used > LARGE_KEEP) this.releaseLarge();
      else {
        const [whole, part] = this.large.levels;
        st.largeReady =
          whole.tex.ready && (!part.want || part.tex.ready) ? 1 : 0;
        st.largeShown = part.want
          ? Math.min(whole.shown, part.shown)
          : whole.shown;
        if (whole.shown <= 0.002) st.largeTexels = 0;
      }
    }
    // Scene 2's glyphs go out under the drawings through the glyph layer's
    // own veil, never by changing what the layout laid (`drawn.alpha`,
    // which the fleets' labels and scene 2's checks read: review 1.12).
    const veil = link?.glyphs.veil;
    if (link && veil)
      for (let i = 0; i < this.ships.length; i++) {
        const m = link.marks[i];
        if (m >= 0) veil[m] = this.glyphAlpha[i];
      }
    this.geometry.instanceCount = quads;
    // Each attribute's one range, kept and set: three's `addUpdateRange`
    // makes a new object a call, twelve a frame (review 1.9).
    for (let k = 0; k < this.attrs.length; k++) {
      const at = this.attrs[k];
      const range = this.ranges[k];
      range.count = Math.max(1, quads) * at.itemSize;
      at.updateRanges.length = 0;
      at.updateRanges.push(range);
      at.needsUpdate = true;
    }
    const vp = this.material.uniforms.uViewport.value as number[];
    vp[0] = frame.width;
    vp[1] = frame.height;

    this.uploadSlice();
    if (this.noCellKeys > 0 && this.frameNo - this.roomChecked >= 30)
      this.retryNoCell();
    this.pool.prune(this.frameNo, 20, this.forget);
    this.pool.pump();
    const ps = this.pool.stats;
    st.sprites = this.sprites.size;
    st.ready = this.readyCount;
    st.queued = this.pool.queued;
    st.inFlight = this.pool.inFlight;
    st.drawn = ps.drawn;
    st.failed = ps.failed;
    st.discarded = ps.discarded;
    st.pending = this.pool.done.length;
    st.workMs = ps.workMs;
    st.maxWorkMs = ps.maxMs;
    st.frameMs = performance.now() - t0;
  }

  /**
   * One step of a critically damped spring, exact for any `dt`: from `x`
   * moving at `v` toward `to`; returns the new value, its speed in
   * `springV`. It never passes its aim from rest, and its speed never steps.
   */
  private spring(
    x: number,
    v: number,
    to: number,
    w: number,
    dt: number,
  ): number {
    const c1 = x - to;
    const c2 = v + w * c1;
    const e = Math.exp(-w * dt);
    this.springV = (c2 - w * (c1 + c2 * dt)) * e;
    return to + (c1 + c2 * dt) * e;
  }

  /**
   * A critically damped spring whose pull is held to `most` (a change of
   * speed, a second squared), and which never moves toward its aim faster
   * than it can stop by it: from `x` moving at `v` toward `to`, in steps of
   * a hundred-and-twentieth of a second; the new speed in `springV`.
   */
  private follow(
    x: number,
    v: number,
    to: number,
    w: number,
    most: number,
    dt: number,
  ): number {
    const n = Math.max(1, Math.ceil(dt * 120));
    const h = dt / n;
    let p = x;
    let s = v;
    for (let k = 0; k < n && h > 0; k++) {
      const gap = to - p;
      let acc = w * w * gap - 2 * w * s;
      if (acc > most) acc = most;
      else if (acc < -most) acc = -most;
      const toward = gap >= 0 ? s : -s;
      if (toward > 0 && toward * toward > 2 * most * Math.abs(gap)) {
        // Too fast to stop by its aim on the spring alone: the brake.
        const brake = Math.min(most, toward / h);
        acc = gap >= 0 ? Math.min(acc, -brake) : Math.max(acc, brake);
      }
      s += acc * h;
      p += s * h;
    }
    this.springV = s;
    return p;
  }

  /**
   * The drawing of ship i on the GPU nearest to her view (her hour, her
   * heading's step, 192 device px or more; by the bearing, then the
   * depression), or null. Walks every drawing: only for a close-up's ship
   * that has nothing else to show.
   */
  private nearestOf(i: number, v: View, focus: boolean): Sprite | null {
    const code =
      this.stateShown[i] < 0 ? this.stateWant[i] : this.stateShown[i];
    const state = code & 3;
    const colour = this.options.colour >= 0.5 ? STAGE_COLOUR[code >> 2] : 0;
    let best: Sprite | null = null;
    let least = Number.POSITIVE_INFINITY;
    for (const sp of this.sprites.values()) {
      if (!sp.ready || !sp.cell) continue;
      const p = unpackKey(sp.key, this.parts);
      if (
        p.look !== this.lookOf[i] ||
        p.state !== state ||
        p.colour !== colour ||
        p.heading !== v.hdg
      )
        continue;
      let d = Math.abs(p.bearing * BEARING_UNIT - v.bearing);
      if (d > 180) d = 360 - d;
      if (focus) {
        if (p.size < 2) continue;
      } else {
        // Any ship: near her bearing, and not drawn so much smaller than
        // it was made that its lines break up, nor so much larger.
        const scale = SIZE_PX[p.size] / Math.max(1, v.truckPx);
        if (d > NEAR_BEARING || scale > NEAR_SMALLER || scale * NEAR_LARGER < 1)
          continue;
        d += NEAR_SIZE * Math.abs(Math.log2(scale));
      }
      d += Math.abs(DEPRESSIONS[p.depression] - v.depression);
      if (d < least) {
        least = d;
        best = sp;
      }
    }
    return best;
  }

  /**
   * `nearestOf` for any ship, kept from frame to frame: the drawing found
   * is shown while it is still on the GPU and within the bounds, and one is
   * looked for again only every NEAR_EVERY frames (the walk is of every
   * drawing).
   */
  private nearOf(i: number, v: View): Sprite | null {
    const kept = this.nearRef[i];
    if (kept?.ready && kept.cell) {
      const p = unpackKey(kept.key, this.parts);
      let d = Math.abs(p.bearing * BEARING_UNIT - v.bearing);
      if (d > 180) d = 360 - d;
      const scale = SIZE_PX[p.size] / Math.max(1, v.truckPx);
      if (
        p.heading === v.hdg &&
        d <= NEAR_BEARING &&
        scale <= NEAR_SMALLER &&
        scale * NEAR_LARGER >= 1
      )
        return kept;
    }
    this.nearRef[i] = null;
    // (At once if a drawing has gone up since the last look.)
    if (
      this.frameNo - this.nearAt[i] < NEAR_EVERY &&
      this.nearAt[i] > this.lastPut
    )
      return null;
    this.nearAt[i] = this.frameNo;
    const found = this.nearestOf(i, v, false);
    this.nearRef[i] = found;
    return found;
  }

  /** Is every drawing she showed last frame still on the GPU? */
  private kept(i: number): boolean {
    let any = false;
    for (let k = 0; k < 4; k++) {
      const sp = this.curRefs[i * 4 + k];
      if (!sp || this.curW[i * 4 + k] <= 0) continue;
      if (!sp.cell || !sp.ready) return false;
      any = true;
    }
    return any;
  }

  /**
   * Can she keep what she showed last frame: every drawing of it still on
   * the GPU, and the nearest of them within three coarse bins of her bearing?
   */
  private holdable(i: number, v: View): boolean {
    let any = false;
    let near = 360;
    for (let k = 0; k < 4; k++) {
      const sp = this.curRefs[i * 4 + k];
      if (!sp || this.curW[i * 4 + k] <= 0) continue;
      if (!sp.cell || !sp.ready) return false;
      any = true;
      const b = unpackKey(sp.key, this.parts).bearing * BEARING_UNIT;
      let d = Math.abs(b - v.bearing);
      if (d > 180) d = 360 - d;
      near = Math.min(near, d);
    }
    // (A close-up's ship keeps what she showed however far the eye has
    // gone round her: at 800 px a second the eye rounds the Santísima
    // Trinidad's bow in a fifth of a second, faster than her drawings come,
    // and she went back to her glyph at four hundred metres.)
    return any && (near <= 3 * BEARING_STEP || i === this.focusShip);
  }

  /** The key of ship i's own-bearing drawing as an eye at `eye` (world km, `fov`) will see her. */
  fineKeyAt(i: number, eye: Vector3, fov: number): number {
    const v = this.scratch;
    const pxPerRadian = this.height / (2 * Math.tan((fov * DEG) / 2));
    this.viewOf(i, eye, pxPerRadian, null, v);
    this.planning = true;
    const key = this.fineKey(i, v, v.dep);
    this.planning = false;
    return key;
  }

  /** Is this drawing on the GPU? */
  isReady(key: number): boolean {
    return this.sprites.get(key)?.ready === true;
  }

  /** The key of the one drawing ship i shows, or -1 if she shows a mix or none. */
  shownKey(i: number): number {
    const id = this.shownId[i];
    return id >= 0 ? id : -1;
  }

  /**
   * The box of ship i's drawing on screen in the last frame, in the frame's
   * own px from its top left (left, top, right, bottom, written to `out`):
   * what the drawings she showed cover about her anchor, each its own box
   * (`look/draw.ts`, `frameOf`: her hull, her spars and sails as set, her
   * flags as they stream, with a clear margin). For what is laid out beside
   * her (her card). False where she showed no drawing, and while she is
   * still coming from her glyph's scale and place to her own.
   */
  boxOf(i: number, out: Float32Array | number[]): boolean {
    const s = this.dispScale[i];
    if (!(this.dispTruck[i] > 0) || !(s > 0)) return false;
    // (Not while she is still growing from her glyph's scale and place to
    // her own, the handover: her box is not yet where it will stand.)
    if (this.grow[i] < 0.999) return false;
    let left = 0;
    let top = 0;
    let right = 0;
    let bottom = 0;
    let any = false;
    for (let k = 0; k < 4; k++) {
      const sp = this.curRefs[i * 4 + k];
      if (!sp || this.curW[i * 4 + k] <= 0) continue;
      // Her drawing's px a px of the screen.
      const tpp = sp.k / s;
      left = Math.min(left, -sp.ox / tpp);
      top = Math.min(top, -sp.oy / tpp);
      right = Math.max(right, (sp.w - sp.ox) / tpp);
      bottom = Math.max(bottom, (sp.h - sp.oy) / tpp);
      any = true;
    }
    if (!any) return false;
    out[0] = this.dispX[i] + left;
    out[1] = this.dispY[i] + top;
    out[2] = this.dispX[i] + right;
    out[3] = this.dispY[i] + bottom;
    return true;
  }

  /**
   * What a drawing covers about her anchor, in metres of her (left, top,
   * right, bottom, into `out`; left and top negative), once it is on the GPU:
   * its own box (`boxOf`), before any frame shows it, for what is laid out
   * beside her ahead of the camera (the fly-to's card). False until it is
   * ready.
   */
  extentOf(key: number, out: Float32Array | number[]): boolean {
    const sp = this.sprites.get(key);
    if (!sp?.ready || !(sp.k > 0)) return false;
    out[0] = -sp.ox / sp.k;
    out[1] = -sp.oy / sp.k;
    out[2] = (sp.w - sp.ox) / sp.k;
    out[3] = (sp.h - sp.oy) / sp.k;
    return true;
  }

  /**
   * Would the large drawing be asked for ship i as an eye at `eye` looking
   * at `target` through `fov` sees her (`wantLarge`: only where that frame
   * shows her larger than the atlas's largest drawing)? Nothing is asked and
   * nothing let go.
   */
  largeWanted(i: number, eye: Vector3, target: Vector3, fov: number): boolean {
    if (!this.atlas.ok || i < 0 || this.lookOf[i] < 0) return false;
    const pxPerRadian = this.height / (2 * Math.tan((fov * DEG) / 2));
    const f = this.dir.subVectors(target, eye).normalize();
    if (Math.hypot(f.x, f.y) < 1e-6) return false;
    const sh = this.ships[i];
    const depth = (sh.x - eye.x) * f.x + (sh.y - eye.y) * f.y - eye.z * f.z;
    if (!(depth > 1e-6)) return false;
    const truck = (this.truckM[i] * pxPerRadian) / (depth * this.mPerKm);
    return truck > SIZE_PX[3] * LARGE_OVER;
  }

  /** Is a drawing's key at her depression step and within three of her fine steps of her bearing? */
  private nearBearing(key: number, v: View, dep: number): boolean {
    const p = unpackKey(key, this.parts);
    if (p.depression !== dep) return false;
    let d = Math.abs(p.bearing * BEARING_UNIT - v.bearing);
    if (d > 180) d = 360 - d;
    const step = Math.min(6, Math.max(0.5, 191 / Math.max(1, v.truckPx)));
    return d <= 3 * step;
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
      const s0 = this.sprites.get(this.keyOf(i, v.hdg, binUnits(b), dep, v.c0));
      const s1 =
        v.wc > 0
          ? this.sprites.get(this.keyOf(i, v.hdg, binUnits(b), dep, v.c1))
          : s0;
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
    base: number,
  ): number {
    this.quadW = 0;
    if (q >= MAX_QUADS) return q;
    // The quad covers every drawing it mixes, device px about the anchor.
    let left = 0;
    let right = 0;
    let top = 0;
    let bottom = 0;
    for (let r = 0; r < 4; r++) {
      const sp = refs[base + r];
      const R = this.aR[r];
      const B = this.aB[r];
      if (!sp?.cell || w[base + r] <= 0) {
        // Meant to show, and its cell given up: must never happen.
        if (sp && w[base + r] > 0) this.stats.shownLost++;
        R[q * 4 + 2] = 0;
        continue;
      }
      // On screen this frame: not to be given up (`evict`), whether she
      // asked for it this frame or shows it while another is drawn, holds
      // it, or lets it go out under a new one (review 1.5).
      sp.used = this.frameNo;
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
    let carried = 0;
    for (let r = 0; r < 4; r++) {
      const share = refs[base + r]?.cell ? w[base + r] : 0;
      W[q * 4 + r] = share;
      carried += share;
    }
    this.quadW = Math.min(1, carried);
    this.aRect[q * 4] = sx + left;
    this.aRect[q * 4 + 1] = sy + top;
    this.aRect[q * 4 + 2] = sx + right;
    this.aRect[q * 4 + 3] = sy + bottom;
    this.aAnchor[q * 2] = sx;
    this.aAnchor[q * 2 + 1] = sy;
    this.aAlpha[q] = alpha;
    this.aMode[q] = this.mode;
    return q + 1;
  }

  /**
   * Does the large drawing's part, within its soft edge, cover all that
   * the screen shows of the whole of her? (Where the part ends at her own
   * box's edge, as the whole does, there is nothing beyond it.)
   */
  private partCovers(
    sx: number,
    sy: number,
    s: number,
    width: number,
    height: number,
  ): boolean {
    const [whole, part] = this.large.levels;
    const a = whole.tex;
    const b = part.tex;
    const ta = a.k / s;
    const tb = b.k / s;
    const soft = 2 * Math.max(1, this.large.feather / tb);
    const near = 6;
    const al = sx - a.ox / ta;
    const at = sy - a.oy / ta;
    const ar = sx + (a.w - a.ox) / ta;
    const ab = sy + (a.h - a.oy) / ta;
    const bl = sx - b.ox / tb;
    const bt = sy - b.oy / tb;
    const br = sx + (b.w - b.ox) / tb;
    const bb = sy + (b.h - b.oy) / tb;
    return (
      (Math.abs(bl - al) < near || bl + soft <= Math.max(0, al)) &&
      (Math.abs(bt - at) < near || bt + soft <= Math.max(0, at)) &&
      (Math.abs(br - ar) < near || br - soft >= Math.min(width, ar)) &&
      (Math.abs(bb - ab) < near || bb - soft >= Math.min(height, ab))
    );
  }

  /**
   * A quad of the large drawing, over her atlas drawing's: the whole of
   * her (`n` 0) or the closest frame's part (1), at her place and scale
   * this frame (`s` screen px a metre). The whole gives way to the part
   * within it by the share `hole`; the part's own place goes to the shader
   * for both (`uHole`).
   */
  private writeLarge(
    q: number,
    sx: number,
    sy: number,
    s: number,
    alpha: number,
    n: number,
    hole: number,
  ): number {
    if (q >= MAX_QUADS) return q;
    const tex = this.large.levels[n].tex;
    // Its texels a screen px.
    const tpp = tex.k / s;
    const left = -tex.ox / tpp;
    const top = -tex.oy / tpp;
    const right = (tex.w - tex.ox) / tpp;
    const bottom = (tex.h - tex.oy) / tpp;
    if (n === 1) {
      const part = this.material.uniforms.uHole.value as number[];
      part[0] = left;
      part[1] = top;
      part[2] = right;
      part[3] = bottom;
      this.material.uniforms.uFeather.value = Math.max(
        1,
        this.large.feather / tpp,
      );
    }
    // (The finest of the two shown is written last.)
    this.stats.largeTexels = tpp;
    this.aRect[q * 4] = sx + left;
    this.aRect[q * 4 + 1] = sy + top;
    this.aRect[q * 4 + 2] = sx + right;
    this.aRect[q * 4 + 3] = sy + bottom;
    this.aAnchor[q * 2] = sx;
    this.aAnchor[q * 2 + 1] = sy;
    this.aW[q * 4] = 1;
    this.aW[q * 4 + 1] = 0;
    this.aW[q * 4 + 2] = 0;
    this.aW[q * 4 + 3] = 0;
    this.aR[0][q * 4] = tex.ox;
    this.aR[0][q * 4 + 1] = tex.oy;
    this.aR[0][q * 4 + 2] = tpp;
    this.aR[0][q * 4 + 3] = 0;
    for (let r = 1; r < 4; r++) this.aR[r][q * 4 + 2] = 0;
    this.aAlpha[q] = alpha;
    // The shader's modes: under 0 the part; 2 and over the whole, giving
    // way to the part by what is over 2.
    this.aMode[q] = n === 1 ? -1 : 2 + Math.min(1, hole);
    return q + 1;
  }

  /** Puts finished drawings on the GPU, within the frame's slice. */
  private uploadSlice(): void {
    const done = this.pool.done;
    const st = this.stats;
    const t0 = performance.now();
    // (What this frame writes, for the pass script's record of a late frame.)
    let writes = 0;
    // The atlas written with nothing first, if the page has not done it
    // ahead: half the slice a frame, and the drawings wait their turn.
    if (!this.atlas.primedAll) {
      this.atlas.prime(this.options.uploadMs / 2);
      writes |= 8;
    }
    let n = 0;
    // (And within UPLOAD_BYTES a frame, after the first: the slice was by
    // the main thread's time alone, and a write is the GPU's work too.)
    let bytes = 0;
    while (
      n < done.length &&
      performance.now() - t0 < this.options.uploadMs &&
      bytes < UPLOAD_BYTES
    ) {
      const { key, reply } = done[n];
      const sp = this.sprites.get(key);
      if (key >= LARGE_KEY) {
        this.landLarge(key, reply);
        writes |= 4;
      } else if (!sp || sp.ready) {
        if (reply.ok) st.stale++;
      } else if (!reply.ok || !reply.pixels)
        this.refuse(key, reply.over ? "over" : "painter");
      else if (!this.put(sp, reply)) break;
      else bytes += reply.w * reply.h * 4;
      n++;
      this.pool.landed.delete(key);
    }
    // (Moved down in place: `splice` would make an array of what it took.)
    if (n > 0) {
      done.copyWithin(0, n);
      done.length -= n;
    }
    // The large drawing's strips, in what is left of the slice (one strip
    // a frame at the least), one of its two at a time, and each one's mip
    // levels in a frame of their own.
    const large = this.large;
    if (large.ship >= 0 && !large.counted) {
      const [whole, part] = large.levels;
      const next =
        whole.tex.held && !whole.tex.ready
          ? whole
          : part.tex.held && !part.tex.ready
            ? part
            : null;
      if (next) {
        // One strip (a megabyte) a frame, as the atlas is written ahead
        // (`director.ts`): several a frame held the frames up on the GPU's
        // side (frames of 30 to 90 ms at the first making in a page, with
        // 3 ms of the main thread).
        writes |= next.tex.written ? 2 : 1;
        next.tex.step(0);
        st.largeUploadMs = whole.tex.uploadMs + part.tex.uploadMs;
        st.largeUploadMaxMs = Math.max(whole.tex.maxMs, part.tex.maxMs);
        st.largeStorageMs = Math.max(whole.tex.storageMs, part.tex.storageMs);
        st.largeMipMs = Math.max(whole.tex.mipMs, part.tex.mipMs);
      }
      if (whole.tex.ready && (!part.want || part.tex.ready)) {
        large.counted = true;
        st.largeMadeMs = performance.now() - large.askedAt;
        st.largeMade++;
      }
    }
    st.frameUploadMs = performance.now() - t0;
    st.frameUploadBytes = bytes;
    st.frameWrites = writes;
  }

  /**
   * Puts one drawing in the atlas, or refuses its key with the cause;
   * false only if it must wait (its cell not yet written by the atlas's
   * priming): it stays where it is and goes up in a later frame.
   */
  private put(sp: Sprite, reply: PaintReply): boolean {
    const st = this.stats;
    const size = unpackKey(sp.key, this.parts).size;
    const c = CELLS[size];
    if (!reply.pixels || reply.w > c.w || reply.h > c.h) {
      this.refuse(sp.key, "over");
      return true;
    }
    // (The plan's alone: no frame has asked for it or shown it in this
    // frame or the last.)
    const ahead = sp.used < this.frameNo - 1;
    const cell =
      this.atlas.take(size) ??
      this.evict(size, ahead ? sp.far : Number.NEGATIVE_INFINITY);
    if (!cell) {
      this.refuse(sp.key, ahead ? "room" : "cell");
      return true;
    }
    const ms = this.atlas.upload(cell, reply.pixels, reply.w, reply.h);
    if (ms < 0) {
      this.atlas.give(cell);
      if (ms === WAIT) {
        st.primeWaits++;
        return false;
      }
      this.refuse(sp.key, "over");
      return true;
    }
    sp.cell = cell;
    this.lastPut = this.frameNo;
    st.cellsMost[size] = Math.max(st.cellsMost[size], this.atlas.used[size]);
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
    return true;
  }

  /**
   * Marks a key as one whose drawing could not be put in the atlas: it is
   * not asked for again, and her ship shows what else she has (the plan's
   * mix, what she showed, or her glyph).
   */
  private refuse(key: number, why: Refusal): void {
    this.refused.set(key, why);
    this.sprites.delete(key);
    const st = this.stats;
    if (why === "painter") st.painterErrors++;
    else if (why === "over") st.overCell++;
    else if (why === "room") {
      st.planDropped++;
      this.noCellKeys++;
    } else {
      st.noCell++;
      st.noCellOf[unpackKey(key, this.parts).size]++;
      this.noCellKeys++;
    }
    st.refused = this.refused.size;
  }

  /**
   * A drawing the plan stopped asking for before it was drawn: its entry
   * goes with its place in the queue. Before, every key ever asked for
   * kept an entry (a fine bearing has 1,440 a turn), and each eviction
   * walked them all (review 1.7).
   */
  private readonly forget = (key: number): void => {
    const sp = this.sprites.get(key);
    if (sp && !sp.ready) this.sprites.delete(key);
  };

  /** Why this key's drawing was refused, or undefined (for tests and the lab). */
  refusalOf(key: number): Refusal | undefined {
    return this.refused.get(key);
  }

  /**
   * The atlas being full passes: every half second, the keys refused for
   * want of a cell may be asked for again where a cell of their size is
   * free or held by a drawing nobody has used since the last frame.
   */
  private retryNoCell(): void {
    this.roomChecked = this.frameNo;
    for (let size = 0; size < CELLS.length; size++) {
      let room = this.atlas.room(size);
      if (!room)
        for (const sp of this.sprites.values())
          if (
            sp.ready &&
            sp.cell?.size === size &&
            sp.used < this.frameNo - 1
          ) {
            room = true;
            break;
          }
      if (!room) continue;
      for (const [key, why] of this.refused)
        if (
          (why === "cell" || why === "room") &&
          unpackKey(key, this.parts).size === size
        ) {
          this.refused.delete(key);
          this.noCellKeys--;
        }
    }
    this.stats.refused = this.refused.size;
  }

  /**
   * Frees a cell of this size, by who needs its drawing (session 60): never
   * one the frame asked for or showed in this frame or the last (`want` and
   * `writeQuad` mark both); first the one nobody has asked for longest, of
   * those the plan has not asked for within PLAN_HOLD frames; then, of the
   * plan's, the one for its farthest point, and only for a drawing wanted
   * nearer than it (`far`, the asking's priority: the frame's own wants
   * any). Until session 60 the oldest by its last asking alone, so the
   * plan's drawings went between its askings and were drawn again.
   */
  private evict(size: number, far: number): Cell | null {
    let oldest: Sprite | null = null;
    let oldestAt = Number.POSITIVE_INFINITY;
    let farthest: Sprite | null = null;
    const held = this.frameNo - PLAN_HOLD;
    for (const sp of this.sprites.values()) {
      if (!sp.ready || !sp.cell || sp.cell.size !== size) continue;
      if (sp.used >= this.frameNo - 1) continue;
      if (sp.plan < held) {
        const at = Math.max(sp.used, sp.plan);
        if (at < oldestAt) {
          oldest = sp;
          oldestAt = at;
        }
      } else if (!farthest || sp.far > farthest.far) farthest = sp;
    }
    if (!oldest && farthest && farthest.far > far) oldest = farthest;
    if (!oldest?.cell) return null;
    const cell = oldest.cell;
    oldest.cell = null;
    oldest.ready = false;
    this.sprites.delete(oldest.key);
    this.readyCount--;
    this.stats.evicted++;
    this.stats.evictedOf[size]++;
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
    // The glyphs show whole again.
    if (this.link) this.link.glyphs.veil = null;
    this.pool.dispose();
    this.releaseLarge();
    for (const level of this.large.levels) level.tex.dispose();
    this.atlas.dispose();
    this.geometry.dispose();
    this.material.dispose();
  }
}
