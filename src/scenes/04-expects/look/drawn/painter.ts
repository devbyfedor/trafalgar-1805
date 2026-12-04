import type { DrawnReply, DrawnRequest } from "./protocol";

/**
 * The page's side of scene 4's painter worker: one worker, one drawing at a
 * time, a promise a drawing. A lab's tool: the scene's own pool, with its
 * order and its restarts, is scene 3's (`03-fleets/sprites/pool.ts`).
 */
export class DrawnPainter {
  private readonly worker: Worker;
  private readonly waiting = new Map<
    number,
    { done: (r: DrawnReply) => void; fail: (e: Error) => void }
  >();
  private job = 0;

  constructor() {
    this.worker = new Worker(new URL("./drawn.worker.ts", import.meta.url), {
      type: "module",
      name: "expects-painter",
    });
    this.worker.onmessage = (e: MessageEvent<DrawnReply>) => {
      const w = this.waiting.get(e.data.job);
      if (!w) return;
      this.waiting.delete(e.data.job);
      if (e.data.ok) w.done(e.data);
      else w.fail(new Error(e.data.error ?? "the drawing failed"));
    };
    this.worker.onerror = (e) => {
      e.preventDefault();
      for (const w of this.waiting.values())
        w.fail(new Error(e.message || "the painter's worker failed"));
      this.waiting.clear();
    };
  }

  paint(r: Omit<DrawnRequest, "job">): Promise<DrawnReply> {
    const job = ++this.job;
    return new Promise((done, fail) => {
      this.waiting.set(job, { done, fail });
      this.worker.postMessage({ ...r, job } satisfies DrawnRequest);
    });
  }

  dispose(): void {
    this.worker.terminate();
    this.waiting.clear();
  }
}
