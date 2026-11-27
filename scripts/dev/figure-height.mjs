// A close-up's figurehead measured alone on the large drawing (session 61):
// catches the page's own request for the large drawing's part at a closest
// frame, paints that part with this tree's painter twice, with and without
// the ship's figurehead (the roster's `figure` set to none for the second),
// and prints the box of the pixels that differ: the figure alone, in the
// frame's device px (the closest frame shows a texel a device px) and CSS px.
// Development only; needs the production build served and confirmed by
// served.mjs.
//   node scripts/dev/figure-height.mjs
// BASE (http://127.0.0.1:4180), SHIP (victory; santisima-trinidad), AT (the
// screen: 12.675; the Santísima Trinidad's 15.775), W, H, S (1280, 720, 1.5).
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";
import { build } from "esbuild";

const repo = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../..",
);
const base = process.env.BASE ?? "http://127.0.0.1:4180";
const W = +(process.env.W ?? 1280),
  H = +(process.env.H ?? 720),
  S = +(process.env.S ?? 1.5);
const screenAt = +(process.env.AT ?? 12.675);
const code = (
  await build({
    stdin: {
      contents: `
import { ROSTER } from "./src/scenes/03-fleets/look/roster";
import { paintLarge } from "./src/scenes/03-fleets/sprites/paint";
globalThis.__fig = (r) => {
  const who = globalThis.__ship ?? "victory";
  const keep = ROSTER[who].figure;
  const a = paintLarge(r);
  ROSTER[who].figure = { kind: "none" };
  let b;
  try { b = paintLarge(r); } finally { ROSTER[who].figure = keep; }
  const A = new Uint8Array(a.pixels), B = new Uint8Array(b.pixels);
  let top = 1e9, bot = -1, left = 1e9, right = -1, n = 0;
  for (let y = 0; y < a.h; y++) for (let x = 0; x < a.w; x++) {
    const i = (y * a.w + x) * 4;
    if (A[i] !== B[i] || A[i+1] !== B[i+1] || A[i+2] !== B[i+2] || A[i+3] !== B[i+3]) {
      n++; if (y < top) top = y; if (y > bot) bot = y; if (x < left) left = x; if (x > right) right = x;
    }
  }
  return { w: a.w, h: a.h, k: a.k, top, bot, left, right, n, ox: a.ox, oy: a.oy };
};`,
      resolveDir: repo,
      loader: "ts",
    },
    bundle: true,
    write: false,
    format: "iife",
    platform: "browser",
    target: "es2022",
    alias: { "@": path.join(repo, "src") },
    logLevel: "error",
  })
).outputFiles[0].text;
const browser = await chromium.launch({ channel: "chromium" });
const page = await (
  await browser.newContext({
    viewport: { width: W, height: H },
    deviceScaleFactor: S,
  })
).newPage();
await page.addInitScript(() => {
  window.__reqs = [];
  const post = Worker.prototype.postMessage;
  Worker.prototype.postMessage = function (m, ...rest) {
    try {
      const s = JSON.stringify(m);
      if (s?.includes('"crop"')) window.__reqs.push(JSON.parse(s));
    } catch {}
    return post.call(this, m, ...rest);
  };
});
await page.goto(`${base}/?quality=0`);
await page.waitForFunction(
  () => window.__road?.ready === true && window.__fleets?.ready === true,
  null,
  { timeout: 240000 },
);
const length = await page.evaluate(() => window.__fleets.pin.length);
await page.evaluate((p) => window.__fleets.jump(p), screenAt / length);
await page.waitForTimeout(6000);
const reqs = await page.evaluate(() => window.__reqs);
const find = (o) =>
  o && typeof o === "object"
    ? o.crop && o.ship
      ? o
      : Object.values(o).map(find).find(Boolean)
    : null;
const all = reqs
  .map(find)
  .filter((r) => r && r.ship === (process.env.SHIP ?? "victory"));
console.log(
  `${all.length} requests for her large drawing caught; the last:`,
  JSON.stringify(all.at(-1)),
);
const r = all.at(-1);
const tab = await (await browser.newContext()).newPage();
await tab.setContent("<!doctype html><html><body></body></html>");
await tab.addScriptTag({ content: code });
await tab.evaluate((s) => {
  globalThis.__ship = s;
}, process.env.SHIP ?? "victory");
const m = await tab.evaluate((r) => globalThis.__fig(r), r);
const hDev = m.bot - m.top + 1,
  wDev = m.right - m.left + 1;
console.log(
  `the part ${m.w} x ${m.h} texels at ${m.k.toFixed(2)} a metre; the figure alone (pixels that differ with and without it: ${m.n}): rows ${m.top} to ${m.bot}, ${hDev} texels tall, ${wDev} wide = ${(hDev / S).toFixed(1)} x ${(wDev / S).toFixed(1)} CSS px at ${W}x${H} at ${S} (1 texel a device px)`,
);
await browser.close();
