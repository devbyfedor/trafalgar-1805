import { forkRng, type Rng } from "@/lib/random";
import type { HullModel } from "./form";
import type { Ctx } from "./kit";
import { css, type Lit, mixRgb, type RGB } from "./light";
import type { P2, Projector, V3 } from "./math";
import type { LookType, Moment } from "./types";

/**
 * What every part of a drawing shares: the canvas, the projection, the
 * light, the type and her moment, and the list of parts to lay.
 *
 * Parts are laid in five layers, back to front, and within a layer from
 * far to near (`near`, metres toward the eye):
 *   0. outboard on the far side (far studding sails, the far shrouds' feet);
 *   1. the hull's inside seen from above (decks, the far bulwark, boats);
 *   2. the rig (masts with their sails, stays, shrouds), sorted by depth;
 *   3. the hull's outside that faces the eye (side, stern, head);
 *   4. outboard on the near side, and what stands clear of the hull toward
 *      the eye (the near shrouds' feet, the bowsprit seen from ahead).
 * A ship's parts keep to these places from any heading, so the order is
 * simple and never flickers as the heading turns.
 */

export const Layer = {
  FarOut: 0,
  Inside: 1,
  Rig: 2,
  Outside: 3,
  NearOut: 4,
} as const;
export type Layer = (typeof Layer)[keyof typeof Layer];

export interface Item {
  layer: Layer;
  near: number;
  seq: number;
  draw(): void;
}

/** How much of each group's colour is laid (1 the finished print, 0 the engraving alone). */
export interface ColourShare {
  hull: number;
  sails: number;
  flags: number;
}

export interface Gfx {
  ctx: Ctx;
  P: Projector;
  L: Lit;
  type: LookType;
  hull: HullModel;
  moment: Moment;
  /** Toward the eye, ship space (unit). */
  c: V3;
  /** Where the wind blows to, ship space (horizontal, unit). */
  wind: V3;
  /** Canvas px a metre. */
  k: number;
  colour: ColourShare;
  items: Item[];
  add(layer: Layer, near: number, draw: () => void): void;
  /** A colour of a group, as far as its colour has come in. */
  fill(group: keyof ColourShare, c: RGB): string;
  /** A pen of `px` canvas px at the full weight, lighter on small drawings. */
  pen(px: number): number;
  rng(part: string): Rng;
  /** Projects a run of points. */
  pts(vs: readonly V3[]): P2[];
}

export function makeGfx(
  ctx: Ctx,
  P: Projector,
  L: Lit,
  type: LookType,
  hull: HullModel,
  moment: Moment,
  c: V3,
  wind: V3,
  colour: ColourShare,
  seed: number,
): Gfx {
  const items: Item[] = [];
  const k = P.pxPerM;
  // Line weight by size: an engraver cuts finer on a smaller plate.
  const weight = Math.min(1.05, Math.max(0.62, 0.5 + k / 9));
  let seq = 0;
  return {
    ctx,
    P,
    L,
    type,
    hull,
    moment,
    c,
    wind,
    k,
    colour,
    items,
    add(layer, near, draw) {
      items.push({ layer, near, seq: seq++, draw });
    },
    fill(group, rgb) {
      const share = colour[group];
      return css(share >= 1 ? rgb : mixRgb(L.paper, rgb, share));
    },
    pen(px) {
      return px * weight;
    },
    rng(part) {
      return forkRng(seed, part);
    },
    pts(vs) {
      return vs.map((v) => P.p(v));
    },
  };
}

/** Lays the parts: by layer, then far to near, then in the order added. */
export function lay(g: Gfx): void {
  g.items.sort((a, b) => a.layer - b.layer || a.near - b.near || a.seq - b.seq);
  for (const it of g.items) {
    g.ctx.save();
    it.draw();
    g.ctx.restore();
  }
}
