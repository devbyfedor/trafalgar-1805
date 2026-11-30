// Under each caption of scene 3 its own still, where the scene is its
// stills (B3 part 2, the owner's point 5; development only, not part of the
// site or the tests):
//   node scripts/dev/stills-captions.mjs [frames-dir]
// - Without WebGL (the browser's 3D APIs off), the pinned stage, reached by
//   the page's own scroll (scene 2's map to its end, then a viewport height
//   a screen): at five screens through the stretch where each caption
//   stands whole, and for the review's four also just inside the ends of
//   the stretch where it shows at all, the caption's own still stands whole
//   and alone (no crossfade under it) and the caption shows; at the middle
//   of each whole stretch, its still loaded.
// - With reduced motion, the stacked page: each figure's image is its
//   caption's still (`/stills/scene-03/<id>.webp`, loaded), its captions
//   the still's.
// - Frames of the review's four captions over their stills in both modes:
//   nowebgl-<W>x<H>-<id>.png (the frame) and reduced-<W>x<H>-<id>.png (the
//   figure), into the folder given (by default
//   .claude/b3p2/stills-frames, under the main tree).
// The captions' screens and the stills come from the scene's own modules
// (beats.ts, layers/stills.ts), bundled here with esbuild as the unit tests
// do. Needs a server with the production build (BASE,
// http://127.0.0.1:4183); confirm it with served.mjs first. SIZES as
// WxH@scale, comma separated (by default 1280x720@1.5,2560x1440@1). No
// timing. Exit 1 on any failure.
import { execFileSync } from "node:child_process";
import { mkdir } from "node:fs/promises";
import path from "node:path";
import { chromium } from "@playwright/test";
import { build } from "esbuild";

const base = process.env.BASE ?? "http://127.0.0.1:4183";
/** The main tree (from a helper's working copy too): where its .git is. */
const main = path.dirname(
  path.resolve(
    import.meta.dirname,
    execFileSync("git", ["rev-parse", "--git-common-dir"], {
      cwd: import.meta.dirname,
      encoding: "utf8",
    }).trim(),
  ),
);
const dir =
  process.argv[2] ?? path.join(main, ".claude", "b3p2", "stills-frames");
const sizes = (process.env.SIZES ?? "1280x720@1.5,2560x1440@1")
  .split(",")
  .map((s) => {
    const m = s.match(/^(\d+)x(\d+)(?:@([\d.]+))?$/);
    if (!m) throw new Error(`a size is WxH@scale, not "${s}"`);
    return { w: Number(m[1]), h: Number(m[2]), scale: Number(m[3] ?? 1) };
  });

const ROOT = path.resolve(import.meta.dirname, "..", "..");
const bundled = await build({
  stdin: {
    contents: `
      export { FLEETS_CAPTIONS } from "@/scenes/03-fleets/beats";
      export { FLEETS_STILLS } from "@/scenes/03-fleets/layers/stills";
    `,
    resolveDir: ROOT,
    loader: "ts",
  },
  bundle: true,
  write: false,
  format: "esm",
  platform: "node",
  tsconfig: path.join(ROOT, "tsconfig.json"),
  logLevel: "silent",
});
const { FLEETS_CAPTIONS, FLEETS_STILLS } = await import(
  `data:text/javascript;base64,${Buffer.from(bundled.outputFiles[0].text).toString("base64")}`
);

await mkdir(dir, { recursive: true });
let failed = 0;
let checks = 0;
const fail = (what) => {
  failed++;
  console.log(`FAIL ${what}`);
};
const check = (ok, what) => {
  checks++;
  if (!ok) fail(what);
};
const round = (v) => Math.round(v * 1000) / 1000;

/** The screens at which each still's caption is looked at: [screen, whole?]. */
function screensFor(still) {
  const [c0, c1, c2, c3] = FLEETS_CAPTIONS[still.captions[0]];
  const out = [0, 0.25, 0.5, 0.75, 1].map((f) => [
    round(c1 + 0.02 + (c2 - c1 - 0.04) * f),
    true,
  ]);
  // The review's four never change their still while they show at all.
  if (still.beat === "review" && c3 > c2)
    out.push([round(c0 + 0.03), false], [round(c3 - 0.03), false]);
  return out;
}

// Without WebGL: the pinned stage.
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
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto(`${base}/`);
    await page
      .locator("#road [data-fleets-stills=crossfade] [data-still=dawn]")
      .waitFor({ state: "attached", timeout: 60_000 });
    const end = await page.evaluate(
      () => window.__roadScroll?.scrollFor(1) ?? Number.NaN,
    );
    check(Number.isFinite(end), `${w}x${h}: no window.__roadScroll`);
    const ids = await page.evaluate(() =>
      [
        ...document.querySelectorAll(
          "#road [data-fleets-stills=crossfade] [data-still]",
        ),
      ].map((el) => el.getAttribute("data-still")),
    );
    check(
      ids.join() === FLEETS_STILLS.map((s) => s.id).join(),
      `${w}x${h} pinned: the stills ${ids.join()}`,
    );
    let points = 0;
    for (const still of FLEETS_STILLS) {
      const caption = still.captions[0];
      const list = screensFor(still);
      for (const [screens, whole] of list) {
        await page.evaluate(
          (y) => {
            if (window.__lenis)
              window.__lenis.scrollTo(y, { immediate: true, force: true });
            else window.scrollTo(0, y);
          },
          end + screens * h,
        );
        // The scrub takes 0.6 s.
        await page.waitForTimeout(1400);
        const r = await page.evaluate((c) => {
          const op = (el) => (el ? Number(getComputedStyle(el).opacity) : -1);
          const stills = {};
          for (const img of document.querySelectorAll(
            "#road [data-fleets-stills=crossfade] [data-still]",
          ))
            stills[img.getAttribute("data-still")] = op(img);
          const captions = {};
          for (const p of document.querySelectorAll("#fleets [data-caption]"))
            captions[p.getAttribute("data-caption")] = op(p);
          return {
            stills,
            captions,
            mode: document.querySelector("#fleets")?.getAttribute("data-mode"),
            caption: captions[c],
          };
        }, caption);
        points++;
        const at = `${w}x${h} pinned, ${caption} at screen ${screens}`;
        check(r.mode === "stills", `${at}: #fleets in mode ${r.mode}`);
        check(
          whole ? r.caption === 1 : r.caption > 0,
          `${at}: the caption at ${r.caption}`,
        );
        const shown = Object.entries(r.stills).filter(([, v]) => v > 0);
        check(
          shown.length === 1 && shown[0][0] === still.id && shown[0][1] === 1,
          `${at}: stills shown ${JSON.stringify(shown)}`,
        );
        // Every caption that shows here has this still under it.
        for (const [id, v] of Object.entries(r.captions))
          if (v > 0 && id !== caption)
            check(
              FLEETS_STILLS.find((s) => s.captions.includes(id))?.id ===
                still.id,
              `${at}: "${id}" shows too (${v}) over ${still.id}`,
            );
      }
      // At the middle of its whole stretch: its still loaded; the review's
      // in a frame.
      const [, c1, c2] = FLEETS_CAPTIONS[caption];
      const mid = round((c1 + c2) / 2);
      await page.evaluate(
        (y) => window.__lenis?.scrollTo(y, { immediate: true, force: true }),
        end + mid * h,
      );
      await page.waitForTimeout(1400);
      const loaded = await page
        .locator(
          `#road [data-fleets-stills=crossfade] [data-still="${still.id}"]`,
        )
        .evaluate((img) =>
          img.complete && img.naturalWidth > 0 ? img.currentSrc : "",
        );
      check(
        loaded.endsWith(`/stills/scene-03/${still.id}.webp`),
        `${w}x${h} pinned, ${still.id}: loaded "${loaded}"`,
      );
      if (still.beat === "review") {
        const file = `nowebgl-${w}x${h}-${still.id}.png`;
        await page.screenshot({ path: path.join(dir, file) });
        console.log(`${file} (screen ${mid})`);
      }
    }
    check(errors.length === 0, `${w}x${h} pinned: ${errors.join(" | ")}`);
    console.log(`${w}x${h} pinned: ${points} screens looked at`);
    await context.close();
  }
  await browser.close();
}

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
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto(`${base}/`);
    const figures = page.locator("[data-fleets-stills=stacked] figure");
    await figures.first().waitFor({ timeout: 60_000 });
    check(
      (await figures.count()) === FLEETS_STILLS.length,
      `${w}x${h} stacked: ${await figures.count()} figures`,
    );
    for (const [i, still] of FLEETS_STILLS.entries()) {
      const figure = figures.nth(i);
      const at = `${w}x${h} stacked, figure ${i + 1}`;
      check(
        (await figure.getAttribute("data-still")) === still.id,
        `${at}: data-still ${await figure.getAttribute("data-still")}, not ${still.id}`,
      );
      check(
        (await figure.getAttribute("data-beat")) === still.beat,
        `${at}: data-beat ${await figure.getAttribute("data-beat")}, not ${still.beat}`,
      );
      await figure.scrollIntoViewIfNeeded();
      const img = figure.locator("img");
      const src = await img.evaluate(
        (el) =>
          new Promise((resolve) => {
            const done = () =>
              resolve(el.naturalWidth > 0 ? el.currentSrc : "");
            if (el.complete) done();
            else {
              el.addEventListener("load", done, { once: true });
              el.addEventListener("error", done, { once: true });
            }
          }),
      );
      check(
        src.endsWith(`/stills/scene-03/${still.id}.webp`),
        `${at}: its image "${src}", not ${still.id}'s`,
      );
      const captions = await figure
        .locator("figcaption [data-caption]")
        .evaluateAll((els) => els.map((el) => el.getAttribute("data-caption")));
      check(
        captions.join() === still.captions.join(),
        `${at}: captions ${captions.join()} under ${still.id}`,
      );
      if (still.beat === "review") {
        await page.waitForTimeout(300);
        const file = `reduced-${w}x${h}-${still.id}.png`;
        await figure.screenshot({ path: path.join(dir, file) });
        console.log(file);
      }
    }
    check(errors.length === 0, `${w}x${h} stacked: ${errors.join(" | ")}`);
    await context.close();
  }
  await browser.close();
}

console.log(`${checks} checks, ${failed} failed`);
if (failed) process.exit(1);
console.log("all checks passed");
