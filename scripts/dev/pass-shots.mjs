// Frames of the fleet pass lab (/lab/fleet-pass/, A3 part 1's test flight)
// at points of the flight, each once its drawings have settled, at the
// laptop's size (1280×720 at 1.5); prints for each the ships in the frame,
// how many show as drawings and as glyphs, and their own heights (CSS px).
// Development only; not `npm run screenshots`.
//   node scripts/dev/pass-shots.mjs <out-dir> [p ...]
// BASE (http://127.0.0.1:3000), W, H, S, QUALITY (0), FLY (a ship's id: a
// frame at the fly-to's end), JSON (a file for the numbers). The drawings
// are shown at rest (`__pass.rest`: each frame by its view alone, whatever
// the way there; review 1.6); REST=0 for the live scene's frames, which
// keep the depression's step they came with. QUERY: more of the page's
// query ("&nosea": the frames without the engraved sea, to hold the ships'
// drawings against a build from before it).
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { chromium } from "@playwright/test";

const base = process.env.BASE ?? "http://127.0.0.1:3000";
const [outDir, ...ps] = process.argv.slice(2);
if (!outDir) {
  console.log("usage: node scripts/dev/pass-shots.mjs <out-dir> [p ...]");
  process.exit(1);
}
const W = Number(process.env.W ?? 1280);
const H = Number(process.env.H ?? 720);
const S = Number(process.env.S ?? 1.5);
const points = (
  ps.length
    ? ps
    : ["0", "0.1", "0.2", "0.3", "0.4", "0.5", "0.65", "0.75", "0.85", "0.95"]
).map(Number);
await mkdir(outDir, { recursive: true });
const browser = await chromium.launch({ channel: "chromium" });
const page = await (
  await browser.newContext({
    viewport: { width: W, height: H },
    deviceScaleFactor: S,
  })
).newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
page.on("console", (m) => {
  if (m.type() === "error") errors.push(m.text());
});
await page.goto(
  `${base}/lab/fleet-pass/?quality=${process.env.QUALITY ?? 0}${process.env.QUERY ?? ""}`,
);
await page.waitForFunction(() => window.__pass?.ready === true, null, {
  timeout: 180_000,
});
const gpu = await page.evaluate(() => {
  const gl = document.querySelector("canvas")?.getContext("webgl2");
  const ext = gl?.getExtension("WEBGL_debug_renderer_info");
  return ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : "?";
});
console.log(`renderer: ${gpu}`);
const atRest = process.env.REST !== "0";
await page.evaluate((on) => window.__pass.rest?.(on), atRest);
console.log(atRest ? "the drawings at rest" : "the drawings live (REST=0)");
const rows = [];
const settle = async () => {
  let calm = 0;
  for (let k = 0; k < 400 && calm < 20; k++) {
    await page.waitForTimeout(50);
    const s = await page.evaluate(() => window.__pass.sprites);
    calm = s && s.queued === 0 && s.inFlight === 0 ? calm + 1 : 0;
  }
  await page.waitForTimeout(600);
};
const census = () =>
  page.evaluate((dpr) => {
    const r = window.__pass.record(true, 2);
    void r;
    return new Promise((done) =>
      requestAnimationFrame(() =>
        requestAnimationFrame(() => {
          const rec = window.__pass.record(false);
          const { stride, head, ship, data } = rec;
          const o = (rec.frames - 1) * stride;
          let inFrame = 0;
          let drawn = 0;
          let glyphs = 0;
          let yielded = 0;
          const own = [];
          const drawnPx = [];
          for (let i = 0; i < (stride - head) / ship; i++) {
            const b = o + head + i * ship;
            if (!data[b + 8]) continue;
            inFrame++;
            if (data[b + 1] > 0.5) {
              drawn++;
              drawnPx.push(data[b + 4] / dpr);
            } else if (data[b] > 0.5) glyphs++;
            else if (data[b + 9] < 0.5) yielded++;
            own.push(data[b + 7] / dpr);
          }
          own.sort((a, b) => a - b);
          drawnPx.sort((a, b) => a - b);
          done({
            inFrame,
            drawn,
            glyphs,
            yielded,
            own,
            drawnPx,
            sprites: window.__pass.sprites,
            gpuMB: window.__pass.stats.gpuMB,
            p: window.__pass.progress(),
          });
        }),
      ),
    );
  }, S);
const fmt = (a) =>
  a.length ? `${a[0].toFixed(0)}-${a[a.length - 1].toFixed(0)}` : "-";
for (const p of points) {
  await page.evaluate((q) => window.__pass.jump(q), p);
  await settle();
  const c = await census();
  const file = path.join(outDir, `pass-${p.toFixed(3)}.png`);
  await page.screenshot({ path: file });
  rows.push({
    p,
    ...c,
    own: undefined,
    drawnPx: undefined,
    ownRange: fmt(c.own),
    drawnRange: fmt(c.drawnPx),
  });
  console.log(
    `p ${p.toFixed(3)}: ${c.inFrame} in the frame, ${c.drawn} drawn (truck ${fmt(c.drawnPx)} CSS px), ${c.glyphs} glyphs, ${c.yielded} yielded by the layout; own trucks ${fmt(c.own)} CSS px; sprites ${c.sprites.ready} ready, cells ${c.sprites.cellsUsed.join("/")}, drawn ${c.sprites.drawn} in ${c.sprites.workMs.toFixed(0)} ms -> ${file}`,
  );
}
if (process.env.FLY) {
  const r = await page.evaluate(
    (id) => window.__pass.flyTo(id),
    process.env.FLY,
  );
  await page.waitForTimeout(400);
  const file = path.join(outDir, `fly-${process.env.FLY}.png`);
  await page.screenshot({ path: file });
  console.log(`fly to ${process.env.FLY}: ${JSON.stringify(r)} -> ${file}`);
  rows.push({ fly: process.env.FLY, ...r });
}
if (process.env.JSON)
  await writeFile(process.env.JSON, JSON.stringify(rows, null, 1));
if (errors.length)
  console.log(`page errors:\n  ${errors.slice(0, 10).join("\n  ")}`);
await browser.close();
