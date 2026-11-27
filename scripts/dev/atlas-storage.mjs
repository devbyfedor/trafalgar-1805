// The atlas's storage two ways, each three times, in turn: A, texStorage3D
// (as now); D, texImage3D with no pixels. After each: the first strip, the
// second, a strip into every other layer, then a draw that samples the
// texture, a second draw, and the delete. Each op + gl.getError(): the time
// the GPU's side needs for it. Session 59, a diagnosis only.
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
  canvas.width = 256;
  canvas.height = 256;
  const gl = canvas.getContext("webgl2");
  const S = 2048;
  const L = 6;
  const ROWS = 128;
  const rows = [];
  const zeros = new Uint8Array(S * ROWS * 4);
  const ones = new Uint8Array(S * ROWS * 4).fill(200);
  const sh = (type, src) => {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    return s;
  };
  const prog = gl.createProgram();
  gl.attachShader(
    prog,
    sh(
      gl.VERTEX_SHADER,
      `#version 300 es
      void main(){ vec2 p = vec2(float((gl_VertexID<<1)&2), float(gl_VertexID&2)); gl_Position = vec4(p*2.0-1.0,0.0,1.0); }`,
    ),
  );
  gl.attachShader(
    prog,
    sh(
      gl.FRAGMENT_SHADER,
      `#version 300 es
      precision highp float; precision highp sampler2DArray;
      uniform sampler2DArray t; out vec4 o;
      void main(){ vec4 c = vec4(0.0); for (int i=0;i<6;i++) c += texture(t, vec3(gl_FragCoord.xy/256.0, float(i))); o = c/6.0; }`,
    ),
  );
  gl.linkProgram(prog);
  gl.useProgram(prog);
  // (The program's first draw is paid before the timings, on a small texture.)
  {
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, tex);
    gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 1, gl.RGBA8, 4, 4, 6);
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.getError();
    gl.deleteTexture(tex);
  }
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
    return t2 - t1;
  };
  const rest = () => new Promise((r) => setTimeout(r, 250));
  const strip = (layer, y, data = zeros) =>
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
      data,
    );
  const px = new Uint8Array(4);
  for (let run = 0; run < 3; run++) {
    for (const way of ["A texStorage3D", "D texImage3D, no pixels"]) {
      const tag = `${way.slice(0, 1)}${run}`;
      const tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D_ARRAY, tex);
      let sum = 0;
      sum += timed(`${tag} ${way}`, () => {
        if (way.startsWith("A"))
          gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 1, gl.RGBA8, S, S, L);
        else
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
          );
        gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(
          gl.TEXTURE_2D_ARRAY,
          gl.TEXTURE_WRAP_S,
          gl.CLAMP_TO_EDGE,
        );
        gl.texParameteri(
          gl.TEXTURE_2D_ARRAY,
          gl.TEXTURE_WRAP_T,
          gl.CLAMP_TO_EDGE,
        );
      });
      await rest();
      sum += timed(`${tag} the first strip (layer 0)`, () => strip(0, 0, ones));
      await rest();
      sum += timed(`${tag} the second strip (layer 0)`, () => strip(0, ROWS));
      await rest();
      for (let l = 1; l < L; l++) {
        sum += timed(`${tag} the first strip of layer ${l}`, () => strip(l, 0));
        await rest();
      }
      sum += timed(`${tag} the first draw that samples it`, () =>
        gl.drawArrays(gl.TRIANGLES, 0, 3),
      );
      await rest();
      sum += timed(`${tag} the second draw`, () =>
        gl.drawArrays(gl.TRIANGLES, 0, 3),
      );
      gl.readPixels(8, 250, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
      const top = [...px];
      gl.readPixels(8, 100, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
      rows.push(
        `${tag} what it samples: in the first strip's rows ${top.join(",")} (200/6 = 33 a channel is right), below them ${[...px].join(",")} (0 is right)`,
      );
      await rest();
      timed(`${tag} deleteTexture`, () => gl.deleteTexture(tex));
      rows.push(`${tag} IN ALL, without the delete: ${sum.toFixed(1)} ms`);
      await rest();
    }
  }
  return rows;
});
console.log(out.join("\n"));
await browser.close();
