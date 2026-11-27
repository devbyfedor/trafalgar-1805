// A measuring bench for scene 3's ships (A2 part 3, the estimate of
// preparing the drawings ahead): bundles src/scenes/03-fleets/look/budget.ts
// with esbuild into a blank page, draws every distinct look at the sprite
// sizes, bearings and states given, times each drawing and its longest
// part, encodes the sprites and atlas pages, and writes the numbers as
// JSON. Development only; not a frame-budget measurement.
//   node scripts/dev/fleet-budget.mjs <out.json>
// Environment: SIZES (canvas px of the main truck's height, "64,128"),
// BEARINGS (a count around the compass, 16), DEP (12), STATES
// ("dawn,forenoon,approach"), COLOURS ("1"), ENCODE (1), Q (0.9),
// ATLAS (2048), ONLY (looks or ship ids, comma list).
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";
import { build } from "esbuild";

const here = path.dirname(fileURLToPath(import.meta.url));
const repo = path.resolve(here, "../..");
const [out] = process.argv.slice(2);
if (!out) {
  console.log("usage: node scripts/dev/fleet-budget.mjs <out.json>");
  process.exit(1);
}
const list = (v, d) => (v ?? d).split(",").filter(Boolean);
const n = Number(process.env.BEARINGS ?? 16);
const options = {
  sizes: list(process.env.SIZES, "64,128").map(Number),
  bearings: Array.from({ length: n }, (_, i) => (360 * i) / n),
  depression: Number(process.env.DEP ?? 12),
  states: list(process.env.STATES, "dawn,forenoon,approach"),
  colours: list(process.env.COLOURS, "1").map(Number),
  encode: (process.env.ENCODE ?? "1") === "1",
  quality: Number(process.env.Q ?? 0.9),
  atlas: Number(process.env.ATLAS ?? 2048),
  only: process.env.ONLY ? list(process.env.ONLY) : undefined,
};

const bundle = await build({
  entryPoints: [path.join(repo, "src/scenes/03-fleets/look/budget.ts")],
  bundle: true,
  write: false,
  format: "iife",
  platform: "browser",
  target: "es2022",
  alias: { "@": path.join(repo, "src") },
  logLevel: "error",
});
const browser = await chromium.launch({ channel: "chromium" });
const tab = await (await browser.newContext()).newPage();
const errors = [];
tab.on("pageerror", (e) => errors.push(e.message));
await tab.setContent("<!doctype html><html><body></body></html>");
await tab.evaluate((o) => {
  window.__benchOptions = o;
}, options);
const t0 = Date.now();
await tab.addScriptTag({ content: bundle.outputFiles[0].text });
await tab.waitForFunction(() => window.__bench?.done === true, null, {
  timeout: 1_800_000,
  polling: 1000,
});
const result = await tab.evaluate(() => window.__bench);
await browser.close();
if (result.error) {
  console.log(result.error);
  process.exit(2);
}
await mkdir(path.dirname(path.resolve(out)), { recursive: true });
await writeFile(out, JSON.stringify({ options, ...result.result }, null, 1));
const s = result.result.samples;
console.log(
  `${result.result.looks.length} looks, ${s.length} drawings in ${((Date.now() - t0) / 1000).toFixed(0)} s -> ${out}`,
);
if (errors.length) console.log(`page errors:\n  ${errors.join("\n  ")}`);
