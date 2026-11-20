import type { PaintReply, PaintRequest } from "./protocol";

/**
 * The painters: a few workers, each drawing one ship at a time
 * (`painter.worker.ts`). What waits stays here, on the page, so the plan
 * can reorder it every frame as the reader scrolls: a worker is given its
 * next drawing only when it has sent the last one back. Its answers wait in
 * `done` until the page has time to put them on the GPU (`atlas.ts`).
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
}

export interface Painted {
  key: number;
  reply: PaintReply;
}

export interface PoolStats {
  drawn: number;
  failed: number;
  /** Drawn, then thrown away unused by `cancel` (a measurement's clear). */
  discarded: number;
  /** The workers' drawing time, ms, summed. */
  workMs: number;
  maxMs: number;
}

export class PainterPool {
  private readonly workers: Worker[] = [];
  /** The key each worker is drawing, or -1. */
  private readonly busy: number[] = [];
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
    workMs: 0,
    maxMs: 0,
  };
  readonly available: boolean;

  constructor(count: number) {
    let ok = typeof OffscreenCanvas !== "undefined";
    for (let i = 0; ok && i < count; i++) {
      try {
        const w = new Worker(new URL("./painter.worker.ts", import.meta.url), {
          type: "module",
          name: `fleet-painter-${i}`,
        });
        w.onmessage = (e: MessageEvent<PaintReply>) => this.receive(i, e.data);
        w.onerror = (e) => {
          e.preventDefault();
          this.fail(i);
        };
        this.workers.push(w);
        this.busy.push(-1);
      } catch {
        ok = false;
      }
    }
    this.available = ok && this.workers.length > 0;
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
    this.waiting.set(key, { ask, priority, seen: frame });
  }

  /** Drops what the plan stopped asking for `keep` frames ago. */
  prune(frame: number, keep: number): void {
    for (const [key, w] of this.waiting)
      if (frame - w.seen > keep) this.waiting.delete(key);
  }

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
  }

  get queued(): number {
    return this.waiting.size;
  }

  get inFlight(): number {
    let n = 0;
    for (const b of this.busy) if (b >= 0) n++;
    return n;
  }

  /** Gives every idle worker the most urgent drawing that waits. */
  pump(): void {
    for (let i = 0; i < this.workers.length; i++) {
      if (this.busy[i] >= 0) continue;
      let best = -1;
      let bestP = Number.POSITIVE_INFINITY;
      for (const [key, w] of this.waiting)
        if (w.priority < bestP) {
          bestP = w.priority;
          best = key;
        }
      if (best < 0) return;
      const w = this.waiting.get(best);
      this.waiting.delete(best);
      if (!w) continue;
      const job = this.nextJob++;
      this.jobs.set(job, best);
      this.busy[i] = best;
      this.workers[i].postMessage({ ...w.ask, job } satisfies PaintRequest);
    }
  }

  private receive(i: number, reply: PaintReply): void {
    const key = this.jobs.get(reply.job);
    this.jobs.delete(reply.job);
    this.busy[i] = -1;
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

  private fail(i: number): void {
    this.busy[i] = -1;
    this.stats.failed++;
    this.pump();
  }

  dispose(): void {
    for (const w of this.workers) w.terminate();
    this.done.length = 0;
    this.landed.clear();
    this.waiting.clear();
  }
}
