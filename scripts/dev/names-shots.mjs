// Frames of scene 3's review with the ships' names (stage B, B2), at rest,
// at the screens of its scroll given and at each size (development only, not
// part of the site or the tests).
//   node scripts/dev/names-shots.mjs [screen ...]
// With no arguments: the pass along the British columns (10.45, 10.75, 11.15,
// 11.5), the way in to the Victory's close-up (11.8, 11.95), the pass along
// the allied line (14.0, 14.25, 14.5, 14.75) and the way in to the Santísima
// Trinidad's (14.98, 15.15).
// Needs a server with the production build (BASE, http://127.0.0.1:4180);
// confirm it with served.mjs first. OUT is the folder for the frames
// (.claude/b2p1/shots); SIZES the sizes as WxH@scale, comma separated (the
// four sizes); HALF=1 saves the frames of 2560 px and wider at half their
// size as well as whole (HALF=only: only halved). NAMES is the page's
// `?names=` (none: the scene's own, "chart"; "square"; "off"). Each frame is
// named names-<lie>-<W>x<H>-<screen>.png. Prints the names lettered in each
// frame (each with how much of it shows).
import { mkdir, writeFile } from "node:fs/promises";
import { chromium } from "@playwright/test";
import sharp from "sharp";

const base = process.env.BASE ?? "http://127.0.0.1:4180";
const out = process.env.OUT ?? ".claude/b2p1/shots";
const lie = process.env.NAMES ?? "";
const sizes = (
  process.env.SIZES ?? "1280x720@1.5,1920x1080@1,2560x1440@1,3440x1440@1"
)
  .split(",")
  .map((s) => {
    const m = s.match(/^(\d+)x(\d+)(?:@([\d.]+))?$/);
    if (!m) throw new Error(`a size is WxH@scale, not "${s}"`);
    return { w: Number(m[1]), h: Number(m[2]), scale: Number(m[3] ?? 1) };
  });
const screens = process.argv.slice(2).map(Number);
if (!screens.length)
  screens.push(
    10.45,
    10.75,
    11.15,
    11.5,
    11.8,
    11.95,
    14.0,
    14.25,
    14.5,
    14.75,
    14.98,
    15.15,
  );
const half = process.env.HALF ?? "";
const FLEETS_LENGTH = 18;

await mkdir(out, { recursive: true });
const browser = await chromium.launch({ channel: "chromium" });
for (const { w, h, scale } of sizes) {
  const context = await browser.newContext({
    viewport: { width: w, height: h },
    deviceScaleFactor: scale,
  });
  const page = await context.newPage();
  await page.goto(`${base}/?quality=0${lie ? `&names=${lie}` : ""}`);
  await page.waitForFunction(
    () => window.__road?.ready === true && window.__fleets?.ready === true,
    null,
    { timeout: 240_000 },
  );
  for (const s of screens) {
    await page.evaluate((q) => window.__fleets.jump(q), s / FLEETS_LENGTH);
    // The drawings this view wants drawn, then the frame at rest, and the
    // lettering's own clock run out (a name's least time at a place and its
    // crossfade).
    await page.waitForTimeout(700);
    for (let k = 0, calm = 0; k < 300 && calm < 8; k++) {
      await page.waitForTimeout(50);
      const busy = await page.evaluate(() => {
        const sp = window.__fleets.sprites;
        const st = window.__fleets.state();
        return (
          (sp ? sp.queued + sp.inFlight : 0) +
          (st.screens > 0.6 && !st.made ? 1 : 0)
        );
      });
      calm = busy === 0 ? calm + 1 : 0;
    }
    await page.evaluate(() => window.__fleets.rest(true));
    await page.waitForTimeout(2200);
    const got = await page.evaluate(() => {
      const n = window.__fleets.shipNames?.();
      return n
        ? {
            lie: n.lie,
            asked: n.asked.filter((a) => a.asked > 0.01).length,
            names: n.names
              .filter((x) => x.opacity > 0.01)
              .map((x) => `${x.text} ${x.opacity.toFixed(2)}`),
          }
        : null;
    });
    const shot = await page.screenshot();
    const name = `names-${got?.lie ?? "off"}-${w}x${h}-${s.toFixed(2)}`;
    const wide = w * scale >= 2560;
    if (!(wide && half === "only")) await writeFile(`${out}/${name}.png`, shot);
    if (wide && half)
      await sharp(shot)
        .resize({ width: Math.round((w * scale) / 2), kernel: "lanczos3" })
        .toFile(`${out}/${name}-half.png`);
    console.log(
      `${name}: ${got ? `${got.asked} asked, ${got.names.length} lettered: ${got.names.join(", ") || "none"}` : "no names"}`,
    );
    await page.evaluate(() => window.__fleets.rest(false));
  }
  await context.close();
}
await browser.close();
