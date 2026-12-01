// Scene 3 as its stills, for the owner's look (B3 part 1; development
// only, not part of the site or the tests):
//   node scripts/dev/stills-shots.mjs [out-dir]
// - with reduced motion, the stacked page: each of scene 3's nine figures,
//   its still with its captions (layers/FleetsStills.tsx, "stacked"),
//   named reduced-<W>x<H>-<n>-<beat>.png;
// - without WebGL (the browser's 3D APIs off), the pinned stage at each
//   beat: the still under the scene's chapter marker, date line and
//   caption, named nowebgl-<W>x<H>-<n>-<still>.png;
// - and a contact sheet of the nine stills as they are in
//   public/stills/scene-03/, contact-sheet.png.
// Needs a server with the production build (BASE, http://127.0.0.1:4183);
// confirm it with served.mjs first. SIZES as WxH@scale, comma separated
// (by default the owner's 1280x720@1.5 alone); the folder by default
// docs/screenshots/scene-03/stage-b/stills. Checks as it goes (exit 1):
// every still loaded, and in the pinned stage the beat's still whole under
// its caption.
import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import { chromium } from "@playwright/test";
import sharp from "sharp";

const base = process.env.BASE ?? "http://127.0.0.1:4183";
const dir = process.argv[2] ?? "docs/screenshots/scene-03/stage-b/stills";
const sizes = (process.env.SIZES ?? "1280x720@1.5").split(",").map((s) => {
  const m = s.match(/^(\d+)x(\d+)(?:@([\d.]+))?$/);
  if (!m) throw new Error(`a size is WxH@scale, not "${s}"`);
  return { w: Number(m[1]), h: Number(m[2]), scale: Number(m[3] ?? 1) };
});
const BEATS = [
  "dawn",
  "columns",
  "wear",
  "plan",
  "british",
  "victory",
  "allied",
  "trinidad",
  "approach",
];
/** The pinned stage's frames: the still, a screen of scene 3's scroll where its caption is whole, the caption. */
const STAGE = [
  ["dawn", 2.4, "dawn"],
  ["columns", 4.4, "columns"],
  ["wear", 6.7, "wear"],
  ["plan", 8.8, "plan"],
  ["british", 11.0, "british"],
  ["victory", 12.7, "victory"],
  ["allied", 14.2, "allied"],
  ["trinidad", 15.8, "trinidad"],
  ["approach", 17.2, "approach"],
];
await mkdir(dir, { recursive: true });
let failed = 0;
const fail = (what) => {
  failed++;
  console.log(`FAIL ${what}`);
};
const loaded = (img) =>
  img.evaluate(
    (el) =>
      new Promise((resolve) => {
        const ok = () => resolve(el.naturalWidth > 0);
        if (el.complete) ok();
        else {
          el.addEventListener("load", ok, { once: true });
          el.addEventListener("error", ok, { once: true });
        }
      }),
  );

// With reduced motion: the stacked figures.
{
  const browser = await chromium.launch({ channel: "chromium" });
  for (const { w, h, scale } of sizes) {
    const context = await browser.newContext({
      viewport: { width: w, height: h },
      deviceScaleFactor: scale,
      reducedMotion: "reduce",
    });
    const page = await context.newPage();
    await page.goto(`${base}/`);
    const figures = page.locator("[data-fleets-stills=stacked] figure");
    await figures.first().waitFor({ timeout: 60_000 });
    for (const [i, beat] of BEATS.entries()) {
      const figure = figures.nth(i);
      await figure.scrollIntoViewIfNeeded();
      const img = figure.locator("img");
      if (!(await loaded(img))) fail(`${w}x${h} stacked ${beat}: not loaded`);
      await page.waitForTimeout(300);
      const file = `reduced-${w}x${h}-${i + 1}-${beat}.png`;
      await figure.screenshot({ path: join(dir, file) });
      console.log(file);
    }
    await context.close();
  }
  await browser.close();
}

// Without WebGL: the pinned stage at each beat.
{
  const browser = await chromium.launch({
    channel: "chromium",
    args: ["--disable-3d-apis"],
  });
  for (const { w, h, scale } of sizes) {
    const context = await browser.newContext({
      viewport: { width: w, height: h },
      deviceScaleFactor: scale,
    });
    const page = await context.newPage();
    await page.goto(`${base}/`);
    await page
      .locator("#road [data-fleets-stills=crossfade] [data-still=dawn]")
      .waitFor({ state: "attached", timeout: 60_000 });
    const end = await page.evaluate(
      () => window.__roadScroll?.scrollFor(1) ?? Number.NaN,
    );
    for (const [n, [beat, screens, caption]] of STAGE.entries()) {
      await page.evaluate(
        (y) => {
          if (window.__lenis)
            window.__lenis.scrollTo(y, { immediate: true, force: true });
          else window.scrollTo(0, y);
        },
        end + screens * h,
      );
      // The scrub takes 0.6 s.
      await page.waitForTimeout(1500);
      const img = page.locator(
        `#road [data-fleets-stills=crossfade] [data-still=${beat}]`,
      );
      if (!(await loaded(img))) fail(`${w}x${h} stage ${beat}: not loaded`);
      const state = await page.evaluate(
        ([b, c]) => {
          const op = (sel) => {
            const el = document.querySelector(sel);
            return el ? Number(getComputedStyle(el).opacity) : Number.NaN;
          };
          return {
            still: op(`#road [data-fleets-stills=crossfade] [data-still=${b}]`),
            caption: op(`#fleets [data-caption=${c}]`),
            date: document
              .querySelector("#fleets [data-el=dateline]")
              ?.textContent?.trim(),
          };
        },
        [beat, caption],
      );
      if (state.still !== 1 || state.caption !== 1)
        fail(`${w}x${h} stage ${beat}/${caption}: ${JSON.stringify(state)}`);
      const file = `nowebgl-${w}x${h}-${n + 1}-${caption === beat ? beat : `${beat}-${caption}`}.png`;
      await page.screenshot({ path: join(dir, file) });
      console.log(`${file} (screen ${screens}, ${state.date})`);
    }
    await context.close();
  }
  await browser.close();
}

// The contact sheet: the nine stills as committed, 3 by 3, each 640×360
// with its beat's name under it.
{
  const W = 640;
  const H = 360;
  const GAP = 16;
  const LABEL = 34;
  const cols = 3;
  const rows = 3;
  const width = cols * W + (cols + 1) * GAP;
  const height = rows * (H + LABEL) + (rows + 1) * GAP;
  const parts = [];
  for (const [i, beat] of BEATS.entries()) {
    const x = GAP + (i % cols) * (W + GAP);
    const y = GAP + Math.floor(i / cols) * (H + LABEL + GAP);
    parts.push({
      input: await sharp(`public/stills/scene-03/${beat}.webp`)
        .resize(W, H)
        .png()
        .toBuffer(),
      left: x,
      top: y,
    });
    parts.push({
      input: Buffer.from(
        `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${LABEL}"><text x="0" y="24" font-family="Georgia, serif" font-size="20" fill="#2b2a26">${i + 1}. ${beat}</text></svg>`,
      ),
      left: x,
      top: y + H,
    });
  }
  await sharp({
    create: { width, height, channels: 3, background: "#efe6d2" },
  })
    .composite(parts)
    .png()
    .toFile(join(dir, "contact-sheet.png"));
  console.log("contact-sheet.png");
}
if (failed) {
  console.log(`${failed} checks failed`);
  process.exit(1);
}
console.log("all checks passed");
