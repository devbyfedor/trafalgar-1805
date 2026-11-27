// What the GPU's side pays for the atlas's storage and its first writes, by
// the way they are asked: each operation followed by gl.getError(), which
// waits until the GPU process has done everything sent before it, so the
// time of "op + getError" is the op's own cost over there. A blank page, a
// WebGL2 context of its own. Session 59, a diagnosis only.
import { chromium } from "@playwright/test";

const browser = await chromium.launch({ channel: "chromium" });
const page = await (
  await browser.newContext({
    viewport: { width: 1280, height: 720 },
    deviceScaleFactor: 1.5,
  })
).newPage();
await page.goto(process.env.BASE ?? "http://127.0.0.1:4180/");
await page.waitForTimeout(3000);
const out = await page.evaluate(async () => {
  const canvas = document.createElement("canvas");
  canvas.width = 64;
  canvas.height = 64;
  const gl = canvas.getContext("webgl2");
  const S = 2048;
  const L = 6;
  const ROWS = 128;
  const rows = [];
  const zeros = new Uint8Array(S * ROWS * 4);
  const timed = (name, fn) => {
    gl.getError();
    const t0 = performance.now();
    fn();
    const t1 = performance.now();
    const err = gl.getError();
    const t2 = performance.now();
    rows.push(
      `${name}: call ${(t1 - t0).toFixed(2)} ms, then the GPU's side ${(t2 - t1).toFixed(2)} ms${err ? ` (error ${err})` : ""}`,
    );
  };
  const rest = () => new Promise((r) => setTimeout(r, 300));
  const strip = (layer, y) =>
    gl.texSubImage3D(
      gl.TEXTURE_2D_ARRAY,
      0,
      0,
      y,
      layer,
      S,
      ROWS,
      1,
      gl.RGBA,
      gl.UNSIGNED_BYTE,
      zeros,
    );
  // A: as the atlas does it now.
  for (let run = 0; run < 2; run++) {
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, tex);
    timed(`A${run} texStorage3D ${S}x${S}x${L}`, () =>
      gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 1, gl.RGBA8, S, S, L),
    );
    await rest();
    timed(`A${run} the first strip (layer 0)`, () => strip(0, 0));
    await rest();
    timed(`A${run} the second strip (layer 0)`, () => strip(0, ROWS));
    await rest();
    timed(`A${run} the first strip of layer 1`, () => strip(1, 0));
    await rest();
    timed(`A${run} the first strip of layer 5`, () => strip(5, 0));
    await rest();
    timed(`A${run} deleteTexture`, () => gl.deleteTexture(tex));
    await rest();
  }
  // B: six textures of one layer each (texStorage2D), a strip into each.
  {
    const texes = [];
    for (let i = 0; i < L; i++) {
      const tex = gl.createTexture();
      texes.push(tex);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      timed(`B texStorage2D ${S}x${S} (#${i})`, () =>
        gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, S, S),
      );
      await rest();
      timed(`B its first strip (#${i})`, () =>
        gl.texSubImage2D(
          gl.TEXTURE_2D,
          0,
          0,
          0,
          S,
          ROWS,
          gl.RGBA,
          gl.UNSIGNED_BYTE,
          zeros,
        ),
      );
      await rest();
      timed(`B its second strip (#${i})`, () =>
        gl.texSubImage2D(
          gl.TEXTURE_2D,
          0,
          0,
          ROWS,
          S,
          ROWS,
          gl.RGBA,
          gl.UNSIGNED_BYTE,
          zeros,
        ),
      );
      await rest();
    }
    for (const t of texes) gl.deleteTexture(t);
    await rest();
  }
  // C: the array's storage, then each layer cleared as a framebuffer's
  // attachment, then a strip.
  {
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, tex);
    timed("C texStorage3D", () =>
      gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 1, gl.RGBA8, S, S, L),
    );
    await rest();
    const fb = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    for (let i = 0; i < L; i++) {
      timed(`C layer ${i} attached and cleared`, () => {
        gl.framebufferTextureLayer(
          gl.FRAMEBUFFER,
          gl.COLOR_ATTACHMENT0,
          tex,
          0,
          i,
        );
        gl.clearBufferfv(gl.COLOR, 0, [0, 0, 0, 0]);
      });
      await rest();
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    timed("C the first strip (layer 0)", () => strip(0, 0));
    await rest();
    timed("C the first strip of layer 3", () => strip(3, 0));
    await rest();
    gl.deleteFramebuffer(fb);
    gl.deleteTexture(tex);
    await rest();
  }
  // D: the array by texImage3D with no pixels, then strips.
  {
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, tex);
    timed("D texImage3D, no pixels", () =>
      gl.texImage3D(
        gl.TEXTURE_2D_ARRAY,
        0,
        gl.RGBA8,
        S,
        S,
        L,
        0,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        null,
      ),
    );
    await rest();
    timed("D the first strip (layer 0)", () => strip(0, 0));
    await rest();
    timed("D the first strip of layer 1", () => strip(1, 0));
    await rest();
    gl.deleteTexture(tex);
    await rest();
  }
  // E: smaller arrays, to see how the first write's cost goes with the size.
  for (const layers of [1, 2, 3]) {
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, tex);
    timed(`E texStorage3D ${S}x${S}x${layers}`, () =>
      gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 1, gl.RGBA8, S, S, layers),
    );
    await rest();
    timed(`E its first strip (${layers} layers)`, () => strip(0, 0));
    await rest();
    gl.deleteTexture(tex);
    await rest();
  }
  const dbg = gl.getExtension("WEBGL_debug_renderer_info");
  rows.unshift(dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : "?");
  return rows;
});
console.log(out.join("\n"));
await browser.close();
