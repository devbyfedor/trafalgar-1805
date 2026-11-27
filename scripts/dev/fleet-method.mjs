// A paper bench for scene 3's ships (A3 part 1, step 3): bundles
// src/scenes/03-fleets/look/method.ts with esbuild into a blank page and
// measures, on a sample of looks, what mipmaps lose against the painter's
// own small drawings and what a GPU-lit variant's layers would weigh as
// files (by stand-ins). Writes the numbers as JSON and the comparison
// sheets as PNG. Development only; not a frame-budget measurement.
//   node scripts/dev/fleet-method.mjs <out-dir>
// Environment: ONLY (looks or ship ids, comma list), STATES
// ("dawn,forenoon"), BEARINGS ("45,90,225,300"), DEP (12), SIZE (48),
// Q (0.85), SEA ("#47606a"), SHEETS (8).
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";
import { build } from "esbuild";

const here = path.dirname(fileURLToPath(import.meta.url));
const repo = path.resolve(here, "../..");
const [outDir] = process.argv.slice(2);
if (!outDir) {
  console.log("usage: node scripts/dev/fleet-method.mjs <out-dir>");
  process.exit(1);
}
const list = (v, d) => (v ?? d).split(",").filter(Boolean);
const options = {
  only: list(
    process.env.ONLY,
    "victory,belleisle,santisima-trinidad,san-juan-nepomuceno,euryalus,entreprenante",
  ),
  states: list(process.env.STATES, "dawn,forenoon"),
  bearings: list(process.env.BEARINGS, "45,90,225,300").map(Number),
  depression: Number(process.env.DEP ?? 12),
  size: Number(process.env.SIZE ?? 48),
  quality: Number(process.env.Q ?? 0.85),
  sea: process.env.SEA ?? "#47606a",
  sheets: Number(process.env.SHEETS ?? 8),
};

const bundle = await build({
  entryPoints: [path.join(repo, "src/scenes/03-fleets/look/method.ts")],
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
  window.__methodOptions = o;
}, options);
const t0 = Date.now();
await tab.addScriptTag({ content: bundle.outputFiles[0].text });
await tab.waitForFunction(() => window.__method?.done === true, null, {
  timeout: 1_800_000,
  polling: 1000,
});
const result = await tab.evaluate(() => window.__method);
await browser.close();
if (result.error) {
  console.log(result.error);
  process.exit(2);
}
await mkdir(outDir, { recursive: true });
const { sheets, ...numbers } = result.result;
await writeFile(
  path.join(outDir, "method.json"),
  JSON.stringify({ options, ...numbers }, null, 1),
);
for (const s of sheets)
  await writeFile(
    path.join(outDir, `mip-${s.name}.png`),
    Buffer.from(s.url.split(",")[1], "base64"),
  );
console.log(
  `${numbers.looks.length} looks, ${numbers.layers.length} views in ${((Date.now() - t0) / 1000).toFixed(0)} s -> ${outDir}`,
);
if (errors.length) console.log(`page errors:\n  ${errors.join("\n  ")}`);
