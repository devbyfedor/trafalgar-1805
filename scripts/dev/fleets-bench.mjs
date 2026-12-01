// Scene 3 on the site: the chart's own frames at points of the scene, timed
// as the pass script times them (`__fleets.bench`: GPU and CPU a frame),
// but with the drawings' layer made beforehand as a reader has it who came
// through scene 2's end (made and its atlas written in idle time), not as a
// page that lands in the scene has it (it writes the atlas in its first
// frames: the pass script's bench opens such a page, and its first point
// carries that). Development only.
//   node scripts/dev/fleets-bench.mjs [p ...]
// BASE (http://127.0.0.1:4180), W, H, S (1280, 720, 1.5), QUALITY (0), QUERY;
// GPU_MS and CPU_MS: the budget to hold every point's p95 to (exit 1 over
// either; without them the numbers alone, exit 0).
import { chromium } from "@playwright/test";

const base = process.env.BASE ?? "http://127.0.0.1:4180";
const W = Number(process.env.W ?? 1280);
const H = Number(process.env.H ?? 720);
const S = Number(process.env.S ?? 1.5);
const points = (
  process.argv.length > 2 ? process.argv.slice(2) : ["0.106", "0.235"]
).map(Number);
const SKIP = 6;
const quantile = (v, q) => {
  const s = [...v].sort((a, b) => a - b);
  return s[Math.min(s.length - 1, Math.floor(q * s.length))];
};
const browser = await chromium.launch({ channel: "chromium" });
const page = await (
  await browser.newContext({
    viewport: { width: W, height: H },
    deviceScaleFactor: S,
  })
).newPage();
await page.goto(
  `${base}/?quality=${process.env.QUALITY ?? 0}${process.env.QUERY ?? ""}`,
);
await page.waitForFunction(
  () => window.__road?.ready === true && window.__fleets?.ready === true,
  null,
  { timeout: 240_000 },
);
const html = await (await fetch(`${base}/`)).text();
const buildId =
  html.match(/\\?"b\\?":\\?"([A-Za-z0-9_-]{6,64})\\?"/)?.[1] ?? "dev";
// Scene 2's end: the layers are made there, in idle time.
await page.evaluate(() => window.__fleets.jump(-0.02));
await page.waitForFunction(() => window.__fleets.state().made, null, {
  timeout: 60_000,
});
await page.waitForTimeout(1000);
const made = await page.evaluate(() => ({
  steps: window.__fleets.madeMs(),
  primeMs: window.__fleets.primeMs(),
}));
console.log(
  `build ${buildId} at ${base}; ${W}x${H} at ${S}; the layers made at scene 2's end before the timing (the atlas written in idle time over ${made.primeMs.toFixed(0)} ms)`,
);
console.log("    p  warm: GPU med  p95  max | CPU med  p95  max");
const GPU_MS = Number(process.env.GPU_MS ?? 0);
const CPU_MS = Number(process.env.CPU_MS ?? 0);
const over = [];
for (const p of points) {
  const r = await page.evaluate(
    ([q, k]) => window.__fleets.bench(k, q, undefined, false),
    [p, 60 + SKIP],
  );
  const g = r.gpu.slice(SKIP);
  const c = r.cpu.slice(SKIP);
  const f = (v) => v.toFixed(2).padStart(5);
  // AB=<mesh name>[,...]: each named layer's own cost at the point, shown on
  // even frames and hidden on odd ones of one run (the chart's `showNamed`),
  // so both are timed at the same clock: GPU and CPU p95 with and without.
  // Two names are switched by their layers' own flags, as they show and
  // hide themselves each frame: engraved-sea, and plan (the plan in ink and
  // its names, their work skipped as well as their drawing), and names (the
  // ships' names in the review, the same way).
  const ab = [];
  for (const name of (process.env.AB ?? "").split(",").filter(Boolean)) {
    const t = await page.evaluate(
      ([q, k, layer]) => window.__fleets.bench(k, q, layer, false),
      [p, 120 + SKIP, name],
    );
    const of = (values, frames, parity) =>
      values.filter((_, i) => frames[i] >= SKIP && frames[i] % 2 === parity);
    const all = t.cpu.map((_, i) => i);
    ab.push(
      `${name}: GPU p95 ${f(quantile(of(t.gpu, t.gpuFrame, 0), 0.95))} with, ${f(quantile(of(t.gpu, t.gpuFrame, 1), 0.95))} without; CPU p95 ${f(quantile(of(t.cpu, all, 0), 0.95))} / ${f(quantile(of(t.cpu, all, 1), 0.95))}`,
    );
  }
  console.log(
    ` ${p.toFixed(3)}   ${f(quantile(g, 0.5))} ${f(quantile(g, 0.95))} ${f(Math.max(...g))} | ${f(quantile(c, 0.5))} ${f(quantile(c, 0.95))} ${f(Math.max(...c))}${ab.length ? ` || ${ab.join("; ")}` : ""}`,
  );
  // GPU_MS, CPU_MS: the frame budget held (the brief's 11 and 5 ms at p95;
  // B5's night chain): a point over either, or one whose GPU timer answered
  // for under nine frames in ten, fails the run.
  if (!(g.length >= 0.9 * 60))
    over.push(`${p.toFixed(3)}: the GPU timer answered for ${g.length} of 60`);
  if (GPU_MS && !(quantile(g, 0.95) <= GPU_MS))
    over.push(
      `${p.toFixed(3)}: GPU p95 ${quantile(g, 0.95).toFixed(2)} ms, over ${GPU_MS}`,
    );
  if (CPU_MS && !(quantile(c, 0.95) <= CPU_MS))
    over.push(
      `${p.toFixed(3)}: CPU p95 ${quantile(c, 0.95).toFixed(2)} ms, over ${CPU_MS}`,
    );
}
await browser.close();
if (GPU_MS || CPU_MS) {
  for (const o of over) console.log(`  NOT MET: ${o}`);
  console.log(
    over.length
      ? `fleets-bench: ${over.length} not met`
      : `fleets-bench: every point within the budget (${points.length} points; GPU p95 at most ${GPU_MS || "-"} ms, CPU p95 at most ${CPU_MS || "-"})`,
  );
  process.exit(over.length || !points.length ? 1 : 0);
}
