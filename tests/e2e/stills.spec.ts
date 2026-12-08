import { mkdirSync } from "node:fs";
import path from "node:path";
import { expect, type Page, test } from "@playwright/test";
import sharp from "sharp";
import { open, scrollToRoad } from "./helpers";

/**
 * Renders scene 2's stills (`npm run stills`): one frame of the chart per
 * beat, from the scene itself on the home page, at 1920×1080, written as
 * WebP to public/stills/scene-02/. They stand in for the chart under
 * reduced motion and where WebGL fails (docs/scene-02-brief.md, "Fallbacks
 * and accessibility"), so the scene's own text is hidden: the captions and
 * the date line are HTML over them in every mode. Boulogne's painting is
 * hidden too: near its interlude's p it is drawn faintly ahead of the dive,
 * which is no part of the chart's frame (its own still, the view from the
 * sea, is the second test's). Each p is scrolled to by the scene's own map
 * (window.__road.scrollFor), which counts the interlude's screens. Not part
 * of `npm run check`; re-run whenever the chart's look changes (one test:
 * `npx playwright test --project=stills -g "one still per beat"`).
 */

const OUT = path.join(process.cwd(), "public", "stills", "scene-02");

/**
 * Each beat's frame: its camera settled, its caption showing. A still is
 * for readers who cannot see the motion, so it shows its beat's substance
 * (the owner's rule, session 31; the moments chosen in session 39,
 * docs/decisions.md, "Scene 2's stills by the beat's substance").
 */
const FRAMES: readonly [beat: string, p: number][] = [
  ["transition", 0.085],
  ["boulogne", 0.215],
  ["chase", 0.41],
  // Inside the firing: the two lines in their smoke, both squadrons named.
  ["finisterre", 0.54],
  // The relay: the whole chain from the frigates off Cádiz, their hoists
  // and guns, out to the ships of the line taking the signal seaward.
  ["cadiz", 0.783],
  // The night: the fleets closing off Cape Trafalgar, their lanterns lit.
  ["night", 0.945],
];

/**
 * Each frame is come to as a reader comes to it, scrolling forward: the
 * scroll stops this much of p short first. A fleet's label takes a place
 * only with ample room and keeps it with less (HeadLabels.ts), so a frame
 * jumped to from far off can lack a label a reader sees there ("Villeneuve,
 * 33 sail" at the relay's 0.783, even after 6 s). Boulogne's interlude (at
 * 0.21) lies outside every run-up.
 */
const RUN_UP = 0.003;

test("renders one still per beat", async ({ page }) => {
  test.setTimeout(300_000);
  await open(page, "/");
  // The glyph layout's tables baked for this viewport, as the frames read them.
  await page.waitForFunction(
    () => window.__road?.ready && window.__road.baked,
    null,
    { timeout: 180_000 },
  );
  await page.addStyleTag({
    content:
      "#road [data-layer=text], #road [data-layer=sea] { visibility: hidden !important; }",
  });
  for (const [beat, p] of FRAMES) {
    await scrollToRoad(page, p - RUN_UP);
    // Long enough for a label to take its place and hold it (1 s).
    await page.waitForTimeout(1500);
    await scrollToRoad(page, p);
    // The scrub settles over 0.6 s; then a few frames of the chart.
    await page.waitForTimeout(1800);
    const png = await page.locator("#road").screenshot({ type: "png" });
    await sharp(png)
      .webp({ quality: 80, effort: 6, smartSubsample: true })
      .toFile(path.join(OUT, `${beat}.webp`));
  }
});

/**
 * Scene 3's stills (layers/FleetsStills.tsx), one per beat after the join
 * and the review's one per caption (the join is scene 2's last frame, whose
 * still is scene 2's night; layers/stills.ts, FLEETS_STILLS), from
 * the scene itself on the home page at 1920×1080, written as WebP to
 * public/stills/scene-03/. As scene 2's: every HTML text hidden (scene 3's
 * text layer and scene 2's, with their scrims), everything drawn on the
 * chart kept (the ships' drawings, the hoists, the plan's ink and its
 * admirals' names, the ships' names, the fleets' labels). Each frame by its
 * beat's substance, as scene 2's (the owner's rule: a still is for a reader
 * who sees nothing else), at a screen of the scene's scroll
 * (`roadHandoff.screens`, 0 to FLEETS_STORY; beats.ts) chosen by looking
 * (B3 part 1; the hours by `fleetsClock`). Not part of `npm run check`.
 */
const FLEETS_OUT = path.join(process.cwd(), "public", "stills", "scene-03");
const FLEETS_FRAMES: readonly [still: string, screens: number][] = [
  // The low view at the way down's end (6.40), the colour come in and the
  // flags in theirs: the Victory under her hoist, the frigates, the combined
  // fleet's line on the horizon, the sun up.
  ["dawn", 3.15],
  // The weather column drawing out toward the enemy, about 7.25: the
  // Victory, the Agamemnon, the Téméraire and the Neptune as drawings
  // spread across the frame under all sail, the combined fleet's whole
  // line on the horizon, the sun just out of the frame. (At 3.75, under
  // Nelson's hoist for the course east, the still was all but the dawn's:
  // the Victory under a hoist against the sunrise; the dawn's caption has
  // the signals, the columns' the fleet drawing out. The two bodies cannot
  // be told apart from here at any screen of the beat: the lee column is
  // a few specks ahead.)
  ["columns", 4.8],
  // From the height over the combined fleet as it wears (8.15 to 8.45), the
  // signal to wear still up on the Bucentaure (6.00 to 6.24), about 8.20.
  ["wear", 6.2],
  // The plan in ink whole at 10.30, both arrows and both admirals' names
  // in, the combined fleet's label.
  ["plan", 9.2],
  // The review, one still for each of its captions (B3 part 2, the owner's
  // point 5), each from the stretch where its caption stands whole
  // (beats.ts, FLEETS_CAPTIONS):
  // the pass along the British columns at 11.00 (the lee column near, the
  // weather column beyond), the ships' names standing (B3 part 1's
  // review.webp, its file renamed);
  ["british", 11.0],
  // the Victory's close-up (12.4 to 12.95, the camera at rest on her bow):
  // her paint "a la Nelson", black with ochre bands and black port lids,
  // the royal arms at her head;
  ["victory", 12.6],
  // the allied pass (13.8 to 14.5): the combined fleet's line running to
  // the horizon, French and Spanish ships of the line under their names
  // (San Juan Nepomuceno, Algésiras, Achille, Berwick), the Príncipe de
  // Asturias near on the right; allied ships under the caption about the
  // allied fleet. (At 13.85 a name was still coming in. At 14.15, the
  // fuller line, and at 14.3, B3 part 1's candidate, the two takes of a
  // run differed in 4 to 130 pixels of the ships in most of a dozen tries,
  // at 14.0 in none of five: B3 part 2.)
  ["allied", 14.0],
  // the Santísima Trinidad's close-up (15.55 to 16.0, the camera at rest):
  // her four tiers, the white carving of the Holy Trinity at her head, the
  // Héros and the San Francisco de Asís beyond.
  ["trinidad", 15.75],
  // The columns coming down on the allied line at the scene's end, 11.40.
  ["approach", 17.95],
];
/** Must match FLEETS_STORY in src/scenes/handoff.ts: scene 3's own screens. */
const FLEETS_SCREENS = 18;
/**
 * The way to each frame, as a reader scrolls it: forward in steps of this
 * many screens, each drawn for a while by the page's own loop, so the
 * fleets' labels and the ships' names take the places a reader sees.
 */
const WALK_STEP = 0.1;
const WALK_MS = 150;
/** The second take comes to its frame again from this many screens back. */
const RETAKE_BACK = 0.6;
/**
 * The frame's clock, seconds: once the page's own frames have settled at
 * the frame (every drawing painted, every name come in), the scene's loop
 * stands by (`__fleets.hold`) and the frame is drawn by the scene's own
 * hook (`__fleets.frameAt`) at this time, HELD_FRAMES times, with the sea
 * and the drawings at rest (`__fleets.rest`: no smear by the eye's
 * motion): the same frame whenever it is shot. The two takes of a run are
 * equal to the pixel; from run to run the lossless frames (test-results)
 * were equal, or differed in a few dozen pixels of the ships' drawings by
 * one level of one channel, the GPU's own rounding (B3 part 1; holding the
 * clock in steps through 60 frames did no better). The WebP encoder
 * spreads such a change over its blocks, so the WebPs of two runs may
 * differ more widely, by a few levels.
 */
const HELD_TIME = 3600;
const HELD_FRAMES = 6;

/** Scene 3 brought to `to` screens from `from`, forward as a reader scrolls. */
async function walk(page: Page, from: number, to: number): Promise<void> {
  const steps = Math.max(1, Math.ceil((to - from) / WALK_STEP));
  for (let k = 1; k <= steps; k++) {
    const s = from + ((to - from) * k) / steps;
    await page.evaluate((p) => window.__fleets?.jump(p), s / FLEETS_SCREENS);
    await page.waitForTimeout(WALK_MS);
  }
}

/** Every ship of the line large enough for her drawing shows it: no painter at work, none waiting. */
async function painted(page: Page): Promise<boolean> {
  return page.evaluate(() => {
    const s = window.__fleets?.sprites;
    return Boolean(
      s &&
        s.waiting === 0 &&
        s.queued === 0 &&
        s.inFlight === 0 &&
        s.pending === 0,
    );
  });
}

/** The frame at `screens`, settled and held, as raw RGBA. */
async function fleetsShot(page: Page, screens: number): Promise<Buffer> {
  await expect.poll(() => painted(page), { timeout: 120_000 }).toBe(true);
  // Long enough for a name or a label to come in whole and hold its place.
  await page.waitForTimeout(2000);
  await expect.poll(() => painted(page), { timeout: 120_000 }).toBe(true);
  await page.evaluate(
    async ([s, time, frames]) => {
      const f = window.__fleets;
      if (!f) return;
      f.hold(true);
      f.rest(true);
      const frame = () =>
        new Promise<void>((r) => requestAnimationFrame(() => r()));
      const done = () => {
        const p = f.sprites;
        return Boolean(
          p &&
            p.waiting === 0 &&
            p.queued === 0 &&
            p.inFlight === 0 &&
            p.pending === 0,
        );
      };
      for (let k = 0; k < frames; k++) {
        f.frameAt(s, time);
        await frame();
      }
      // The held frame may ask for drawings the page's own frames had not
      // (at screen 14.15 of the allied pass, B3 part 2: three queued and
      // two in flight as the hold began, every one painted within five
      // frames on a quiet machine, not within six on a busy one): drawn
      // on, held, until every one is painted, then the frames again.
      if (!done()) {
        for (let k = 0; k < 600 && !done(); k++) {
          f.frameAt(s, time);
          await frame();
        }
        for (let k = 0; k < frames; k++) {
          f.frameAt(s, time);
          await frame();
        }
      }
    },
    [screens, HELD_TIME, HELD_FRAMES] as const,
  );
  expect(await painted(page)).toBe(true);
  // Nothing of the scene's HTML in a still.
  expect(
    await page.evaluate(
      () =>
        Array.from(
          document.querySelectorAll("#fleets [data-layer=text] *"),
        ).filter((el) => getComputedStyle(el).visibility !== "hidden").length,
    ),
    "scene 3's HTML showing in a still",
  ).toBe(0);
  const png = await page.locator("#road").screenshot({ type: "png" });
  await page.evaluate(() => {
    window.__fleets?.rest(false);
    window.__fleets?.hold(false);
  });
  return png;
}

/** Pixels in which two PNG shots differ. */
async function differ(a: Buffer, b: Buffer): Promise<number> {
  const [x, y] = await Promise.all(
    [a, b].map((png) => sharp(png).ensureAlpha().raw().toBuffer()),
  );
  if (x.length !== y.length) return -1;
  let n = 0;
  for (let o = 0; o < x.length; o += 4)
    if (x[o] !== y[o] || x[o + 1] !== y[o + 1] || x[o + 2] !== y[o + 2]) n++;
  return n;
}

test("renders one still per beat of scene 3", async ({ page }) => {
  test.setTimeout(900_000);
  mkdirSync(FLEETS_OUT, { recursive: true });
  // The chart's top quality rung, pinned: the ladder steps down on a busy
  // machine's slow frames.
  await open(page, "/?quality=0");
  await page.waitForFunction(
    () => window.__road?.ready && window.__road.baked,
    null,
    { timeout: 180_000 },
  );
  // (Scene 3's text layer and everything in it: an element with a
  // visibility of its own stands through a hidden layer, and the index's
  // running head came out in the review's still that way, B3 part 1.)
  await page.addStyleTag({
    content:
      "#road [data-layer=text], #road [data-layer=sea], #fleets [data-layer=text], #fleets [data-layer=text] * { visibility: hidden !important; }",
  });
  // Scene 2's end as a reader comes to it, then on into scene 3.
  await scrollToRoad(page, 0.97);
  await page.waitForTimeout(1500);
  await scrollToRoad(page, 1);
  await page.waitForFunction(() => window.__fleets?.ready, null, {
    timeout: 180_000,
  });
  let at = 0;
  for (const [still, screens] of FLEETS_FRAMES) {
    await walk(page, at, screens);
    const first = await fleetsShot(page, screens);
    await walk(page, screens - RETAKE_BACK, screens);
    const second = await fleetsShot(page, screens);
    const changed = await differ(first, second);
    console.log(
      `scene 3, ${still} at ${screens}: the two takes differ in ${changed} pixels`,
    );
    expect(changed).toBe(0);
    // The lossless frame too, outside the repository, to compare runs by
    // (the WebP encoder's choices spread a small change over the frame).
    await sharp(first).toFile(test.info().outputPath(`${still}.png`));
    await sharp(first)
      .webp({ quality: 80, effort: 6, smartSubsample: true })
      .toFile(path.join(FLEETS_OUT, `${still}.webp`));
    at = screens;
  }
});

/**
 * Scene 4's stills (04-expects/layers/ExpectsStills.tsx), one a beat with a
 * caption (04-expects/layers/stills.ts, EXPECTS_STILLS: each one's screen of
 * the scene's scroll is read from the page, `__expects.stills()`, so a
 * retiming of the beats carries them), from the scene itself on the home
 * page at 1920×1080, written as WebP to public/stills/scene-04/. As scene
 * 3's: every HTML text hidden (scenes 2, 3 and 4's text layers and all in
 * them), the scene's painting alone; the idle clock held (`__expects.hold`)
 * so the swell, the ships' heave and the flags stand; each frame come to
 * twice, as a reader scrolls it, from two places, and the two takes equal
 * to the pixel (one position of the scroll, one frame: A3 part 1). Not part
 * of `npm run check`.
 */
const EXPECTS_OUT = path.join(process.cwd(), "public", "stills", "scene-04");
/** The idle clock's seconds the stills are drawn at. */
const EXPECTS_HELD = 2;

/** Scene 4 scrolled to `screens` at once (the page's own smooth scroll told to jump). */
async function expectsTo(page: Page, screens: number): Promise<void> {
  await page.evaluate((s) => {
    const e = window.__expects;
    if (!e) return;
    const y = Math.round(e.scrollFor(s));
    if (window.__lenis)
      window.__lenis.scrollTo(y, { immediate: true, force: true });
    else window.scrollTo(0, y);
  }, screens);
}

/** Scene 4 brought to `to` screens from `from`, forward as a reader scrolls. */
async function expectsWalk(
  page: Page,
  from: number,
  to: number,
): Promise<void> {
  const steps = Math.max(1, Math.ceil(Math.abs(to - from) / WALK_STEP));
  for (let k = 1; k <= steps; k++) {
    await expectsTo(page, from + ((to - from) * k) / steps);
    await page.waitForTimeout(WALK_MS);
  }
}

/** The scrub come to rest at `screens` and no far drawing in the making, for ten checks running. */
async function expectsSettled(page: Page, screens: number): Promise<void> {
  // The scrub takes 0.6 s.
  await page.waitForTimeout(1400);
  let calm = 0;
  for (let k = 0; k < 600 && calm < 10; k++) {
    await page.waitForTimeout(60);
    const s = await page.evaluate(() => {
      const st = window.__expects?.state();
      return st
        ? { drawing: st.drawing, screens: st.screens }
        : { drawing: true, screens: Number.NaN };
    });
    calm = !s.drawing && Math.abs(s.screens - screens) < 1e-3 ? calm + 1 : 0;
  }
  expect(calm, `scene 4 at rest at ${screens}`).toBe(10);
  await page.waitForTimeout(400);
}

test("renders one still per beat of scene 4", async ({ page }) => {
  test.setTimeout(900_000);
  mkdirSync(EXPECTS_OUT, { recursive: true });
  await open(page, "/?quality=0");
  await page.waitForFunction(
    () =>
      window.__road?.ready &&
      window.__road.baked &&
      window.__fleets?.ready &&
      !!window.__expects,
    null,
    { timeout: 240_000 },
  );
  // (An element with a visibility of its own stands through a hidden
  // layer: the layers and all in them.)
  await page.addStyleTag({
    content: [
      "#road [data-layer=text]",
      "#road [data-layer=sea]",
      "#fleets [data-layer=text]",
      "#fleets [data-layer=text] *",
      "#expects [data-layer=text]",
      "#expects [data-layer=text] *",
    ]
      .join(", ")
      .concat(" { visibility: hidden !important; }"),
  });
  // Scene 4's stage made (its director loaded and prepared), the idle clock
  // held.
  await page.evaluate((t) => {
    window.__expects?.hold(t);
    window.__expects?.load();
  }, EXPECTS_HELD);
  await expect
    .poll(
      () =>
        page.evaluate(() => ({
          made: !!window.__expects?.stats(),
          failed: window.__expects?.failed ?? true,
        })),
      { timeout: 180_000 },
    )
    .toEqual({ made: true, failed: false });
  const stills = await page.evaluate(() => window.__expects?.stills() ?? []);
  expect(stills.length).toBe(6);
  let at = 0;
  await expectsTo(page, 0);
  for (const { id, at: screens } of stills) {
    await expectsWalk(page, at, screens);
    await expectsSettled(page, screens);
    const first = await page.locator("#expects").screenshot({ type: "png" });
    await expectsWalk(page, screens - RETAKE_BACK, screens);
    await expectsSettled(page, screens);
    const second = await page.locator("#expects").screenshot({ type: "png" });
    const changed = await differ(first, second);
    const st = await page.evaluate(() => window.__expects?.state());
    console.log(
      `scene 4, ${id} at ${screens.toFixed(3)} (minute ${st?.minute.toFixed(2)}, mode ${st?.mode}): the two takes differ in ${changed} pixels`,
    );
    expect(st?.mode).toBe("stage");
    expect(changed).toBe(0);
    await sharp(first).toFile(test.info().outputPath(`${id}.png`));
    await sharp(first)
      .webp({ quality: 80, effort: 6, smartSubsample: true })
      .toFile(path.join(EXPECTS_OUT, `${id}.webp`));
    at = screens;
  }
  await page.evaluate(() => window.__expects?.hold(null));
});

/**
 * Boulogne's view from the sea (RoadStills.tsx, SEA_STILL): the painting
 * of "Boulogne from the sea" alone on its lab page (/lab/sea/), the camera
 * where the interlude's hold has it at SEA_T and the idle motion (the
 * swell, the craft's roll, the smoke) frozen at SEA_TIME seconds, so the
 * still is the same frame whenever it is rendered. The moment (session 30,
 * docs/decisions.md): the sun's last light at 0.38 of the hold, when the
 * craft and the shore still read in the warm light and the moon has risen
 * over Mont Lambert, clear of the chaloupe's rigging (through the hold the
 * main topmast's stay crosses its disc from about 0.40 to 0.58). Shot
 * at 16:9 with 2560×1440 device px (1920×1080 CSS px at 4/3), written
 * also at 1920×1080 (downsampled, so finer than the painting at that
 * size), and as a 21:9 screen shows it, 3440×1440, for wide screens. Only
 * when the painting's look changes:
 * `npx playwright test --project=stills -g "view from the sea"` (the
 * painting has no chart under it, so no WebGL is needed).
 */
const SEA_T = 0.38;
const SEA_TIME = 15;
const SEA_SHOTS: readonly {
  file: string;
  width: number;
  height: number;
  scale: number;
  /** Also written downsampled to this width, as this file. */
  small?: { width: number; file: string };
}[] = [
  {
    file: "boulogne-sea.webp",
    width: 1920,
    height: 1080,
    scale: 4 / 3,
    small: { width: 1920, file: "boulogne-sea-1920.webp" },
  },
  { file: "boulogne-sea-wide.webp", width: 3440, height: 1440, scale: 1 },
];

test("renders Boulogne's view from the sea", async ({ browser, baseURL }) => {
  test.setTimeout(300_000);
  for (const shot of SEA_SHOTS) {
    const context = await browser.newContext({
      baseURL,
      viewport: { width: shot.width, height: shot.height },
      deviceScaleFactor: shot.scale,
    });
    const page = await context.newPage();
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto(`/lab/sea/?phase=hold&t=${SEA_T}&time=${SEA_TIME}`);
    await page.addStyleTag({
      content: "[data-el=sea-lab-info] { visibility: hidden !important; }",
    });
    // Shown once every plate's rasters are painted (BoulogneSea.tsx).
    await page.waitForFunction(
      () => {
        const sea = document.querySelector("[data-layer=sea]");
        return sea !== null && getComputedStyle(sea).visibility === "visible";
      },
      null,
      { timeout: 180_000 },
    );
    await page.waitForTimeout(1500);
    const png = await page.screenshot({ type: "png" });
    expect(errors).toEqual([]);
    const webp = { quality: 86, effort: 6, smartSubsample: true } as const;
    await sharp(png).webp(webp).toFile(path.join(OUT, shot.file));
    if (shot.small)
      await sharp(png)
        .resize({ width: shot.small.width, kernel: "lanczos3" })
        .webp(webp)
        .toFile(path.join(OUT, shot.small.file));
    await context.close();
  }
});
