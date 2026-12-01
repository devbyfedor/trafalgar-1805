// The measurements of A3 part 1 (the owner's order of 19 November 2026,
// step 5) on the fleet pass lab (/lab/fleet-pass/): scene 3's drawings
// prepared in workers, on scene 2's chart at dawn, along the test flight.
// Run on a labs build (`npm run build:labs`, a production build) served
// with node_modules/.bin/serve and confirmed by served.mjs; on a quiet
// machine, no helper running. Development only.
//   node scripts/dev/pass-measure.mjs <out.json>
// BASE (http://127.0.0.1:4180), MODE (a comma list of bench, prep, scroll,
// pixels, fly, vram; all by default; and refuse, land and lost, only when
// named), W, H, S (1280, 720, 1.5), QUALITY (0), POINTS (the bench's p
// list), SPEEDS ("300,800" CSS px a second).
//
// Every step has a time limit (`step`: a bench point, a pass of the wheel,
// a fly-to, the opening of a page): a step that does not end in its time
// stops the script with an error that names the step, what it was doing
// and what the page still answers, the JSON written with what there is,
// exit code 1; so a run never hangs (one did, for ten minutes, in session
// 52). The same for a page that crashes (a wheel sent to a crashed page is
// never answered) and for any error a step throws. LIMITS scales every
// limit (1; 0.02 to see a step fail), TOTAL_LIMIT is the whole run's,
// seconds (5400).
//
// After every step the drawings are counted (`tally`): every drawing the
// workers drew must be on the GPU, waiting for its upload, or thrown away
// by the measurement's own clear; and none refused (the painter's error, a
// drawing over its cell, no cell to be had), none landed unwanted. If not,
// the script says where, writes what it has and exits with an error: a
// drawing drawn and dropped is asked for again, and went round without end
// at p 0.41 unseen for three runs (the review of 20 November 2026, 1.3 and
// 2.2).
//
// refuse: the same count on a page with an atlas of one layer (&layers=1),
//   where all sizes but one can have no cell: the refusals must be counted
//   as such, and the refused drawings not drawn again while the eye rests.
// land: a reader landing in the flight's middle before the atlas is written
//   (&noprime&p=...): the layer writes it in its own frames, the drawings
//   wait for it (counted) and then all go up; none is lost or wiped.
// lost: the WebGL context lost and restored under the page (the
//   WEBGL_lose_context extension): the same ships must show their drawings
//   again, drawn anew, and paint the screen's pixels again; and a page whose
//   atlas cannot have its storage (&layers=4000, more than a texture may
//   have): every ship stays her glyph. On the site (PAGE=/) scene 3 is
//   jumped into (LOST_P, its screens over 18: 10.6 / 18 by default) and its
//   layers waited for. Any count missing fails. LOST_SHOTS: a folder for the
//   frames before, after and without storage.
//
// Every pass prints how many of its frames the GPU timer answered for, and
// fails under 90 % (a disjoint flag throws an answer away). Every tally
// fails on a page without the drawings' layer.
//
// bench: at each point the chart's own frames (benchFrames: GPU p95, CPU
//   p95), warm (every drawing the view wants ready) and cold (the drawings
//   forgotten first, so they are drawn and put on the GPU while it times);
//   and the drawings' layer A/B (its mesh drawn on even frames only).
// prep: from nothing at each point, the time until every drawing the frame
//   wants is ready and shown.
// scroll: a reader's wheel through Lenis at each speed, forward over the
//   flight and back: the page's frames (interval, main thread, the chart's
//   GPU, long tasks) and every ship each frame (`__pass.record`): a ship
//   vanished (in the frame, her glyph laid out to show, and neither her
//   glyph nor her drawing at half, the drawing counted by what its quads
//   really carried to the GPU, not by what the layer meant: review 2.1), a
//   drawing's jerk (her place or size against her own, second
//   differences), the drawings' handovers.
// pixels: the same question asked of the screen: on frames of a pass, each
//   ship the record calls drawn must have changed the pixels of her box
//   (the frame read back with the drawings' layer and without).
// fly: the fly-to to a ship and back, three ways each (the point's
//   drawings ready, from nothing, and straight again), by frames from
//   before the glide to her until after the glide back: the intervals, the
//   main thread, the chart's GPU, the long tasks (review 2.4); the glide's
//   length, when her large drawing was on the GPU and when she showed it.
// vram: the atlas's storage and its cells in use; the GPU process's memory
//   by the Windows counters, with the drawings and without (?nosprites).
import { execFileSync } from "node:child_process";
import { writeFile } from "node:fs/promises";
import { chromium } from "@playwright/test";
import {
  MOVES,
  MOVES_FROM,
  MOVES_STEP,
  MOVES_TO,
} from "../../src/scenes/03-fleets/movements.data.ts";

const base = process.env.BASE ?? "http://127.0.0.1:4180";
const [out] = process.argv.slice(2);
if (!out) {
  console.log("usage: node scripts/dev/pass-measure.mjs <out.json>");
  process.exit(1);
}
const W = Number(process.env.W ?? 1280);
const H = Number(process.env.H ?? 720);
const S = Number(process.env.S ?? 1.5);
const QUALITY = process.env.QUALITY ?? "0";
// QUALITY=auto: no level pinned (no `quality` in the address), so the
// chart's own quality ladder runs as it does for a reader (A5: one pass at
// 2560x1440 with the ladder on, numbers only); each scroll pass then says
// at what pixel ratio the chart drew at its end.
const LADDER = QUALITY === "auto";
// The page measured: the fleet pass lab, or with PAGE=/ the site itself,
// where scene 3 gives the same hooks (src/scenes/03-fleets/hooks.ts: p 0 is
// scene 2's last frame, 1 the scene's end, under 0 that far back into
// scene 2) and its record carries the clock's share of the morning, so
// EXTRA="&morning=scene" reckons the paths' own bend there too.
const PAGE = process.env.PAGE ?? "/lab/fleet-pass/";
/** The site itself, not a lab page: its scene 3 is jumped into and its layers waited for (`into`). */
const SITE = !PAGE.startsWith("/lab/");
const MODES = new Set(
  (process.env.MODE ?? "bench,prep,scroll,pixels,fly,vram").split(","),
);
// With the flight's high points (0.05, 0.48 to 0.53), where the eye looks
// down steeply at the ships below it.
const POINTS = (
  process.env.POINTS ??
  "0.05,0.12,0.2,0.27,0.35,0.41,0.48,0.5,0.53,0.6,0.66,0.72,0.8,0.88,0.95"
)
  .split(",")
  .map(Number);
const SPEEDS = (process.env.SPEEDS ?? "300,800").split(",").map(Number);
// The ways of each speed's scroll pass: "fwd", "back" or both (the default).
const DIRS = (process.env.DIRS ?? "fwd,back").split(",");
// The window of the scroll's GPU timer (EXT_disjoint_timer_query): "frame",
// as ever, from one tick of the page to the next, so it holds the frame's
// drawing and the idle time after it; "draw", from the tick to just after
// the frame's own drawing is sent; "both", the two on alternate frames of
// one pass, each reported apart. Found in session 59: the "frame" window
// reads 5 to 8 ms in one pass and 16 ms, the frame's whole interval, in
// another over the same screens of the same build, with no frame late (the
// timer runs through the idle time whenever the GPU does not sleep between
// frames): docs/decisions.md, "Scene 3, A4 part 4, first half", "The pass
// back".
const GPU_WINDOW = process.env.GPU_WINDOW ?? "frame";
const MAIN_WINDOW = GPU_WINDOW === "draw" ? 1 : 0;
const LATE_MS = 25;
// A drawing's jerk: the second difference, from one frame to the next, of
// her place against her own (in her drawn heights) and of her drawn size
// against her own (the logarithm of the ratio: 0.05 is a twentieth of her
// height). One threshold each, here and in every report (decisions.md,
// "the fixes after the code review", finding 2.3): for the size, 0.05 is 2
// to 6 device px on the drawings where the size changes at all (36 to 120
// device px tall, the handover from the glyph), the same few pixels scene
// 2's rule of 0.15 allows its glyphs, which are a third as tall.
// A pass counts only if the wheel carried the speed asked: the share of
// the way the page must have scrolled when the last turn was sent (the
// rest is Lenis's smoothing behind the wheel: 98.4 to 99.5 % in session
// 51's runs; its first script fell to 60 % unseen). MIN_SCROLLED to try it.
const MIN_SCROLLED = Number(process.env.MIN_SCROLLED ?? 0.97);
const JERK_PLACE = 0.1;
const JERK_SIZE = 0.05;
// The cause of a jerk of size (session 81, the owner's order of 1 December
// 2026: the jerks at 3440x1440). A count beside the condition, not a
// condition: the jerk above is reckoned a frame on a frame, and a drawing
// that grows evenly by the clock steps unevenly by the frame wherever the
// frames themselves come unevenly (a frame's tick late and the next on the
// beat again). So each jerk is also told by the ships' record's own time of
// each frame: whether the two intervals about it differ by more than
// UNEVEN_MS, what the same step is reckoned by the clock (the change of the
// ratio's rate between the two intervals, times one even frame), and
// whether a step of the chart's quality ladder fell within RUNG_MS of it.
const EVEN_MS = 1000 / 60;
const UNEVEN_MS = 4;
const RUNG_MS = 100;
/** Twice the handover's end (58 device px): from here a drawing is to be her own size. */
const NEAR_PX = 116;
/** ALLOW_NO_CELL=1: drawings refused for want of a cell are counted, not a failure (a larger screen). */
const ALLOW_NO_CELL = process.env.ALLOW_NO_CELL === "1";
/** The drawn sizes (the main truck, device px), as `sprites/cells.ts` has them. */
const DRAWN_PX = [48, 96, 192, 432];
const SKIP = 6;
/** Every step's limit is multiplied by this (0.02 to see a step fail). */
const LIMITS = Number(process.env.LIMITS ?? 1);
/** The whole run's limit, seconds. */
const TOTAL_LIMIT = Number(process.env.TOTAL_LIMIT ?? 5400);
/** The limits, seconds: a page's opening; a step at one point of the flight. */
const OPEN_LIMIT = 300;
const POINT_LIMIT = 120;

const quantile = (v, q) => {
  if (!v.length) return Number.NaN;
  const s = [...v].sort((a, b) => a - b);
  return s[Math.min(s.length - 1, Math.floor(q * s.length))];
};
const f2 = (v) => (Number.isFinite(v) ? v.toFixed(2) : "-");

/** The page's frames, recorded from before its scripts run (as road-bench.mjs). */
function frameRecorder() {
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
  // GPU_WINDOW (below): which frames' query ends after the frame's own
  // drawing ("draw": all; "both": the odd ones; "frame": none).
  const afterDraw = (i) =>
    window.__gpuWindow === "draw" ||
    (window.__gpuWindow === "both" && i % 2 === 1);
  const channel = new MessageChannel();
  channel.port1.onmessage = (e) => {
    const f = rec.frames[e.data];
    if (f) f.cpu = performance.now() - f.start;
    // (This task runs after the frame's callbacks: its drawing is sent.)
    if (rec.query && rec.queryFrame === e.data && afterDraw(e.data)) {
      close();
      rec.gl.flush();
    }
  };
  const collect = () => {
    const { gl, ext } = rec;
    if (!gl || !ext || !rec.pending.length) return;
    const lost = gl.getParameter(ext.GPU_DISJOINT_EXT);
    while (rec.pending.length) {
      const [query, k] = rec.pending[0];
      if (!lost && !gl.getQueryParameter(query, gl.QUERY_RESULT_AVAILABLE))
        break;
      if (!lost && rec.frames[k])
        rec.frames[k].gpu = gl.getQueryParameter(query, gl.QUERY_RESULT) / 1e6;
      gl.deleteQuery(query);
      rec.pending.shift();
    }
  };
  const close = () => {
    if (!rec.query) return;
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
      win: afterDraw(i) ? 1 : 0,
      // The chart's quality rung as its last frame drew (session 81: whether
      // a jerk of size falls with a step of the ladder); -1 where the page
      // has no scene 3 hooks.
      q: window.__fleets?.stats?.quality ?? -1,
    });
    lastTs = ts;
    channel.port2.postMessage(i);
    if (rec.gl && rec.ext) {
      close();
      rec.query = rec.gl.createQuery();
      rec.queryFrame = i;
      rec.gl.beginQuery(rec.ext.TIME_ELAPSED_EXT, rec.query);
      // (A query that ends after the drawing begins with it, in one batch.)
      if (!afterDraw(i)) rec.gl.flush();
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
    if (rec.gl && rec.ext) {
      close();
      rec.gl.flush();
    }
  };
}

const browser = await chromium.launch({ channel: "chromium" });
const context = await browser.newContext({
  viewport: { width: W, height: H },
  deviceScaleFactor: S,
});
await context.addInitScript((w) => {
  window.__gpuWindow = w;
}, GPU_WINDOW);
await context.addInitScript(frameRecorder);
const errors = [];
const result = { base, W, H, S, quality: QUALITY };
/**
 * The drawings counted on a page: drawn = on the GPU + waiting for upload +
 * thrown away by a clear (+ refused or unwanted, which `strict` forbids).
 */
const tallies = [];
/** The step the script is in and what it is doing there, for a failure's message. */
let where = "the start";
let doing = "";
/** The page the script last opened (asked what it still answers when a step hangs). */
let current = null;
let finishing = false;
const finish = async (code) => {
  // Once only: a step stopped by its limit may still be running behind.
  if (finishing) return new Promise(() => {});
  finishing = true;
  result.tallies = tallies;
  await writeFile(out, JSON.stringify(result, null, 1));
  if (errors.length)
    console.log(
      `page errors:\n  ${[...new Set(errors)].slice(0, 10).join("\n  ")}`,
    );
  // A browser whose page hangs may not close either: five seconds, no more.
  await Promise.race([
    browser.close().catch(() => {}),
    new Promise((r) => setTimeout(r, 5000)),
  ]);
  process.exit(code);
};
const HUNG = Symbol("hung");
/** A step that did not end in its time: say where, write what there is, stop. */
const hung = async (name, seconds) => {
  console.log(
    `\nFAILED at ${name}: the step did not end in ${seconds.toFixed(0)} s (its limit) and was stopped; it was ${doing || "at its start"}`,
  );
  // What the page says, if it still answers (three seconds for it).
  const state = await Promise.race([
    current && !current.isClosed()
      ? current
          .evaluate(() => {
            const s = window.__pass?.sprites;
            return {
              ready: window.__pass?.ready ?? false,
              p: window.__pass?.progress?.(),
              scrollY: window.scrollY,
              hidden: document.hidden,
              lenisStopped: window.__lenis?.isStopped,
              recording: window.__frames?.on,
              sprites: s
                ? {
                    queued: s.queued,
                    inFlight: s.inFlight,
                    pending: s.pending,
                    drawn: s.drawn,
                    uploads: s.uploads,
                  }
                : null,
            };
          })
          .catch((e) => `its answer failed: ${e.message}`)
      : "no page open",
    new Promise((r) => setTimeout(() => r("the page does not answer"), 3000)),
  ]);
  console.log(`  the page: ${JSON.stringify(state)}`);
  result.hung = { step: name, limitSeconds: seconds, doing, page: state };
  await finish(1);
};
/**
 * Runs one step within its limit (seconds, times LIMITS). A step that does
 * not end, or throws, stops the script with an error naming it.
 */
async function step(name, seconds, fn) {
  where = name;
  doing = "";
  const limit = seconds * LIMITS;
  let timer;
  const late = new Promise((resolve) => {
    timer = setTimeout(() => resolve(HUNG), limit * 1000);
  });
  let r;
  try {
    r = await Promise.race([fn(), late]);
  } catch (e) {
    clearTimeout(timer);
    if (finishing) return new Promise(() => {});
    console.log(
      `\nFAILED at ${name}${doing ? ` (${doing})` : ""}: ${e?.message ?? e}`,
    );
    result.failed = { step: name, doing, error: String(e?.message ?? e) };
    await finish(1);
  }
  clearTimeout(timer);
  if (r === HUNG) await hung(name, limit);
  return r;
}
const whole = setTimeout(
  () => hung("the whole run", TOTAL_LIMIT),
  1000 * TOTAL_LIMIT,
);
whole.unref();

async function open(extra = "") {
  return step(
    `opening the page${extra ? ` with ${extra}` : ""}`,
    OPEN_LIMIT,
    async () => {
      const page = await context.newPage();
      current = page;
      page.on("pageerror", (e) => errors.push(e.message));
      // A crashed page answers nothing more (a wheel sent to it would wait
      // for ever): stop at once, and say where.
      page.on("crash", async () => {
        errors.push("the page crashed");
        console.log(
          `\nFAILED at ${where}: the page crashed${doing ? ` (${doing})` : ""}`,
        );
        result.failed = { step: where, doing, error: "the page crashed" };
        await finish(1);
      });
      page.on("console", (m) => {
        if (m.type() === "error") errors.push(m.text());
      });
      doing = "loading the page";
      await page.goto(
        `${base}${PAGE}?${LADDER ? "" : `quality=${QUALITY}`}${process.env.EXTRA ?? ""}${extra}`,
      );
      doing = "waiting for the lab to be ready (window.__pass.ready)";
      await page.waitForFunction(() => window.__pass?.ready === true, null, {
        timeout: 240_000,
      });
      await page.waitForTimeout(1500);
      return page;
    },
  );
}
const page = await open();
const renderer = await step("reading the renderer", 30, () =>
  page.evaluate(() => {
    const gl = document
      .querySelector("[data-layer=chart] canvas")
      ?.getContext("webgl2");
    const ext = gl?.getExtension("WEBGL_debug_renderer_info");
    return ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : "?";
  }),
);
// The build the page is of, read as served.mjs reads it, so the numbers
// carry their build themselves (review 2.6).
const buildId = await step("reading the build's id", 30, async () => {
  const html = await (await fetch(`${base}/`)).text();
  return html.match(/\\?"b\\?":\\?"([A-Za-z0-9_-]{6,64})\\?"/)?.[1] ?? "?";
});
console.log(
  `build ${buildId} at ${base}; renderer: ${renderer}; ${W}x${H} at ${S}, quality ${QUALITY}; headless Chromium: a late frame is a tick over ${LATE_MS} ms after the last by the page's own clock, not by a screen's refresh`,
);
result.renderer = renderer;
result.buildId = buildId;
const tally = async (p, at, strict = true) => {
  const s = await p.evaluate(() =>
    window.__pass.sprites ? { ...window.__pass.sprites } : null,
  );
  // Every step measures scene 3's drawings: a page without their layer (on
  // the site, scene 3's layers not made) has measured none (stage A's
  // review, 5.1: such a step went on and "passed").
  if (!s) {
    console.log(
      `\nFAILED at ${at}: the page has no drawings' layer (window.__pass.sprites is null): the step measured scene 3 without its drawings`,
    );
    await finish(1);
  }
  // With ALLOW_NO_CELL a drawing refused for want of a cell (the atlas full
  // for its size: a screen larger than it was sized for) is counted and
  // recorded, not a failure.
  const kept =
    s.uploads + s.pending + s.discarded + (ALLOW_NO_CELL ? s.noCell : 0);
  // (planDropped: drawn for the plan alone and dropped for want of room,
  // from session 60: not a refusal of the frame's.)
  const dropped =
    s.overCell +
    (ALLOW_NO_CELL ? 0 : s.noCell) +
    s.stale +
    (s.planDropped ?? 0);
  const t = {
    where: at,
    drawn: s.drawn,
    uploads: s.uploads,
    pending: s.pending,
    discarded: s.discarded,
    painterErrors: s.painterErrors,
    overCell: s.overCell,
    noCell: s.noCell,
    stale: s.stale,
    failed: s.failed,
    refused: s.refused,
    shownLost: s.shownLost,
    unaccounted: s.drawn - kept - dropped,
  };
  tallies.push(t);
  // (Strict: everything drawn is on the GPU, waiting or cleared, but what
  // the plan alone wanted and dropped for want of room, accounted above:
  // session 60's run at 2560x1440 stopped on one such drawing.)
  const bad =
    t.unaccounted !== 0 ||
    (strict &&
      (s.drawn !== kept + (s.planDropped ?? 0) ||
        s.painterErrors > 0 ||
        s.failed > 0));
  if (s.noLook > 0) {
    console.log(
      `\nFAILED at ${at}: ${s.noLook} of the ${s.ships} ships have no look in the roster (their ids do not name one): they would stay glyphs for ever`,
    );
    await finish(1);
  }
  if (strict && s.shownLost > 0) {
    console.log(
      `\nFAILED at ${at}: ${s.shownLost} times a ship's quad meant to show a drawing whose cell had been given up (a drawing on screen was evicted)`,
    );
    await finish(1);
  }
  if (bad) {
    console.log(
      `\nFAILED at ${at}: drawn ${s.drawn} is not uploads ${s.uploads} + waiting ${s.pending} + cleared ${s.discarded} = ${kept}; the painter's errors ${s.painterErrors} (workers' failures ${s.failed}), over their cell ${s.overCell}, no cell ${s.noCell}, landed unwanted ${s.stale}, unaccounted ${t.unaccounted}; keys refused now ${s.refused}`,
    );
    await finish(1);
  }
  return t;
};
/** In the page: ends the frames' record (`__frames`) and gives it back, with the long tasks in its time. */
async function stopFrames() {
  const rec = window.__frames;
  rec.stop();
  for (let i = 0; i < 60 && rec.pending.length; i++)
    await new Promise((r) => requestAnimationFrame(r));
  const within = (e) => e.start >= rec.t0 && e.start <= rec.t1;
  return {
    // (With each frame's time and the page's scroll then: `screenAtOf`.)
    frames: rec.frames.map((f) => [
      f.dt,
      f.cpu,
      f.gpu,
      f.start,
      f.y,
      f.win,
      f.q,
    ]),
    longTasks: rec.longTasks.filter(within),
    loafs: rec.loafs.filter(within),
  };
}
/** A record's frames in numbers: the intervals, the main thread, the chart's GPU, the long tasks. */
const frameStats = (run) => {
  const dt = run.frames.map((f) => f[0]).filter(Number.isFinite);
  const cpu = run.frames.map((f) => f[1]).filter(Number.isFinite);
  const of = (w) =>
    run.frames
      .filter((f) => (f[5] ?? 0) === w)
      .map((f) => f[2])
      .filter(Number.isFinite);
  // The columns are the main window's; with "both", the other window's
  // frames are reported apart (`gpuDraw`).
  const g = of(MAIN_WINDOW);
  const gd = GPU_WINDOW === "both" ? of(1) : [];
  // How many of the main window's frames the GPU timer answered for: a
  // disjoint flag throws a frame's answer away (stage A's review, 5.3).
  const gpuOf = run.frames.filter((f) => (f[5] ?? 0) === MAIN_WINDOW).length;
  return {
    gpuWindow: GPU_WINDOW,
    gpuTimed: g.length,
    gpuOf,
    gpuDraw: gd.length
      ? {
          frames: gd.length,
          median: quantile(gd, 0.5),
          p95: quantile(gd, 0.95),
          max: Math.max(...gd),
        }
      : null,
    frames: run.frames.length,
    intervalMedian: quantile(dt, 0.5),
    intervalP95: quantile(dt, 0.95),
    intervalMax: Math.max(...dt),
    late: dt.filter((v) => v > LATE_MS).length,
    mainMedian: quantile(cpu, 0.5),
    mainP95: quantile(cpu, 0.95),
    mainMax: Math.max(...cpu),
    gpuMedian: quantile(g, 0.5),
    gpuP95: quantile(g, 0.95),
    gpuMax: g.length ? Math.max(...g) : Number.NaN,
    longTasks: run.longTasks.length,
    longest: run.longTasks.length
      ? Math.max(...run.longTasks.map((t) => t.duration))
      : 0,
    loafWorst: run.loafs.length
      ? Math.max(...run.loafs.map((t) => t.blocking))
      : 0,
  };
};
const settle = async (p) => {
  let calm = 0;
  for (let k = 0; k < 600 && calm < 15; k++) {
    await p.waitForTimeout(50);
    const s = await p.evaluate(() => window.__pass.sprites);
    calm = s && s.queued === 0 && s.inFlight === 0 ? calm + 1 : 0;
  }
};
/** On the site: into scene 3 at p (its screens over 18), its layers made and drawing (an error, which stops the step, if not in 60 s). */
const into = async (pg, p) => {
  doing = `jumping into scene 3 at p ${p.toFixed(3)} and waiting for its layers`;
  await pg.evaluate((q) => window.__pass.jump(q), p);
  await pg.waitForFunction(
    () => {
      const st = window.__fleets?.state();
      return Boolean(st?.made && st.active);
    },
    null,
    { timeout: 60_000 },
  );
};
/** The GPU timer's answers (5.3): under this share of a pass's frames timed, its GPU numbers stand on a part of it chosen by the timer, not the pass. */
const GPU_TIMED_LEAST = 0.9;
const gpuShort = (stats, timer) =>
  timer && stats.gpuOf > 0 && stats.gpuTimed < GPU_TIMED_LEAST * stats.gpuOf;

if (MODES.has("bench")) {
  console.log(
    "\nbench: the chart's own frames (benchFrames), ms\n    p  warm: GPU med  p95  max | CPU med  p95  max || cold: GPU p95  max | CPU p95  max | drawn uploads || A/B sprites: GPU p95 with/without",
  );
  result.bench = [];
  for (const p of POINTS) {
    await step(`bench p ${p}`, POINT_LIMIT, async () => {
      doing = "timing the warm frames";
      const warm = await page.evaluate(
        ([q, k]) => window.__pass.bench(k, q, undefined, false),
        [p, 60 + SKIP],
      );
      doing = "timing the frames with and without the drawings' layer";
      const ab = await page.evaluate(
        ([q, k]) => window.__pass.bench(k, q, "ship-sprites", false),
        [p, 120 + SKIP],
      );
      const s0 = await page.evaluate(() => ({ ...window.__pass.sprites }));
      doing = "timing the cold frames";
      const cold = await page.evaluate(
        (q) => window.__pass.bench(90, q, undefined, true),
        p,
      );
      const s1 = await page.evaluate(() => ({ ...window.__pass.sprites }));
      doing = "counting the drawings";
      await tally(page, `bench p ${p}`);
      const g = warm.gpu.slice(SKIP);
      const c = warm.cpu.slice(SKIP);
      const abWith = ab.gpu.slice(SKIP).filter((_, i) => (i + SKIP) % 2 === 0);
      const abWithout = ab.gpu
        .slice(SKIP)
        .filter((_, i) => (i + SKIP) % 2 === 1);
      const row = {
        p,
        warm: {
          gpuMedian: quantile(g, 0.5),
          gpuP95: quantile(g, 0.95),
          gpuMax: Math.max(...g),
          cpuMedian: quantile(c, 0.5),
          cpuP95: quantile(c, 0.95),
          cpuMax: Math.max(...c),
        },
        cold: {
          gpuP95: quantile(cold.gpu, 0.95),
          gpuMax: Math.max(...cold.gpu),
          cpuP95: quantile(cold.cpu, 0.95),
          cpuMax: Math.max(...cold.cpu),
          drawn: s1.drawn - s0.drawn,
          uploads: s1.uploads - s0.uploads,
          maxUploadMs: s1.maxUploadMs,
        },
        ab: {
          withP95: quantile(abWith, 0.95),
          withoutP95: quantile(abWithout, 0.95),
        },
        disjoint: warm.disjoint + cold.disjoint,
      };
      result.bench.push(row);
      console.log(
        `${p.toFixed(2).padStart(5)}  ${f2(row.warm.gpuMedian).padStart(6)} ${f2(row.warm.gpuP95).padStart(5)} ${f2(row.warm.gpuMax).padStart(5)} | ${f2(row.warm.cpuMedian).padStart(5)} ${f2(row.warm.cpuP95).padStart(5)} ${f2(row.warm.cpuMax).padStart(5)} || ${f2(row.cold.gpuP95).padStart(5)} ${f2(row.cold.gpuMax).padStart(5)} | ${f2(row.cold.cpuP95).padStart(5)} ${f2(row.cold.cpuMax).padStart(5)} | ${String(row.cold.drawn).padStart(4)} ${String(row.cold.uploads).padStart(4)} || ${f2(row.ab.withP95)} / ${f2(row.ab.withoutP95)}`,
      );
    });
  }
  await step("bench, the drawings settling after it", 60, () => settle(page));
}

if (MODES.has("prep")) {
  console.log(
    "\nprep: from nothing, until the frame's drawings are all ready and shown",
  );
  result.prep = [];
  for (const p of POINTS) {
    await step(`prep p ${p}`, POINT_LIMIT, async () => {
      doing = "preparing the frame's drawings from nothing";
      const r = await page.evaluate((q) => window.__pass.prep(q), p);
      result.prep.push({ p, ...r });
      console.log(
        `${p.toFixed(2).padStart(5)}: ${r.ms.toFixed(0)} ms, ${r.frames} frames (worst ${r.worstFrameMs.toFixed(1)} ms), ${r.drawn} drawings; cells ${r.cells.join("/")}`,
      );
      doing = "counting the drawings";
      await tally(page, `prep p ${p}`);
    });
  }
}

// The ships' paths by the frames of a pass (the lab's morning, where the
// scroll is the story's clock: EXTRA="&morning=low" or "top"): each ship's
// place and heading at each frame's clock, from the paths' own knots eased
// as the site eases them, and their second differences from frame to
// frame: by how much a ship's step over the sea changes in a frame (m, and
// in hull lengths of 60 m), and her turn (degrees). A path with a jerk in
// it would show a frame far over the others'; a smooth one gives the
// scroll's own changes of speed.
const MORNING = (process.env.EXTRA ?? "").includes("morning=");
const RUNS = Object.entries(MOVES).map(([id, run]) => ({
  id,
  x: run[0].split(" ").map(Number),
  y: run[1].split(" ").map(Number),
  h: run[2].split(" ").map(Number),
}));
function eased(a, u) {
  const n = a.length;
  const i = Math.min(n - 2, Math.max(0, Math.floor(u)));
  const f = u - i;
  const p1 = a[i];
  const p2 = a[i + 1];
  const p0 = i > 0 ? a[i - 1] : 2 * p1 - p2;
  const p3 = i + 2 < n ? a[i + 2] : 2 * p2 - p1;
  return (
    0.5 *
    (2 * p1 +
      (-p0 + p2) * f +
      (2 * p0 - 5 * p1 + 4 * p2 - p3) * f * f +
      (-p0 + 3 * p1 - 3 * p2 + p3) * f * f * f)
  );
}
function pathJerks(rec) {
  const { frames, stride, data } = rec;
  const us = Float64Array.from({ length: frames }, (_, k) => {
    const p = Math.min(1, Math.max(0, data[k * stride + 1]));
    return (p * (MOVES_TO - MOVES_FROM) * 60) / MOVES_STEP;
  });
  // Ten-thousandths of a nautical mile to metres.
  const M = 0.1852;
  // A run's slope at a knot's place (per knot).
  const slope = (a, u) => (eased(a, u + 0.01) - eased(a, u - 0.01)) / 0.02;
  const worst = {
    // The whole change of a ship's step in a frame: the scroll's own
    // changes of speed (the wheel's turns, its start and its end) and the
    // path's bend together.
    move: 0,
    moveShip: "",
    step: 0,
    turn: 0,
    turnShip: "",
    spin: 0,
    // The path's own share: what is left once the scroll's change of speed
    // along the path is taken out (a straight path at an even speed has
    // none, however the wheel turns).
    ownMove: 0,
    ownMoveShip: "",
    ownTurn: 0,
    ownTurnShip: "",
  };
  for (const r of RUNS) {
    for (let k = 2; k < frames; k++) {
      const u0 = us[k - 2];
      const u1 = us[k - 1];
      const u2 = us[k];
      const ddu = u2 - 2 * u1 + u0;
      const x = [eased(r.x, u0), eased(r.x, u1), eased(r.x, u2)];
      const y = [eased(r.y, u0), eased(r.y, u1), eased(r.y, u2)];
      const h = [eased(r.h, u0), eased(r.h, u1), eased(r.h, u2)];
      const ddx = x[2] - 2 * x[1] + x[0];
      const ddy = y[2] - 2 * y[1] + y[0];
      const ddh = h[2] - 2 * h[1] + h[0];
      const move = Math.hypot(ddx, ddy) * M;
      const turn = Math.abs(ddh) / 10;
      const ownMove =
        Math.hypot(ddx - slope(r.x, u1) * ddu, ddy - slope(r.y, u1) * ddu) * M;
      const ownTurn = Math.abs(ddh - slope(r.h, u1) * ddu) / 10;
      if (move > worst.move) {
        worst.move = move;
        worst.moveShip = r.id;
      }
      if (turn > worst.turn) {
        worst.turn = turn;
        worst.turnShip = r.id;
      }
      if (ownMove > worst.ownMove) {
        worst.ownMove = ownMove;
        worst.ownMoveShip = r.id;
      }
      if (ownTurn > worst.ownTurn) {
        worst.ownTurn = ownTurn;
        worst.ownTurnShip = r.id;
      }
      worst.step = Math.max(
        worst.step,
        Math.hypot(x[2] - x[1], y[2] - y[1]) * M,
      );
      worst.spin = Math.max(worst.spin, Math.abs(h[2] - h[1]) / 10);
    }
  }
  return worst;
}

/**
 * The scene's screen at a time of the page's clock, by the page's own
 * frames and their scroll (`stopFrames`): for saying where in the scroll a
 * frame of the ships' record was drawn (`y00`: the scroll of screen 0).
 */
const screenAtOf = (run, y00, vh) => {
  const fs = run.frames;
  return (t) => {
    if (!fs.length) return Number.NaN;
    let lo = 0;
    let hi = fs.length - 1;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (fs[mid][3] < t) lo = mid + 1;
      else hi = mid;
    }
    return (fs[lo][4] - y00) / vh;
  };
};

/**
 * `at`: the ships' ids and the screen of a frame's time (`screenAtOf`), so
 * the large ships shown as their glyphs and the jerks of size are named by
 * ship and by screen (session 58 had their counts and not where).
 */
function analyse(rec, dpr, at0 = null) {
  const { frames, stride, head, ship, data } = rec;
  const screenOf = (k) => (at0 ? at0.screenAt(data[k * stride]) : Number.NaN);
  const idOf = (i) => at0?.ids[i] ?? String(i);
  if (ship < 11)
    throw new Error(
      "the lab's record has no column for what is really drawn (an older build?)",
    );
  const n = (stride - head) / ship;
  const at = (k, i, f) => data[k * stride + head + i * ship + f];
  let vanished = 0;
  let yields = 0;
  let handIn = 0;
  let handOut = 0;
  let jerks = 0;
  let sizeJerks = 0;
  // The jerks of size by the frames' own clock (`EVEN_MS`): those at an
  // uneven pair of intervals, those within `RUNG_MS` of a step of the
  // quality ladder, the count reckoned by the clock, and the frames off the
  // even beat; and where the jerks fall, by half a screen.
  const tOf = (k) => data[k * stride];
  let sizeJerksUneven = 0;
  let sizeJerksAtRung = 0;
  let sizeJerksByClock = 0;
  let maxSizeByClock = 0;
  let unevenFrames = 0;
  for (let k = 1; k < frames; k++)
    if (Math.abs(tOf(k) - tOf(k - 1) - EVEN_MS) > UNEVEN_MS) unevenFrames++;
  const jerkScreens = new Map();
  let maxMove = 0;
  let maxSize = 0;
  // How far a drawing wholly in is drawn under her own size once she is
  // well past the handover (her own truck over NEAR_PX device px): the
  // growth's lag behind a fast eye. The least share, and the frames under 0.9.
  let nearLeast = 1;
  let nearUnder = 0;
  let nearFrames = 0;
  const sizeSteps = [];
  const sizeTop = [];
  const examples = [];
  // The ship-frames where her drawing was drawn less than the layer meant
  // (a quad without its drawings: a cell given up, a quad not written).
  let underDrawn = 0;
  // How the workers keep up (the lab's record from A3 part 3 on: the
  // drawings asked for and not yet begun, and those with the workers, each
  // frame): the most waiting at once, the frames with any, and the longest
  // run of frames with any; and the ships large enough for a drawing (her
  // own truck 40 device px or more, in the frame) that show as their glyph
  // alone meanwhile, in ship-frames, and the longest any one ship did.
  const queue = { most: 0, frames: 0, longest: 0, known: head >= 6 };
  if (queue.known) {
    let run = 0;
    for (let k = 0; k < frames; k++) {
      const q = data[k * stride + 4] + data[k * stride + 5];
      queue.most = Math.max(queue.most, q);
      if (q > 0) {
        queue.frames++;
        run++;
        queue.longest = Math.max(queue.longest, run);
      } else run = 0;
    }
  }
  const asGlyph = { shipFrames: 0, longest: 0, large: 0 };
  // The same by ship (her frames as a glyph, her longest run, the screens
  // between which, her truck then) and by half a screen of the scroll.
  const glyphShips = [];
  const glyphScreens = new Map();
  for (let i = 0; i < n; i++) {
    let run = 0;
    const own = {
      ship: idOf(i),
      frames: 0,
      large: 0,
      longest: 0,
      from: Number.POSITIVE_INFINITY,
      to: Number.NEGATIVE_INFINITY,
      truckLeast: Number.POSITIVE_INFINITY,
      truckMost: 0,
    };
    for (let k = 0; k < frames; k++) {
      if (!at(k, i, 8) || at(k, i, 7) < 40) {
        run = 0;
        continue;
      }
      asGlyph.large++;
      own.large++;
      const screen = screenOf(k);
      const bin = Math.floor(screen * 2) / 2;
      const b = glyphScreens.get(bin) ?? [0, 0];
      glyphScreens.set(bin, b);
      b[0]++;
      if (at(k, i, 10) < 0.5) {
        asGlyph.shipFrames++;
        run++;
        asGlyph.longest = Math.max(asGlyph.longest, run);
        b[1]++;
        own.frames++;
        own.longest = Math.max(own.longest, run);
        own.from = Math.min(own.from, screen);
        own.to = Math.max(own.to, screen);
        own.truckLeast = Math.min(own.truckLeast, at(k, i, 7));
        own.truckMost = Math.max(own.truckMost, at(k, i, 7));
      } else run = 0;
    }
    if (own.frames) glyphShips.push(own);
  }
  glyphShips.sort((a, b) => b.frames - a.frames);
  asGlyph.ships = glyphShips;
  asGlyph.screens = [...glyphScreens.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([screen, [large, glyph]]) => ({ screen, large, glyph }));
  for (let i = 0; i < n; i++) {
    for (let k = 1; k < frames; k++) {
      const inF = at(k, i, 8);
      const g = at(k, i, 0);
      const d = at(k, i, 1);
      const lay = at(k, i, 9);
      // What is on screen is what her quads really carried (review 2.1:
      // `d` is only what the layer meant to show).
      const dn = at(k, i, 10);
      const pres = 1 - (1 - g) * (1 - dn);
      const gp = at(k - 1, i, 0);
      const dp = at(k - 1, i, 1);
      const presPrev = 1 - (1 - gp) * (1 - at(k - 1, i, 10));
      if (dp < 0.5 && d >= 0.5) handIn++;
      if (dp >= 0.5 && d < 0.5) handOut++;
      if (d - dn > 0.01) underDrawn++;
      // Vanished: in the frame, her glyph laid out to show, and neither it
      // nor her drawing, as drawn, at half. A fade the layout began (her
      // glyph laid out of sight: scene 2's rule for a crowd) is counted
      // apart.
      if (inF && lay >= 0.5 && pres < 0.5) {
        vanished++;
        if (examples.length < 12)
          examples.push({ frame: k, ship: i, g, d, drawn: dn, lay, presPrev });
      } else if (inF && lay < 0.5 && pres < 0.5 && presPrev >= 0.5) yields++;
      if (inF && d >= 0.999 && at(k, i, 7) >= NEAR_PX) {
        const share = at(k, i, 4) / at(k, i, 7);
        nearFrames++;
        if (share < 0.9) nearUnder++;
        nearLeast = Math.min(nearLeast, share);
      }
      if (
        k + 1 < frames &&
        inF &&
        d >= 0.5 &&
        dp >= 0.5 &&
        at(k + 1, i, 1) >= 0.5
      ) {
        const h = Math.max(1, at(k, i, 4));
        const ox = (j) => at(j, i, 2) - at(j, i, 5);
        const oy = (j) => at(j, i, 3) - at(j, i, 6);
        const ddx = ox(k + 1) - 2 * ox(k) + ox(k - 1);
        const ddy = oy(k + 1) - 2 * oy(k) + oy(k - 1);
        const move = Math.hypot(ddx, ddy) / h;
        const r = (j) =>
          Math.log(Math.max(1, at(j, i, 4)) / Math.max(1, at(j, i, 7)));
        const size = Math.abs(r(k + 1) - 2 * r(k) + r(k - 1));
        maxMove = Math.max(maxMove, move);
        maxSize = Math.max(maxSize, size);
        if (move > JERK_PLACE) jerks++;
        if (size > JERK_SIZE) sizeJerks++;
        const dtA = tOf(k) - tOf(k - 1);
        const dtB = tOf(k + 1) - tOf(k);
        const byClock =
          dtA > 0.5 && dtB > 0.5
            ? Math.abs((r(k + 1) - r(k)) / dtB - (r(k) - r(k - 1)) / dtA) *
              EVEN_MS
            : Number.NaN;
        if (byClock > JERK_SIZE) sizeJerksByClock++;
        if (byClock > maxSizeByClock) maxSizeByClock = byClock;
        if (size > JERK_SIZE) {
          if (Math.abs(dtB - dtA) > UNEVEN_MS) sizeJerksUneven++;
          if (at0?.rungs?.some((c) => Math.abs(c.t - tOf(k)) <= RUNG_MS))
            sizeJerksAtRung++;
          const bin = Math.floor(screenOf(k) * 2) / 2;
          jerkScreens.set(bin, (jerkScreens.get(bin) ?? 0) + 1);
        }
        // The size's jerks themselves, for mending them, and the three
        // largest steps whether jerks or not: her drawn truck and her own
        // (device px), the step in px, the ratio's logarithm over the three
        // frames, her glyph's opacity shown and laid out.
        const over = size > JERK_SIZE;
        if (over || sizeTop.length < 3 || size > sizeTop[2].size) {
          const step = {
            frame: k,
            ship: i,
            id: idOf(i),
            screen: Number(screenOf(k).toFixed(3)),
            size: Number(size.toFixed(3)),
            truck: Math.round(h),
            own: Math.round(at(k, i, 7)),
            px: Number((size * h).toFixed(1)),
            // The two intervals about the frame by the record's own clock,
            // ms, and the step reckoned by the clock.
            dt: [Number(dtA.toFixed(1)), Number(dtB.toFixed(1))],
            byClock: Number.isFinite(byClock)
              ? Number(byClock.toFixed(3))
              : null,
            r: [r(k - 1), r(k), r(k + 1)].map((v) => Number(v.toFixed(3))),
            glyph: [at(k - 1, i, 0), at(k, i, 0), at(k + 1, i, 0)].map((v) =>
              Number(v.toFixed(2)),
            ),
            lay: [at(k - 1, i, 9), at(k, i, 9), at(k + 1, i, 9)].map((v) =>
              Number(v.toFixed(2)),
            ),
            // Six frames each side: her own truck, her drawn one, her
            // drawing's and her glyph's opacity.
            around: Array.from({ length: 13 }, (_, j) => k - 6 + j)
              .filter((j) => j >= 0 && j < frames)
              .map((j) => [
                Number(at(j, i, 7).toFixed(1)),
                Number(at(j, i, 4).toFixed(1)),
                Number(at(j, i, 1).toFixed(2)),
                Number(at(j, i, 0).toFixed(2)),
              ]),
          };
          if (over) sizeSteps.push(step);
          sizeTop.push(step);
          sizeTop.sort((a, b) => b.size - a.size);
          if (sizeTop.length > 3) sizeTop.length = 3;
        }
      }
    }
  }
  void dpr;
  return {
    frames,
    queue,
    asGlyph,
    vanished,
    underDrawn,
    yields,
    handIn,
    handOut,
    jerks,
    sizeJerks,
    sizeJerksUneven,
    sizeJerksAtRung,
    sizeJerksByClock,
    maxSizeByClock,
    unevenFrames,
    sizeJerkScreens: [...jerkScreens.entries()].sort((a, b) => a[0] - b[0]),
    maxMove,
    maxSize,
    nearLeast,
    nearUnder,
    nearFrames,
    maxSizePx: sizeSteps.reduce((m, s) => Math.max(m, s.px), 0),
    sizeSteps: sizeSteps.sort((a, b) => b.size - a.size).slice(0, 12),
    sizeTop,
    examples,
  };
}

if (MODES.has("scroll")) {
  result.scroll = [];
  const { vh, dpr, y0, y1, from, to } = await step(
    "scroll, the flight's ends",
    30,
    async () => {
      const from = Number(process.env.FROM ?? 0.04);
      const to = Number(process.env.TO ?? 0.98);
      return {
        from,
        to,
        vh: await page.evaluate(() => window.innerHeight),
        dpr: await page.evaluate(() => window.devicePixelRatio),
        y0: await page.evaluate((q) => window.__pass.scrollFor(q), from),
        y1: await page.evaluate((q) => window.__pass.scrollFor(q), to),
      };
    },
  );
  // For naming ships and screens in the pass's findings (the site's hooks
  // have the ids; the lab's record is named by index).
  const shipIds = await page.evaluate(() => window.__pass.ids ?? []);
  const y00 = await page.evaluate(() => window.__pass.scrollFor(0));
  console.log(
    `\nscroll: the wheel through Lenis from p ${from} to ${to} (${((y1 - y0) / vh).toFixed(2)} screens) and back`,
  );
  console.log(
    `  speed dir | frames | interval med  p95  max late | main med  p95  max | GPU med  p95  max | long tasks, longest | LoAF worst || vanished by what is drawn (ship-frames drawn under what the layer meant), yields, handovers in/out, jerks of place (over ${JERK_PLACE} of her height) / of size (over ${JERK_SIZE}) (the largest of each; the largest size jerk in device px)`,
  );
  for (const speed of SPEEDS) {
    for (const [dir, a, b] of [
      ["fwd", y0, y1],
      ["back", y1, y0],
    ]) {
      // DIRS ("fwd,back"): the ways of each speed's pass.
      if (!DIRS.includes(dir)) continue;
      const total = Math.abs(b - a);
      // The pass's own time, the waits around it (35 s at most) and a margin.
      await step(`scroll ${speed} ${dir}`, total / speed + 120, async () => {
        doing = "moving the page to the pass's start";
        await page.evaluate((y) => {
          if (window.__lenis)
            window.__lenis.scrollTo(y, { immediate: true, force: true });
          else window.scrollTo(0, y);
        }, a);
        await page.waitForTimeout(2500);
        // On the site the drawings' layer is made as the reader nears scene
        // 3, and its atlas written in idle time: the pass begins once that
        // is done, as a reader's does who came through scene 2 (a page that
        // lands in the scene writes the atlas in its first frames instead).
        doing = "waiting for scene 3's layers to be made";
        // (Not past silently: a pass without the layers measures scene 3
        // without its drawings; stage A's review, 5.1.)
        const made = await page
          .waitForFunction(
            () => !window.__fleets || window.__fleets.state().made,
            null,
            { timeout: 60_000 },
          )
          .then(
            () => true,
            () => false,
          );
        if (!made) {
          console.log(
            `\nFAILED at scroll ${speed} ${dir}: scene 3's layers were not made in 60 s: the pass would measure the scene without its drawings`,
          );
          await finish(1);
        }
        // HIDE (session 81, an A/B of stage B's layers; a comma list): the
        // ships' names ("names"), the plan's names ("plan-names") or its ink
        // ("plan-ink") out of the frame for the pass. A build without the
        // hook (main's) is left as it is.
        if (process.env.HIDE)
          await page.evaluate((list) => {
            const f = window.__fleets;
            if (list.includes("names")) f?.hideShipNames?.(true);
            if (list.includes("plan-names")) f?.hidePlanNames?.(true);
            if (list.includes("plan-ink")) f?.hidePlanInk?.(true);
          }, process.env.HIDE.split(","));
        doing = "waiting for the drawings to settle at the pass's start";
        await settle(page);
        await page.mouse.move(W / 2, H / 2);
        doing = "starting the recordings";
        // The layer's counters run from the page's load: this pass's own
        // are what they gained in it (review 2.6).
        const sp0 = await page.evaluate(() => ({
          ...(window.__pass.sprites ?? {}),
        }));
        await page.evaluate(() => window.__pass.record(true, 9000));
        const gpu = await page.evaluate(() => window.__frames.start());
        const sign = Math.sign(b - a);
        // By the clock, not by the step: each wheel turn sends what the
        // reader's speed has covered since the last (a fixed step every 50 ms
        // fell behind by the round trips: 180 and 470 px/s, not 300 and 800).
        let sent = 0;
        const t0 = Date.now();
        while (sent < total - 0.5) {
          doing = `turning the wheel (${sent.toFixed(0)} of ${total.toFixed(0)} px sent)`;
          await page.waitForTimeout(16);
          const due = Math.min(total, (speed * (Date.now() - t0)) / 1000);
          const d = due - sent;
          // (The last turn sends what is left, were it under a pixel: left
          // unsent, a remainder between half a pixel and one kept this loop
          // turning for ever: session 52's run that did not end.)
          if (d < 1 && due < total) continue;
          await page.mouse.wheel(0, sign * d * dpr);
          sent += d;
        }
        const secs = (Date.now() - t0) / 1000;
        doing = "waiting for the page to come to rest";
        const yEnd = await page.evaluate(() => window.scrollY);
        await page.waitForTimeout(1500);
        const yRest = await page.evaluate(() => window.scrollY);
        doing = "reading the page's frames";
        const run = await page.evaluate(stopFrames);
        doing = "reading the ships' record";
        const ships = await page.evaluate(() => window.__pass.record(false));
        const sp = await page.evaluate(() => ({
          drawn: 0,
          workMs: 0,
          uploads: 0,
          uploadMs: 0,
          maxUploadMs: 0,
          evicted: 0,
          ...(window.__pass.sprites ?? {}),
        }));
        doing = "reckoning the pass";
        // The steps of the chart's quality ladder in the pass (the page's
        // frames carry the rung the chart's last frame drew at).
        const rungs = [];
        for (let i = 1; i < run.frames.length; i++) {
          const q0 = run.frames[i - 1][6];
          const q1 = run.frames[i][6];
          if (q0 >= 0 && q1 >= 0 && q0 !== q1)
            rungs.push({
              t: run.frames[i][3],
              screen: screenAtOf(run, y00, vh)(run.frames[i][3]),
              from: q0,
              to: q1,
            });
        }
        const a2 = analyse(ships, dpr, {
          ids: shipIds,
          screenAt: screenAtOf(run, y00, vh),
          rungs,
        });
        const paths = MORNING ? pathJerks(ships) : null;
        const gained = (key) => (sp[key] ?? 0) - (sp0[key] ?? 0);
        const pass = {
          drawn: gained("drawn"),
          workMs: gained("workMs"),
          uploads: gained("uploads"),
          uploadMs: gained("uploadMs"),
          evicted: gained("evicted"),
          noCell: gained("noCell"),
          planDropped: gained("planDropped"),
        };
        const row = {
          speed,
          dir,
          seconds: secs,
          // Asked, and measured: what the page had scrolled when the last
          // turn of the wheel was sent (Lenis's smoothing still behind it),
          // over the time the wheel turned; and where it came to rest.
          pxPerSecondAsked: speed,
          asked: total,
          pxPerSecond: Math.abs(yEnd - a) / secs,
          scrolledAtEnd: Math.abs(yEnd - a),
          scrolledAtRest: Math.abs(yRest - a),
          gpuTimer: gpu,
          ...frameStats(run),
          ships: a2,
          rungs,
          rungAtStart: run.frames[0]?.[6] ?? -1,
          rungAtEnd: run.frames.at(-1)?.[6] ?? -1,
          // The page's ticks off the even beat (the intervals the late
          // frames are counted by).
          unevenTicks: run.frames.filter(
            (f) => Math.abs(f[0] - EVEN_MS) > UNEVEN_MS,
          ).length,
          paths,
          // In this pass, and since the page loaded.
          pass,
          sprites: sp,
        };
        // Each late frame with what the page's layer did in the frames just
        // before it (its record's head: the layer's main-thread ms, its
        // uploads' ms, the drawings waiting and being drawn, the atlas's
        // bytes written, and the other writes: 1 a large drawing's strip, 2
        // its mip levels, 4 its storage, 8 the atlas's priming): whether a
        // late frame falls with a write (the owner's item 2 of session 60).
        row.lateFrames = [];
        {
          const at = screenAtOf(run, y00, vh);
          const { stride, head, data } = ships;
          for (let i = 1; i < run.frames.length; i++) {
            const f = run.frames[i];
            if (!(f[0] > LATE_MS)) continue;
            const from = run.frames[Math.max(0, i - 3)][3] - 1;
            const to = f[3] + 20;
            const near = [];
            for (let k = 0; k < ships.frames; k++) {
              const t = data[k * stride];
              if (t < from || t > to) continue;
              const o = k * stride;
              near.push({
                ms: t - f[3],
                layerMs: data[o + 2],
                uploadMs: data[o + 3],
                queued: data[o + 4],
                inFlight: data[o + 5],
                bytes: head >= 8 ? data[o + 6] : Number.NaN,
                writes: head >= 8 ? data[o + 7] : Number.NaN,
              });
            }
            const prev = run.frames[i - 1];
            row.lateFrames.push({
              screen: at(f[3]),
              dt: f[0],
              mainBefore: prev[1],
              gpuBefore: prev[2],
              near,
            });
          }
        }
        result.scroll.push(row);
        console.log(
          `  ${String(speed).padStart(5)} ${dir.padEnd(4)}| ${String(row.frames).padStart(6)} | ${f2(row.intervalMedian)} ${f2(row.intervalP95)} ${f2(row.intervalMax)} ${String(row.late).padStart(3)} | ${f2(row.mainMedian)} ${f2(row.mainP95)} ${f2(row.mainMax)} | ${f2(row.gpuMedian)} ${f2(row.gpuP95)} ${f2(row.gpuMax)} | ${row.longTasks} ${f2(row.longest)} | ${f2(row.loafWorst)} || ${a2.vanished} (${a2.underDrawn}), ${a2.yields}, ${a2.handIn}/${a2.handOut}, ${a2.jerks}/${a2.sizeJerks} (${a2.maxMove.toFixed(3)}, ${a2.maxSize.toFixed(3)}; ${a2.maxSizePx.toFixed(1)} px), over ${NEAR_PX} px drawn at least ${a2.nearLeast.toFixed(2)} of her own (${a2.nearUnder} of ${a2.nearFrames} ship-frames under 0.9); ${secs.toFixed(1)} s, asked ${speed} px/s, measured ${row.pxPerSecond.toFixed(0)} px/s (${((100 * row.scrolledAtEnd) / total).toFixed(1)} % of ${total.toFixed(0)} px when the last turn was sent, ${((100 * row.scrolledAtRest) / total).toFixed(1)} % at rest); in this pass: drawn ${pass.drawn} (worker mean ${(pass.workMs / Math.max(1, pass.drawn)).toFixed(1)} ms), uploads ${pass.uploads} (mean ${(pass.uploadMs / Math.max(1, pass.uploads)).toFixed(2)} ms; the longest since the page loaded ${sp.maxUploadMs.toFixed(2)} ms), evicted ${pass.evicted}, refused for want of a cell ${pass.noCell}, dropped for the plan for want of room ${pass.planDropped}`,
        );
        for (const l of row.lateFrames)
          console.log(
            `     a late frame: ${l.dt.toFixed(1)} ms at screen ${l.screen.toFixed(2)}, the frame before it main thread ${f2(l.mainBefore)} ms, GPU ${f2(l.gpuBefore)} ms; the layer in the frames about it (ms from the late frame's start: layer ms, upload ms, waiting+drawn, atlas bytes, writes): ${l.near.map((x) => `${x.ms.toFixed(0)}: ${x.layerMs.toFixed(1)}, ${x.uploadMs.toFixed(1)}, ${x.queued}+${x.inFlight}, ${x.bytes}, ${x.writes}`).join("; ")}`,
          );
        console.log(
          `     the jerks of size by the frames' own clock: ${a2.sizeJerksUneven} of ${a2.sizeJerks} at a pair of intervals differing by over ${UNEVEN_MS} ms; reckoned by the clock (the change of the ratio's rate, times one even frame) ${a2.sizeJerksByClock} over ${JERK_SIZE} (the largest ${a2.maxSizeByClock.toFixed(3)}); frames off the even beat by over ${UNEVEN_MS} ms: ${a2.unevenFrames} of ${a2.frames} by the ships' record's clock, ${row.unevenTicks} of ${row.frames} by the page's ticks; the jerks by half a screen: ${a2.sizeJerkScreens.map(([s, c]) => `${s}: ${c}`).join(", ") || "none"}`,
        );
        console.log(
          `     the chart's quality rung: ${row.rungAtStart} at the pass's start, ${row.rungAtEnd} at its end; its steps: ${rungs.map((c) => `${c.from} to ${c.to} at screen ${c.screen.toFixed(2)}`).join(", ") || "none"}; jerks of size within ${RUNG_MS} ms of a step: ${a2.sizeJerksAtRung} of ${a2.sizeJerks}`,
        );
        if (paths)
          console.log(
            `     the paths by these frames: a ship's step over the sea is at most ${paths.step.toFixed(1)} m a frame and changes by at most ${paths.move.toFixed(2)} m in a frame (${paths.moveShip}), of which the path's own bend, the scroll's changes of speed taken out, ${paths.ownMove.toFixed(2)} m (${(paths.ownMove / 60).toFixed(3)} of a hull's length; ${paths.ownMoveShip}); her turn is at most ${paths.spin.toFixed(1)} deg a frame and changes by at most ${paths.turn.toFixed(2)} deg in a frame (${paths.turnShip}), the path's own ${paths.ownTurn.toFixed(2)} deg (${paths.ownTurnShip})`,
          );
        if (MORNING && a2.queue.known)
          console.log(
            `     the workers: ${pass.drawn} drawings asked for and drawn in the pass (${(pass.drawn / secs).toFixed(0)} a second; a drawing ${(pass.workMs / Math.max(1, pass.drawn)).toFixed(1)} ms of a worker); at most ${a2.queue.most} waiting or being drawn at once; some waiting in ${a2.queue.frames} of ${a2.frames} frames, the longest run ${a2.queue.longest} frames (${((a2.queue.longest * 1000) / 60).toFixed(0)} ms); ships large enough for a drawing (40 device px) shown as their glyph alone: ${a2.asGlyph.shipFrames} of ${a2.asGlyph.large} ship-frames, the longest ${a2.asGlyph.longest} frames (${((a2.asGlyph.longest * 1000) / 60).toFixed(0)} ms)`,
          );
        // The atlas's cells by the drawings' size (builds from session 59
        // on): given up and refused in this pass, and the most in use at
        // once since the page loaded.
        if (Array.isArray(sp.cellsMost)) {
          const of = (key) =>
            DRAWN_PX.map((_, k) => (sp[key]?.[k] ?? 0) - (sp0[key]?.[k] ?? 0));
          row.cells = {
            most: sp.cellsMost,
            evicted: of("evictedOf"),
            noCell: of("noCellOf"),
          };
          console.log(
            `     the atlas's cells by size (${DRAWN_PX.join("/")} px): the most in use since the page loaded ${sp.cellsMost.join("/")}; given up in this pass ${row.cells.evicted.join("/")}; refused for want of a cell ${row.cells.noCell.join("/")}`,
          );
        }
        console.log(
          `     the GPU timer answered for ${row.gpuTimed} of ${row.gpuOf} frames${gpu ? "" : " (no timer on this GPU)"}`,
        );
        if (LADDER) {
          // (The drawing buffer's width alone: the chart's context untouched.)
          row.ladderRatio = await page.evaluate(
            () =>
              (document.querySelector("[data-layer=chart] canvas")?.width ??
                Number.NaN) / window.innerWidth,
          );
          console.log(
            `     the quality ladder on: the chart drew at ${row.ladderRatio.toFixed(3)} device px a CSS px at the pass's end (the top rung ${Math.min(S, 1.5)})`,
          );
        }
        if (row.gpuDraw)
          console.log(
            `     the GPU timer's two windows, on alternate frames of this pass: the whole frame's interval (the columns above) median ${f2(row.gpuMedian)}, p95 ${f2(row.gpuP95)}, most ${f2(row.gpuMax)} ms; the frame's own drawing alone median ${f2(row.gpuDraw.median)}, p95 ${f2(row.gpuDraw.p95)}, most ${f2(row.gpuDraw.max)} ms (${row.gpuDraw.frames} frames)`,
          );
        // The chart's GPU time and the main thread's by half a screen of
        // the scroll (the median and the most of each): where a pass is
        // dear, and whether the way back is dear in the same places.
        {
          const at = screenAtOf(run, y00, vh);
          const bins = new Map();
          for (const f of run.frames) {
            if (!Number.isFinite(f[2]) || (f[5] ?? 0) !== MAIN_WINDOW) continue;
            const bin = Math.floor(at(f[3]) * 2) / 2;
            const b = bins.get(bin) ?? { gpu: [], cpu: [] };
            bins.set(bin, b);
            b.gpu.push(f[2]);
            if (Number.isFinite(f[1])) b.cpu.push(f[1]);
          }
          row.byScreen = [...bins.entries()]
            .sort((a, b) => a[0] - b[0])
            .map(([screen, b]) => ({
              screen,
              gpuMedian: quantile(b.gpu, 0.5),
              gpuMax: Math.max(...b.gpu),
              mainMedian: quantile(b.cpu, 0.5),
              mainMax: b.cpu.length ? Math.max(...b.cpu) : Number.NaN,
            }));
          console.log(
            `     by half a screen, GPU median/most | main thread most, ms: ${row.byScreen.map((b) => `${b.screen.toFixed(1)}: ${b.gpuMedian.toFixed(1)}/${b.gpuMax.toFixed(1)} | ${f2(b.mainMax)}`).join(", ")}`,
          );
        }
        if (MORNING && a2.asGlyph.shipFrames) {
          console.log(
            `     as glyphs, by ship (frames of her large ones, her longest run, between screens, her truck device px): ${a2.asGlyph.ships
              .slice(0, 14)
              .map(
                (g) =>
                  `${g.ship} ${g.frames}/${g.large} (${g.longest}; ${g.from.toFixed(2)}-${g.to.toFixed(2)}; ${g.truckLeast.toFixed(0)}-${g.truckMost.toFixed(0)})`,
              )
              .join(
                ", ",
              )}${a2.asGlyph.ships.length > 14 ? `, and ${a2.asGlyph.ships.length - 14} more` : ""}`,
          );
          console.log(
            `     as glyphs, by half a screen (glyph/large ship-frames): ${a2.asGlyph.screens
              .filter((b) => b.glyph > 0)
              .map((b) => `${b.screen.toFixed(1)}: ${b.glyph}/${b.large}`)
              .join(", ")}`,
          );
        }
        if (a2.sizeSteps.length)
          console.log(
            `     jerks of size, by ship and screen (the step, her own truck px): ${a2.sizeSteps.map((s) => `${s.id} at ${s.screen.toFixed(2)} ${s.size} (${s.own})`).join(", ")}`,
          );
        if (a2.examples.length)
          console.log(
            `     vanish examples: ${JSON.stringify(a2.examples.slice(0, 4))}`,
          );
        if (row.scrolledAtEnd < MIN_SCROLLED * total) {
          console.log(
            `\nFAILED at scroll ${speed} ${dir}: the page had scrolled ${row.scrolledAtEnd.toFixed(0)} of ${total.toFixed(0)} px (${((100 * row.scrolledAtEnd) / total).toFixed(1)} %) when the last turn of the wheel was sent, under ${100 * MIN_SCROLLED} %: the wheel did not carry the speed asked (${speed} px/s asked, ${row.pxPerSecond.toFixed(0)} measured), so this pass measures another speed`,
          );
          await finish(1);
        }
        if (gpuShort(row, gpu)) {
          console.log(
            `\nFAILED at scroll ${speed} ${dir}: the GPU timer answered for ${row.gpuTimed} of ${row.gpuOf} frames, under ${100 * GPU_TIMED_LEAST} %: the pass's GPU numbers stand on a part of it the timer chose`,
          );
          await finish(1);
        }
        doing = "counting the drawings";
        await tally(page, `scroll ${speed} ${dir}`);
      });
    }
  }
}

if (MODES.has("pixels")) {
  // The record of a pass says what the layer gave the GPU; this says what
  // came out of it. On frames of a reader's pass (the wheel at PIXELS_SPEED,
  // a frame every PIXELS_EVERY ms) the page draws the frame with the
  // drawings' layer and without and counts, in the box about each drawn
  // ship's middle, the pixels the layer changed: a ship the record calls
  // drawn (her quads carrying at least half, the haze leaving at least a
  // quarter of it, her truck PIXELS_PX device px or more, her box in the
  // frame) must have changed at least PIXELS_MIN of her box. Not timed.
  // PIXELS_BLIND=1 hides the layer behind the record's back, to see it fail.
  const speed = Number(process.env.PIXELS_SPEED ?? 800);
  const every = Number(process.env.PIXELS_EVERY ?? 350);
  const least = Number(process.env.PIXELS_MIN ?? 0.05);
  const minPx = Number(process.env.PIXELS_PX ?? 24);
  const blind = process.env.PIXELS_BLIND === "1";
  const remainder = Number(process.env.PIXELS_REMAINDER ?? 0);
  const ends = await step("pixels, the flight's ends", 30, async () => ({
    dpr: await page.evaluate(() => window.devicePixelRatio),
    y0: await page.evaluate(
      (q) => window.__pass.scrollFor(q),
      Number(process.env.FROM ?? 0.04),
    ),
    y1: await page.evaluate(
      (q) => window.__pass.scrollFor(q),
      Number(process.env.TO ?? 0.98),
    ),
  }));
  const total = Math.abs(ends.y1 - ends.y0);
  const rows = [];
  let shots = 0;
  await step(`pixels ${speed} fwd`, total / speed + 240, async () => {
    doing = "moving the page to the pass's start";
    await page.evaluate((y) => {
      if (window.__lenis)
        window.__lenis.scrollTo(y, { immediate: true, force: true });
      else window.scrollTo(0, y);
    }, ends.y0);
    await page.waitForTimeout(2500);
    await settle(page);
    await page.mouse.move(W / 2, H / 2);
    let sent = 0;
    let last = 0;
    // The wheel by its own clock, which stands while a frame is read back.
    let clock = 0;
    let t = Date.now();
    while (sent < total - 0.5) {
      doing = `turning the wheel (${sent.toFixed(0)} of ${total.toFixed(0)} px sent, ${shots} frames read)`;
      await page.waitForTimeout(16);
      clock += Date.now() - t;
      t = Date.now();
      let due = Math.min(total, (speed * clock) / 1000);
      // PIXELS_REMAINDER (0.7): the turn before the last leaves this much
      // of a pixel unsent, to see the wheel end on it (it did not: below).
      if (remainder > 0 && sent < total - remainder && due > total - remainder)
        due = total - remainder;
      const d = due - sent;
      // (The last turn sends what is left, were it under a pixel, as the
      // scroll step's wheel does: left unsent, a remainder between half a
      // pixel and one kept this loop turning until the step's limit, at
      // 5,572 of 5,573 px in session 58.)
      if (d >= 1 || (due >= total && d > 0)) {
        await page.mouse.wheel(0, d * ends.dpr);
        sent += d;
      }
      if (clock - last >= every) {
        last = clock;
        const frame = await page.evaluate(
          (b) => window.__pass.pixels(b),
          blind,
        );
        for (const r of frame) rows.push({ shot: shots, ...r });
        shots++;
        t = Date.now();
      }
    }
    await page.waitForTimeout(1500);
  });
  const judged = rows.filter(
    (r) =>
      r.inside &&
      r.truck >= minPx &&
      r.drawn >= 0.5 &&
      r.drawn * r.haze >= 0.25,
  );
  const share = (r) => r.changed / Math.max(1, r.area);
  const empty = judged.filter((r) => share(r) < least);
  const shares = judged.map(share);
  result.pixels = {
    speed,
    every,
    least,
    minPx,
    blind,
    frames: shots,
    shipsSeen: rows.length,
    judged: judged.length,
    leastShare: shares.length ? Math.min(...shares) : null,
    medianShare: quantile(shares, 0.5),
    empty: empty.slice(0, 20),
  };
  console.log(
    `\npixels: ${shots} frames of a pass at ${speed} px/s read back with the drawings' layer and without${blind ? " (the layer hidden behind the record's back)" : ""}: ${judged.length} drawn ships judged (of ${rows.length} in the frames; her truck ${minPx} device px or more, her box in the frame), the layer changed at least ${shares.length ? (100 * Math.min(...shares)).toFixed(0) : "-"} % of a ship's box (median ${(100 * quantile(shares, 0.5)).toFixed(0)} %; the least allowed ${100 * least} %); ships the record calls drawn with nothing on screen: ${empty.length}`,
  );
  if (!judged.length || empty.length) {
    console.log(
      `\nFAILED at pixels: ${judged.length ? `${empty.length} times the record says a ship is drawn and the pixels of her box say she is not: ${JSON.stringify(empty.slice(0, 4))}` : "no drawn ship was judged (the check was not exercised)"}`,
    );
    await finish(1);
  }
  await step("pixels, counting the drawings", 30, () =>
    tally(page, `pixels ${speed} fwd`),
  );
}

if (MODES.has("fly")) {
  result.fly = [];
  const FLIES = (
    process.env.FLIES ??
    "0.38:victory,0.41:victory,0.72:santisima-trinidad,0.62:formidable,0.88:principe-de-asturias"
  ).split(",");
  // Each flight three ways: "ready", the point's own drawings on the GPU
  // (her large one never asked for); "cold", every drawing forgotten first;
  // "again", straight after the last, which is warm only if her large
  // drawing was still on the GPU (the flight back asks for others of its
  // size, and they are few): the line says which. The page's frames are
  // recorded from before the glide to her until after the glide back, the
  // half second between them too (review 2.4).
  console.log(
    "\nfly: the glide to her, half a second by her, and the glide back, by frames\n  ship, p, case | glide, back ms | her large drawing: on the GPU at the start, on the GPU at, shown at ms, shown at the end, her truck CSS px | frames | interval med  p95  max late | main med  p95  max | GPU med  p95  max | long tasks, longest | LoAF worst",
  );
  for (const spec of FLIES) {
    const [ps, id] = spec.split(":");
    for (const kind of ["ready", "cold", "again"]) {
      await step(`fly ${id} p ${ps} ${kind}`, POINT_LIMIT, async () => {
        if (kind === "again") await page.waitForTimeout(300);
        else {
          doing = "moving to the point and waiting for its drawings";
          await page.evaluate((q) => window.__pass.jump(q), Number(ps));
          await page.waitForTimeout(800);
          await settle(page);
          if (kind === "cold") await page.evaluate(() => window.__pass.clear());
        }
        doing = "starting the frames' record";
        const gpu = await page.evaluate(() => window.__frames.start());
        doing = "flying to her";
        const r = await page.evaluate((s) => window.__pass.flyTo(s), id);
        await page.waitForTimeout(500);
        const view = await page.evaluate((s) => window.__pass.view(s), id);
        doing = "flying back";
        const back = await page.evaluate(() => window.__pass.flyBack());
        await page.waitForTimeout(300);
        doing = "reading the page's frames";
        const f = frameStats(await page.evaluate(stopFrames));
        // The drawing she shows by her (its size is in its key, `keys.ts`),
        // and how far it is stretched to her size on screen: over 1 it is
        // drawn larger than it was made (a screen taller than the largest
        // drawing was sized for).
        const drawnPx =
          view && view.shownKey >= 0
            ? DRAWN_PX[Math.floor(view.shownKey / 2) % 4]
            : 0;
        result.fly.push({
          p: Number(ps),
          id,
          kind,
          ...r,
          view,
          back,
          drawnPx,
          stretch: drawnPx ? r.truckPx / drawnPx : null,
          gpuTimer: gpu,
          ...f,
        });
        if (gpuShort(f, gpu)) {
          console.log(
            `\nFAILED at fly ${id} p ${ps} ${kind}: the GPU timer answered for ${f.gpuTimed} of ${f.gpuOf} frames, under ${100 * GPU_TIMED_LEAST} %`,
          );
          await finish(1);
        }
        doing = "counting the drawings";
        await tally(page, `fly ${id} p ${ps} ${kind}`);
        console.log(
          `  ${id.padEnd(22)} ${ps} ${kind.padEnd(5)} | ${r.ms.toFixed(0)} ${back.ms.toFixed(0)} | ${r.readyAtStart ? "yes" : "no"}, ${r.readyMs.toFixed(0)}, ${r.shownMs.toFixed(0)}, ${r.readyAtEnd}, ${(r.truckPx / S).toFixed(0)} (${r.truckPx.toFixed(0)} device px from the ${drawnPx} px drawing: ${drawnPx ? (r.truckPx / drawnPx).toFixed(2) : "-"} of its size) | ${String(f.frames).padStart(4)} | ${f2(f.intervalMedian)} ${f2(f.intervalP95)} ${f2(f.intervalMax)} ${String(f.late).padStart(3)} | ${f2(f.mainMedian)} ${f2(f.mainP95)} ${f2(f.mainMax)} | ${f2(f.gpuMedian)} ${f2(f.gpuP95)} ${f2(f.gpuMax)} | ${f.longTasks} ${f2(f.longest)} | ${f2(f.loafWorst)}`,
        );
      });
    }
  }
  const all = result.fly;
  const most = (key) => Math.max(...all.map((x) => x[key]));
  console.log(
    `  all ${all.length} flights: ${all.reduce((n, x) => n + x.frames, 0)} frames, ${all.reduce((n, x) => n + x.late, 0)} late (over ${LATE_MS} ms), the longest interval ${f2(most("intervalMax"))} ms; ${all.reduce((n, x) => n + x.longTasks, 0)} long tasks; main thread p95 at most ${f2(most("mainP95"))} ms, max ${f2(most("mainMax"))}; the chart's GPU p95 at most ${f2(most("gpuP95"))} ms, max ${f2(most("gpuMax"))}; her large drawing shown at the glide's end in ${all.filter((x) => x.readyAtEnd).length} of ${all.length}, on the GPU at the start (warm) in ${all.filter((x) => x.readyAtStart).length}`,
  );
}

function gpuProcessMemory() {
  if (process.platform !== "win32") return null;
  try {
    const pid = browser.process?.()?.pid;
    const ps = `
$all = Get-CimInstance Win32_Process
$gpu = $all | Where-Object { $_.CommandLine -like '*--type=gpu-process*' -and $_.CommandLine -like '*ms-playwright*' } | Select-Object -First 1
if (-not $gpu) { 'none'; exit }
$c = Get-Counter -Counter "\\GPU Process Memory(pid_$($gpu.ProcessId)*)\\Dedicated Usage","\\GPU Process Memory(pid_$($gpu.ProcessId)*)\\Shared Usage" -ErrorAction SilentlyContinue
$d = ($c.CounterSamples | Where-Object { $_.Path -like '*dedicated*' } | Measure-Object -Property CookedValue -Sum).Sum
$s = ($c.CounterSamples | Where-Object { $_.Path -like '*shared*' } | Measure-Object -Property CookedValue -Sum).Sum
"$($gpu.ProcessId) $d $s"`;
    void pid;
    // It blocks this script while it runs, so its own limit: 60 s.
    const outp = execFileSync("powershell", ["-NoProfile", "-Command", ps], {
      encoding: "utf8",
      timeout: 60_000,
    }).trim();
    if (outp === "none") return null;
    const [gpid, ded, sh] = outp.split(/\s+/);
    return {
      pid: Number(gpid),
      dedicatedMB: Number(ded) / 1048576,
      sharedMB: Number(sh) / 1048576,
    };
  } catch (e) {
    return { error: String(e?.message ?? e) };
  }
}

if (MODES.has("vram")) {
  const p = Number(process.env.VRAM_P ?? 0.72);
  const { withSprites, s } = await step(
    "vram, with the drawings",
    POINT_LIMIT + 60,
    async () => {
      doing = "moving to the point and waiting for its drawings";
      await page.evaluate((q) => window.__pass.jump(q), p);
      await settle(page);
      await page.waitForTimeout(1000);
      doing = "reading the GPU process's memory (Windows counters)";
      const withSprites = gpuProcessMemory();
      const s = await page.evaluate(() => ({
        sprites: { ...window.__pass.sprites },
        gpuMB: window.__pass.stats.gpuMB,
        primeMs: window.__pass.primeMs?.() ?? 0,
      }));
      if (!page.isClosed()) await page.close();
      return { withSprites, s };
    },
  );
  const bare = await open("&nosprites");
  await step("vram, without the drawings", POINT_LIMIT + 60, async () => {
    await bare.evaluate((q) => window.__pass.jump(q), p);
    await bare.waitForTimeout(2500);
    doing = "reading the GPU process's memory (Windows counters)";
    const without = gpuProcessMemory();
    const sb = await bare.evaluate(() => window.__pass.stats.gpuMB);
    result.vram = {
      p,
      withSprites,
      without,
      chartGpuMB: s.gpuMB,
      chartGpuMBWithout: sb,
      sprites: s.sprites,
    };
    console.log(
      `\nvram at p ${p}: the atlas ${s.sprites.atlasMB} MB allocated (written once in ${(s.primeMs ?? 0).toFixed(0)} ms of idle slices at load), cells in use ${s.sprites.cellsUsed.join("/")} (48/96/192/432); the chart's estimate ${s.gpuMB} MB (without the drawings ${sb} MB); the GPU process (Windows counters): with ${withSprites ? JSON.stringify(withSprites) : "-"}, without ${without ? JSON.stringify(without) : "-"}`,
    );
  });
}

if (MODES.has("refuse")) {
  console.log(
    "\nrefuse: an atlas of one layer, so most sizes can have no cell; the refusals counted, and nothing drawn again while the eye rests",
  );
  result.refuse = [];
  const small = await open("&layers=1");
  for (const p of (process.env.REFUSE_POINTS ?? "0.41,0.72")
    .split(",")
    .map(Number)) {
    await step(`refuse p ${p}`, POINT_LIMIT, async () => {
      await small.evaluate((q) => window.__pass.jump(q), p);
      await small.waitForTimeout(800);
      doing = "waiting for the drawings to settle";
      await settle(small);
      const a = await tally(small, `refuse p ${p}`, false);
      doing = "resting three seconds";
      await small.waitForTimeout(3000);
      const b = await tally(small, `refuse p ${p}, 3 s on`, false);
      const s = await small.evaluate(() => ({ ...window.__pass.sprites }));
      result.refuse.push({ p, a, b, cellsUsed: s.cellsUsed });
      console.log(
        `${p.toFixed(2).padStart(5)}: drawn ${a.drawn}, uploads ${a.uploads}, no cell ${a.noCell}, over their cell ${a.overCell}, the painter's errors ${a.painterErrors}, keys refused ${a.refused}; 3 s on: drawn ${b.drawn}, no cell ${b.noCell}; cells ${s.cellsUsed.join("/")}`,
      );
      if (b.drawn !== a.drawn || s.queued !== 0 || s.inFlight !== 0) {
        console.log(
          `\nFAILED at refuse p ${p}: the eye at rest, and ${b.drawn - a.drawn} more drawings drawn in 3 s (queued ${s.queued}, with the workers ${s.inFlight}): a refused drawing is asked for again`,
        );
        await finish(1);
      }
    });
  }
  const last = result.refuse.at(-1);
  if (!last || last.b.noCell === 0) {
    console.log(
      "\nFAILED at refuse: no drawing was refused for want of a cell, so the refusals were not exercised",
    );
    await finish(1);
  }
  await small.close();
}

if (MODES.has("lost")) {
  console.log(
    "\nlost: the WebGL context lost and restored; and an atlas without its storage",
  );
  // The lab's flight at 0.41; on the site (PAGE=/) scene 3 at the lee
  // column's view, screen 10.6, where four large ships are drawings. The
  // site reads no &p: the page is jumped there and its layers waited for
  // (stage A's review, 5.1: on the site the mode stayed at the page's top,
  // with no layer, and "passed" on undefined counts).
  const p = Number(process.env.LOST_P ?? (SITE ? 10.6 / 18 : 0.41));
  if (!page.isClosed()) await page.close();
  const shots = process.env.LOST_SHOTS;
  // The ships drawn by the layer, by the screen's own pixels: in the frame,
  // their drawing shown, and a tenth of their box changed by the layer.
  const painted = (pg) =>
    pg.evaluate(
      () =>
        window.__pass
          .pixels()
          .filter(
            (x) =>
              x.inside &&
              x.drawAlpha > 0.5 &&
              x.area > 0 &&
              x.changed / x.area > 0.1,
          ).length,
    );
  const lostPage = await open(SITE ? "" : `&p=${p}`);
  await step(`lost p ${p}`, POINT_LIMIT, async () => {
    if (SITE) await into(lostPage, p);
    doing = "waiting for the drawings to settle";
    await settle(lostPage);
    await lostPage.waitForTimeout(1000);
    const s0 = await lostPage.evaluate(() => ({ ...window.__pass.sprites }));
    const px0 = await painted(lostPage);
    if (shots) await lostPage.screenshot({ path: `${shots}/lost-before.png` });
    doing = "losing and restoring the context";
    const had = await lostPage.evaluate(async () => {
      const gl = document
        .querySelector("[data-layer=chart] canvas")
        ?.getContext("webgl2");
      const ext = gl?.getExtension("WEBGL_lose_context");
      if (!ext) return false;
      ext.loseContext();
      await new Promise((r) => setTimeout(r, 500));
      const lost = gl.isContextLost();
      ext.restoreContext();
      return lost;
    });
    await lostPage.waitForTimeout(2500);
    doing = "waiting for the drawings to come back";
    await settle(lostPage);
    await lostPage.waitForTimeout(1000);
    const s1 = await lostPage.evaluate(() => ({ ...window.__pass.sprites }));
    const px1 = await painted(lostPage);
    if (shots) await lostPage.screenshot({ path: `${shots}/lost-after.png` });
    result.lost = {
      p,
      contextWasLost: had,
      before: s0,
      after: s1,
      paintedBefore: px0,
      paintedAfter: px1,
    };
    console.log(
      `${p.toFixed(2).padStart(5)}: the context lost: ${had}; before: ${s0.shown} ships show a drawing (${px0} of them painted on the screen by the layer), ${s0.ready} drawings on the GPU, uploads ${s0.uploads}; after its return: ${s1.shown} ships show a drawing (${px1} painted on the screen), ${s1.ready} on the GPU, uploads ${s1.uploads}, still waiting ${s1.waiting}`,
    );
    await tally(lostPage, `lost p ${p}`);
    // (Each condition true only on numbers that say so: a count missing,
    // undefined or NaN, fails; stage A's review, 5.1.)
    const back =
      had === true &&
      s0.shown > 0 &&
      s1.shown === s0.shown &&
      s1.ready > 0 &&
      s1.uploads - s0.uploads >= s1.ready &&
      s1.waiting === 0 &&
      px0 > 0 &&
      px1 >= px0;
    if (!back) {
      console.log(
        `\nFAILED at lost p ${p}: ${!had ? "the context was not lost (the case was not exercised)" : "the drawings did not come back as they were after the context's return"}`,
      );
      await finish(1);
    }
    await lostPage.close();
  });
  // (The site holds &layers to 8, stage A's review 3.4: an atlas without
  // its storage is the lab's case, the same layer.)
  if (SITE)
    console.log(
      `${p.toFixed(2).padStart(5)}, no storage for the atlas: not on the site (it holds &layers to 1..8): run it on the lab`,
    );
  const bare = SITE ? null : await open(`&layers=4000&p=${p}`);
  if (bare)
    await step("lost, no storage for the atlas", POINT_LIMIT, async () => {
      await bare.waitForTimeout(2500);
      const sb = await bare.evaluate(() => ({ ...window.__pass.sprites }));
      if (shots)
        await bare.screenshot({ path: `${shots}/lost-no-storage.png` });
      result.lost.noStorage = sb;
      console.log(
        `${p.toFixed(2).padStart(5)}, no storage for the atlas: ${sb.shown} ships show a drawing, ${sb.drawn} drawn, ${sb.queued} asked for (the ships as their glyphs)`,
      );
      if (sb.shown !== 0 || sb.drawn !== 0 || sb.queued !== 0) {
        console.log(
          "\nFAILED at lost, no storage: drawings asked for or shown with no atlas to hold them",
        );
        await finish(1);
      }
      await bare.close();
    });
}

if (MODES.has("rest")) {
  // One place, one frame (review 1.6). Live, a ship near the edge between
  // two steps of the eye's depression keeps the step she came with (the
  // hysteresis: a deliberate departure, decisions.md), so a frame of one
  // place differs with the way there; at rest (`__pass.rest(true)`, the
  // mode for frames and checks) it must not. Looks along the flight for
  // ships at such an edge, comes to each place from just below and from
  // just above, live and at rest, and compares the two frames each time:
  // what every ship shows (her step, her drawing's key, her drawn size) and
  // the pixels. Fails if two frames at rest differ, or if no place showed
  // the live difference (the case was not exercised).
  console.log(
    "\nrest: one place, one frame: each place come to from below and from above, live and at rest",
  );
  const { default: sharp } = await import("sharp");
  if (!page.isClosed()) await page.close();
  const rp = await open();
  const MIDS = [4.5, 8, 12.5, 18, 24.5];
  const places = await step(
    "rest, looking for ships at a step's edge",
    240,
    async () => {
      const out = [];
      for (let p = 0.1; p <= 0.95 && out.length < 4; p += 0.004) {
        if (out.length && p - out.at(-1).p < 0.05) continue;
        doing = `looking at p ${p.toFixed(3)}`;
        const rows = await rp.evaluate(async (q) => {
          window.__pass.jump(q);
          await new Promise((r) =>
            requestAnimationFrame(() => requestAnimationFrame(r)),
          );
          return window.__pass.ids.map((id) => ({
            id,
            ...window.__pass.view(id),
          }));
        }, p);
        for (const r of rows) {
          const mid = MIDS.find((m) => Math.abs(r.depression - m) < 0.2);
          if (mid === undefined || r.truckPx < 45) continue;
          out.push({ p, id: r.id, depression: r.depression, mid });
          break;
        }
      }
      return out;
    },
  );
  result.rest = [];
  const DELTA = 0.003;
  const look = async (p, side, rest) => {
    await rp.evaluate((on) => window.__pass.rest(on), rest);
    await rp.evaluate((q) => window.__pass.jump(q), p + side * DELTA);
    await settle(rp);
    await rp.waitForTimeout(600);
    await rp.evaluate((q) => window.__pass.jump(q), p);
    await settle(rp);
    await rp.waitForTimeout(1500);
    const ships = await rp.evaluate(() =>
      window.__pass.ids.map((id) => {
        const v = window.__pass.view(id);
        return `${id}:${v.dep}:${v.shownKey}:${v.dispTruck.toFixed(2)}:${v.drawAlpha.toFixed(3)}`;
      }),
    );
    const png = await rp.screenshot();
    const { data } = await sharp(png)
      .raw()
      .toBuffer({ resolveWithObject: true });
    return { ships, data };
  };
  const differ = (a, b) => {
    let px = 0;
    for (let i = 0; i < a.data.length; i += 4)
      if (
        a.data[i] !== b.data[i] ||
        a.data[i + 1] !== b.data[i + 1] ||
        a.data[i + 2] !== b.data[i + 2]
      )
        px++;
    return {
      px,
      ships: a.ships
        .filter((s, i) => s !== b.ships[i])
        .map((s) => s.split(":")[0]),
    };
  };
  let liveDiffers = 0;
  let restDiffers = 0;
  for (const place of places) {
    await step(`rest p ${place.p.toFixed(3)}`, 2 * POINT_LIMIT, async () => {
      doing = "coming to the place live, from below and from above";
      const live = differ(
        await look(place.p, -1, false),
        await look(place.p, 1, false),
      );
      doing = "coming to the place at rest, from below and from above";
      const rest = differ(
        await look(place.p, -1, true),
        await look(place.p, 1, true),
      );
      result.rest.push({ ...place, live, rest });
      if (live.px > 0 || live.ships.length) liveDiffers++;
      if (rest.px > 0 || rest.ships.length) restDiffers++;
      console.log(
        `${place.p.toFixed(3).padStart(6)} (${place.id}, the eye ${place.depression.toFixed(2)} deg down, the steps' edge at ${place.mid}): live, the two frames differ in ${live.px} px and in what ${live.ships.length} ships show${live.ships.length ? ` (${live.ships.join(", ")})` : ""}; at rest, in ${rest.px} px and ${rest.ships.length} ships`,
      );
    });
  }
  await rp.evaluate(() => window.__pass.rest(false));
  await step("rest, counting the drawings", 30, () => tally(rp, "rest"));
  if (!places.length || liveDiffers === 0 || restDiffers > 0) {
    console.log(
      `\nFAILED at rest: ${restDiffers > 0 ? `${restDiffers} places gave two different frames at rest` : "no place gave two different frames live, so the mode at rest was not exercised"}`,
    );
    await finish(1);
  }
  await rp.close();
}

if (MODES.has("land")) {
  console.log(
    "\nland: straight into the flight's middle, the atlas not written ahead",
  );
  result.land = [];
  for (const p of (process.env.LAND_POINTS ?? "0.41,0.72")
    .split(",")
    .map(Number)) {
    // One page with an atlas at a time: two hold twice the video memory.
    if (!page.isClosed()) await page.close();
    // A thin slice for the uploads (and half of it for the atlas), so the
    // atlas is still being written when the first drawings land.
    const landed = await open(`&noprime&upload=0.5&p=${p}`);
    await step(`land p ${p}`, POINT_LIMIT, async () => {
      doing = "waiting for the drawings to settle";
      await settle(landed);
      await landed.waitForTimeout(1000);
      const t = await tally(landed, `land p ${p}`);
      const s = await landed.evaluate(() => ({ ...window.__pass.sprites }));
      // What the page shows: the ships meant to show a drawing, and whether
      // any of them is still an empty quad (a drawing wiped after it went up
      // would be: ready, its glyph out, nothing in its cell).
      const shot = await landed.screenshot();
      result.land.push({
        p,
        tally: t,
        primeWaits: s.primeWaits,
        shown: s.shown,
        waiting: s.waiting,
        ready: s.ready,
        png: shot.length,
      });
      console.log(
        `${p.toFixed(2).padStart(5)}: drawn ${t.drawn}, uploads ${t.uploads}, frames a drawing waited for the atlas ${s.primeWaits}; ships showing a drawing ${s.shown}, still waiting ${s.waiting}; ready ${s.ready}`,
      );
      if (process.env.LAND_SHOTS)
        await writeFile(`${process.env.LAND_SHOTS}/land-${p}.png`, shot);
      if (s.primeWaits === 0 || s.uploads === 0 || s.waiting > 0) {
        console.log(
          `\nFAILED at land p ${p}: ${s.primeWaits === 0 ? "no drawing waited for the atlas (the case was not exercised)" : s.uploads === 0 ? "no drawing went up" : `${s.waiting} ships still wait for their drawing`}`,
        );
        await finish(1);
      }
      await landed.close();
    });
  }
}

console.log(
  `\ndrawings counted at ${tallies.length} steps: every one drawn is on the GPU, waiting for its upload or cleared by the measurement${MODES.has("refuse") ? " (or refused and counted, on the page of one layer)" : ""}`,
);
await finish(0);
