import { expect, type Page, test } from "@playwright/test";
import { shipCards } from "../../src/scenes/03-fleets/cards/card";
import { fleetsContent } from "../../src/scenes/03-fleets/content";
import { indexGroups } from "../../src/scenes/03-fleets/shiplist/entries";
import {
  HINT_SAMPLE,
  INDEX_WORDS,
} from "../../src/scenes/03-fleets/shiplist/words";
import { collectErrors, open } from "./helpers";

/**
 * Scene 3's index of the ships (stage B, B3 part 1; the owner's order of 30
 * November 2026; `src/scenes/03-fleets/shiplist/`), the short version of
 * scripts/dev/index-check.mjs: in both variants of its opening word (the
 * running head of `?index=margin`, the default, and the words in the pass
 * caption of `?index=caption`) the index opens by a real click on its word;
 * it is a labelled dialog that takes the focus, keeps Tab within it and
 * gives the focus back as Escape closes it, with the scroll where it was; it
 * lists the 60 ships of the line in the data module's order; and a click on
 * a name opens her card, from the British pass, for three ships, one of the
 * eight the passes never show among them.
 *
 * Runs on the machine's GPU (project "road"), on the production build. No
 * timing.
 */

const FLEETS_LENGTH = 18;
/** A screen of the British pass, its caption whole. */
const PASS = 10.8;

async function openFleets(page: Page, query = ""): Promise<void> {
  await open(page, `/?quality=0${query}`);
  await page.waitForFunction(
    () =>
      window.__road?.ready === true &&
      window.__fleets?.ready === true &&
      window.__fleetsIndex !== undefined,
    null,
    { timeout: 240_000 },
  );
}

/** The page at a screen of scene 3's scroll, its frame's drawings standing. */
async function toScreen(page: Page, screen: number): Promise<void> {
  await page.evaluate((q) => window.__fleets?.jump(q), screen / FLEETS_LENGTH);
  await page.waitForFunction(
    () => {
      const st = window.__fleets?.state();
      return st?.made && st.active;
    },
    null,
    { timeout: 120_000 },
  );
  await page.waitForTimeout(1500);
  await page.waitForFunction(
    () => {
      const s = window.__fleets?.sprites;
      return !s || (s.queued === 0 && s.inFlight === 0);
    },
    null,
    { timeout: 60_000 },
  );
}

/** A real click on the opening word that shows; the index's leaf in. */
async function openIndex(page: Page): Promise<void> {
  const at = await page.evaluate(() => {
    for (const el of document.querySelectorAll("[data-el=index-word]")) {
      if (getComputedStyle(el).visibility !== "visible") continue;
      const r = el.getBoundingClientRect();
      if (r.width > 0 && r.height > 0)
        return [r.left + r.width / 2, r.top + r.height / 2];
    }
    return null;
  });
  expect(at, "an opening word in the frame").not.toBeNull();
  if (!at) return;
  await page.mouse.click(at[0], at[1]);
  await page.waitForFunction(
    () => {
      const leaf = document.querySelector("[data-el=ship-index]");
      return (
        window.__fleetsIndex?.state().shown === true &&
        leaf !== null &&
        Number(getComputedStyle(leaf).opacity) > 0.999
      );
    },
    null,
    { timeout: 30_000 },
  );
}

/** Waits until the index is gone and the scroll is let go. */
async function indexGone(page: Page): Promise<void> {
  await page.waitForFunction(
    () =>
      document.querySelector("[data-el=ship-index]") === null &&
      window.__fleetsIndex?.state().open === false &&
      window.__fleets?.card?.().held === false,
    null,
    { timeout: 30_000 },
  );
}

const expectedNames = () =>
  indexGroups().flatMap((g) => g.entries.map((e) => [e.id, e.name]));

test.describe("scene 3's index of the ships", () => {
  for (const variant of ["margin", "caption"] as const)
    test(`the ${variant} variant: the index opens by a click on its word, lists the 60 in order, keeps the focus and gives it back`, async ({
      page,
    }) => {
      test.setTimeout(300_000);
      const errors = collectErrors(page);
      await openFleets(page, variant === "caption" ? "&index=caption" : "");
      await toScreen(page, PASS);
      // The pass caption: the owner's very text, or the sample in its place.
      const caption = (
        await page.locator("#fleets [data-caption=british]").textContent()
      )?.trim();
      const hinted = fleetsContent.captions.british.replace(
        "Click any ship of the line to open her card.",
        HINT_SAMPLE.join(""),
      );
      expect(caption).toBe(
        variant === "caption" ? hinted : fleetsContent.captions.british,
      );
      await expect(
        page.locator("#fleets [data-caption=british] [data-el=card-hint]"),
      ).toHaveCount(1);
      // The running head only in its variant.
      await expect(
        page.getByRole("button", { name: INDEX_WORDS.opener, exact: true }),
      ).toHaveCount(variant === "margin" ? 1 : 0);
      const y = await page.evaluate(() => window.scrollY);
      await openIndex(page);
      const dialog = page.getByRole("dialog", { name: INDEX_WORDS.title });
      await expect(dialog).toBeVisible();
      await expect(dialog).toBeFocused();
      // Three lists; the 60 names in the module's order.
      await expect(dialog.locator("ol")).toHaveCount(3);
      const names = await page.evaluate(() =>
        [...document.querySelectorAll("[data-el=ship-index-name]")].map((b) => [
          b.getAttribute("data-ship"),
          b.textContent,
        ]),
      );
      expect(names).toEqual(expectedNames());
      expect(names).toHaveLength(60);
      // Tab goes round its words: the first name, and back to "Close".
      await page.keyboard.press("Tab");
      await expect(
        dialog.getByRole("button", { name: "Victory", exact: true }),
      ).toBeFocused();
      await page.keyboard.press("Shift+Tab");
      await expect(
        dialog.getByRole("button", { name: INDEX_WORDS.close }),
      ).toBeFocused();
      // Escape: gone, the focus back on the word that opened it, the
      // scroll where it was.
      await page.keyboard.press("Escape");
      await indexGone(page);
      expect(
        await page.evaluate(
          () => document.activeElement?.getAttribute("data-el") ?? null,
        ),
      ).toBe("index-word");
      expect(await page.evaluate(() => window.scrollY)).toBe(y);
      expect(errors).toEqual([]);
    });

  test("a click on a name opens her card, as a click on her does", async ({
    page,
  }) => {
    test.setTimeout(300_000);
    const errors = collectErrors(page);
    const cards = new Map(shipCards().map((card) => [card.id, card]));
    await openFleets(page);
    await toScreen(page, PASS);
    const y = await page.evaluate(() => window.scrollY);
    // (The Neptuno leads the allied van, which the passes never show.)
    for (const id of ["neptuno", "victory", "santa-ana"]) {
      await openIndex(page);
      await page
        .locator(`[data-el=ship-index-name][data-ship="${id}"]`)
        .click();
      await page.waitForFunction(
        (id) => {
          const leaf = document.querySelector("[data-el=ship-card]");
          return (
            window.__fleets?.card?.().placed === true &&
            leaf?.getAttribute("data-ship") === id &&
            Number(getComputedStyle(leaf).opacity) > 0.999
          );
        },
        id,
        { timeout: 60_000 },
      );
      await expect(page.locator("[data-el=ship-index]")).toHaveCount(0);
      await expect(
        page.getByRole("dialog", { name: cards.get(id)?.name }),
      ).toBeFocused();
      expect(
        (await page.locator("[data-card-row=name]").textContent())?.trim(),
      ).toBe(cards.get(id)?.name);
      await page.keyboard.press("Escape");
      await page.waitForFunction(
        () => {
          const c = window.__fleets?.card?.();
          return (
            c?.phase === 0 &&
            !c.held &&
            document.querySelector("[data-el=ship-card]") === null
          );
        },
        null,
        { timeout: 30_000 },
      );
      expect(await page.evaluate(() => window.scrollY), id).toBe(y);
    }
    expect(errors).toEqual([]);
  });
});
