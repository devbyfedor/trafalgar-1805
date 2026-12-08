import { PerspectiveCamera, Vector3 } from "three";
import { shipLook } from "@/scenes/03-fleets/look/catalog";
import { RAD } from "@/scenes/03-fleets/look/math";
import type { LookType } from "@/scenes/03-fleets/look/types";
import { EXPECTS_LENGTH, expectsClock } from "./beats";
import type { ExpectsCamera } from "./camera";
import { LAST_MINUTE, type ShipAt, shipsAt, victoryAt } from "./look/chrono";
import { bearingDir } from "./look/space";
import { isBuilt, NEAR_RANGE } from "./look/stage";
import { type Steps, whole } from "./slices";

/**
 * Where a near ship changes from a worker's drawing to geometry (A3 part 3;
 * docs/decisions.md, "Scene 4, stage A: A3 part 3"). The ships that come
 * within NEAR_RANGE (300 m) of the Victory are built once as geometry
 * (`stage.ts`); until part 3 each changed in one frame where she crossed
 * 300 m, her look (the drawing's painter against the geometry's painting),
 * her marks on the water and the near shadow maps all at once, and where the
 * camera held her then the step showed (the Héros in the way to the end
 * frame, 13.5 screens, at every size).
 *
 * Now each changes **where she is out of the frame**: at the latest screen
 * at or before the one where she first comes within 300 m (and, for a ship
 * that goes out of it again, at the first such screen after) about which she
 * stays out of the frame for a stretch of the scroll (`RUN` screens, so a
 * fast scroll cannot jump from her drawing in the frame to her geometry in
 * the frame in one step). She is geometry from that screen on, whatever
 * her range: the geometry stands well at 400 to 600 m too. The screens are
 * found from the scene's own camera and clock for the window's aspect (a
 * wider window adds its width on the right: `camera.ts`), when the stage is
 * made and again on a resize, never per frame; so one position of the
 * scroll gives one frame, either way it is come to.
 *
 * Where a ship stays in the frame all the way from the scene's start to her
 * 300 m, she changes there as before (`seenThrough`): none does on the
 * camera of A3 part 3.
 */

/** A near ship's time near the Victory, minutes after 11.40 (from the first to the last minute she is within NEAR_RANGE). */
export interface NearSpan {
  id: string;
  type: LookType;
  from: number;
  to: number;
}

/** Where she is geometry, in screens of the scroll and the minutes there; `seenThrough` if no stretch out of the frame was found for a change. */
export interface NearSwap {
  id: string;
  /** Geometry from this screen (inclusive) to `toScreen` (inclusive). */
  fromScreen: number;
  toScreen: number;
  /** The clock's minutes at those screens. */
  fromMinute: number;
  toMinute: number;
  seenThrough: boolean;
}

/** The minute step of the spans' search (the stage's since A3 part 1: its ships are built in their state at the middle of these spans). */
export const SPAN_STEP = 0.5;
/** The screens' step of the frame search. */
const STEP = 0.02;
/** A stretch out of the frame long enough for a change, screens (about 70 px of scroll at 720 px a screen). */
export const RUN = 0.1;
/** The change kept this far inside the stretch from its end, screens. */
const EDGE = 0.04;
/** Clear of the frame by this much of its half-size (her wake, her flags, the frame's edge). */
const MARGIN = 0.06;

/**
 * Every ship built as geometry and her time near (within NEAR_RANGE), by
 * the chronology at every SPAN_STEP minute: one span a ship, from her
 * first minute near to her last (no ship goes out of 300 m and comes in
 * again in the scene's hour).
 */
export function nearSpans(step = SPAN_STEP): NearSpan[] {
  return whole(nearSpansSteps(step));
}

/** `nearSpans` in steps (`slices.ts`): a minute's step a step. */
export function* nearSpansSteps(step = SPAN_STEP): Steps<NearSpan[]> {
  const spans = new Map<string, NearSpan>();
  const last = Math.round(LAST_MINUTE / step);
  for (let k = 0; k <= last; k++) {
    yield "spans: a minute";
    const m = k * step;
    for (const s of shipsAt(m)) {
      if (s.range >= NEAR_RANGE || !isBuilt(s.id)) continue;
      const span = spans.get(s.id);
      if (span) span.to = m;
      else {
        const look = shipLook(s.id);
        if (look)
          spans.set(s.id, { id: s.id, type: look.type, from: m, to: m });
      }
    }
  }
  return [...spans.values()];
}

/** Lays `camera` on a view for a frame of `aspect` (the stage's own way: its eye, line of sight, pitch, lens, and the level shifted in the frame). */
export function layView(
  camera: PerspectiveCamera,
  v: {
    eye: readonly [number, number, number];
    look: number;
    pitch: number;
    vfov: number;
    horizon: number;
  },
  aspect: number,
): void {
  const c = camera;
  c.fov = v.vfov;
  c.aspect = aspect;
  c.position.set(v.eye[0], v.eye[1], v.eye[2]);
  const d = bearingDir(v.look);
  const p = v.pitch * RAD;
  c.up.set(0, 1, 0);
  c.lookAt(
    v.eye[0] + d[0] * Math.cos(p),
    v.eye[1] + Math.sin(p),
    v.eye[2] + d[2] * Math.cos(p),
  );
  c.updateProjectionMatrix();
  // The rising front: the frame shifted, the camera kept as it is.
  c.projectionMatrix.elements[9] += (v.horizon - 0.5) * 2;
  c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
  c.updateMatrixWorld(true);
}

const ALONG = [-0.65, -0.32, 0, 0.32, 0.65];
const ACROSS = [-8, 8];
const UP = [0, 0.5, 1];
const P = new Vector3();

/** Her waterline's length and her trucks' height, m (what `inFrame` reads). */
export function formOf(type: LookType): { length: number; truck: number } {
  return {
    length: type.spec.hull.waterlineLength,
    truck: Math.max(...type.spec.rig.masts.map((m) => m.truckY)),
  };
}

/**
 * Whether any of her hull's and rig's points (a lattice over her
 * waterline's length, a little more, her breadth and her height to the
 * trucks) shows in the frame, within `margin` of its half-size of it.
 * Nothing is allocated: the stage asks it every frame.
 */
export function inFrame(
  camera: PerspectiveCamera,
  at: Pick<ShipAt, "x" | "z" | "heading">,
  form: { length: number; truck: number },
  margin = MARGIN,
): boolean {
  const h = at.heading * RAD;
  const dx = Math.sin(h);
  const dz = -Math.cos(h);
  const lim = 1 + margin;
  for (const a of ALONG)
    for (const s of ACROSS)
      for (const y of UP) {
        P.set(
          at.x + dx * a * form.length - dz * s,
          y * form.truck,
          at.z + dz * a * form.length + dx * s,
        );
        P.applyMatrix4(camera.matrixWorldInverse);
        if (P.z > -1) continue;
        P.applyMatrix4(camera.projectionMatrix);
        if (Math.abs(P.x) <= lim && Math.abs(P.y) <= lim) return true;
      }
  return false;
}

/** The near shadow maps' reach from the eye, m (the stage's, since A3 part 1). */
export const SHADOW_NEAR = 260;

/**
 * Whether a near ship shown as geometry asks for one of the near shadow
 * maps (A3 part 3): within SHADOW_NEAR of the eye, as before, **or in the
 * frame** (within the margin), so that she never gains or loses her
 * shadows while she shows; the maps go to the ships that ask, in the order
 * of their time near (the Téméraire first, then the allied ships as they
 * come within 300 m), not by their nearness to the eye, which changed
 * hands between two ships in the frame (the Bucentaure took the Téméraire's
 * map in the way to the end frame, and lost it again). Nothing allocated.
 *
 * Session 96: "in the frame" here reaches MAP_MARGIN beyond it, so a ship
 * that comes into the frame on a quick turn of the camera (beat 4's way
 * from the Royal Sovereign onto the allied centre sweeps them in at some
 * 25 half-frames a screen, the frame's own margin passed within one step
 * of 0.005 screens) asks for her map some steps before she shows.
 */
export function wantsMap(
  camera: PerspectiveCamera,
  eye: { x: number; z: number },
  at: Pick<ShipAt, "x" | "z" | "heading">,
  form: { length: number; truck: number },
): boolean {
  return (
    Math.hypot(at.x - eye.x, at.z - eye.z) < SHADOW_NEAR ||
    inFrame(camera, at, form, MAP_MARGIN)
  );
}

/**
 * The near ships that may hold one of the two near shadow maps (session
 * 98): the two that hold them in the end frame, the Téméraire astern of
 * her and the Redoutable. With beat 4's camera of session 98 (82 m off her
 * quarter, looking along the allied centre) the Héros, the Santísima
 * Trinidad and the Bucentaure stand in the frame from about screen 15.4 to
 * the scene's end, 500 to 1000 m off, each geometry from the last screen
 * she was out of it; two maps cannot go round four ships there without
 * changing hands in the frame (each took the map from the one before her
 * as she became geometry: three ships lost their shadows while they
 * showed). So those three are toned by their own surfaces alone, all the
 * way, as the Bucentaure was in the end frame before; at their range in
 * beat 4 a cast shadow is a pixel or two of a sail.
 */
const MAP_HOLDERS: ReadonlySet<string> = new Set(["temeraire", "redoutable"]);

/** Whether a near ship may hold a near shadow map at all (`MAP_HOLDERS`). */
export function mayHoldMap(id: string): boolean {
  return MAP_HOLDERS.has(id);
}

/** How far beyond the frame a ship asks for a near map, as a share of its half-size (session 96). */
const MAP_MARGIN = 0.5;

/**
 * Whether a near ship stands in or about the frame (within MAP_MARGIN of
 * it): where one that can hold no near map is drawn in the frame itself
 * (session 99: near the eye but out of the frame, the Santísima Trinidad
 * some 130 to 160 m off through beat 7, she was drawn to no end).
 */
export function aboutFrame(
  camera: PerspectiveCamera,
  at: Pick<ShipAt, "x" | "z" | "heading">,
  form: { length: number; truck: number },
): boolean {
  return inFrame(camera, at, form, MAP_MARGIN);
}

/** The first screen at which the clock reaches `minute` (the clock never runs back). */
export function screenOf(minute: number): number {
  if (expectsClock(0) >= minute) return 0;
  if (expectsClock(EXPECTS_LENGTH) < minute) return Number.POSITIVE_INFINITY;
  let lo = 0;
  let hi = EXPECTS_LENGTH;
  for (let k = 0; k < 40; k++) {
    const mid = (lo + hi) / 2;
    if (expectsClock(mid) >= minute) hi = mid;
    else lo = mid;
  }
  return hi;
}

/**
 * Each near ship's screens as geometry for a frame of `aspect`, from the
 * scene's camera and clock. Out of the frame is checked every STEP screens
 * from her 300 m back toward the scene's start (and from her leaving it on,
 * for a ship that does), one chronology a step for every ship still looking.
 */
export function nearSwaps(
  spans: readonly NearSpan[],
  camera: ExpectsCamera,
  aspect: number,
): NearSwap[] {
  return whole(nearSwapsSteps(spans, camera, aspect));
}

/** `nearSwaps` in steps (`slices.ts`): a step of the search a step. */
export function* nearSwapsSteps(
  spans: readonly NearSpan[],
  camera: ExpectsCamera,
  aspect: number,
): Steps<NearSwap[]> {
  const lens = new PerspectiveCamera(40, aspect, 2, 60000);
  const view = {
    eye: [0, 0, 0] as [number, number, number],
    look: 0,
    pitch: 0,
    vfov: 40,
    horizon: 0.5,
  };
  /** Whether each asked ship is out of the frame at screen `s`. */
  const outAt = (s: number, ids: readonly NearSpan[]): boolean[] => {
    const minute = expectsClock(s);
    camera.viewAt(s, victoryAt(minute).heading, view, aspect);
    layView(lens, view, aspect);
    const ships = shipsAt(minute);
    return ids.map((span) => {
      const at = ships.find((q) => q.id === span.id);
      return !at || !inFrame(lens, at, formOf(span.type));
    });
  };
  /**
   * Where the change goes, searching from `start` in steps of `dir`: the
   * first stretch of RUN screens out of the frame met that way; the change
   * at `start` if she is out about it already, else at the stretch's edge
   * nearer `start` (EDGE inside it). null: none before the scroll's end.
   */
  const search = function* (
    starts: number[],
    dir: 1 | -1,
    ships: NearSpan[],
  ): Steps<(number | null)[]> {
    const found: (number | null)[] = ships.map(() => null);
    const runFrom: (number | null)[] = ships.map(() => null);
    const need = Math.round(RUN / STEP);
    const runs = ships.map(() => 0);
    // Each ship's first step of her walk: out there, the change is at her start.
    const firstAsked: (number | null)[] = ships.map(() => null);
    // One walk for all: from the furthest start, each ship's own walk
    // beginning at her start.
    const first =
      dir < 0
        ? Math.max(...starts)
        : Math.min(...starts.filter(Number.isFinite));
    for (let k = 0; ; k++) {
      yield "swaps: a step of the search";
      const s = first + dir * k * STEP;
      if (s < -1e-9 || s > EXPECTS_LENGTH + 1e-9) break;
      const asked = ships.filter(
        (_, i) =>
          found[i] === null &&
          (dir < 0 ? s <= starts[i] + 1e-9 : s >= starts[i] - 1e-9),
      );
      if (!asked.length) {
        if (found.every((f, i) => f !== null || !Number.isFinite(starts[i])))
          break;
        continue;
      }
      const out = outAt(s, asked);
      asked.forEach((span, j) => {
        const i = ships.indexOf(span);
        if (firstAsked[i] === null) firstAsked[i] = s;
        if (out[j]) {
          if (runs[i] === 0) runFrom[i] = s;
          runs[i]++;
          if (runs[i] > need) {
            // The stretch from runFrom (its end nearer the start) away from
            // the start: the change at the start if the stretch holds it,
            // else EDGE inside the stretch from that end.
            const near = runFrom[i] as number;
            found[i] = near === firstAsked[i] ? starts[i] : near + dir * EDGE;
          }
        } else runs[i] = 0;
      });
    }
    return found;
  };

  const out: NearSwap[] = [];
  const entering = spans.filter((s) => s.from > 0);
  const inStarts = entering.map((s) => screenOf(s.from));
  const inFound = yield* search(inStarts, -1, entering);
  const leaving = spans.filter((s) => s.to < LAST_MINUTE);
  const outStarts = leaving.map((s) => screenOf(s.to + SPAN_STEP));
  const outFound = yield* search(outStarts, 1, leaving);
  for (const span of spans) {
    const e = entering.indexOf(span);
    const l = leaving.indexOf(span);
    let fromScreen = 0;
    let seen = false;
    if (e >= 0) {
      const f = inFound[e];
      seen = f === null;
      fromScreen = f ?? inStarts[e];
    }
    let toScreen = Number.POSITIVE_INFINITY;
    if (l >= 0) {
      const f = outFound[l];
      seen = seen || f === null;
      toScreen = f ?? outStarts[l];
    }
    out.push({
      id: span.id,
      fromScreen,
      toScreen,
      fromMinute: expectsClock(fromScreen),
      toMinute: Number.isFinite(toScreen)
        ? expectsClock(toScreen)
        : LAST_MINUTE,
      seenThrough: seen,
    });
  }
  return out;
}
