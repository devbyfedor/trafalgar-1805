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

  // One still per beat after the join, each loaded from this site, each
  // with its beat's captions as real text, the review's four in the
  // story's order.
  const beats = ["dawn", "columns", "wear", "plan", "review", "approach"];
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
    await figures
      .nth(4)
      .locator("figcaption [data-caption]")
      .evaluateAll((els) => els.map((el) => el.getAttribute("data-caption"))),
  ).toEqual(["british", "victory", "allied", "trinidad"]);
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

  // The index's running head on the review's still alone (B3 part 2).
  expect(
    await figures.evaluateAll((els) =>
      els
        .filter((el) => el.querySelector("[data-el=stills-index-word]"))
        .map((el) => el.getAttribute("data-still")),
    ),
  ).toEqual(
    await figures.evaluateAll((els) =>
      els
        .map((el) => el.getAttribute("data-still"))
        .filter((beat) => beat === "review"),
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
