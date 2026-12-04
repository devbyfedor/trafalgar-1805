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
// QUERY="frame=beam&depth=2" one address under the name "shot". Each shot
// holds the idle clock (time=12 unless the query has its own), waits for
// the lab to be ready and prints its figures: draw calls, triangles, the
// GPU's memory, a rough frame time (rough: not a measurement that counts).
// SET=ways: the ways of painting on one Victory; BENCH=1 with it adds the
// worker's time for her drawing from twelve bearings. FINISH=1 waits for
// the GPU inside each frame's timed span (a rough whole-frame time).
// ROUGH=1 times 120 frames of each shot on the GPU and on the main thread
// with the chart's bench (rough: by day, never a measurement that counts).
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
  look: {
    "beam-low-rich": "frame=beam&eye=low&depth=2",
    "beam-low-flat": "frame=beam&eye=low&depth=1",
    "beam-high-rich": "frame=beam&eye=high&depth=2",
    "beam-high-flat": "frame=beam&eye=high&depth=1",
    "quarter-low-rich": "frame=quarter&eye=low&depth=2",
    "quarter-low-flat": "frame=quarter&eye=low&depth=1",
    "quarter-high-rich": "frame=quarter&eye=high&depth=2",
    "quarter-high-flat": "frame=quarter&eye=high&depth=1",
    "bow-low-rich": "frame=bow&eye=low&depth=2",
    "compare-scene-1": "view=compare&depth=2",
  },
  // Beside the chronology's frames: a little before and abaft her beam (her
  // square sails stand edge-on from exactly abeam), and close, nearer than
  // scene 1 ever went.
  more: {
    "before-beam-low-rich": "frame=beam&eye=low&depth=2&bearing=62",
    "abaft-beam-low-rich": "frame=beam&eye=low&depth=2&bearing=118",
    "close-quarter-rich": "frame=quarter&eye=high&depth=2&dist=95&far=off",
    "close-quarter-flat": "frame=quarter&eye=high&depth=1&dist=95&far=off",
    "close-bow-rich": "frame=bow&eye=low&depth=2&dist=90",
    "close-beam-rich": "frame=beam&eye=low&depth=2&dist=75",
    "astern-low-rich":
      "frame=quarter&eye=low&depth=2&bearing=178&dist=120&far=off",
  },
  // The ways of painting on one Victory (A2 part 1): her geometry painted
  // on the GPU, one drawing by scene 3's painter in a worker, scene 1's SVG
  // (from abeam only). BENCH=1 adds the worker's time for her drawing from
  // twelve bearings (rough).
  ways: {
    "way-gpu-beam": "frame=beam&eye=low&depth=2&way=gpu",
    "way-drawn-beam": "frame=beam&eye=low&depth=2&way=drawn",
    "way-svg-beam": "frame=beam&eye=low&depth=2&way=svg",
    "way-gpu-quarter": "frame=quarter&eye=high&depth=2&way=gpu&far=off",
    "way-drawn-quarter": "frame=quarter&eye=high&depth=2&way=drawn&far=off",
    "way-gpu-alone": "frame=beam&eye=low&depth=2&way=gpu&setting=off",
    "way-drawn-alone": "frame=beam&eye=low&depth=2&way=drawn&setting=off",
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
      const query = set[name];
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
        svg: window.__expectsLab?.svg?.() ?? null,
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
      if (process.env.BENCH === "1" && /way=drawn/.test(query))
        got.bench = await page.evaluate(() => window.__expectsLab.bench());
      const file = path.join(out, `${name}-${size.tag}.png`);
      await page.screenshot({ path: file });
      const s = got.stats;
      const line = s
        ? `${s.calls} calls, ${s.triangles} triangles, GPU ${(s.bytes.total / 1048576).toFixed(1)} MB, frame ${got.frames ? got.frames.mean.toFixed(2) : "?"} ms mean / ${got.frames ? got.frames.max.toFixed(1) : "?"} ms worst (rough)`
        : "no figures";
      console.log(`${name} ${size.tag}: ${line}`);
      if (figures.length === 0) console.log(`  drawn by: ${got.gpu}`);
      if (s?.drawn)
        console.log(
          `  her drawing: ${s.drawn.width} x ${s.drawn.height} px, ${s.drawn.ms.toFixed(1)} ms in the worker (rough), ${(s.drawn.bytes / 1048576).toFixed(1)} MB`,
        );
      if (s?.far)
        console.log(
          `  the far ships: ${s.far.drawings} drawings, ${s.far.width} x ${s.far.height} px, ${s.far.ms.toFixed(1)} ms in the worker in all, the longest ${s.far.msMax.toFixed(1)} (rough)`,
        );
      if (got.svg)
        console.log(
          `  scene 1's SVG: ${got.svg.elements} elements, ${got.svg.width} x ${got.svg.height} px`,
        );
      if (got.rough)
        console.log(
          `  rough, ${got.rough.frames} frames: GPU ${got.rough.gpuMedian.toFixed(2)} ms median, ${got.rough.gpuP95.toFixed(2)} p95 (${got.rough.gpuFrames} timed); main thread ${got.rough.cpuMedian.toFixed(2)} ms median, ${got.rough.cpuP95.toFixed(2)} p95`,
        );
      if (got.bench)
        console.log(
          `  the worker, twelve bearings, ms (rough): ${got.bench.map((m) => m.toFixed(0)).join(" ")}`,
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
