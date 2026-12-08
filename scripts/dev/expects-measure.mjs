// Scene 4's frames timed, for the night's chain (scripts/dev/expects-night.mjs;
// session 100, the owner's order of 7 December 2026; docs/scene-04-brief.md,
// <performance> and the merge condition in <stage_b>). Development only, not
// part of the site or the tests. Run it on a quiet machine against a
// production build served on 127.0.0.1 and confirmed by served.mjs; start
// nothing else while it runs (a tool call of one's own makes late frames).
// Each mode first waits for the page as a reader coming to scene 4 has it:
// Boulogne's painting done (`__road.seaReady`) and scene 4's stage made
// (`__expects.ready`; session 101).
//
//   node scripts/dev/expects-measure.mjs pass <out.json>
//     A reader's scroll through scene 4: the wheel through Lenis, by the
//     clock, at each speed (SPEEDS, "300,800" CSS px a second), forward from
//     screen FROM to TO and back (DIRS, "fwd,back"), as pass-measure.mjs
//     drives scene 3. The page's own frames are recorded from before its
//     scripts run (its animation-frame callback the first of every frame):
//     each frame's interval; the main thread from the frame's start to a task
//     posted from it (every animation-frame callback in between: Lenis,
//     ScrollTrigger, the scenes' loops); the GPU's time of the frame's
//     drawing on scene 4's own WebGL context and on the chart's under it
//     (EXT_disjoint_timer_query_webgl2, each query begun at the frame's
//     start and ended once its callbacks have sent their work: the "draw"
//     window of pass-measure.mjs, which holds no idle time), summed; the
//     scene's own draw on the main thread (its CPU: Scene04Expects.tsx's
//     `__expects.record`, each `director.draw` timed); the browser's long
//     tasks. Held in every way: no late frame (an interval over LATE_MS, 25,
//     pass-measure.mjs's), no long task (the browser's, over 50 ms), the
//     GPU's p95 at most GPU_MS (11) and the scene's CPU p95 at most CPU_MS
//     (5): the brief's frame budget at 1280x720 at 1.5 and 1920x1080.
//     A way counts only if the wheel carried the speed asked (MIN_SCROLLED of
//     the way scrolled when its last turn was sent, 0.97, pass-measure.mjs's
//     rule) and the GPU's timer answered for nine frames in ten of those the
//     scene drew; else the run is broken (exit 2).
//   node scripts/dev/expects-measure.mjs rest <out.json>
//     The page at rest at each of scene 4's places (PLACES, screens: its
//     beats' holds), the idle clock running as a reader's, SWEEPS sweeps
//     (3) of FRAMES frames (90) each after the scene has settled (as
//     fleets-rest.mjs times scene 3's holds): the main thread's p95 at most
//     MAIN_MS (8, the brief's "at most 8 ms at the holds"), no frame over
//     LATE_MS, no long task, the GPU's p95 at most GPU_MS and the scene's
//     CPU p95 at most CPU_MS ("at rest at each beat's place"); each place
//     holds by its best sweep (the least main-thread p95, the tests' method).
//
// BASE (http://127.0.0.1:4180), W, H, S (1280, 720, 1.5), QUALITY (0: the
// chart's top rung pinned, as every chain pass), NUMBERS=1 (2560x1440 and
// 3440x1440: the same lines, its numbers are numbers, not conditions; the
// exit code stays the judgement), TOTAL_LIMIT (seconds, 2400).
// Exit 0 every condition met; 1 one not met (or a page error); 2 broken (the
// page never ready, the scene in its stills' mode, a way that did not carry
// its speed, the GPU's timer silent, a step past its time).
import { writeFile } from "node:fs/promises";
import { chromium } from "@playwright/test";

const [mode, out] = process.argv.slice(2);
if (!["pass", "rest"].includes(mode) || !out) {
  console.log(
    "usage: node scripts/dev/expects-measure.mjs pass|rest <out.json>",
  );
  process.exit(2);
}
const base = process.env.BASE ?? "http://127.0.0.1:4180";
const W = Number(process.env.W ?? 1280);
const H = Number(process.env.H ?? 720);
const S = Number(process.env.S ?? 1.5);
const QUALITY = process.env.QUALITY ?? "0";
const NUMBERS = process.env.NUMBERS === "1";
const SPEEDS = (process.env.SPEEDS ?? "300,800").split(",").map(Number);
const DIRS = (process.env.DIRS ?? "fwd,back").split(",");
const FROM = Number(process.env.FROM ?? 0.1);
const TO = Number(process.env.TO ?? 23.95);
// Scene 4's places (screens of its 24): the coming alive, the way down, beat
// 1's hoists, the first gun, the Royal Sovereign's beat, beat 4 under fire
// (its close view and her rigging), the end frame under the Bucentaure's
// stern, beat 7's carronade and broadside, the bank's growth, the closed frame.
const PLACES = (
  process.env.PLACES ??
  "1.2,2.4,4,6.5,9.3,10.6,12.5,14.2,15.6,17.4,19.2,20.9,21.7,22.6,23.5,24"
)
  .split(",")
  .map(Number);
const FRAMES = Number(process.env.FRAMES ?? 90);
const SWEEPS = Number(process.env.SWEEPS ?? 3);
const LATE_MS = 25;
const GPU_MS = Number(process.env.GPU_MS ?? 11);
const CPU_MS = Number(process.env.CPU_MS ?? 5);
const MAIN_MS = Number(process.env.MAIN_MS ?? 8);
const MIN_SCROLLED = Number(process.env.MIN_SCROLLED ?? 0.97);
const GPU_TIMED_LEAST = 0.9;
const TOTAL_LIMIT = Number(process.env.TOTAL_LIMIT ?? 2400);

const quantile = (v, q) => {
  if (!v.length) return Number.NaN;
  const s = [...v].sort((a, b) => a - b);
  return s[Math.min(s.length - 1, Math.floor(q * s.length))];
};
const f2 = (v) => (Number.isFinite(v) ? v.toFixed(2) : "-");
const fin = (v) => v.filter(Number.isFinite);

/** The page's frames, recorded from before its scripts run; the GPU timed on each canvas given to `start`. */
function frameRecorder() {
  const rec = {
    on: false,
    t0: 0,
    t1: 0,
    frames: [],
    longTasks: [],
    loafs: [],
    ctx: [],
  };
  window.__frames = rec;
  const close = (c) => {
    if (!c.query) return;
    c.gl.endQuery(c.ext.TIME_ELAPSED_EXT);
    c.pending.push([c.query, c.queryFrame]);
    c.query = null;
  };
  const channel = new MessageChannel();
  channel.port1.onmessage = (e) => {
    const f = rec.frames[e.data];
    if (f) f.cpu = performance.now() - f.start;
    // (This task runs after the frame's callbacks: their drawing is sent.)
    for (const c of rec.ctx)
      if (c.query && c.queryFrame === e.data) {
        close(c);
        c.gl.flush();
      }
  };
  const collect = () => {
    for (const c of rec.ctx) {
      if (!c.pending.length) continue;
      const lost = c.gl.getParameter(c.ext.GPU_DISJOINT_EXT);
      while (c.pending.length) {
        const [query, k] = c.pending[0];
        if (
          !lost &&
          !c.gl.getQueryParameter(query, c.gl.QUERY_RESULT_AVAILABLE)
        )
          break;
        if (!lost && rec.frames[k])
          rec.frames[k].g[c.index] =
            c.gl.getQueryParameter(query, c.gl.QUERY_RESULT) / 1e6;
        c.gl.deleteQuery(query);
        c.pending.shift();
      }
    }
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
      g: rec.ctx.map(() => Number.NaN),
    });
    lastTs = ts;
    channel.port2.postMessage(i);
    for (const c of rec.ctx) {
      close(c);
      c.query = c.gl.createQuery();
      c.queryFrame = i;
      // (Not flushed: the query begins in one batch with the drawing.)
      c.gl.beginQuery(c.ext.TIME_ELAPSED_EXT, c.query);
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
      blocking: e.blockingDuration ?? 0,
    }),
  );
  // Only canvases whose context is already made: getContext on a canvas
  // without one would make it, and its scene's own renderer would then fail.
  rec.start = (selectors) => {
    rec.ctx = [];
    for (const [index, sel] of selectors.entries()) {
      const gl = document.querySelector(sel)?.getContext("webgl2") ?? null;
      const ext = gl?.getExtension("EXT_disjoint_timer_query_webgl2") ?? null;
      if (gl && ext)
        rec.ctx.push({
          index,
          gl,
          ext,
          query: null,
          queryFrame: -1,
          pending: [],
        });
    }
    rec.frames = [];
    rec.t0 = performance.now();
    rec.on = true;
    return rec.ctx.map((c) => selectors[c.index]);
  };
  rec.stop = () => {
    rec.on = false;
    rec.t1 = performance.now();
    for (const c of rec.ctx) {
      close(c);
      c.gl.flush();
    }
  };
}

/** Stops the record and gives its frames once every query has answered (or 60 frames). */
async function stopFrames() {
  const rec = window.__frames;
  rec.stop();
  for (let k = 0; k < 60 && rec.ctx.some((c) => c.pending.length); k++)
    await new Promise((r) => requestAnimationFrame(r));
  const within = (e) => e.start >= rec.t0 - 1 && e.start <= rec.t1 + 1;
  return {
    frames: rec.frames.map((f) => [f.dt, f.cpu, f.y, f.start, ...f.g]),
    contexts: rec.ctx.length,
    longTasks: rec.longTasks.filter(within),
    loafs: rec.loafs.filter(within),
  };
}

// The canvases timed: scene 4's own, then the chart's under it.
const CANVASES = ["#expects canvas", "[data-layer=chart] canvas"];
const result = { mode, base, W, H, S, quality: QUALITY, numbers: NUMBERS };
const errors = [];
let browser = null;
let finishing = false;
const finish = async (code, why = "") => {
  if (finishing) return new Promise(() => {});
  finishing = true;
  if (why) {
    console.log(`\nBROKEN: ${why}`);
    result.broken = why;
  }
  result.errors = [...new Set(errors)];
  result.exit = code;
  await writeFile(out, JSON.stringify(result, null, 1));
  await Promise.race([
    browser?.close().catch(() => {}),
    new Promise((r) => setTimeout(r, 5000)),
  ]);
  process.exit(code);
};
setTimeout(
  () => void finish(2, `the run did not end in ${TOTAL_LIMIT} s`),
  TOTAL_LIMIT * 1000,
).unref();

browser = await chromium.launch({ channel: "chromium" });
const context = await browser.newContext({
  viewport: { width: W, height: H },
  deviceScaleFactor: S,
});
await context.addInitScript(frameRecorder);
const page = await context.newPage();
page.on("pageerror", (e) => errors.push(e.message));
page.on("console", (m) => {
  if (m.type() === "error") errors.push(m.text());
});
page.on("crash", () => void finish(2, "the page crashed"));
try {
  await page.goto(`${base}/?quality=${QUALITY}`);
  await page.waitForFunction(
    () =>
      window.__road?.ready === true &&
      window.__fleets?.ready === true &&
      !!window.__expects,
    null,
    { timeout: 240_000 },
  );
} catch (e) {
  await finish(2, `the page was not ready: ${e.message.split("\n")[0]}`);
}
const html = await (await fetch(`${base}/`)).text();
result.buildId =
  html.match(/\\?"b\\?":\\?"([A-Za-z0-9_-]{6,64})\\?"/)?.[1] ?? "?";
// Before anything is timed, the page as a reader coming to scene 4 has it:
// Boulogne's painting done (scene 2's: its plates are painted in the page's
// idle time from the chart's start, and on a jump into scene 4 right after
// the page loaded their first rasters, still under way, held the GPU
// process 34 to 84 ms at a time through the join; session 101), and scene
// 4's stage made and ready (its programs compiled; until session 101 the
// wait was for its director alone, and the timing could begin while the
// stage was still being made).
await page.evaluate(() => window.__expects.load());
const waitFor = (test) =>
  page.waitForFunction(test, null, { timeout: 240_000, polling: 200 }).then(
    () => true,
    () => false,
  );
if (!(await waitFor(() => window.__road?.seaReady === true)))
  await finish(2, "Boulogne's painting was not done in 240 s");
if (!(await waitFor(() => window.__expects?.ready === true)))
  await finish(2, "scene 4's stage was not made in 240 s");
result.renderer = await page.evaluate(() => {
  const gl = document.querySelector("#expects canvas")?.getContext("webgl2");
  const ext = gl?.getExtension("WEBGL_debug_renderer_info");
  return ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : "?";
});
const vh = await page.evaluate(() => window.innerHeight);
const dpr = await page.evaluate(() => window.devicePixelRatio);
const y00 = await page.evaluate(() => window.__expects.scrollFor(0));
const screenOf = (y) => (y - y00) / vh;
console.log(
  `scene 4 timed (${mode}): build ${result.buildId} at ${base}; ${W}x${H} at ${S}, quality ${QUALITY}; ${result.renderer}${NUMBERS ? "; numbers, not conditions" : ""}`,
);

const jump = async (screen) => {
  const y = await page.evaluate((s) => window.__expects.scrollFor(s), screen);
  await page.evaluate((to) => {
    if (window.__lenis)
      window.__lenis.scrollTo(to, { immediate: true, force: true });
    else window.scrollTo(0, to);
  }, y);
  await page.evaluate(() => window.__expects.land());
  return y;
};
/** The scene at rest: its drawing done (no far drawing being made) for 8 checks running. */
const settle = async (first) => {
  await page.waitForTimeout(first ? 1500 : 800);
  let calm = 0;
  for (let k = 0; k < 600 && calm < 8; k++) {
    await page.waitForTimeout(50);
    const busy = await page.evaluate(() => window.__expects.state().drawing);
    calm = busy ? 0 : calm + 1;
  }
  await page.waitForTimeout(300);
};
const modeIs = async () => page.evaluate(() => window.__expects.state().mode);

/** A record's numbers: the page's frames and the scene's own draws. */
const reckon = (run, draws, from, to) => {
  const dt = fin(run.frames.map((f) => f[0]));
  const main = fin(run.frames.map((f) => f[1]));
  // A frame's GPU: the contexts' times summed (none missing).
  const gpu = run.frames
    .map((f) => {
      const g = f.slice(4);
      return g.length && g.every(Number.isFinite)
        ? g.reduce((a, b) => a + b, 0)
        : Number.NaN;
    })
    .filter(Number.isFinite);
  const gpu4 = fin(run.frames.map((f) => f[4] ?? Number.NaN));
  const gpuChart = fin(run.frames.map((f) => f[5] ?? Number.NaN));
  const cpu = [];
  for (let k = 0; k + 1 < draws.length; k += 2)
    if (draws[k] >= from && draws[k] <= to) cpu.push(draws[k + 1]);
  const late = [];
  for (const f of run.frames)
    if (f[0] > LATE_MS) late.push({ ms: f[0], screen: screenOf(f[2]) });
  return {
    frames: run.frames.length,
    contexts: run.contexts,
    intervalMedian: quantile(dt, 0.5),
    intervalP95: quantile(dt, 0.95),
    intervalMax: dt.length ? Math.max(...dt) : Number.NaN,
    late: late.length,
    lateFrames: late,
    mainMedian: quantile(main, 0.5),
    mainP95: quantile(main, 0.95),
    mainMax: main.length ? Math.max(...main) : Number.NaN,
    gpuTimed: gpu.length,
    gpuMedian: quantile(gpu, 0.5),
    gpuP95: quantile(gpu, 0.95),
    gpuMax: gpu.length ? Math.max(...gpu) : Number.NaN,
    gpuSceneP95: quantile(gpu4, 0.95),
    gpuChartP95: quantile(gpuChart, 0.95),
    draws: cpu.length,
    cpuMedian: quantile(cpu, 0.5),
    cpuP95: quantile(cpu, 0.95),
    cpuMax: cpu.length ? Math.max(...cpu) : Number.NaN,
    longTasks: run.longTasks.length,
    longest: run.longTasks.reduce((m, t) => Math.max(m, t.duration), 0),
    loafWorst: run.loafs.reduce((m, t) => Math.max(m, t.blocking ?? 0), 0),
  };
};
/** What a row breaks of the budget (none: []). */
const breaks = (r, rest) => {
  const b = [];
  if (r.late) b.push(`${r.late} late frame(s)`);
  if (r.longTasks)
    b.push(`${r.longTasks} long task(s), the longest ${f2(r.longest)} ms`);
  if (!(r.gpuP95 <= GPU_MS))
    b.push(`GPU p95 ${f2(r.gpuP95)} ms over ${GPU_MS}`);
  if (!(r.cpuP95 <= CPU_MS))
    b.push(`CPU p95 ${f2(r.cpuP95)} ms over ${CPU_MS}`);
  if (rest && !(r.mainP95 <= MAIN_MS))
    b.push(`main thread p95 ${f2(r.mainP95)} ms over ${MAIN_MS}`);
  return b;
};

let failed = 0;
if (mode === "pass") {
  result.ways = [];
  const y0 = await page.evaluate((s) => window.__expects.scrollFor(s), FROM);
  const y1 = await page.evaluate((s) => window.__expects.scrollFor(s), TO);
  const total = Math.abs(y1 - y0);
  console.log(
    `a reader's scroll from screen ${FROM} to ${TO} (${(total / vh).toFixed(2)} screens, ${total.toFixed(0)} CSS px) and back; held: no frame over ${LATE_MS} ms, no long task, GPU p95 at most ${GPU_MS} ms, the scene's CPU p95 at most ${CPU_MS} ms`,
  );
  console.log(
    "  speed dir | frames | interval med  p95  max late | main med  p95  max | GPU med  p95  max (scene 4's p95, the chart's p95) timed | scene CPU med  p95  max draws | long tasks, longest | LoAF worst | px/s, scrolled",
  );
  let first = true;
  for (const speed of SPEEDS)
    for (const [dir, a, b] of [
      ["fwd", y0, y1],
      ["back", y1, y0],
    ]) {
      if (!DIRS.includes(dir)) continue;
      await jump(dir === "fwd" ? FROM : TO);
      await settle(first);
      first = false;
      if ((await modeIs()) !== "stage")
        await finish(
          2,
          "scene 4 is in its stills' mode: nothing of its stage to time",
        );
      await page.mouse.move(W / 2, H / 2);
      await page.evaluate(() => window.__expects.record(true, 20000));
      const timed = await page.evaluate(
        (sel) => window.__frames.start(sel),
        CANVASES,
      );
      const t0w = await page.evaluate(() => performance.now());
      const sign = Math.sign(b - a);
      // By the clock: each turn sends what the reader's speed has covered
      // since the last (pass-measure.mjs's way).
      let sent = 0;
      const t0 = Date.now();
      const limit = (total / speed) * 1000 + 60_000;
      while (sent < total - 0.5) {
        if (Date.now() - t0 > limit)
          await finish(
            2,
            `the wheel at ${speed} ${dir} did not end in its time`,
          );
        await page.waitForTimeout(16);
        const due = Math.min(total, (speed * (Date.now() - t0)) / 1000);
        const d = due - sent;
        if (d < 1 && due < total) continue;
        await page.mouse.wheel(0, sign * d * dpr);
        sent += d;
      }
      const secs = (Date.now() - t0) / 1000;
      const yEnd = await page.evaluate(() => window.scrollY);
      await page.waitForTimeout(1500);
      const yRest = await page.evaluate(() => window.scrollY);
      const t1w = await page.evaluate(() => performance.now());
      const run = await page.evaluate(stopFrames);
      const draws = await page.evaluate(() => window.__expects.record(false));
      const r = {
        speed,
        dir,
        timed,
        seconds: secs,
        pxPerSecond: Math.abs(yEnd - a) / secs,
        scrolledAtEnd: Math.abs(yEnd - a) / total,
        scrolledAtRest: Math.abs(yRest - a) / total,
        ...reckon(run, draws, t0w, t1w),
      };
      r.breaks = breaks(r, false);
      result.ways.push(r);
      console.log(
        `  ${String(speed).padStart(5)} ${dir.padEnd(4)}| ${String(r.frames).padStart(6)} | ${f2(r.intervalMedian)} ${f2(r.intervalP95)} ${f2(r.intervalMax)} ${String(r.late).padStart(3)} | ${f2(r.mainMedian)} ${f2(r.mainP95)} ${f2(r.mainMax)} | ${f2(r.gpuMedian)} ${f2(r.gpuP95)} ${f2(r.gpuMax)} (${f2(r.gpuSceneP95)}, ${f2(r.gpuChartP95)}) ${r.gpuTimed} | ${f2(r.cpuMedian)} ${f2(r.cpuP95)} ${f2(r.cpuMax)} ${r.draws} | ${r.longTasks} ${f2(r.longest)} | ${f2(r.loafWorst)} | ${r.pxPerSecond.toFixed(0)} px/s, ${(100 * r.scrolledAtEnd).toFixed(1)} % when the last turn was sent, ${(100 * r.scrolledAtRest).toFixed(1)} % at rest; timed: ${timed.join(", ") || "nothing"}`,
      );
      for (const l of r.lateFrames)
        console.log(
          `     a late frame: ${l.ms.toFixed(1)} ms at screen ${l.screen.toFixed(2)}`,
        );
      if (r.scrolledAtEnd < MIN_SCROLLED)
        await finish(
          2,
          `${speed} ${dir}: the wheel did not carry the speed (${(100 * r.scrolledAtEnd).toFixed(1)} % of the way when its last turn was sent, under ${100 * MIN_SCROLLED} %)`,
        );
      if (!timed.includes(CANVASES[0]))
        await finish(2, `${speed} ${dir}: scene 4's context has no GPU timer`);
      if (r.gpuTimed < GPU_TIMED_LEAST * Math.min(r.frames, r.draws))
        await finish(
          2,
          `${speed} ${dir}: the GPU's timer answered for ${r.gpuTimed} frames of ${r.draws} drawn (under ${100 * GPU_TIMED_LEAST} %)`,
        );
      if (r.breaks.length) failed++;
    }
  for (const r of result.ways)
    console.log(
      `${r.speed} ${r.dir}: ${r.breaks.length ? `NOT MET: ${r.breaks.join("; ")}` : "met"}`,
    );
} else {
  result.places = PLACES.map((screen) => ({ screen, sweeps: [] }));
  console.log(
    `the page at rest at ${PLACES.length} places, ${SWEEPS} sweeps of ${FRAMES} frames each after the scene settles, the idle clock running; held at each place's best sweep (the least main-thread p95): main thread p95 at most ${MAIN_MS} ms, no frame over ${LATE_MS} ms, no long task, GPU p95 at most ${GPU_MS} ms, the scene's CPU p95 at most ${CPU_MS} ms`,
  );
  let first = true;
  for (let sweep = 1; sweep <= SWEEPS; sweep++) {
    console.log(
      `\nsweep ${sweep}\n  screen | frames | interval med  p95  max late | main med  p95  max | GPU med  p95  max (scene 4's, the chart's p95) | scene CPU med p95 | long tasks`,
    );
    for (const place of result.places) {
      await jump(place.screen);
      await settle(first);
      first = false;
      await page.waitForTimeout(1200);
      if ((await modeIs()) !== "stage")
        await finish(
          2,
          "scene 4 is in its stills' mode: nothing of its stage to time",
        );
      await page.evaluate(() => window.__expects.record(true, 2000));
      const t0w = await page.evaluate(() => performance.now());
      await page.evaluate((sel) => window.__frames.start(sel), CANVASES);
      try {
        await page.waitForFunction(
          (n) => window.__frames.frames.length >= n,
          FRAMES,
          { timeout: 60_000, polling: 100 },
        );
      } catch {
        await finish(
          2,
          `no ${FRAMES} frames at screen ${place.screen} in 60 s`,
        );
      }
      const run = await page.evaluate(stopFrames);
      const t1w = await page.evaluate(() => performance.now());
      const draws = await page.evaluate(() => window.__expects.record(false));
      const r = reckon(run, draws, t0w, t1w);
      r.breaks = breaks(r, true);
      place.sweeps.push(r);
      console.log(
        `  ${place.screen.toFixed(2).padStart(6)} | ${String(r.frames).padStart(6)} | ${f2(r.intervalMedian)} ${f2(r.intervalP95)} ${f2(r.intervalMax)} ${String(r.late).padStart(3)} | ${f2(r.mainMedian)} ${f2(r.mainP95)} ${f2(r.mainMax)} | ${f2(r.gpuMedian)} ${f2(r.gpuP95)} ${f2(r.gpuMax)} (${f2(r.gpuSceneP95)}, ${f2(r.gpuChartP95)}) | ${f2(r.cpuMedian)} ${f2(r.cpuP95)} | ${r.longTasks}`,
      );
    }
  }
  console.log("\nby place, its best sweep (the least main-thread p95):");
  for (const place of result.places) {
    const best = place.sweeps.reduce((a, b) => (b.mainP95 < a.mainP95 ? b : a));
    place.best = best;
    if (best.breaks.length) failed++;
    console.log(
      `  ${place.screen.toFixed(2).padStart(6)}: main p95 ${f2(best.mainP95)} ms, GPU p95 ${f2(best.gpuP95)}, scene CPU p95 ${f2(best.cpuP95)}, late ${best.late}, long tasks ${best.longTasks}${best.breaks.length ? `  NOT MET: ${best.breaks.join("; ")}` : ""}`,
    );
  }
}
if ((await modeIs()) !== "stage")
  await finish(2, "scene 4 went to its stills' mode during the run");
if (errors.length) {
  failed++;
  console.log(`page errors: ${[...new Set(errors)].slice(0, 5).join(" | ")}`);
}
console.log(
  `expects-measure ${mode} ${W}x${H}: ${failed ? `NOT MET (${failed})` : "met"}${NUMBERS ? " (numbers, not conditions)" : ""}`,
);
await finish(failed ? 1 : 0);
