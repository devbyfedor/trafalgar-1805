import { expect, type Page, test } from "@playwright/test";
import {
  CARD_HEADS,
  type ShipCard,
  shipCards,
} from "../../src/scenes/03-fleets/cards/card";
import { cardNation } from "../../src/scenes/03-fleets/cards/model";
import { collectErrors, open, settleFrames } from "./helpers";

/**
 * Scene 3's ships' cards (docs/scene-03-brief.md, `<integration>`: "new
 * tests for the cards and the fly-to"; stage B, B2 part 4; docs/decisions.md,
 * "Scene 3, stage B: B2 part 4"): the card of each of the 60 ships of the
 * line opens by a click on her and says what the cards' module has for her;
 * Escape and "Close" bring the page back to the very scroll position and the
 * camera to the scroll's view; a click on another ship with a card open
 * flies on to her; the scroll stands while a card is open (a turn of the
 * wheel or a key that scrolls closes the card and scrolls nothing) and goes
 * on from where it was; the card is a labelled dialog that takes the focus
 * and gives it back. B3 part 2 (the owner's points 2 and 3): the keys that
 * scroll a page leave a card open and scroll nothing; opened by the mouse
 * its focus is on the dialog itself and nothing shows, Tab takes it to
 * "Close", underlined; its label is her name and nation ("Royal Sovereign,
 * British"), her visible name unchanged, her card's text its description.
 *
 * Runs on the machine's GPU (project "road"), on the production build. No
 * timing: how long a glide takes and how smooth it is are
 * scripts/dev/fly-check.mjs's.
 */

const FLEETS_LENGTH = 18;
/** The review's screens the page is taken to, in turn, until every ship has been clicked: both passes and both close-ups. */
const SCREENS = [
  10.4, 10.8, 11.2, 11.6, 12.6, 13.6, 14.0, 14.3, 14.6, 14.9, 15.7, 16.3, 11.0,
  10.6, 14.15, 14.45, 14.75,
  // The way down from the plan's view, where the ships the passes never
  // bring into the frame can be clicked (the allied van, the weather
  // column's last two).
  9.5, 9.45, 9.55, 9.6, 9.42, 9.7, 10.0, 10.2,
];

async function openFleets(page: Page): Promise<void> {
  await open(page, "/?quality=0");
  await page.waitForFunction(
    () => window.__road?.ready === true && window.__fleets?.ready === true,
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
  await page.waitForTimeout(2000);
  await standing(page);
}

/** Waits until the painters have nothing left to draw for the frame, and a little more: a ship still coming from her glyph to her drawing changes her box under the pointer. */
async function standing(page: Page): Promise<void> {
  await page.waitForFunction(
    () => {
      const s = window.__fleets?.sprites;
      return !s || (s.queued === 0 && s.inFlight === 0);
    },
    null,
    { timeout: 60_000 },
  );
  await page.waitForTimeout(400);
}

/** A point of a ship at which a click opens her card and no other's, with the pointer on it; null where there is none in this frame. */
async function pointOn(
  page: Page,
  id: string,
): Promise<[number, number] | null> {
  const spot = await page.evaluate(
    (id) => window.__fleets?.shipSpot(id) ?? null,
    id,
  );
  if (!spot) return null;
  // (Not under the open card's leaf, if one is open.)
  const leaf = await page.evaluate(() => {
    const box = document
      .querySelector("[data-el=ship-card]")
      ?.getBoundingClientRect();
    return box ? [box.left, box.top, box.right, box.bottom] : null;
  });
  if (
    leaf &&
    spot[0] >= leaf[0] - 2 &&
    spot[0] <= leaf[2] + 2 &&
    spot[1] >= leaf[1] - 2 &&
    spot[1] <= leaf[3] + 2
  )
    return null;
  await page.mouse.move(spot[0], spot[1]);
  const under = await page.evaluate(
    ([x, y]) => window.__fleets?.shipAt(x, y) ?? null,
    spot,
  );
  return under === id ? spot : null;
}

/** Waits for a ship's card: the camera at rest in her view, her leaf laid and whole. */
async function laid(page: Page, id: string): Promise<void> {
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
    { timeout: 30_000 },
  );
}

/** Waits until no card is open, the camera is the scroll's again and the scroll is let go. */
async function gone(page: Page): Promise<void> {
  await page.waitForFunction(
    () => {
      const card = window.__fleets?.card?.();
      return (
        card?.phase === 0 &&
        !card.held &&
        card.id === null &&
        document.querySelector("[data-el=ship-card]") === null
      );
    },
    null,
    { timeout: 30_000 },
  );
}

/** What the open leaf prints, row by row. */
function printed(page: Page) {
  return page.evaluate(() => {
    const leaf = document.querySelector("[data-el=ship-card]");
    const text = (row: string) =>
      leaf
        ?.querySelector(`[data-card-row=${row}]`)
        ?.textContent?.replace(/\s+/g, " ")
        .trim() ?? null;
    return {
      ship: leaf?.getAttribute("data-ship") ?? null,
      role: leaf?.getAttribute("role") ?? null,
      label: leaf?.getAttribute("aria-label") ?? null,
      name: text("name"),
      rate: text("rate"),
      lines: [
        ...(leaf?.querySelectorAll("[data-card-row=lines] > span") ?? []),
      ].map((line) => line.textContent?.replace(/\s+/g, " ").trim() ?? ""),
      battle: text("battle"),
      storm: text("storm"),
      after: text("after"),
      doubt: text("doubt"),
      close: text("close"),
      focused: leaf?.contains(document.activeElement) ?? false,
    };
  });
}

/** A card as its leaf is to print it. */
function expected(card: ShipCard) {
  const run = (head: string, text: string | null) =>
    text === null ? null : `${head} ${text}`;
  return {
    ship: card.id,
    role: "dialog",
    // (Her name and nation as a screen reader has them; her name as shown.)
    label: `${card.name}, ${cardNation(card)}`,
    name: card.name,
    rate: card.rate,
    lines: [card.captain, ...(card.flag ? [card.flag] : []), card.place],
    battle: run(CARD_HEADS.battle, card.battle),
    storm: run(CARD_HEADS.storm, card.storm),
    after: run(CARD_HEADS.after, card.after),
    doubt: run(CARD_HEADS.doubt, card.doubt),
    close: CARD_HEADS.close,
    focused: true,
  };
}

/** The scroll (CSS px) and scene 3's screen of it. */
function place(page: Page) {
  return page.evaluate(() => ({
    y: window.scrollY,
    screens: window.__fleets?.state().screens ?? -1,
  }));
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

test.describe("scene 3's ships' cards", () => {
  test("the card of each of the 60 ships of the line opens by a click on her, and says what the module has", async ({
    page,
  }) => {
    test.setTimeout(1_200_000);
    const errors = collectErrors(page);
    const cards = new Map(shipCards().map((card) => [card.id, card]));
    expect(cards.size).toBe(60);
    await openFleets(page);
    const todo = [...cards.keys()];
    let byEscape = true;
    let opened = 0;
    for (const screen of SCREENS) {
      if (todo.length === 0) break;
      await toScreen(page, screen);
      for (const id of [...todo]) {
        await standing(page);
        const spot = await pointOn(page, id);
        if (!spot) continue;
        todo.splice(todo.indexOf(id), 1);
        const before = await place(page);
        await page.mouse.down();
        await page.mouse.up();
        await laid(page, id);
        const card = cards.get(id);
        if (!card) throw new Error(`no card of ${id}`);
        expect(await printed(page), id).toEqual(expected(card));
        // While it is open the scroll has not moved.
        expect((await place(page)).y, id).toBe(before.y);
        // Closed by Escape and by its word in turn.
        if (byEscape) await page.keyboard.press("Escape");
        else await page.locator("[data-el=ship-card-close]").click();
        byEscape = !byEscape;
        await gone(page);
        const after = await place(page);
        expect(after.y, id).toBe(before.y);
        expect(after.screens, id).toBeCloseTo(before.screens, 6);
        opened++;
      }
    }
    expect(todo, "ships no click reached at any of the screens").toEqual([]);
    expect(opened).toBe(60);
    expect(errors).toEqual([]);
  });

  test("Escape and Close bring the page back to the same scroll position and the camera to the scroll's view", async ({
    page,
  }) => {
    test.setTimeout(300_000);
    const errors = collectErrors(page);
    await openFleets(page);
    // (Not a round screen: a place a reader's wheel might stop at.)
    await toScreen(page, 11.237);
    for (const close of ["Escape", "Close"] as const) {
      await standing(page);
      const before = await place(page);
      const view = await camera(page);
      const spot = await pointOn(page, "royal-sovereign");
      expect(spot, "a point of the Royal Sovereign to click").not.toBeNull();
      await page.mouse.down();
      await page.mouse.up();
      await laid(page, "royal-sovereign");
      // The camera has left the scroll's view for hers.
      const hers = await camera(page);
      expect(Math.hypot(hers[0] - view[0], hers[1] - view[1])).toBeGreaterThan(
        0.05,
      );
      if (close === "Escape") await page.keyboard.press("Escape");
      else await page.getByRole("button", { name: "Close" }).click();
      await gone(page);
      const after = await place(page);
      expect(after.y, close).toBe(before.y);
      expect(after.screens, close).toBeCloseTo(before.screens, 9);
      const back = await camera(page);
      for (let k = 0; k < view.length; k++)
        expect(back[k], `${close}: the camera's ${k}`).toBeCloseTo(view[k], 9);
      // The caption and the chapter marker are back.
      await expect(page.locator("#fleets [data-el=card-inner]")).toHaveCSS(
        "opacity",
        "1",
      );
      await expect(page.locator("#fleets [data-el=chapter-inner]")).toHaveCSS(
        "opacity",
        "1",
      );
    }
    expect(errors).toEqual([]);
  });

  test("a click on another ship with a card open flies on to her", async ({
    page,
  }) => {
    test.setTimeout(300_000);
    const errors = collectErrors(page);
    await openFleets(page);
    // (The Aigle, in the doubled rear of the allied line: her card's view
    // has her neighbours in it.)
    await toScreen(page, 14.3);
    const before = await place(page);
    const view = await camera(page);
    const first = await pointOn(page, "aigle");
    expect(first, "a point of the Aigle to click").not.toBeNull();
    await page.mouse.down();
    await page.mouse.up();
    await laid(page, "aigle");
    await standing(page);
    // Another ship of the line in the card's own view, off the leaf.
    const ids = await page.evaluate(() => window.__fleets?.ids ?? []);
    let next: string | null = null;
    for (const id of ids) {
      if (id === "aigle") continue;
      if (await pointOn(page, id)) {
        next = id;
        break;
      }
    }
    expect(next, "another ship to click in the card's view").not.toBeNull();
    if (!next) return;
    await page.mouse.down();
    await page.mouse.up();
    await laid(page, next);
    expect((await printed(page)).ship).toBe(next);
    expect((await page.evaluate(() => window.__fleets?.card?.()))?.id).toBe(
      next,
    );
    // Still held, the scroll where it was; one leaf on the page.
    expect((await place(page)).y).toBe(before.y);
    await expect(page.locator("[data-el=ship-card]")).toHaveCount(1);
    await page.keyboard.press("Escape");
    await gone(page);
    expect((await place(page)).y).toBe(before.y);
    const back = await camera(page);
    for (let k = 0; k < view.length; k++)
      expect(back[k], `the camera's ${k}`).toBeCloseTo(view[k], 9);
    expect(errors).toEqual([]);
  });

  test("the scroll stands while a card is open, and goes on from where it was", async ({
    page,
  }) => {
    test.setTimeout(300_000);
    const errors = collectErrors(page);
    await openFleets(page);
    await toScreen(page, 14.3);
    const before = await place(page);
    const open = async () => {
      await standing(page);
      const spot = await pointOn(page, "santa-ana");
      expect(spot, "a point of the Santa Ana to click").not.toBeNull();
      await page.mouse.down();
      await page.mouse.up();
      await laid(page, "santa-ana");
    };
    // A turn of the wheel: the card closes, and the page has not scrolled,
    // then or once the wheel's smoothing would have run out.
    await open();
    await page.mouse.move(200, 300);
    await page.mouse.wheel(0, 600);
    await gone(page);
    await page.waitForTimeout(1200);
    expect((await place(page)).y, "after the wheel").toBe(before.y);
    // A key that scrolls: the card stays open (a reader reads it with
    // them: B3 part 2, the owner's point 2) and the page does not scroll;
    // Escape closes it.
    await open();
    for (const key of ["PageDown", "ArrowDown", " ", "End"]) {
      await page.keyboard.press(key);
      await page.waitForTimeout(400);
      expect(
        (await page.evaluate(() => window.__fleets?.card?.()))?.id,
        `${JSON.stringify(key)} closed the card`,
      ).toBe("santa-ana");
      expect((await place(page)).y, `after ${JSON.stringify(key)}`).toBe(
        before.y,
      );
    }
    await page.keyboard.press("Escape");
    await gone(page);
    await page.waitForTimeout(600);
    expect((await place(page)).y, "after the keys").toBe(before.y);
    // A click elsewhere, on the open sea: the card closes.
    await open();
    const sea = await page.evaluate(() => {
      const f = window.__fleets;
      const h = window.innerHeight;
      // (A point of the frame's lower edge no ship of the line lies under.)
      for (let x = 30; x < window.innerWidth - 30; x += 40)
        if (f?.shipAt(x, h - 30) === null) return [x, h - 30];
      return null;
    });
    expect(sea, "a point of open sea").not.toBeNull();
    if (sea) await page.mouse.click(sea[0], sea[1]);
    await gone(page);
    expect((await place(page)).y, "after a click elsewhere").toBe(before.y);
    // And with no card the wheel scrolls the page on from there.
    await page.mouse.wheel(0, 600);
    await page.waitForTimeout(1500);
    const after = await place(page);
    expect(after.y).toBeGreaterThan(before.y + 300);
    expect(after.y).toBeLessThan(before.y + 900);
    expect(errors).toEqual([]);
  });

  test("the card is a labelled dialog that takes the focus, keeps it and gives it back", async ({
    page,
  }) => {
    test.setTimeout(300_000);
    const errors = collectErrors(page);
    await openFleets(page);
    await toScreen(page, 11.2);
    const spot = await pointOn(page, "royal-sovereign");
    expect(spot, "a point of the Royal Sovereign to click").not.toBeNull();
    await page.mouse.down();
    await page.mouse.up();
    await laid(page, "royal-sovereign");
    const dialog = page.getByRole("dialog", {
      name: "Royal Sovereign, British",
      exact: true,
    });
    await expect(dialog).toBeVisible();
    await expect(dialog).toHaveAttribute("aria-modal", "true");
    // Opened by the mouse: the focus on the dialog itself, read with its
    // description, and nothing shows (its "Close" not underlined); Tab goes
    // to its one control, "Close", and keeps it there.
    await expect(dialog).toBeFocused();
    await expect(dialog).toHaveAccessibleDescription(
      /^British first rate, 100 guns /,
    );
    await expect(page.getByRole("button", { name: "Close" })).toHaveCSS(
      "text-decoration-line",
      "none",
    );
    await page.keyboard.press("Tab");
    await expect(page.getByRole("button", { name: "Close" })).toBeFocused();
    await expect(page.getByRole("button", { name: "Close" })).toHaveCSS(
      "text-decoration-line",
      "underline",
    );
    await page.keyboard.press("Tab");
    await expect(page.getByRole("button", { name: "Close" })).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(page.getByRole("button", { name: "Close" })).toBeFocused();
    await page.keyboard.press("Shift+Tab");
    await expect(page.getByRole("button", { name: "Close" })).toBeFocused();
    // Enter on it closes the card; the focus is back on the page.
    const y = (await place(page)).y;
    await page.keyboard.press("Enter");
    await gone(page);
    expect(
      await page.evaluate(() => document.activeElement?.tagName ?? ""),
    ).toBe("BODY");
    expect((await place(page)).y).toBe(y);
    // No address opens a card any more: the samples' parameter is gone.
    await page.goto("/?quality=0&card=victory");
    await page.waitForFunction(
      () => window.__road?.ready === true && window.__fleets?.ready === true,
      null,
      { timeout: 240_000 },
    );
    await page.waitForTimeout(3000);
    expect(await page.evaluate(() => window.scrollY)).toBe(0);
    await expect(page.locator("[data-el=ship-card]")).toHaveCount(0);
    expect(errors).toEqual([]);
  });
});
