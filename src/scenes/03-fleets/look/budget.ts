import {
  CATALOG,
  type Entry,
  HEADING,
  type Moments,
  type Side,
  sheetType,
  shipLook,
} from "./catalog";
import { anchorOf, extentOf } from "./draw";
import { HullModel } from "./form";
import { type ColourShare, makeGfx } from "./gfx";
import { hullItems } from "./hull";
import { LIGHTS, type LightId, litFor } from "./light";
import { lookFor, projector, shipDirection, viewOf } from "./math";
import { rigItems } from "./rig";
import { ROSTER } from "./roster";
import type { LookType, Moment } from "./types";

/**
 * A measuring bench for A2 part 3's estimate (the owner's order of 19
 * November 2026, step 4): how many drawings scene 3 needs ahead, how long
 * each takes and how large it is as a sprite. Bundled by
 * scripts/dev/fleet-budget.mjs into a blank page (development only). It
 * draws every distinct look (a drawing in one paint with one set of
 * flags) at the sprite sizes, at every bearing, in each of its fleet's
 * states, times each drawing and its longest single part, and encodes
 * each sprite as WebP and PNG; then packs them into atlas pages and
 * encodes those. Not a frame-budget measurement.
 */

export interface Look {
  key: string;
  type: LookType;
  side: Side;
  moments: Moments;
  ships: string[];
}

/** Every distinct look of the scene: the roster's ships of the line, then the catalogue's other types. */
export function looks(): Look[] {
  const out = new Map<string, Look>();
  for (const id of Object.keys(ROSTER)) {
    const s = shipLook(id);
    if (!s) continue;
    const flags = s.moments.dawn.flags
      .map(
        (f) =>
          `${f.design}@${f.at.kind === "masthead" ? f.at.mast : f.at.kind}`,
      )
      .join("+");
    const key = `${s.type.id}|${s.side}|${flags}`;
    const had = out.get(key);
    if (had) had.ships.push(id);
    else
      out.set(key, {
        key,
        type: s.type,
        side: s.side,
        moments: s.moments,
        ships: [id],
      });
  }
  const used = new Set([...Object.values(ROSTER)].map((r) => r.drawing));
  for (const e of CATALOG as Entry[]) {
    if (used.has(e.id)) continue;
    out.set(e.id, {
      key: e.id,
      type: sheetType(e),
      side: e.side,
      moments: e.moments,
      ships: [e.id],
    });
  }
  return [...out.values()];
}

/** A state of the morning: a light and a moment of the fleet's sail. */
export interface State {
  id: string;
  light: LightId;
  moment: keyof Moments;
  heading: "dawn" | "forenoon";
}

export const STATES: State[] = [
  { id: "dawn", light: "dawn", moment: "dawn", heading: "dawn" },
  {
    id: "forenoon",
    light: "forenoon",
    moment: "forenoon",
    heading: "forenoon",
  },
  {
    id: "approach",
    light: "forenoon",
    moment: "approach",
    heading: "forenoon",
  },
];

export interface BenchOptions {
  /** Sprite heights to draw at: the main truck's height, canvas px. */
  sizes: number[];
  bearings: number[];
  depression: number;
  states: string[];
  /** Colour shares to draw (1 the finished print; 0 the engraving alone). */
  colours: number[];
  encode: boolean;
  /** WebP quality for the lossy encoding. */
  quality: number;
  atlas: number;
  /** Only these looks (keys or ship ids), if given. */
  only?: string[];
}

export interface Sample {
  look: string;
  state: string;
  bearing: number;
  size: number;
  colour: number;
  w: number;
  h: number;
  ms: number;
  /** Building the parts (the geometry, before any drawing), ms. */
  build: number;
  /** The longest single part's drawing, ms. */
  maxPart: number;
  parts: number;
  /** The share of the sprite's pixels with any ink or colour. */
  cover: number;
  webp?: number;
  webpLossless?: number;
  png?: number;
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

/** One drawing timed part by part, as `drawShip` draws it. */
function drawTimed(
  ctx: OffscreenCanvasRenderingContext2D,
  type: LookType,
  moment: Moment,
  light: LightId,
  heading: number,
  look: number,
  depression: number,
  origin: [number, number],
  pxPerM: number,
  colour: ColourShare,
): { ms: number; build: number; maxPart: number; parts: number } {
  const t0 = performance.now();
  const hull = modelOf(type);
  const view = viewOf(heading, look, depression);
  const P = projector(view, anchorOf(type), origin, pxPerM);
  const L0 = LIGHTS[light];
  const sunDir = shipDirection(heading, L0.sunAzimuth, L0.sunElevation);
  const wind = shipDirection(heading, moment.windTo, 0);
  const L = litFor(L0, sunDir);
  const g = makeGfx(
    ctx as unknown as CanvasRenderingContext2D,
    P,
    L,
    type,
    hull,
    moment,
    view.toCamera,
    wind,
    colour,
    type.spec.seed,
  );
  hullItems(g);
  rigItems(g);
  const build = performance.now() - t0;
  g.items.sort((a, b) => a.layer - b.layer || a.near - b.near || a.seq - b.seq);
  let maxPart = 0;
  for (const it of g.items) {
    const a = performance.now();
    ctx.save();
    it.draw();
    ctx.restore();
    maxPart = Math.max(maxPart, performance.now() - a);
  }
  return {
    ms: performance.now() - t0,
    build,
    maxPart,
    parts: g.items.length,
  };
}

async function bytes(
  c: OffscreenCanvas,
  type: string,
  quality?: number,
): Promise<number> {
  const b = await c.convertToBlob({ type, quality });
  return b.size;
}

export interface BenchResult {
  looks: { key: string; type: string; side: Side; ships: string[] }[];
  samples: Sample[];
  pages: {
    size: number;
    colour: number;
    sprites: number;
    fill: number;
    webp: number;
    webpLossless: number;
    png: number;
  }[];
  upload?: { px: number; ms: number }[];
}

export async function bench(o: BenchOptions): Promise<BenchResult> {
  const all = looks().filter(
    (l) => !o.only || o.only.some((k) => l.key === k || l.ships.includes(k)),
  );
  const samples: Sample[] = [];
  const sprites: { size: number; colour: number; c: OffscreenCanvas }[] = [];
  for (const l of all) {
    for (const sid of o.states) {
      const st = STATES.find((s) => s.id === sid);
      if (!st) continue;
      const moment = l.moments[st.moment];
      const heading = HEADING[l.side][st.heading];
      for (const bearing of o.bearings) {
        const look = lookFor(heading, bearing);
        const truck = Math.max(...l.type.spec.rig.masts.map((m) => m.truckY));
        for (const size of o.sizes) {
          const pxPerM = size / truck;
          const ext = extentOf(
            {
              type: l.type,
              moment,
              light: LIGHTS[st.light],
              heading,
              look,
              depression: o.depression,
            },
            pxPerM,
          );
          const w = Math.ceil(ext.right - ext.left + 4);
          const h = Math.ceil(ext.bottom - ext.top + 4);
          for (const share of o.colours) {
            const c = new OffscreenCanvas(w, h);
            const ctx = c.getContext("2d");
            if (!ctx) throw new Error("no 2d context");
            const r = drawTimed(
              ctx,
              l.type,
              moment,
              st.light,
              heading,
              look,
              o.depression,
              [-ext.left + 2, -ext.top + 2],
              pxPerM,
              { hull: share, sails: share, flags: share },
            );
            const data = ctx.getImageData(0, 0, w, h).data;
            let ink = 0;
            for (let i = 3; i < data.length; i += 4) if (data[i] > 8) ink++;
            const s: Sample = {
              look: l.key,
              state: sid,
              bearing,
              size,
              colour: share,
              w,
              h,
              ...r,
              cover: ink / (w * h),
            };
            if (o.encode) {
              s.webp = await bytes(c, "image/webp", o.quality);
              s.webpLossless = await bytes(c, "image/webp", 1);
              s.png = await bytes(c, "image/png");
            }
            samples.push(s);
            sprites.push({ size, colour: share, c });
          }
        }
      }
    }
  }
  // Atlas pages: the sprites of one size shelf-packed into square pages.
  const pages: BenchResult["pages"] = [];
  for (const size of o.sizes) {
    for (const share of o.colours) {
      const list = sprites
        .filter((s) => s.size === size && s.colour === share)
        .sort((a, b) => b.c.height - a.c.height);
      let page: OffscreenCanvas | null = null;
      let pctx: OffscreenCanvasRenderingContext2D | null = null;
      let x = 0;
      let y = 0;
      let shelf = 0;
      let count = 0;
      let used = 0;
      const flush = async () => {
        if (!page || count === 0) return;
        pages.push({
          size,
          colour: share,
          sprites: count,
          fill: used / (o.atlas * o.atlas),
          webp: await bytes(page, "image/webp", o.quality),
          webpLossless: await bytes(page, "image/webp", 1),
          png: await bytes(page, "image/png"),
        });
      };
      for (const s of list) {
        if (!page || x + s.c.width > o.atlas) {
          x = 0;
          y += shelf;
          shelf = 0;
        }
        if (!page || y + s.c.height > o.atlas) {
          await flush();
          page = new OffscreenCanvas(o.atlas, o.atlas);
          pctx = page.getContext("2d");
          x = 0;
          y = 0;
          shelf = 0;
          count = 0;
          used = 0;
        }
        pctx?.drawImage(s.c, x, y);
        x += s.c.width;
        shelf = Math.max(shelf, s.c.height);
        count++;
        used += s.c.width * s.c.height;
      }
      await flush();
    }
  }
  // The main thread's cost of one sprite's upload to a WebGL texture.
  const upload: { px: number; ms: number }[] = [];
  const gl = new OffscreenCanvas(4, 4).getContext("webgl2");
  if (gl) {
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, o.atlas, o.atlas);
    for (const px of [128, 256, 512, 1024]) {
      const src = new OffscreenCanvas(px, px);
      const sctx = src.getContext("2d");
      if (sctx) {
        sctx.fillStyle = "#a08060";
        sctx.fillRect(0, 0, px, px);
      }
      const bmp = src.transferToImageBitmap();
      const reps = 8;
      const t0 = performance.now();
      for (let i = 0; i < reps; i++)
        gl.texSubImage2D(
          gl.TEXTURE_2D,
          0,
          0,
          0,
          gl.RGBA,
          gl.UNSIGNED_BYTE,
          bmp,
        );
      gl.finish();
      upload.push({ px, ms: (performance.now() - t0) / reps });
    }
  }
  return {
    looks: all.map((l) => ({
      key: l.key,
      type: l.type.id,
      side: l.side,
      ships: l.ships,
    })),
    samples,
    pages,
    upload,
  };
}

declare global {
  interface Window {
    __benchOptions?: BenchOptions;
    __bench?: { done: boolean; result?: BenchResult; error?: string };
  }
}

const opts = typeof window !== "undefined" ? window.__benchOptions : undefined;
if (opts) {
  bench(opts)
    .then((result) => {
      window.__bench = { done: true, result };
    })
    .catch((e) => {
      window.__bench = { done: true, error: String(e?.stack ?? e) };
    });
}
