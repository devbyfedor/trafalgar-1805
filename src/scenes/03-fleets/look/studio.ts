import { drawShip, type ShipView } from "./draw";
import {
  BRITISH_APPROACH,
  BRITISH_DAWN,
  BRITISH_FORENOON,
  BRITISH_THREE_DECKER,
} from "./fleet";
import { FRENCH_74, FRENCH_DAWN, FRENCH_FORENOON } from "./french";
import { LIGHTS, type LightId } from "./light";
import { lookFor } from "./math";
import type { LookType, Moment } from "./types";

/**
 * A studio for the ships' drawings, without the Next server: bundled by
 * scripts/dev/fleet-studio.mjs into a blank page, it lays a sheet of
 * drawings on a plain ground in the chart's sea colours and reports when
 * done. For quick looks while drawing; the lab page (/lab/fleet/) shows
 * them on the chart itself.
 */

export const TYPES: Record<string, LookType> = {
  "british-three-decker": BRITISH_THREE_DECKER,
  "french-74": FRENCH_74,
};

export const MOMENTS: Record<string, Moment> = {
  "british-dawn": BRITISH_DAWN,
  "british-forenoon": BRITISH_FORENOON,
  "british-approach": BRITISH_APPROACH,
  "french-dawn": FRENCH_DAWN,
  "french-forenoon": FRENCH_FORENOON,
};

export interface StudioCell {
  type: string;
  moment: string;
  light: LightId;
  heading: number;
  /** The eye's bearing from her head (0 ahead, 90 starboard beam, 180 astern). */
  bearing: number;
  depression: number;
  /** Her main truck's height above the water, CSS px. */
  tall: number;
  /** The waterline amidships, CSS px. */
  x: number;
  y: number;
  label?: string;
  colour?: number;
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
  const type = TYPES[c.type];
  return {
    type,
    moment: MOMENTS[c.moment],
    light: LIGHTS[c.light],
    heading: c.heading,
    look: lookFor(c.heading, c.bearing),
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
    const pxPerM = (c.tall * dpr) / truck;
    const t0 = performance.now();
    const share = c.colour ?? 1;
    drawShip(ctx, sv, [c.x * dpr, c.y * dpr], pxPerM, {
      hull: share,
      sails: share,
      flags: share,
    });
    ms.push(performance.now() - t0);
    if (c.label) {
      ctx.font = `${12 * dpr}px Georgia, serif`;
      ctx.fillStyle = "rgba(243,234,216,0.85)";
      ctx.textAlign = "center";
      ctx.fillText(c.label, c.x * dpr, (c.y + 18) * dpr);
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
