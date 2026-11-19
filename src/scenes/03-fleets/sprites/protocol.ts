/**
 * The messages between the page and the painters' workers (scene 3's ships,
 * A3 part 1; docs/research/scene-03/sprites-method.md). The page asks for
 * one drawing at a time per worker, so that it can reorder what waits as
 * the reader scrolls; the worker answers with the drawing as an
 * ImageBitmap, transferred, not copied.
 */

export type SpriteState = "dawn" | "forenoon" | "approach";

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
  /** 1 the finished print, 0 the engraving alone. */
  colour: number;
}

export interface PaintReply {
  job: number;
  ok: boolean;
  error?: string;
  bitmap?: ImageBitmap;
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
