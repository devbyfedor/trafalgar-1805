// Scene 4's frames at screens of its scroll, each at rest on a held idle
// clock (as expects-steps.mjs takes them), for the eye: a beat's strip at a
// fine step, or single frames at the project's sizes. Development only.
//
//   node scripts/dev/expects-frames.mjs <out-dir> <screens>
//
// <screens>: a list "13.8,14.5,20.75" or a run "19.5:23.6:0.1" (from, to,
// step), or both, comma separated. BASE (http://127.0.0.1:3000); SIZES
// (laptop; of laptop, 1080, 1440, wide, comma separated); HOLD (the idle
// clock's second, 2; "none" lets it run, and TIMES="2,2.4,2.8" takes each
// screen at each of those seconds: a splash's life on the idle clock);
// NAME (a prefix for the files, "s"). ROUGH=<frames> times that many
// frames of each screen on the GPU and on the main thread with the chart's
// bench (rough, by day: never a measurement that counts) and writes
// rough-<size>.json; SHOTS=0 takes no pictures then.
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { chromium } from "@playwright/test";

const SIZES = {
  laptop: { width: 1280, height: 720, scale: 1.5, tag: "1280x720" },
  1080: { width: 1920, height: 1080, scale: 1, tag: "1920x1080" },
  1440: { width: 2560, height: 1440, scale: 1, tag: "2560x1440" },
  wide: { width: 3440, height: 1440, scale: 1, tag: "3440x1440" },
};
const base = process.env.BASE ?? "http://127.0.0.1:3000";
const [outDir, screensArg] = process.argv.slice(2);
if (!outDir || !screensArg) {
  console.log("usage: node scripts/dev/expects-frames.mjs <out-dir> <screens>");
  process.exit(1);
}
const screens = [];
for (const part of screensArg.split(",")) {
  const run = part.split(":").map(Number);
  if (run.length === 3)
    for (let s = run[0]; s <= run[1] + 1e-9; s += run[2])
      screens.push(Number(s.toFixed(4)));
  else screens.push(Number(part));
}
const sizes = (process.env.SIZES ?? "laptop").split(",");
const hold = process.env.HOLD ?? "2";
const times = process.env.TIMES
  ? process.env.TIMES.split(",").map(Number)
  : [hold === "none" ? null : Number(hold)];
const rough = Number(process.env.ROUGH ?? 0);
const shots = process.env.SHOTS !== "0";
const name = process.env.NAME ?? "s";
await mkdir(outDir, { recursive: true });
const browser = await chromium.launch({ channel: "chromium" });
let failed = 0;
try {
  for (const key of sizes) {
    const size = SIZES[key];
    if (!size) throw new Error(`no size "${key}"`);
    const page = await (
      await browser.newContext({
        viewport: { width: size.width, height: size.height },
        deviceScaleFactor: size.scale,
      })
    ).newPage();
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto(`${base}/?quality=0`);
    await page.waitForFunction(
      () =>
        window.__road?.ready === true &&
        window.__fleets?.ready === true &&
        !!window.__expects,
      null,
      { timeout: 240_000 },
    );
    const html = await (await fetch(`${base}/`)).text();
    const buildId =
      html.match(/\\?"b\\?":\\?"([A-Za-z0-9_-]{6,64})\\?"/)?.[1] ?? "dev";
    const gpu = await page.evaluate(() => {
      const gl = document.createElement("canvas").getContext("webgl2");
      const ext = gl?.getExtension("WEBGL_debug_renderer_info");
      return ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : "?";
    });
    console.log(
      `build ${buildId} at ${base}; ${size.tag} at ${size.scale}; ${gpu}`,
    );
    await page.evaluate((t) => window.__expects.hold(t), times[0]);
    await page.evaluate(() => window.__expects.load());
    for (let k = 0; k < 2400; k++) {
      const ok = await page.evaluate(() => !!window.__expects.stats());
      if (ok) break;
      await page.waitForTimeout(100);
    }
    const settle = async (first) => {
      await page.waitForTimeout(first ? 1300 : 700);
      let calm = 0;
      for (let k = 0; k < 400 && calm < 8; k++) {
        await page.waitForTimeout(50);
        const busy = await page.evaluate(
          () => window.__expects.state().drawing,
        );
        calm = busy ? 0 : calm + 1;
      }
      await page.waitForTimeout(250);
    };
    const rows = [];
    let first = true;
    for (const s of screens) {
      const y = await page.evaluate((x) => window.__expects.scrollFor(x), s);
      await page.evaluate((to) => {
        if (window.__lenis)
          window.__lenis.scrollTo(to, { immediate: true, force: true });
        else window.scrollTo(0, to);
      }, y);
      await settle(first);
      first = false;
      const state = await page.evaluate(() => window.__expects.state());
      const m = 11 * 60 + 40 + state.minute;
      const clock = `${Math.floor(m / 60)}.${String(Math.floor(m % 60)).padStart(2, "0")}.${String(Math.floor((m * 60) % 60)).padStart(2, "0")}`;
      const tag = `${name}${s.toFixed(2).replace(".", "_")}`;
      if (shots)
        for (const t of times) {
          if (times.length > 1) {
            await page.evaluate((x) => window.__expects.hold(x), t);
            await page.waitForTimeout(200);
          }
          const file =
            times.length > 1
              ? `${tag}-t${String(t).replace(".", "_")}-${size.tag}.png`
              : `${tag}-${size.tag}.png`;
          await page.screenshot({ path: path.join(outDir, file) });
        }
      let line = `${s.toFixed(2)}  ${clock}`;
      if (rough > 0) {
        const r = await page.evaluate((n) => window.__expects.rough(n), rough);
        const stats = await page.evaluate(() => {
          const x = window.__expects.stats();
          return x ? { calls: x.calls, triangles: x.triangles } : null;
        });
        if (r?.gpu.length) {
          const g = [...r.gpu].sort((a, b) => a - b);
          const c = [...r.cpu].sort((a, b) => a - b);
          const at = (a, q) =>
            a[Math.min(a.length - 1, Math.floor(a.length * q))];
          const row = {
            screen: s,
            clock,
            gpuMedian: at(g, 0.5),
            gpuP95: at(g, 0.95),
            gpuMax: g[g.length - 1],
            cpuMedian: at(c, 0.5),
            frames: g.length,
            ...stats,
          };
          rows.push(row);
          line += `  GPU median ${row.gpuMedian.toFixed(1)} p95 ${row.gpuP95.toFixed(1)} max ${row.gpuMax.toFixed(1)} ms; main thread ${row.cpuMedian.toFixed(1)} ms; ${stats?.calls} calls, ${stats?.triangles} triangles`;
        } else line += "  no GPU timing";
      }
      console.log(line);
    }
    if (rough > 0) {
      const worst = rows.reduce((a, r) => Math.max(a, r.gpuMedian), 0);
      console.log(
        `${size.tag}: the worst median ${worst.toFixed(1)} ms over ${rows.length} screens (rough)`,
      );
      await writeFile(
        path.join(outDir, `rough-${size.tag}.json`),
        JSON.stringify(
          { build: buildId, base, gpu, size: size.tag, rows },
          null,
          1,
        ),
      );
    }
    if (errors.length) {
      failed++;
      console.log(`page errors: ${errors.join(" | ")}`);
    }
    await page.context().close();
  }
} finally {
  await browser.close();
}
process.exit(failed ? 1 : 0);
