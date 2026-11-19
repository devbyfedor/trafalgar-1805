import { shipLook } from "../look/catalog";
import { drawShip, extentOf, type ShipView } from "../look/draw";
import { LIGHTS } from "../look/light";
import { lookFor } from "../look/math";
import type { PaintReply, PaintRequest } from "./protocol";

/**
 * A painter off the page: draws one ship's engraving at a time on an
 * OffscreenCanvas (the same painter as the lab's, `look/draw.ts`, which
 * touches no DOM) and sends it back as an ImageBitmap. The page decides
 * what to draw and in which order (`pool.ts`).
 */

interface WorkerScope {
  onmessage: ((event: MessageEvent<PaintRequest>) => void) | null;
  postMessage(message: PaintReply, transfer?: Transferable[]): void;
}

const scope = self as unknown as WorkerScope;

scope.onmessage = ({ data: r }) => {
  const t0 = performance.now();
  try {
    const look = shipLook(r.ship);
    if (!look) throw new Error(`no look for ${r.ship}`);
    const sv: ShipView = {
      type: look.type,
      moment: look.moments[r.state],
      light: LIGHTS[r.state === "dawn" ? "dawn" : "forenoon"],
      heading: r.heading,
      look: lookFor(r.heading, r.bearing),
      depression: r.depression,
    };
    const truck = Math.max(...look.type.spec.rig.masts.map((m) => m.truckY));
    const k = r.truckPx / truck;
    const ext = extentOf(sv, k);
    const ox = Math.ceil(-ext.left) + 2;
    const oy = Math.ceil(-ext.top) + 2;
    const w = Math.ceil(ext.right) + ox + 2;
    const h = Math.ceil(ext.bottom) + oy + 2;
    const canvas = new OffscreenCanvas(w, h);
    // Drawn on the CPU, as it is read back whole.
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) throw new Error("no 2d context");
    drawShip(ctx as unknown as CanvasRenderingContext2D, sv, [ox, oy], k, {
      hull: r.colour,
      sails: r.colour,
      flags: r.colour,
    });
    const data = ctx.getImageData(0, 0, w, h).data;
    // Premultiplied here, so the page uploads the bytes as they are.
    for (let i = 0; i < data.length; i += 4) {
      const a = data[i + 3];
      if (a === 255) continue;
      data[i] = (data[i] * a + 127) / 255;
      data[i + 1] = (data[i + 1] * a + 127) / 255;
      data[i + 2] = (data[i + 2] * a + 127) / 255;
    }
    const pixels = data.buffer;
    scope.postMessage(
      {
        job: r.job,
        ok: true,
        pixels,
        w,
        h,
        ox,
        oy,
        k,
        ms: performance.now() - t0,
      },
      [pixels],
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
