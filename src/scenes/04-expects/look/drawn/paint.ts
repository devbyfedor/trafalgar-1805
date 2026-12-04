import { shipLook } from "@/scenes/03-fleets/look/catalog";
import { drawShip, frameOf, type ShipView } from "@/scenes/03-fleets/look/draw";
import type { Light } from "@/scenes/03-fleets/look/light";
import { lookFor } from "@/scenes/03-fleets/look/math";
import type { NoonLight } from "../paint";
import { VICTORY_NOON } from "../victory";
import type { DrawnRequest } from "./protocol";

/**
 * A ship drawn by scene 3's painter (`03-fleets/look/draw.ts`) in the noon
 * painting's light, for scene 4's second way of painting (A2 part 1): the
 * same armature, the same orthographic drawing on a 2D canvas in a worker,
 * but as a painting and not as a print:
 *
 * - no paper under the colours (the paper is white and takes no share);
 * - the noon light's own strengths (`paint.ts`), not the print's even fill;
 * - no hatching: an engraver models the form with the graver, a painter
 *   with tone. The painter's hatching is left out at the canvas, by its
 *   own colour, since scene 3's code is not to be touched; the engraver's
 *   outlines and drawn lines stay, as the painter draws them.
 *
 * Apart from the worker, so the same code can be run in a page.
 */

/** The hatching's colour: no other stroke of the drawing is in it. */
const HATCH = "#5b4a39";

export function drawnLight(n: NoonLight): Light {
  return {
    id: "forenoon",
    sunAzimuth: n.sunAzimuth,
    sunElevation: n.sunElevation,
    sun: n.sun,
    sky: n.sky,
    sea: n.sea,
    strength: { ...n.strength },
    exposure: n.exposure,
    paper: "#ffffff",
    ink: "#26211c",
    hatch: HATCH,
    wash: 0,
    glow: { colour: n.sun, share: 0 },
  };
}

export interface Drawn {
  pixels: ArrayBuffer;
  w: number;
  h: number;
  ox: number;
  oy: number;
  k: number;
}

export function viewFor(r: Omit<DrawnRequest, "job">): ShipView {
  const look = shipLook(r.ship);
  if (!look) throw new Error(`no look for ${r.ship}`);
  return {
    type: look.type,
    moment: r.moment === "noon" ? VICTORY_NOON : look.moments.approach,
    light: drawnLight(r.light),
    heading: r.heading,
    look: lookFor(r.heading, r.bearing),
    depression: r.depression,
  };
}

/** Strokes in the hatching's colour are not laid. */
function withoutHatching(ctx: OffscreenCanvasRenderingContext2D): void {
  const stroke = ctx.stroke.bind(ctx);
  ctx.stroke = ((path?: Path2D) => {
    if (ctx.strokeStyle === HATCH) return;
    if (path) stroke(path);
    else stroke();
  }) as typeof ctx.stroke;
}

function premultiply(data: Uint8ClampedArray): void {
  for (let i = 0; i < data.length; i += 4) {
    const a = data[i + 3];
    if (a === 255) continue;
    data[i] = (data[i] * a + 127) / 255;
    data[i + 1] = (data[i + 1] * a + 127) / 255;
    data[i + 2] = (data[i + 2] * a + 127) / 255;
  }
}

export function paintDrawn(r: Omit<DrawnRequest, "job">): Drawn {
  const sv = viewFor(r);
  const f = frameOf(sv, r.pxPerM);
  const canvas = new OffscreenCanvas(f.w, f.h);
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("no 2d context");
  withoutHatching(ctx);
  drawShip(
    ctx as unknown as CanvasRenderingContext2D,
    sv,
    [f.ox, f.oy],
    r.pxPerM,
  );
  const data = ctx.getImageData(f.x, f.y, f.cw, f.ch).data;
  premultiply(data);
  return {
    pixels: data.buffer,
    w: f.cw,
    h: f.ch,
    ox: f.ox - f.x,
    oy: f.oy - f.y,
    k: r.pxPerM,
  };
}
