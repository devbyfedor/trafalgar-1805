// Frames taken while the wheel turns at 300 px/s round the Santisima
// Trinidad's bow and into her glide (screens 14.6 to 15.5), to look at what
// a ship without her own view's drawing shows. Session 59.
import { chromium } from "@playwright/test";

const base = process.env.BASE ?? "http://127.0.0.1:4180";
const dir = process.argv[2];
const S = 1.5;
const browser = await chromium.launch({ channel: "chromium" });
const page = await (
  await browser.newContext({
    viewport: { width: 1280, height: 720 },
    deviceScaleFactor: S,
  })
).newPage();
await page.goto(`${base}/?quality=0`);
await page.waitForFunction(
  () => window.__road?.ready === true && window.__fleets?.ready === true,
  null,
  { timeout: 240_000 },
);
const from = Number(process.env.FROM ?? 14.6);
const to = Number(process.env.TO ?? 15.5);
const at = (process.env.AT ?? "14.95,15.05,15.15,15.25,15.35")
  .split(",")
  .map(Number);
await page.evaluate((s) => window.__fleets.jump(s / 18), from);
await page.waitForTimeout(4000);
await page.mouse.move(640, 360);
const y0 = await page.evaluate((s) => window.__fleets.scrollFor(s / 18), from);
const y1 = await page.evaluate((s) => window.__fleets.scrollFor(s / 18), to);
const total = y1 - y0;
let sent = 0;
let next = 0;
// The wheel's clock stands while a frame is shot.
let clock = 0;
let t = Date.now();
while (sent < total - 0.5) {
  await page.waitForTimeout(16);
  clock += Date.now() - t;
  t = Date.now();
  const due = Math.min(total, (300 * clock) / 1000);
  const d = due - sent;
  if (d >= 1 || due >= total) {
    await page.mouse.wheel(0, d * S);
    sent += d;
  }
  const s = await page.evaluate(() => window.__fleets.state().screens);
  if (next < at.length && s >= at[next]) {
    await page.screenshot({
      path: `${dir}/motion-${s.toFixed(2)}.png`,
    });
    console.log(`shot at screen ${s.toFixed(2)}`);
    next++;
    t = Date.now();
  }
}
await browser.close();
