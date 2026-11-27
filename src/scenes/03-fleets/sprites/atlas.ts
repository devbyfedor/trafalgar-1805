import { ExternalTexture, type WebGLRenderer } from "three";
import { ATLAS, CELLS } from "./cells";

/**
 * The ships' drawings on the GPU: one array texture of 2048 × 2048 layers,
 * each layer cut into equal cells for one size of drawing (the main
 * truck's height: 48, 96 and 192 device px for the pass, 432 for the
 * fly-to). A cell holds the largest drawing of its size: its own box
 * (`look/draw.ts`, `frameOf`), which at every look, state, heading,
 * depression and bearing takes at most 0.78 of the cell's width and 0.88
 * of its height (tests/unit/sprite-cells.test.ts), so a drawing always
 * fits and a cell is freed and reused whole. Each layer belongs to one
 * size from the start (`layerPlan`: of six, one for 48 px, one for 96,
 * two for 192 and two for 432), so the atlas's layout is the same
 * whatever the reader did before, and a size that fills up gives up its
 * own oldest drawing, never another size's room (review 1.2). The
 * texture's storage is one level of that size, asked for once (`make`), and
 * that is the video memory reported (`bytes`).
 *
 * How it is asked for matters to the frame it lands in (session 59;
 * docs/decisions.md, "Scene 3, A4 part 4, first half", "Scene 2's late
 * frame"). Asked for with `texStorage3D`, the first strip written into it
 * cost the GPU's side 36 to 55 ms at once on the owner's laptop (ANGLE on
 * Direct3D 11: the storage made, then made a second time as one that can be
 * cleared, the first copied into it, and all six layers cleared, at the
 * first write that does not cover the whole of it): the one frame late by
 * 33 ms in scene 2's last stretch. Asked for with `texImage3D` and no
 * pixels, the storage is made once, at that first write, as one that can be
 * cleared: 1 to 2 ms there.
 *
 * Drawings arrive as premultiplied RGBA bytes from the painters' workers
 * and go up with `texSubImage3D` as they are, never flipped; the page calls
 * `upload` only within its slice of the frame.
 */

export { ATLAS, CELLS, type CellSize } from "./cells";

/** The rows `prime` writes at a time. */
const PRIME_ROWS = 128;
/** `upload`'s answers when nothing was written: the drawing is over its cell; the cell is not yet primed. */
export const OVER = -1;
export const WAIT = -2;

/**
 * The size each layer holds: the first layers one to a size, smallest
 * first (with fewer layers than sizes, the largest sizes have none); the
 * layers beyond go to the largest size and the one below it in turn, for
 * their cells are the fewest (6 and 24 a layer, against 96 and 408). Six
 * layers: 48, 96, 192, 192, 432, 432 px, which holds 408, 96, 48 and 12
 * drawings: the layout session 51's passes ended in and were measured on.
 * Seven (the scene's own, from session 59): a third layer of 432 px,
 * eighteen drawings of the largest size, for a close-up's long lens shows
 * more ships over 192 px at once than twelve cells hold (drawings were
 * refused for want of a cell); 112 MB.
 */
export function layerPlan(layers: number): number[] {
  const last = CELLS.length - 1;
  const plan: number[] = [];
  for (let i = 0; i < layers; i++)
    plan.push(
      i < CELLS.length ? i : (i - CELLS.length) % 2 === 0 ? last : last - 1,
    );
  return plan.sort((a, b) => a - b);
}

export interface Cell {
  id: number;
  size: number;
  layer: number;
  x: number;
  y: number;
}

export class SpriteAtlas {
  readonly texture: ExternalTexture;
  readonly layers: number;
  private readonly gl: WebGL2RenderingContext;
  private glTex: WebGLTexture | null = null;
  /**
   * False if the storage could not be had (out of memory, or the context
   * already lost): then nothing is written or shown, and the ships stay
   * as their glyphs rather than as the black an empty texture samples.
   */
  ok = false;
  private readonly layerSize: number[];
  private readonly free: Cell[][];
  readonly cells: Cell[] = [];
  /** Cells handed out, by size. */
  readonly used: number[];

  /** `make` has run (the storage asked for, and the GL's answer read). */
  private asked = false;

  /**
   * `defer`: the storage is not asked for here but by `ask`, where the
   * caller chooses (the head of a frame); until then nothing is written or
   * shown.
   */
  constructor(
    private readonly renderer: WebGLRenderer,
    layers: number,
    defer = false,
  ) {
    this.layers = layers;
    const gl = renderer.getContext() as WebGL2RenderingContext;
    this.gl = gl;
    this.texture = new ExternalTexture(null);
    this.layerSize = layerPlan(layers);
    this.free = CELLS.map(() => []);
    this.used = CELLS.map(() => 0);
    // Every cell of every layer, once: a size's cells in its layers' order.
    for (let layer = 0; layer < layers; layer++) {
      const size = this.layerSize[layer];
      const c = CELLS[size];
      const cols = Math.floor(ATLAS / c.w);
      const rows = Math.floor(ATLAS / c.h);
      for (let r = 0; r < rows; r++)
        for (let q = 0; q < cols; q++)
          this.cells.push({
            id: this.cells.length,
            size,
            layer,
            x: q * c.w,
            y: r * c.h,
          });
    }
    this.freeAll();
    if (!defer) this.make();
  }

  /**
   * Asks for the storage of an atlas made with `defer`, once. The GL's
   * answer is read in the same call (`make`), and `getError` waits until
   * the GPU's side has done all that was sent before it: in an idle slice
   * just after a frame's drawing that was 5 to 21 ms of the main thread
   * (38 once); at the head of a frame, before its drawing, the GPU's side
   * has nothing waiting. So the page calls this there.
   */
  ask(): void {
    if (!this.asked) this.make();
  }

  /** Every cell free: taken from a size's first layer first, from its top left. */
  private freeAll(): void {
    for (const list of this.free) list.length = 0;
    for (let i = this.cells.length - 1; i >= 0; i--)
      this.free[this.cells[i].size].push(this.cells[i]);
    this.used.fill(0);
  }

  /**
   * Makes the texture and asks for its storage; `ok` by the GL's own
   * answer (its error after the asking: the errors others left before are
   * read off first, so they are not taken for this one's). The answer is
   * the asking's alone (a size the GL cannot have): Direct3D makes the
   * storage itself at the first write.
   */
  private make(): void {
    const gl = this.gl;
    const tex = gl.createTexture();
    this.asked = true;
    this.ok = false;
    this.glTex = tex;
    this.texture.sourceTexture = tex;
    if (!tex) return;
    let left = 8;
    while (left-- > 0 && gl.getError() !== gl.NO_ERROR);
    this.renderer.state.bindTexture(gl.TEXTURE_2D_ARRAY, tex);
    // One level, with no pixels (not `texStorage3D`: the note at the top).
    gl.texImage3D(
      gl.TEXTURE_2D_ARRAY,
      0,
      gl.RGBA8,
      ATLAS,
      ATLAS,
      this.layers,
      0,
      gl.RGBA,
      gl.UNSIGNED_BYTE,
      null,
    );
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_BASE_LEVEL, 0);
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MAX_LEVEL, 0);
    if (gl.getError() !== gl.NO_ERROR) {
      gl.deleteTexture(tex);
      this.glTex = null;
      this.texture.sourceTexture = null;
      return;
    }
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    this.ok = true;
  }

  /**
   * After a lost context came back: a new texture and storage, every cell
   * free again and the priming from its start. What the old one held went
   * with its context; the layer forgets its drawings (`ShipSprites.restore`).
   */
  restore(): void {
    this.make();
    this.primed = 0;
    this.zeros = null;
    this.freeAll();
  }

  /** Strips written by `prime`, in order: layer by layer, top down. */
  private primed = 0;
  private zeros: Uint8Array | null = null;

  /**
   * Writes the atlas's storage once with nothing, a strip of rows at a
   * time (`budgetMs` a call), while the page loads: the first writes into a
   * layer otherwise land in the reader's frames (on the first pass over the
   * flight, the chart's GPU p95 rose from 5 to 11 ms). Not by clearing it
   * as a framebuffer, which made the GPU process keep a second copy (about
   * 96 MB more). Returns true once every layer is written.
   *
   * It and `upload` never cross: a strip is written with nothing only
   * here and only once, in order, and `upload` refuses (WAIT) a cell this
   * has not yet passed, so a drawing is never wiped after it went up
   * (review 1.13). The layer calls this itself each frame until it is done
   * (`ShipSprites`), so a page that did not write the atlas ahead (a
   * reader landing in the scene's middle) only waits for it.
   */
  prime(budgetMs: number): boolean {
    const gl = this.gl;
    const rows = PRIME_ROWS;
    const total = (ATLAS / rows) * this.layers;
    if (!this.ok || !this.glTex || this.primed >= total) return true;
    if (!this.zeros) this.zeros = new Uint8Array(ATLAS * rows * 4);
    const t0 = performance.now();
    this.renderer.state.bindTexture(gl.TEXTURE_2D_ARRAY, this.glTex);
    this.unpack();
    while (this.primed < total && performance.now() - t0 < budgetMs) {
      const layer = Math.floor(this.primed / (ATLAS / rows));
      const y = (this.primed % (ATLAS / rows)) * rows;
      gl.texSubImage3D(
        gl.TEXTURE_2D_ARRAY,
        0,
        0,
        y,
        layer,
        ATLAS,
        rows,
        1,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        this.zeros,
      );
      this.primed++;
    }
    if (this.primed >= total) this.zeros = null;
    return this.primed >= total;
  }

  /**
   * How the pixels are read for a write into the atlas: as they are (not
   * flipped, not multiplied: they come premultiplied), rows aligned to four
   * bytes. Set through three's own state, which remembers what it last set
   * and skips a call it thinks is not needed: set behind its back, the next
   * texture three uploads with other values (a `DataTexture`'s alignment of
   * 1, a `flipY`) would go up with the atlas's (review 1.4).
   */
  private unpack(): void {
    const gl = this.gl;
    const state = this.renderer.state;
    state.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    state.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    state.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
  }

  /** Has `prime` written every strip? */
  get primedAll(): boolean {
    return !this.ok || this.primed >= (ATLAS / PRIME_ROWS) * this.layers;
  }

  /** Has `prime` passed every row of this cell? */
  written(cell: Cell): boolean {
    const perLayer = ATLAS / PRIME_ROWS;
    const last = Math.floor((cell.y + CELLS[cell.size].h - 1) / PRIME_ROWS);
    return this.primed > cell.layer * perLayer + last;
  }

  /** The video memory of the texture's storage, bytes. */
  get bytes(): number {
    return ATLAS * ATLAS * 4 * this.layers;
  }

  /** The cells a size has in all (free or not). */
  capacity(size: number): number {
    return this.free[size].length + this.used[size];
  }

  /** A free cell for a drawing of this size, or null if its layers are full. */
  take(size: number): Cell | null {
    const cell = this.free[size].pop() ?? null;
    if (cell) this.used[size]++;
    return cell;
  }

  /** Is a cell of this size to be had without giving one up? */
  room(size: number): boolean {
    return this.free[size].length > 0;
  }

  give(cell: Cell): void {
    this.free[cell.size].push(cell);
    this.used[cell.size]--;
  }

  /**
   * Puts a drawing (premultiplied RGBA, w × h) into its cell; returns the
   * main thread's time, ms; or OVER (-1) if it does not fit the cell, or
   * WAIT (-2) while `prime` has not yet passed the cell (nothing is
   * written: the caller keeps the drawing and tries again).
   */
  upload(cell: Cell, pixels: ArrayBuffer, w: number, h: number): number {
    const t0 = performance.now();
    const gl = this.gl;
    const c = CELLS[cell.size];
    if (w > c.w || h > c.h || pixels.byteLength < w * h * 4) return OVER;
    if (!this.ok || !this.glTex || !this.written(cell)) return WAIT;
    this.renderer.state.bindTexture(gl.TEXTURE_2D_ARRAY, this.glTex);
    this.unpack();
    gl.texSubImage3D(
      gl.TEXTURE_2D_ARRAY,
      0,
      cell.x,
      cell.y,
      cell.layer,
      w,
      h,
      1,
      gl.RGBA,
      gl.UNSIGNED_BYTE,
      new Uint8Array(pixels, 0, w * h * 4),
    );
    return performance.now() - t0;
  }

  dispose(): void {
    if (this.glTex) this.gl.deleteTexture(this.glTex);
    this.glTex = null;
    this.ok = false;
    this.texture.dispose();
  }
}
