import { type BrowserType, expect, type Page, test } from "@playwright/test";
import { EXPECTS_CHAPTER_AWAY } from "../../src/scenes/04-expects/beats";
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

/**
 * Must match FLEETS_LENGTH in src/scenes/handoff.ts: scene 2's pin's tail,
 * scene 3's screens and scene 4's join after them (A3 part 1). Without
 * WebGL scene 3's last still stands through the join, under scene 4's
 * stage, which shows its own stills after it (A3 part 3).
 */
const FLEETS_TAIL = 19.6;

/**
 * Scene 4's room past the tail, screens: its wrapper's height (EXPECTS_LENGTH
 * and one, Scene04Expects.tsx) less what is pulled up over the tail (its
 * join, EXPECTS_JOIN in src/scenes/handoff.ts, and one).
 */
const expectsRoom = async (page: Page) =>
  (await page
    .locator("[data-scene-wrapper=expects]")
    .evaluate((el) => el.getBoundingClientRect().height / innerHeight)) -
  (1.6 + 1);

/** Scene 4's screens: to `screens` by its own map, the scrub settled. */
async function toExpects(page: Page, screens: number): Promise<void> {
  const y = await page.evaluate(
    (s) => Math.round(window.__expects?.scrollFor(s) ?? Number.NaN),
    screens,
  );
  expect(Number.isFinite(y)).toBe(true);
  await scrollToY(page, y);
  // The scrub takes 0.6 s.
  await page.waitForTimeout(1400);
}

/** To the page's end, where the closing card stands. */
async function toPageEnd(page: Page): Promise<void> {
  await scrollToY(
    page,
    await page.evaluate(
      () => document.documentElement.scrollHeight - window.innerHeight,
    ),
  );
  await page.waitForTimeout(1400);
}

/** What scene 4 shows now over its stills: each still's opacity, each caption's, its text's. */
function expectsReadout(page: Page) {
  return page.evaluate(() => {
    const op = (el: Element | null) =>
      el ? Number(getComputedStyle(el).opacity) : Number.NaN;
    const stills: Record<string, number> = {};
    for (const img of document.querySelectorAll(
      "#expects [data-expects-stills=crossfade] [data-still]",
    ))
      stills[img.getAttribute("data-still") ?? ""] = op(img);
    const captions: Record<string, number> = {};
    for (const p of document.querySelectorAll("#expects [data-caption]"))
      captions[p.getAttribute("data-caption") ?? ""] = op(p);
    const section = document.querySelector("#expects");
    return {
      mode: section?.getAttribute("data-mode") ?? null,
      top: section?.getBoundingClientRect().top ?? Number.NaN,
      wrapper:
        document.querySelector<HTMLElement>("[data-scene-wrapper=expects]")
          ?.style.display ?? "",
      canvas: op(section?.querySelector("canvas") ?? null),
      state: window.__expects?.state() ?? null,
      stills,
      captions,
      card: op(document.querySelector("#expects [data-el=card]")),
      chapter: op(document.querySelector("#expects [data-el=chapter-box]")),
      chapterScrim: op(
        document.querySelector("#expects [data-el=scrim-chapter]"),
      ),
      approach: op(
        document.querySelector(
          "#road [data-fleets-stills=crossfade] [data-still=approach]",
        ),
      ),
      date: document
        .querySelector("#expects [data-el=dateline]")
        ?.textContent?.trim(),
    };
  });
}

/** The still shown whole under the others' crossfade: the lowest shown (the one under any coming in). */
const under = (stills: Record<string, number>) =>
  Object.entries(stills).find(([, v]) => v > 0) ?? null;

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
    // The index's running head as it shows: its strength through its boxes.
    const word = document.querySelector<HTMLElement>(
      "#fleets [data-el=index-word]",
    );
    let head = word && getComputedStyle(word).visibility === "visible" ? 1 : 0;
    for (
      let e: Element | null = word;
      e && e.id !== "fleets";
      e = e.parentElement
    )
      head *= op(e);
    return {
      head,
      headScrim: op(document.querySelector("#fleets [data-el=scrim-index]")),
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

test("without WebGL scene 3 is its stills under its own text, and scene 4 follows its end", async ({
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
  // scene 4's (its stage over its own stills, A3 part 3), then the card and
  // the credits.
  const { end, max } = await page.evaluate(() => ({
    end: window.__roadScroll?.scrollFor(1) ?? Number.NaN,
    max: document.documentElement.scrollHeight - window.innerHeight,
  }));
  expect(Number.isFinite(end)).toBe(true);
  const room = await expectsRoom(page);
  expect(room).toBeGreaterThan(12);
  expect((max - end) / vh).toBeGreaterThan(FLEETS_TAIL + room);
  expect((max - end) / vh).toBeLessThan(FLEETS_TAIL + room + 1.5);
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
    // The index's running head through the review, as with the chart, on
    // its scrim at full strength (B3 part 2); nowhere else.
    if (["british", "victory", "allied", "trinidad"].includes(beat)) {
      expect(r.head, at).toBeGreaterThan(0.999);
      expect(r.headScrim, at).toBe(1);
    } else expect(r.head, at).toBe(0);
    const loaded = await page
      .locator(`#road [data-fleets-stills=crossfade] [data-still=${beat}]`)
      .evaluate((el) => (el as HTMLImageElement).naturalWidth);
    expect(loaded, at).toBeGreaterThan(0);
  }
  // No ship on a still can be clicked: the cards' hint at the end of the
  // passes' captions is hidden (globals.css), the caption itself standing;
  // the index of the ships has its word in the frame (below).
  await toScreens(11);
  const hint = page.locator(
    "#fleets [data-caption=british] [data-el=card-hint]",
  );
  await expect(hint).toHaveCount(1);
  await expect(hint).toBeHidden();
  await expect(page.locator("#fleets [data-caption=british]")).toBeVisible();
  await expect(page.locator("#fleets [data-el=index-word]")).toBeVisible();

  // A screen and a bit past the tail's end (scene 3's, and scene 4's join):
  // scene 2's stage scrolls away under scene 4's, which shows its own
  // stills (A3 part 3; the next test); the card comes after scene 4.
  await toScreens(FLEETS_TAIL + 1.2);
  expect((await road.boundingBox())?.y ?? 0).toBeLessThan(-10);
  await expect(page.locator("#expects")).toBeInViewport();
  await expect(card).not.toBeInViewport();
  r = await fleetsReadout(page);
  expect(r.stills.approach).toBe(1);
  await toPageEnd(page);
  await expect(card).toBeInViewport();
  expect(errors).toEqual([]);
});

test("without WebGL scene 4 is its stills under its own text, and the closing card follows its end", async ({
  page,
}) => {
  // The owner's order of 5 December 2026 (A3 part 3), item 6: one still a
  // beat with its caption; without WebGL the scene shows them. Scene 4's
  // stage keeps its room, its text runs by its scroll as over the
  // painting, its stills crossfade under it (layers/ExpectsStills.tsx), and
  // nothing of its director is loaded.
  test.setTimeout(180_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await open(page, "/");
  await expect(page.locator("#expects[data-mode=stills]")).toBeAttached({
    timeout: 30_000,
  });
  const stills = await page.evaluate(() => window.__expects?.stills() ?? []);
  expect(stills.map((s) => s.id)).toEqual([
    "expects",
    "firstGun",
    "sovereign",
    "underFire",
    "stern",
    "broadside",
  ]);
  // Its captions, by still (the stills' module: one still a beat).
  const captionsOf: Record<string, string[]> = {
    expects: ["expects", "confides"],
    firstGun: ["firstGun"],
    sovereign: ["sovereign"],
    underFire: ["underFire", "rigging", "quarterdeck"],
    stern: ["stern"],
    broadside: ["broadside"],
  };

  // Scene 3's last frame, held: its still alone, nothing of scene 4's yet.
  await toExpects(page, 0.2);
  let r = await expectsReadout(page);
  expect(r.mode).toBe("stills");
  expect(r.approach).toBe(1);
  expect(Object.values(r.stills).every((v) => v === 0)).toBe(true);

  // Each still at its screen: whole, alone, under one of its captions, the
  // date line with the hour, the chapter marker on its scrim at full
  // strength; the stage stuck at the window's top; no director.
  for (const { id, at } of stills) {
    await toExpects(page, at);
    r = await expectsReadout(page);
    const where = `${id} at screen ${at.toFixed(2)}`;
    expect(r.wrapper, where).toBe("block");
    expect(r.top, where).toBeCloseTo(0, 0);
    expect(r.stills[id], where).toBe(1);
    expect(
      Object.entries(r.stills).filter(([s, v]) => s !== id && v > 0),
      where,
    ).toEqual([]);
    const shown = Object.entries(r.captions).filter(([, v]) => v > 0);
    expect(shown.length, where).toBe(1);
    expect(captionsOf[id], where).toContain(shown[0][0]);
    expect(shown[0][1], where).toBe(1);
    expect(r.card, where).toBe(1);
    // The marker shows on its scrim, but where it is away over the ships
    // (session 99, the owner's answer 1 of 7 December 2026: beat 4's close
    // view and beat 7; `EXPECTS_CHAPTER_AWAY`): there neither its words nor
    // its scrim show (beat 4's still and beat 7's stand in those screens).
    const away = EXPECTS_CHAPTER_AWAY.some(
      ([, o1, b0]) => at >= o1 && at <= b0,
    );
    expect(r.chapter, where).toBe(away ? 0 : 1);
    expect(r.chapterScrim, where).toBe(1);
    expect(r.canvas, where).toBe(0);
    expect(r.state?.loaded, where).toBe(false);
    expect(r.date, where).toMatch(
      /^21 October 1805, (\d{1,2}\.\d\d [ap]\.m\.|noon)$/,
    );
    const loaded = await page
      .locator(`#expects [data-expects-stills=crossfade] [data-still=${id}]`)
      .evaluate((el) => (el as HTMLImageElement).naturalWidth);
    expect(loaded, where).toBeGreaterThan(0);
  }

  // Every caption, where it stands whole, over its own still, whole and
  // alone (a still's later captions too: beat 1's and beat 4's).
  for (const { id, captions } of stills)
    for (const caption of captions) {
      const at = (caption.whole[0] + caption.whole[1]) / 2;
      await toExpects(page, at);
      r = await expectsReadout(page);
      const where = `${caption.id} at screen ${at.toFixed(2)}`;
      expect(captionsOf[id], where).toContain(caption.id);
      expect(r.captions[caption.id], where).toBe(1);
      expect(r.stills[id], where).toBe(1);
      expect(
        Object.entries(r.stills).filter(([s, v]) => s !== id && v > 0),
        where,
      ).toEqual([]);
    }

  // The end: the closing card after scene 4, the end's still the last seen
  // (at its own screen, read off the page: A3 part 3 retimed beat 4, and
  // screen 15 is beat 4's last caption now).
  const last = stills[stills.length - 1];
  await toExpects(page, last.at);
  r = await expectsReadout(page);
  expect(last.id).toBe("broadside");
  expect(r.stills.broadside).toBe(1);
  await toPageEnd(page);
  await expect(
    page.getByRole("heading", { name: "To be continued" }),
  ).toBeInViewport();
  expect(errors).toEqual([]);
});

/** Scene 3's screens over its stills: to `screens`, the scrub settled. */
async function toFleets(page: Page, screens: number): Promise<void> {
  const y = await page.evaluate(
    (s) =>
      Math.round(
        (window.__roadScroll?.scrollFor(1) ?? Number.NaN) +
          s * window.innerHeight,
      ),
    screens,
  );
  expect(Number.isFinite(y)).toBe(true);
  await scrollToY(page, y);
  // The scrub takes 0.6 s.
  await page.waitForTimeout(1400);
}

/** What the keyboard's focus is on: its `data-el`, and its ship's id. */
const focusOn = (page: Page) =>
  page.evaluate(() => ({
    el: document.activeElement?.getAttribute("data-el") ?? null,
    ship: document.activeElement?.getAttribute("data-ship") ?? null,
    connected: document.activeElement?.isConnected ?? false,
  }));

/**
 * Over the stills, through the review: the index opened by its running head
 * (a click, Enter), and a name opening her card at once in the frame's
 * middle, with no camera; Escape closes each, the focus back on the running
 * head, the scroll unmoved. `ship`: her id and her printed name.
 */
async function indexAndCard(
  page: Page,
  ship: { id: string; name: string },
): Promise<void> {
  const word = page.locator("#fleets [data-el=index-word]");
  const leaf = page.locator("#fleets [data-el=ship-index]");
  const card = page.locator("#fleets [data-el=ship-card]");
  await expect(word).toBeVisible();
  const y = await page.evaluate(() => window.scrollY);
  const shown = (el: Element | null) => {
    let o = 1;
    for (let e = el; e; e = e.parentElement)
      o *= Number(getComputedStyle(e).opacity);
    return el ? o : 0;
  };
  // By a click, and Escape.
  await word.click();
  await expect(leaf).toHaveAttribute("role", "dialog");
  await expect.poll(() => leaf.evaluate(shown)).toBeGreaterThan(0.999);
  expect(await page.evaluate(() => window.__fleetsIndex?.state().open)).toBe(
    true,
  );
  await page.keyboard.press("Escape");
  await expect(leaf).toHaveCount(0);
  expect((await focusOn(page)).el).toBe("index-word");
  // Let go once the wheel has been still.
  await expect
    .poll(() => page.evaluate(() => window.__fleetsStills?.card().held))
    .toBe(false);
  // By the keyboard, and a name: her card, at once, no camera.
  await word.focus();
  await page.keyboard.press("Enter");
  await expect.poll(() => leaf.evaluate(shown)).toBeGreaterThan(0.999);
  await leaf
    .locator(`[data-el=ship-index-name][data-ship="${ship.id}"]`)
    .click();
  await expect(card).toHaveAttribute("data-ship", ship.id);
  await expect.poll(() => card.evaluate(shown)).toBeGreaterThan(0.999);
  await expect(card.locator("[data-el=ship-card-name]")).toContainText(
    ship.name,
  );
  expect(await page.evaluate(() => window.__fleets)).toBeUndefined();
  // The leaf whole in the frame and centred in it; the caption and the
  // chapter marker out under it, the running head too.
  const box = await card.boundingBox();
  const vw = page.viewportSize()?.width ?? 1280;
  const vh = page.viewportSize()?.height ?? 720;
  const frame = await page.locator("#fleets").boundingBox();
  const W = frame?.width ?? vw;
  expect(box).not.toBeNull();
  if (box) {
    expect(box.x).toBeGreaterThan(0);
    expect(box.y).toBeGreaterThan(0);
    expect(box.x + box.width).toBeLessThan(W);
    expect(box.y + box.height).toBeLessThan(vh);
    expect(Math.abs(box.x - (W - box.x - box.width))).toBeLessThan(1.5);
    expect(Math.abs(box.y - (vh - box.y - box.height))).toBeLessThan(1.5);
  }
  expect(
    await page.locator("#fleets [data-el=card-inner]").evaluate(shown),
  ).toBeLessThan(0.001);
  expect(await word.evaluate(shown)).toBeLessThan(0.001);
  expect((await focusOn(page)).el).toMatch(/^ship-card/);
  await page.keyboard.press("Escape");
  await expect(card).toHaveCount(0);
  expect((await focusOn(page)).el).toBe("index-word");
  expect(await page.evaluate(() => window.scrollY)).toBeCloseTo(y, 0);
  await expect
    .poll(() => page.evaluate(() => window.__fleetsStills?.card().held))
    .toBe(false);
}

test("without WebGL the index of the ships and the ships' cards open over scene 3's stills, without a camera", async ({
  page,
}) => {
  // The owner's order of 30 November 2026 (B3 part 2), point 1.
  test.setTimeout(180_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await open(page, "/");
  await expect(page.locator("#fleets[data-mode=stills]")).toBeAttached({
    timeout: 30_000,
  });
  await toFleets(page, 11);
  // The French Neptune, of the two: her own card.
  await indexAndCard(page, { id: "neptune-fr", name: "Neptune" });
  await indexAndCard(page, { id: "victory", name: "Victory" });
  // A turn of the wheel closes a card and scrolls nothing; so does a click
  // elsewhere.
  const y = await page.evaluate(() => window.scrollY);
  for (const how of ["wheel", "click"]) {
    await page.locator("#fleets [data-el=index-word]").click();
    await page
      .locator(
        '#fleets [data-el=ship-index-name][data-ship="santisima-trinidad"]',
      )
      .click();
    await expect(page.locator("#fleets [data-el=ship-card]")).toHaveAttribute(
      "data-ship",
      "santisima-trinidad",
    );
    await page.mouse.move(60, 360);
    if (how === "wheel") await page.mouse.wheel(0, 120);
    else await page.mouse.click(60, 360);
    await expect(page.locator("#fleets [data-el=ship-card]")).toHaveCount(0);
    await expect
      .poll(() => page.evaluate(() => window.__fleetsStills?.card().held))
      .toBe(false);
    expect(await page.evaluate(() => window.scrollY), how).toBeCloseTo(y, 0);
  }
  // Outside the review the running head is gone and nothing opens.
  await toFleets(page, 8.7);
  await expect(page.locator("#fleets [data-el=index-word]")).toBeHidden();
  expect(await page.evaluate(() => window.__fleetsIndex?.open())).toBe(false);
  expect(errors).toEqual([]);
});

/**
 * The chart's context lost in the middle of scene 3 (the owner's point 4),
 * in a browser with WebGL of its own (this file's runs without it), through
 * the chart's own canvas and not given back: after the chart's wait scene 2
 * goes to its stills and scene 3 to its pinned stills, the scroll where it
 * was, a card open closed and the scroll let go; then the stills by the
 * scroll, the running head, the index, a card without a flight, Escape, and
 * the scroll on to the closing card.
 */
for (const point of [
  { name: "at the British pass", screens: 10.8, card: null },
  { name: "with a card open", screens: 10.8, card: "victory" },
] as const)
  test(`the chart's context lost mid-scene 3 ${point.name}: the page goes on over the stills`, async ({
    playwright,
    baseURL,
  }) => {
    test.setTimeout(240_000);
    // (The runner gives its browser type this file's launch options, the 3D
    // APIs off: `args` of its own, with them on.)
    const browser = await playwright.chromium.launch({
      channel: "chromium",
      args: [],
    });
    try {
      const context = await browser.newContext({
        baseURL,
        viewport: { width: 1280, height: 720 },
        deviceScaleFactor: 1.5,
      });
      const page = await context.newPage();
      const errors: string[] = [];
      page.on("pageerror", (e) => errors.push(e.message));
      await open(page, "/?quality=0");
      await page.waitForFunction(
        () => window.__road?.ready === true && window.__fleets?.ready === true,
        null,
        { timeout: 120_000 },
      );
      await toFleets(page, point.screens);
      // The director drawing the review's frame.
      await page.waitForFunction(
        () => {
          const st = window.__fleets?.state();
          return st?.made && st.active;
        },
        null,
        { timeout: 120_000 },
      );
      if (point.card) {
        // Her card after a flight, as a click on her opens it.
        expect(
          await page.evaluate(
            (id) => window.__fleets?.openCard?.(id),
            point.card,
          ),
        ).toBe(true);
        await page.waitForFunction(
          () => window.__fleets?.card?.().placed === true,
          null,
          { timeout: 120_000 },
        );
      }
      const y = await page.evaluate(() => window.scrollY);
      const lost = await page.evaluate(() => {
        const lose = document
          .querySelector<HTMLCanvasElement>("#road [data-layer=chart] canvas")
          ?.getContext("webgl2")
          ?.getExtension("WEBGL_lose_context");
        if (!lose) return false;
        lose.loseContext();
        return true;
      });
      expect(lost).toBe(true);
      await expect(page.locator("#fleets[data-mode=stills]")).toBeAttached({
        timeout: 20_000,
      });
      await page.waitForTimeout(800);
      expect(await page.evaluate(() => window.scrollY)).toBeCloseTo(y, 0);
      await expect(page.locator("#fleets [data-el=ship-card]")).toHaveCount(0);
      expect(await page.evaluate(() => window.__fleetsStills?.card())).toEqual({
        id: null,
        placed: false,
        held: false,
      });
      expect((await focusOn(page)).connected).toBe(true);
      expect(await page.evaluate(() => window.__fleets)).toBeUndefined();
      // The stills by the scroll: the review's, the index and a card.
      await toFleets(page, 11);
      expect(
        await page
          .locator("#road [data-fleets-stills=crossfade] [data-still=british]")
          .evaluate((el) => Number(getComputedStyle(el).opacity)),
      ).toBe(1);
      await indexAndCard(page, { id: "neptune-fr", name: "Neptune" });
      // On through scene 4 (its stage begun before the loss keeps its own
      // context: the test below) to the closing card.
      await toFleets(page, FLEETS_TAIL + 1.2);
      await expect(page.locator("#expects")).toBeInViewport();
      await toPageEnd(page);
      await expect(
        page.getByRole("heading", { name: "To be continued" }),
      ).toBeInViewport();
      expect(errors).toEqual([]);
    } finally {
      await browser.close();
    }
  });

/** A browser with WebGL of its own (this file's runs without it), the home page with scene 4's stage made. */
async function withScene4(
  playwright: { chromium: BrowserType },
  baseURL: string | undefined,
  run: (page: Page, errors: string[]) => Promise<void>,
): Promise<void> {
  const browser = await playwright.chromium.launch({
    channel: "chromium",
    args: [],
  });
  try {
    const context = await browser.newContext({
      baseURL,
      viewport: { width: 1280, height: 720 },
      deviceScaleFactor: 1.5,
    });
    const page = await context.newPage();
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await open(page, "/?quality=0");
    await page.waitForFunction(
      () =>
        window.__road?.ready === true &&
        window.__fleets?.ready === true &&
        !!window.__expects,
      null,
      { timeout: 120_000 },
    );
    await page.evaluate(() => window.__expects?.load());
    await expect
      .poll(() => page.evaluate(() => !!window.__expects?.stats()), {
        timeout: 120_000,
      })
      .toBe(true);
    await run(page, errors);
  } finally {
    await browser.close();
  }
}

test("scene 4's own context lost in the middle of the scene: its stills take over, the page goes on", async ({
  playwright,
  baseURL,
}) => {
  // The owner's order of 5 December 2026 (A3 part 3), item 6: a lost WebGL
  // context in the middle of scene 4, the page does not break, the stills
  // take over, as in scene 3. Lost through scene 4's own canvas in beat 2
  // and not given back: its stills at once, the scroll where it was, the
  // wrapper's room kept, the captions running on by the scroll.
  test.setTimeout(240_000);
  await withScene4(playwright, baseURL, async (page, errors) => {
    await toExpects(page, 10.4);
    await expect
      .poll(() => page.evaluate(() => window.__expects?.state().opacity))
      .toBe(1);
    const y = await page.evaluate(() => window.scrollY);
    const lost = await page.evaluate(() => {
      const lose = document
        .querySelector<HTMLCanvasElement>("#expects canvas")
        ?.getContext("webgl2")
        ?.getExtension("WEBGL_lose_context");
      if (!lose) return false;
      lose.loseContext();
      return true;
    });
    expect(lost).toBe(true);
    await expect(page.locator("#expects[data-mode=stills]")).toBeAttached({
      timeout: 5_000,
    });
    await page.waitForTimeout(800);
    expect(await page.evaluate(() => window.scrollY)).toBeCloseTo(y, 0);
    let r = await expectsReadout(page);
    expect(r.wrapper).toBe("block");
    expect(r.top).toBeCloseTo(0, 0);
    expect(r.canvas).toBe(0);
    expect(r.state?.loaded).toBe(false);
    expect(r.state?.mode).toBe("stills");
    // The still under the crossfade whole: no ground shows through.
    expect(under(r.stills)?.[1]).toBe(1);
    expect(r.card).toBe(1);
    expect(r.chapterScrim).toBe(1);
    // On by the scroll: beat 4's still under its caption.
    const stills = await page.evaluate(() => window.__expects?.stills() ?? []);
    const fire = stills.find((s) => s.id === "underFire");
    expect(fire).toBeTruthy();
    await toExpects(page, fire?.at ?? 15.4);
    r = await expectsReadout(page);
    expect(r.stills.underFire).toBe(1);
    expect(Object.entries(r.captions).filter(([, v]) => v === 1).length).toBe(
      1,
    );
    await expect
      .poll(() =>
        page
          .locator(
            "#expects [data-expects-stills=crossfade] [data-still=underFire]",
          )
          .evaluate((el) => (el as HTMLImageElement).naturalWidth),
      )
      .toBeGreaterThan(0);
    await toPageEnd(page);
    await expect(
      page.getByRole("heading", { name: "To be continued" }),
    ).toBeInViewport();
    expect(errors).toEqual([]);
  });
});

test("the chart's context lost while the reader is in scene 4: scene 4 keeps its room and its painting", async ({
  playwright,
  baseURL,
}) => {
  // Scene 2's chart, lost for good (its own wait of 4 s), sends scene 2 and
  // scene 3 to their stills; scene 4's stage, begun before, has a context
  // of its own and draws over nothing of the chart after the join: it goes
  // on, and its wrapper keeps its room (it collapsed, A3 part 2).
  test.setTimeout(240_000);
  await withScene4(playwright, baseURL, async (page, errors) => {
    await toExpects(page, 4.2);
    await expect
      .poll(() => page.evaluate(() => window.__expects?.state().opacity))
      .toBe(1);
    const y = await page.evaluate(() => window.scrollY);
    const lost = await page.evaluate(() => {
      const lose = document
        .querySelector<HTMLCanvasElement>("#road [data-layer=chart] canvas")
        ?.getContext("webgl2")
        ?.getExtension("WEBGL_lose_context");
      if (!lose) return false;
      lose.loseContext();
      return true;
    });
    expect(lost).toBe(true);
    await expect(page.locator("#fleets[data-mode=stills]")).toBeAttached({
      timeout: 20_000,
    });
    await page.waitForTimeout(800);
    expect(await page.evaluate(() => window.scrollY)).toBeCloseTo(y, 0);
    let r = await expectsReadout(page);
    expect(r.wrapper).toBe("block");
    expect(r.mode).toBeNull();
    expect(r.state?.mode).toBe("stage");
    expect(r.canvas).toBe(1);
    expect(r.top).toBeCloseTo(0, 0);
    await toExpects(page, 11.4);
    r = await expectsReadout(page);
    expect(r.state?.mode).toBe("stage");
    expect(r.canvas).toBe(1);
    expect(
      await page.evaluate(() => window.__expects?.stats()?.calls),
    ).toBeGreaterThan(3);
    await toPageEnd(page);
    await expect(
      page.getByRole("heading", { name: "To be continued" }),
    ).toBeInViewport();
    expect(errors).toEqual([]);
  });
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
