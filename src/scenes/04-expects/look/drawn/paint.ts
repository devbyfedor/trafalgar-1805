import { shipLook } from "@/scenes/03-fleets/look/catalog";
import {
  anchorOf,
  FULL_COLOUR,
  frameOf,
  reachOf,
  type ShipView,
} from "@/scenes/03-fleets/look/draw";
import { HullModel } from "@/scenes/03-fleets/look/form";
import { type Gfx, lay, makeGfx } from "@/scenes/03-fleets/look/gfx";
import { hullItems } from "@/scenes/03-fleets/look/hull";
import {
  type Light,
  lin,
  litFor,
  type RGB,
} from "@/scenes/03-fleets/look/light";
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
 *   outlines and drawn lines stay, as the painter draws them;
 * - her canvas in the tones the painting's geometry gives it (`noonCanvas`
 *   below; A2 part 2b, the owner's fix 2): scene 3's painter lights canvas
 *   by the angle it meets the sun, and at noon, the sun high over sails
 *   that stand upright, that left a drawn ship's sails a flat grey beside
 *   the warm canvas of a ship built as geometry a few metres nearer.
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

/** The sun's light through canvas, by channel (`paint.ts`, the cloth's warm glow). */
const THROUGH: RGB = [1, 0.9, 0.72];

/** `paint.ts`'s shoulder: the lights roll off above 0.8. */
const shoulder = (v: number): number =>
  v <= 0.8 ? v : 0.8 + 0.2 * Math.tanh((v - 0.8) / 0.2);

/** GLSL's smoothstep. */
function ease(a: number, b: number, v: number): number {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

/**
 * Canvas in the noon painting's light, as the geometry's cloth is painted
 * at depth 2 (`paint.ts`, the fragment shader's rule for a sail, without
 * its cast shadows): in the sun 0.86 of it and a step more where the cloth
 * turns to the sun; against the sun the light coming through it, a warm
 * buff; the sky's and the sea's light by how the face looks up, in the
 * same steps. `facing`: the face's normal toward the eye on the sun's
 * line (1 square to the sun, negative with the sun behind the cloth);
 * `up`: that normal's height. Linear light.
 */
export function noonCanvas(
  n: NoonLight,
  pigment: RGB,
  facing: number,
  up: number,
): RGB {
  const s = n.strength;
  const sunC = lin(n.sun);
  const skyC = lin(n.sky);
  const seaC = lin(n.sea);
  // The geometry cuts each tone at a crisp edge, pixel by pixel across a
  // sail's belly. The painter fills a sail in a few flat faces, and a
  // crisp cut there is whole faces of another tone, a chequer of blocks
  // where the sun grazes the cloth (at noon, most upright sails): so each
  // cut is eased over the faces about it, and the cloth passes from the
  // sun through it to the sun on it without the bare band between.
  const lit = ease(-0.02, 0.08, facing);
  const sun = lit * (0.86 + 0.14 * ease(0.4, 0.6, facing));
  const through = 0.55 * (1 - lit);
  const sky = 0.5 + 0.2 * ease(-0.4, -0.1, up) + 0.3 * ease(0.3, 0.6, up);
  const sea = Math.max(0, 0.2 - up * 0.8);
  const out: RGB = [0, 0, 0];
  for (let i = 0; i < 3; i++) {
    const light =
      sunC[i] * s.sun * (sun + THROUGH[i] * through) +
      skyC[i] * s.sky * sky +
      seaC[i] * s.sea * sea +
      s.fill;
    out[i] = shoulder(pigment[i] * light * n.exposure);
  }
  return out;
}

/**
 * A light that reads a face out of scene 3's canvas rule (`light.ts`,
 * `canvasTone`): the sun red alone, the sky green alone, no sea, a known
 * fill. Under it a canvas fill's red is the sun on the face (or through
 * it), its green the sky's share by how the face looks up, and its blue the
 * fill, which the rule withdraws from a face turned from the sun: so each
 * fill tells whether its face is toward the sun, by how much, and how it
 * looks up.
 */
const PROBE_FILL = 0.4;
const PROBE_EXPOSURE = 0.25;

function probeLight(l: Light): Light {
  return {
    ...l,
    sun: "#ff0000",
    sky: "#00ff00",
    sea: "#000000",
    strength: { sun: 1, sky: 1, sea: 0, fill: PROBE_FILL },
    exposure: PROBE_EXPOSURE,
    paper: "#ffffff",
    wash: 0,
    glow: { colour: "#ffffff", share: 0 },
  };
}

let scratch: OffscreenCanvasRenderingContext2D | null = null;

/**
 * Every canvas face of her rig as scene 3's painter fills it, in the
 * painter's own order: its facing to the sun and how it looks up, a pair
 * each. Her rig is laid once more for it, under the probing light, on a
 * canvas of one pixel (nothing of it is kept); scene 3's code is run as it
 * is, and the second laying meets the same faces in the same order.
 */
function canvasFaces(
  make: (ctx: CanvasRenderingContext2D, l: Light) => Gfx,
  sv: ShipView,
): number[] {
  if (!scratch) scratch = new OffscreenCanvas(1, 1).getContext("2d");
  if (!scratch) return [];
  const g = make(
    scratch as unknown as CanvasRenderingContext2D,
    probeLight(sv.light),
  );
  const p = lin(sv.type.paint.canvas);
  const faces: number[] = [];
  const fill = g.fill;
  g.fill = (group, rgb) => {
    if (group === "sails") {
      const r = rgb[0] / (p[0] * PROBE_EXPOSURE);
      const sky = rgb[1] / (p[1] * PROBE_EXPOSURE);
      const left = rgb[2] / (p[2] * PROBE_EXPOSURE);
      // The fill is whole on a face toward the sun; some of it is
      // withdrawn from a face turned away, the more the further it turns.
      const away = left < PROBE_FILL - 1e-4;
      faces.push(away ? -(PROBE_FILL - left) / (1.1 * PROBE_FILL) : r - left);
      faces.push((sky - left - 0.55) / 0.45);
    }
    return fill(group, rgb);
  };
  rigItems(g);
  lay(g);
  return faces;
}

/** Scene 3's `drawShip`, with scene 4's own colours laid in among her parts. */
function drawWith(
  ctx: CanvasRenderingContext2D,
  sv: ShipView,
  origin: P2,
  pxPerM: number,
  extra: readonly FarFlag[],
  noon: NoonLight,
): void {
  const view = viewOf(sv.heading, sv.look, sv.depression);
  const P = projector(view, anchorOf(sv.type), origin, pxPerM);
  const sunDir = shipDirection(
    sv.heading,
    sv.light.sunAzimuth,
    sv.light.sunElevation,
  );
  const wind = shipDirection(sv.heading, sv.moment.windTo, 0);
  const make = (c: CanvasRenderingContext2D, l: Light) =>
    makeGfx(
      c,
      P,
      litFor(l, sunDir),
      sv.type,
      modelOf(sv.type),
      sv.moment,
      view.toCamera,
      wind,
      FULL_COLOUR,
      sv.type.spec.seed,
    );
  const g = make(ctx, sv.light);
  // Her canvas in the painting's own tones (`noonCanvas`): each fill of
  // the painter's takes the tone of its face.
  const faces = canvasFaces(make, sv);
  const pigment = lin(sv.type.paint.canvas);
  const fill = g.fill;
  let face = 0;
  g.fill = (group, rgb) => {
    if (group !== "sails" || face + 1 >= faces.length) return fill(group, rgb);
    const tone = noonCanvas(noon, pigment, faces[face], faces[face + 1]);
    face += 2;
    return fill(group, tone);
  };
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
    r.light,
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
