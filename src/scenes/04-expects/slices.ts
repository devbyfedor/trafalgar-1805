/**
 * Scene 4's stage made in slices (session 103, the owner's order of 8
 * December 2026; docs/scene-04-brief.md, `<technology>`: "preparation in
 * idle slices of at most 4 ms, made while scene 3 is on screen, not at the
 * join"; docs/decisions.md, "Scene 4: session 103").
 *
 * The making is written as steps: a generator that yields wherever it may
 * be left for a while, so the same code, in the same order, makes the same
 * stage whether it is run whole (`whole`: the lab, the tests) or a slice at
 * a time between the browser's frames (`inSlices`: the site). A step is
 * what runs between two yields; it should take a few milliseconds at most.
 * A yield may name the step it ends (for the record of the slowest steps,
 * `SliceLog`); the name costs nothing where no record is kept. A name
 * that begins with "~" ends the slice there, whatever is left of it (a step
 * that has given the GPU's process work, or that waits for it); with "~~"
 * the next slice waits for the next frame as well (one such step a frame).
 */
export type Steps<T = void> = Generator<string | undefined, T, void>;

/** Runs the steps to their end at once. */
export function whole<T>(steps: Steps<T>): T {
  for (;;) {
    const r = steps.next();
    if (r.done) return r.value;
  }
}

/** A slice's length, ms: the brief's. */
export const SLICE_MS = 4;

/** A record of a making: its steps, its slices and the slowest of each. */
export interface SliceLog {
  /** When the making began and ended, ms on the page's clock (NaN until then). */
  began: number;
  ended: number;
  /** The main thread's time in all its steps, ms. */
  work: number;
  steps: number;
  slices: number;
  /** The longest slice, ms. */
  longest: number;
  /** The steps over `SLOW_MS`, the slowest first once ended: [name, ms]. */
  slow: [string, number][];
  /** The steps that end their slice (the GPU's, "~"): [name, when it ended on the page's clock, ms]. */
  gpu: [string, number, number][];
}

/** A step this long is written into the record, ms. */
const SLOW_MS = 3;

export function sliceLog(): SliceLog {
  return {
    began: Number.NaN,
    ended: Number.NaN,
    work: 0,
    steps: 0,
    slices: 0,
    longest: 0,
    slow: [],
    gpu: [],
  };
}

/** The browser's idle time, as `requestIdleCallback` gives it: how much is left, ms. */
type Idle = () => number;

/** Waits for the next frame (or a tenth of a second, in a hidden tab). */
function nextFrame(): Promise<void> {
  return new Promise((resolve) => {
    let done = false;
    const go = () => {
      if (done) return;
      done = true;
      resolve();
    };
    if (typeof requestAnimationFrame === "function") requestAnimationFrame(go);
    setTimeout(go, 100);
  });
}

/** Waits for the browser's next idle time, or `timeout` ms at most. */
function nextIdle(timeout: number): Promise<Idle> {
  return new Promise((resolve) => {
    if (typeof window !== "undefined" && "requestIdleCallback" in window)
      window.requestIdleCallback(
        (deadline) => resolve(() => deadline.timeRemaining()),
        { timeout },
      );
    else setTimeout(() => resolve(() => 0), 16);
  });
}

/**
 * Runs the steps a slice at a time in the browser's idle moments: in each,
 * steps one after another until `SLICE_MS` has gone or the idle time is
 * used up (one step at least, so the making goes on however busy the page
 * is: a page that leaves no idle time gives a step every `timeout` ms).
 * `alive` is asked before each slice: false ends the making with an error
 * ("aborted").
 */
export async function inSlices<T>(
  steps: Steps<T>,
  alive: () => boolean,
  log?: SliceLog,
  timeout = 120,
): Promise<T> {
  if (log && Number.isNaN(log.began)) log.began = performance.now();
  for (;;) {
    const left = await nextIdle(timeout);
    if (!alive()) throw new Error("aborted");
    const t0 = performance.now();
    const until = t0 + Math.min(SLICE_MS, left());
    let now = t0;
    let frame = false;
    for (;;) {
      const r = steps.next();
      const t = performance.now();
      if (log) {
        log.steps++;
        if (t - now > SLOW_MS)
          log.slow.push([r.done ? "the end" : (r.value ?? "?"), t - now]);
      }
      now = t;
      if (r.done) {
        if (log) closeSlice(log, t - t0);
        return r.value;
      }
      const name = r.value;
      if (name !== undefined && name.charCodeAt(0) === 126) {
        frame = name.charCodeAt(1) === 126;
        if (log) log.gpu.push([name, t, t - t0]);
        break;
      }
      if (now >= until) break;
    }
    if (log) closeSlice(log, now - t0);
    if (frame) await nextFrame();
  }
}

function closeSlice(log: SliceLog, ms: number): void {
  log.slices++;
  log.work += ms;
  if (ms > log.longest) log.longest = ms;
}

/** Ends a record: the time, and the slow steps in order, the slowest first. */
export function endLog(log: SliceLog): void {
  log.ended = performance.now();
  log.slow.sort((a, b) => b[1] - a[1]);
}
