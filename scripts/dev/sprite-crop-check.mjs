// Scene 3's ships' drawings before and after a change to how they are cut
// for the atlas (review of 20 November 2026, findings 1.3a and 4.2): the
// approved look must not change by a pixel. Bundles the painter of a base
// checkout (the commit before, as its worker painted: the whole generous
// canvas) and this tree's (`sprites/paint.ts`: the same canvas, the
// drawing's own box read back) with esbuild, paints the same drawings with
// both in a blank page and compares them pixel by pixel:
//   - inside the new box, every byte the same as the base's;
//   - outside it, the base's canvas has no ink (nothing cut off);
//   - the clear margin left around the ink inside the new box;
//   - which drawings fitted their cell before and which fit now.
// Development only; no server.
//   node scripts/dev/sprite-crop-check.mjs <base checkout> [sweep|sizes|all]
// The base checkout: `git worktree add <dir> <commit>` outside the
// repository. "sweep": every look and state at 96 px, three headings, eight
// bearings (shifted with the heading), three depressions. "sizes": six
// ships at 48, 192 and 432 px, every depression, eight bearings.
// Environment: PAGES (4) pages painting at once. FIGURE_SHIP=<ship id>: a
// change to that one ship's figurehead (session 61, the Victory's arms):
// her drawings are checked instead by what may change, as three things:
//   - painted without any figurehead, the base's and this tree's whole
//     canvases the same to the byte (nothing but the figure changed);
//   - painted whole, every pixel that differs from the base's lies where
//     one of the two trees draws its figure (its with-figure canvas differs
//     from its without);
//   - this tree's cut drawing the same inside its box as its own whole
//     canvas, no ink cut (the check every other ship has against the base).
// Every other look is checked against the base as before.
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";
import { build } from "esbuild";

const here = path.dirname(fileURLToPath(import.meta.url));
const repo = path.resolve(here, "../..");
const [baseArg, mode = "all"] = process.argv.slice(2);
if (!baseArg) {
  console.log(
    "usage: node scripts/dev/sprite-crop-check.mjs <base checkout> [sweep|sizes|all]",
  );
  process.exit(1);
}
const base = path.resolve(baseArg);
const PAGES = Number(process.env.PAGES ?? 4);

const bundle = async (root, contents) => {
  const out = await build({
    stdin: { contents, resolveDir: root, loader: "ts" },
    bundle: true,
    write: false,
    format: "iife",
    platform: "browser",
    target: "es2022",
    alias: { "@": path.join(root, "src") },
    logLevel: "error",
  });
  return out.outputFiles[0].text;
};

// The base's worker, as it painted (painter.worker.ts before the change).
const oldCode = await bundle(
  base,
  `
import { shipLook } from "./src/scenes/03-fleets/look/catalog";
import { drawShip, extentOf } from "./src/scenes/03-fleets/look/draw";
import { LIGHTS } from "./src/scenes/03-fleets/look/light";
import { lookFor } from "./src/scenes/03-fleets/look/math";
globalThis.__old = (r) => {
  const look = shipLook(r.ship);
  const sv = {
    type: r.noFigure ? { ...look.type, figure: { kind: "none" } } : look.type,
    moment: look.moments[r.state],
    light: LIGHTS[r.state === "dawn" ? "dawn" : "forenoon"],
    heading: r.heading,
    look: lookFor(r.heading, r.bearing),
    depression: r.depression,
  };
  const truck = Math.max(...look.type.spec.rig.masts.map((m) => m.truckY));
  const k = r.truckPx / truck;
  const ext = extentOf(sv, k);
  const ox = Math.ceil(-ext.left) + 2;
  const oy = Math.ceil(-ext.top) + 2;
  const w = Math.ceil(ext.right) + ox + 2;
  const h = Math.ceil(ext.bottom) + oy + 2;
  const canvas = new OffscreenCanvas(w, h);
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  drawShip(ctx, sv, [ox, oy], k, { hull: r.colour, sails: r.colour, flags: r.colour });
  const data = ctx.getImageData(0, 0, w, h).data;
  for (let i = 0; i < data.length; i += 4) {
    const a = data[i + 3];
    if (a === 255) continue;
    data[i] = (data[i] * a + 127) / 255;
    data[i + 1] = (data[i + 1] * a + 127) / 255;
    data[i + 2] = (data[i + 2] * a + 127) / 255;
  }
  return { pixels: data, w, h, ox, oy, k };
};
`,
);
// This tree's painter on the base's whole canvas (FIGURE_SHIP).
const fullCode = await bundle(
  repo,
  `
import { shipLook } from "./src/scenes/03-fleets/look/catalog";
import { drawShip, extentOf } from "./src/scenes/03-fleets/look/draw";
import { LIGHTS } from "./src/scenes/03-fleets/look/light";
import { lookFor } from "./src/scenes/03-fleets/look/math";
globalThis.__full = (r) => {
  const look = shipLook(r.ship);
  const sv = {
    type: r.noFigure ? { ...look.type, figure: { kind: "none" } } : look.type,
    moment: look.moments[r.state],
    light: LIGHTS[r.state === "dawn" ? "dawn" : "forenoon"],
    heading: r.heading,
    look: lookFor(r.heading, r.bearing),
    depression: r.depression,
  };
  const truck = Math.max(...look.type.spec.rig.masts.map((m) => m.truckY));
  const k = r.truckPx / truck;
  const ext = extentOf(sv, k);
  const ox = Math.ceil(-ext.left) + 2;
  const oy = Math.ceil(-ext.top) + 2;
  const w = Math.ceil(ext.right) + ox + 2;
  const h = Math.ceil(ext.bottom) + oy + 2;
  const canvas = new OffscreenCanvas(w, h);
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  drawShip(ctx, sv, [ox, oy], k, { hull: r.colour, sails: r.colour, flags: r.colour });
  const data = ctx.getImageData(0, 0, w, h).data;
  for (let i = 0; i < data.length; i += 4) {
    const a = data[i + 3];
    if (a === 255) continue;
    data[i] = (data[i] * a + 127) / 255;
    data[i + 1] = (data[i + 1] * a + 127) / 255;
    data[i + 2] = (data[i + 2] * a + 127) / 255;
  }
  return { pixels: data, w, h, ox, oy, k };
};
`,
);
const newCode = await bundle(
  repo,
  `
import { CELLS } from "./src/scenes/03-fleets/sprites/cells";
import { lookRegistry } from "./src/scenes/03-fleets/sprites/keys";
import { paintSprite } from "./src/scenes/03-fleets/sprites/paint";
globalThis.__new = paintSprite;
globalThis.__cells = CELLS;
globalThis.__looks = lookRegistry().looks.map((l) => ({ ship: l.ship, key: l.key }));
`,
);

const browser = await chromium.launch({ channel: "chromium" });
const context = await browser.newContext();
const errors = [];
const open = async () => {
  const tab = await context.newPage();
  tab.on("pageerror", (e) => errors.push(e.message));
  await tab.setContent("<!doctype html><html><body></body></html>");
  await tab.addScriptTag({ content: oldCode });
  await tab.addScriptTag({ content: newCode });
  await tab.addScriptTag({ content: fullCode });
  return tab;
};
const tabs = await Promise.all(Array.from({ length: PAGES }, open));
const looks = await tabs[0].evaluate(() => globalThis.__looks);

const jobs = [];
if (mode === "sweep" || mode === "all") {
  const headings = [0, 120, 240];
  for (const look of looks)
    for (const state of ["dawn", "forenoon", "approach"])
      headings.forEach((heading, hi) => {
        for (let b = 0; b < 8; b++)
          for (const depression of [3, 15, 28])
            jobs.push({
              ship: look.ship,
              state,
              heading,
              bearing: ((b * 4 + hi * 3) % 32) * 11.25,
              depression,
              truckPx: 96,
              colour: 1,
            });
      });
}
if (mode === "sizes" || mode === "all") {
  // A ship of each kind: the first of every fifth look.
  const some = looks.filter(
    (_, i) => i % Math.max(1, Math.floor(looks.length / 6)) === 0,
  );
  for (const look of some)
    for (const truckPx of [48, 192, 432])
      for (const depression of [3, 6, 10, 15, 21, 28])
        for (let b = 0; b < 8; b++)
          jobs.push({
            ship: look.ship,
            state: "dawn",
            heading: 225,
            // The fine bearings too (quarter degrees), off the plan's bins.
            bearing: (b * 45 + depression * 1.25) % 360,
            depression,
            truckPx,
            colour: truckPx === 192 ? 0 : 1,
          });
}

const FIGURE_SHIP = process.env.FIGURE_SHIP ?? null;
const run = (tab, list) =>
  tab.evaluate(
    ({ list, figureShip }) => {
      const out = {
        jobs: 0,
        refused: 0,
        differ: 0,
        differJobs: 0,
        lost: 0,
        lostJobs: 0,
        inkPx: 0,
        slack: [1e9, 1e9, 1e9, 1e9],
        tight: [null, null, null, null],
        oldOver: 0,
        newOver: 0,
        oldBytes: 0,
        newBytes: 0,
        fullest: [0, 0],
        worst: [],
        ms: [0, 0],
        fig: {
          jobs: 0,
          bareDiffer: 0,
          changed: 0,
          changedJobs: 0,
          outside: 0,
          outsideJobs: 0,
          figPx: 0,
          worst: [],
        },
      };
      const same = (a, b, i) =>
        a[i] === b[i] &&
        a[i + 1] === b[i + 1] &&
        a[i + 2] === b[i + 2] &&
        a[i + 3] === b[i + 3];
      for (const r of list) {
        out.jobs++;
        const cell = globalThis.__cells.find((c) => c.px === r.truckPx);
        const isFig = figureShip && r.ship === figureShip;
        if (isFig) {
          // Nothing but the figure changed; what changed lies in a figure's place.
          const ob = globalThis.__old({ ...r, noFigure: true });
          const nb = globalThis.__full({ ...r, noFigure: true });
          const of = globalThis.__old(r);
          const nf = globalThis.__full(r);
          out.fig.jobs++;
          let bare = 0;
          let changed = 0;
          let outside = 0;
          if (ob.w !== nb.w || ob.h !== nb.h || of.w !== nf.w || of.h !== nf.h)
            bare++;
          else
            for (let i = 0; i < ob.pixels.length; i += 4) {
              if (!same(ob.pixels, nb.pixels, i)) bare++;
              const inFig =
                !same(of.pixels, ob.pixels, i) ||
                !same(nf.pixels, nb.pixels, i);
              if (inFig) out.fig.figPx++;
              if (!same(of.pixels, nf.pixels, i)) {
                changed++;
                if (!inFig) outside++;
              }
            }
          out.fig.bareDiffer += bare;
          out.fig.changed += changed;
          out.fig.outside += outside;
          if (changed) out.fig.changedJobs++;
          if (outside || bare) {
            out.fig.outsideJobs++;
            if (out.fig.worst.length < 6)
              out.fig.worst.push({ r, bare, outside, changed });
          }
        }
        let t = performance.now();
        const o = isFig ? globalThis.__full(r) : globalThis.__old(r);
        out.ms[0] += performance.now() - t;
        if (o.w > cell.w || o.h > cell.h) out.oldOver++;
        let n;
        t = performance.now();
        try {
          n = globalThis.__new(r);
        } catch (e) {
          out.refused++;
          out.worst.push({ r, error: String(e.message) });
          continue;
        }
        out.ms[1] += performance.now() - t;
        if (n.w > cell.w || n.h > cell.h) out.newOver++;
        out.fullest[0] = Math.max(out.fullest[0], n.w / cell.w);
        out.fullest[1] = Math.max(out.fullest[1], n.h / cell.h);
        out.oldBytes += o.w * o.h * 4;
        out.newBytes += n.w * n.h * 4;
        const np = new Uint8ClampedArray(n.pixels);
        const op = o.pixels;
        // The new box's place in the base's canvas.
        const x0 = o.ox - n.ox;
        const y0 = o.oy - n.oy;
        let differ = 0;
        let lost = 0;
        let l = 1e9;
        let tp = 1e9;
        let rr = -1;
        let bb = -1;
        for (let y = 0; y < o.h; y++)
          for (let x = 0; x < o.w; x++) {
            const i = (y * o.w + x) * 4;
            const nx = x - x0;
            const ny = y - y0;
            if (nx < 0 || ny < 0 || nx >= n.w || ny >= n.h) {
              if (op[i + 3] !== 0) lost++;
              continue;
            }
            const j = (ny * n.w + nx) * 4;
            if (
              op[i] !== np[j] ||
              op[i + 1] !== np[j + 1] ||
              op[i + 2] !== np[j + 2] ||
              op[i + 3] !== np[j + 3]
            )
              differ++;
            if (op[i + 3] !== 0) {
              out.inkPx++;
              if (nx < l) l = nx;
              if (nx > rr) rr = nx;
              if (ny < tp) tp = ny;
              if (ny > bb) bb = ny;
            }
          }
        // A box that does not lie wholly in the base's canvas would show pixels the base never had.
        if (x0 < 0 || y0 < 0 || x0 + n.w > o.w || y0 + n.h > o.h) differ++;
        const slack = [l, tp, n.w - 1 - rr, n.h - 1 - bb];
        // A side cut by the canvas's own edge has the base's margin, not the box's.
        const edge = [x0 === 0, y0 === 0, x0 + n.w === o.w, y0 + n.h === o.h];
        for (let s = 0; s < 4; s++)
          if (!edge[s] && slack[s] < out.slack[s]) {
            out.slack[s] = slack[s];
            out.tight[s] = { r, slack, box: [n.w, n.h] };
          }
        out.differ += differ;
        out.lost += lost;
        if (differ) out.differJobs++;
        if (lost) out.lostJobs++;
        if ((differ || lost) && out.worst.length < 12)
          out.worst.push({
            r,
            differ,
            lost,
            slack,
            old: [o.w, o.h],
            new: [n.w, n.h],
          });
      }
      return out;
    },
    { list, figureShip: FIGURE_SHIP },
  );

const t0 = Date.now();
const chunks = tabs.map((_, i) => jobs.filter((_, j) => j % tabs.length === i));
const parts = await Promise.all(tabs.map((tab, i) => run(tab, chunks[i])));
await browser.close();

const sum = (f) => parts.reduce((a, p) => a + f(p), 0);
const total = {
  mode,
  jobs: sum((p) => p.jobs),
  looks: looks.length,
  seconds: (Date.now() - t0) / 1000,
  refused: sum((p) => p.refused),
  differingPixels: sum((p) => p.differ),
  differingDrawings: sum((p) => p.differJobs),
  inkLostPixels: sum((p) => p.lost),
  inkLostDrawings: sum((p) => p.lostJobs),
  inkPixelsCompared: sum((p) => p.inkPx),
  clearMarginPx: [0, 1, 2, 3].map((s) =>
    Math.min(...parts.map((p) => p.slack[s])),
  ),
  overTheirCellBefore: sum((p) => p.oldOver),
  overTheirCellNow: sum((p) => p.newOver),
  fullestOfCell: [0, 1].map((s) =>
    Number(Math.max(...parts.map((p) => p.fullest[s])).toFixed(3)),
  ),
  megabytesBefore: Number((sum((p) => p.oldBytes) / 1048576).toFixed(1)),
  megabytesNow: Number((sum((p) => p.newBytes) / 1048576).toFixed(1)),
  paintMsBefore: Number((sum((p) => p.ms[0]) / sum((p) => p.jobs)).toFixed(2)),
  paintMsNow: Number((sum((p) => p.ms[1]) / sum((p) => p.jobs)).toFixed(2)),
};
if (FIGURE_SHIP)
  total.figureShip = {
    ship: FIGURE_SHIP,
    drawings: sum((p) => p.fig.jobs),
    differingWithoutFigure: sum((p) => p.fig.bareDiffer),
    drawingsChanged: sum((p) => p.fig.changedJobs),
    pixelsChanged: sum((p) => p.fig.changed),
    pixelsInFigurePlaces: sum((p) => p.fig.figPx),
    changedOutsideFigure: sum((p) => p.fig.outside),
    drawingsWithAFault: sum((p) => p.fig.outsideJobs),
  };
console.log(JSON.stringify(total, null, 2));
// The drawing whose ink comes nearest each side of its box (left, top, right, bottom).
for (let s = 0; s < 4; s++) {
  const p = parts.reduce((a, b) => (b.slack[s] < a.slack[s] ? b : a));
  if (p.tight[s])
    console.log(
      `nearest the ${["left", "top", "right", "bottom"][s]}: ${JSON.stringify(p.tight[s])}`,
    );
}
const worst = parts.flatMap((p) => p.worst).slice(0, 12);
if (worst.length) console.log(JSON.stringify(worst, null, 1));
if (errors.length) console.log("page errors:", errors.slice(0, 5));
const figWorst = parts.flatMap((p) => p.fig.worst);
if (figWorst.length)
  console.log("figure faults:", JSON.stringify(figWorst.slice(0, 6), null, 1));
const figOk =
  !FIGURE_SHIP ||
  (total.figureShip.drawings > 0 &&
    total.figureShip.differingWithoutFigure === 0 &&
    total.figureShip.changedOutsideFigure === 0);
const ok =
  figOk &&
  !errors.length &&
  total.refused === 0 &&
  total.differingPixels === 0 &&
  total.inkLostPixels === 0 &&
  total.overTheirCellNow === 0;
console.log(
  ok
    ? FIGURE_SHIP
      ? `OK: every drawing but ${FIGURE_SHIP}'s the same as the base's inside its box, no ink cut; ${FIGURE_SHIP}'s the same without her figure and changed only in a figure's place`
      : "OK: the drawings are the same inside their boxes, and no ink is cut"
    : "FAILED",
);
process.exit(ok ? 0 : 1);
