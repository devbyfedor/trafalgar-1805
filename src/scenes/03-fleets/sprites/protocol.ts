/**
 * The messages between the page and the painters' workers (scene 3's ships,
 * A3 part 1; docs/research/scene-03/sprites-method.md). The page asks for
 * one drawing at a time per worker, so that it can reorder what waits as
 * the reader scrolls; the worker answers with the drawing's pixels,
 * premultiplied, in a transferred ArrayBuffer (not an ImageBitmap: putting
 * a bitmap from a worker's canvas on the GPU cost the page 16 ms an image
 * on the owner's laptop's class, a typed array a fraction of a millisecond).
 */

/** A ship's moment of the morning: her sails and flags, and the light (`paint.ts`); "morning" is the forenoon's sails in the dawn's light. */
export type SpriteState = "dawn" | "forenoon" | "approach" | "morning";

export interface PaintRequest {
  job: number;
  /** A ship of the look (the roster's id): her drawing, paint and flags. */
  ship: string;
  state: SpriteState;
  /** Her head, degrees from north (the light's and the wind's side). */
  heading: number;
  /** The eye's bearing from her head, degrees (0 ahead, 90 the starboard beam). */
  bearing: number;
  /** How far down the eye looks at her, degrees. */
  depression: number;
  /** The main truck's height above the waterline, canvas px. */
  truckPx: number;
  /** 1 the finished print, 0 the engraving alone, 2 the hulls and sails painted and the flags still the paper's. */
  colour: number;
  /**
   * The large drawing (`large.ts`): only this part of her, canvas px about
   * her anchor (x to the right, y down) at this request's size; no cell is
   * asked of it. The answer is the part of it her own box covers.
   */
  crop?: { x: number; y: number; w: number; h: number };
}

export interface PaintReply {
  job: number;
  ok: boolean;
  error?: string;
  /** Not drawn: its box is larger than its size's cell (`paint.ts`). */
  over?: boolean;
  /** RGBA, premultiplied by alpha, w × h, rows top down. */
  pixels?: ArrayBuffer;
  w: number;
  h: number;
  /** The anchor (her waterline amidships) in the image, px from its top left. */
  ox: number;
  oy: number;
  /** Canvas px a metre. */
  k: number;
  /** The drawing's time in the worker, ms. */
  ms: number;
}
