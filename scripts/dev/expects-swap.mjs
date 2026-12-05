// Scene 4 (A3 part 3): a near ship's change from her drawing to geometry,
// seen or not. Development only; no timing.
//   node scripts/dev/expects-swap.mjs <out-dir>
//     For each near ship that changes inside the scroll (the stage's swaps,
//     `stats().swaps`, from `nearSwap.ts`): the page at rest at her change's
//     screen (the scroll in even CSS px), the idle clock held, the frame shot
//     twice, once with her as her drawing and once as geometry (the stage's
//     probe, `window.__expectsStage.probeNear`), and the pixels that differ
//     by more than LEVELS counted: what her change shows there (her look, her
//     marks on the water, the shadow maps). 0 is the aim. The same at a
//     screen where she stands in the frame (the first after her change that
//     the stage lays her box in it), to show the count sees a change where
//     there is one. Exit 1 if any change shows.
//   node scripts/dev/expects-swap.mjs <out-dir> base
//     For a build without the swaps (before A3 part 3): each near ship's
//     crossing of 300 m found by the stage's near list (`stats().near`) to a
//     scroll pixel, the frames two CSS px either side, their difference, and
//     the same pair 0.05 screen earlier for the camera's own change.
// BASE (http://127.0.0.1:3000), W, H, S (1280, 720, 1.5), HOLD (2).

import { mkdir } from "node:fs/promises";
import path from "node:path";
import { chromium } from "@playwright/test";
import sharp from "sharp";

const base = process.env.BASE ?? "http://127.0.0.1:3000";
const [outDir, mode] = process.argv.slice(2);
if (!outDir) {
  console.log("usage: node scripts/dev/expects-swap.mjs <out-dir> [base]");
  process.exit(1);
}
const W = Number(process.env.W ?? 1280);
const H = Number(process.env.H ?? 720);
const S = Number(process.env.S ?? 1.5);
const HOLD = Number(process.env.HOLD ?? 2);
const LEVELS = 8;
await mkdir(outDir, { recursive: true });
const browser = await chromium.launch({ channel: "chromium" });
const page = await (
  await browser.newContext({
    viewport: { width: W, height: H },
    deviceScaleFactor: S,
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
console.log(`build ${buildId} at ${base}; ${W}x${H} at ${S}`);
await page.evaluate((t) => window.__expects.hold(t), HOLD);
await page.evaluate(() => window.__expects.load());
for (let k = 0; k < 1200; k++) {
  const ok = await page.evaluate(() => !!window.__expects.stats());
  if (ok) break;
  await page.waitForTimeout(100);
}
/** The scroll for a screen, in even CSS px (at a scale of 1.5 an odd pixel is half a device pixel). */
const yFor = async (s) =>
  Math.round(
    (await page.evaluate((x) => window.__expects.scrollFor(x), s)) / 2,
  ) * 2;
const scrollTo = (y) =>
  page.evaluate((to) => {
    if (window.__lenis)
      window.__lenis.scrollTo(to, { immediate: true, force: true });
    else window.scrollTo(0, to);
  }, y);
const settle = async (ms = 1300) => {
  await page.waitForTimeout(ms);
  let calm = 0;
  for (let k = 0; k < 400 && calm < 8; k++) {
    await page.waitForTimeout(50);
    const busy = await page.evaluate(() => window.__expects.state().drawing);
    calm = busy ? 0 : calm + 1;
  }
  await page.waitForTimeout(250);
};
const raw = async (png) => sharp(png).removeAlpha().raw().toBuffer();
/** Pixels that differ by more than LEVELS, and their box (device px). */
const differ = async (a, b) => {
  const [x, y] = await Promise.all([raw(a), raw(b)]);
  const w = Math.round(W * S);
  let n = 0;
  let l = Number.POSITIVE_INFINITY;
  let t = Number.POSITIVE_INFINITY;
  let r = -1;
  let bt = -1;
  for (let o = 0, i = 0; o < x.length; o += 3, i++) {
    const d = Math.max(
      Math.abs(x[o] - y[o]),
      Math.abs(x[o + 1] - y[o + 1]),
      Math.abs(x[o + 2] - y[o + 2]),
    );
    if (d <= LEVELS) continue;
    n++;
    const px = i % w;
    const py = Math.floor(i / w);
    l = Math.min(l, px);
    r = Math.max(r, px);
    t = Math.min(t, py);
    bt = Math.max(bt, py);
  }
  return { n, box: n ? [l, t, r, bt] : null };
};
const size = `${W}x${H}`;
let failed = false;

if (mode === "at") {
  // The probe at given screens (`id:screen,...` in AT): what a change there
  // would show (e.g. the old rule's, at her crossing of 300 m).
  for (const pair of (process.env.AT ?? "").split(",").filter(Boolean)) {
    const [id, at] = pair.split(":");
    await scrollTo(await yFor(Number(at)));
    await settle();
    const s = await page.evaluate(() => window.__expects.state().screens);
    const shot = async (g) => {
      await page.evaluate(
        ([x, geo]) => window.__expectsStage?.probeNear(x, geo),
        [id, g],
      );
      await page.waitForTimeout(400);
      return page.screenshot();
    };
    const a = await shot(false);
    const b = await shot(true);
    await page.evaluate(() => window.__expectsStage?.probeNear(null));
    const d = await differ(a, b);
    await sharp(a).toFile(path.join(outDir, `at-${id}-${size}-drawing.png`));
    await sharp(b).toFile(path.join(outDir, `at-${id}-${size}-geometry.png`));
    console.log(
      `${id} at ${Number(at).toFixed(3)} (at rest ${s.toFixed(4)}): drawing against geometry ${d.n} px differ${d.box ? ` (box ${d.box.join(",")})` : ""}`,
    );
  }
} else if (mode === "base") {
  // Every ship the stage builds near: her crossing by the near list.
  await scrollTo(await yFor(12.0));
  await settle();
  const isNear = async (y, id) => {
    await scrollTo(y);
    await settle(900);
    return page.evaluate((x) => window.__expects.stats().near.includes(x), id);
  };
  for (const id of [
    "redoutable",
    "bucentaure",
    "santisima-trinidad",
    "heros",
  ]) {
    let lo = await yFor(12.0);
    let hi = await yFor(14.2);
    if (await isNear(lo, id)) continue;
    if (!(await isNear(hi, id))) continue;
    while (hi - lo > 2) {
      const mid = Math.round((lo + hi) / 4) * 2;
      if (mid === lo || mid === hi) break;
      if (await isNear(mid, id)) hi = mid;
      else lo = mid;
    }
    const shot = async (y) => {
      await scrollTo(y);
      await settle();
      return page.screenshot();
    };
    const a = await shot(lo);
    const b = await shot(hi);
    const d = await differ(a, b);
    const s = await page.evaluate(() => window.__expects.state().screens);
    const back = (await yFor(s - 0.05)) - (hi - lo);
    const c0 = await shot(back);
    const c1 = await shot(back + (hi - lo));
    const c = await differ(c0, c1);
    const boxes = await page.evaluate(() => window.__expects.boxes());
    await scrollTo(hi);
    await settle();
    const her = (await page.evaluate(() => window.__expects.boxes())).find(
      (x) => x.id === id,
    );
    await sharp(a).toFile(path.join(outDir, `base-${id}-${size}-a.png`));
    await sharp(b).toFile(path.join(outDir, `base-${id}-${size}-b.png`));
    console.log(
      `${id}: drawing to geometry between ${lo} and ${hi} px (screen ${s.toFixed(4)}); ${d.n} px differ (box ${JSON.stringify(d.box)}); the camera's own over the same scroll 0.05 earlier: ${c.n} px; her box ${her ? her.box.map((v) => v.toFixed(0)).join(",") : "out of the frame"} (${boxes.length} ships in the frame)`,
    );
  }
} else {
  const first = await page.evaluate(() => window.__expects.stats().swaps);
  // Laid once drawn: go in to have the director find them.
  await scrollTo(await yFor(12.0));
  await settle();
  const swaps = await page.evaluate(() => window.__expects.stats().swaps);
  console.log(
    `swaps: ${swaps.map((w) => `${w.id} ${w.from?.toFixed?.(3) ?? w.from}..${w.to ?? "end"}${w.seenThrough ? " SEEN THROUGH" : ""}`).join("; ")}${first.length ? "" : " (none before the first draw)"}`,
  );
  const probe = async (id, geometry) => {
    await page.evaluate(
      ([x, g]) => window.__expectsStage?.probeNear(x, g),
      [id, geometry],
    );
    await page.waitForTimeout(400);
    return page.screenshot();
  };
  for (const w of swaps) {
    if (w.seenThrough) {
      failed = true;
      console.log(
        `${w.id}: no stretch out of the frame found: she changes in it`,
      );
    }
    for (const [edge, at] of [
      ["from", w.from],
      ["to", w.to],
    ]) {
      if (!(Number.isFinite(at) && at > 0)) continue;
      const y = await yFor(at);
      await scrollTo(y);
      await settle();
      const s = await page.evaluate(() => window.__expects.state().screens);
      const a = await probe(w.id, false);
      const b = await probe(w.id, true);
      await probe(null);
      const d = await differ(a, b);
      if (d.n > 0) {
        failed = true;
        await sharp(a).toFile(
          path.join(outDir, `${w.id}-${edge}-${size}-drawing.png`),
        );
        await sharp(b).toFile(
          path.join(outDir, `${w.id}-${edge}-${size}-geometry.png`),
        );
      }
      // Where she stands in the frame (the stage's box for her), after it.
      let seen = null;
      for (let k = 1; k <= 60 && !seen; k++) {
        const s2 = at + 0.02 * k;
        await scrollTo(await yFor(s2));
        await settle(700);
        const box = (await page.evaluate(() => window.__expects.boxes())).find(
          (x) => x.id === w.id,
        );
        if (box) seen = s2;
      }
      let control = "none in the frame";
      if (seen !== null) {
        await settle();
        const ca = await probe(w.id, false);
        const cb = await probe(w.id, true);
        await probe(null);
        const c = await differ(ca, cb);
        control = `${c.n} px at ${seen.toFixed(2)}`;
        await sharp(ca).toFile(
          path.join(outDir, `${w.id}-control-${size}-drawing.png`),
        );
        await sharp(cb).toFile(
          path.join(outDir, `${w.id}-control-${size}-geometry.png`),
        );
      }
      console.log(
        `${w.id} ${edge} ${at.toFixed(3)} (at rest ${s.toFixed(4)}): drawing against geometry ${d.n} px differ${d.box ? ` (box ${d.box.join(",")})` : ""}; where she is in the frame: ${control}`,
      );
    }
  }
}
if (errors.length) console.log(`page errors:\n  ${errors.join("\n  ")}`);
await browser.close();
process.exit(errors.length || failed ? 1 : 0);
