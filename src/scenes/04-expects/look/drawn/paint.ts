import { shipLook } from "@/scenes/03-fleets/look/catalog";
import {
  anchorOf,
  FULL_COLOUR,
  frameOf,
  reachOf,
  type ShipView,
} from "@/scenes/03-fleets/look/draw";
import { HullModel } from "@/scenes/03-fleets/look/form";
import { lay, makeGfx } from "@/scenes/03-fleets/look/gfx";
import { hullItems } from "@/scenes/03-fleets/look/hull";
import { type Light, litFor } from "@/scenes/03-fleets/look/light";
import {
  lookFor,
  type P2,
  projector,
  shipDirection,
  viewOf,
} from "@/scenes/03-fleets/look/math";
import { rigItems } from "@/scenes/03-fleets/look/rig";
import type { LookType } from "@/scenes/03-fleets/look/types";
import { type FarFlag, farStateAt } from "../farMoments";
import type { NoonLight } from "../paint";
import { VICTORY_NOON } from "../victory";
import { addFarFlags, reachStandIn } from "./flags";
import type { DrawnLife, DrawnRequest } from "./protocol";

/**
 * A ship drawn by scene 3's painter (`03-fleets/look/draw.ts`) in the noon
 * painting's light, for scene 4's far ships (A2, the worker's drawings):
 * the same armature, the same orthographic drawing on a 2D canvas in a
 * worker, but as a painting and not as a print:
 *
 * - no paper under the colours (the paper is white and takes no share);
 * - the noon light's own strengths (`paint.ts`), not the print's even fill;
 * - no hatching: an engraver models the form with the graver, a painter
 *   with tone. The painter's hatching is left out at the canvas, by its
 *   own colour, since scene 3's code is not to be touched; the engraver's
 *   outlines and drawn lines stay, as the painter draws them.
 *
 * A far ship at a minute of the scene wears her own sails and colours then
 * (`farMoments.ts`); the colours scene 3 has no design for are laid in
 * among her parts by scene 4 (`flags.ts`), in the painter's own order of
 * depth, so `drawShip`'s few lines are taken here with that one step more.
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
  life?: DrawnLife;
}

/**
 * A far ship's idle life on the swell, as the stage gives the near ones
 * (`stage.ts`): the allied ships, lying to beam-on to the swell, roll more
 * (history-notes, "The other ships": rolling heavily on the beam swell);
 * each on her own phase, from her name. The Victory's own drawing has
 * none: the stage moves her board.
 */
function lifeOf(r: Omit<DrawnRequest, "job">): DrawnLife | undefined {
  if (r.moment === "noon") return undefined;
  const look = shipLook(r.ship);
  let h = 0;
  for (const c of r.ship) h = (h * 31 + c.charCodeAt(0)) % 997;
  return {
    heading: r.heading,
    roll: look?.side === "allied" ? 0.028 : 0.016,
    phase: (h / 997) * 2 * Math.PI,
  };
}

/** The drawing's view and the colours scene 4 lays into it. */
export function viewFor(r: Omit<DrawnRequest, "job">): {
  sv: ShipView;
  extra: readonly FarFlag[];
} {
  const look = shipLook(r.ship);
  if (!look) throw new Error(`no look for ${r.ship}`);
  const far =
    r.moment === "approach" && r.minute !== undefined
      ? farStateAt(r.ship, r.minute)
      : null;
  const moment =
    r.moment === "noon" ? VICTORY_NOON : (far?.moment ?? look.moments.approach);
  return {
    sv: {
      type: look.type,
      moment,
      light: drawnLight(r.light),
      heading: r.heading,
      look: lookFor(r.heading, r.bearing),
      depression: r.depression,
    },
    extra: far?.extra ?? [],
  };
}

const models = new WeakMap<LookType, HullModel>();

function modelOf(type: LookType): HullModel {
  let m = models.get(type);
  if (!m) {
    m = new HullModel(type.spec, type.form);
    models.set(type, m);
  }
  return m;
}

/** Scene 3's `drawShip`, with scene 4's own colours laid in among her parts. */
function drawWith(
  ctx: CanvasRenderingContext2D,
  sv: ShipView,
  origin: P2,
  pxPerM: number,
  extra: readonly FarFlag[],
): void {
  const view = viewOf(sv.heading, sv.look, sv.depression);
  const P = projector(view, anchorOf(sv.type), origin, pxPerM);
  const sunDir = shipDirection(
    sv.heading,
    sv.light.sunAzimuth,
    sv.light.sunElevation,
  );
  const wind = shipDirection(sv.heading, sv.moment.windTo, 0);
  const g = makeGfx(
    ctx,
    P,
    litFor(sv.light, sunDir),
    sv.type,
    modelOf(sv.type),
    sv.moment,
    view.toCamera,
    wind,
    FULL_COLOUR,
    sv.type.spec.seed,
  );
  hullItems(g);
  rigItems(g);
  addFarFlags(g, extra);
  lay(g);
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
  const { sv, extra } = viewFor(r);
  // The box holds scene 4's own flags too: scene 3's reach counts them as
  // flags of its own at the same places.
  const reach = extra.length
    ? reachOf(
        sv.type,
        {
          ...sv.moment,
          flags: [...sv.moment.flags, ...extra.map(reachStandIn)],
        },
        sv.heading,
      )
    : undefined;
  const f = frameOf(sv, r.pxPerM, reach);
  const canvas = new OffscreenCanvas(f.w, f.h);
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("no 2d context");
  withoutHatching(ctx);
  drawWith(
    ctx as unknown as CanvasRenderingContext2D,
    sv,
    [f.ox, f.oy],
    r.pxPerM,
    extra,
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
    life: lifeOf(r),
  };
}
