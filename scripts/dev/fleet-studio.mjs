// The ships' drawings of scene 3 (A2) in a blank page, without the Next
// server: bundles src/scenes/03-fleets/look/studio.ts with esbuild, lays a
// sheet of drawings on a plain ground in the chart's sea colours and
// shoots it. For quick looks while drawing (development only); the lab
// page /lab/fleet/ shows the drawings on the chart itself.
//   node scripts/dev/fleet-studio.mjs <out.png> <sheet> [type] [hour] [paint]
// Sheets: headings (eight bearings at the pass size), fly (one drawing
// about 40 % of the frame on her lit side), sizes (one bearing at 40, 60,
// 90, 120 px), paints (the paints given as a comma list, side by side at
// the fly-to's view), lineup (the types given as a comma list, at one
// scale, on their lit sides), heads (the types given as a comma list, each
// cell a close look at her head and figurehead at PXM, 14 by default).
// Types are the catalogue's ids
// (src/scenes/03-fleets/look/catalog.ts; "british" and "french" also
// work); hours dawn, forenoon, approach.
// Environment: W, H, S (1280, 720, 1.5); DEP the eye's depression (12);
// BEARING the eye's bearing from her head (default: her lit side); PXM
// canvas px a metre for the lineup (4.2).
import { mkdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";
import { build } from "esbuild";

const here = path.dirname(fileURLToPath(import.meta.url));
const repo = path.resolve(here, "../..");
const [
  out,
  sheet = "headings",
  type = "british-three-decker",
  hour = "dawn",
  paint,
] = process.argv.slice(2);
if (!out) {
  console.log(
    "usage: node scripts/dev/fleet-studio.mjs <out.png> <sheet> [type] [hour] [paint]",
  );
  process.exit(1);
}
const W = Number(process.env.W ?? 1280);
const H = Number(process.env.H ?? 720);
const S = Number(process.env.S ?? 1.5);
const DEP = Number(process.env.DEP ?? 12);
const BEARING = process.env.BEARING ? Number(process.env.BEARING) : undefined;
const PXM = Number(process.env.PXM ?? 4.2);

const cells = [];
const base = { type, hour, paint: paint || undefined, depression: DEP };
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
      ...base,
      bearing: b,
      tall: 120,
      x: 160 + col * 320,
      y: 250 + row * 330,
      label: names[i],
    });
  });
} else if (sheet === "fly") {
  cells.push({
    ...base,
    bearing: BEARING,
    depression: DEP * 0.75,
    tall: 288,
    x: 640,
    y: 560,
  });
} else if (sheet === "sizes") {
  [40, 60, 90, 120].forEach((t, i) => {
    cells.push({
      ...base,
      bearing: BEARING,
      tall: t,
      x: 150 + i * 300,
      y: 420,
      label: `${t} px`,
    });
  });
} else if (sheet === "paints") {
  const kinds = (paint ?? "").split(",").filter(Boolean);
  kinds.forEach((k, i) => {
    cells.push({
      ...base,
      paint: k,
      bearing: BEARING,
      depression: DEP * 0.6,
      tall: kinds.length > 2 ? 200 : 260,
      x: (W * (i + 0.5)) / kinds.length,
      y: H * 0.86,
      label: k,
    });
  });
} else if (sheet === "heads") {
  const types = type.split(",");
  const cols = Math.min(4, types.length);
  const rows = Math.ceil(types.length / cols);
  const cw = W / cols;
  const ch = H / rows;
  types.forEach((t, i) => {
    const col = i % cols;
    const row = Math.floor(i / cols);
    cells.push({
      type: t,
      hour,
      paint: paint || undefined,
      bearing: BEARING,
      depression: DEP * 0.75,
      pxm: Number(process.env.PXM ?? 14),
      focus: "head",
      x: cw * (col + 0.5),
      y: ch * (row + 0.5),
      clip: [cw * col + 2, ch * row + 2, cw - 4, ch - 4],
      label: t,
      labelAt: [cw * (col + 0.5), ch * (row + 1) - 12],
    });
  });
} else if (sheet === "lineup") {
  const types = type.split(",");
  const cols = Math.min(5, types.length);
  types.forEach((t, i) => {
    const col = i % cols;
    const row = Math.floor(i / cols);
    cells.push({
      type: t,
      hour,
      bearing: BEARING ?? 90,
      depression: 4,
      pxm: PXM,
      x: (W * (col + 0.5)) / cols,
      y: H * (0.45 + row * 0.45),
      label: t,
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
  { ground: hour === "dawn" ? "dawn" : "forenoon", cells },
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
  `${sheet} ${type} ${hour}${paint ? ` ${paint}` : ""}: ${result.ms.map((m) => m.toFixed(1)).join(" ")} ms -> ${out}`,
);
if (errors.length) {
  console.log(`page errors:\n  ${errors.join("\n  ")}`);
  process.exit(2);
}
