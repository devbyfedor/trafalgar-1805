import { shipLook } from "../look/catalog";
import { drawShip, frameOf, type ShipView } from "../look/draw";
import { LIGHTS } from "../look/light";
import { lookFor } from "../look/math";
import { CELLS, cellOf } from "./cells";
import type { PaintRequest, SpriteState } from "./protocol";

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

/**
 * A drawing's state as the painter's moment (her sails and flags) and light:
 * "morning" is the forenoon's sails in the dawn's light, until the camera
 * has risen over the wear (`movements.ts`, `morningState`).
 */
export const momentOf = (s: SpriteState): "dawn" | "forenoon" | "approach" =>
  s === "morning" ? "forenoon" : s;
export const lightOf = (s: SpriteState): "dawn" | "forenoon" =>
  s === "dawn" || s === "morning" ? "dawn" : "forenoon";

export function viewFor(r: Omit<PaintRequest, "job">): {
  sv: ShipView;
  k: number;
} {
  const look = shipLook(r.ship);
  if (!look) throw new Error(`no look for ${r.ship}`);
  const sv: ShipView = {
    type: look.type,
    moment: look.moments[momentOf(r.state)],
    light: LIGHTS[lightOf(r.state)],
    heading: r.heading,
    look: lookFor(r.heading, r.bearing),
    depression: r.depression,
  };
  const truck = Math.max(...look.type.spec.rig.masts.map((m) => m.truckY));
  return { sv, k: r.truckPx / truck };
}

/** Premultiplies a canvas's pixels by their alpha in place, so the page uploads the bytes as they are. */
function premultiply(data: Uint8ClampedArray): void {
  for (let i = 0; i < data.length; i += 4) {
    const a = data[i + 3];
    if (a === 255) continue;
    data[i] = (data[i] * a + 127) / 255;
    data[i + 1] = (data[i + 1] * a + 127) / 255;
    data[i + 2] = (data[i + 2] * a + 127) / 255;
  }
}

/**
 * The large drawing (`large.ts`): the same drawing by the same painter at
 * the request's size, on a canvas of the asked part alone (what of it her
 * own box covers), her anchor where it falls about that part; so the
 * canvas is the closest frame's size and not the whole ship's at that
 * scale (some 80 MB for a first rate at a close-up's).
 */
export function paintLarge(r: Omit<PaintRequest, "job">): Painting {
  const crop = r.crop;
  if (!crop) throw new Error("the large drawing needs its part");
  const { sv, k } = viewFor(r);
  const f = frameOf(sv, k);
  const x0 = Math.max(f.x - f.ox, Math.floor(crop.x));
  const y0 = Math.max(f.y - f.oy, Math.floor(crop.y));
  const x1 = Math.min(f.x - f.ox + f.cw, Math.ceil(crop.x + crop.w));
  const y1 = Math.min(f.y - f.oy + f.ch, Math.ceil(crop.y + crop.h));
  const w = x1 - x0;
  const h = y1 - y0;
  if (w < 1 || h < 1) throw new Error(`nothing of ${r.ship} in the part asked`);
  const canvas = new OffscreenCanvas(w, h);
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("no 2d context");
  const painted = r.colour === 0 ? 0 : 1;
  drawShip(ctx as unknown as CanvasRenderingContext2D, sv, [-x0, -y0], k, {
    hull: painted,
    sails: painted,
    flags: r.colour === 1 ? 1 : 0,
  });
  const data = ctx.getImageData(0, 0, w, h).data;
  premultiply(data);
  return { pixels: data.buffer, w, h, ox: -x0, oy: -y0, k };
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
  premultiply(data);
  return {
    pixels: data.buffer,
    w: f.cw,
    h: f.ch,
    ox: f.ox - f.x,
    oy: f.oy - f.y,
    k,
  };
}
