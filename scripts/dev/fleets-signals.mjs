// Scene 3's morning signals and far line (A4 part 2): where each hoist flies
// on the scroll, and what of it the camera shows there. Development only.
//   node scripts/dev/fleets-signals.mjs <out-dir>
// For each hoist: its stretch of the scroll and the clock there; at its
// middle, at rest: the flags drawn (their size and opacity), the ship as a
// drawing or a glyph, and a frame. Then the far line's count at the hero
// view. Exit 1 if a hoist of the Victory's or the Bucentaure's shows no
// flag at its middle.
// BASE (http://127.0.0.1:3000), W, H, S (1280, 720, 1.5), QUALITY (0).
import { mkdir } from "node:fs/promises";
import path from "node:path";
import { chromium } from "@playwright/test";

const base = process.env.BASE ?? "http://127.0.0.1:3000";
const outDir = process.argv[2];
if (!outDir) {
  console.log("usage: node scripts/dev/fleets-signals.mjs <out-dir>");
  process.exit(1);
}
const W = Number(process.env.W ?? 1280);
const H = Number(process.env.H ?? 720);
const S = Number(process.env.S ?? 1.5);
await mkdir(outDir, { recursive: true });
const browser = await chromium.launch({ channel: "chromium" });
const page = await (
  await browser.newContext({
    viewport: { width: W, height: H },
    deviceScaleFactor: S,
  })
).newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
page.on("console", (m) => {
  if (m.type() === "error") errors.push(m.text());
});
await page.goto(`${base}/?quality=${process.env.QUALITY ?? 0}`);
await page.waitForFunction(
  () => window.__road?.ready === true && window.__fleets?.ready === true,
  null,
  { timeout: 240_000 },
);
const html = await (await fetch(`${base}/`)).text();
const buildId =
  html.match(/\\?"b\\?":\\?"([A-Za-z0-9_-]{6,64})\\?"/)?.[1] ?? "dev";
console.log(`build ${buildId} at ${base}; ${W}x${H} at ${S}`);

const settle = async () => {
  await page.waitForTimeout(900);
  let calm = 0;
  for (let k = 0; k < 400 && calm < 12; k++) {
    await page.waitForTimeout(50);
    const busy = await page.evaluate(() => {
      const f = window.__fleets;
      const sp = f.sprites;
      const st = f.state();
      return (sp ? sp.queued + sp.inFlight : 0) + (st.made ? 0 : 1);
    });
    calm = busy === 0 ? calm + 1 : 0;
  }
  await page.evaluate(() => window.__fleets.rest(true));
  await page.waitForTimeout(500);
};
const hhmm = (clock) => {
  const hh = Math.floor(clock + 1e-9);
  return `${hh}.${String(Math.round((clock - hh) * 60)).padStart(2, "0")}`;
};

await page.evaluate(() => window.__fleets.jump(0.2));
await settle();
const spans = await page.evaluate(() => window.__fleets.signals().spans);
const KINDS = [
  "1",
  "2",
  "3",
  "6",
  "7",
  "NE",
  "SE",
  "white pendant",
  "red pendant",
  "red",
  "white",
  "blue",
  "yellow",
];
let failed = false;
for (const [k, [ship, up, down]] of spans.entries()) {
  const mid = (up + down) / 2 + 0.045;
  await page.evaluate(
    (s) => window.__fleets.jump(s / window.__fleets.pin.length),
    mid,
  );
  await settle();
  const r = await page.evaluate((id) => {
    const f = window.__fleets;
    const i = f.ids.indexOf(id);
    const flags = f.signals().flags.filter((row) => row[5] === i);
    const v = f.view(id);
    return {
      clock: f.clock(),
      altitude: f.stats.altitude,
      flags,
      drawing: v ? v.drawAlpha : 0,
      truck: v ? v.dispTruck : 0,
    };
  }, ship);
  const file = path.join(
    outDir,
    `signal-${String(k).padStart(2, "0")}-${ship}.png`,
  );
  await page.screenshot({ path: file });
  const shown = r.flags.filter((row) => row[4] > 0.5);
  console.log(
    `${ship}: up from screen ${up.toFixed(2)} to ${down.toFixed(2)} (${hhmm(await page.evaluate((s) => window.__fleets.clockAt(s / window.__fleets.pin.length), up))} to ${hhmm(await page.evaluate((s) => window.__fleets.clockAt(s / window.__fleets.pin.length), down))}); at ${mid.toFixed(2)} (${hhmm(r.clock)}, the eye ${r.altitude} km up) she is ${r.drawing > 0.5 ? `a drawing ${(r.truck / S).toFixed(0)} CSS px tall` : "a glyph or out of sight"}: ${r.flags.length ? `${shown.length} of ${r.flags.length} flags over half shown: ${r.flags.map((row) => `${KINDS[row[6]]} ${(row[2] - row[0]).toFixed(1)}x${(row[3] - row[1]).toFixed(1)} px a${row[4].toFixed(2)}`).join(", ")}` : "no flag drawn"} -> ${file}`,
  );
  if ((ship === "victory" || ship === "bucentaure") && shown.length === 0)
    failed = true;
}
await page.evaluate(() => window.__fleets.jump(0.24));
await settle();
const far = await page.evaluate(() => window.__fleets.farLine());
console.log(
  `the far line in the hero view (p 0.24): ${far.count} silhouettes; ${far.shown.length} over 0.05 shown`,
);
if (errors.length) {
  console.log(`page errors:\n  ${errors.slice(0, 10).join("\n  ")}`);
  failed = true;
}
await browser.close();
process.exit(failed ? 1 : 0);
