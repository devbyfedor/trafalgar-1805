// The engraved sea's own checks (scene 3, A3 part 2; the sub-brief
// docs/scene-03-sea-and-close-ups-brief.md, the sea's done criteria) on
// the fleet pass lab (/lab/fleet-pass/). Run on a labs build (`npm run
// build:labs`) served with node_modules/.bin/serve and confirmed by
// served.mjs; the cost on a quiet machine. Development only.
//   node scripts/dev/pass-sea-measure.mjs <out.json>
// BASE (http://127.0.0.1:4180), MODE (a comma list of handoff, rest,
// shimmer, cost; all by default), W, H, S (1280, 720, 1.5), QUALITY (0),
// STATE (dawn; forenoon).
//
// handoff: at the flight's first frame (scene 2's last, 6.5 km up) the
//   engraved sea is not drawn at all: the frame with the layer and with it
//   switched off is the same to the pixel; in a low view the same pair
//   differs (so the check can see the sea).
// rest: one scroll position, one frame: at rest (`__pass.rest`), each of
//   ten places come to from below and from above: the two frames must not
//   differ in a single pixel.
// shimmer: frames of a reader's scroll at 300 and 800 CSS px a second,
//   forward and back, 48 frames from each of seven places of the flight,
//   each drawn with the engraved sea and without it and read back at once
//   (`__pass.shimmer`): the difference is the sea's own light, and what
//   of it changes from one frame to the next and back (the root mean
//   square of a quarter of its second difference in time, per pixel) is
//   its flicker. A stroke that glides a few pixels a frame gives some; a
//   sea that strobes (its strokes jumping by their own spacing) gives
//   much. So the same is measured on a slow glide (SLOW, 60 px a second),
//   where nothing can strobe, and without the strokes' smear at 800,
//   where it must. Fails if at 300 or 800 the mean is over both MEAN
//   levels (1) and RATIO (1.25) times the slow glide's; or if the
//   unsmeared sea does not flicker more than the smeared.
// cost: the chart's frames at five places, the engraved sea drawn on even
//   frames only (`__pass.bench` with "engraved-sea"): GPU and CPU times
//   with it and without, their difference the sea's own cost; fails if a
//   frame with the sea is over the brief's budget (GPU p95 11 ms, CPU p95
//   5 ms).
import { writeFile } from "node:fs/promises";
import { chromium } from "@playwright/test";

const base = process.env.BASE ?? "http://127.0.0.1:4180";
const [out] = process.argv.slice(2);
if (!out) {
  console.log("usage: node scripts/dev/pass-sea-measure.mjs <out.json>");
  process.exit(1);
}
const W = Number(process.env.W ?? 1280);
const H = Number(process.env.H ?? 720);
const S = Number(process.env.S ?? 1.5);
const MODES = new Set(
  (process.env.MODE ?? "handoff,rest,shimmer,cost").split(","),
);
const MEAN = Number(process.env.MEAN ?? 1);
const RATIO = Number(process.env.RATIO ?? 1.25);
const SLOW = Number(process.env.SLOW ?? 60);
const state = process.env.STATE ?? "dawn";

const browser = await chromium.launch({
  channel: "chromium",
  args: ["--enable-gpu-benchmarking", "--enable-precise-memory-info"],
});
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
await page.goto(
  `${base}/lab/fleet-pass/?quality=${process.env.QUALITY ?? 0}&state=${state}`,
);
await page.waitForFunction(() => window.__pass?.ready === true, null, {
  timeout: 300_000,
});
// The build the page is of, read as served.mjs reads it.
const build =
  (await (await fetch(`${base}/`)).text()).match(
    /\\?"b\\?":\\?"([A-Za-z0-9_-]{6,64})\\?"/,
  )?.[1] ?? "?";
const gpu = await page.evaluate(() => {
  const gl = document.querySelector("canvas")?.getContext("webgl2");
  const ext = gl?.getExtension("WEBGL_debug_renderer_info");
  return ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : "?";
});
console.log(`build ${build}; ${W}x${H} at ${S}; ${state}; renderer: ${gpu}`);

const result = { build, gpu, W, H, S, state, failures: [] };
const fail = (text) => {
  result.failures.push(text);
  console.log(`  FAILED: ${text}`);
};
const settle = async () => {
  let calm = 0;
  for (let k = 0; k < 400 && calm < 12; k++) {
    await page.waitForTimeout(50);
    const s = await page.evaluate(() => window.__pass.sprites);
    calm = !s || (s.queued === 0 && s.inFlight === 0) ? calm + 1 : 0;
  }
  await page.waitForTimeout(700);
};
const quantile = (a, q) => {
  if (!a.length) return Number.NaN;
  const s = [...a].sort((x, y) => x - y);
  return s[Math.min(s.length - 1, Math.floor(q * s.length))];
};

if (MODES.has("handoff")) {
  console.log("handoff: the frame with the engraved sea and with it off");
  result.handoff = [];
  for (const p of [0, 0.38]) {
    await page.evaluate((q) => window.__pass.jump(q), p);
    await page.evaluate(() => window.__pass.rest(true));
    await settle();
    const row = await page.evaluate(() => {
      const sea = window.__pass.sea();
      window.__pass.keep(0);
      window.__pass.seaOn(false);
      window.__pass.keep(1);
      window.__pass.seaOn(true);
      return { strength: sea?.strength ?? -1, differ: window.__pass.differ() };
    });
    result.handoff.push({ p, ...row });
    console.log(
      `  p ${p}: the sea's strength ${row.strength.toFixed(3)}, ${row.differ} px differ`,
    );
    if (p === 0 && (row.differ !== 0 || row.strength !== 0))
      fail("the engraved sea shows in the handoff frame");
    if (p !== 0 && row.differ <= 0)
      fail(`the check sees no sea at p ${p}: it proves nothing`);
  }
  await page.evaluate(() => window.__pass.rest(false));
}

if (MODES.has("rest")) {
  console.log("rest: each place come to from below and from above, at rest");
  result.rest = [];
  await page.evaluate(() => window.__pass.rest(true));
  for (const p of [0.1, 0.2, 0.3, 0.38, 0.45, 0.5, 0.62, 0.75, 0.86, 0.95]) {
    await page.evaluate((q) => window.__pass.jump(q), p - 0.03);
    await settle();
    await page.evaluate((q) => window.__pass.jump(q), p);
    await settle();
    await page.evaluate(() => window.__pass.keep(0));
    await page.evaluate((q) => window.__pass.jump(q), p + 0.03);
    await settle();
    await page.evaluate((q) => window.__pass.jump(q), p);
    await settle();
    const row = await page.evaluate(() => {
      window.__pass.keep(1);
      return { differ: window.__pass.differ(), sea: window.__pass.sea() };
    });
    result.rest.push({ p, ...row });
    console.log(
      `  p ${p}: ${row.differ} px differ (the sea ${row.sea?.strength.toFixed(2)}, ${row.sea?.hulls} hulls)`,
    );
    if (row.differ !== 0)
      fail(`at rest the frame at p ${p} depends on the way there`);
  }
  await page.evaluate(() => window.__pass.rest(false));
}

if (MODES.has("shimmer")) {
  console.log(
    "shimmer: 48 frames of a scroll from each place; the sea's own light, what of it changes from frame to frame and back, levels of 255 (mean; share of its pixels over 5 levels; worst)",
  );
  result.shimmer = [];
  const length = await page.evaluate(() => window.__pass.pin.length);
  const fmt = (r) =>
    `${r.mean.toFixed(3)}; ${(r.share * 100).toFixed(2)} %; ${r.worst.toFixed(1)}`;
  for (const p0 of [0.13, 0.25, 0.4, 0.5, 0.6, 0.7, 0.85]) {
    await page.evaluate((q) => window.__pass.jump(q), p0);
    await settle();
    // A slow glide, where no stroke moves more than a few pixels a frame:
    // the measure of a sea that does not shimmer.
    const row = { p0 };
    for (const speed of [SLOW, 300, 800])
      for (const dir of [1, -1]) {
        const dp = (dir * speed) / 60 / (H * length);
        row[`${speed}${dir > 0 ? "f" : "b"}`] = await page.evaluate(
          ([q, d]) => window.__pass.shimmer(q, d, 48),
          [p0, dp],
        );
      }
    row.still = await page.evaluate(
      ([q, d]) => window.__pass.shimmer(q, d, 48, true),
      [p0, 800 / 60 / (H * length)],
    );
    result.shimmer.push(row);
    const slow = Math.max(row[`${SLOW}f`].mean, row[`${SLOW}b`].mean);
    console.log(
      `  from p ${p0}: at ${SLOW} px/s ${fmt(row[`${SLOW}f`])} | ${fmt(row[`${SLOW}b`])}; at 300 ${fmt(row["300f"])} | ${fmt(row["300b"])}; at 800 ${fmt(row["800f"])} | ${fmt(row["800b"])}; at 800 without the smear ${fmt(row.still)}`,
    );
    for (const key of ["300f", "300b", "800f", "800b"])
      if (row[key].mean > Math.max(MEAN, RATIO * slow))
        fail(
          `the sea shimmers from p ${p0} at ${key}: ${row[key].mean.toFixed(3)} against ${slow.toFixed(3)} on a slow glide`,
        );
    if (row.still.mean <= row["800f"].mean)
      fail(`the measure sees no strobing without the smear from p ${p0}`);
  }
}

if (MODES.has("cost")) {
  console.log(
    "cost: the chart's frames with the engraved sea (even) and without (odd), ms",
  );
  result.cost = [];
  for (const p of [0.2, 0.38, 0.5, 0.62, 0.86]) {
    await page.evaluate((q) => window.__pass.jump(q), p);
    await settle();
    const r = await page.evaluate(
      (q) => window.__pass.bench(360, q, "engraved-sea"),
      p,
    );
    const pick = (list, frames, parity) =>
      list.filter((_, i) => (frames ? frames[i] : i) % 2 === parity);
    const gpuOn = pick(r.gpu, r.gpuFrame, 0);
    const gpuOff = pick(r.gpu, r.gpuFrame, 1);
    const cpuOn = pick(r.cpu, null, 0);
    const cpuOff = pick(r.cpu, null, 1);
    const row = {
      p,
      gpuOn50: quantile(gpuOn, 0.5),
      gpuOn95: quantile(gpuOn, 0.95),
      gpuOff50: quantile(gpuOff, 0.5),
      gpuOff95: quantile(gpuOff, 0.95),
      cpuOn50: quantile(cpuOn, 0.5),
      cpuOn95: quantile(cpuOn, 0.95),
      cpuOff50: quantile(cpuOff, 0.5),
      cpuOff95: quantile(cpuOff, 0.95),
      disjoint: r.disjoint,
      frames: r.cpu.length,
    };
    result.cost.push(row);
    console.log(
      `  p ${p}: GPU with ${row.gpuOn50.toFixed(2)} (p95 ${row.gpuOn95.toFixed(2)}), without ${row.gpuOff50.toFixed(2)} (p95 ${row.gpuOff95.toFixed(2)}): the sea ${(row.gpuOn50 - row.gpuOff50).toFixed(2)}; CPU with ${row.cpuOn50.toFixed(2)} (p95 ${row.cpuOn95.toFixed(2)}), without ${row.cpuOff50.toFixed(2)} (p95 ${row.cpuOff95.toFixed(2)}): the sea ${(row.cpuOn50 - row.cpuOff50).toFixed(2)}`,
    );
    if (row.gpuOn95 > 11) fail(`GPU p95 over 11 ms with the sea at p ${p}`);
    if (row.cpuOn95 > 5) fail(`CPU p95 over 5 ms with the sea at p ${p}`);
  }
}

if (errors.length) {
  result.errors = [...new Set(errors)];
  console.log(`page errors:\n  ${result.errors.slice(0, 10).join("\n  ")}`);
}
await writeFile(out, JSON.stringify(result, null, 1));
await browser.close();
if (result.failures.length) {
  console.log(`FAILED: ${result.failures.length} check(s)`);
  process.exit(1);
}
console.log("all the sea's checks passed");
