// The index of the ships' frames for the owner (stage B, B3 part 1), in
// both variants of its opening word (development only, not part of the
// site or the tests):
//   node scripts/dev/index-shots.mjs [out-dir]
// Needs a server with the production build (BASE, http://127.0.0.1:4180);
// confirm it with served.mjs first. SIZES the sizes as WxH@scale, comma
// separated (the four sizes); VARIANTS margin,caption; SCREEN the review's
// screen of the frames (10.8, the British pass, its caption whole); HALF=1
// saves the frames of 2560 px and wider at half size (named -half). The
// folder defaults to docs/screenshots/scene-03/stage-b/index.
//
// For each variant and size: the review with the opening word, the index
// closed (index-<variant>-<W>x<H>-1-closed.png); the index open after a
// real click on its word (-2-open.png); and at 1280x720 the card of one of
// the eight ships the passes never show, opened by a real click on her name
// in the index (-3-card-<ship>.png; CARD, neptuno for the margin variant
// and spartiate for the caption one).
import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import { chromium } from "@playwright/test";
import sharp from "sharp";

const base = process.env.BASE ?? "http://127.0.0.1:4180";
const dir = process.argv[2] ?? "docs/screenshots/scene-03/stage-b/index";
const half = process.env.HALF === "1";
const screen = Number(process.env.SCREEN ?? 10.8);
const variants = (process.env.VARIANTS ?? "margin,caption").split(",");
const sizes = (
  process.env.SIZES ?? "1280x720@1.5,1920x1080@1,2560x1440@1,3440x1440@1"
)
  .split(",")
  .map((s) => {
    const m = s.match(/^(\d+)x(\d+)(?:@([\d.]+))?$/);
    if (!m) throw new Error(`a size is WxH@scale, not "${s}"`);
    return { w: Number(m[1]), h: Number(m[2]), scale: Number(m[3] ?? 1) };
  });
const cardOf = { margin: "neptuno", caption: "spartiate" };
const FLEETS_LENGTH = 18;
await mkdir(dir, { recursive: true });

const browser = await chromium.launch({ channel: "chromium" });
let failed = 0;
const shot = async (page, w, scale, name) => {
  const small = half && w >= 2560;
  const file = join(dir, small ? name.replace(/\.png$/, "-half.png") : name);
  const buffer = await page.screenshot({ path: small ? undefined : file });
  if (small)
    await sharp(buffer)
      .resize(Math.round((w * scale) / 2))
      .toFile(file);
  console.log(`  ${file}`);
};
for (const variant of variants) {
  for (const { w, h, scale } of sizes) {
    const context = await browser.newContext({
      viewport: { width: w, height: h },
      deviceScaleFactor: scale,
    });
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", (e) => errors.push(String(e)));
    await page.goto(
      `${base}/?quality=0${variant === "caption" ? "&index=caption" : ""}`,
    );
    await page.waitForFunction(
      () =>
        window.__road?.ready === true &&
        window.__fleets?.ready === true &&
        window.__fleetsIndex !== undefined,
      null,
      { timeout: 240_000 },
    );
    await page.evaluate((q) => window.__fleets.jump(q), screen / FLEETS_LENGTH);
    await page.waitForFunction(
      () => {
        const st = window.__fleets.state();
        return st.made && st.active;
      },
      null,
      { timeout: 120_000 },
    );
    await page.waitForTimeout(2500);
    await page.waitForFunction(
      () => {
        const s = window.__fleets.sprites;
        return !s || (s.queued === 0 && s.inFlight === 0);
      },
      null,
      { timeout: 60_000 },
    );
    await page.mouse.move(w / 2, h - 4);
    await page.waitForTimeout(600);
    const name = `index-${variant}-${w}x${h}`;
    console.log(`${variant} ${w}x${h}@${scale}, screen ${screen}:`);
    await shot(page, w, scale, `${name}-1-closed.png`);
    // The word that opens it, by a real click.
    const word = await page.evaluate(() => {
      const words = [...document.querySelectorAll("[data-el=index-word]")];
      for (const el of words) {
        const r = el.getBoundingClientRect();
        if (
          getComputedStyle(el).visibility === "visible" &&
          r.width > 0 &&
          r.height > 0
        )
          return [r.left + r.width / 2, r.top + r.height / 2];
      }
      return null;
    });
    if (!word) {
      failed++;
      console.log("  FAILED: no opening word in the frame");
      await context.close();
      continue;
    }
    await page.mouse.click(word[0], word[1]);
    const opened = await page
      .waitForFunction(
        () => {
          const leaf = document.querySelector("[data-el=ship-index]");
          return leaf && Number(getComputedStyle(leaf).opacity) > 0.999;
        },
        null,
        { timeout: 30_000 },
      )
      .then(
        () => true,
        () => false,
      );
    if (!opened) {
      failed++;
      console.log("  FAILED: the index did not open");
      await context.close();
      continue;
    }
    // (The pointer off the leaf's names, where a reader's might rest.)
    await page.mouse.move(w / 2, h - 4);
    await page.waitForTimeout(400);
    await shot(page, w, scale, `${name}-2-open.png`);
    if (w === 1280) {
      const ship = process.env.CARD ?? cardOf[variant];
      const spot = await page.evaluate((id) => {
        const b = document.querySelector(
          `[data-el=ship-index-name][data-ship="${id}"]`,
        );
        const r = b?.getBoundingClientRect();
        return r ? [r.left + r.width / 2, r.top + r.height / 2] : null;
      }, ship);
      if (!spot) {
        failed++;
        console.log(`  FAILED: no name of ${ship} in the index`);
      } else {
        await page.mouse.click(spot[0], spot[1]);
        const laid = await page
          .waitForFunction(
            (id) => {
              const leaf = document.querySelector("[data-el=ship-card]");
              return (
                window.__fleets.card().placed &&
                leaf?.getAttribute("data-ship") === id &&
                Number(getComputedStyle(leaf).opacity) > 0.999
              );
            },
            ship,
            { timeout: 30_000 },
          )
          .then(
            () => true,
            () => false,
          );
        if (!laid) {
          failed++;
          console.log(`  FAILED: ${ship}'s card did not open`);
        } else {
          await page.mouse.move(6, h - 6);
          await page.waitForTimeout(400);
          await shot(page, w, scale, `${name}-3-card-${ship}.png`);
        }
      }
    }
    if (errors.length) {
      failed++;
      console.log(`  page errors: ${errors.join("; ")}`);
    }
    await context.close();
  }
}
await browser.close();
if (failed) {
  console.error(`index-shots: ${failed} failed`);
  process.exit(1);
}
console.log("index-shots: every frame made");
