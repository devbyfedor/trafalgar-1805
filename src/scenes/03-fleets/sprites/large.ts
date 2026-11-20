import { ExternalTexture, type WebGLRenderer } from "three";

/**
 * The large drawing (docs/scene-03-sea-and-close-ups-brief.md, `<concept>`:
 * "a separate, larger drawing of the forepart, prepared just before the
 * shot and released after it"; docs/decisions.md, "Scene 3, A4 part 3",
 * "The large drawing"): one ship's own drawing at the size the closest
 * frame of a close view shows her, a texel a device pixel, cut to what that
 * frame shows of her. The atlas's largest cell is 432 device px for the
 * main truck (`cells.ts`); a close-up shows her at six times that, and a
 * fly-to on a screen larger than 1920 × 1080 device px at more than once.
 *
 * It is a texture of its own, of exactly the cut's size, with its mip
 * levels (the camera glides in to the closest frame, and on the way the
 * drawing is shown smaller than it was drawn). Its storage is asked for
 * when the painter's answer lands, written a strip of rows a frame within
 * the layer's upload slice, its mip levels made once the last strip is up,
 * and deleted when the layer lets it go (`ShipSprites.wantLarge`).
 */

/** The rows written a call (a megabyte or two: under a millisecond of the main thread). */
const STRIP_ROWS = 128;

export class LargeTexture {
  readonly texture: ExternalTexture;
  private readonly gl: WebGL2RenderingContext;
  private glTex: WebGLTexture | null = null;
  private pixels: Uint8Array | null = null;
  private rows = 0;
  /** The texture's size, texels; the anchor in it; canvas px a metre. */
  w = 0;
  h = 0;
  ox = 0;
  oy = 0;
  k = 0;
  /** Written whole, its mip levels made: it may be shown. */
  ready = false;
  /** Every strip written: the next step makes the mip levels. */
  get written(): boolean {
    return this.rows >= this.h;
  }
  /** The main thread's time in its making so far, ms, and the longest call's; of them, the asking for the storage and the making of the mip levels. */
  uploadMs = 0;
  maxMs = 0;
  storageMs = 0;
  mipMs = 0;

  /** The most a side may be, texels. */
  readonly maxSize: number;

  constructor(private readonly renderer: WebGLRenderer) {
    this.gl = renderer.getContext() as WebGL2RenderingContext;
    this.texture = new ExternalTexture(null);
    this.maxSize =
      (this.gl.getParameter(this.gl.MAX_TEXTURE_SIZE) as number) || 4096;
  }

  /** The video memory of the storage with its mip levels, bytes (0 with none). */
  get bytes(): number {
    return this.glTex ? Math.ceil((this.w * this.h * 4 * 4) / 3) : 0;
  }

  /** Has it a drawing, written or being written? */
  get held(): boolean {
    return this.glTex !== null;
  }

  /**
   * Takes a painter's answer (premultiplied RGBA, w × h, rows top down) and
   * asks for the storage; false if the GL refused it (then nothing is held).
   */
  begin(
    pixels: ArrayBuffer,
    w: number,
    h: number,
    ox: number,
    oy: number,
    k: number,
  ): boolean {
    this.release();
    const gl = this.gl;
    if (w < 1 || h < 1 || pixels.byteLength < w * h * 4) return false;
    const t0 = performance.now();
    const tex = gl.createTexture();
    if (!tex) return false;
    this.renderer.state.bindTexture(gl.TEXTURE_2D, tex);
    const levels = Math.floor(Math.log2(Math.max(w, h))) + 1;
    // (The GL is not asked whether it gave the storage, as the atlas asks
    // at its making: `getError` waits for the GPU's side to catch up, 2 to
    // 12 ms of the main thread in a reader's frame here. This storage is a
    // sixth of the atlas's, asked for after the atlas was had.)
    gl.texStorage2D(gl.TEXTURE_2D, levels, gl.RGBA8, w, h);
    gl.texParameteri(
      gl.TEXTURE_2D,
      gl.TEXTURE_MIN_FILTER,
      gl.LINEAR_MIPMAP_LINEAR,
    );
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    this.glTex = tex;
    this.texture.sourceTexture = tex;
    this.pixels = new Uint8Array(pixels, 0, w * h * 4);
    this.rows = 0;
    this.w = w;
    this.h = h;
    this.ox = ox;
    this.oy = oy;
    this.k = k;
    this.ready = false;
    this.uploadMs = 0;
    this.maxMs = 0;
    this.mipMs = 0;
    this.storageMs = this.spent(t0);
    return true;
  }

  private spent(t0: number): number {
    const ms = performance.now() - t0;
    this.uploadMs += ms;
    this.maxMs = Math.max(this.maxMs, ms);
    return ms;
  }

  /**
   * Writes the next strips for at most `budgetMs` (one at the least); the
   * mip levels in a call of their own after the last. True once ready.
   */
  step(budgetMs: number): boolean {
    const gl = this.gl;
    if (this.ready || !this.glTex || !this.pixels) return this.ready;
    const t0 = performance.now();
    const state = this.renderer.state;
    state.bindTexture(gl.TEXTURE_2D, this.glTex);
    if (this.rows >= this.h) {
      gl.generateMipmap(gl.TEXTURE_2D);
      this.pixels = null;
      this.ready = true;
      this.mipMs = this.spent(t0);
      return true;
    }
    // As the atlas reads its pixels (`atlas.ts`, `unpack`): through three's
    // own state, as they are.
    state.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    state.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    state.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
    do {
      const n = Math.min(STRIP_ROWS, this.h - this.rows);
      gl.texSubImage2D(
        gl.TEXTURE_2D,
        0,
        0,
        this.rows,
        this.w,
        n,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        this.pixels.subarray(
          this.rows * this.w * 4,
          (this.rows + n) * this.w * 4,
        ),
      );
      this.rows += n;
    } while (this.rows < this.h && performance.now() - t0 < budgetMs);
    this.spent(t0);
    return false;
  }

  /**
   * The first write of this kind in a page costs the main thread some 13 ms
   * once (seen on the production build: the first large drawing's first
   * strip; none after it under 1.1 ms): made here instead, on a storage of
   * one strip written with nothing and let go, while the layers are made
   * and the reader is still in scene 2. Returns the main thread's ms.
   */
  warm(): number {
    const t0 = performance.now();
    const w = 2048;
    if (
      this.held ||
      !this.begin(new ArrayBuffer(w * STRIP_ROWS * 4), w, STRIP_ROWS, 0, 0, 1)
    )
      return 0;
    this.step(0);
    this.step(0);
    this.release();
    return performance.now() - t0;
  }

  /** Lets the drawing go: its storage deleted. */
  release(): void {
    if (this.glTex) this.gl.deleteTexture(this.glTex);
    this.glTex = null;
    this.texture.sourceTexture = null;
    this.pixels = null;
    this.ready = false;
    this.rows = 0;
    this.w = 0;
    this.h = 0;
  }

  /** After a lost context: what it held went with the context. */
  forget(): void {
    this.glTex = null;
    this.texture.sourceTexture = null;
    this.pixels = null;
    this.ready = false;
    this.rows = 0;
    this.w = 0;
    this.h = 0;
  }

  dispose(): void {
    this.release();
    this.texture.dispose();
  }
}
