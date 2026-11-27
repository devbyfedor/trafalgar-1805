// The fleet pass lab's changes without a step (review 1.15, and the glyph of
// a late drawing): with the eye still on one ship, her hour is changed, her
// heading is turned across its steps slowly and fast, and every drawing is
// forgotten so that hers comes late; her box is read back frame by frame
// (`__pass.crossing`). A change without a step has no frame that carries
// most of the whole change, and her glyph's opacity never moves by more
// than a quarter in a frame. Development only.
//   node scripts/dev/pass-crossing.mjs [out.json]
// BASE (http://127.0.0.1:3000), W, H, S, QUALITY (0), SHIP (victory).
import { writeFile } from "node:fs/promises";
import { chromium } from "@playwright/test";

const base = process.env.BASE ?? "http://127.0.0.1:3000";
const W = Number(process.env.W ?? 1280);
const H = Number(process.env.H ?? 720);
const S = Number(process.env.S ?? 1.5);
const ship = process.env.SHIP ?? "victory";
const out = process.argv[2];

const browser = await chromium.launch({ channel: "chromium" });
const page = await (
  await browser.newContext({
    viewport: { width: W, height: H },
    deviceScaleFactor: S,
  })
).newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(String(e)));
page.on("console", (m) => {
  if (m.type() === "error") errors.push(m.text());
});
await page.goto(
  `${base}/lab/fleet-pass/?quality=${process.env.QUALITY ?? 0}&p=0.2`,
  { waitUntil: "load", timeout: 300_000 },
);
await page.waitForFunction(() => window.__pass?.ready === true, null, {
  timeout: 300_000,
});

const median = (a) => {
  const s = [...a].sort((x, y) => x - y);
  return s.length ? s[Math.floor(s.length / 2)] : 0;
};
const rows = [];
let failed = 0;
async function run(name, view, change, frames, judge) {
  await page.evaluate(
    ([id, v]) => window.__pass.lookAt(id, v[0], v[1], v[2], 0.03),
    [ship, view],
  );
  await page.evaluate(([id]) => window.__pass.turn(id, 50), [ship]);
  await page.evaluate(() => window.__pass.setState("dawn"));
  await page.waitForTimeout(600);
  const r = await page.evaluate(
    ([id, c, n]) => window.__pass.crossing(id, c, n),
    [ship, change, frames],
  );
  if (!r) throw new Error(`${name}: no result`);
  const max = Math.max(...r.steps);
  const at = r.steps.indexOf(max);
  // (From the twelfth frame: forgetting every drawing at the tenth is the
  // check's own doing, and brings the glyph back at once.)
  const glyphStep = Math.max(
    0,
    ...r.glyph.slice(13).map((g, k) => Math.abs(g - r.glyph[k + 12])),
  );
  const row = {
    name,
    box: r.box,
    total: r.total,
    maxStep: max,
    at,
    share: r.total > 0 ? max / r.total : 0,
    median: median(r.steps),
    glyphStep,
    glyphFrom: r.glyph[0],
    glyphTo: r.glyph[r.glyph.length - 1],
    shownMin: Math.min(...r.shown),
  };
  const verdict = judge({ ...row, steps: r.steps });
  if (verdict) failed++;
  rows.push({
    ...row,
    failed: verdict ?? null,
    steps: r.steps,
    glyph: r.glyph,
  });
  console.log(
    `${verdict ? "FAIL" : "ok  "} ${name}: her box ${r.box[2]}x${r.box[3]} px; the whole change ${r.total.toFixed(2)} levels; the largest frame's ${max.toFixed(2)} (frame ${at}), ${(row.share * 100).toFixed(0)} % of it; the median frame's ${row.median.toFixed(3)}; glyph ${row.glyphFrom.toFixed(2)} to ${row.glyphTo.toFixed(2)}, its largest step ${glyphStep.toFixed(3)}; her drawing shown at least ${row.shownMin.toFixed(2)}${verdict ? `  <- ${verdict}` : ""}`,
  );
}

// Near (her truck about 180 device px: one drawing at her own bearing) and
// further off (about 75: the plan's mix of bearings and sizes).
const NEAR = [200, 0.5, 0.05];
const FAR = [200, 1.2, 0.09];
const share = (limit) => (r) =>
  r.total > 0.3 && r.share > limit
    ? `a frame carries ${(r.share * 100).toFixed(0)} % of the change (the limit ${limit * 100} %)`
    : undefined;
// A step: a frame whose change stands out of the frames beside it (a
// crossing is a ramp: each frame's change is near its neighbours').
const spike = () => (r) => {
  let worst = 0;
  let at = -1;
  for (let k = 1; k < r.steps.length - 1; k++) {
    const over =
      r.steps[k] - (1.6 * Math.max(r.steps[k - 1], r.steps[k + 1]) + 0.3);
    if (over > worst) {
      worst = over;
      at = k;
    }
  }
  return at < 0
    ? undefined
    : `frame ${at} changes ${r.steps[at].toFixed(2)} levels between ${r.steps[at - 1].toFixed(2)} and ${r.steps[at + 1].toFixed(2)}: a step`;
};
await run(
  "the hour, near (dawn to forenoon)",
  NEAR,
  { state: "forenoon" },
  120,
  share(0.3),
);
await run(
  "the hour, far (dawn to forenoon)",
  FAR,
  { state: "forenoon" },
  120,
  share(0.3),
);
await run(
  "the hour, near (dawn to approach)",
  NEAR,
  { state: "approach" },
  120,
  share(0.3),
);
await run(
  "the heading's step, slow, near (50 to 60 deg at 3 deg/s)",
  NEAR,
  { turn: [50, 60, 200] },
  260,
  spike(4),
);
await run(
  "the heading's step, slow, far (50 to 70 deg at 12 deg/s)",
  FAR,
  { turn: [50, 70, 100] },
  160,
  spike(4),
);
await run(
  "the heading's steps, fast, far (50 to 110 deg at 36 deg/s)",
  FAR,
  { turn: [50, 110, 100] },
  160,
  spike(4),
);
await run(
  "a late drawing's glyph, near (every drawing forgotten)",
  NEAR,
  { clear: true },
  200,
  (r) =>
    r.glyphStep > 0.25
      ? `her glyph's opacity moved ${r.glyphStep.toFixed(2)} in a frame (the limit 0.25)`
      : undefined,
);
await run(
  "a late drawing's glyph, far (every drawing forgotten)",
  FAR,
  { clear: true },
  200,
  (r) =>
    r.glyphStep > 0.25
      ? `her glyph's opacity moved ${r.glyphStep.toFixed(2)} in a frame (the limit 0.25)`
      : undefined,
);
if (errors.length) {
  console.log(`page errors: ${errors.slice(0, 5).join(" | ")}`);
  failed++;
}
if (out) await writeFile(out, JSON.stringify(rows));
await browser.close();
console.log(failed ? `FAILED: ${failed}` : "all passed");
process.exit(failed ? 1 : 0);
