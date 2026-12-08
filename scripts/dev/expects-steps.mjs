// Scene 4 (A3 part 2): no jerk of a ship or a flag, by frames. Frames at fine
// steps of its scroll, each at rest on a held idle clock (as
// expects-check.mjs shots), and the change from each to the next: the
// pixels that differ by more than LEVELS. A step whose change stands far
// above both its neighbours' (more than SPIKE times the larger, and over a
// floor) is a jerk candidate: its two frames and their difference are kept
// for the eye. The camera's, the ships' and the hoists' own motion is proven
// smooth by the unit tests (tests/unit/expects-scene.test.ts); this finds
// what only the frames show (a far drawing laid anew, a flag appearing).
// Development only; no timing.
//   node scripts/dev/expects-steps.mjs <out-dir> <from> <to> <step>
// BASE (http://127.0.0.1:3000), W, H, S (1280, 720, 1.5), HOLD (2).

import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { chromium } from "@playwright/test";
import sharp from "sharp";

const base = process.env.BASE ?? "http://127.0.0.1:3000";
const [outDir, fromArg, toArg, stepArg] = process.argv.slice(2);
if (!outDir || !fromArg || !toArg || !stepArg) {
  console.log(
    "usage: node scripts/dev/expects-steps.mjs <out-dir> <from> <to> <step>",
  );
  process.exit(1);
}
const W = Number(process.env.W ?? 1280);
const H = Number(process.env.H ?? 720);
const S = Number(process.env.S ?? 1.5);
const HOLD = Number(process.env.HOLD ?? 2);
const LEVELS = 8;
const SPIKE = 3;
/** A change under this share of the frame is not a jerk however it stands. */
const FLOOR = 0.002;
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
await page.goto(`${base}/?quality=0`);
await page.waitForFunction(
  () =>
    window.__road?.ready === true &&
    window.__fleets?.ready === true &&
    !!window.__expects,
  null,
  { timeout: 240_000 },
);
const html = await (await fetch(`${base}/`)).text();
const buildId =
  html.match(/\\?"b\\?":\\?"([A-Za-z0-9_-]{6,64})\\?"/)?.[1] ?? "dev";
console.log(`build ${buildId} at ${base}; ${W}x${H} at ${S}`);
await page.evaluate((t) => window.__expects.hold(t), HOLD);
await page.evaluate(() => window.__expects.load());
for (let k = 0; k < 1200; k++) {
  const ok = await page.evaluate(() => !!window.__expects.stats());
  if (ok) break;
  await page.waitForTimeout(100);
}
const scrollTo = (y) =>
  page.evaluate((to) => {
    if (window.__lenis)
      window.__lenis.scrollTo(to, { immediate: true, force: true });
    else window.scrollTo(0, to);
  }, y);
const settle = async () => {
  await page.waitForTimeout(1300);
  let calm = 0;
  for (let k = 0; k < 400 && calm < 8; k++) {
    await page.waitForTimeout(50);
    const busy = await page.evaluate(() => window.__expects.state().drawing);
    calm = busy ? 0 : calm + 1;
  }
  await page.waitForTimeout(250);
};
const from = Number(fromArg);
const to = Number(toArg);
const step = Number(stepArg);
const screens = [];
for (let s = from; s <= to + 1e-9; s += step)
  screens.push(Number(s.toFixed(4)));
const frames = [];
const changes = [];
const spikes = [];
/** Each ship's box per step: the far ones' drawn silhouettes, the near ones' and hers as the stage lays them. */
const tracks = new Map();
let prev = null;
for (const s of screens) {
  await scrollTo(await page.evaluate((x) => window.__expects.scrollFor(x), s));
  await settle();
  const png = await page.screenshot();
  // (A3 part 3: only what stands in the frame; a far drawing wholly beyond
  // its edge, the British Neptune's at -587 to -377 px in beat 4, was
  // counted before.)
  const seen = await page.evaluate(() => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const inFrame = ({ box: [l, t, r, b] }) => r > 0 && l < w && b > 0 && t < h;
    const far = window.__expects.farBoxes();
    const ids = new Set(far.map((f) => f.id));
    // The ships shown as geometry (from A3 part 3 at any range, from the
    // change the stage sets out of the frame: nearSwap.ts).
    const shown = window.__expects.stats()?.near ?? [];
    const near = window.__expects
      .boxes()
      .filter((b) => !ids.has(b.id) && (b.range < 320 || shown.includes(b.id)));
    return [...far, ...near].filter(inFrame);
  });
  for (const { id, box } of seen) {
    let t = tracks.get(id);
    if (!t) {
      t = new Map();
      tracks.set(id, t);
    }
    t.set(frames.length, box);
  }
  const raw = await sharp(png).removeAlpha().raw().toBuffer();
  if (prev) {
    let n = 0;
    for (let o = 0; o < raw.length; o += 3) {
      const d = Math.max(
        Math.abs(raw[o] - prev.raw[o]),
        Math.abs(raw[o + 1] - prev.raw[o + 1]),
        Math.abs(raw[o + 2] - prev.raw[o + 2]),
      );
      if (d > LEVELS) n++;
    }
    changes.push(n / (raw.length / 3));
  }
  frames.push({ s, png });
  prev = { raw };
  // Step k (frames k and k+1) is judged once step k+1 is known; only the
  // last three frames' images are kept.
  const k = changes.length - 2;
  if (k >= 1) {
    const c = changes[k];
    if (c > FLOOR && c > SPIKE * Math.max(changes[k - 1], changes[k + 1])) {
      spikes.push(k);
      for (const [i, tag] of [
        [k, "a"],
        [k + 1, "b"],
      ])
        await writeFile(
          path.join(outDir, `spike-${frames[k].s.toFixed(3)}-${tag}.png`),
          frames[i].png,
        );
    }
  }
  if (frames.length > 3) frames[frames.length - 4].png = null;
}
const lines = changes.map(
  (c, k) =>
    `${frames[k].s.toFixed(3)} -> ${frames[k + 1].s.toFixed(3)}: ${(c * 100).toFixed(3)}%${spikes.includes(k) ? "  STANDS OUT" : ""}`,
);
await writeFile(
  path.join(outDir, `steps-${W}x${H}.txt`),
  `${lines.join("\n")}\n`,
);
// A ship's step in place or size: from one step to the next her box's
// middle moves, or its height changes, far more than at the steps on either
// side (more than SPIKE times the larger) and by more than a pixel and a
// half: a jerk (scene 3's rule: a jump in place or size).
const jerks = [];
let pairs = 0;
for (const [id, t] of tracks) {
  const d = [];
  for (let k = 0; k + 1 < frames.length; k++) {
    const a = t.get(k);
    const b = t.get(k + 1);
    if (!a || !b) {
      d.push(null);
      continue;
    }
    pairs++;
    d.push({
      place: Math.hypot(
        (b[0] + b[2]) / 2 - (a[0] + a[2]) / 2,
        (b[1] + b[3]) / 2 - (a[1] + a[3]) / 2,
      ),
      size: Math.abs(b[3] - b[1] - (a[3] - a[1])),
      height: b[3] - b[1],
    });
  }
  for (let k = 1; k + 1 < d.length; k++) {
    const [p, c, n] = [d[k - 1], d[k], d[k + 1]];
    if (!p || !c || !n) continue;
    for (const what of ["place", "size"]) {
      if (c[what] > 1.5 && c[what] > SPIKE * Math.max(p[what], n[what]))
        jerks.push(
          `${id}: ${what} ${c[what].toFixed(1)} px at ${frames[k].s.toFixed(3)} -> ${frames[k + 1].s.toFixed(3)} (steps either side ${p[what].toFixed(1)}, ${n[what].toFixed(1)}; her height ${c.height.toFixed(0)} px)`,
        );
    }
  }
}
await writeFile(
  path.join(outDir, `jerks-${W}x${H}.txt`),
  `${jerks.join("\n")}\n`,
);
console.log(
  `ships tracked: ${tracks.size}, ${pairs} steps of a ship; jerks in place or size: ${jerks.length}${jerks.length ? `\n  ${jerks.join("\n  ")}` : ""}`,
);
const sorted = [...changes].sort((a, b) => a - b);
console.log(
  `${W}x${H}: ${changes.length} steps of ${step} from ${from} to ${to}; change per step median ${(sorted[Math.floor(sorted.length / 2)] * 100).toFixed(3)}%, most ${(sorted[sorted.length - 1] * 100).toFixed(3)}%; steps that stand out: ${spikes.length}${spikes.length ? ` (${spikes.map((k) => frames[k].s.toFixed(3)).join(", ")})` : ""}`,
);
if (errors.length) console.log(`page errors:\n  ${errors.join("\n  ")}`);
await browser.close();
process.exit(errors.length || jerks.length ? 1 : 0);
