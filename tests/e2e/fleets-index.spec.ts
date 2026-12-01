import { expect, type Page, test } from "@playwright/test";
import { shipCards } from "../../src/scenes/03-fleets/cards/card";
import { cardNation } from "../../src/scenes/03-fleets/cards/model";
import { fleetsContent } from "../../src/scenes/03-fleets/content";
import { indexGroups } from "../../src/scenes/03-fleets/shiplist/entries";
import { INDEX_WORDS } from "../../src/scenes/03-fleets/shiplist/words";
import { collectErrors, open, settleFrames } from "./helpers";

/**
 * Scene 3's index of the ships (stage B, B3 parts 1 and 2; the owner's
 * orders of 30 November 2026; `src/scenes/03-fleets/shiplist/`), the short
 * version of scripts/dev/index-check.mjs (the mouse) and index-keys.mjs (the
 * keyboard): the index opens by a real click on its word, the running head;
 * it is a labelled modal dialog whose focus is on its first name, keeps Tab
 * within it and gives the focus back as Escape closes it, with the scroll
 * where it was; it lists the 60 ships of the line in the data module's
 * order, each name's accessible name her name and nation; a click on a name
 * opens her card, from the British pass, for three ships, one of the eight
 * the passes never show among them. By the keyboard alone (B3 part 2, the
 * owner's point 2): from the scene Tab reaches the running head, the page
 * unmoved; Enter opens the index; the arrows go by name and by column, Home
 * and End to its ends; Enter on a name flies to her and opens her card; the
 * arrows, the space bar and Page Down leave the card open and scroll
 * nothing; Tab stays in it; Escape closes it, the camera comes back, the
 * scroll is where it was, and the focus is on the running head and shows.
 * The mouse's openings show no focus mark. The six ships of three shared
 * names are told apart by a screen reader (the owner's point 3).
 *
 * Runs on the machine's GPU (project "road"), on the production build. No
 * timing.
 */

const FLEETS_LENGTH = 18;
/** A screen of the British pass, its caption whole. */
const PASS = 10.8;
/** The six ships of three shared names (`ships.data.ts`). */
const TWINS = [
  "neptune-gb",
  "neptune-fr",
  "achille-gb",
  "achille-fr",
  "swiftsure-gb",
  "swiftsure-fr",
];

async function openFleets(page: Page): Promise<void> {
  await open(page, "/?quality=0");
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

/** Waits for the index's leaf, whole. */
async function indexIn(page: Page): Promise<void> {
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
  await indexIn(page);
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

/** Waits for her card: the camera at rest in her view, her leaf laid and whole. */
async function cardLaid(page: Page, id: string): Promise<void> {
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
}

/** Waits until no card is open, the camera is the scroll's again and the scroll is let go. */
async function cardGone(page: Page): Promise<void> {
  await page.waitForFunction(
    () => {
      const c = window.__fleets?.card?.();
      return (
        c?.phase === 0 &&
        !c.held &&
        c.id === null &&
        document.querySelector("[data-el=ship-card]") === null
      );
    },
    null,
    { timeout: 30_000 },
  );
}

/** The focused element: its `data-el`, its ship, and whether it shows the focus (`:focus-visible`). */
function focused(page: Page) {
  return page.evaluate(() => {
    const a = document.activeElement;
    return {
      el: a?.getAttribute("data-el") ?? a?.tagName ?? null,
      ship: a?.getAttribute("data-ship") ?? null,
      visible: a?.matches(":focus-visible") ?? false,
    };
  });
}

/**
 * The open card's own focus mark (`ShipCardLeaf.tsx`, `FOCUS_RULE`): is the
 * card marked as focused by the keyboard, and how strong is its third rule
 * drawn (1 with the keyboard's focus on the card itself, else 0).
 */
function cardMark(page: Page) {
  return page.evaluate(() => {
    const leaf = document.querySelector("[data-el=ship-card]");
    const rule = leaf?.querySelector("[data-el=leaf-focus]");
    return {
      keyed: leaf?.hasAttribute("data-keyed") ?? false,
      rule: rule ? Number(getComputedStyle(rule).opacity) : -1,
    };
  });
}

/** The camera of the frame last drawn: the eye, the aim (world km) and the lens (degrees). */
async function camera(page: Page): Promise<number[]> {
  await page.evaluate(() => window.__fleets?.flight(true));
  await settleFrames(page, 3);
  const frames = await page.evaluate(
    () => window.__fleets?.flight(false) ?? [],
  );
  expect(frames.length).toBeGreaterThan(0);
  return frames[frames.length - 1].slice(2, 9);
}

const entries = () => indexGroups().flatMap((g) => g.entries);

test.describe("scene 3's index of the ships", () => {
  test("the index opens by a click on its word, lists the 60 in order, keeps the focus and gives it back", async ({
    page,
  }) => {
    test.setTimeout(300_000);
    const errors = collectErrors(page);
    await openFleets(page);
    await toScreen(page, PASS);
    // The pass caption: the owner's very text.
    const caption = (
      await page.locator("#fleets [data-caption=british]").textContent()
    )?.trim();
    expect(caption).toBe(fleetsContent.captions.british);
    await expect(
      page.locator("#fleets [data-caption=british] [data-el=card-hint]"),
    ).toHaveCount(1);
    // The running head, the one opening word.
    await expect(
      page.getByRole("button", { name: INDEX_WORDS.opener, exact: true }),
    ).toHaveCount(1);
    await expect(page.locator("[data-el=index-word]")).toHaveCount(1);
    const y = await page.evaluate(() => window.scrollY);
    await openIndex(page);
    const dialog = page.getByRole("dialog", { name: INDEX_WORDS.title });
    await expect(dialog).toBeVisible();
    await expect(dialog).toHaveAttribute("aria-modal", "true");
    // Opened by the mouse, its focus on the leaf itself, the labelled
    // dialog, and no mark shows (by the keyboard, on its first name: the
    // test below; B3 part 2's review).
    await expect(dialog).toBeFocused();
    expect((await focused(page)).visible, "a focus mark after a click").toBe(
      false,
    );
    // Three lists; the 60 names in the module's order, each said with her
    // nation.
    await expect(dialog.getByRole("list")).toHaveCount(3);
    await expect(dialog.getByRole("listitem")).toHaveCount(60);
    const names = await page.evaluate(() =>
      [...document.querySelectorAll("[data-el=ship-index-name]")].map((b) => [
        b.getAttribute("data-ship"),
        b.textContent,
        b.getAttribute("aria-label"),
      ]),
    );
    expect(names).toEqual(
      entries().map((e) => [e.id, e.name, `${e.name}, ${e.nation}`]),
    );
    expect(names).toHaveLength(60);
    // Tab goes round its words: its first name, the next, back, and back
    // to "Close".
    await page.keyboard.press("Tab");
    await expect(
      dialog.getByRole("button", { name: "Victory, British", exact: true }),
    ).toBeFocused();
    await page.keyboard.press("Tab");
    const second = entries()[1];
    await expect(
      dialog.getByRole("button", {
        name: `${second.name}, ${second.nation}`,
        exact: true,
      }),
    ).toBeFocused();
    await page.keyboard.press("Shift+Tab");
    await page.keyboard.press("Shift+Tab");
    await expect(
      dialog.getByRole("button", { name: INDEX_WORDS.close }),
    ).toBeFocused();
    // Escape: gone, the focus back on the word that opened it, the
    // scroll where it was.
    await page.keyboard.press("Escape");
    await indexGone(page);
    expect((await focused(page)).el).toBe("index-word");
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
      const card = cards.get(id);
      if (!card) throw new Error(`no card of ${id}`);
      const said = `${card.name}, ${cardNation(card)}`;
      await openIndex(page);
      await page
        .locator(`[data-el=ship-index-name][data-ship="${id}"]`)
        .click();
      await cardLaid(page, id);
      await expect(page.locator("[data-el=ship-card]")).toHaveCount(1);
      await expect(page.locator("[data-el=ship-index]")).toHaveCount(0);
      // Her dialog, named by her name and nation; opened by the mouse, the
      // focus on the dialog itself, and no mark.
      const dialog = page.getByRole("dialog", { name: said, exact: true });
      await expect(dialog).toBeVisible();
      await expect(dialog).toBeFocused();
      await expect(
        dialog.getByRole("button", { name: "Close", exact: true }),
      ).toHaveCSS("text-decoration-line", "none");
      expect(
        (await page.locator("[data-card-row=name]").textContent())?.trim(),
      ).toBe(card.name);
      await page.keyboard.press("Escape");
      await cardGone(page);
      expect(await page.evaluate(() => window.scrollY), id).toBe(y);
    }
    expect(errors).toEqual([]);
  });

  test("by the keyboard alone: Tab to the running head, the index, a name, her card and back", async ({
    page,
  }) => {
    test.setTimeout(300_000);
    const errors = collectErrors(page);
    await openFleets(page);
    await toScreen(page, PASS);
    const y = await page.evaluate(() => window.scrollY);
    const view = await camera(page);
    // From the scene, after a click on the chart: Tab reaches the running
    // head, which shows its focus, and the page does not move.
    await page.mouse.click(200, 400);
    await page.waitForTimeout(300);
    await page.keyboard.press("Tab");
    expect(await focused(page)).toEqual({
      el: "index-word",
      ship: null,
      visible: true,
    });
    await expect(page.locator("[data-el=index-word]")).toHaveCSS(
      "text-decoration-style",
      "double",
    );
    await page.waitForTimeout(600);
    expect(await page.evaluate(() => window.scrollY), "after Tab").toBe(y);
    // Enter opens the index, its focus on the first name, shown.
    await page.keyboard.press("Enter");
    await indexIn(page);
    expect(await focused(page)).toEqual({
      el: "ship-index-name",
      ship: "victory",
      visible: true,
    });
    // The arrows by name and by column; Home and End.
    const at = async () => (await focused(page)).ship;
    const list = entries();
    await page.keyboard.press("ArrowDown");
    expect(await at()).toBe(list[1].id);
    await page.keyboard.press("ArrowUp");
    expect(await at()).toBe(list[0].id);
    await page.keyboard.press("End");
    expect(await at()).toBe(list[59].id);
    await page.keyboard.press("Home");
    expect(await at()).toBe(list[0].id);
    // (To Collingwood's column, the name nearest in height: its first.)
    await page.keyboard.press("ArrowRight");
    expect(await at()).toBe(list[12].id);
    await page.keyboard.press("ArrowLeft");
    expect(await at()).toBe(list[0].id);
    // A column's last name, then the next column's first.
    for (let k = 0; k < 12; k++) await page.keyboard.press("ArrowDown");
    expect(await at()).toBe(list[12].id);
    // Page Down and the space bar's neighbours close nothing, scroll nothing.
    await page.keyboard.press("PageDown");
    expect(await page.evaluate(() => window.__fleetsIndex?.state().open)).toBe(
      true,
    );
    // Enter on her name: the camera flies to her and her card opens, its
    // focus on the card itself, shown by its third rule (the owner's edit
    // of 30 November 2026: not on "Close").
    const id = list[12].id;
    await page.keyboard.press("Enter");
    await cardLaid(page, id);
    expect(await focused(page)).toMatchObject({ el: "ship-card", ship: id });
    expect(await cardMark(page)).toEqual({ keyed: true, rule: 1 });
    const hers = await camera(page);
    expect(Math.hypot(hers[0] - view[0], hers[1] - view[1])).toBeGreaterThan(
      0.05,
    );
    // The keys a reader reads it with: it stays open, nothing scrolls.
    for (const key of [
      "ArrowDown",
      "ArrowUp",
      " ",
      "PageDown",
      "PageUp",
      "End",
      "Home",
    ]) {
      await page.keyboard.press(key);
      await page.waitForTimeout(250);
      const c = await page.evaluate(() => window.__fleets?.card?.());
      expect(c?.id, `${JSON.stringify(key)} closed the card`).toBe(id);
      expect(await page.evaluate(() => window.scrollY), key).toBe(y);
    }
    // Tab goes to its "Close", shown, and stays in it; the card's own mark
    // is off while the focus is on its word.
    await page.keyboard.press("Tab");
    expect(await focused(page)).toEqual({
      el: "ship-card-close",
      ship: null,
      visible: true,
    });
    expect((await cardMark(page)).rule).toBe(0);
    await page.keyboard.press("Shift+Tab");
    expect((await focused(page)).el).toBe("ship-card-close");
    // On "Close" too the arrows read the card: open, nothing scrolls.
    for (const key of ["ArrowDown", "ArrowUp", "PageDown"]) {
      await page.keyboard.press(key);
      await page.waitForTimeout(250);
      const c = await page.evaluate(() => window.__fleets?.card?.());
      expect(c?.id, `${key} on "Close" closed the card`).toBe(id);
      expect(await page.evaluate(() => window.scrollY), key).toBe(y);
    }
    // Escape: closed, the camera back, the scroll where it was, the focus
    // on the running head and shown.
    await page.keyboard.press("Escape");
    await cardGone(page);
    await page.waitForFunction(
      () => document.activeElement?.getAttribute("data-el") === "index-word",
      null,
      { timeout: 10_000 },
    );
    expect(await focused(page)).toEqual({
      el: "index-word",
      ship: null,
      visible: true,
    });
    expect(await page.evaluate(() => window.scrollY)).toBe(y);
    const back = await camera(page);
    for (let k = 0; k < view.length; k++)
      expect(back[k], `the camera's ${k}`).toBeCloseTo(view[k], 9);
    // The index again: its focus on her name, the one last picked.
    await page.keyboard.press("Enter");
    await indexIn(page);
    expect(await focused(page)).toEqual({
      el: "ship-index-name",
      ship: id,
      visible: true,
    });
    await page.keyboard.press("Escape");
    await indexGone(page);
    expect((await focused(page)).el).toBe("index-word");
    expect(await page.evaluate(() => window.scrollY)).toBe(y);
    // The space bar on a name presses it as Enter does (on the running
    // head too); on her card itself it presses nothing, a key she is read
    // with; on its "Close" it presses it, as any button (the owner's edit).
    await page.keyboard.press(" ");
    await indexIn(page);
    await page.keyboard.press("ArrowDown");
    expect((await focused(page)).ship).toBe(list[13].id);
    await page.keyboard.press(" ");
    await cardLaid(page, list[13].id);
    expect((await focused(page)).el).toBe("ship-card");
    await page.keyboard.press(" ");
    await page.waitForTimeout(400);
    expect((await page.evaluate(() => window.__fleets?.card?.()))?.id).toBe(
      list[13].id,
    );
    expect(await page.evaluate(() => window.scrollY)).toBe(y);
    await page.keyboard.press("Tab");
    expect((await focused(page)).el).toBe("ship-card-close");
    await page.keyboard.press(" ");
    await cardGone(page);
    // Closed by the keyboard: the focus back on the running head, shown,
    // the scroll where it was, the camera back.
    await page.waitForFunction(
      () => document.activeElement?.getAttribute("data-el") === "index-word",
      null,
      { timeout: 10_000 },
    );
    expect(await focused(page)).toEqual({
      el: "index-word",
      ship: null,
      visible: true,
    });
    expect(await page.evaluate(() => window.scrollY)).toBe(y);
    const again = await camera(page);
    for (let k = 0; k < view.length; k++)
      expect(again[k], `the camera's ${k} after the space bar`).toBeCloseTo(
        view[k],
        9,
      );
    expect(errors).toEqual([]);
  });

  test("the mouse's openings show no focus mark", async ({ page }) => {
    test.setTimeout(300_000);
    const errors = collectErrors(page);
    await openFleets(page);
    await toScreen(page, PASS);
    const word = page.locator("[data-el=index-word]");
    await openIndex(page);
    expect((await focused(page)).visible, "in the index").toBe(false);
    await page
      .locator('[data-el=ship-index-name][data-ship="victory"]')
      .click();
    await cardLaid(page, "victory");
    // (The hand off every word, so only the focus could underline one.)
    await page.mouse.move(5, 360);
    expect((await focused(page)).el).toBe("ship-card");
    expect(await cardMark(page)).toEqual({ keyed: false, rule: 0 });
    await expect(page.locator("[data-el=ship-card-close]")).toHaveCSS(
      "text-decoration-line",
      "none",
    );
    // (Nor after a key she is read with.)
    await page.keyboard.press("ArrowDown");
    expect(await cardMark(page)).toEqual({ keyed: false, rule: 0 });
    await page.locator("[data-el=ship-card-close]").click();
    await cardGone(page);
    await page.waitForTimeout(500);
    const after = await focused(page);
    expect(after.visible, `${after.el} shows a focus mark`).toBe(false);
    await expect(word).toHaveCSS("text-decoration-style", "solid");
    // The index opened and closed by its own word "Close".
    await openIndex(page);
    await page.locator("[data-el=ship-index-close]").click();
    await indexGone(page);
    expect((await focused(page)).visible).toBe(false);
    await expect(word).toHaveCSS("text-decoration-style", "solid");
    // Then the keyboard: Tab from the page (a pointer's close gives the
    // focus to the page, B3 part 2's review) shows it on the running head,
    // and the page does not move.
    const y = await page.evaluate(() => window.scrollY);
    await page.keyboard.press("Tab");
    expect(await focused(page)).toEqual({
      el: "index-word",
      ship: null,
      visible: true,
    });
    await expect(word).toHaveCSS("text-decoration-style", "double");
    await page.waitForTimeout(600);
    expect(await page.evaluate(() => window.scrollY)).toBe(y);
    expect(errors).toEqual([]);
  });

  test("the six ships of three shared names are told apart, in the index and on their cards", async ({
    page,
  }) => {
    test.setTimeout(300_000);
    const errors = collectErrors(page);
    const cards = new Map(shipCards().map((card) => [card.id, card]));
    await openFleets(page);
    await toScreen(page, PASS);
    for (const id of TWINS) {
      const card = cards.get(id);
      if (!card) throw new Error(`no card of ${id}`);
      const said = `${card.name}, ${cardNation(card)}`;
      await openIndex(page);
      const dialog = page.getByRole("dialog", { name: INDEX_WORDS.title });
      const name = dialog.getByRole("button", { name: said, exact: true });
      await expect(name).toHaveCount(1);
      await expect(name).toHaveAttribute("data-ship", id);
      await name.click();
      await cardLaid(page, id);
      const leaf = page.getByRole("dialog", { name: said, exact: true });
      await expect(leaf).toHaveCount(1);
      await expect(leaf).toHaveAttribute("data-ship", id);
      await expect(leaf).toHaveAccessibleDescription(
        new RegExp(`^${card.rate} `),
      );
      await page.keyboard.press("Escape");
      await cardGone(page);
    }
    expect(errors).toEqual([]);
  });
});
