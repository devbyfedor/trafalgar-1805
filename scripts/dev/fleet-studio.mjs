// The ships' drawings of scene 3 (A2) in a blank page, without the Next
// server: bundles src/scenes/03-fleets/look/studio.ts with esbuild, lays a
// sheet of drawings on a plain ground in the chart's sea colours and
// shoots it. For quick looks while drawing (development only); the lab
// page /lab/fleet/ shows the drawings on the chart itself.
//   node scripts/dev/fleet-studio.mjs <out.png> <sheet> [type] [light]
// Sheets: headings (eight bearings at the pass size), fly (one drawing
// about 40 % of the frame), sizes (one bearing at 40, 60, 90, 120 px).
// Environment: W, H, S (1280, 720, 1.5); DEP the eye's depression (12).
import { mkdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";
import { build } from "esbuild";

const here = path.dirname(fileURLToPath(import.meta.url));
const repo = path.resolve(here, "../..");
const [out, sheet = "headings", type = "british-three-decker", light = "dawn"] =
  process.argv.slice(2);
if (!out) {
  console.log(
    "usage: node scripts/dev/fleet-studio.mjs <out.png> <sheet> [type] [light]",
  );
  process.exit(1);
}
const W = Number(process.env.W ?? 1280);
const H = Number(process.env.H ?? 720);
const S = Number(process.env.S ?? 1.5);
const DEP = Number(process.env.DEP ?? 12);

const british = type.startsWith("british");
const moment = `${british ? "british" : "french"}-${light === "approach" ? "approach" : light}`;
const lightId = light === "approach" ? "forenoon" : light;
// Headings by fleet and hour (history-notes, "Positions and headings by the hour").
const heading = british
  ? lightId === "dawn"
    ? 47
    : 58
  : lightId === "dawn"
    ? 180
    : 0;

const cells = [];
if (sheet === "headings") {
  const bearings = [0, 45, 90, 135, 180, 225, 270, 315];
  const names = [
    "ahead",
    "starboard bow",
    "starboard beam",
    "starboard quarter",
    "astern",
    "port quarter",
    "port beam",
    "port bow",
  ];
  bearings.forEach((b, i) => {
    const col = i % 4;
    const row = Math.floor(i / 4);
    cells.push({
      type,
      moment,
      light: lightId,
      heading,
      bearing: b,
      depression: DEP,
      tall: 120,
      x: 160 + col * 320,
      y: 250 + row * 330,
      label: names[i],
    });
  });
} else if (sheet === "fly") {
  const bearing = Number(process.env.BEARING ?? 55);
  cells.push({
    type,
    moment,
    light: lightId,
    heading,
    bearing,
    depression: DEP * 0.75,
    tall: 288,
    x: 640,
    y: 560,
  });
} else if (sheet === "sizes") {
  const bearing = Number(process.env.BEARING ?? 60);
  [40, 60, 90, 120].forEach((t, i) => {
    cells.push({
      type,
      moment,
      light: lightId,
      heading,
      bearing,
      depression: DEP,
      tall: t,
      x: 150 + i * 300,
      y: 420,
      label: `${t} px`,
    });
  });
}

const bundle = await build({
  entryPoints: [path.join(repo, "src/scenes/03-fleets/look/studio.ts")],
  bundle: true,
  write: false,
  format: "iife",
  platform: "browser",
  target: "es2022",
  alias: { "@": path.join(repo, "src") },
  logLevel: "error",
});
const code = bundle.outputFiles[0].text;
await mkdir(path.dirname(path.resolve(out)), { recursive: true });
const browser = await chromium.launch({ channel: "chromium" });
const context = await browser.newContext({
  viewport: { width: W, height: H },
  deviceScaleFactor: S,
});
const tab = await context.newPage();
const errors = [];
tab.on("pageerror", (e) => errors.push(e.message));
tab.on("console", (m) => {
  if (m.type() === "error") errors.push(m.text());
});
await tab.setContent(
  `<!doctype html><html><head><meta charset="utf-8"><style>html,body{margin:0;height:100%;overflow:hidden;background:#1b2529}#root{position:absolute;inset:0}</style></head><body><div id="root"></div></body></html>`,
);
await tab.evaluate(
  (o) => {
    window.__fleetOptions = o;
  },
  { ground: lightId === "forenoon" ? "forenoon" : "dawn", cells },
);
await tab.addScriptTag({ content: code });
await tab.waitForFunction(() => window.__fleet?.done === true, null, {
  timeout: 60000,
});
const result = await tab.evaluate(() => window.__fleet);
if (result.error) errors.push(result.error);
await tab.screenshot({ path: out });
await browser.close();
console.log(
  `${sheet} ${type} ${light}: ${result.ms.map((m) => m.toFixed(1)).join(" ")} ms -> ${out}`,
);
if (errors.length) {
  console.log(`page errors:\n  ${errors.join("\n  ")}`);
  process.exit(2);
}
