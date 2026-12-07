// Scene 3's review at rest with the index closed, whole frames (the chart
// and every word over it), for holding one build's frames against
// another's with look-sets.mjs (development only, not part of the site or
// the tests; session 83, before publication: "the review's frames with the
// index closed unchanged"):
//   node scripts/dev/review-shots.mjs <out-dir>
// Needs a server with the production build (BASE, http://127.0.0.1:4180);
// confirm it with served.mjs first. SIZES the sizes as WxH@scale, comma
// separated (1280x720@1.5,1920x1080@1); SCREENS the review's screens
// (9.7,10.8,12.6,14,15.7,16.1, index-check.mjs's). Each frame is taken at
// rest: the page jumped to the screen, the scene drawing, its drawings
// made, 1.5 s and 0.3 s more, the pointer never on the page. Named
// fleets-<W>x<H>-p<screen>.png, so `PREFIX=fleets node
// scripts/dev/look-sets.mjs <main-dirs> <branch-dirs>` compares them. No
// timing. Exit 1 on a page error.
import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import { chromium } from "@playwright/test";

const base = process.env.BASE ?? "http://127.0.0.1:4180";
const dir = process.argv[2];
if (!dir) {
  console.log("usage: node scripts/dev/review-shots.mjs <out-dir>");
  process.exit(2);
}
const sizes = (process.env.SIZES ?? "1280x720@1.5,1920x1080@1")
  .split(",")
  .map((s) => {
    const m = s.match(/^(\d+)x(\d+)(?:@([\d.]+))?$/);
    if (!m) throw new Error(`a size is WxH@scale, not "${s}"`);
    return { w: Number(m[1]), h: Number(m[2]), scale: Number(m[3] ?? 1) };
  });
const screens = (process.env.SCREENS ?? "9.7,10.8,12.6,14,15.7,16.1")
  .split(",")
  .map(Number);
const FLEETS_LENGTH = 18;
await mkdir(dir, { recursive: true });
const browser = await chromium.launch({ channel: "chromium" });
let failed = 0;
for (const { w, h, scale } of sizes) {
  const context = await browser.newContext({
    viewport: { width: w, height: h },
    deviceScaleFactor: scale,
  });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto(`${base}/?quality=0`);
  await page.waitForFunction(
    () =>
      window.__road?.ready === true &&
      window.__fleets?.ready === true &&
      window.__fleetsIndex !== undefined,
    null,
    { timeout: 240_000 },
  );
  for (const screen of screens) {
    await page.evaluate((q) => window.__fleets.jump(q), screen / FLEETS_LENGTH);
    await page.waitForFunction(
      () => {
        const st = window.__fleets.state();
        return st.made && st.active;
      },
      null,
      { timeout: 120_000 },
    );
    await page.waitForTimeout(1500);
    await page.waitForFunction(
      () => {
        const s = window.__fleets.sprites;
        return !s || (s.queued === 0 && s.inFlight === 0);
      },
      null,
      { timeout: 60_000 },
    );
    // EXTRA_WAIT (ms, 0): longer at rest before the shot. From scene 3's
    // review on, scene 4 is made while the reader is there (its LOAD_AT),
    // and a drawing's last easing can then still run when the shot is taken
    // (session 100: the Prince at 1920x1080, screen 10.8, 2 levels off on
    // 353 pixels in every take, gone with 4 s more).
    await page.waitForTimeout(300 + Number(process.env.EXTRA_WAIT ?? 0));
    const open = await page.evaluate(() => window.__fleetsIndex.state().open);
    if (open) {
      failed++;
      console.log(`  FAILED: the index open at ${screen}`);
    }
    const file = join(
      dir,
      `fleets-${w}x${h}-p${screen.toFixed(2).padStart(5, "0")}.png`,
    );
    await page.screenshot({ path: file });
    console.log(`  ${file}`);
  }
  if (errors.length) {
    failed++;
    console.log(`  FAILED: page errors: ${errors.join("; ")}`);
  }
  await context.close();
}
await browser.close();
if (failed) process.exit(1);
