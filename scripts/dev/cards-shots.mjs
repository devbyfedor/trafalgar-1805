// Frames of scene 3's ship cards (stage B, B2 part 3) and their checks, on
// the samples the page's address opens (`?card=<id>&leaf=<dress>`):
// development only, not part of the site or the tests.
//   node scripts/dev/cards-shots.mjs [id ...]
// With no arguments: the three samples (victory, santisima-trinidad,
// redoutable). Needs a server with the production build (BASE,
// http://127.0.0.1:4180); confirm it with served.mjs first. OUT is the folder
// for the frames (.claude/b2p3/shots); SIZES the sizes as WxH@scale, comma
// separated (the four sizes); DRESS the leaf's dresses, comma separated
// (plate,cartouche); HALF=1 saves the frames of 2560 px and wider at half
// their size as well as whole (HALF=only: only halved); SHOTS=0 takes no
// frames (the checks alone).
// Each frame is named card-<W>x<H>-<id>-<dress>.png.
//
// For each it prints and checks (exit 1 if any fails):
// - the leaf whole within the frame, CSS px;
// - the leaf off its own ship: the ship's pixels are found by the chart's
//   own drawing with and without the drawings' layer about her
//   (`__fleets.cardCheck`), and none may lie under the leaf's box;
// - the leaf beside her: the clear water between her drawing's box and the
//   leaf, in the leaf's ems;
// - her truck's share of the frame's height;
// - the caption and the date line gone (their box's opacity 0), her own name
//   not lettered over her.
import { mkdir, writeFile } from "node:fs/promises";
import { chromium } from "@playwright/test";
import sharp from "sharp";

const base = process.env.BASE ?? "http://127.0.0.1:4180";
const out = process.env.OUT ?? ".claude/b2p3/shots";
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
const ids = process.argv.slice(2);
if (!ids.length) ids.push("victory", "santisima-trinidad", "redoutable");
const half = process.env.HALF ?? "";
const shots = process.env.SHOTS !== "0";

await mkdir(out, { recursive: true });
const browser = await chromium.launch({ channel: "chromium" });
let failed = 0;
for (const { w, h, scale } of sizes) {
  for (const id of ids) {
    for (const dress of dresses) {
      const context = await browser.newContext({
        viewport: { width: w, height: h },
        deviceScaleFactor: scale,
      });
      const page = await context.newPage();
      const errors = [];
      page.on("pageerror", (e) => errors.push(String(e)));
      await page.goto(`${base}/?quality=0&card=${id}&leaf=${dress}`);
      await page.waitForFunction(
        () => window.__road?.ready === true && window.__fleets?.ready === true,
        null,
        { timeout: 240_000 },
      );
      // The leaf laid and whole, the drawings this view wants drawn.
      await page.waitForFunction(
        () => {
          const leaf = document.querySelector("[data-el=ship-card]");
          return leaf && Number(getComputedStyle(leaf).opacity) > 0.999;
        },
        null,
        { timeout: 120_000 },
      );
      for (let k = 0, calm = 0; k < 300 && calm < 8; k++) {
        await page.waitForTimeout(50);
        const busy = await page.evaluate(() => {
          const sp = window.__fleets.sprites;
          return sp ? sp.queued + sp.inFlight : 0;
        });
        calm = busy === 0 ? calm + 1 : 0;
      }
      await page.evaluate(() => window.__fleets.rest(true));
      await page.waitForTimeout(2200);
      await page.evaluate(() => document.fonts.ready);
      const got = await page.evaluate(() => {
        const leaf = document.querySelector("[data-el=ship-card]");
        const box = leaf.getBoundingClientRect();
        const inner = document.querySelector("#fleets [data-el=card-inner]");
        const text = leaf.innerText.replace(/\s+/g, " ").trim();
        const fonts = [...document.fonts]
          .filter((f) => f.status === "loaded")
          .map((f) => `${f.family.replace(/["']/g, "")} ${f.style}`);
        return {
          leaf: [box.left, box.top, box.right, box.bottom],
          em: Number.parseFloat(getComputedStyle(leaf).fontSize),
          words: text.split(" ").length,
          ground: inner ? Number(getComputedStyle(inner).opacity) : -1,
          check: window.__fleets.cardCheck(),
          names: (window.__fleets.shipNames?.()?.names ?? [])
            .filter((x) => x.opacity > 0.01)
            .map((x) => x.text),
          fonts,
          frame: [window.innerWidth, window.innerHeight],
        };
      });
      const name = `card-${w}x${h}-${id}-${dress}`;
      if (shots) {
        const shot = await page.screenshot();
        const wide = w * scale >= 2560;
        if (!(wide && half === "only"))
          await writeFile(`${out}/${name}.png`, shot);
        if (wide && half)
          await sharp(shot)
            .resize({ width: Math.round((w * scale) / 2), kernel: "lanczos3" })
            .toFile(`${out}/${name}-half.png`);
      }
      const [l, t, r, b] = got.leaf;
      const c = got.check;
      const problems = [];
      if (errors.length) problems.push(`page errors: ${errors.join("; ")}`);
      if (l < 0 || t < 0 || r > got.frame[0] || b > got.frame[1])
        problems.push("the leaf is beyond the frame");
      if (!c) problems.push("no card open");
      else {
        if (!c.box) problems.push("her drawing's box is not known");
        if (c.under > 0)
          problems.push(`${c.under} of her ${c.ship} px lie under the leaf`);
        if (!(c.ship > 500)) problems.push(`only ${c.ship} px of her found`);
      }
      if (got.ground > 0.001)
        problems.push(`the caption's box at ${got.ground}`);
      const clear = c?.box ? (l - c.box[2]) / got.em : Number.NaN;
      const share = c?.box ? c.truck / got.frame[1] : Number.NaN;
      console.log(
        `${name}: leaf ${l.toFixed(0)},${t.toFixed(0)} to ${r.toFixed(0)},${b.toFixed(0)} of ${got.frame.join("×")} (${(r - l).toFixed(0)}×${(b - t).toFixed(0)}, em ${got.em.toFixed(1)}), ${got.words} words; ` +
          `her box ${c?.box ? c.box.map((v) => v.toFixed(0)).join(",") : "?"}, clear of the leaf by ${clear.toFixed(2)} em; her pixels ${c?.ship ?? "?"}, under the leaf ${c?.under ?? "?"}; ` +
          `her truck ${(share * 100).toFixed(1)} % of the frame's height, quarter ${c?.quarter ?? "?"}°; caption ${got.ground}; names lettered: ${got.names.join(", ") || "none"}; faces: ${got.fonts.join(", ")}` +
          (problems.length ? `  FAILED: ${problems.join("; ")}` : "  ok"),
      );
      if (problems.length) failed++;
      await context.close();
    }
  }
}
await browser.close();
if (failed) {
  console.error(`cards-shots: ${failed} failed`);
  process.exit(1);
}
console.log("cards-shots: every leaf within its frame and off its ship");
