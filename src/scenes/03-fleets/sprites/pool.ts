import type { PaintReply, PaintRequest } from "./protocol";

/**
 * The painters: a few workers, each drawing one ship at a time
 * (`painter.worker.ts`). What waits stays here, on the page, so the plan
 * can reorder it every frame as the reader scrolls: a worker is given its
 * next drawing only when it has sent the last one back. Its answers wait in
 * `done` until the page has time to put them on the GPU (`atlas.ts`).
 *
 * A painter that fails (its script did not load, the browser killed it) or
 * does not answer in JOB_LIMIT_MS is stopped and made again, a few times
 * (MAX_RESTARTS); the drawing it held goes back in the queue once, and if
 * it fails a second time it is answered as failed, so the page marks it and
 * does not ask again. Before, a failed worker was handed the next drawing
 * at once and kept it for ever, and no other could draw that key (review
 * 1.8). When every painter is lost the pool is no longer `available`: the
 * ships stay as their glyphs.
 *
 * Keys are numbers (`keys.ts`), so nothing here allocates per frame once a
 * key has been seen.
 */

export type PaintAsk = Omit<PaintRequest, "job">;

interface Waiting {
  ask: PaintAsk;
  /** Lower is sooner. */
  priority: number;
  /** The frame the plan last asked for it; stale asks are dropped. */
  seen: number;
  /** Times a painter failed on it. */
  failures: number;
}

export interface Painted {
  key: number;
  reply: PaintReply;
}

export interface PoolStats {
  drawn: number;
  /** Drawings answered as failed, and painters' failures. */
  failed: number;
  /** Drawn, then thrown away unused by `cancel` (a measurement's clear). */
  discarded: number;
  /** Painters made again after a failure, and drawings that ran out of time. */
  restarts: number;
  timeouts: number;
  /** The workers' drawing time, ms, summed. */
  workMs: number;
  maxMs: number;
}

/** One painter, as the pool needs it. */
export interface Painter {
  post(request: PaintRequest): void;
  stop(): void;
}

/** Makes painter `index`; `reply` and `error` are its answers. */
export type MakePainter = (
  index: number,
  reply: (r: PaintReply) => void,
  error: () => void,
) => Painter;

/** A drawing takes 10 to 40 ms; a painter silent this long is taken for lost. */
export const JOB_LIMIT_MS = 4000;
/** The large drawing (`large.ts`) is a screen's size or more: it has longer. */
export const LARGE_LIMIT_MS = 20000;
/** Times one painter is made again. */
export const MAX_RESTARTS = 3;

const workerPainter: MakePainter = (index, reply, error) => {
  const w = new Worker(new URL("./painter.worker.ts", import.meta.url), {
    type: "module",
    name: `fleet-painter-${index}`,
  });
  w.onmessage = (e: MessageEvent<PaintReply>) => reply(e.data);
  w.onerror = (e) => {
    e.preventDefault();
    error();
  };
  return {
    post: (request) => w.postMessage(request),
    stop: () => w.terminate(),
  };
};

export class PainterPool {
  private readonly painters: (Painter | null)[] = [];
  /** The key each painter is drawing, or -1. */
  private readonly busy: number[] = [];
  /** What each painter is drawing (to ask again if it fails), and since when. */
  private readonly held: (Waiting | null)[] = [];
  private readonly since: number[] = [];
  private readonly jobOf: number[] = [];
  /** Each painter's making, counted: an old one's answers are not heard. */
  private readonly made: number[] = [];
  private readonly restarts: number[] = [];
  private readonly waiting = new Map<number, Waiting>();
  private readonly jobs = new Map<number, number>();
  private nextJob = 1;
  readonly done: Painted[] = [];
  /** Keys answered (drawn or refused) and waiting in `done` for the page. */
  readonly landed = new Set<number>();
  readonly stats: PoolStats = {
    drawn: 0,
    failed: 0,
    discarded: 0,
    restarts: 0,
    timeouts: 0,
    workMs: 0,
    maxMs: 0,
  };
  private readonly make: MakePainter;
  private readonly now: () => number;

  /** `make` and `now` are the tests' (a stand-in for the workers, a clock). */
  constructor(
    count: number,
    make: MakePainter = workerPainter,
    now: () => number = () => performance.now(),
  ) {
    this.make = make;
    this.now = now;
    const can =
      make !== workerPainter || typeof OffscreenCanvas !== "undefined";
    for (let i = 0; can && i < count; i++) {
      this.painters.push(null);
      this.busy.push(-1);
      this.held.push(null);
      this.since.push(0);
      this.jobOf.push(0);
      this.made.push(0);
      this.restarts.push(0);
      if (!this.spawn(i)) break;
    }
  }

  /** Is any painter there to draw? */
  get available(): boolean {
    for (const p of this.painters) if (p) return true;
    return false;
  }

  private spawn(i: number): boolean {
    const made = ++this.made[i];
    try {
      this.painters[i] = this.make(
        i,
        (r) => {
          if (this.made[i] === made) this.receive(i, r);
        },
        () => {
          if (this.made[i] === made) this.fail(i);
        },
      );
      return true;
    } catch {
      this.painters[i] = null;
      return false;
    }
  }

  /** Is this key waiting or being drawn? */
  has(key: number): boolean {
    return this.waiting.has(key) || this.busy.includes(key);
  }

  /**
   * Updates the priority of a drawing that waits (true), or says it is being
   * drawn (true); false if the pool has never been asked for it.
   */
  touch(key: number, priority: number, frame: number): boolean {
    const w = this.waiting.get(key);
    if (w) {
      w.priority = priority;
      w.seen = frame;
      return true;
    }
    return this.busy.includes(key) || this.landed.has(key);
  }

  /** Asks for a drawing, or updates its priority if it is already waiting. */
  ask(key: number, ask: PaintAsk, priority: number, frame: number): void {
    if (this.busy.includes(key)) return;
    const w = this.waiting.get(key);
    if (w) {
      w.priority = priority;
      w.seen = frame;
      return;
    }
    this.waiting.set(key, { ask, priority, seen: frame, failures: 0 });
  }

  /**
   * Drops what the plan stopped asking for `keep` frames ago; `dropped`
   * hears of each key, so the page can forget it too (review 1.7).
   */
  prune(frame: number, keep: number, dropped?: (key: number) => void): void {
    this.pruneFrame = frame;
    this.pruneKeep = keep;
    this.pruneTell = dropped;
    this.waiting.forEach(this.pruneOne);
    this.pruneTell = undefined;
  }

  // The queue is walked every frame: with functions made once and their
  // arguments in fields, so a frame allocates nothing here (review 1.9).
  private pruneFrame = 0;
  private pruneKeep = 0;
  private pruneTell: ((key: number) => void) | undefined;
  private readonly pruneOne = (w: Waiting, key: number): void => {
    if (this.pruneFrame - w.seen <= this.pruneKeep) return;
    this.waiting.delete(key);
    this.pruneTell?.(key);
  };
  private best = -1;
  private bestP = Number.POSITIVE_INFINITY;
  private readonly pickOne = (w: Waiting, key: number): void => {
    if (w.priority < this.bestP) {
      this.bestP = w.priority;
      this.best = key;
    }
  };

  /**
   * Empties the queue and the drawings waiting for upload (counted as
   * `discarded`), and forgets what the workers are drawing now: its answer
   * is dropped when it lands, uncounted.
   */
  cancel(): void {
    this.waiting.clear();
    for (const d of this.done) if (d.reply.ok) this.stats.discarded++;
    this.done.length = 0;
    this.landed.clear();
    this.jobs.clear();
    this.held.fill(null);
  }

  get queued(): number {
    return this.waiting.size;
  }

  get inFlight(): number {
    let n = 0;
    for (const b of this.busy) if (b >= 0) n++;
    return n;
  }

  /**
   * Gives every idle painter the most urgent drawing that waits; first, a
   * painter that has held its drawing over JOB_LIMIT_MS is taken for lost.
   */
  pump(): void {
    const t = this.now();
    for (let i = 0; i < this.painters.length; i++)
      if (
        this.busy[i] >= 0 &&
        t - this.since[i] >
          (this.held[i]?.ask.crop ? LARGE_LIMIT_MS : JOB_LIMIT_MS)
      ) {
        this.stats.timeouts++;
        this.fail(i, false);
      }
    for (let i = 0; i < this.painters.length; i++) {
      const painter = this.painters[i];
      if (!painter || this.busy[i] >= 0) continue;
      this.best = -1;
      this.bestP = Number.POSITIVE_INFINITY;
      this.waiting.forEach(this.pickOne);
      const best = this.best;
      if (best < 0) return;
      const w = this.waiting.get(best);
      this.waiting.delete(best);
      if (!w) continue;
      const job = this.nextJob++;
      this.jobs.set(job, best);
      this.jobOf[i] = job;
      this.busy[i] = best;
      this.held[i] = w;
      this.since[i] = t;
      try {
        painter.post({ ...w.ask, job } satisfies PaintRequest);
      } catch {
        this.fail(i, false);
      }
    }
  }

  private receive(i: number, reply: PaintReply): void {
    const key = this.jobs.get(reply.job);
    this.jobs.delete(reply.job);
    this.busy[i] = -1;
    this.held[i] = null;
    if (key === undefined) return;
    this.stats.workMs += reply.ms;
    this.stats.maxMs = Math.max(this.stats.maxMs, reply.ms);
    if (reply.ok) this.stats.drawn++;
    else this.stats.failed++;
    this.done.push({ key, reply });
    // Refused ones too: the page must hear of them before it may ask again.
    this.landed.add(key);
    this.pump();
  }

  /**
   * Painter i failed or ran out of time: it is stopped and made again (a
   * few times, then left out), and what it held is asked for again once;
   * a drawing that has failed twice is answered as failed.
   */
  private fail(i: number, pump = true): void {
    const key = this.busy[i];
    const w = this.held[i];
    const wanted = this.jobs.delete(this.jobOf[i]);
    this.busy[i] = -1;
    this.held[i] = null;
    this.stats.failed++;
    try {
      this.painters[i]?.stop();
    } catch {}
    this.painters[i] = null;
    if (this.restarts[i] < MAX_RESTARTS) {
      this.restarts[i]++;
      this.stats.restarts++;
      this.spawn(i);
    } else this.made[i]++;
    if (key >= 0 && w && wanted) {
      w.failures++;
      if (w.failures < 2 && this.available) this.waiting.set(key, w);
      else {
        this.done.push({
          key,
          reply: {
            job: 0,
            ok: false,
            error: "the painter failed on this drawing twice, or none is left",
            w: 0,
            h: 0,
            ox: 0,
            oy: 0,
            k: 0,
            ms: 0,
          },
        });
        this.landed.add(key);
      }
    }
    if (pump) this.pump();
  }

  dispose(): void {
    for (let i = 0; i < this.painters.length; i++) {
      this.made[i]++;
      try {
        this.painters[i]?.stop();
      } catch {}
      this.painters[i] = null;
    }
    this.done.length = 0;
    this.landed.clear();
    this.waiting.clear();
  }
}
