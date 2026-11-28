// Every ship's card laid beside her (stage B, B2 part 3): all 60 cards in
// both dresses at each size, opened one after another in one page by the
// scene's own hook (`__fleets.openCard`), at screen 11 of the review, each
// measured once it is laid (development only, not part of the site or the
// tests).
//   node scripts/dev/cards-all.mjs [id ...]
// With no arguments: the 60 ships of the line. Needs a server with the
// production build (BASE, http://127.0.0.1:4180); confirm it with served.mjs
// first. SIZES the sizes as WxH@scale, comma separated (the four sizes);
// DRESS the dresses (plate,cartouche); JSON=<file> writes every row.
//
// For each card it checks (exit 1 if any fails):
// - the leaf whole within the frame, CSS px, and its text not cut (the
//   leaf's box holds all it prints);
// - the leaf off its own ship: her drawing's box known (her drawing for the
//   card's view shown), none of her pixels under the leaf
//   (`__fleets.cardCheck`), the leaf's box clear of hers, and beside her:
//   1.5 to 1.9 of the leaf's ems from her drawing's box (1.7 is asked);
// - the caption and the date line out.
// And it prints, a size and a dress: the tallest leaf and its share of the
// frame's height, the least and the most clear water between a ship and her
// leaf, the quarters the eye stands off, and the cards whose view is not
// clear of a neighbour in the leaf's place (her neighbours' pixels under the
// leaf: allowed, listed).
import { writeFile } from "node:fs/promises";
import { chromium } from "@playwright/test";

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
const dresses = (process.env.DRESS ?? "plate,cartouche").split(",");
const only = process.argv.slice(2);
const FLEETS_LENGTH = 18;
const SCREEN = 11;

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
  await page.evaluate((q) => window.__fleets.jump(q), SCREEN / FLEETS_LENGTH);
  await page.waitForFunction(
    () => {
      const st = window.__fleets.state();
      return st.made && st.active;
    },
    null,
    { timeout: 120_000 },
  );
  await page.waitForTimeout(1500);
  // The ships of the line, in the scene's own order.
  const ids = only.length
    ? only
    : await page.evaluate(() =>
        window.__fleets.shipNames().asked.map((a) => a.id),
      );
  for (const dress of dresses) {
    const at = [];
    for (const id of ids) {
      const opened = await page.evaluate(
        ([id, dress]) => window.__fleets.openCard(id, dress),
        [id, dress],
      );
      if (!opened) continue;
      await page.waitForFunction(
        (id) => {
          const leaf = document.querySelector("[data-el=ship-card]");
          return (
            leaf &&
            leaf.getAttribute("data-ship") === id &&
            Number(getComputedStyle(leaf).opacity) > 0.999
          );
        },
        id,
        { timeout: 60_000 },
      );
      await page.waitForTimeout(250);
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
        const inner = document.querySelector("#fleets [data-el=card-inner]");
        return {
          leaf: [box.left, box.top, box.right, box.bottom],
          em: Number.parseFloat(getComputedStyle(leaf).fontSize),
          cut,
          ground: inner ? Number(getComputedStyle(inner).opacity) : -1,
          check: window.__fleets.cardCheck(),
          frame: [window.innerWidth, window.innerHeight],
        };
      });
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
      const row = {
        size: `${w}x${h}`,
        dress,
        id,
        leaf: got.leaf,
        height: b - t,
        share: (b - t) / got.frame[1],
        clear: c?.box ? (l - c.box[2]) / got.em : Number.NaN,
        quarter: c?.quarter,
        truck: c ? c.truck / got.frame[1] : Number.NaN,
        others: (c?.others ?? 0) / ((r - l) * (b - t) * scale * scale),
        problems,
      };
      at.push(row);
      rows.push(row);
      if (problems.length) {
        failed++;
        console.log(
          `${w}x${h} ${dress} ${id}: FAILED: ${problems.join("; ")} (leaf ${got.leaf.map((v) => v.toFixed(0)).join(",")}, her box ${c?.box?.map((v) => v.toFixed(0)).join(",") ?? "?"})`,
        );
      }
    }
    if (!at.length) continue;
    const tallest = at.reduce((a, r) => (r.height > a.height ? r : a));
    const clears = at.map((r) => r.clear).filter((v) => !Number.isNaN(v));
    const trucks = at.map((r) => r.truck).filter((v) => !Number.isNaN(v));
    const quarters = {};
    for (const r of at) quarters[r.quarter] = (quarters[r.quarter] ?? 0) + 1;
    const covered = at.filter((r) => r.others > 0.05);
    console.log(
      `${w}x${h}@${scale} ${dress}: ${at.length} cards, ${at.filter((r) => r.problems.length).length} failed; ` +
        `the tallest leaf ${tallest.id} ${tallest.height.toFixed(0)} px, ${(tallest.share * 100).toFixed(1)} % of the frame's height; ` +
        `clear of her by ${Math.min(...clears).toFixed(2)} to ${Math.max(...clears).toFixed(2)} em; ` +
        `her truck ${(Math.min(...trucks) * 100).toFixed(1)} to ${(Math.max(...trucks) * 100).toFixed(1)} % of the frame; ` +
        `quarters ${Object.entries(quarters)
          .map(([q, n]) => `${q}°: ${n}`)
          .join(", ")}; ` +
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
  "cards-all: every leaf whole within its frame, its text within it, off its own ship",
);
