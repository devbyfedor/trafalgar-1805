import { chartContext } from "@/components/chart/engine/context";

/**
 * Scene 4's own WebGL context, made by the page as it starts, not when the
 * stage is (session 103; docs/decisions.md, "Scene 4: session 103"). What
 * waits on the GPU's process and can't be sliced is done here, before
 * anyone scrolls, so that under the reader's scroll in scene 3 the stage's
 * renderer starts without a wait:
 *
 * - the canvas is given the size the stage will draw at, then the context
 *   is made as the chart's is (`chartContext`: the attributes three asks
 *   for with the stage's options, `stage.ts`; its extensions turned on, its
 *   precisions asked for). Made later it was a step of some 45 ms; sized
 *   after it was made, its multisampled buffer was made anew (8 to 17 ms);
 * - the parameters the renderer asks the GPU's process for are asked now
 *   and answered from here after: the default framebuffer's samples, the
 *   version, the scissor's box and the viewport as the renderer starts
 *   (three r186, `WebGLCapabilities`, `WebGLState`), the greatest
 *   anisotropy as the stage is made. Each was a round trip that waited for
 *   the GPU's process to finish what it was at: 3 to 47 ms in all under a
 *   scroll, a long task in one run of three. The version and the
 *   anisotropy are the context's own for good; the other three are its
 *   state as it is made, which nothing changes before the renderer starts,
 *   and each of those answers is given once.
 *
 * The renderer's own `getContext` on the canvas is given this very
 * context. Null where WebGL 2 isn't to be had. No imports but the chart's
 * context (which has none), so the page uses it without loading the
 * stage's chunk.
 */
export function expectsContext(
  canvas: HTMLCanvasElement,
  cssWidth: number,
  cssHeight: number,
  dpr: number,
): WebGL2RenderingContext | null {
  // As three's own sizing lays the canvas (`ExpectsStage.resize`).
  canvas.width = Math.floor(cssWidth * dpr);
  canvas.height = Math.floor(cssHeight * dpr);
  const gl = chartContext(canvas);
  if (!gl) return null;
  const ask = gl.getParameter.bind(gl);
  const known = new Map<GLenum, unknown>();
  const learn = (name: GLenum) => {
    const value = ask(name);
    // (Null from a context already lost: the renderer asks for itself.)
    if (value !== null) known.set(name, value);
  };
  const once: GLenum[] = [gl.SAMPLES, gl.SCISSOR_BOX, gl.VIEWPORT];
  learn(gl.VERSION);
  for (const name of once) learn(name);
  const anisotropic = gl.getExtension("EXT_texture_filter_anisotropic");
  if (anisotropic) learn(anisotropic.MAX_TEXTURE_MAX_ANISOTROPY_EXT);
  gl.getParameter = (name: GLenum) => {
    if (!known.has(name)) return ask(name);
    const value = known.get(name);
    if (once.includes(name)) known.delete(name);
    return value;
  };
  return gl;
}
