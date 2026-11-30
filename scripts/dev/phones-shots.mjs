// Frames of the list of the ships for phones and tablets (B3 part 1), for
// the owner: on a phone 390x844 and 360x640 and a tablet 820x1180, the
// list's head as one scrolls down from the first screen, a column's list,
// the Victory's card open, the longest card open, and the list's end.
//
//   npm run build, serve out/ (served.mjs must print OK), then
//   node scripts/dev/phones-shots.mjs <out-dir>
//   (docs/screenshots/scene-03/stage-b/phones/ for the record)
//
// BASE (http://127.0.0.1:4173). Playwright's headless shell, every device
// `isMobile` and `hasTouch`; the cards are opened by a tap. The longest card
// is the one docs/research/scene-03/card-texts.md names (`npm run
// data:cards`).

import { mkdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { chromium } from "@playwright/test";

const base = process.env.BASE ?? "http://127.0.0.1:4173";
const outDir = path.resolve(process.argv[2] ?? ".claude/phones-shots");
mkdirSync(outDir, { recursive: true });

const longest = /The longest: .*?\(`([a-z0-9-]+)`\)/.exec(
  readFileSync(
    path.join("docs", "research", "scene-03", "card-texts.md"),
    "utf8",
  ),
)?.[1];
if (!longest) throw new Error("no longest card named in card-texts.md");

const DEVICES = [
  { name: "phone-390x844", viewport: [390, 844], scale: 3 },
  { name: "phone-360x640", viewport: [360, 640], scale: 2 },
  { name: "tablet-820x1180", viewport: [820, 1180], scale: 2 },
];

const browser = await chromium.launch();
try {
  for (const d of DEVICES) {
    const context = await browser.newContext({
      viewport: { width: d.viewport[0], height: d.viewport[1] },
      deviceScaleFactor: d.scale,
      isMobile: true,
      hasTouch: true,
    });
    const page = await context.newPage();
    await page.goto(`${base}/`, { waitUntil: "load" });
    await page.locator("[data-ship-list]").waitFor({ timeout: 60_000 });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(800);
    const shoot = async (label) => {
      await page.waitForTimeout(400);
      await page.evaluate(() => document.fonts.ready);
      const file = path.join(outDir, `${d.name}-${label}.png`);
      await page.screenshot({ path: file });
      console.log(file);
    };
    /** Scrolls so the element's top stands `at` (0..1) down the screen. */
    const bring = (selector, at) =>
      page.evaluate(
        ([s, a]) => {
          const el = document.querySelector(s);
          if (!el) throw new Error(`no ${s}`);
          const top = el.getBoundingClientRect().top + scrollY;
          window.scrollTo(0, Math.max(0, top - a * innerHeight));
        },
        [selector, at],
      );

    // 1. The list's head coming up under the first screen.
    await bring("[data-ship-list]", 0.45);
    await shoot("1-head");
    // 2. A column's list: Collingwood's lee column from its head.
    await bring('[data-list-group="1"]', 0.03);
    await shoot("2-column");
    // 3. The Victory's card open.
    const open = async (id) => {
      const name = page.locator(`[data-list-ship="${id}"] button`).first();
      await name.scrollIntoViewIfNeeded();
      await name.tap();
      await page.locator(`[data-list-card="${id}"]`).waitFor();
      await bring(`[data-list-ship="${id}"]`, 0.04);
    };
    const fold = async (id) => {
      await page
        .locator(`[data-list-card="${id}"]`)
        .getByRole("button", { name: "Close" })
        .tap();
      await page.locator(`[data-list-card="${id}"]`).waitFor({
        state: "detached",
      });
    };
    await open("victory");
    await shoot("3-victory");
    await fold("victory");
    // 4. The longest card open.
    await open(longest);
    await shoot(`4-longest-${longest}`);
    await fold(longest);
    // 5. The list's end.
    await page.evaluate(() =>
      window.scrollTo(0, document.documentElement.scrollHeight),
    );
    await shoot("5-end");
    await context.close();
  }
} finally {
  await browser.close();
}
