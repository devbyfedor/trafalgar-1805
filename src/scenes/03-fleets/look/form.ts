import { railY, stemX } from "@/components/ship/geometry/hull";
import type { ShipSpec } from "@/components/ship/types";
import { clamp, cross, dot, norm, RAD, type V3 } from "./math";
import type { HullForm } from "./types";

/**
 * The hull in three dimensions, from scene 1's elevation (its stem, its
 * stern, its rail and decks, `components/ship/geometry/hull.ts`) and the
 * type's breadths (`HullForm`). The side is a surface over the elevation:
 * a point (x, y) of the side view stands out from the middle line by the
 * half-breadth at that station and height, so every band, port and wale
 * of scene 1's drawing lies on it where scene 1 put it.
 */
export class HullModel {
  readonly spec: ShipSpec;
  readonly form: HullForm;
  readonly beakX: number;
  readonly beakBottom: number;
  readonly taffrailX: number;
  readonly taffrailY: number;
  /** Highest point of the side (the poop's rail), m. */
  readonly top: number;

  constructor(spec: ShipSpec, form: HullForm) {
    this.spec = spec;
    this.form = form;
    const beak = spec.details.beakhead ?? {
      x: spec.hull.waterlineLength - 1.5,
      bottom: 7,
    };
    this.beakX = beak.x;
    this.beakBottom = beak.bottom;
    // The taffrail: high on a ship's counter stern; at the rail's after end
    // on a small craft's raked transom.
    this.taffrailX = this.sternX(
      form.transom ? spec.hull.rail.y + spec.hull.rail.riseAft + 0.2 : 13,
    );
    this.taffrailY = railY(spec, this.taffrailX) + 0.15;
    let top = 0;
    for (let x = this.taffrailX; x <= this.beakX; x += 0.5)
      top = Math.max(top, this.rail(x));
    this.top = top;
  }

  /** x of the stern's aft face at height y (scene 1's sternX). */
  sternX(y: number): number {
    const { hull } = this.spec;
    // A small craft's transom: one raked line from the post's foot.
    const tr = this.form.transom;
    if (tr) return -Math.max(0, y) * Math.tan(tr.rakeDeg * RAD);
    const rake = Math.tan(hull.sternpostRakeDeg * RAD);
    const counterY = this.form.counter?.y ?? 2.6;
    if (y <= counterY) return -Math.max(0, y) * rake;
    const xCounter = -counterY * rake;
    const sweep = this.form.counter?.sweep ?? 2.4;
    const tuck = -hull.sternOverhang + 0.7;
    if (y <= counterY + sweep) {
      const t = (y - counterY) / sweep;
      const ease = 1 - (1 - t) ** 2.2;
      return xCounter + (tuck - xCounter) * ease;
    }
    const t = Math.min(1, (y - counterY - sweep) / (13 - counterY - sweep));
    return tuck - 0.7 * t;
  }

  /** The stem's line (continued up as the plan's forward end). */
  stemX(y: number): number {
    return stemX(this.spec, Math.max(0, y));
  }

  /** Where the side ends forward at height y: the stem, or the beakhead bulkhead above it. */
  bowX(y: number): number {
    return y < this.beakBottom ? this.stemX(y) : this.beakX;
  }

  /** The top of the side at x (scene 1's rail, with the raised decks). */
  rail(x: number): number {
    return railY(this.spec, x);
  }

  /** The stern's half-width as a share of the extreme, at height y. */
  private sternWidth(y: number): number {
    const s = this.form.sternShare;
    const tr = this.form.transom;
    if (tr) {
      const t = clamp(y / Math.max(0.5, this.spec.hull.rail.y));
      return tr.low + (s - tr.low) * t ** 0.7;
    }
    const c = this.form.counter?.y ?? 2.6;
    const sweep = this.form.counter?.sweep ?? 2.4;
    if (y <= c) return 0.1 + 0.1 * (y / c);
    if (y <= c + sweep) {
      const t = (y - c) / sweep;
      return 0.2 + (s - 0.2) * (1 - (1 - t) ** 2);
    }
    return s;
  }

  /** The side's narrowing with height: the midship section, interpolated. */
  tumble(y: number): number {
    const sec = this.form.section;
    if (y <= sec[0][0]) return sec[0][1];
    for (let i = 1; i < sec.length; i++) {
      const [y1, s1] = sec[i];
      if (y <= y1) {
        const [y0, s0] = sec[i - 1];
        return s0 + ((s1 - s0) * (y - y0)) / (y1 - y0);
      }
    }
    return sec[sec.length - 1][1];
  }

  /** Half-breadth of the side at station x and height y, m. */
  hb(x: number, y: number): number {
    const f = this.form;
    const xs = this.sternX(y);
    const xe = this.stemX(Math.min(y, 7.2));
    const t = clamp((x - xs) / Math.max(1, xe - xs));
    const [m0, m1] = f.middle;
    let p = 1;
    if (t > m1) {
      const u = (t - m1) / (1 - m1);
      const k = Math.min(1, Math.max(0, y / this.spec.hull.rail.y));
      const n = f.bowFullWater + (f.bowFull - f.bowFullWater) * k;
      p = (1 - u ** n) ** (1 / n);
    } else if (t < m0) {
      const u = (m0 - t) / m0;
      const s = this.sternWidth(y);
      p = s + (1 - s) * (1 - u ** f.runFull) ** (1 / f.runFull);
    }
    return (f.beam / 2) * p * this.tumble(y);
  }

  /** A point of the side (side 1 starboard, -1 port), standing `out` metres proud of it. */
  point(x: number, y: number, side: 1 | -1, out = 0): V3 {
    return [x, y, side * (this.hb(x, y) + out)];
  }

  /** The side's outward normal at (x, y). */
  normal(x: number, y: number, side: 1 | -1): V3 {
    const e = 0.08;
    const dx = (this.hb(x + e, y) - this.hb(x - e, y)) / (2 * e);
    const dy = (this.hb(x, y + e) - this.hb(x, y - e)) / (2 * e);
    // The side (x, y, side·hb): its tangents' cross product, outward.
    return norm([-dx, -dy, side]);
  }

  /**
   * The stretch of the side the eye sees at height y, [from, to] in x, or
   * null: where the side's normal turns toward `toCamera`, within its ends.
   */
  visible(y: number, side: 1 | -1, toCamera: V3): [number, number] | null {
    const xs = Math.max(this.sternX(y), this.taffrailX - 0.5);
    const xe = this.bowX(y);
    const n = 64;
    let best: [number, number] | null = null;
    let start = Number.NaN;
    for (let i = 0; i <= n; i++) {
      const x = xs + ((xe - xs) * i) / n;
      const ok = dot(this.normal(x, y, side), toCamera) > 0.004;
      if (ok && Number.isNaN(start)) start = x;
      if ((!ok || i === n) && !Number.isNaN(start)) {
        const end = ok ? x : xs + ((xe - xs) * (i - 1)) / n;
        if (!best || end - start > best[1] - best[0]) best = [start, end];
        start = Number.NaN;
      }
    }
    if (!best) return null;
    // Out to the true ends where the ends themselves are seen.
    if (best[0] <= xs + (xe - xs) / n + 1e-6) best[0] = xs;
    if (best[1] >= xe - (xe - xs) / n - 1e-6) best[1] = xe;
    return best;
  }

  /** The stern face's normal (aft, tipped by its rake) at height y. */
  sternNormal(y: number): V3 {
    const e = 0.1;
    const dxdy = (this.sternX(y + e) - this.sternX(y - e)) / (2 * e);
    // The face runs up along (dxdy, 1, 0) and across along z: z × up, aft.
    return norm(cross([0, 0, 1], [dxdy, 1, 0]));
  }
}
