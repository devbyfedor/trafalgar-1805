// Records the clearances the fleets' labels read (the checks; docs/decisions.md,
// "Scene 3, stage B: B1 part 3"): every reading of lettering/clearance.ts's
// clearOf (the place's quad, the other quad, the weight, the clearance) in
// frames of scene 2 and of scene 3's plan, on the labels' own clock at a
// sixtieth of a second a frame (window.__road.clearance). The unit test
// tests/unit/label-clearance.test.ts holds the old full test and the new one
// against each other on what it records, reading for reading.
//   node scripts/dev/clear-record.mjs tests/unit/fixtures/label-clearance.json.gz
// Environment: BASE (default http://127.0.0.1:4180), W, H, S; EVERY (record
// every so many frames of the plan's scrolls, default 12) and EVERY_ROAD
// (of scene 2's, default 120).
import { writeFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { chromium } from "@playwright/test";
import { waitForRoad } from "./road-scroll.mjs";

const out = process.argv[2];
if (!out) throw new Error("usage: clear-record.mjs <out.json.gz>");
const base = process.env.BASE ?? "http://127.0.0.1:4180";
const width = Number(process.env.W ?? 1280);
const height = Number(process.env.H ?? 720);
const scale = Number(process.env.S ?? 1.5);
const EVERY = Number(process.env.EVERY ?? 12);
const EVERY_ROAD = Number(process.env.EVERY_ROAD ?? 120);
const FPS = 60;

const html = await (await fetch(`${base}/`)).text();
const build = html.match(/\\?"b\\?":\\?"([A-Za-z0-9_-]{6,64})\\?"/)?.[1] ?? "?";

const browser = await chromium.launch({ channel: "chromium" });
const page = await browser.newPage({
  viewport: { width, height },
  deviceScaleFactor: scale,
});
await page.goto(`${base}/?quality=0`);
await waitForRoad(page, { timeout: 180_000 });

// Scene 2: its whole scroll at a reader's 300 px/s, a frame recorded every
// EVERY_ROAD.
const road = await page.evaluate(
  ({ FPS, EVERY }) => {
    const r = window.__road;
    const pxPerP = r.scrollFor
      ? Math.abs(r.scrollFor(1) - r.scrollFor(0))
      : 30 * window.innerHeight;
    const dp = 300 / FPS / pxPerP;
    r.labelClock(1 / FPS);
    const frames = [];
    try {
      for (let k = 0; k < FPS; k++) r.labels(0);
      let k = 0;
      for (let p = 0; p <= 1; p += dp, k++) {
        const take = k % EVERY === 0;
        if (take) r.clearance(true);
        r.labels(p);
        if (take) {
          const read = r.clearance(false);
          if (read.length > 0) frames.push({ scene: "road", at: p, read });
        }
      }
    } finally {
      r.clearance(false);
      r.labelClock(null);
    }
    return frames;
  },
  { FPS, EVERY: EVERY_ROAD },
);

// Scene 3: the plan's beat, forward at 300 px/s and back at 800.
await page.waitForFunction(() => window.__fleets?.ready === true, null, {
  timeout: 240_000,
});
await page.evaluate(() =>
  window.__fleets.jump(7.6 / window.__fleets.pin.length),
);
await page.waitForFunction(() => window.__fleets.state().made, null, {
  timeout: 60_000,
});
await page.waitForTimeout(1500);
const fleets = await page.evaluate(
  ({ FPS, EVERY }) => {
    const r = window.__road;
    const f = window.__fleets;
    r.labelClock(1 / FPS);
    f.planClock(1 / FPS);
    f.hold(true);
    const frames = [];
    const pass = (from, to, speed) => {
      const ds = (Math.sign(to - from) * speed) / FPS / window.innerHeight;
      for (let k = 0; k < FPS; k++) f.frameAt(from);
      let k = 0;
      for (
        let s = from;
        (to - s) * Math.sign(to - from) > -1e-9;
        s += ds, k++
      ) {
        const take = k % EVERY === 0;
        if (take) r.clearance(true);
        f.frameAt(s);
        if (take) {
          const read = r.clearance(false);
          if (read.length > 0) frames.push({ scene: "fleets", at: s, read });
        }
      }
    };
    try {
      pass(7.6, 9.8, 300);
      pass(9.8, 7.6, 800);
    } finally {
      r.clearance(false);
      f.hold(false);
      r.labelClock(null);
      f.planClock(null);
    }
    return frames;
  },
  { FPS, EVERY },
);
await browser.close();

// Each frame's quads once, its readings as indices into them.
const frames = [];
let readings = 0;
for (const fr of [...road, ...fleets]) {
  const b = Buffer.from(fr.read, "base64");
  const raw = new Float64Array(
    b.buffer.slice(b.byteOffset, b.byteOffset + b.length),
  );
  const n = raw.length / 18;
  const keys = new Map();
  const quads = [];
  const index = (o) => {
    const bytes = Buffer.from(raw.buffer, o * 8, 64).toString("base64");
    let i = keys.get(bytes);
    if (i === undefined) {
      i = quads.length / 8;
      keys.set(bytes, i);
      for (let j = 0; j < 8; j++) quads.push(raw[o + j]);
    }
    return i;
  };
  const calls = new Uint32Array(n * 2);
  const values = new Float64Array(n * 2);
  for (let c = 0; c < n; c++) {
    const o = c * 18;
    calls[c * 2] = index(o);
    calls[c * 2 + 1] = index(o + 8);
    values[c * 2] = raw[o + 16];
    values[c * 2 + 1] = raw[o + 17];
  }
  readings += n;
  frames.push({
    scene: fr.scene,
    at: fr.at,
    readings: n,
    quads: Buffer.from(Float64Array.from(quads).buffer).toString("base64"),
    calls: Buffer.from(calls.buffer).toString("base64"),
    values: Buffer.from(values.buffer).toString("base64"),
  });
}
const json = JSON.stringify({
  build,
  viewport: `${width}x${height}@${scale}`,
  every: { road: EVERY_ROAD, plan: EVERY },
  frames,
});
const gz = gzipSync(json, { level: 9 });
writeFileSync(out, gz);
const by = (s) => frames.filter((f) => f.scene === s);
console.log(
  `${build} ${width}x${height}@${scale}: ${frames.length} frames (scene 2 ${by("road").length}, the plan ${by("fleets").length}), ${readings} readings; ${out} ${(gz.length / 1024).toFixed(0)} KB (${(json.length / 1024).toFixed(0)} KB unzipped)`,
);
