import { expect, type Page, test } from "@playwright/test";
import { listCards, listGroups } from "../../src/scenes/03-fleets/cards/list";
import { collectErrors, collectRequests, open, settleFrames } from "./helpers";

test("a phone gets the fallback screen and no scroll machinery", async ({
  page,
}) => {
  const errors = collectErrors(page);
  const requests = collectRequests(page);
  await open(page, "/");
  await settleFrames(page, 3);

  await expect(page.locator("[data-fallback]")).toBeVisible();
  await expect(page.getByText("designed for a desktop browser")).toBeVisible();
  // Under it, on the first screen, the line that tells of the list below
  // (B3 part 2, the owner's answer 2), in the notice's face, size and colour.
  const line = page.locator("[data-el=list-notice]");
  await expect(line).toHaveText(
    "The sixty ships of the line, each with her card, are listed below.",
  );
  await expect(line).toBeInViewport({ ratio: 1 });
  const styles = await page.evaluate(() => {
    const keys = ["fontFamily", "fontSize", "color", "lineHeight"] as const;
    const read = (el: Element | null) => {
      if (!el) return null;
      const cs = getComputedStyle(el);
      return keys.map((k) => cs[k]);
    };
    const line = document.querySelector("[data-el=list-notice]");
    return [read(line?.previousElementSibling ?? null), read(line)];
  });
  expect(styles[1]).toEqual(styles[0]);
  await expect(page.locator('#dawn [data-layer="art"]')).toBeHidden();

  await expect(page.locator("html")).not.toHaveClass(/lenis/);
  expect(await page.evaluate(() => window.__trafalgar?.scrollTriggers())).toBe(
    0,
  );
  await expect(page.locator(".pin-spacer")).toHaveCount(0);

  // Still exactly one h1, kept for assistive technology.
  await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);

  // Scene 2 is not mounted and loads nothing: no chart data, no stills, no
  // 3D fonts, no chart (docs/scene-02-brief.md, "Fallbacks").
  const scene2 = requests.filter((u) =>
    ["/chart/", "/stills/", "/fonts/3d/"].some((part) => u.includes(part)),
  );
  expect(scene2, "scene 2's assets").toEqual([]);
  expect(await page.evaluate(() => window.__road === undefined)).toBe(true);
  await expect(page.locator("#road canvas")).toHaveCount(0);
  expect(errors).toEqual([]);
});

/**
 * Strings found only in what the phone must not load: three.js, the chart
 * engine, scene 3's director, the ships' data module (minified names change;
 * these do not). scripts/dev/phones-weight.mjs looks for the same.
 */
const CHART_MARKERS = [
  ["three.js", "isWebGLRenderer"],
  ["the chart engine", "half-float render targets are not supported"],
  ["scene 3's director", "scene 3: no ship"],
  ["the ships' data module", "Dictionnaire des capitaines de vaisseau"],
] as const;

/** Every script the page fetched, with its body. */
function collectScripts(page: Page): Promise<{ url: string; body: string }>[] {
  const out: Promise<{ url: string; body: string }>[] = [];
  page.on("response", (r) => {
    if (r.request().resourceType() !== "script") return;
    out.push(
      r
        .text()
        .then((body) => ({ url: r.url(), body }))
        .catch(() => ({ url: r.url(), body: "" })),
    );
  });
  return out;
}

test("under the screen, the 60 ships of the line by fleet and column, each opening her card", async ({
  page,
}) => {
  test.setTimeout(240_000);
  const errors = collectErrors(page);
  const requests = collectRequests(page);
  const scripts = collectScripts(page);
  await open(page, "/");
  const list = page.locator("[data-ship-list]");
  await expect(list).toBeVisible();
  await settleFrames(page, 3);

  // The list starts under the screen, which keeps its height.
  const screen = await page.locator("[data-fallback]").boundingBox();
  const leaf = await list.boundingBox();
  expect(screen && leaf).toBeTruthy();
  if (screen && leaf) {
    expect(screen.height).toBeCloseTo(844, 0);
    expect(leaf.y).toBeGreaterThanOrEqual(screen.y + screen.height - 0.5);
  }

  // Its heads and its three groups, in the module's order, with their sizes.
  const groups = listGroups();
  await expect(list.getByRole("heading", { level: 2 })).toHaveText(
    "The ships of the line",
  );
  await expect(list.getByRole("heading", { level: 3 })).toHaveText([
    "The British fleet",
    "The combined fleet",
  ]);
  await expect(list.getByRole("heading", { level: 4 })).toHaveText(
    groups.map((g) => g.title),
  );
  expect(groups.map((g) => g.cards.length)).toEqual([12, 15, 33]);
  for (const [i, group] of groups.entries())
    await expect(
      list.locator(`[data-list-group="${i}"] [data-list-name]`),
    ).toHaveText(group.cards.map((c) => c.name));
  await expect(list.locator("ol")).toHaveCount(3);
  await expect(list.locator("li")).toHaveCount(60);

  // Still one h1 (scene 1's, for assistive technology), and no scroll machinery.
  await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
  await expect(page.locator("html")).not.toHaveClass(/lenis/);
  expect(await page.evaluate(() => window.__trafalgar?.scrollTriggers())).toBe(
    0,
  );
  await expect(page.locator(".pin-spacer")).toHaveCount(0);

  // Every name is a row a finger can take.
  const rows = await list
    .locator("button[aria-expanded]")
    .evaluateAll((els) => els.map((el) => el.getBoundingClientRect().height));
  expect(rows).toHaveLength(60);
  expect(Math.min(...rows)).toBeGreaterThanOrEqual(44);

  // A tap opens her card under her name, with that ship's text, and nothing
  // above the name moves; a second tap or "Close" folds it.
  const cards = listCards();
  for (const [k, card] of cards.entries()) {
    const name = list.locator(`[data-list-ship="${card.id}"] button`).first();
    await name.scrollIntoViewIfNeeded();
    const before = await name.boundingBox();
    await name.tap();
    const shown = list.locator(`[data-list-card="${card.id}"]`);
    await expect(shown).toBeVisible();
    await expect(name).toHaveAttribute("aria-expanded", "true");
    const after = await name.boundingBox();
    expect(Math.abs((after?.y ?? 0) - (before?.y ?? 0)), card.id).toBeLessThan(
      1,
    );
    const text = (await shown.innerText()).replace(/\s+/g, " ");
    for (const part of [
      card.rate,
      card.captain,
      card.flag,
      card.place,
      card.battle,
      card.storm,
      card.after,
      card.doubt,
      "Close",
    ])
      if (part) expect(text, card.id).toContain(part);
    if (k === 0) {
      // With a card open: no line wider than the screen, no text under 16 px.
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      ).toBe(true);
      const smallest = await list.evaluate((root) => {
        let least = Number.POSITIVE_INFINITY;
        const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
        for (let n = walk.nextNode(); n; n = walk.nextNode()) {
          if (!n.textContent?.trim() || !n.parentElement) continue;
          least = Math.min(
            least,
            Number.parseFloat(getComputedStyle(n.parentElement).fontSize),
          );
        }
        return least;
      });
      expect(smallest).toBeGreaterThanOrEqual(16);
    }
    if (k % 2) await name.tap();
    else await shown.getByRole("button", { name: "Close" }).tap();
    await expect(shown).toHaveCount(0);
    await expect(name).toHaveAttribute("aria-expanded", "false");
  }

  // Nothing of the chart: no request for it, no script holding it.
  const chart = requests.filter((u) =>
    ["/chart/", "/stills/", "/fonts/3d/"].some((part) => u.includes(part)),
  );
  expect(chart, "the chart's assets").toEqual([]);
  const fetched = await Promise.all(scripts);
  expect(fetched.length).toBeGreaterThan(0);
  const holding = fetched.flatMap(({ url, body }) =>
    CHART_MARKERS.filter(([, marker]) => body.includes(marker)).map(
      ([what]) => `${what} in ${url}`,
    ),
  );
  expect(holding, "scripts holding the chart").toEqual([]);
  // The list's own chunk was fetched, and it is not the data module.
  expect(fetched.some(({ body }) => body.includes("data-ship-list"))).toBe(
    true,
  );
  expect(errors).toEqual([]);
});
