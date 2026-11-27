import { OverCell, paintLarge, paintSprite } from "./paint";
import type { PaintReply, PaintRequest } from "./protocol";

/**
 * A painter off the page: draws one ship's engraving at a time
 * (`paint.ts`) and sends its pixels back, premultiplied, in a transferred
 * ArrayBuffer. The page decides what to draw and in which order
 * (`pool.ts`). A drawing that would not fit its cell is refused with an
 * error that says so (`over`), before any drawing.
 */

interface WorkerScope {
  onmessage: ((event: MessageEvent<PaintRequest>) => void) | null;
  postMessage(message: PaintReply, transfer?: Transferable[]): void;
}

const scope = self as unknown as WorkerScope;

scope.onmessage = ({ data: r }) => {
  const t0 = performance.now();
  try {
    const p = r.crop ? paintLarge(r) : paintSprite(r);
    scope.postMessage(
      { job: r.job, ok: true, ...p, ms: performance.now() - t0 },
      [p.pixels],
    );
  } catch (e) {
    scope.postMessage({
      job: r.job,
      ok: false,
      over: e instanceof OverCell,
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
