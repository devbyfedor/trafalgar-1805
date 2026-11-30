// The fallback screen's first screen on phones and tablets, the page at its
// top, as frames to compare: the list of the ships under it (B3 part 1) must
// not change one pixel of what was there.
//
//   npm run build, serve out/ (served.mjs must print OK), then
//   node scripts/dev/phones-first-screen.mjs <dir>
//     frames of the five devices into <dir> (one PNG each)
//   node scripts/dev/phones-first-screen.mjs --compare <before-dir> <after-dir>
//     the count of differing pixels at each device; exit 1 if any differs
//
// BASE (http://127.0.0.1:4173); CHANNEL (none: Playwright's headless
// shell, in software, the same pixels take after take). Every device
// `isMobile` and `hasTouch`.

import { mkdirSync } from "node:fs";
import path from "node:path";
import { chromium } from "@playwright/test";
import sharp from "sharp";

export const FIRST_SCREEN_DEVICES = [
  { name: "phone-390x844", viewport: [390, 844], scale: 3 },
  { name: "phone-360x640", viewport: [360, 640], scale: 2 },
  { name: "tablet-820x1180", viewport: [820, 1180], scale: 2 },
  { name: "phone-landscape-844x390", viewport: [844, 390], scale: 3 },
  { name: "tablet-landscape-1180x820", viewport: [1180, 820], scale: 2 },
];

const args = process.argv.slice(2);

async function compare(beforeDir, afterDir) {
  let bad = 0;
  for (const d of FIRST_SCREEN_DEVICES) {
    const file = `${d.name}.png`;
    const read = (dir) =>
      sharp(path.join(dir, file))
        .ensureAlpha()
        .raw()
        .toBuffer({ resolveWithObject: true });
    const [a, b] = await Promise.all([read(beforeDir), read(afterDir)]);
    if (a.info.width !== b.info.width || a.info.height !== b.info.height) {
      console.log(
        `${d.name}: SIZE DIFFERS ${a.info.width}x${a.info.height} vs ${b.info.width}x${b.info.height}`,
      );
      bad += 1;
      continue;
    }
    let differ = 0;
    let most = 0;
    for (let i = 0; i < a.data.length; i += 4) {
      const delta = Math.max(
        Math.abs(a.data[i] - b.data[i]),
        Math.abs(a.data[i + 1] - b.data[i + 1]),
        Math.abs(a.data[i + 2] - b.data[i + 2]),
        Math.abs(a.data[i + 3] - b.data[i + 3]),
      );
      if (delta > 0) differ += 1;
      if (delta > most) most = delta;
    }
    console.log(
      `${d.name}: ${a.info.width}x${a.info.height} device px, ${differ} pixels differ${differ ? ` (largest difference ${most} of 255)` : ""}`,
    );
    if (differ) bad += 1;
  }
  console.log(
    bad
      ? `${bad} of ${FIRST_SCREEN_DEVICES.length} first screens differ`
      : `all ${FIRST_SCREEN_DEVICES.length} first screens identical`,
  );
  process.exit(bad ? 1 : 0);
}

async function shoot(outDir) {
  const base = process.env.BASE ?? "http://127.0.0.1:4173";
  mkdirSync(outDir, { recursive: true });
  // The headless shell, which rasterises in software: on the GPU
  // (`channel: "chromium"`) two takes of the same build differ by 1 of 255
  // in a few hundred pixels of the sky's gradients.
  const browser = await chromium.launch(
    process.env.CHANNEL ? { channel: process.env.CHANNEL } : {},
  );
  try {
    for (const d of FIRST_SCREEN_DEVICES) {
      const context = await browser.newContext({
        viewport: { width: d.viewport[0], height: d.viewport[1] },
        deviceScaleFactor: d.scale,
        isMobile: true,
        hasTouch: true,
      });
      const page = await context.newPage();
      const pending = new Set();
      page.on("request", (r) => {
        if (!/^(data|blob):/.test(r.url())) pending.add(r);
      });
      page.on("requestfinished", (r) => pending.delete(r));
      page.on("requestfailed", (r) => pending.delete(r));
      await page.goto(`${base}/`, { waitUntil: "load" });
      // Quiet for a second: the ship's art and the list (if any) mounted,
      // their chunks and faces in.
      const deadline = Date.now() + 60_000;
      let quiet = Date.now();
      while (Date.now() < deadline) {
        if (pending.size) quiet = Date.now();
        else if (Date.now() - quiet > 1000) break;
        await page.waitForTimeout(100);
      }
      await page.evaluate(() => document.fonts.ready);
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.waitForTimeout(600);
      const top = await page.evaluate(() => scrollY);
      await page.screenshot({ path: path.join(outDir, `${d.name}.png`) });
      console.log(
        `${d.name}: shot at scrollY ${top} into ${path.join(outDir, `${d.name}.png`)}`,
      );
      await context.close();
    }
  } finally {
    await browser.close();
  }
}

if (args[0] === "--compare") {
  if (args.length < 3) {
    console.error("usage: --compare <before-dir> <after-dir>");
    process.exit(2);
  }
  await compare(path.resolve(args[1]), path.resolve(args[2]));
} else {
  if (!args[0]) {
    console.error("usage: phones-first-screen.mjs <dir> | --compare <a> <b>");
    process.exit(2);
  }
  await shoot(path.resolve(args[0]));
}
