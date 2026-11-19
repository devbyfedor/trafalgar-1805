import { looks, STATES } from "./budget";
import { HEADING } from "./catalog";
import { anchorOf, extentOf } from "./draw";
import { HullModel } from "./form";
import { type ColourShare, lay, makeGfx } from "./gfx";
import { hullItems } from "./hull";
import { LIGHTS, type Light, litFor } from "./light";
import { lookFor, projector, shipDirection, viewOf } from "./math";
import { rigItems } from "./rig";
import type { LookType, Moment } from "./types";

/**
 * A paper bench for A3 part 1 (the owner's order of 19 November 2026, step
 * 3): the workers' proposal (each image drawn with its hour's light and at
 * its own size) against a variant where the light is computed on the GPU
 * from a few layers and the sizes come from mipmaps. Bundled by
 * scripts/dev/fleet-method.mjs into a blank page (development only).
 *
 * Two things it measures, on a sample of looks, states and bearings:
 * 1. What mipmaps lose: the painter's own drawing at 48 and 96 px (the
 *    main truck's height) against its 192 px drawing reduced 4:1 and 2:1 as
 *    a GPU's mipmaps would at best (a box filter on premultiplied linear
 *    light), both laid on the chart's sea; the mean colour difference
 *    (CIE76 ΔE), the share of dark ink, the contrast.
 * 2. What the GPU variant's layers weigh as files, by stand-ins drawn at
 *    192 px: the albedo (a flat, even light), the ink (the engraving alone)
 *    and two normal channels (the drawing lit by one axis light each, no
 *    fill), each encoded as WebP (lossy and lossless) and PNG.
 */

export interface MethodOptions {
  only: string[];
  states: string[];
  bearings: number[];
  depression: number;
  /** The small size, canvas px of the main truck's height; drawn at ×1, ×2, ×4. */
  size: number;
  quality: number;
  /** The sea under the sprites for the comparison (the chart's sea, sRGB hex). */
  sea: string;
  /** How many view sets get a sheet for the eye. */
  sheets: number;
}

export interface MipRow {
  look: string;
  state: string;
  bearing: number;
  level: number;
  dE: number;
  inkDrawn: number;
  inkMip: number;
  stdDrawn: number;
  stdMip: number;
}

export interface LayerRow {
  look: string;
  state: string;
  bearing: number;
  w: number;
  h: number;
  /** Bytes by layer and encoding: the finished drawing, then the stand-ins. */
  bytes: Record<string, { webp: number; webpLossless: number; png: number }>;
}

const models = new WeakMap<LookType, HullModel>();
function modelOf(t: LookType): HullModel {
  let m = models.get(t);
  if (!m) {
    m = new HullModel(t.spec, t.form);
    models.set(t, m);
  }
  return m;
}

function draw(
  c: OffscreenCanvas,
  type: LookType,
  moment: Moment,
  light: Light,
  heading: number,
  look: number,
  depression: number,
  origin: [number, number],
  pxPerM: number,
  colour: ColourShare,
): void {
  const ctx = c.getContext("2d") as unknown as CanvasRenderingContext2D;
  const view = viewOf(heading, look, depression);
  const P = projector(view, anchorOf(type), origin, pxPerM);
  const sunDir = shipDirection(heading, light.sunAzimuth, light.sunElevation);
  const wind = shipDirection(heading, moment.windTo, 0);
  const g = makeGfx(
    ctx,
    P,
    litFor(light, sunDir),
    type,
    modelOf(type),
    moment,
    view.toCamera,
    wind,
    colour,
    type.spec.seed,
  );
  hullItems(g);
  rigItems(g);
  lay(g);
}

const toLin = (c: number): number =>
  c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
const toSrgb = (c: number): number =>
  c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055;

/** Premultiplied linear RGBA floats from a canvas. */
function linear(c: OffscreenCanvas): {
  w: number;
  h: number;
  px: Float32Array;
} {
  const ctx = c.getContext("2d");
  if (!ctx) throw new Error("no 2d context");
  const d = ctx.getImageData(0, 0, c.width, c.height).data;
  const px = new Float32Array(d.length);
  for (let i = 0; i < d.length; i += 4) {
    const a = d[i + 3] / 255;
    px[i] = toLin(d[i] / 255) * a;
    px[i + 1] = toLin(d[i + 1] / 255) * a;
    px[i + 2] = toLin(d[i + 2] / 255) * a;
    px[i + 3] = a;
  }
  return { w: c.width, h: c.height, px };
}

/** One mip level down: a 2×2 box on premultiplied linear light. */
function half(src: { w: number; h: number; px: Float32Array }) {
  const w = src.w >> 1;
  const h = src.h >> 1;
  const px = new Float32Array(w * h * 4);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++)
      for (let k = 0; k < 4; k++) {
        const at = (yy: number, xx: number) =>
          src.px[((y * 2 + yy) * src.w + (x * 2 + xx)) * 4 + k];
        px[(y * w + x) * 4 + k] =
          (at(0, 0) + at(0, 1) + at(1, 0) + at(1, 1)) / 4;
      }
  return { w, h, px };
}

function hexLin(hex: string): [number, number, number] {
  const n = Number.parseInt(hex.slice(1), 16);
  return [
    toLin(((n >> 16) & 255) / 255),
    toLin(((n >> 8) & 255) / 255),
    toLin((n & 255) / 255),
  ];
}

/** L*a*b* of a linear RGB colour (D65). */
function lab(r: number, g: number, b: number): [number, number, number] {
  const X = (0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047;
  const Y = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  const Z = (0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883;
  const f = (t: number) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  const fy = f(Y);
  return [116 * fy - 16, 500 * (f(X) - fy), 200 * (fy - f(Z))];
}

/** Both images laid on the sea; ΔE, the dark-ink share and the contrast over what either covers. */
function compare(
  a: { w: number; h: number; px: Float32Array },
  b: { w: number; h: number; px: Float32Array },
  sea: [number, number, number],
) {
  const n = Math.min(a.w, b.w) * Math.min(a.h, b.h);
  let count = 0;
  let dE = 0;
  let inkA = 0;
  let inkB = 0;
  let sA = 0;
  let sA2 = 0;
  let sB = 0;
  let sB2 = 0;
  const w = Math.min(a.w, b.w);
  const h = Math.min(a.h, b.h);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const ia = (y * a.w + x) * 4;
      const ib = (y * b.w + x) * 4;
      if (a.px[ia + 3] < 0.02 && b.px[ib + 3] < 0.02) continue;
      const over = (p: Float32Array, i: number) =>
        lab(
          p[i] + sea[0] * (1 - p[i + 3]),
          p[i + 1] + sea[1] * (1 - p[i + 3]),
          p[i + 2] + sea[2] * (1 - p[i + 3]),
        );
      const la = over(a.px, ia);
      const lb = over(b.px, ib);
      dE += Math.hypot(la[0] - lb[0], la[1] - lb[1], la[2] - lb[2]);
      if (la[0] < 30) inkA++;
      if (lb[0] < 30) inkB++;
      sA += la[0];
      sA2 += la[0] * la[0];
      sB += lb[0];
      sB2 += lb[0] * lb[0];
      count++;
    }
  void n;
  const sd = (s: number, s2: number) =>
    Math.sqrt(Math.max(0, s2 / count - (s / count) ** 2));
  return {
    dE: dE / count,
    inkA: inkA / count,
    inkB: inkB / count,
    stdA: sd(sA, sA2),
    stdB: sd(sB, sB2),
  };
}

/** Back to an sRGB canvas, laid on the sea, enlarged `zoom` times with hard pixels. */
function toCanvas(
  img: { w: number; h: number; px: Float32Array },
  sea: [number, number, number],
  zoom: number,
): OffscreenCanvas {
  const c = new OffscreenCanvas(img.w * zoom, img.h * zoom);
  const ctx = c.getContext("2d");
  if (!ctx) throw new Error("no 2d context");
  const out = ctx.createImageData(img.w * zoom, img.h * zoom);
  for (let y = 0; y < img.h * zoom; y++)
    for (let x = 0; x < img.w * zoom; x++) {
      const i = (Math.floor(y / zoom) * img.w + Math.floor(x / zoom)) * 4;
      const o = (y * img.w * zoom + x) * 4;
      const a = img.px[i + 3];
      for (let k = 0; k < 3; k++)
        out.data[o + k] = Math.round(
          Math.min(1, toSrgb(img.px[i + k] + sea[k] * (1 - a))) * 255,
        );
      out.data[o + 3] = 255;
    }
  ctx.putImageData(out, 0, 0);
  return c;
}

async function bytesOf(c: OffscreenCanvas, quality: number) {
  const size = async (type: string, q?: number) =>
    (await c.convertToBlob({ type, quality: q })).size;
  return {
    webp: await size("image/webp", quality),
    webpLossless: await size("image/webp", 1),
    png: await size("image/png"),
  };
}

async function dataUrl(c: OffscreenCanvas): Promise<string> {
  const b = await c.convertToBlob({ type: "image/png" });
  const buf = new Uint8Array(await b.arrayBuffer());
  let s = "";
  for (let i = 0; i < buf.length; i += 0x8000)
    s += String.fromCharCode(...buf.subarray(i, i + 0x8000));
  return `data:image/png;base64,${btoa(s)}`;
}

export async function method(o: MethodOptions) {
  const sea = hexLin(o.sea);
  const mips: MipRow[] = [];
  const layers: LayerRow[] = [];
  const sheets: { name: string; url: string }[] = [];
  const all = looks().filter((l) =>
    o.only.some((k) => l.key === k || l.ships.includes(k)),
  );
  for (const l of all) {
    for (const sid of o.states) {
      const st = STATES.find((s) => s.id === sid);
      if (!st) continue;
      const moment = l.moments[st.moment];
      const heading = HEADING[l.side][st.heading];
      const light = LIGHTS[st.light];
      const truck = Math.max(...l.type.spec.rig.masts.map((m) => m.truckY));
      for (const bearing of o.bearings) {
        const look = lookFor(heading, bearing);
        const k1 = o.size / truck;
        const ext = extentOf(
          {
            type: l.type,
            moment,
            light,
            heading,
            look,
            depression: o.depression,
          },
          k1,
        );
        const w1 = Math.ceil(ext.right - ext.left + 4);
        const h1 = Math.ceil(ext.bottom - ext.top + 4);
        const at = (m: number): [number, number] => [
          (-ext.left + 2) * m,
          (-ext.top + 2) * m,
        ];
        const full: ColourShare = { hull: 1, sails: 1, flags: 1 };
        const drawn: OffscreenCanvas[] = [];
        for (const m of [1, 2, 4]) {
          const c = new OffscreenCanvas(w1 * m, h1 * m);
          draw(
            c,
            l.type,
            moment,
            light,
            heading,
            look,
            o.depression,
            at(m),
            k1 * m,
            full,
          );
          drawn.push(c);
        }
        const big = linear(drawn[2]);
        const mip2 = half(big);
        const mip1 = half(mip2);
        for (const [level, mine, mip] of [
          [1, linear(drawn[1]), mip2],
          [2, linear(drawn[0]), mip1],
        ] as const) {
          const r = compare(mine, mip, sea);
          mips.push({
            look: l.key,
            state: sid,
            bearing,
            level,
            dE: r.dE,
            inkDrawn: r.inkA,
            inkMip: r.inkB,
            stdDrawn: r.stdA,
            stdMip: r.stdB,
          });
        }
        if (sheets.length < o.sheets) {
          const parts = [
            toCanvas(linear(drawn[0]), sea, 4),
            toCanvas(mip1, sea, 4),
            toCanvas(linear(drawn[1]), sea, 2),
            toCanvas(mip2, sea, 2),
          ];
          const pad = 8;
          const sw = parts.reduce((s, p) => s + p.width + pad, pad);
          const sh = Math.max(...parts.map((p) => p.height)) + pad * 2;
          const sheet = new OffscreenCanvas(sw, sh);
          const sctx = sheet.getContext("2d");
          if (sctx) {
            sctx.fillStyle = "#111";
            sctx.fillRect(0, 0, sw, sh);
            let x = pad;
            for (const p of parts) {
              sctx.drawImage(p, x, pad);
              x += p.width + pad;
            }
          }
          sheets.push({
            name: `${l.type.id}-${sid}-${bearing}`,
            url: await dataUrl(sheet),
          });
        }
        // The GPU variant's layers at 192 px, by stand-ins.
        const k4 = k1 * 4;
        const w4 = w1 * 4;
        const h4 = h1 * 4;
        const standIn = (lt: Light, colour: ColourShare) => {
          const c = new OffscreenCanvas(w4, h4);
          draw(
            c,
            l.type,
            moment,
            lt,
            heading,
            look,
            o.depression,
            at(4),
            k4,
            colour,
          );
          return c;
        };
        const flat: Light = {
          ...light,
          sunElevation: 89,
          strength: { sun: 0, sky: 0, sea: 0, fill: 1.6 },
        };
        const axis = (az: number, el: number): Light => ({
          ...light,
          sunAzimuth: az,
          sunElevation: el,
          strength: { sun: 1.6, sky: 0, sea: 0, fill: 0 },
          glow: { colour: light.glow.colour, share: 0 },
        });
        const none: ColourShare = { hull: 0, sails: 0, flags: 0 };
        layers.push({
          look: l.key,
          state: sid,
          bearing,
          w: w4,
          h: h4,
          bytes: {
            drawing: await bytesOf(drawn[2], o.quality),
            albedo: await bytesOf(standIn(flat, full), o.quality),
            ink: await bytesOf(standIn(light, none), o.quality),
            normalX: await bytesOf(
              standIn(axis(look + 90, 0), full),
              o.quality,
            ),
            normalY: await bytesOf(standIn(axis(look, 89), full), o.quality),
          },
        });
      }
    }
  }
  return { looks: all.map((l) => l.key), mips, layers, sheets };
}

declare global {
  interface Window {
    __methodOptions?: MethodOptions;
    __method?: {
      done: boolean;
      result?: Awaited<ReturnType<typeof method>>;
      error?: string;
    };
  }
}

const opts = typeof window !== "undefined" ? window.__methodOptions : undefined;
if (opts) {
  method(opts)
    .then((result) => {
      window.__method = { done: true, result };
    })
    .catch((e) => {
      window.__method = { done: true, error: String(e?.stack ?? e) };
    });
}
