import type { Rng } from "@/lib/random";
import type { P2 } from "./math";

/**
 * Canvas helpers for the ships' drawings, in canvas pixels (y down). The
 * print is built as Boulogne's engraving was (decisions.md, session 26:
 * "drawn, not ruled"): the colour lies under the ink as flat washes; the
 * ink follows the form, broken like a graver's line where it runs long,
 * never a ruled line over everything, and every part is laid back to front
 * so a nearer part's wash hides the lines behind it, as an engraver leaves
 * them out.
 */

export type Ctx = CanvasRenderingContext2D;

export function trace(ctx: Ctx, pts: readonly P2[], close = true): void {
  ctx.beginPath();
  if (pts.length === 0) return;
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  if (close) ctx.closePath();
}

/**
 * A wash: an opaque flat colour. A hairline stroke of the same colour
 * closes the anti-aliased seam where two washes of one surface meet.
 */
export function wash(
  ctx: Ctx,
  pts: readonly P2[],
  colour: string | CanvasGradient,
  seam = 0.5,
): void {
  if (pts.length < 3) return;
  trace(ctx, pts);
  ctx.fillStyle = colour;
  ctx.fill();
  if (seam > 0) {
    ctx.strokeStyle = colour;
    ctx.lineWidth = seam;
    ctx.lineJoin = "round";
    ctx.stroke();
  }
}

/** An ink line through points, `width` canvas px. */
export function ink(
  ctx: Ctx,
  pts: readonly P2[],
  colour: string,
  width: number,
  alpha = 1,
  close = false,
  cap: CanvasLineCap = "round",
): void {
  if (pts.length < 2 || width <= 0 || alpha <= 0) return;
  trace(ctx, pts, close);
  ctx.strokeStyle = colour;
  ctx.globalAlpha = alpha;
  ctx.lineWidth = width;
  ctx.lineCap = cap;
  ctx.lineJoin = "round";
  ctx.stroke();
  ctx.globalAlpha = 1;
}

/** A thin line of sub-pixel weight drawn as a wider, fainter one. */
export function hair(
  ctx: Ctx,
  a: P2,
  b: P2,
  colour: string,
  width: number,
  alpha = 1,
): void {
  const w = Math.max(width, 0.55);
  const k = Math.min(1, width / w);
  ctx.beginPath();
  ctx.moveTo(a[0], a[1]);
  ctx.lineTo(b[0], b[1]);
  ctx.strokeStyle = colour;
  ctx.globalAlpha = alpha * k;
  ctx.lineWidth = w;
  ctx.lineCap = "round";
  ctx.stroke();
  ctx.globalAlpha = 1;
}

/**
 * A graver's broken line along a polyline: pieces of `dash` px (±55 %)
 * and gaps of `gap` px (±60 %), so a long line reads as cut, not ruled.
 */
export function broken(
  ctx: Ctx,
  pts: readonly P2[],
  colour: string,
  width: number,
  alpha: number,
  dash: number,
  gap: number,
  rng: Rng,
): void {
  if (pts.length < 2) return;
  ctx.strokeStyle = colour;
  ctx.globalAlpha = alpha;
  ctx.lineWidth = width;
  ctx.lineCap = "round";
  ctx.beginPath();
  let on = rng() < 0.8;
  let left = (on ? dash : gap) * (0.45 + rng() * 1.1);
  let prev = pts[0];
  if (on) ctx.moveTo(prev[0], prev[1]);
  for (let i = 1; i < pts.length; i++) {
    const p = pts[i];
    let seg = Math.hypot(p[0] - prev[0], p[1] - prev[1]);
    let from = prev;
    while (seg > 0) {
      const step = Math.min(seg, left);
      const t = step / seg;
      const q: P2 = [
        from[0] + (p[0] - from[0]) * t,
        from[1] + (p[1] - from[1]) * t,
      ];
      if (on) ctx.lineTo(q[0], q[1]);
      seg -= step;
      left -= step;
      from = q;
      if (left <= 1e-6) {
        on = !on;
        left = on ? dash * (0.45 + rng() * 1.1) : gap * (0.4 + rng() * 1.2);
        if (on) ctx.moveTo(q[0], q[1]);
      }
    }
    prev = p;
  }
  ctx.stroke();
  ctx.globalAlpha = 1;
}

/**
 * Hatching inside a region: parallel strokes at `angle` (degrees, screen),
 * `spacing` px apart (seeded ±15 %), clipped to `clip`. `density(x, y)`,
 * 0..1, thins the strokes where the tone is light (a stroke is drawn in
 * pieces where it is above a seeded threshold), so the tone grades as an
 * engraver's does: by line, not by grey.
 */
export function hatch(
  ctx: Ctx,
  clip: readonly P2[],
  angle: number,
  spacing: number,
  width: number,
  colour: string,
  alpha: number,
  rng: Rng,
  density?: (x: number, y: number) => number,
): void {
  if (clip.length < 3 || spacing <= 0) return;
  let x0 = Infinity;
  let y0 = Infinity;
  let x1 = -Infinity;
  let y1 = -Infinity;
  for (const [x, y] of clip) {
    if (x < x0) x0 = x;
    if (y < y0) y0 = y;
    if (x > x1) x1 = x;
    if (y > y1) y1 = y;
  }
  ctx.save();
  trace(ctx, clip);
  ctx.clip();
  const a = (angle * Math.PI) / 180;
  const dx = Math.cos(a);
  const dy = Math.sin(a);
  // Strokes run along (dx, dy); they step across along (-dy, dx).
  const cx = (x0 + x1) / 2;
  const cy = (y0 + y1) / 2;
  const reach = Math.hypot(x1 - x0, y1 - y0) / 2 + spacing;
  ctx.strokeStyle = colour;
  ctx.lineWidth = width;
  ctx.lineCap = "round";
  ctx.globalAlpha = alpha;
  ctx.beginPath();
  for (let s = -reach; s <= reach; s += spacing * (0.85 + rng() * 0.3)) {
    const ox = cx - dy * s;
    const oy = cy + dx * s;
    if (!density) {
      ctx.moveTo(ox - dx * reach, oy - dy * reach);
      ctx.lineTo(ox + dx * reach, oy + dy * reach);
      continue;
    }
    const cut = 0.15 + rng() * 0.7;
    const step = Math.max(1.5, spacing * 0.9);
    let drawing = false;
    for (let t = -reach; t <= reach; t += step) {
      const x = ox + dx * t;
      const y = oy + dy * t;
      const on = density(x, y) > cut;
      if (on && !drawing) ctx.moveTo(x, y);
      else if (on) ctx.lineTo(x, y);
      drawing = on;
    }
  }
  ctx.stroke();
  ctx.globalAlpha = 1;
  ctx.restore();
}

/** Point in polygon (even-odd), canvas px. */
export function inside(pts: readonly P2[], x: number, y: number): boolean {
  let c = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i];
    const [xj, yj] = pts[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi)
      c = !c;
  }
  return c;
}

/** The signed area of a polygon (canvas px²; positive clockwise on screen). */
export function area(pts: readonly P2[]): number {
  let s = 0;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++)
    s += (pts[j][0] - pts[i][0]) * (pts[j][1] + pts[i][1]);
  return s / 2;
}
