// Every ship's card after a real fly-to (stage B, B2 part 4): all 60 cards
// at each size, each opened by a click on its ship from a place in the
// review where she can be clicked, measured once the camera has flown to
// her and her leaf is laid, and closed (by Escape and by the word "Close"
// in turn), the camera gliding back (development only, not part of the site
// or the tests).
//   node scripts/dev/cards-all.mjs [id ...]
// With no arguments: the 60 ships of the line. Needs a server with the
// production build (BASE, http://127.0.0.1:4180); confirm it with served.mjs
// first. SIZES the sizes as WxH@scale, comma separated (the four sizes);
// JSON=<file> writes every row; SHOTS=<id,id,...> saves those cards' frames
// into OUT (docs/screenshots/scene-03/stage-b/cards), HALF=1 at half size
// from 2560 px wide.
//
// The page is taken to SCREENS of the review in turn; at each, every ship
// not yet done that can be clicked there (`__fleets.shipSpot`: a point of
// her at which a click opens her card and no other's) is clicked with the
// mouse. For each card it checks (exit 1 if any fails):
// - the leaf whole within the frame, CSS px, and its text not cut (the
//   leaf's box holds all it prints);
// - the leaf off its own ship: her drawing's box known (her drawing for the
//   card's view shown), none of her pixels under the leaf
//   (`__fleets.cardCheck`), the leaf's box clear of hers, and beside her:
//   1.5 to 1.9 of the leaf's ems from her drawing's box (1.7 is asked);
// - the caption, the date line and the chapter marker out; the keyboard's
//   focus in the leaf;
// - closed: the leaf gone, the scroll where it was before the click.
// And a ship no click reaches at any of the screens fails. It prints, a
// size: the tallest leaf and its share of the frame's height, the least and
// the most clear water between a ship and her leaf, where the eye stands
// (its bearings from her head, and the ships whose view is not the lit
// quarter's: `cardStand`'s rules 1 to 3), and the cards whose view is not
// clear of a neighbour in the leaf's place (her neighbours' pixels under the
// leaf: allowed, listed).
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { chromium } from "@playwright/test";
import sharp from "sharp";

const base = process.env.BASE ?? "http://127.0.0.1:4180";
const sizes = (
  process.env.SIZES ?? "1280x720@1.5,1920x1080@1,2560x1440@1,3440x1440@1"
)
  .split(",")
  .map((s) => {
    const m = s.match(/^(\d+)x(\d+)(?:@([\d.]+))?$/);
    if (!m) throw new Error(`a size is WxH@scale, not "${s}"`);
    return { w: Number(m[1]), h: Number(m[2]), scale: Number(m[3] ?? 1) };
  });
const only = process.argv.slice(2);
const shots = new Set((process.env.SHOTS ?? "").split(",").filter(Boolean));
const dir = process.env.OUT ?? "docs/screenshots/scene-03/stage-b/cards";
const half = process.env.HALF === "1";
const FLEETS_LENGTH = 18;
/** The review's screens the page is taken to, in turn: both passes and both close-ups. */
const SCREENS = [
  10.4, 10.8, 11.2, 11.6, 12.6, 13.6, 14.0, 14.3, 14.6, 14.9, 15.7, 16.3, 11.0,
  10.6, 14.15, 14.45, 14.75,
  // The way down from the plan's view, where the ships the passes never
  // bring into the frame can be clicked (the allied van, the weather
  // column's last two).
  9.5, 9.45, 9.55, 9.6, 9.42, 9.7, 10.0, 10.2,
];
if (shots.size) await mkdir(dir, { recursive: true });

const browser = await chromium.launch({ channel: "chromium" });
const rows = [];
let failed = 0;
for (const { w, h, scale } of sizes) {
  const context = await browser.newContext({
    viewport: { width: w, height: h },
    deviceScaleFactor: scale,
  });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto(`${base}/?quality=0`);
  await page.waitForFunction(
    () => window.__road?.ready === true && window.__fleets?.ready === true,
    null,
    { timeout: 240_000 },
  );
  const at = [];
  let todo = null;
  let byEscape = true;
  for (const screen of SCREENS) {
    if (todo && todo.length === 0) break;
    await page.evaluate((q) => window.__fleets.jump(q), screen / FLEETS_LENGTH);
    await page.waitForFunction(
      () => {
        const st = window.__fleets.state();
        return st.made && st.active;
      },
      null,
      { timeout: 120_000 },
    );
    await page.waitForTimeout(2500);
    // The ships of the line, in the scene's own order.
    todo ??= only.length
      ? [...only]
      : await page.evaluate(() =>
          window.__fleets.shipNames().asked.map((a) => a.id),
        );
    for (const id of [...todo]) {
      // Once the frame's drawings stand (a ship still coming from her glyph
      // to her drawing changes her box under the pointer): a point of her,
      // the pointer brought to it, and the point asked again.
      await page.waitForFunction(
        () => {
          const s = window.__fleets.sprites;
          return !s || (s.queued === 0 && s.inFlight === 0);
        },
        null,
        { timeout: 30_000 },
      );
      await page.waitForTimeout(400);
      const spot = await page.evaluate(
        (id) => window.__fleets.shipSpot(id),
        id,
      );
      if (!spot) continue;
      await page.mouse.move(spot[0], spot[1]);
      const under = await page.evaluate(
        ([x, y]) => window.__fleets.shipAt(x, y),
        spot,
      );
      if (under !== id) continue;
      todo.splice(todo.indexOf(id), 1);
      const y0 = await page.evaluate(() => window.scrollY);
      await page.mouse.down();
      await page.mouse.up();
      const opened = await page
        .waitForFunction(
          (id) => {
            const leaf = document.querySelector("[data-el=ship-card]");
            return (
              window.__fleets.card().placed &&
              leaf?.getAttribute("data-ship") === id &&
              Number(getComputedStyle(leaf).opacity) > 0.999
            );
          },
          id,
          { timeout: 30_000 },
        )
        .then(
          () => true,
          () => false,
        );
      if (!opened) {
        failed++;
        const card = await page.evaluate(() => window.__fleets.card());
        console.log(
          `${w}x${h} ${id}: FAILED: a click at ${spot.map((v) => v.toFixed(0)).join(", ")} (screen ${screen}) did not open her card (${JSON.stringify(card)})`,
        );
        await page.keyboard.press("Escape");
        await page.waitForTimeout(1500);
        continue;
      }
      // (The pointer off the frame's things, as a reader's who reads the card.)
      await page.mouse.move(6, h - 6);
      await page.waitForTimeout(250);
      if (shots.has(id)) {
        const file = join(dir, `card-${w}x${h}-${id}.png`);
        const small = half && w >= 2560;
        const buffer = await page.screenshot({
          path: small ? undefined : file,
        });
        if (small)
          await sharp(buffer)
            .resize(Math.round((w * scale) / 2))
            .toFile(file);
      }
      const got = await page.evaluate(() => {
        const leaf = document.querySelector("[data-el=ship-card]");
        const box = leaf.getBoundingClientRect();
        // Everything the leaf prints, within its own box?
        let cut = 0;
        for (const el of leaf.querySelectorAll("[data-card-row]")) {
          const r = el.getBoundingClientRect();
          if (
            r.left < box.left - 0.5 ||
            r.right > box.right + 0.5 ||
            r.top < box.top - 0.5 ||
            r.bottom > box.bottom + 0.5
          )
            cut++;
        }
        const strength = (selector) => {
          const el = document.querySelector(selector);
          return el ? Number(getComputedStyle(el).opacity) : -1;
        };
        return {
          leaf: [box.left, box.top, box.right, box.bottom],
          em: Number.parseFloat(getComputedStyle(leaf).fontSize),
          cut,
          ground: strength("#fleets [data-el=card-inner]"),
          marker: strength("#fleets [data-el=chapter-inner]"),
          focus: leaf.contains(document.activeElement),
          check: window.__fleets.cardCheck(),
          frame: [window.innerWidth, window.innerHeight],
        };
      });
      // Closed: by Escape and by the word "Close" in turn.
      if (byEscape) await page.keyboard.press("Escape");
      else await page.click("[data-el=ship-card-close]");
      byEscape = !byEscape;
      const closed = await page
        .waitForFunction(
          () => {
            const c = window.__fleets.card();
            return (
              c.phase === 0 &&
              !c.held &&
              document.querySelector("[data-el=ship-card]") === null
            );
          },
          null,
          { timeout: 30_000 },
        )
        .then(
          () => true,
          () => false,
        );
      const y1 = await page.evaluate(() => window.scrollY);
      await page.waitForTimeout(350);
      const [l, t, r, b] = got.leaf;
      const c = got.check;
      const problems = [];
      if (l < 0 || t < 0 || r > got.frame[0] || b > got.frame[1])
        problems.push("the leaf is beyond the frame");
      if (got.cut) problems.push(`${got.cut} of its rows beyond its box`);
      if (!c?.box) problems.push("her drawing's box is not known");
      else {
        if (c.under > 0)
          problems.push(`${c.under} of her ${c.ship} px under the leaf`);
        if (!(c.ship > 500)) problems.push(`only ${c.ship} px of her found`);
        if (l < c.box[2]) problems.push("the leaf's box on her drawing's box");
        // Beside her: the gap asked (1.7 of the leaf's ems), not nearer
        // and not farther (a leaf laid before her drawing had come to rest
        // stood 0.7 em from her: session 72).
        const clear = (l - c.box[2]) / got.em;
        if (!(clear >= 1.5 && clear <= 1.9))
          problems.push(`${clear.toFixed(2)} em from her, not 1.7`);
      }
      if (got.ground > 0.001) problems.push(`the caption at ${got.ground}`);
      if (got.marker > 0.001)
        problems.push(`the chapter marker at ${got.marker}`);
      if (!got.focus) problems.push("the focus is not in the leaf");
      if (!closed) problems.push("the card did not close");
      if (Math.abs(y1 - y0) > 0.5)
        problems.push(`the scroll moved from ${y0} to ${y1}`);
      const row = {
        size: `${w}x${h}`,
        id,
        screen,
        leaf: got.leaf,
        height: b - t,
        share: (b - t) / got.frame[1],
        clear: c?.box ? (l - c.box[2]) / got.em : Number.NaN,
        // (She and her leaf about the frame's middle: how far off it, CSS px.)
        off: c?.box ? (c.box[0] + r) / 2 - got.frame[0] / 2 : Number.NaN,
        quarter: c?.quarter,
        depression: c?.depression,
        rule: c?.rule,
        truck: c ? c.truck / got.frame[1] : Number.NaN,
        others: (c?.others ?? 0) / ((r - l) * (b - t) * scale * scale),
        problems,
      };
      at.push(row);
      rows.push(row);
      if (problems.length) {
        failed++;
        console.log(
          `${w}x${h} ${id}: FAILED: ${problems.join("; ")} (leaf ${got.leaf.map((v) => v.toFixed(0)).join(",")}, her box ${c?.box?.map((v) => v.toFixed(0)).join(",") ?? "?"})`,
        );
      }
    }
  }
  if (todo?.length) {
    failed += todo.length;
    console.log(
      `${w}x${h}: FAILED: no click reaches ${todo.join(", ")} at any of the screens`,
    );
  }
  if (at.length) {
    const tallest = at.reduce((a, r) => (r.height > a.height ? r : a));
    const clears = at.map((r) => r.clear).filter((v) => !Number.isNaN(v));
    const trucks = at.map((r) => r.truck).filter((v) => !Number.isNaN(v));
    const offs = at.map((r) => Math.abs(r.off)).filter((v) => !Number.isNaN(v));
    const quarters = {};
    for (const r of at) quarters[r.quarter] = (quarters[r.quarter] ?? 0) + 1;
    const covered = at.filter((r) => r.others > 0.05);
    const other = at.filter((r) => r.rule > 0);
    const from = {};
    for (const r of at) from[r.screen] = (from[r.screen] ?? 0) + 1;
    console.log(
      `${w}x${h}@${scale}: ${at.length} cards, each opened by a click, ${at.filter((r) => r.problems.length).length} failed; ` +
        `clicked from screens ${Object.entries(from)
          .map(([s, n]) => `${s}: ${n}`)
          .join(", ")}; ` +
        `the tallest leaf ${tallest.id} ${tallest.height.toFixed(0)} px, ${(tallest.share * 100).toFixed(1)} % of the frame's height; ` +
        `clear of her by ${Math.min(...clears).toFixed(2)} to ${Math.max(...clears).toFixed(2)} em; ` +
        `she and her leaf off the frame's middle by ${Math.max(...offs).toFixed(1)} px at the most; ` +
        `her truck ${(Math.min(...trucks) * 100).toFixed(1)} to ${(Math.max(...trucks) * 100).toFixed(1)} % of the frame; ` +
        `the eye from her head ${Object.entries(quarters)
          .map(([q, n]) => `${q}°: ${n}`)
          .join(", ")}; ` +
        `not from a clear lit quarter: ${other.length}${other.length ? ` (${other.map((r) => `${r.id} ${r.quarter}° ${r.depression}° up, rule ${r.rule}`).join("; ")})` : ""}; ` +
        `a neighbour's drawing under over a twentieth of the leaf: ${covered.length}${covered.length ? ` (${covered.map((r) => r.id).join(", ")})` : ""}`,
    );
  }
  if (errors.length) {
    failed++;
    console.log(`${w}x${h}: page errors: ${errors.join("; ")}`);
  }
  await context.close();
}
await browser.close();
if (process.env.JSON) await writeFile(process.env.JSON, JSON.stringify(rows));
if (failed) {
  console.error(`cards-all: ${failed} failed`);
  process.exit(1);
}
console.log(
  "cards-all: every card opened by a click on its ship; every leaf whole within its frame, its text within it, off its own ship; every card closed with the scroll where it was",
);
