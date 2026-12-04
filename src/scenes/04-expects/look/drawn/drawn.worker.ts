import { paintDrawn } from "./paint";
import type { DrawnReply, DrawnRequest } from "./protocol";

/**
 * Scene 4's painter off the page (the second way of painting): one ship's
 * drawing at a time by scene 3's painter in the noon painting's light
 * (`paint.ts`), its pixels sent back in a transferred ArrayBuffer with the
 * time the drawing took.
 */

interface WorkerScope {
  onmessage: ((event: MessageEvent<DrawnRequest>) => void) | null;
  postMessage(message: DrawnReply, transfer?: Transferable[]): void;
}

const scope = self as unknown as WorkerScope;

scope.onmessage = ({ data: r }) => {
  const t0 = performance.now();
  try {
    const p = paintDrawn(r);
    scope.postMessage(
      { job: r.job, ok: true, ...p, ms: performance.now() - t0 },
      [p.pixels],
    );
  } catch (e) {
    scope.postMessage({
      job: r.job,
      ok: false,
      error: String((e as Error)?.message ?? e),
      w: 0,
      h: 0,
      ox: 0,
      oy: 0,
      k: 0,
      ms: performance.now() - t0,
    });
  }
};
