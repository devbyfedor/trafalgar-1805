import { expect, test } from "@playwright/test";
import { collectErrors, open } from "./helpers";

test.use({ reducedMotion: "reduce" });

test("reduced motion shows the static hero frame without a pin", async ({
  page,
}) => {
  const errors = collectErrors(page);
  await open(page, "/");

  await expect(page.getByRole("heading", { level: 1 })).toHaveAccessibleName(
    "Trafalgar",
  );
  await expect(page.locator("html")).not.toHaveClass(/lenis/);
  expect(await page.evaluate(() => window.__trafalgar?.scrollTriggers())).toBe(
    0,
  );
  await expect(page.locator(".pin-spacer")).toHaveCount(0);

  // No pin: scene 2, as stills with their captions, follows directly.
  const sceneBox = await page.locator("#dawn").boundingBox();
  const roadBox = await page.locator("[data-scene-wrapper=road]").boundingBox();
  expect(roadBox?.y).toBeCloseTo(
    (sceneBox?.y ?? 0) + (sceneBox?.height ?? 0),
    0,
  );
  await expect(page.locator("[data-stills=stacked]")).toBeVisible();
  await expect(page.locator("#road")).toBeHidden();

  // One still per beat, each loaded from this site, with the captions as
  // real text (docs/scene-02-brief.md, "Fallbacks and accessibility").
  const stills = page.locator("[data-stills=stacked] img");
  expect(await stills.count()).toBeGreaterThanOrEqual(7);
  // Boulogne's view from the sea follows its chart's still, under the
  // beat's caption (docs/scene-02-boulogne-brief.md, stage B).
  await expect(
    page.locator("[data-stills=stacked] figure img[data-still-sea=boulogne]"),
  ).toHaveCount(1);
  for (const img of await stills.all()) {
    await img.scrollIntoViewIfNeeded();
    await expect
      .poll(() => img.evaluate((el) => (el as HTMLImageElement).naturalWidth))
      .toBeGreaterThan(0);
  }
  await expect(page.locator("[data-stills=stacked] figcaption")).toHaveCount(5);

  // The closing card after the last still, whole and still: no letters split.
  const card = page.getByRole("heading", { name: "To be continued" });
  await card.scrollIntoViewIfNeeded();
  await expect(card).toBeInViewport();
  await expect(page.locator("#continued .title-char")).toHaveCount(0);
  for (const el of await page.locator("#continued [data-el=line]").all())
    expect(await el.evaluate((e) => getComputedStyle(e).opacity)).toBe("1");

  expect(errors).toEqual([]);
});

test("reduced motion shows scene 3's stills with their captions after scene 2's", async ({
  page,
}) => {
  const errors = collectErrors(page);
  await open(page, "/");

  // Scene 3's stills follow scene 2's directly (layers/FleetsStills.tsx):
  // its stage is not on the page, nor a pin.
  const road = page.locator("[data-stills=stacked]");
  const fleets = page.locator("[data-fleets-stills=stacked]");
  await expect(fleets).toBeVisible();
  await expect(page.locator("#fleets")).toBeHidden();
  const roadBox = await road.boundingBox();
  const fleetsBox = await fleets.boundingBox();
  expect(fleetsBox?.y).toBeCloseTo(
    (roadBox?.y ?? 0) + (roadBox?.height ?? 0),
    0,
  );

  // One still per beat after the join and the review's one per caption,
  // each loaded from this site, each with its caption as real text, in the
  // story's order.
  const beats = [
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
  const figures = fleets.locator("figure");
  await expect(figures).toHaveCount(beats.length);
  for (const [i, beat] of beats.entries()) {
    const img = figures.nth(i).locator("img");
    await expect(img).toHaveCount(1);
    await img.scrollIntoViewIfNeeded();
    await expect
      .poll(() => img.evaluate((el) => (el as HTMLImageElement).naturalWidth))
      .toBeGreaterThan(0);
    expect(
      await img.evaluate((el) => (el as HTMLImageElement).currentSrc),
    ).toContain(`/stills/scene-03/${beat}.webp`);
  }
  await expect(fleets.locator("figcaption")).toHaveCount(beats.length);
  expect(
    await fleets
      .locator("figcaption [data-caption]")
      .evaluateAll((els) => els.map((el) => el.getAttribute("data-caption"))),
  ).toEqual(beats);
  await expect(figures.nth(0).locator("figcaption")).toContainText(
    "First light, 21 October.",
  );
  // Nothing can be clicked here: the cards' hint is not shown.
  const text = await fleets.innerText();
  expect(text).toContain(
    "Nelson in the Victory leads the weather column, twelve.",
  );
  expect(text).toContain("Not one shows her colours yet.");
  expect(text).not.toContain("Click any ship");

  // The index's running head on the review's stills alone, its four (B3
  // part 2: one still a caption of the review).
  expect(
    await figures.evaluateAll((els) =>
      els
        .filter((el) => el.querySelector("[data-el=stills-index-word]"))
        .map((el) => el.getAttribute("data-still")),
    ),
  ).toEqual(
    await figures.evaluateAll((els) =>
      els
        .filter((el) => el.getAttribute("data-beat") === "review")
        .map((el) => el.getAttribute("data-still")),
    ),
  );

  // The closing card after the last still.
  const card = page.getByRole("heading", { name: "To be continued" });
  const last = await figures.nth(beats.length - 1).boundingBox();
  const cardBox = await card.boundingBox();
  expect(cardBox?.y ?? 0).toBeGreaterThan(
    (last?.y ?? 0) + (last?.height ?? 0) - 1,
  );
  await card.scrollIntoViewIfNeeded();
  await expect(card).toBeInViewport();

  expect(errors).toEqual([]);
});

test("reduced motion shows scene 4's stills with their captions after scene 3's", async ({
  page,
}) => {
  // The owner's order of 5 December 2026 (A3 part 3), item 6: one still a
  // beat with its caption, after scene 3's (04-expects/layers/
  // ExpectsStills.tsx): its stage is not on the page, nor a pin.
  const errors = collectErrors(page);
  await open(page, "/");
  const fleets = page.locator("[data-fleets-stills=stacked]");
  const expects = page.locator("[data-expects-stills=stacked]");
  await expect(expects).toBeVisible();
  await expect(page.locator("#expects")).toBeHidden();
  const fleetsBox = await fleets.boundingBox();
  const expectsBox = await expects.boundingBox();
  expect(expectsBox?.y).toBeCloseTo(
    (fleetsBox?.y ?? 0) + (fleetsBox?.height ?? 0),
    0,
  );

  // One still a beat with a caption, each loaded from this site, its
  // captions as real text, in the story's order.
  const beats = [
    "expects",
    "firstGun",
    "sovereign",
    "underFire",
    "stern",
    "broadside",
  ];
  const figures = expects.locator("figure");
  await expect(figures).toHaveCount(beats.length);
  for (const [i, beat] of beats.entries()) {
    const img = figures.nth(i).locator("img");
    await expect(img).toHaveCount(1);
    expect(await img.getAttribute("alt")).toBe("");
    await img.scrollIntoViewIfNeeded();
    await expect
      .poll(() => img.evaluate((el) => (el as HTMLImageElement).naturalWidth))
      .toBeGreaterThan(0);
    expect(
      await img.evaluate((el) => (el as HTMLImageElement).currentSrc),
    ).toContain(`/stills/scene-04/${beat}.webp`);
  }
  await expect(expects.locator("figcaption")).toHaveCount(beats.length);
  expect(
    await expects
      .locator("figcaption [data-caption]")
      .evaluateAll((els) => els.map((el) => el.getAttribute("data-caption"))),
  ).toEqual([
    "expects",
    "confides",
    "firstGun",
    "sovereign",
    "underFire",
    "rigging",
    "quarterdeck",
    "stern",
    "broadside",
  ]);
  const text = await expects.innerText();
  expect(text).toContain("England expects that every man will do his duty.");
  expect(text).toContain("Engage the enemy more closely.");

  // The closing card after the last still.
  const card = page.getByRole("heading", { name: "To be continued" });
  const last = await figures.nth(beats.length - 1).boundingBox();
  const cardBox = await card.boundingBox();
  expect(cardBox?.y ?? 0).toBeGreaterThan(
    (last?.y ?? 0) + (last?.height ?? 0) - 1,
  );
  await card.scrollIntoViewIfNeeded();
  await expect(card).toBeInViewport();
  expect(errors).toEqual([]);
});

test("reduced motion: the index of the ships and the ships' cards open from the review's stills", async ({
  page,
}) => {
  // The owner's order of 30 November 2026 (B3 part 2), point 1: on each
  // still of the review its running head; the index's leaf and a card as
  // modal dialogs fixed in the viewport, at once; Escape; the focus back
  // to the very word; the page not scrolled meanwhile.
  const errors = collectErrors(page);
  await open(page, "/");
  const figure = page
    .locator("[data-fleets-stills=stacked] figure[data-beat=review]")
    .first();
  const word = figure.locator("[data-el=stills-index-word]");
  await expect(word).toHaveCount(1);
  await expect(word).toHaveAccessibleName("Index of the ships");
  await figure.evaluate((el) =>
    window.scrollTo(0, Math.round(el.getBoundingClientRect().top + scrollY)),
  );
  await expect(word).toBeInViewport();
  const y = await page.evaluate(() => window.scrollY);
  const vw = await page.evaluate(() => document.documentElement.clientWidth);
  const vh = page.viewportSize()?.height ?? 720;
  const layer = page.locator("[data-el=stills-dialogs]");
  const leaf = layer.locator("[data-el=ship-index]");
  const card = layer.locator("[data-el=ship-card]");
  const focus = () =>
    page.evaluate(() => ({
      el: document.activeElement?.getAttribute("data-el") ?? null,
      ship: document.activeElement?.getAttribute("data-ship") ?? null,
    }));

  // By a click: the leaf where the scene lays it, the focus on the leaf
  // itself (opened by the pointer: no mark; B3 part 2's review); the keys
  // that scroll a page scroll nothing; Escape, the focus back.
  await word.click();
  await expect(leaf).toBeVisible();
  await expect(leaf).toHaveAttribute("role", "dialog");
  const box = await leaf.boundingBox();
  expect(box?.y ?? 0).toBeCloseTo(0.046 * vh, 0);
  // (4.6vw: of the viewport's width with its scroll bar; the layer, and so
  // the leaf's right, stops at the scroll bar.)
  const iw = await page.evaluate(() => window.innerWidth);
  expect(vw - (box?.x ?? 0) - (box?.width ?? 0)).toBeCloseTo(0.046 * iw, 0);
  expect((await focus()).el).toBe("ship-index");
  await page.keyboard.press("PageDown");
  await page.keyboard.press("End");
  await page.keyboard.press("Escape");
  await expect(layer).toHaveCount(0);
  expect((await focus()).el).toBe("stills-index-word");
  expect(await page.evaluate(() => window.scrollY)).toBeCloseTo(y, 0);

  // By Enter, and a name: her card, centred in the viewport, the focus on
  // its "Close"; Escape, the focus back on the word.
  await page.keyboard.press("Enter");
  await expect(leaf).toBeVisible();
  await leaf
    .locator('[data-el=ship-index-name][data-ship="neptune-fr"]')
    .click();
  await expect(card).toHaveAttribute("data-ship", "neptune-fr");
  await expect(card).toBeVisible();
  await expect(leaf).toHaveCount(0);
  await expect(card.locator("[data-el=ship-card-name]")).toContainText(
    "Neptune",
  );
  const c = await card.boundingBox();
  expect(c).not.toBeNull();
  if (c) {
    expect(Math.abs(c.x - (vw - c.x - c.width))).toBeLessThan(1.5);
    expect(Math.abs(c.y - (vh - c.y - c.height))).toBeLessThan(1.5);
  }
  // (The card takes the focus on its leaf; her name was clicked, opened by
  // the pointer, so with no mark: `keys.ts`, `focusCard`.)
  expect((await focus()).el).toBe("ship-card");
  await page.keyboard.press("ArrowDown");
  await expect(card).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(layer).toHaveCount(0);
  expect((await focus()).el).toBe("stills-index-word");

  // A turn of the wheel closes it and scrolls nothing.
  await word.click();
  await leaf.locator('[data-el=ship-index-name][data-ship="victory"]').click();
  await expect(card).toHaveAttribute("data-ship", "victory");
  await page.mouse.move(40, vh / 2);
  await page.mouse.wheel(0, 120);
  await expect(layer).toHaveCount(0);
  await page.waitForTimeout(600);
  expect(await page.evaluate(() => window.scrollY)).toBeCloseTo(y, 0);

  expect(errors).toEqual([]);
});
