// The frames of a fly-to and of the way back (stage B, B2 part 4): the
// scroll's view before the click, the middle of the glide to her, her card
// open, the middle of the glide back, and the scroll's view again
// (development only, not part of the site or the tests).
//   node scripts/dev/fly-shots.mjs [screen:ship ...]
// Without arguments: the Téméraire from the British pass and the Santa Ana
// from the allied. Needs a server with the production build (BASE,
// http://127.0.0.1:4180); confirm it with served.mjs first. SIZES the sizes
// as WxH@scale, comma separated (the four sizes); HALF=1 saves the frames of
// 2560 px and wider at half size; OUT the folder
// (docs/screenshots/scene-03/stage-b/fly-to).
//
// Her card is opened by a real click on her (the pointer at a point of her
// the page itself would open her by: `__fleets.shipSpot`) and closed by
// Escape. The fly-to's clock is held to a sixtieth of a second a frame and
// stopped at the middle of each glide for its frame (`__fleets.flyClock`),
// so the middle is the same frame every run; the drawings the painters
// deliver while it stands are in it (a reader passes it in a sixtieth of a
// second). Each frame is named fly-<W>x<H>-<ship>-<n>-<what>.png. It checks
// as it goes (exit 1): the leaf whole in the frame and off her drawing's box
// with her card open; the scroll where it was and the frame after the same
// as the frame before (the page's pixels: over DIFFER of them by more than
// two levels fails).
import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import { chromium } from "@playwright/test";
import sharp from "sharp";

const base = process.env.BASE ?? "http://127.0.0.1:4180";
const dir = process.env.OUT ?? "docs/screenshots/scene-03/stage-b/fly-to";
const half = process.env.HALF === "1";
const sizes = (
  process.env.SIZES ?? "1280x720@1.5,1920x1080@1,2560x1440@1,3440x1440@1"
)
  .split(",")
  .map((s) => {
    const m = s.match(/^(\d+)x(\d+)(?:@([\d.]+))?$/);
    if (!m) throw new Error(`a size is WxH@scale, not "${s}"`);
    return { w: Number(m[1]), h: Number(m[2]), scale: Number(m[3] ?? 1) };
  });
const flights = (
  process.argv.length > 2
    ? process.argv.slice(2)
    : ["11.0:temeraire", "14.3:santa-ana"]
).map((f) => {
  const m = f.match(/^([\d.]+):([a-z-]+)$/);
  if (!m) throw new Error(`a flight is screen:ship, not "${f}"`);
  return { screen: Number(m[1]), ship: m[2] };
});
/** The frame after may differ from the frame before in this share of its pixels (by more than two levels): the names' and the sea's own noise. */
const DIFFER = 0.002;
await mkdir(dir, { recursive: true });

const browser = await chromium.launch({ channel: "chromium" });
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
  for (const { screen, ship } of flights) {
    const small = half && w >= 2560;
    const shot = async (n, what) => {
      const file = join(dir, `fly-${w}x${h}-${ship}-${n}-${what}.png`);
      const buffer = await page.screenshot({ path: small ? undefined : file });
      if (small)
        await sharp(buffer)
          .resize(Math.round((w * scale) / 2))
          .toFile(file);
      return buffer;
    };
    const until = (phase, share) =>
      page.evaluate(
        ([phase, share]) =>
          new Promise((done) => {
            const f = window.__fleets;
            // (The glide to her ends at her card's view, 2; the glide back
            // at none, 0.)
            const over = phase === 1 ? 2 : 0;
            const look = () => {
              const c = f.card();
              if (c.phase === phase && c.share >= share) {
                f.flyClock(0);
                done(true);
              } else if (c.phase === over) done(false);
              else requestAnimationFrame(look);
            };
            look();
          }),
        [phase, share],
      );
    await page.evaluate((q) => window.__fleets.jump(q), screen / 18);
    await page.waitForFunction(
      () => {
        const st = window.__fleets.state();
        return st.made && st.active;
      },
      null,
      { timeout: 120_000 },
    );
    await page.waitForTimeout(3000);
    const spot = await page.evaluate(
      (id) => window.__fleets.shipSpot(id),
      ship,
    );
    if (!spot) {
      failed++;
      console.log(
        `${w}x${h} ${ship}: no point of her to click at screen ${screen}`,
      );
      continue;
    }
    const y0 = await page.evaluate(() => window.scrollY);
    await page.mouse.move(spot[0], spot[1]);
    await page.waitForTimeout(200);
    const before = await shot(1, "before");
    await page.evaluate(() => window.__fleets.flyClock(1 / 60));
    await page.mouse.click(spot[0], spot[1]);
    const midIn = await until(1, 0.5);
    const secondsIn = await page.evaluate(() => window.__fleets.card().seconds);
    await page.waitForTimeout(120);
    await shot(2, "to-her");
    await page.evaluate(() => window.__fleets.flyClock(1 / 60));
    await page.waitForFunction(
      (id) => {
        const leaf = document.querySelector("[data-el=ship-card]");
        return (
          window.__fleets.card().placed &&
          leaf?.getAttribute("data-ship") === id &&
          Number(getComputedStyle(leaf).opacity) > 0.999
        );
      },
      ship,
      { timeout: 60_000 },
    );
    // (The pointer off the frame's things, as a reader's who reads the card.)
    await page.mouse.move(8, h - 8);
    await page.waitForTimeout(400);
    await shot(3, "card");
    const open = await page.evaluate(() => {
      const leaf = document
        .querySelector("[data-el=ship-card]")
        .getBoundingClientRect();
      return {
        leaf: [leaf.left, leaf.top, leaf.right, leaf.bottom],
        check: window.__fleets.cardCheck(),
        focus: document.activeElement?.getAttribute("data-el") ?? "",
      };
    });
    await page.keyboard.press("Escape");
    const midBack = await until(3, 0.5);
    const secondsBack = await page.evaluate(
      () => window.__fleets.card().seconds,
    );
    await page.waitForTimeout(120);
    await shot(4, "back");
    await page.evaluate(() => window.__fleets.flyClock(1 / 60));
    await page.waitForFunction(() => window.__fleets.card().phase === 0, null, {
      timeout: 30_000,
    });
    await page.evaluate(() => window.__fleets.flyClock(null));
    await page.mouse.move(spot[0], spot[1]);
    await page.waitForTimeout(2500);
    const after = await shot(5, "after");
    const y1 = await page.evaluate(() => window.scrollY);
    const raw = async (png) => {
      const { data, info } = await sharp(png)
        .removeAlpha()
        .raw()
        .toBuffer({ resolveWithObject: true });
      return { data, width: info.width, height: info.height };
    };
    const a = await raw(before);
    const b = await raw(after);
    let differ = 0;
    for (let o = 0; o < a.data.length; o += 3)
      if (
        Math.abs(a.data[o] - b.data[o]) > 2 ||
        Math.abs(a.data[o + 1] - b.data[o + 1]) > 2 ||
        Math.abs(a.data[o + 2] - b.data[o + 2]) > 2
      )
        differ++;
    const share = differ / (a.width * a.height);
    const problems = [];
    if (!midIn) problems.push("the glide to her was over before its middle");
    if (!midBack) problems.push("the glide back was over before its middle");
    const [l, t, r, bottom] = open.leaf;
    if (l < 0 || t < 0 || r > w || bottom > h)
      problems.push("the leaf is beyond the frame");
    if (!open.check?.box) problems.push("her drawing's box is not known");
    else if (open.check.under > 0 || l < open.check.box[2])
      problems.push("the leaf lies on her");
    if (open.focus !== "ship-card")
      problems.push(`the focus is on "${open.focus}", not on the card`);
    if (Math.abs(y1 - y0) > 0.5)
      problems.push(`the scroll moved from ${y0} to ${y1}`);
    if (a.width !== b.width || share > DIFFER)
      problems.push(
        `the frame after differs from the frame before in ${(100 * share).toFixed(3)} % of its pixels`,
      );
    if (problems.length) failed++;
    console.log(
      `${w}x${h}@${scale} ${ship} from screen ${screen}: ${problems.length ? `FAILED: ${problems.join("; ")}` : "met"}; clicked at ${spot.map((v) => v.toFixed(0)).join(", ")}; the glide to her ${secondsIn.toFixed(3)} s, back ${secondsBack.toFixed(3)} s; the scroll ${y0} before, ${y1} after; the frame after against the frame before: ${differ} px of ${a.width * a.height} differ by more than two levels (${(100 * share).toFixed(4)} %)`,
    );
  }
  if (errors.length) {
    failed++;
    console.log(`${w}x${h}: page errors: ${errors.join("; ")}`);
  }
  await context.close();
}
await browser.close();
if (failed) {
  console.error(`fly-shots: ${failed} failed`);
  process.exit(1);
}
console.log(`fly-shots: the frames are in ${dir}`);
