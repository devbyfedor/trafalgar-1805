// Screenshots of the England-expects lab (/lab/expects/, scene 4's look,
// A2) at the project's four sizes (development only; not `npm run
// screenshots`, which would overwrite scene 1's approved frames).
//
//   node scripts/dev/expects-shots.mjs <out-dir> [name ...]
//
// Needs a server with the lab pages: `npm run dev` (the default base,
// http://127.0.0.1:3000) or a labs build served on another port with
// BASE=http://127.0.0.1:<port>. SIZES=laptop,1080,1440,wide (default: all
// four) chooses the sizes; SET=look (default) the named set below, or
// QUERY="at=12.55&frame=end" one address under the name "shot". Each shot
// holds the idle clock (time=12 unless the query has its own), waits for
// the lab to be ready and prints its figures: draw calls, triangles, the
// GPU's memory, a rough frame time (rough: not a measurement that counts).
// FINISH=1 waits for the GPU inside each frame's timed span (a rough
// whole-frame time).
// ROUGH=1 times 120 frames of each shot on the GPU and on the main thread
// with the chart's bench (rough: by day, never a measurement that counts).
// ADD="&smoke=none" is added to every address (to weigh a part's cost).
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { chromium } from "@playwright/test";

const SIZES = {
  laptop: { width: 1280, height: 720, scale: 1.5, tag: "1280x720" },
  1080: { width: 1920, height: 1080, scale: 1, tag: "1920x1080" },
  1440: { width: 2560, height: 1440, scale: 1, tag: "2560x1440" },
  wide: { width: 3440, height: 1440, scale: 1, tag: "3440x1440" },
};

const SETS = {
  // A2 part 2a: the scene's frames at the chronology's minutes, depth 2 (the
  // owner's), the side view 28° before her beam (his decision 1).
  look: {
    "side-1200-low": "at=12.00&frame=side&eye=low",
    "side-1200-high": "at=12.00&frame=side&eye=high",
    "close-side-1200": "at=12.00&frame=side&eye=low&dist=75",
    "quarter-1145-low": "at=11.45&frame=quarter&eye=low&dist=150",
    "quarter-1202-high": "at=12.02&frame=quarter&eye=high&dist=120",
    "quarter-1207-low": "at=12.07&frame=quarter&eye=low&dist=120",
    "quarter-1220-low": "at=12.20&frame=quarter&eye=low",
    "close-quarter-1200-high": "at=12.00&frame=quarter&eye=high&dist=95",
    "quarter-1230-high": "at=12.30&frame=quarter&eye=high",
    "quarter-1245-low": "at=12.45&frame=quarter&eye=low",
    "sovereign-1215-low": "at=12.15&frame=sovereign&eye=low",
    "sovereign-1220-high": "at=12.20&frame=sovereign&eye=high",
    "side-1240-low": "at=12.40&frame=side&eye=low",
    "bow-1250-low": "at=12.50&frame=bow&eye=low",
    "end-1255-low": "at=12.55&frame=end&eye=low",
    // A2 part 2b: the fire's samples (the smoke, the shot's splashes, her
    // damage), each at its own minute; the frames above show it too from
    // 12.05 on.
    "fire-1220-shot-short": "at=12.20.14&frame=side&eye=low",
    "fire-1220-sovereign-breaks": "at=12.20.30&frame=sovereign&eye=low",
    "fire-1221-shot-alongside": "at=12.21.04.0&frame=side&eye=low",
    "fire-1224-hole-high": "at=12.24&frame=quarter&dist=95&eye=high",
    "fire-1230-broadsides-high": "at=12.30.06&frame=side&eye=high",
    "fire-1234-studding-sail": "at=12.34.25&frame=side&eye=low",
    "fire-1242-topmast-falls": "at=12.42.02&frame=side&dist=110&eye=low",
    "fire-1243-her-gun-larboard":
      "at=12.43.00.2&frame=side&bearing=-50&dist=70&eye=low",
    "fire-1246-her-guns-beyond": "at=12.46.30&frame=side&eye=low",
    "fire-1250-line-smoke": "at=12.50&frame=quarter&eye=low",
    "fire-1251-broadside-near":
      "at=12.51.34&frame=side&bearing=125&dist=280&eye=low",
    // A2 part 2c: the owner's remarks on the fire, each with a frame of its
    // own (the smoke beside the sky's clouds; a splash near as it falls; a
    // ricochet's row; the holes in her sails; her gun's billow three seconds
    // on, and lying on the water a minute on).
    "fire-1221-splash-near": "at=12.21.04.4&frame=side&eye=low&dist=75",
    "fire-1226-ricochet":
      "at=12.26.10.9&frame=side&bearing=-90&dist=180&eye=high",
    "fire-1241-holes-bow": "at=12.41&frame=bow&eye=low&dist=90",
    "fire-1241-holes-high": "at=12.41&frame=side&eye=high&dist=60",
    "fire-1243-her-gun-billow":
      "at=12.43.03&frame=side&bearing=-50&dist=70&eye=low",
    "fire-1244-her-gun-smoke-lies":
      "at=12.44&frame=side&bearing=-50&dist=70&eye=low",
    "fire-1252-smoke-and-clouds":
      "at=12.52&frame=side&bearing=-140&dist=180&eye=low",
    // A2 part 3: the quarterdeck's close-up at 12.47 (the shot through the
    // bitts, half a second on), in its two treatments: close with the people
    // built and lit, and wider with the people drawn flat; the two crossed;
    // the walk two seconds before; the wheel whole and the marines in their
    // ranks at 12.41.
    "deck-1247-close-built": "at=12.47.03&frame=deck&people=built",
    "deck-1247-wide-flat": "at=12.47.03&frame=deck-wide&people=flat",
    "deck-1247-close-flat": "at=12.47.03&frame=deck&people=flat",
    "deck-1247-wide-built": "at=12.47.03&frame=deck-wide&people=built",
    "deck-1246-walking-close-built": "at=12.46.58&frame=deck&people=built",
    "deck-1241-wheel-whole-wide-flat": "at=12.41&frame=deck-wide&people=flat",
    "compare-scene-1": "view=compare&depth=2",
  },
};

const out = process.argv[2];
if (!out) {
  console.error(
    "usage: node scripts/dev/expects-shots.mjs <out-dir> [name ...]",
  );
  process.exit(2);
}
const base = process.env.BASE ?? "http://127.0.0.1:3000";
const sizes = (process.env.SIZES ?? "laptop,1080,1440,wide")
  .split(",")
  .map((s) => s.trim())
  .filter((s) => s in SIZES);
const set = process.env.QUERY
  ? { shot: process.env.QUERY }
  : (SETS[process.env.SET ?? "look"] ?? SETS.look);
const only = process.argv.slice(3);
const names = only.length ? only.filter((n) => n in set) : Object.keys(set);
const panel =
  (process.env.PANEL === "on" ? "" : "&panel=off") +
  (process.env.FINISH === "1" ? "&finish=1" : "");

await mkdir(out, { recursive: true });
// The whole Chromium in its new headless mode, as the project's measuring
// scripts launch it (pass-measure.mjs): it draws on the machine's own
// graphics card, where the headless shell draws in software.
const browser = await chromium.launch({ channel: "chromium" });
const figures = [];
let failed = 0;
try {
  for (const key of sizes) {
    const size = SIZES[key];
    const context = await browser.newContext({
      viewport: { width: size.width, height: size.height },
      deviceScaleFactor: size.scale,
    });
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", (e) => errors.push(String(e)));
    page.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });
    for (const name of names) {
      const query = set[name] + (process.env.ADD ?? "");
      const held = /(^|&)time=/.test(query) ? "" : "&time=12";
      const url = `${base}/lab/expects/?${query}${held}${panel}`;
      errors.length = 0;
      await page.goto(url, { waitUntil: "load" });
      await page.waitForFunction(() => window.__expectsLab?.ready === true, {
        timeout: 120000,
      });
      // A second of frames, so the rough frame time has something in it.
      await page.waitForTimeout(1200);
      const got = await page.evaluate(() => ({
        error: window.__expectsLab?.error ?? null,
        stats: window.__expectsLab?.stats?.() ?? null,
        frames: window.__expectsLab?.frames?.() ?? null,
        gpu: window.__expectsLab?.gpu?.() ?? null,
      }));
      if (process.env.ROUGH === "1") {
        const r = await page.evaluate(() => window.__expectsLab.rough(120));
        const q = (a, p) => {
          const s = [...a].sort((x, y) => x - y);
          return s.length
            ? s[Math.min(s.length - 1, Math.floor(p * s.length))]
            : Number.NaN;
        };
        got.rough = {
          gpuMedian: q(r.gpu, 0.5),
          gpuP95: q(r.gpu, 0.95),
          cpuMedian: q(r.cpu, 0.5),
          cpuP95: q(r.cpu, 0.95),
          frames: r.cpu.length,
          gpuFrames: r.gpu.length,
        };
      }
      const file = path.join(out, `${name}-${size.tag}.png`);
      await page.screenshot({ path: file });
      const s = got.stats;
      const line = s
        ? `${s.calls} calls, ${s.triangles} triangles, GPU ${(s.bytes.total / 1048576).toFixed(1)} MB, frame ${got.frames ? got.frames.mean.toFixed(2) : "?"} ms mean / ${got.frames ? got.frames.max.toFixed(1) : "?"} ms worst (rough)`
        : "no figures";
      console.log(`${name} ${size.tag}: ${line}`);
      if (figures.length === 0) console.log(`  drawn by: ${got.gpu}`);
      if (s?.near?.ids?.length)
        console.log(
          `  near, as geometry: ${s.near.ids.join(", ")}, ${s.near.stats.triangles} triangles; the sun's maps: ${s.shadowMaps.join(", ")}`,
        );
      if (s?.far)
        console.log(
          `  the far ships: ${s.far.drawings} drawings, ${s.far.width} x ${s.far.height} px, ${s.far.ms.toFixed(1)} ms in the worker in all, the longest ${s.far.msMax.toFixed(1)} (rough)`,
        );
      if (got.rough)
        console.log(
          `  rough, ${got.rough.frames} frames: GPU ${got.rough.gpuMedian.toFixed(2)} ms median, ${got.rough.gpuP95.toFixed(2)} p95 (${got.rough.gpuFrames} timed); main thread ${got.rough.cpuMedian.toFixed(2)} ms median, ${got.rough.cpuP95.toFixed(2)} p95`,
        );
      if (got.error || errors.length) {
        failed++;
        console.log(
          `  ERRORS: ${[got.error, ...errors].filter(Boolean).join(" | ")}`,
        );
      }
      figures.push({ name, size: size.tag, url, ...got, errors: [...errors] });
    }
    await context.close();
  }
} finally {
  await browser.close();
}
await writeFile(
  path.join(out, "figures.json"),
  `${JSON.stringify(figures, null, 1)}\n`,
);
process.exit(failed ? 1 : 0);
