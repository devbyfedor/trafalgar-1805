// Frames of the whole morning in the fleet pass lab (/lab/fleet-pass/ with
// ?morning=top and ?morning=low: the scroll is the story's clock, the ships
// on their paths, a test camera from above and low; A3 part 3), at hours of
// the clock, each once its drawings have settled, at the laptop's size
// (1280×720 at 1.5); prints for each the ships in the frame, how many show
// as drawings and as glyphs, the nearest two ships and the nearest ship to
// the land. Development only; not `npm run screenshots`.
//   node scripts/dev/pass-morning.mjs <out-dir> [name=hour ...]
// BASE (http://127.0.0.1:3000), W, H, S, QUALITY (0), VIEWS (top,low),
// REST=0 for the live scene's frames, QUERY: more of the page's query.
import { mkdir } from "node:fs/promises";
import path from "node:path";
import { chromium } from "@playwright/test";

const base = process.env.BASE ?? "http://127.0.0.1:3000";
const [outDir, ...asked] = process.argv.slice(2);
if (!outDir) {
  console.log(
    "usage: node scripts/dev/pass-morning.mjs <out-dir> [name=hour ...]",
  );
  process.exit(1);
}
const W = Number(process.env.W ?? 1280);
const H = Number(process.env.H ?? 720);
const S = Number(process.env.S ?? 1.5);
const views = (process.env.VIEWS ?? "top,low").split(",");
// The order's six moments (hours of the clock as decimals), by the clock:
// the two columns read as lines from about 9.30 (the research: 9 to 10),
// the allied line as a crescent from about 10.30.
const moments = (
  asked.length
    ? asked
    : [
        "0600-dawn=6",
        "0830-wear-middle=8.5",
        "0936-two-columns=9.6",
        "1030-crescent=10.5",
        "1100-eleven=11",
        "1140-end=11.6667",
      ]
).map((a) => {
  const [name, hour] = a.split("=");
  return { name, hour: Number(hour) };
});
const FROM = 6;
const TO = 6 + 340 / 60;
const hm = (h) =>
  `${Math.floor(h + 1e-6)}.${String(Math.round(((h + 1e-6) % 1) * 60)).padStart(2, "0")}`;

await mkdir(outDir, { recursive: true });
const browser = await chromium.launch({ channel: "chromium" });
const errors = [];
for (const view of views) {
  const page = await (
    await browser.newContext({
      viewport: { width: W, height: H },
      deviceScaleFactor: S,
    })
  ).newPage();
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  await page.goto(
    `${base}/lab/fleet-pass/?quality=${process.env.QUALITY ?? 0}&morning=${view}${process.env.QUERY ?? ""}`,
    { timeout: 300_000 },
  );
  await page.waitForFunction(() => window.__pass?.ready === true, null, {
    timeout: 300_000,
  });
  const atRest = process.env.REST !== "0";
  await page.evaluate((on) => window.__pass.rest?.(on), atRest);
  for (const m of moments) {
    const p = Math.min(1, Math.max(0, (m.hour - FROM) / (TO - FROM)));
    await page.evaluate((q) => window.__pass.jump(q), p);
    let calm = 0;
    for (let k = 0; k < 400 && calm < 20; k++) {
      await page.waitForTimeout(50);
      const s = await page.evaluate(() => window.__pass.sprites);
      calm = !s || (s.queued === 0 && s.inFlight === 0) ? calm + 1 : 0;
    }
    await page.waitForTimeout(600);
    const info = await page.evaluate(() => {
      const fleet = window.__pass.fleet();
      const km = 1000 * Math.cos((36.15 * Math.PI) / 180);
      let near = { m: Number.POSITIVE_INFINITY, a: "", b: "" };
      for (let i = 0; i < fleet.length; i++)
        for (let j = i + 1; j < fleet.length; j++) {
          const d =
            Math.hypot(fleet[i].x - fleet[j].x, fleet[i].y - fleet[j].y) * km;
          if (d < near.m) near = { m: d, a: fleet[i].id, b: fleet[j].id };
        }
      const land = fleet.reduce((a, b) => (b.sea < a.sea ? b : a));
      const rec = window.__pass.record(true, 2);
      void rec;
      return new Promise((done) =>
        requestAnimationFrame(() =>
          requestAnimationFrame(() => {
            const r = window.__pass.record(false);
            const o = (r.frames - 1) * r.stride;
            let inFrame = 0;
            let drawn = 0;
            let glyphs = 0;
            for (let i = 0; i < (r.stride - r.head) / r.ship; i++) {
              const b = o + r.head + i * r.ship;
              if (!r.data[b + 8]) continue;
              inFrame++;
              if (r.data[b + 10] > 0.5) drawn++;
              else if (r.data[b] > 0.5) glyphs++;
            }
            done({
              clock: window.__pass.clock(),
              near,
              land: { id: land.id, km: land.sea },
              inFrame,
              drawn,
              glyphs,
            });
          }),
        ),
      );
    });
    const file = path.join(outDir, `${m.name}-${view}.png`);
    await page.screenshot({ path: file });
    console.log(
      `${view} ${m.name} (${hm(info.clock ?? m.hour)}): ${info.inFrame} ships in the frame, ${info.drawn} as drawings, ${info.glyphs} as glyphs; the nearest two ${Math.round(info.near.m)} m (${info.near.a}, ${info.near.b}); the nearest to the land ${info.land.id}, ${info.land.km.toFixed(1)} km of sea -> ${file}`,
    );
  }
  await page.close();
}
if (errors.length)
  console.log(`page errors: ${errors.slice(0, 5).join(" | ")}`);
await browser.close();
process.exit(errors.length ? 1 : 0);
