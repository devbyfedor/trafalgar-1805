// Scene 4: no blink of a signal flag, by real frames (session 95; the
// owner's order of 5 December 2026: flags that came and went in a frame, a
// change of hoists that read as a flicker, a bare masthead).
//
// Beats 1 and 2 are stepped through at fine steps of the scroll, forward,
// then back, then in long leaps (the positions in a scattered order), on a
// held idle clock. At every step each of her signal flags' VISIBLE AREA is
// measured from the frames themselves: the frame as the page draws it, shot
// from the screen, against the same frame drawn without that one flag (its
// shadow kept); the pixels that differ are the flag's own, as seen (what a
// sail, a mast or another flag hides is not counted). The schedule is asked
// only to excuse what it plans: a flag coming out over the rail or going
// back behind it, and to name the hoists' runs.
//
// It fails (exit 1) on:
//   1. a blink: a flag's area changes by more than half of its full area
//      from one step to the next, where the flag is whole above the rail by
//      the schedule in both frames and wholly inside the frame;
//   2. a flag hidden while it flies: whole above the rail and inside the
//      frame, yet under 5% of its box shows, in beat 1 (to screen
//      BEAT_1_END; beyond it the camera goes round her bow and her own
//      sails may stand before a flag: counted, not judged);
//   3. a frame that depends on the way it was come to: a flag's area at one
//      position differs between the passes (forward, back, leaps) by more
//      than PATH px;
//   4. a run too short for the eye: a hoist's run up or haul down, by the
//      steps where the page has it between the rail and the masthead, under
//      RUN_MIN screens of the scroll;
//   5. a stand too short for the eye (session 96, the owner's answer 4 of 6
//      December 2026): a hoist at the masthead between its run up and its
//      haul down, by the steps where the page has it at rest there, under
//      STAND_MIN screens;
//   6. a flag not whole in the frame in beat 1 (session 99, the owner's
//      order of 7 December 2026: as the camera comes in on her through the
//      beat, every masthead's flags whole in the frame all the time): drawn
//      and over the rail by the schedule, its box not wholly inside the
//      frame (EDGE px in from each side);
//   7. a page error.
// Development only; no timing. The night's chain runs it at the four sizes.
//   node scripts/dev/expects-flags.mjs <out-dir> [from] [to] [step]
// from, to, step: 3.0, 11.6, 0.005 screens (beats 1 and 2). BASE
// (http://127.0.0.1:3000), W, H, S (1280, 720, 1.5), HOLD (2), LEAPS (a
// leap pass over every n-th position, 5; 0: none).

import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { chromium } from "@playwright/test";
import sharp from "sharp";

const base = process.env.BASE ?? "http://127.0.0.1:3000";
const [outDir, fromArg, toArg, stepArg] = process.argv.slice(2);
if (!outDir) {
  console.log(
    "usage: node scripts/dev/expects-flags.mjs <out-dir> [from] [to] [step]",
  );
  process.exit(1);
}
const W = Number(process.env.W ?? 1280);
const H = Number(process.env.H ?? 720);
const S = Number(process.env.S ?? 1.5);
const HOLD = Number(process.env.HOLD ?? 2);
const LEAPS = Number(process.env.LEAPS ?? 5);
const from = Number(fromArg ?? 3.0);
const to = Number(toArg ?? 11.6);
const step = Number(stepArg ?? 0.005);
/** Beat 1's end, screens (src/scenes/04-expects/beats.ts, EXPECTS_BEATS.expects). */
const BEAT_1_END = 9.8;
/** A pixel that differs by more than this many levels with the flag left out is the flag's. */
const LEVELS = 8;
/** A change of more than this share of a flag's full area in one step is a blink. */
const BLINK = 0.5;
/** Under this share of its box, a flying flag is hidden. */
const HIDDEN = 0.05;
/** The passes may differ by this many device px of a flag's area. */
const PATH = 4;
/**
 * A hoist's run up or haul down takes at least this many screens (the
 * owner's answer 4 of 6 December 2026: about a quarter of a screen;
 * signals.ts: RUN is 0.255). A run is measured from the last position with
 * the hoist at rest before it to the first at rest after it, so never short
 * of its true length but by the scroll's rounding to whole device px.
 */
const RUN_MIN = 0.25;
/**
 * A hoist stands at the masthead at least this many screens before it is
 * hauled down (the owner's answer 4; signals.ts: STAND is 0.225). A stand
 * is measured from the first position with the hoist at rest at the
 * masthead to the last, so never longer than its true length: up to two
 * steps short of it.
 */
const STAND_MIN = 0.2;
/** A box this near the frame's edge, CSS px, is at the edge. */
const EDGE = 3;
/** Each flag's box is shot with this margin, CSS px. */
const PAD = 3;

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
if (!(await page.evaluate(() => typeof window.__expects.flags === "function")))
  throw new Error("this build has no flags hook (window.__expects.flags)");
await page.evaluate((t) => window.__expects.hold(t), HOLD);
await page.evaluate(() => window.__expects.load());
for (let k = 0; k < 1200; k++) {
  if (await page.evaluate(() => !!window.__expects.stats())) break;
  await page.waitForTimeout(100);
}

/** The page at a screen of the scene, the scrub landed, the frame drawn; the flags as drawn. */
const goTo = (s) =>
  page.evaluate(async (screen) => {
    const frame = () => new Promise((r) => requestAnimationFrame(r));
    const e = window.__expects;
    window.__lenis.scrollTo(e.scrollFor(screen), {
      immediate: true,
      force: true,
    });
    let ok = false;
    for (let k = 0; k < 240 && !ok; k++) {
      await frame();
      e.land();
      // (The browser lays the scroll on whole device px: the scene's
      // screen is the scroll's own share, a hair off the one asked for.)
      const share = (window.scrollY - e.scrollFor(0)) / window.innerHeight;
      ok = Math.abs(e.state().screens - share) < 1e-6;
    }
    // The far drawings laid (a set asked of the worker as the view leaves
    // its cell would land between two shots).
    let calm = 0;
    for (let k = 0; k < 600 && calm < 3; k++) {
      await frame();
      calm = e.state().drawing ? 0 : calm + 1;
    }
    await frame();
    await frame();
    return { ok, at: e.state().screens, flags: e.flags() };
  }, s);
/** The frame drawn without some flags (null: with all), two frames on. */
const hide = (ids) =>
  page.evaluate(async (which) => {
    const frame = () => new Promise((r) => requestAnimationFrame(r));
    window.__expects.hideFlags(which);
    await frame();
    await frame();
  }, ids);

/** A flag's box with its margin, whole CSS px inside the frame; null where none of it is in the frame. */
const clipOf = (box) => {
  const x = Math.max(0, Math.floor(box[0] - PAD));
  const y = Math.max(0, Math.floor(box[1] - PAD));
  const r = Math.min(W, Math.ceil(box[2] + PAD));
  const b = Math.min(H, Math.ceil(box[3] + PAD));
  return r - x >= 1 && b - y >= 1 ? { x, y, r, b } : null;
};
const raw = async (png) => {
  const { data, info } = await sharp(png)
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  return { data, width: info.width, height: info.height };
};
/** The pixels that differ between two shots of one clip, inside a box of it (device px). */
const differ = (a, b, x0, y0, x1, y1) => {
  let n = 0;
  for (let y = y0; y < y1; y++)
    for (let x = x0; x < x1; x++) {
      const o = (y * a.width + x) * 3;
      const d = Math.max(
        Math.abs(a.data[o] - b.data[o]),
        Math.abs(a.data[o + 1] - b.data[o + 1]),
        Math.abs(a.data[o + 2] - b.data[o + 2]),
      );
      if (d > LEVELS) n++;
    }
  return n;
};

/**
 * One position: each flag's area in device px, and what the page says of
 * it. The frame is shot once with all the flags, then once for each group
 * of flags whose boxes stand apart, drawn without that group: inside a
 * flag's box the pixels that differ are that flag's own (no other flag left
 * out reaches into it; the flags still drawn hide it as they do).
 */
async function measure(s) {
  const { ok, at, flags } = await goTo(s);
  if (!ok) throw new Error(`the scrub did not land at ${s} (at ${at})`);
  const out = new Map();
  const seen = [];
  for (const f of flags) {
    const inside =
      f.drawn &&
      f.box[0] > EDGE &&
      f.box[1] > EDGE &&
      f.box[2] < W - EDGE &&
      f.box[3] < H - EDGE;
    const clip = f.drawn ? clipOf(f.box) : null;
    const boxPx = f.drawn
      ? Math.max(0, f.box[2] - f.box[0]) *
        Math.max(0, f.box[3] - f.box[1]) *
        S *
        S
      : 0;
    const entry = {
      area: 0,
      boxPx,
      up: f.up,
      shown: f.shown,
      drawn: f.drawn,
      inside,
      box: f.box,
    };
    out.set(f.id, entry);
    if (clip) seen.push({ id: f.id, clip, entry });
  }
  if (!seen.length) return out;
  // The groups: a flag joins the first whose flags' boxes it does not touch.
  const groups = [];
  for (const f of seen) {
    const apart = (g) =>
      g.every(
        (o) =>
          f.clip.r <= o.clip.x ||
          o.clip.r <= f.clip.x ||
          f.clip.b <= o.clip.y ||
          o.clip.b <= f.clip.y,
      );
    const group = groups.find(apart);
    if (group) group.push(f);
    else groups.push([f]);
  }
  const x = Math.min(...seen.map((f) => f.clip.x));
  const y = Math.min(...seen.map((f) => f.clip.y));
  const r = Math.max(...seen.map((f) => f.clip.r));
  const b = Math.max(...seen.map((f) => f.clip.b));
  const clip = { x, y, width: r - x, height: b - y };
  const withAll = await raw(await page.screenshot({ clip }));
  // The shot's device px for a CSS px of the clip.
  const kx = withAll.width / clip.width;
  const ky = withAll.height / clip.height;
  for (const group of groups) {
    await hide(group.map((f) => f.id));
    const without = await raw(await page.screenshot({ clip }));
    if (without.width !== withAll.width || without.height !== withAll.height)
      throw new Error("two shots of one clip differ in size");
    for (const f of group)
      f.entry.area = differ(
        withAll,
        without,
        Math.round((f.clip.x - x) * kx),
        Math.round((f.clip.y - y) * ky),
        Math.round((f.clip.r - x) * kx),
        Math.round((f.clip.b - y) * ky),
      );
  }
  await page.evaluate(() => window.__expects.hideFlags(null));
  return out;
}

// The stage drawn at the stretch's beginning before the first measure (its
// first frame waits for the scroll to rest).
await goTo(from);
await page.waitForFunction(
  () =>
    window.__expects.state().opacity === 1 &&
    window.__expects.flags().length > 0,
  null,
  { timeout: 120_000 },
);
const screens = [];
for (let s = from; s <= to + 1e-9; s += step)
  screens.push(Number(s.toFixed(4)));
const n = screens.length;
const started = Date.now();
const passes = {
  forward: new Array(n),
  back: new Array(n),
  leaps: new Array(n),
};
const tick = (name, k) => {
  if (k % 100 === 0)
    console.log(
      `${name}: ${k} of ${n}, ${Math.round((Date.now() - started) / 1000)} s`,
    );
};
for (let k = 0; k < n; k++) {
  passes.forward[k] = await measure(screens[k]);
  tick("forward", k + 1);
}
console.log(`forward: ${n} steps of ${step}`);
for (let k = n - 1; k >= 0; k--) {
  passes.back[k] = await measure(screens[k]);
  tick("back", n - k);
}
console.log(`back: ${n} steps`);
let leaps = 0;
if (LEAPS > 0) {
  // Every LEAPS-th position, in an order that leaps about the stretch (a
  // stride near the golden section of the count).
  const picked = [];
  for (let k = 0; k < n; k += LEAPS) picked.push(k);
  const m = picked.length;
  let stride = Math.max(1, Math.round(m * 0.618));
  const gcd = (a, b) => (b ? gcd(b, a % b) : a);
  while (gcd(stride, m) !== 1) stride++;
  for (let i = 0, j = 0; i < m; i++, j = (j + stride) % m) {
    passes.leaps[picked[j]] = await measure(screens[picked[j]]);
    leaps++;
  }
  console.log(`leaps: ${leaps} positions`);
}
await browser.close();

// The verdicts.
const ids = [...passes.forward[0].keys()];
const full = new Map(
  ids.map((id) => [id, Math.max(...passes.forward.map((m) => m.get(id).area))]),
);
const blinks = [];
const hidden = [];
const hiddenLater = [];
const outside = [];
const pathDiffs = [];
let mostPath = 0;
let leastShare = 1;
let leastShareAt = "";
for (const [name, pass] of Object.entries(passes)) {
  if (name === "leaps") continue;
  for (const id of ids) {
    const whole = full.get(id);
    if (whole < 20) continue;
    for (let k = 0; k + 1 < n; k++) {
      const a = pass[k].get(id);
      const b = pass[k + 1].get(id);
      // What the schedule plans (a flag over the rail) and the frame's edge
      // are not blinks.
      const planned = a.shown < 1 || b.shown < 1 || !a.inside || !b.inside;
      if (!planned && Math.abs(a.area - b.area) > BLINK * whole)
        blinks.push(
          `${id} (${name}): ${a.area} -> ${b.area} px of ${whole} at ${screens[k].toFixed(3)} -> ${screens[k + 1].toFixed(3)}`,
        );
    }
  }
}
for (let k = 0; k < n; k++)
  for (const id of ids) {
    const f = passes.forward[k].get(id);
    if (screens[k] <= BEAT_1_END && f.drawn && f.shown > 0 && !f.inside)
      outside.push(
        `${id} at ${screens[k].toFixed(3)}: box ${f.box.map((v) => v.toFixed(1)).join(",")}`,
      );
    if (f.shown >= 1 && f.inside && f.boxPx > 0) {
      const share = f.area / f.boxPx;
      if (screens[k] <= BEAT_1_END && share < leastShare) {
        leastShare = share;
        leastShareAt = `${id} at ${screens[k].toFixed(3)}`;
      }
      if (share < HIDDEN)
        (screens[k] <= BEAT_1_END ? hidden : hiddenLater).push(
          `${id} at ${screens[k].toFixed(3)}: ${f.area} px of a box of ${f.boxPx.toFixed(0)}`,
        );
    }
    for (const other of ["back", "leaps"]) {
      const g = passes[other][k]?.get(id);
      if (!g) continue;
      const d = Math.abs(g.area - f.area);
      mostPath = Math.max(mostPath, d);
      if (d > PATH)
        pathDiffs.push(
          `${id} at ${screens[k].toFixed(3)}: forward ${f.area}, ${other} ${g.area} px`,
        );
    }
  }
// The hoists' runs, by the steps where the page has each between the rail
// and the masthead (its first flag's `up`); a run cut by the stretch's ends
// is not judged.
const runs = [];
const shortRuns = [];
// Each stand at the masthead, by the positions at rest there between a run
// up and a haul down, both seen inside the stretch (a stand cut by the
// stretch's ends, or one that lasts to the scene's end, is not judged).
const stands = [];
const shortStands = [];
const hoists = [...new Set(ids.map((id) => id.replace(/-\d+$/, "")))];
for (const hoist of hoists) {
  const id = ids.find((x) => x.startsWith(`${hoist}-`));
  let begin = -1;
  let restFrom = -1;
  for (let k = 0; k < n; k++) {
    const up = passes.forward[k].get(id).up;
    const moving = up > 0 && up < 1;
    if (moving && begin < 0) {
      begin = k;
      // A haul down begins: the stand before it, if a run up was seen.
      if (restFrom >= 0 && k > restFrom) {
        const length = screens[k - 1] - screens[restFrom];
        stands.push({ hoist, from: screens[restFrom], length });
        if (length < STAND_MIN)
          shortStands.push(
            `${hoist} at the masthead from ${screens[restFrom].toFixed(3)}: ${length.toFixed(3)} screens`,
          );
      }
      restFrom = -1;
    }
    if (!moving && begin >= 0) {
      if (begin > 0) {
        const kind = up >= 1 ? "up" : "down";
        const length = screens[k] - screens[begin - 1];
        runs.push({ hoist, kind, from: screens[begin - 1], length });
        if (length < RUN_MIN)
          shortRuns.push(
            `${hoist} ${kind} from ${screens[begin - 1].toFixed(3)}: ${length.toFixed(3)} screens`,
          );
        if (kind === "up") restFrom = k;
      }
      begin = -1;
    }
  }
}
// The record: every flag's area at every step of the forward pass.
const rows = [`screen\t${ids.join("\t")}`];
for (let k = 0; k < n; k++)
  rows.push(
    `${screens[k].toFixed(3)}\t${ids.map((id) => passes.forward[k].get(id).area).join("\t")}`,
  );
await writeFile(
  path.join(outDir, `flags-${W}x${H}.tsv`),
  `${rows.join("\n")}\n`,
);
const seen = ids.filter((id) => full.get(id) >= 20);
const shortest = runs.length ? Math.min(...runs.map((r) => r.length)) : 0;
const shortestStand = stands.length
  ? Math.min(...stands.map((r) => r.length))
  : 0;
const list = (title, items) =>
  items.length ? `${title}:\n  ${items.slice(0, 40).join("\n  ")}\n` : "";
const summary =
  `${W}x${H} at ${S}, build ${buildId}: screens ${from} to ${to} by ${step} (${n} positions; forward, back${leaps ? `, ${leaps} leaps` : ""}); ${Math.round((Date.now() - started) / 1000)} s\n` +
  `flags seen: ${seen.length} of ${ids.length} (full areas ${Math.min(...seen.map((id) => full.get(id)))} to ${Math.max(...seen.map((id) => full.get(id)))} px)\n` +
  `blinks (a change over ${BLINK * 100}% of a flag's full area in one step, not at the rail, not at the frame's edge): ${blinks.length}\n` +
  `flags hidden while flying in beat 1 (under ${HIDDEN * 100}% of the box): ${hidden.length}; the least share of its box a flying flag shows in beat 1: ${(leastShare * 100).toFixed(1)}% (${leastShareAt}); hidden after beat 1 (not judged): ${hiddenLater.length}\n` +
  `flags not whole in the frame in beat 1 (drawn over the rail, the box not ${EDGE} px inside each edge): ${outside.length}\n` +
  `one position, one frame: ${pathDiffs.length} areas differ between the passes by more than ${PATH} px (the most ${mostPath} px)\n` +
  `hoists' runs: ${runs.length} (${runs.filter((r) => r.kind === "up").length} up, ${runs.filter((r) => r.kind === "down").length} down), the shortest ${shortest.toFixed(3)} screens (${Math.round(shortest * H)} px of scroll); shorter than ${RUN_MIN.toFixed(3)}: ${shortRuns.length}\n` +
  `stands at the masthead: ${stands.length}, the shortest ${shortestStand.toFixed(3)} screens (${Math.round(shortestStand * H)} px of scroll); shorter than ${STAND_MIN.toFixed(3)}: ${shortStands.length}\n` +
  list("blinks", blinks) +
  list("hidden in beat 1", hidden) +
  list("hidden after beat 1", hiddenLater) +
  list("not whole in the frame in beat 1", outside) +
  list("the passes differ", pathDiffs) +
  list("short runs", shortRuns) +
  list("short stands", shortStands) +
  (errors.length ? `page errors:\n  ${errors.join("\n  ")}\n` : "");
await writeFile(path.join(outDir, `summary-${W}x${H}.txt`), summary);
console.log(summary);
process.exit(
  blinks.length ||
    hidden.length ||
    outside.length ||
    pathDiffs.length ||
    shortRuns.length ||
    shortStands.length ||
    stands.length === 0 ||
    errors.length ||
    seen.length === 0
    ? 1
    : 0,
);
