import { expect, type Page, test } from "@playwright/test";
import { open, scrollToY } from "./helpers";

/**
 * Scene 2 where WebGL is unavailable (docs/scene-02-brief.md, "Fallbacks
 * and accessibility"): the pinned stage shows the scene's stills, each
 * crossfading with the scroll under the scene's own captions, date line
 * and chapter marker; through Boulogne's interlude its view from the sea
 * (docs/scene-02-boulogne-brief.md, stage B) comes in over the chart's
 * still on the dive while the text steps aside, holds with the text back
 * over it and the chapter marker's scrim hidden, and goes on the rise.
 * The browser runs without its 3D APIs, so the chart fails to start.
 */
test.use({ launchOptions: { args: ["--disable-3d-apis"] } });

type Point =
  | { p: number }
  | { phase: "dive" | "hold" | "rise"; t: number; p?: undefined };

/** Scrolls to a point by the scene's own map and lets the scrub settle. */
async function scrollTo(page: Page, point: Point): Promise<void> {
  const y = await page.evaluate((pt) => {
    const map = window.__roadScroll;
    if (!map) return Number.NaN;
    return pt.p !== undefined
      ? map.scrollFor(pt.p)
      : map.scrollForInterlude("boulogne", pt.phase, pt.t);
  }, point);
  expect(Number.isFinite(y)).toBe(true);
  await scrollToY(page, y);
  // The scrub takes 0.6 s.
  await page.waitForTimeout(1400);
}

/** The opacities and states the stills and the text show now. */
function readout(page: Page) {
  return page.evaluate(() => {
    const op = (sel: string) => {
      const el = document.querySelector<HTMLElement>(sel);
      return el ? Number(getComputedStyle(el).opacity) : Number.NaN;
    };
    const scrim = document.querySelector<HTMLElement>(
      "#road [data-el=scrim-chapter]",
    );
    return {
      chart: op("#road [data-still=boulogne]"),
      chase: op("#road [data-still=chase]"),
      sea: op("#road [data-still-sea=boulogne]"),
      text: op("#road [data-layer=text]"),
      scrimHidden: scrim
        ? getComputedStyle(scrim).visibility === "hidden"
        : null,
      date: document.querySelector("#road [data-el=dateline]")?.textContent,
    };
  });
}

test("without WebGL the scene is its stills, with Boulogne's view from the sea through the interlude", async ({
  page,
}) => {
  test.setTimeout(120_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await open(page, "/");
  // The chart starts in idle time and fails: the stills take its place.
  await expect(page.locator("#road [data-still=boulogne]")).toBeAttached({
    timeout: 30_000,
  });

  // On the chart at Boulogne, before the dive: the chart's still.
  await scrollTo(page, { p: 0.2 });
  let r = await readout(page);
  expect(r.chart).toBe(1);
  expect(r.sea).toBe(0);
  expect(r.text).toBe(1);
  expect(r.date).toBe("August 1805");

  // Late in the dive the text is out and the view from the sea is coming in.
  await scrollTo(page, { phase: "dive", t: 0.7 });
  r = await readout(page);
  expect(r.text).toBeLessThan(0.05);
  expect(r.sea).toBeGreaterThan(0.2);
  expect(r.sea).toBeLessThan(1);

  // The hold: the view from the sea whole, loaded, under the text, which
  // is back, the chapter marker without its scrim.
  await scrollTo(page, { phase: "hold", t: 0.5 });
  r = await readout(page);
  expect(r.sea).toBe(1);
  expect(r.text).toBe(1);
  expect(r.scrimHidden).toBe(true);
  expect(r.date).toBe("August 1805");
  const sea = page.locator("#road [data-still-sea=boulogne] img");
  await expect
    .poll(() => sea.evaluate((el) => (el as HTMLImageElement).naturalWidth))
    .toBeGreaterThan(0);
  expect(
    await sea.evaluate((el) => (el as HTMLImageElement).currentSrc),
  ).toContain("/stills/scene-02/boulogne-sea");

  // The rise's end: the chart's still again, the scrim back.
  await scrollTo(page, { phase: "rise", t: 1 });
  r = await readout(page);
  expect(r.sea).toBe(0);
  expect(r.chart).toBe(1);
  expect(r.text).toBe(1);
  expect(r.scrimHidden).toBe(false);

  // The story goes on: the chase's still, its date.
  await scrollTo(page, { p: 0.3 });
  r = await readout(page);
  expect(r.chase).toBe(1);
  expect(r.sea).toBe(0);
  expect(r.date).toMatch(/1805/);
  expect(r.date).not.toBe("August 1805");

  expect(errors).toEqual([]);
});

/** Must match FLEETS_LENGTH in src/scenes/handoff.ts. */
const FLEETS_SCREENS = 18;

/** What scene 3 shows now over its stills: each still's opacity, its text's. */
function fleetsReadout(page: Page) {
  return page.evaluate(() => {
    const op = (el: Element | null) =>
      el ? Number(getComputedStyle(el).opacity) : Number.NaN;
    const stills: Record<string, number> = {};
    for (const img of document.querySelectorAll(
      "#road [data-fleets-stills=crossfade] [data-still]",
    ))
      stills[img.getAttribute("data-still") ?? ""] = op(img);
    const captions: Record<string, number> = {};
    for (const p of document.querySelectorAll("#fleets [data-caption]"))
      captions[p.getAttribute("data-caption") ?? ""] = op(p);
    return {
      mode: document.querySelector("#fleets")?.getAttribute("data-mode"),
      night: op(document.querySelector("#road [data-still=night]")),
      stills,
      captions,
      card: op(document.querySelector("#fleets [data-el=card]")),
      chapter: op(document.querySelector("#fleets [data-el=chapter-box]")),
      chapterScrim: op(
        document.querySelector("#fleets [data-el=scrim-chapter]"),
      ),
      roadCard: op(document.querySelector("#road [data-el=card]")),
      date: document
        .querySelector("#fleets [data-el=dateline]")
        ?.textContent?.trim(),
    };
  });
}

test("without WebGL scene 3 is its stills under its own text, and the closing card follows its end", async ({
  page,
}) => {
  // Stage A's review, 2.1, had the pin end with scene 2's story where the
  // chart can't run, for scene 3 had nothing to show there. Now scene 3
  // shows as its stills (B3 part 1): scene 2's pin keeps its tail, scene
  // 3's stills crossfade by its scroll in scene 2's stage under scene 3's
  // chapter marker, date line and captions, and the closing card follows
  // scene 3's end.
  test.setTimeout(180_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await open(page, "/");
  await expect(page.locator("#road [data-still=boulogne]")).toBeAttached({
    timeout: 30_000,
  });
  await expect(
    page.locator("#road [data-fleets-stills=crossfade] [data-still=dawn]"),
  ).toBeAttached();
  const vh = page.viewportSize()?.height ?? 720;
  const road = page.locator("#road");
  const fleets = page.locator("#fleets");
  const card = page.getByRole("heading", { name: "To be continued" });
  // The page runs on through scene 3's screens after scene 2's story, then
  // the card and the credits.
  const { end, max } = await page.evaluate(() => ({
    end: window.__roadScroll?.scrollFor(1) ?? Number.NaN,
    max: document.documentElement.scrollHeight - window.innerHeight,
  }));
  expect(Number.isFinite(end)).toBe(true);
  expect((max - end) / vh).toBeGreaterThan(FLEETS_SCREENS);
  expect((max - end) / vh).toBeLessThan(FLEETS_SCREENS + 1.5);
  const toScreens = async (screens: number) => {
    await scrollToY(page, end + screens * vh);
    // The scrub takes 0.6 s.
    await page.waitForTimeout(1400);
  };

  // Scene 2's end: its last still, its own text, nothing of scene 3's yet.
  await scrollTo(page, { p: 1 });
  expect((await road.boundingBox())?.y).toBeCloseTo(0, 0);
  await expect(card).not.toBeInViewport();
  let r = await fleetsReadout(page);
  expect(r.mode).toBe("stills");
  expect(r.night).toBe(1);
  expect(Object.values(r.stills).every((v) => v === 0)).toBe(true);
  expect(r.roadCard).toBe(1);

  // Each beat: its still whole, alone of scene 3's, under its caption, the
  // date line with the hour, the chapter marker on its scrim at full
  // strength; the stage still pinned.
  const beats: [
    beat: string,
    screens: number,
    caption: string,
    hour: string,
  ][] = [
    ["dawn", 2, "dawn", "6."],
    ["columns", 4.3, "columns", "7."],
    ["wear", 6.9, "wear", "9."],
    ["plan", 8.7, "plan", "10.30"],
    ["british", 11, "british", "11.00"],
    ["victory", 12.7, "victory", "11.00"],
    ["allied", 14.2, "allied", "11.00"],
    ["trinidad", 15.8, "trinidad", "11.00"],
    ["approach", 17.2, "approach", "11."],
  ];
  for (const [beat, screens, caption, hour] of beats) {
    await toScreens(screens);
    r = await fleetsReadout(page);
    const at = `${beat} at screen ${screens}`;
    expect((await road.boundingBox())?.y, at).toBeCloseTo(0, 0);
    expect(await fleets.isVisible(), at).toBe(true);
    expect(r.stills[beat], at).toBe(1);
    expect(
      Object.entries(r.stills).filter(([id, v]) => id !== beat && v > 0),
      at,
    ).toEqual([]);
    expect(r.captions[caption], at).toBe(1);
    expect(
      Object.entries(r.captions).filter(([id, v]) => id !== caption && v > 0),
      at,
    ).toEqual([]);
    expect(r.card, at).toBe(1);
    expect(r.roadCard, at).toBe(0);
    expect(r.chapter, at).toBe(1);
    expect(r.chapterScrim, at).toBe(1);
    expect(r.date, at).toMatch(/^21 October 1805, \d{1,2}\.\d\d a\.m\.$/);
    expect(r.date, at).toContain(`, ${hour}`);
    const loaded = await page
      .locator(`#road [data-fleets-stills=crossfade] [data-still=${beat}]`)
      .evaluate((el) => (el as HTMLImageElement).naturalWidth);
    expect(loaded, at).toBeGreaterThan(0);
  }
  // Nothing can be clicked: the cards' hint at the end of the passes'
  // captions is hidden (globals.css), the caption itself standing; and the
  // index of the ships, which flies the chart's camera, has no word in the
  // frame.
  await toScreens(11);
  const hint = page.locator(
    "#fleets [data-caption=british] [data-el=card-hint]",
  );
  await expect(hint).toHaveCount(1);
  await expect(hint).toBeHidden();
  await expect(page.locator("#fleets [data-caption=british]")).toBeVisible();
  await expect(page.locator("#fleets [data-el=index-word]")).toBeHidden();

  // A screen and a bit past scene 3's end: the stage scrolls away into the
  // card, the approach's still the last seen.
  await toScreens(FLEETS_SCREENS + 1.2);
  expect((await road.boundingBox())?.y ?? 0).toBeLessThan(-10);
  await expect(card).toBeInViewport();
  r = await fleetsReadout(page);
  expect(r.stills.approach).toBe(1);
  expect(errors).toEqual([]);
});

test.describe("on a wide screen", () => {
  test.use({ viewport: { width: 1720, height: 720 }, deviceScaleFactor: 2 });

  test("the view from the sea is the wide still", async ({ page }) => {
    test.setTimeout(120_000);
    await open(page, "/");
    await expect(page.locator("#road [data-still=boulogne]")).toBeAttached({
      timeout: 30_000,
    });
    await scrollTo(page, { phase: "hold", t: 0.5 });
    const sea = page.locator("#road [data-still-sea=boulogne] img");
    await expect
      .poll(() => sea.evaluate((el) => (el as HTMLImageElement).currentSrc))
      .toContain("/stills/scene-02/boulogne-sea-wide.webp");
  });
});
