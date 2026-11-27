// Frames of scene 3's plan in ink (stage B, B1), at rest, at the screens of
// its scroll given, in each variant of the arrows' line and at each size
// (development only, not part of the site or the tests).
//   node scripts/dev/plan-shots.mjs [screen ...]
// With no arguments: 8.3 (the pen on the crescent's line), 8.72 (the arrows
// on their way), 9.15 (the whole plan) and 9.5 (the ink going out).
// Needs a server with the production build (BASE, http://127.0.0.1:4180);
// confirm it with served.mjs first. OUT is the folder for the frames
// (.claude/b1/shots); SIZES the sizes as WxH@scale, comma separated (the
// four sizes); INK the variants (solid,dashed); HALF=1 saves the frames of
// 2560 px and wider at half their size as well as whole (HALF=only: only
// halved). Each frame is named plan-<variant>-<W>x<H>-<screen>.png. Prints
// what the plan's hook reports at each frame (how far each stroke is drawn,
// each name's opacity).
import { mkdir, writeFile } from "node:fs/promises";
import { chromium } from "@playwright/test";
import sharp from "sharp";

const base = process.env.BASE ?? "http://127.0.0.1:4180";
const out = process.env.OUT ?? ".claude/b1/shots";
const sizes = (
  process.env.SIZES ?? "1280x720@1.5,1920x1080@1,2560x1440@1,3440x1440@1"
)
  .split(",")
  .map((s) => {
    const m = s.match(/^(\d+)x(\d+)(?:@([\d.]+))?$/);
    if (!m) throw new Error(`a size is WxH@scale, not "${s}"`);
    return { w: Number(m[1]), h: Number(m[2]), scale: Number(m[3] ?? 1) };
  });
const variants = (process.env.INK ?? "solid,dashed").split(",");
const screens = process.argv.slice(2).map(Number);
if (!screens.length) screens.push(8.3, 8.72, 9.15, 9.5);
const half = process.env.HALF ?? "";
const FLEETS_LENGTH = 18;

await mkdir(out, { recursive: true });
const browser = await chromium.launch({ channel: "chromium" });
for (const { w, h, scale } of sizes) {
  for (const variant of variants) {
    const context = await browser.newContext({
      viewport: { width: w, height: h },
      deviceScaleFactor: scale,
    });
    const page = await context.newPage();
    await page.goto(`${base}/?quality=0&ink=${variant}`);
    await page.waitForFunction(
      () => window.__road?.ready === true && window.__fleets?.ready === true,
      null,
      { timeout: 240_000 },
    );
    for (const s of screens) {
      await page.evaluate((q) => window.__fleets.jump(q), s / FLEETS_LENGTH);
      // The drawings this view wants drawn, then the frame at rest, and the
      // lettering's own clock run out (a label's least time at a place and
      // its crossfade).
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
      const plan = await page.evaluate(() => {
        const p = window.__fleets.plan?.();
        return p
          ? {
              variant: p.variant,
              strokes: p.strokes.map(
                (t) => `${t.id} ${t.drawn.toFixed(2)}@${t.shown.toFixed(2)}`,
              ),
              names: p.names
                .filter((n) => n.opacity > 0.01)
                .map((n) => `${n.text} ${n.opacity.toFixed(2)}`),
            }
          : null;
      });
      const shot = await page.screenshot();
      const name = `plan-${variant}-${w}x${h}-${s.toFixed(2)}`;
      const wide = w * scale >= 2560;
      if (!(wide && half === "only"))
        await writeFile(`${out}/${name}.png`, shot);
      if (wide && half)
        await sharp(shot)
          .resize({ width: Math.round((w * scale) / 2), kernel: "lanczos3" })
          .toFile(`${out}/${name}-half.png`);
      console.log(
        `${name}: ${plan ? `${plan.variant}; ${plan.strokes.join(", ")}; names: ${plan.names.join(", ") || "none"}` : "no plan"}`,
      );
      await page.evaluate(() => window.__fleets.rest(false));
    }
    await context.close();
  }
}
await browser.close();
