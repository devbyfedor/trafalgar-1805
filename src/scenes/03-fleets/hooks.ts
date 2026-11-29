import { type Object3D, Vector3 } from "three";
import type { ChartStats } from "@/components/chart";
import { type BenchResult, benchFrames } from "@/components/chart/engine/bench";
import { chartPixelRatio } from "@/components/chart/engine/quality";
import { worldX, worldY } from "@/components/chart/geo/mercator";
import type { HeadLabelState } from "@/components/chart/lettering/HeadLabels";
import { gsap, ScrollTrigger } from "@/lib/gsap";
import type { RoadStage } from "../02-road/stage";
import { FLEETS_JOIN, FLEETS_LENGTH, roadHandoff } from "../handoff";
import { FLEETS_BEATS, fleetsClock, REVIEW } from "./beats";
import { closeShare } from "./closeups";
import { APPROACH_P, type FleetsDirector } from "./director";
import { shipLook } from "./look/catalog";
import { MORNING } from "./movements";
import type { SpriteStats } from "./sprites/ShipSprites";

/**
 * Scene 3's hooks for the measurement scripts (scripts/dev/pass-*.mjs,
 * fleets-*.mjs): the fleet pass lab's `window.__pass`, as far as the scene
 * has the same things, so the pass script measures the scene itself; `p`
 * here is the scene's own scroll, 0 at scene 2's last frame and 1 at the
 * scene's end (a p under 0 is that far back into scene 2).
 */

/** Per ship and frame in a recording, and a frame's own numbers (as the lab's). */
const REC_SHIP = 11;
const REC_HEAD = 8;
/** The check by pixels: a ship's box about her drawing's middle, in her drawn truck's heights. */
const PIXEL_BOX = { half: 0.18, foot: 0.05, top: 0.85 };
const PIXEL_STEP = 3;
/** Scene 3's layers' objects in scene 2's chart, by their names (`shownNames`). */
const LAYER_NAMES = [
  "ship-sprites",
  "far-line",
  "morning-signals",
  "engraved-sea",
];

interface PixelRow {
  id: string;
  p: number;
  drawAlpha: number;
  drawn: number;
  haze: number;
  truck: number;
  inside: boolean;
  area: number;
  changed: number;
}

export interface FleetsHooks {
  ready: boolean;
  stats: ChartStats;
  readonly sprites: SpriteStats | null;
  ids: string[];
  primeMs: () => number;
  /** A measurement: scene 2's p from which the layers are made (none: the scene's own; over 1: held back). */
  setApproach: (p?: number) => void;
  /** A measurement: the chart's quality rung forced (its ladder's own step, scripts/dev/quality-step.mjs); the pixel ratio it draws at then. */
  quality: (level: number) => number;
  /** The steps of the layers' making, each the main thread's ms in its own task. */
  madeMs: () => (string | number)[][];
  pin: { base: number; length: number; interludes: never[] };
  beats: typeof FLEETS_BEATS;
  review: typeof REVIEW;
  scrollFor: (p: number) => number;
  /** The scene's scroll as drawn, 0 to 1. */
  progress: () => number;
  /** The story's clock as drawn, hours. */
  clock: () => number;
  /** The clock at a point of the scroll. */
  clockAt: (p: number) => number;
  /** Are the layers made, and the drawings' layer on? */
  state: () => {
    made: boolean;
    active: boolean;
    screens: number;
    /** Scene 2's p as it draws it. */
    roadP: number;
  };
  fleet: () => {
    id: string;
    side: string;
    x: number;
    y: number;
    heading: number;
    length: number;
    beam: number;
    glyph: number;
    glyphHeight: number;
  }[];
  /** The camera at a point of the scroll: the eye (world km) and each ship's distance from it then, km: [id, flat, eye's height]. */
  cameraAt: (p: number) => {
    eye: [number, number, number];
    target: [number, number, number];
    nearest: { id: string; km: number };
  };
  jump: (p: number) => void;
  /**
   * The close-ups (`closeups.ts`): each one's id, ship and stretch of the
   * scroll (screens), how far it is in this frame, and her drawing this
   * frame: her main truck's height on screen and her anchor (device px),
   * and whether she shows her own-bearing drawing. With them the large
   * drawing's state (`ShipSprites.largeInfo`).
   */
  closeUps: () => {
    list: {
      id: string;
      ship: string;
      span: readonly number[];
      share: number;
      truck: number;
      x: number;
      y: number;
      drawAlpha: number;
    }[];
    large: {
      ship: string;
      truckPx: number;
      asked: boolean;
      refused: boolean;
      ready: boolean;
      shown: number;
    } | null;
  };
  bench: (
    frames: number,
    p?: number,
    alternate?: string,
    cold?: boolean,
  ) => Promise<BenchResult>;
  record: (
    on: boolean,
    frames?: number,
  ) => null | {
    frames: number;
    stride: number;
    head: number;
    ship: number;
    data: number[];
  };
  clear: () => void;
  rest: (on: boolean) => void;
  sea: () => { strength: number; hulls: number } | null;
  /** The morning's signals: each hoist's stretch of the scroll ([ship, up, down], screens) and this frame's flags (x0, y0, x1, y1 in CSS px, opacity, ship, kind). */
  signals: () => {
    spans: [string, number, number][];
    flags: number[][];
  } | null;
  /** A check's own frames: scene 2's loop stands by (true) or draws again. */
  hold: (on: boolean) => void;
  /** Draws scene 3's frame at a screen of its scroll (past the join), whatever the page's scroll (with `hold`). */
  /** (`time`: the frame's time, seconds, for a check that holds every clock of the frame to its own step: the drawings' easing and the lights with the rest; none: the page's own.) */
  frameAt: (screens: number, time?: number) => void;
  /** The far line this frame: how many silhouettes, and the ships shown. */
  farLine: () => { count: number; shown: string[] } | null;
  /**
   * The plan in ink in the last frame (`plan/PlanInk.ts`, `snapshot`): each
   * stroke's points on screen up to the pen (CSS px) and how much shows, the
   * admirals' names as lettered, and what they are to keep clear of: every
   * ship drawn (her glyph's box by the labels' own rule: CSS px, and how
   * much she shows), and the scene's own text boxes.
   */
  plan: () => {
    penPx: number;
    strokes: { id: string; shown: number; drawn: number; px: number[] }[];
    names: {
      id: string;
      text: string;
      opacity: number;
      emPx: number;
      quad: number[];
      inkPale: [number, number, number];
      inkDark: [number, number, number];
    }[];
    ships: { id: string; alpha: number; box: number[] }[];
    text: number[][];
  } | null;
  /** Development: each name's places tried in the last frame, their room and what made it (`HeadLabels.explain`). */
  planWhy: () => {
    id: string;
    index: number;
    side: string;
    reach: number;
    gap: number;
    onScreen: boolean;
    weight: number;
    why: number[];
    tall: number;
    clear: number;
    seaL: number;
  }[];
  /** The labels' check: the plan's names as lettered in the last frame (`HeadLabels.snapshot`), and their clock held to a step a frame (`HeadLabels.setClock`; null the frame's own time), as `__road.labelClock` holds the fleets' labels'. */
  planNames: () => HeadLabelState[];
  planClock: (step: number | null) => void;
  /** The contrast check: the plan's names leave the frame (true) or come back; and the ink. */
  hidePlanNames: (hidden: boolean) => void;
  hidePlanInk: (hidden: boolean) => void;
  /**
   * The ships' names in the last frame (`names/ShipNames.ts`, `snapshot`):
   * every name as lettered, how much of each the layer asked for, and what
   * they are to keep clear of: every vessel's box as the names' own rule
   * has it (CSS px: x0, y0, x1, y1; empty behind the eye) and the scene's
   * own text boxes.
   */
  shipNames: () => {
    names: HeadLabelState[];
    asked: { id: string; asked: number; why: string; parts: number[] }[];
    hulls: { id: string; box: number[] }[];
    text: number[][];
  } | null;
  /** The checks: the names' clock held to a step a frame (null: the frame's own time); the names out of the frame (true) or back. */
  shipNamesClock: (step: number | null) => void;
  hideShipNames: (hidden: boolean) => void;
  seaOn: (on: boolean) => void;
  keep: (slot: 0 | 1) => void;
  differ: () => number;
  /**
   * The join, by the chart's own pixels: scene 2's last frame drawn as
   * scene 2 draws it, and scene 3's frame at `screens` of its scroll, both
   * at one time of the clock, read back; the pixels in which they differ
   * (`join`), and for scale those in which scene 2's last frame differs from
   * itself drawn twice the same way (`own`).
   */
  joinDiffer: (screens: number) => {
    join: number;
    own: number;
    joinAt: string;
    ownAt: string;
    /** Where they differ, every pixel (the first 64), "x,y" from the buffer's bottom left. */
    joinAll: string[];
    ownAll: string[];
  };
  pixels: (blind?: boolean) => PixelRow[];
  /**
   * The open card's check (stage B, B2 parts 3 and 4; scripts/dev/cards-all.mjs):
   * its ship, the quarter of hers the eye stands off, her drawing's box as
   * the leaf is laid by it (CSS px; null until her drawing for the view
   * shows) and her main truck's height on screen (CSS px); and, by the
   * chart's own pixels drawn with and without the drawings' layer: how many
   * within her box are hers (`ship`), how many of those lie under the leaf's
   * box (`under`: none may), and how many pixels of any ship's drawing lie
   * under the leaf (`others`: her neighbours, which the leaf may cover).
   * Null where no card is open.
   */
  cardCheck: () => {
    id: string;
    quarter: number;
    /** How far down the eye looks, degrees, and the rule its stand was taken by (`cards/view.ts`, `cardStand`). */
    depression: number;
    rule: number;
    box: number[] | null;
    truck: number;
    ship: number;
    under: number;
    others: number;
  } | null;
  /**
   * A ship of the line's card opened by her id as a click on her opens it
   * (the camera flies to her), and closed as its word "Close" closes it (set
   * by the scene, `Scene03Fleets.tsx`: the leaf is the page's). True once the
   * glide to her has begun; the leaf comes in when it is laid. `card`: the
   * open card's ship, whether her leaf is laid, whether the scroll is held,
   * the fly-to's phase (0 none, 1 the glide in, 2 at her card's view, 3 the
   * glide back), how far a glide has come, 0 to 1, and the glide's time,
   * seconds (the one on its way or last flown; by how far she is:
   * `cards/view.ts`, `flySeconds`).
   */
  openCard?: (id: string) => Promise<boolean>;
  closeCard?: () => void;
  card?: () => {
    id: string | null;
    placed: boolean;
    held: boolean;
    phase: number;
    share: number;
    seconds: number;
  };
  /** The ship of the line a click at a point of the frame would open (CSS px from the canvas's top left), her id, or null (`FleetsDirector.shipAt`). */
  shipAt: (x: number, y: number) => string | null;
  /** A point of the frame on a ship of the line at which a click opens her card and no other's (whole CSS px, hers for two px about it), or null: she is out of the frame, does not show, or lies behind nearer ships. */
  shipSpot: (id: string) => [number, number] | null;
  /** A check: the fly-to's clock held to a step a frame, seconds (null: the frame's own time). */
  flyClock: (step: number | null) => void;
  /**
   * A check: the frames of a fly-to as they are drawn (true: from now; false:
   * what was recorded). A frame: the fly-to's phase and how far its glide has
   * come, the eye and the aim (world km), the lens (degrees), the card's
   * ship's index (-1: none), and how many drawings wait for a painter.
   */
  flight: (on: boolean) => number[][] | null;
  /** Checks: whether scene 3's layers' objects are shown, by name (`LAYER_NAMES`). */
  shownNames: () => Record<string, boolean[]>;
  view: (id: string) => Record<string, number> | null;
  /**
   * The join, by the ships: where scene 2's director has each at its end
   * against where the paths have her at 6.00: the largest differences of
   * place (m) and heading (degrees), and the ships they are.
   */
  joinPlaces: () => {
    place: number;
    placeShip: string;
    heading: number;
    headingShip: string;
    rows: [string, number, number][];
  };
}

export function fleetsHooks(
  director: FleetsDirector,
  stage: RoadStage,
): FleetsHooks {
  const chart = stage.chart;
  const { fleets } = stage.handoff;
  const ids = [...director.moves.ids];
  const n = ids.length;
  const recStride = REC_HEAD + n * REC_SHIP;
  let rec: Float32Array | null = null;
  let recFrames = 0;
  let recMax = 0;
  const kept: (Uint8Array | null)[] = [null, null];
  const eye = new Vector3();
  const target = new Vector3();

  const base = () => window.__road?.scrollFor(1) ?? 0;
  const scrollFor = (p: number) =>
    base() + Math.min(1, p) * FLEETS_LENGTH * window.innerHeight;
  const jump = (p: number) => {
    const y = scrollFor(p);
    if (window.__lenis)
      window.__lenis.scrollTo(y, { immediate: true, force: true });
    else window.scrollTo(0, y);
    ScrollTrigger.update();
    ScrollTrigger.getById("road")?.getTween()?.progress(1);
    if (p > 0) director.ensure();
  };
  const draw = (time: number) => {
    if (roadHandoff.screens > FLEETS_JOIN)
      director.draw(roadHandoff.screens, time);
    else stage.draw(1, time);
  };
  const nextFrame = () =>
    new Promise<void>((r) => requestAnimationFrame(() => r()));
  const gl = () => chart.renderer.getContext() as WebGL2RenderingContext;
  const read = () => {
    const g = gl();
    const px = new Uint8Array(g.drawingBufferWidth * g.drawingBufferHeight * 4);
    g.readPixels(
      0,
      0,
      g.drawingBufferWidth,
      g.drawingBufferHeight,
      g.RGBA,
      g.UNSIGNED_BYTE,
      px,
    );
    return px;
  };
  const count = (a: Uint8Array, b: Uint8Array) => {
    if (a.length !== b.length) return -1;
    let d = 0;
    for (let o = 0; o < a.length; o += 4)
      if (a[o] !== b[o] || a[o + 1] !== b[o + 1] || a[o + 2] !== b[o + 2]) d++;
    return d;
  };
  /** The first pixel in which two read-backs differ, as "x,y" from the drawing buffer's bottom left, with its two colours; "" if none (the join's wandering pixel, session 60). */
  const where = (a: Uint8Array, b: Uint8Array) => {
    if (a.length !== b.length) return "";
    const w = gl().drawingBufferWidth;
    for (let o = 0; o < a.length; o += 4)
      if (a[o] !== b[o] || a[o + 1] !== b[o + 1] || a[o + 2] !== b[o + 2]) {
        const p = o / 4;
        return `${p % w},${Math.floor(p / w)} (${a[o]} ${a[o + 1]} ${a[o + 2]} / ${b[o]} ${b[o + 1]} ${b[o + 2]})`;
      }
    return "";
  };
  /**
   * The chart's objects of a name as they are shown now, and a call that
   * gives that back: a check that hides or shows them leaves them as it
   * found them, not shown (stage A's review, 1.3: after `pixels()` at the
   * join the drawings' layer stood in scene 2's frames).
   */
  const keepShown = (name: string) => {
    const kept: [Object3D, boolean][] = [];
    chart.scene.traverse((o) => {
      if (o.name === name) kept.push([o, o.visible]);
    });
    return () => {
      for (const [o, shown] of kept) o.visible = shown;
    };
  };
  /** Every pixel in which two read-backs differ, as "x,y" from the drawing buffer's bottom left (the first 64): where the read's own noise falls (stage A's review, 1.1). */
  const wheres = (a: Uint8Array, b: Uint8Array) => {
    const out: string[] = [];
    if (a.length !== b.length) return out;
    const w = gl().drawingBufferWidth;
    for (let o = 0; o < a.length && out.length < 64; o += 4)
      if (a[o] !== b[o] || a[o + 1] !== b[o + 1] || a[o + 2] !== b[o + 2]) {
        const p = o / 4;
        out.push(`${p % w},${Math.floor(p / w)}`);
      }
    return out;
  };

  let flight: number[][] | null = null;
  director.onFrame = () => {
    const sprites = director.sprites;
    if (flight && flight.length < 3600) {
      const { eye, target, fov } = director.frameView;
      flight.push([
        director.cardPhase,
        director.cardShare,
        eye.x,
        eye.y,
        eye.z,
        target.x,
        target.y,
        target.z,
        fov,
        director.cardShip,
        sprites ? sprites.stats.queued + sprites.stats.inFlight : 0,
      ]);
    }
    if (!rec || recFrames >= recMax) return;
    const o = recFrames * recStride;
    rec[o] = performance.now();
    // The clock's share of the morning: the pass script reckons the
    // paths' own bend from it.
    rec[o + 1] = (director.clock - MORNING.from) / (MORNING.to - MORNING.from);
    if (sprites && director.active) {
      rec[o + 2] = sprites.stats.frameMs;
      rec[o + 3] = sprites.stats.frameUploadMs;
      rec[o + 4] = sprites.stats.queued;
      rec[o + 5] = sprites.stats.inFlight;
      // What the frame wrote (the atlas's bytes; the large drawing's strip,
      // mip levels or storage, the atlas's priming): for a late frame's
      // cause.
      rec[o + 6] = sprites.stats.frameUploadBytes;
      rec[o + 7] = sprites.stats.frameWrites;
      for (let i = 0; i < n; i++) {
        const r = o + REC_HEAD + i * REC_SHIP;
        const m = director.marks[i];
        const laid = m >= 0 ? fleets.drawn.alpha[m] : 0;
        rec[r] = laid * sprites.glyphAlpha[i];
        rec[r + 1] = sprites.drawAlpha[i];
        rec[r + 2] = sprites.dispX[i];
        rec[r + 3] = sprites.dispY[i];
        rec[r + 4] = sprites.dispTruck[i];
        rec[r + 5] = sprites.ownX[i];
        rec[r + 6] = sprites.ownY[i];
        rec[r + 7] = sprites.truckPx[i];
        rec[r + 8] = sprites.inFrame[i];
        rec[r + 9] = sprites.layoutAlpha[i];
        rec[r + 10] = sprites.drawnAlpha[i];
      }
    } else rec.fill(0, o + 2, o + recStride);
    recFrames++;
  };

  return {
    ready: true,
    stats: chart.stats,
    get sprites() {
      return director.sprites?.stats ?? null;
    },
    ids,
    primeMs: () => director.primeMs,
    setApproach: (p) => {
      director.approach = p ?? APPROACH_P;
    },
    quality: (level) => {
      // (The ladder is the chart's own and private to it: reached here, for
      // the measurement alone, as the chart's `quality` option forces it.)
      (
        chart as unknown as { quality: { force: (l: number) => void } }
      ).quality.force(level);
      return chart.renderer.getPixelRatio();
    },
    madeMs: () => director.makeSteps.map(([name, ms, at]) => [name, ms, at]),
    pin: { base: 0, length: FLEETS_LENGTH, interludes: [] },
    beats: FLEETS_BEATS,
    review: REVIEW,
    scrollFor,
    progress: () => director.screens / FLEETS_LENGTH,
    clock: () => director.clock,
    clockAt: (p) => fleetsClock(p * FLEETS_LENGTH),
    state: () => ({
      made: director.ready,
      active: director.active,
      screens: roadHandoff.screens,
      roadP: roadHandoff.p,
    }),
    fleet: () =>
      ids.map((id, i) => {
        const sh = director.ships[i];
        const look = shipLook(id);
        const m = director.marks[i];
        return {
          id,
          side: director.moves.ships[i].side,
          x: sh.x,
          y: sh.y,
          heading: sh.heading,
          length: (look?.type.spec.hull.waterlineLength ?? 52) * sh.scale,
          beam: (look?.type.form.beam ?? 14) * sh.scale,
          glyph: m >= 0 ? fleets.drawn.alpha[m] : 0,
          glyphHeight: m >= 0 ? fleets.drawn.height[m] : 0,
        };
      }),
    cameraAt: (p) => {
      director.cameraAt(p * FLEETS_LENGTH, eye, target);
      return {
        eye: [eye.x, eye.y, eye.z],
        target: [target.x, target.y, target.z],
        nearest: { id: "", km: 0 },
      };
    },
    jump,
    closeUps: () => {
      const sprites = director.sprites;
      const info = sprites?.largeInfo() ?? null;
      return {
        list: director.closes.map((c) => ({
          id: c.spec.id,
          ship: c.spec.ship,
          span: c.spec.span,
          share: closeShare(c.spec, director.screens),
          truck: sprites?.dispTruck[c.index] ?? 0,
          x: sprites?.dispX[c.index] ?? 0,
          y: sprites?.dispY[c.index] ?? 0,
          drawAlpha: sprites?.drawAlpha[c.index] ?? 0,
        })),
        large: info
          ? {
              ship: info.ship >= 0 ? ids[info.ship] : "",
              truckPx: info.truckPx,
              asked: info.asked,
              refused: info.refused,
              ready: info.ready,
              shown: info.shown,
            }
          : null,
      };
    },
    bench: async (frames, p, alternate, cold) => {
      if (p !== undefined) jump(p);
      const sprites = director.sprites;
      roadHandoff.held = true;
      // The engraved sea and the plan in ink show and hide themselves each
      // frame, so each is switched by its own flag ("plan": the ink and its
      // names, their work as well as their drawing).
      const own =
        alternate === "engraved-sea" ||
        alternate === "plan" ||
        alternate === "names";
      const giveBack = alternate && !own ? keepShown(alternate) : () => {};
      const seaWas = director.sea?.enabled;
      try {
        if (cold) sprites?.clear();
        else {
          // Warm: everything this view wants drawn and on the GPU first.
          for (let k = 0; k < 900; k++) {
            draw(performance.now() / 1000);
            await nextFrame();
            const s = director.sprites;
            if (
              k > 20 &&
              director.ready &&
              (!s ||
                (s.stats.queued === 0 &&
                  s.stats.inFlight === 0 &&
                  s.pool.done.length === 0))
            )
              break;
          }
        }
        return await benchFrames(
          gl(),
          draw,
          frames,
          alternate
            ? (i) => {
                if (alternate === "engraved-sea") {
                  if (director.sea) director.sea.enabled = i % 2 === 0;
                } else if (alternate === "plan") {
                  if (director.ink) director.ink.off = i % 2 !== 0;
                } else if (alternate === "names") {
                  if (director.names) director.names.off = i % 2 !== 0;
                } else chart.showNamed(alternate, i % 2 === 0);
              }
            : undefined,
        );
      } finally {
        roadHandoff.held = false;
        giveBack();
        if (director.sea && seaWas !== undefined) director.sea.enabled = seaWas;
        if (director.ink) director.ink.off = false;
        if (director.names) director.names.off = false;
      }
    },
    shownNames: () => {
      const out: Record<string, boolean[]> = {};
      chart.scene.traverse((o) => {
        if (!LAYER_NAMES.includes(o.name)) return;
        const shown = out[o.name] ?? [];
        shown.push(o.visible);
        out[o.name] = shown;
      });
      return out;
    },
    record: (on, frames = 7200) => {
      if (on) {
        recMax = frames;
        rec = new Float32Array(frames * recStride);
        recFrames = 0;
        return null;
      }
      const out = rec ? Array.from(rec.subarray(0, recFrames * recStride)) : [];
      const r = {
        frames: recFrames,
        stride: recStride,
        head: REC_HEAD,
        ship: REC_SHIP,
        data: out,
      };
      rec = null;
      return r;
    },
    clear: () => director.sprites?.clear(),
    rest: (on) => {
      if (director.sprites) director.sprites.resting = on;
      if (director.sea) director.sea.resting = on;
    },
    sea: () =>
      director.sea
        ? { strength: director.sea.strength, hulls: director.sea.hullCount }
        : null,
    signals: () => {
      const g = director.signals;
      if (!g) return null;
      const flags: number[][] = [];
      for (let k = 0; k < g.count; k++)
        flags.push(Array.from(g.rows.subarray(k * 7, k * 7 + 7)));
      return { spans: g.spans(), flags };
    },
    hold: (on) => {
      roadHandoff.held = on;
    },
    frameAt: (screens, time) => {
      director.draw(screens, time ?? gsap.ticker.time);
    },
    farLine: () =>
      director.far
        ? {
            count: director.far.count,
            shown: ids.filter((_, i) => (director.far?.shown[i] ?? 0) > 0.05),
          }
        : null,
    plan: () => {
      const ink = director.ink;
      if (!ink) return null;
      const frame = chart.peekFrame();
      const camera = frame.camera;
      const w = frame.width / frame.dpr;
      const h = frame.height / frame.dpr;
      const v = new Vector3();
      const ships: { id: string; alpha: number; box: number[] }[] = [];
      for (let i = 0; i < n; i++) {
        const m = director.marks[i];
        if (m < 0) continue;
        const alpha = fleets.drawn.alpha[m];
        const tall = fleets.drawn.height[m] / frame.dpr;
        if (!(alpha >= 0.05) || !(tall > 0)) continue;
        v.set(fleets.drawn.x[m], fleets.drawn.y[m], 0).applyMatrix4(
          camera.matrixWorldInverse,
        );
        if (v.z > -camera.near) continue;
        v.applyMatrix4(camera.projectionMatrix);
        const x = (v.x * 0.5 + 0.5) * w;
        const y = (0.5 - v.y * 0.5) * h;
        // (The labels' own box of a ship: lettering/HeadLabels.ts, SHIP_HALF_WIDTH and SHIP_BELOW.)
        ships.push({
          id: ids[i],
          alpha,
          box: [x - 0.6 * tall, y - tall, x + 0.6 * tall, y + 0.15 * tall],
        });
      }
      return {
        ...ink.snapshot(frame),
        ships,
        text: director.text.quads.map((q) => Array.from(q)),
      };
    },
    planWhy: () => director.ink?.names.explain() ?? [],
    planNames: () => director.ink?.names.snapshot() ?? [],
    planClock: (step) => {
      director.ink?.names.setClock(step);
    },
    hidePlanNames: (hidden) => {
      director.ink?.names.setHidden(hidden);
    },
    hidePlanInk: (hidden) => {
      if (director.ink) director.ink.hidden = hidden;
    },
    shipNames: () => {
      const names = director.names;
      if (!names) return null;
      const shot = names.snapshot();
      return {
        names: shot.names,
        asked: shot.asked,
        hulls: shot.hulls.map((box, i) => ({ id: ids[i], box })),
        text: director.text.quads.map((q) => Array.from(q)),
      };
    },
    shipNamesClock: (step) => {
      director.names?.setClock(step);
    },
    hideShipNames: (hidden) => {
      director.names?.setHidden(hidden);
    },
    seaOn: (on) => {
      if (director.sea) director.sea.enabled = on;
    },
    keep: (slot) => {
      const was = roadHandoff.held;
      roadHandoff.held = true;
      try {
        draw(gsap.ticker.time);
        kept[slot] = read();
      } finally {
        roadHandoff.held = was;
      }
    },
    differ: () => {
      const [a, b] = kept;
      return a && b ? count(a, b) : -1;
    },
    joinDiffer: (screens) => {
      const was = roadHandoff.held;
      roadHandoff.held = true;
      try {
        // One time for both, a little after the last frame's, so whatever
        // runs by the clock (the lanterns' flicker, a label's fade) has the
        // same step in each.
        const time = gsap.ticker.time;
        stage.draw(1, time);
        const first = read();
        stage.draw(1, time);
        const a = read();
        director.draw(screens, time);
        const b = read();
        // Scene 2's own again, for the frame after: what scene 3 set on
        // scene 2's layers past the join (the gates, the tables let go, the
        // lanterns, the labels' rule) handed back first, as scene 2's own
        // loop does (stage A's review, 1.2: that frame was drawn with scene
        // 3's settings and its layers on).
        director.near(1);
        stage.draw(1, time);
        return {
          join: count(a, b),
          own: count(first, a),
          joinAt: where(a, b),
          ownAt: where(first, a),
          joinAll: wheres(a, b),
          ownAll: wheres(first, a),
        };
      } finally {
        roadHandoff.held = was;
      }
    },
    pixels: (blind = false) => {
      const sprites = director.sprites;
      if (!sprites) return [];
      const g = gl();
      const w = g.drawingBufferWidth;
      const h = g.drawingBufferHeight;
      const was = roadHandoff.held;
      roadHandoff.held = true;
      let withLayer: Uint8Array;
      let without: Uint8Array;
      const time = gsap.ticker.time;
      const giveBack = keepShown("ship-sprites");
      try {
        if (blind) chart.showNamed("ship-sprites", false);
        draw(time);
        withLayer = read();
        chart.showNamed("ship-sprites", false);
        draw(time);
        without = read();
      } finally {
        giveBack();
        roadHandoff.held = was;
      }
      const out: PixelRow[] = [];
      for (let i = 0; i < n; i++) {
        const truck = sprites.dispTruck[i];
        if (!sprites.inFrame[i] || truck <= 0) continue;
        const x0 = Math.round(sprites.dispX[i] - PIXEL_BOX.half * truck);
        const x1 = Math.round(sprites.dispX[i] + PIXEL_BOX.half * truck);
        const y0 = Math.round(sprites.dispY[i] - PIXEL_BOX.top * truck);
        const y1 = Math.round(sprites.dispY[i] - PIXEL_BOX.foot * truck);
        const inside = x0 >= 0 && y0 >= 0 && x1 < w && y1 < h;
        let changed = 0;
        let area = 0;
        if (inside)
          for (let y = y0; y <= y1; y++) {
            // The read-back's rows run from the bottom.
            const row = (h - 1 - y) * w;
            for (let x = x0; x <= x1; x++) {
              const o = (row + x) * 4;
              area++;
              if (
                Math.abs(withLayer[o] - without[o]) >= PIXEL_STEP ||
                Math.abs(withLayer[o + 1] - without[o + 1]) >= PIXEL_STEP ||
                Math.abs(withLayer[o + 2] - without[o + 2]) >= PIXEL_STEP
              )
                changed++;
            }
          }
        out.push({
          id: ids[i],
          p: director.screens / FLEETS_LENGTH,
          drawAlpha: sprites.drawAlpha[i],
          drawn: sprites.drawnAlpha[i],
          haze: sprites.hazeAlpha[i],
          truck,
          inside,
          area,
          changed,
        });
      }
      return out;
    },
    cardCheck: () => {
      const sprites = director.sprites;
      const i = director.cardShip;
      if (!sprites || i < 0) return null;
      const box = [0, 0, 0, 0];
      const known = director.cardBox(box);
      const g = gl();
      const w = g.drawingBufferWidth;
      const h = g.drawingBufferHeight;
      const dpr = chart.peekFrame().dpr;
      const canvas = chart.renderer.domElement.getBoundingClientRect();
      const leaf = document
        .querySelector("[data-el=ship-card]")
        ?.getBoundingClientRect();
      // The leaf's box in the drawing buffer's px (none: nowhere).
      const lx0 = leaf ? (leaf.left - canvas.left) * dpr : 0;
      const ly0 = leaf ? (leaf.top - canvas.top) * dpr : 0;
      const lx1 = leaf ? (leaf.right - canvas.left) * dpr : -1;
      const ly1 = leaf ? (leaf.bottom - canvas.top) * dpr : -1;
      const was = roadHandoff.held;
      roadHandoff.held = true;
      let withLayer: Uint8Array;
      let without: Uint8Array;
      const time = gsap.ticker.time;
      const giveBack = keepShown("ship-sprites");
      try {
        draw(time);
        withLayer = read();
        chart.showNamed("ship-sprites", false);
        draw(time);
        without = read();
      } finally {
        giveBack();
        roadHandoff.held = was;
      }
      const changed = (x: number, y: number) => {
        // The read-back's rows run from the bottom.
        const o = ((h - 1 - y) * w + x) * 4;
        return (
          Math.abs(withLayer[o] - without[o]) >= PIXEL_STEP ||
          Math.abs(withLayer[o + 1] - without[o + 1]) >= PIXEL_STEP ||
          Math.abs(withLayer[o + 2] - without[o + 2]) >= PIXEL_STEP
        );
      };
      const span = (a: number, b: number, most: number) =>
        [Math.max(0, Math.ceil(a)), Math.min(most - 1, Math.floor(b))] as const;
      let ship = 0;
      let under = 0;
      if (known) {
        const [x0, x1] = span(box[0] * dpr, box[2] * dpr, w);
        const [y0, y1] = span(box[1] * dpr, box[3] * dpr, h);
        for (let y = y0; y <= y1; y++)
          for (let x = x0; x <= x1; x++) {
            if (!changed(x, y)) continue;
            ship++;
            if (x >= lx0 && x <= lx1 && y >= ly0 && y <= ly1) under++;
          }
      }
      let others = 0;
      const [x0, x1] = span(lx0, lx1, w);
      const [y0, y1] = span(ly0, ly1, h);
      for (let y = y0; y <= y1; y++)
        for (let x = x0; x <= x1; x++) if (changed(x, y)) others++;
      return {
        id: ids[i],
        quarter: director.cardQuarter,
        depression: director.cardDepression,
        rule: director.cardRule,
        box: known ? box : null,
        truck: sprites.dispTruck[i] / dpr,
        ship,
        under,
        others,
      };
    },
    shipAt: (x, y) => {
      const i = director.shipAt(x, y);
      return i >= 0 ? ids[i] : null;
    },
    shipSpot: (id) => {
      const i = ids.indexOf(id);
      if (i < 0 || !director.active) return null;
      const frame = chart.peekFrame();
      const camera = frame.camera;
      const w = frame.width / frame.dpr;
      const h = frame.height / frame.dpr;
      const sh = director.ships[i];
      const v = new Vector3(sh.x, sh.y, 0).applyMatrix4(
        camera.matrixWorldInverse,
      );
      const depth = -v.z;
      if (!(depth > 0.001)) return null;
      v.applyMatrix4(camera.projectionMatrix);
      const sx = ((v.x + 1) / 2) * w;
      const sy = ((1 - v.y) / 2) * h;
      // (Her truck's height in CSS px: the layer reckons it in the top rung's px.)
      const tall = (director.sprites?.truckPx[i] ?? 0) / chartPixelRatio(0);
      // Points of her, from her hull up her masts and to either hand.
      const spots: [number, number][] = [];
      for (const up of [0.3, 0.12, 0.5, 0.7, 0.9, 0.04])
        for (const across of [0, -0.15, 0.15, -0.3, 0.3])
          spots.push([sx + across * tall, sy - Math.max(3, up * tall)]);
      // A whole px (a click's place is one), hers and no other's for two px
      // about it: where far ships' boxes lie over one another a point at a
      // box's very edge is another ship's a hair off.
      const hers = (x: number, y: number) =>
        x >= 3 &&
        x <= w - 3 &&
        y >= 3 &&
        y <= h - 3 &&
        director.shipAt(x, y) === i;
      for (const [fx, fy] of spots) {
        const x = Math.round(fx);
        const y = Math.round(fy);
        if (
          hers(x, y) &&
          hers(x - 2, y) &&
          hers(x + 2, y) &&
          hers(x, y - 2) &&
          hers(x, y + 2)
        )
          return [x, y];
      }
      return null;
    },
    flyClock: (step) => {
      director.flyStep = step;
    },
    flight: (on) => {
      if (on) {
        flight = [];
        return null;
      }
      const out = flight;
      flight = null;
      return out;
    },
    joinPlaces: () => {
      stage.director.applyState(1);
      const places = director.moves.places();
      director.moves.at(MORNING.from, places);
      const it = fleets.intent;
      const out = {
        place: 0,
        placeShip: "",
        heading: 0,
        headingShip: "",
        rows: [] as [string, number, number][],
      };
      // Real metres a world km at the fleets' latitude.
      const m = 1000 * Math.cos((36.15 * Math.PI) / 180);
      for (let i = 0; i < n; i++) {
        const k = director.marks[i];
        if (k < 0) continue;
        const d =
          Math.hypot(
            worldX(places.lon[i]) - it.x[k],
            worldY(places.lat[i]) - it.y[k],
          ) * m;
        // (The glyphs' headings are in radians.)
        let h =
          Math.abs(places.heading[i] - (it.heading[k] * 180) / Math.PI) % 360;
        if (h > 180) h = 360 - h;
        if (d > out.place) {
          out.place = d;
          out.placeShip = ids[i];
        }
        if (h > out.heading) {
          out.heading = h;
          out.headingShip = ids[i];
        }
        if (d > 0.01 || h > 0.001) out.rows.push([ids[i], d, h]);
      }
      return out;
    },
    view: (id) => {
      const sprites = director.sprites;
      if (!sprites) return null;
      const i = sprites.indexOf(id);
      if (i < 0) return null;
      const m = director.marks[i];
      const laid = m >= 0 ? fleets.drawn.alpha[m] : 0;
      return {
        ...sprites.viewInfo(i),
        drawAlpha: sprites.drawAlpha[i],
        glyphAlpha: laid * sprites.glyphAlpha[i],
        layoutAlpha: laid,
        dispTruck: sprites.dispTruck[i],
        shownKey: sprites.shownKey(i),
      };
    },
  };
}
