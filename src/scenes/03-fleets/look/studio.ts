import {
  CATALOG,
  entryOf,
  HEADING,
  LIT_SIDE,
  sheetType,
  shipLook,
} from "./catalog";
import { anchorOf, drawShip, type ShipView } from "./draw";
import { LIGHTS } from "./light";
import { lookFor, projector, viewOf } from "./math";
import { inPaint, type PaintKind } from "./paints";

/**
 * A studio for the ships' drawings, without the Next server: bundled by
 * scripts/dev/fleet-studio.mjs into a blank page, it lays a sheet of
 * drawings on a plain ground in the chart's sea colours and reports when
 * done. For quick looks while drawing; the lab page (/lab/fleet/) shows
 * them on the chart itself. Types come from the catalogue (`catalog.ts`).
 */

export const TYPE_IDS = CATALOG.map((e) => e.id);

export interface StudioCell {
  /** A catalogue id. */
  type: string;
  /** A paint kind, or the type's own. */
  paint?: PaintKind;
  hour: "dawn" | "forenoon" | "approach";
  /** Her head; by default her fleet's at the hour. */
  heading?: number;
  /** The eye's bearing from her head (0 ahead, 90 starboard beam, 180 astern); by default her lit side. */
  bearing?: number;
  depression: number;
  /** Her main truck's height above the water, CSS px. */
  tall?: number;
  /** Or a scale shared by all: CSS px a metre. */
  pxm?: number;
  /** The waterline amidships, CSS px. */
  x: number;
  y: number;
  label?: string;
  colour?: number;
  /** Centre the cell on her head (the figurehead) instead of amidships. */
  focus?: "head";
  /** Where to letter the label, CSS px, if not under her waterline. */
  labelAt?: readonly [number, number];
  /** Clip the drawing to its cell: x, y, width, height, CSS px. */
  clip?: readonly [number, number, number, number];
}

export interface StudioOptions {
  ground: "dawn" | "forenoon" | "dark";
  cells: StudioCell[];
}

const GROUNDS: Record<StudioOptions["ground"], string[]> = {
  // Sampled from scene 2's last frame (the chart's dawn sea), top to bottom.
  dawn: [
    "#d8b48a",
    "#8d8779",
    "#68706f",
    "#506165",
    "#44575c",
    "#35474e",
    "#28383e",
  ],
  forenoon: [
    "#b9bcb3",
    "#8f9a98",
    "#6d7d80",
    "#5a6c71",
    "#4a5c62",
    "#3d4f55",
    "#33444a",
  ],
  dark: ["#1b2529", "#1b2529"],
};

declare global {
  interface Window {
    __fleetOptions?: StudioOptions;
    __fleet?: { done: boolean; ms: number[]; error?: string };
  }
}

export function viewFor(c: StudioCell): ShipView {
  // A catalogue id, or a ship of the roster in her own drawing and paint.
  const ship = CATALOG.some((e) => e.id === c.type) ? null : shipLook(c.type);
  const e = ship?.entry ?? entryOf(c.type);
  const side = ship?.side ?? e.side;
  const moments = ship?.moments ?? e.moments;
  const base = ship?.type ?? sheetType(e);
  const type = c.paint ? inPaint(e.type, c.paint) : base;
  const hour = c.hour === "approach" ? "forenoon" : c.hour;
  const heading = c.heading ?? HEADING[side][hour];
  const bearing = c.bearing ?? LIT_SIDE[side][hour];
  return {
    type,
    moment: moments[c.hour],
    light: LIGHTS[hour],
    heading,
    look: lookFor(heading, bearing),
    depression: c.depression,
  };
}

function run(): void {
  const o = window.__fleetOptions;
  if (!o) return;
  const dpr = window.devicePixelRatio || 1;
  const w = window.innerWidth;
  const h = window.innerHeight;
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  canvas.style.cssText = `position:absolute;inset:0;width:${w}px;height:${h}px`;
  document.getElementById("root")?.append(canvas);
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("no 2d context");
  const stops = GROUNDS[o.ground];
  const grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
  for (let i = 0; i < stops.length; i++)
    grad.addColorStop(i / Math.max(1, stops.length - 1), stops[i]);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  const ms: number[] = [];
  for (const c of o.cells) {
    const sv = viewFor(c);
    const truck = Math.max(...sv.type.spec.rig.masts.map((m) => m.truckY));
    const pxPerM = c.pxm ? c.pxm * dpr : ((c.tall ?? 120) * dpr) / truck;
    let ox = c.x * dpr;
    let oy = c.y * dpr;
    if (c.focus === "head") {
      // Her figurehead on the cell's point, not her waterline amidships.
      const spec = sv.type.spec;
      const head = spec.details.head;
      const P = projector(
        viewOf(sv.heading, sv.look, sv.depression),
        anchorOf(sv.type),
        [0, 0],
        pxPerM,
      );
      const [hx, hy] = P.p([
        spec.hull.waterlineLength + spec.hull.stemOverhang + head.length * 0.6,
        (head.figureheadBase + head.figureheadTop) / 2,
        0,
      ]);
      ox -= hx;
      oy -= hy;
    }
    if (c.clip) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(
        c.clip[0] * dpr,
        c.clip[1] * dpr,
        c.clip[2] * dpr,
        c.clip[3] * dpr,
      );
      ctx.clip();
    }
    const t0 = performance.now();
    const share = c.colour ?? 1;
    drawShip(ctx, sv, [ox, oy], pxPerM, {
      hull: share,
      sails: share,
      flags: share,
    });
    ms.push(performance.now() - t0);
    if (c.clip) ctx.restore();
    if (c.label) {
      ctx.font = `${12 * dpr}px Georgia, serif`;
      ctx.fillStyle = "rgba(243,234,216,0.85)";
      ctx.textAlign = "center";
      const [lx, ly] = c.labelAt ?? [c.x, c.y + 18];
      ctx.fillText(c.label, lx * dpr, ly * dpr);
    }
  }
  window.__fleet = { done: true, ms };
}

try {
  run();
} catch (e) {
  window.__fleet = {
    done: true,
    ms: [],
    error: String((e as Error)?.stack ?? e),
  };
}
