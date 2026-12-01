// The page's own frames at rest at scene 3's places (A5's local aid, session
// 64; in the repository since B5 part 1 for the night's chain,
// scripts/dev/b5-night.mjs), for the brief's "the page's main thread p95 at
// most 8 ms at the
// holds" (scene 3's <performance>), timed as tests/e2e/chart-frames.spec.ts
// times scene 2's hold (its HOLD_MAIN_MS 8, frames over 25 ms at rest 0,
// the intervals' p95 under 20 ms; REST_FRAMES 90; three sweeps, each point
// keeping its best, every sweep printed here). The page's recorder is the
// tests' (tests/e2e/helpers.ts, recordFrames): its animation-frame callback
// the first of every frame, the main thread from the frame's start to a task
// posted from it. The layers are made at scene 2's end first, as a reader
// has them (fleets-bench.mjs). Exit 1 on a failure or a page error.
// Development only.
//   node scripts/dev/fleets-rest.mjs <screen> ...   (screens of scene 3, 0 to 18)
// BASE (http://127.0.0.1:4180), W, H, S (1280, 720, 1.5), FRAMES (90), SWEEPS (3).
import { chromium } from "@playwright/test";

const base = process.env.BASE ?? "http://127.0.0.1:4180";
const W = Number(process.env.W ?? 1280);
const H = Number(process.env.H ?? 720);
const S = Number(process.env.S ?? 1.5);
const FRAMES = Number(process.env.FRAMES ?? 90);
const SWEEPS = Number(process.env.SWEEPS ?? 3);
const HOLD_MAIN_MS = 8;
const LATE_MS = 25;
const INTERVAL_P95_MS = 20;
const screens = process.argv.slice(2).map(Number);
if (!screens.length || screens.some((s) => !Number.isFinite(s))) {
  console.log("usage: node scripts/dev/fleets-rest.mjs <screen> ...");
  process.exit(1);
}

const quantile = (v, q) => {
  if (!v.length) return Number.NaN;
  const s = [...v].sort((a, b) => a - b);
  return s[Math.min(s.length - 1, Math.floor(q * s.length))];
};

function recorder() {
  const rec = {
    on: false,
    t0: 0,
    t1: 0,
    frames: [],
    longTasks: [],
    loafs: [],
    gl: null,
    ext: null,
    query: null,
    queryFrame: -1,
    pending: [],
  };
  window.__frames = rec;
  const channel = new MessageChannel();
  channel.port1.onmessage = (event) => {
    const frame = rec.frames[event.data];
    if (frame) frame.cpu = performance.now() - frame.start;
  };
  const collect = () => {
    const { gl, ext } = rec;
    if (!gl || !ext || !rec.pending.length) return;
    const lost = Boolean(gl.getParameter(ext.GPU_DISJOINT_EXT));
    while (rec.pending.length) {
      const [query, k] = rec.pending[0];
      if (!lost && !gl.getQueryParameter(query, gl.QUERY_RESULT_AVAILABLE))
        break;
      if (!lost && rec.frames[k])
        rec.frames[k].gpu =
          Number(gl.getQueryParameter(query, gl.QUERY_RESULT)) / 1e6;
      gl.deleteQuery(query);
      rec.pending.shift();
    }
  };
  const close = () => {
    if (!rec.query || !rec.gl || !rec.ext) return;
    rec.gl.endQuery(rec.ext.TIME_ELAPSED_EXT);
    rec.pending.push([rec.query, rec.queryFrame]);
    rec.query = null;
  };
  let lastTs = Number.NaN;
  const tick = (ts) => {
    requestAnimationFrame(tick);
    collect();
    if (!rec.on) {
      lastTs = Number.NaN;
      return;
    }
    const start = performance.now();
    const i = rec.frames.length;
    rec.frames.push({
      ts,
      dt: ts - lastTs,
      start,
      y: window.scrollY,
      cpu: Number.NaN,
      gpu: Number.NaN,
    });
    lastTs = ts;
    channel.port2.postMessage(i);
    if (rec.gl && rec.ext) {
      close();
      rec.query = rec.gl.createQuery();
      rec.queryFrame = i;
      rec.gl.beginQuery(rec.ext.TIME_ELAPSED_EXT, rec.query);
      rec.gl.flush();
    }
  };
  requestAnimationFrame(tick);
  const observe = (type, push) => {
    try {
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) push(entry);
      }).observe({ type, buffered: true });
    } catch {}
  };
  observe("longtask", (e) =>
    rec.longTasks.push({ start: e.startTime, duration: e.duration }),
  );
  observe("long-animation-frame", (e) =>
    rec.loafs.push({
      start: e.startTime,
      duration: e.duration,
      blocking: e.blockingDuration,
    }),
  );
  rec.start = () => {
    const canvas = document.querySelector("[data-layer=chart] canvas");
    const gl = canvas?.getContext("webgl2") ?? null;
    rec.gl = gl;
    rec.ext = gl?.getExtension("EXT_disjoint_timer_query_webgl2") ?? null;
    rec.frames = [];
    rec.pending = [];
    rec.query = null;
    rec.t0 = performance.now();
    rec.on = true;
    return rec.ext !== null;
  };
  rec.stop = () => {
    rec.on = false;
    rec.t1 = performance.now();
    close();
    rec.gl?.flush();
  };
}

const browser = await chromium.launch({ channel: "chromium" });
const context = await browser.newContext({
  viewport: { width: W, height: H },
  deviceScaleFactor: S,
});
const page = await context.newPage();
await page.addInitScript(recorder);
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
page.on("console", (m) => {
  if (m.type() === "error") errors.push(m.text());
});
await page.goto(`${base}/?quality=0`);
await page.waitForFunction(
  () => window.__road?.ready === true && window.__fleets?.ready === true,
  null,
  { timeout: 240_000 },
);
const html = await (await fetch(`${base}/`)).text();
const buildId =
  html.match(/\\?"b\\?":\\?"([A-Za-z0-9_-]{6,64})\\?"/)?.[1] ?? "dev";
await page.evaluate(() => window.__fleets.jump(-0.02));
await page.waitForFunction(() => window.__fleets.state().made, null, {
  timeout: 60_000,
});
await page.waitForTimeout(1000);
const length = await page.evaluate(() => window.__fleets.pin.length);
console.log(
  `build ${buildId} at ${base}; ${W}x${H} at ${S}, quality 0; the page's own frames at rest, ${FRAMES} a point after the drawings settle, ${SWEEPS} sweeps; the limits (tests/e2e/chart-frames.spec.ts, scene 2's hold): main thread p95 under ${HOLD_MAIN_MS} ms, no frame over ${LATE_MS} ms, the intervals' p95 under ${INTERVAL_P95_MS} ms`,
);

const settle = async () => {
  await page.waitForTimeout(1400);
  let calm = 0;
  for (let k = 0; k < 400 && calm < 12; k++) {
    await page.waitForTimeout(50);
    const s = await page.evaluate(() => {
      const f = window.__fleets;
      const sp = f.sprites;
      const st = f.state();
      return {
        busy: sp ? sp.queued + sp.inFlight : 0,
        waiting: st.screens > 0.6 && !st.made,
      };
    });
    calm = s.busy === 0 && !s.waiting ? calm + 1 : 0;
  }
  // The springs' last easing and the large drawing's sharp part.
  await page.waitForTimeout(1500);
};

const rows = screens.map(() => []);
const f2 = (v) => (Number.isFinite(v) ? v.toFixed(2) : "-");
for (let sweep = 1; sweep <= SWEEPS; sweep++) {
  console.log(
    `\nsweep ${sweep}\n  screen | frames | interval med  p95  max late | main med  p95  max | chart GPU (frame window) med p95 | long tasks | where the page drew (screens)`,
  );
  for (const [i, s] of screens.entries()) {
    await page.evaluate((q) => window.__fleets.jump(q), s / length);
    await settle();
    await page.evaluate(() => window.__frames.start());
    await page.waitForFunction(
      (n) => window.__frames.frames.length >= n,
      FRAMES,
      {
        timeout: 60_000,
        polling: 100,
      },
    );
    const run = await page.evaluate(async () => {
      const rec = window.__frames;
      rec.stop();
      for (let k = 0; k < 60 && rec.pending.length; k++)
        await new Promise((r) => requestAnimationFrame(r));
      const within = (e) => e.start >= rec.t0 && e.start <= rec.t1;
      return {
        frames: rec.frames,
        longTasks: rec.longTasks.filter(within),
        loafs: rec.loafs.filter(within),
        at: window.__fleets.state().screens,
      };
    });
    const fin = (v) => v.filter(Number.isFinite);
    const dt = fin(run.frames.map((f) => f.dt));
    const cpu = fin(run.frames.map((f) => f.cpu));
    const gpu = fin(run.frames.map((f) => f.gpu));
    const row = {
      screen: s,
      frames: run.frames.length,
      intervalMedian: quantile(dt, 0.5),
      intervalP95: quantile(dt, 0.95),
      intervalMax: dt.length ? Math.max(...dt) : Number.NaN,
      late: dt.filter((v) => v > LATE_MS).length,
      mainMedian: quantile(cpu, 0.5),
      mainP95: quantile(cpu, 0.95),
      mainMax: cpu.length ? Math.max(...cpu) : Number.NaN,
      gpuMedian: quantile(gpu, 0.5),
      gpuP95: quantile(gpu, 0.95),
      longTasks: run.longTasks.length,
      at: run.at,
    };
    rows[i].push(row);
    console.log(
      `  ${s.toFixed(3).padStart(6)} | ${String(row.frames).padStart(6)} | ${f2(row.intervalMedian).padStart(6)} ${f2(row.intervalP95).padStart(5)} ${f2(row.intervalMax).padStart(5)} ${String(row.late).padStart(4)} | ${f2(row.mainMedian)} ${f2(row.mainP95)} ${f2(row.mainMax)} | ${f2(row.gpuMedian)} ${f2(row.gpuP95)} | ${row.longTasks} | ${f2(row.at)}`,
    );
  }
}

let failed = false;
console.log(
  "\nby point, the best sweep (the least main thread p95, the test's method) and the worst:",
);
for (const [i, s] of screens.entries()) {
  const best = rows[i].reduce((a, b) => (b.mainP95 < a.mainP95 ? b : a));
  const worst = rows[i].reduce((a, b) => (b.mainP95 > a.mainP95 ? b : a));
  const ok =
    best.mainP95 < HOLD_MAIN_MS &&
    best.late === 0 &&
    best.intervalP95 < INTERVAL_P95_MS;
  if (!ok) failed = true;
  console.log(
    `  ${s.toFixed(3).padStart(6)}: best main p95 ${f2(best.mainP95)} ms (max ${f2(best.mainMax)}), late ${best.late}, intervals p95 ${f2(best.intervalP95)}; worst sweep main p95 ${f2(worst.mainP95)} (max ${f2(worst.mainMax)}), late ${worst.late}; long tasks in all sweeps ${rows[i].reduce((n, r) => n + r.longTasks, 0)}${ok ? "" : "  FAILED"}`,
  );
}
const all = rows.flat();
console.log(
  `\nall ${all.length} readings: main thread p95 at most ${f2(Math.max(...all.map((r) => r.mainP95)))} ms (the best sweeps' most ${f2(Math.max(...rows.map((r) => Math.min(...r.map((x) => x.mainP95)))))}), frames over ${LATE_MS} ms ${all.reduce((n, r) => n + r.late, 0)}, long tasks ${all.reduce((n, r) => n + r.longTasks, 0)}`,
);
if (errors.length) {
  failed = true;
  console.log(`page errors: ${errors.slice(0, 5).join(" | ")}`);
}
console.log(failed ? "FAILED" : "passed");
await browser.close();
process.exit(failed ? 1 : 0);
