import type { NoonLight } from "../paint";

/**
 * The messages between the page and scene 4's painter worker (A2 part 1,
 * the second way of painting: drawings prepared in a worker, as scene 3's
 * ships are). One drawing a request; the answer is the drawing's own box,
 * premultiplied, in a transferred ArrayBuffer, as scene 3's protocol has it
 * (`03-fleets/sprites/protocol.ts`).
 */

/** Whose sails and flags: the Victory's noon (`victory.ts`), or the ship's own fleet's approach by scene 3's catalogue. */
export type DrawnMoment = "noon" | "approach";

export interface DrawnRequest {
  job: number;
  /** A ship of scene 3's roster (`03-fleets/look/roster.ts`). */
  ship: string;
  moment: DrawnMoment;
  /**
   * A far ship at a minute of the scene (after 11.40): her own sails and
   * colours then (`farMoments.ts`), in place of her fleet's approach.
   */
  minute?: number;
  /** Her head, degrees from north. */
  heading: number;
  /** The eye's bearing from her head, degrees (0 ahead, 90 the starboard beam). */
  bearing: number;
  /** How far down the eye looks at her, degrees. */
  depression: number;
  /** Canvas px a metre. */
  pxPerM: number;
  /** The noon light (`paint.ts`), as plain numbers. */
  light: NoonLight;
}

export interface DrawnReply {
  job: number;
  ok: boolean;
  error?: string;
  /** RGBA, premultiplied by alpha, w × h, rows top down. */
  pixels?: ArrayBuffer;
  w: number;
  h: number;
  /** Her anchor (the waterline amidships) in the image, px from its top left. */
  ox: number;
  oy: number;
  /** Canvas px a metre. */
  k: number;
  /** The drawing's time in the worker, ms. */
  ms: number;
  /**
   * Her idle life on the swell, for the board (a far ship's; none for the
   * Victory's own drawing, which the stage moves): her head (degrees
   * true), her roll's reach (radians) and her own phase.
   */
  life?: DrawnLife;
}

export interface DrawnLife {
  heading: number;
  roll: number;
  phase: number;
}
