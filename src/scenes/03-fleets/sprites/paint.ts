import { shipLook } from "../look/catalog";
import { drawShip, frameOf, type ShipView } from "../look/draw";
import { LIGHTS } from "../look/light";
import { lookFor } from "../look/math";
import { CELLS, cellOf } from "./cells";
import type { PaintRequest } from "./protocol";

/**
 * One drawing for the atlas, as the painters' workers make it
 * (`painter.worker.ts`): the lab's own painter (`look/draw.ts`, which
 * touches no DOM) on an OffscreenCanvas, on the same canvas and at the same
 * anchor as ever, and only the drawing's own box read back (`frameOf`).
 * Apart from the worker so the same code can be checked in a page
 * (scripts/dev/sprite-crop-check.mjs).
 */

export interface Painting {
  /** RGBA, premultiplied by alpha, w × h, rows top down. */
  pixels: ArrayBuffer;
  w: number;
  h: number;
  ox: number;
  oy: number;
  k: number;
}

/** A drawing whose box is larger than its size's cell: never drawn. */
export class OverCell extends Error {}

export function viewFor(r: Omit<PaintRequest, "job">): {
  sv: ShipView;
  k: number;
} {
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
  return { sv, k: r.truckPx / truck };
}

export function paintSprite(r: Omit<PaintRequest, "job">): Painting {
  const { sv, k } = viewFor(r);
  const f = frameOf(sv, k);
  const cell = CELLS[cellOf(r.truckPx)];
  if (cell && (f.cw > cell.w || f.ch > cell.h))
    throw new OverCell(
      `the drawing of ${r.ship} (${r.state}, heading ${r.heading}, bearing ${r.bearing}, depression ${r.depression}) at ${r.truckPx} px is ${f.cw} × ${f.ch}, over its cell of ${cell.w} × ${cell.h}`,
    );
  const canvas = new OffscreenCanvas(f.w, f.h);
  // Drawn on the CPU, as it is read back.
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("no 2d context");
  // The colour by groups (`protocol.ts`): 1 the finished print, as ever; 2
  // the print before its flags are coloured; 0 the engraving alone.
  const painted = r.colour === 0 ? 0 : 1;
  drawShip(ctx as unknown as CanvasRenderingContext2D, sv, [f.ox, f.oy], k, {
    hull: painted,
    sails: painted,
    flags: r.colour === 1 ? 1 : 0,
  });
  const data = ctx.getImageData(f.x, f.y, f.cw, f.ch).data;
  // Premultiplied here, so the page uploads the bytes as they are.
  for (let i = 0; i < data.length; i += 4) {
    const a = data[i + 3];
    if (a === 255) continue;
    data[i] = (data[i] * a + 127) / 255;
    data[i + 1] = (data[i + 1] * a + 127) / 255;
    data[i + 2] = (data[i + 2] * a + 127) / 255;
  }
  return {
    pixels: data.buffer,
    w: f.cw,
    h: f.ch,
    ox: f.ox - f.x,
    oy: f.oy - f.y,
    k,
  };
}
