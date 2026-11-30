// The fly-to, a ship's card and the frame with a card open, timed (stage B,
// B2 part 5; docs/scene-03-brief.md, <performance>: "60 fps ... while flying
// to a ship and back, and while a card opens and closes: no late frame, no
// long task over 50 ms"; the chart's frame at most 11 ms of GPU and 5 of CPU
// at p95, the page's main thread at most 8 ms at p95 at the holds). On the
// site's production build, served by the main tree's serve and confirmed by
// served.mjs; on a quiet machine, nothing else running. Development only, not
// part of the site or the tests.
//   node scripts/dev/card-measure.mjs [out.json]
// BASE (http://127.0.0.1:4180), W, H, S (1280, 720, 1.5), QUALITY (0), MODE
// (a comma list of fly, card, budget, index; the first three by default),
// FLIES, CARDS, BUDGET, INDEX_AT, INDEX_FLIES (the places, below), NUMBERS=1
// (numbers only: the conditions are reported
// and do not fail the run; the owner's word for 2560x1440 and 3440x1440),
// LIMITS (scales every step's time limit; 1).
//
// Every ship is opened as a reader opens her: the pointer moved onto a point
// of her the page itself would open her by (`__fleets.shipSpot`), then a
// click; the page's own frames are recorded all the while by an animation
// frame callback of the page's (as pass-measure.mjs and the end-to-end tests
// record them: the interval from the last frame, the main thread from the
// frame's start to a task posted from it, the chart's GPU by its timer from
// one frame to the next), with the long tasks (over 50 ms, the browser's
// own) and the long animation frames in their time.
//
// fly: each flight of FLIES ("screen:ship", or "screen:ship>ship" for a
//   flight on to a second ship with the first's card open, ">any" the one
//   nearest the frame's middle that can be clicked off the leaf): the click,
//   the glide to her, her leaf coming in, a second with her card open, (the
//   flight on and its leaf), Escape, the glide back, the caption, the date
//   line and the chapter marker back whole, a third of a second more. Fails
//   on a late frame (over LATE_MS after the last) or a long task anywhere in
//   it; each stretch reported apart, with the glides' times.
// card: each card of CARDS opened by a click and closed in turn by "Close",
//   by Escape and by a click on the open sea (the reader's three ways): the
//   caption going out and her leaf coming in, a second open, the leaf going
//   and the caption coming back. The same conditions.
// budget: with each card of BUDGET open and at rest: the page's own frames,
//   SWEEPS sweeps of FRAMES (the best sweep's main thread p95 under
//   MAIN_MS, the tests' method; no late frame and no long task in any
//   sweep); and the chart's own frames (`__fleets.bench` with no point, so
//   the card's view: GPU p95 at most GPU_MS, CPU p95 at most CPU_MS).
// index (stage B, B5; the owner's order of 30 November 2026): the index of
//   the ships at each screen of INDEX_AT opened by a click on its running
//   head and closed in turn by "Close", by Escape and by a click on the
//   open sea; each flight of INDEX_FLIES ("screen:ship", a ship the passes
//   never show) from the index: its leaf, a click on her name, the glide to
//   her, her card, Escape and the glide back; the same conditions as a
//   flight's. And with the index's leaf open and at rest at each screen of
//   INDEX_AT, the budget's conditions.
//
// A step that does not end in its time stops the run (exit 2) with what it
// has written; a page error, a ship that cannot be clicked where asked, or a
// GPU timer that answered for under nine frames in ten fails it (exit 1), as
// does a condition not met (exit 1) unless NUMBERS=1.
import { writeFile } from "node:fs/promises";
import { chromium } from "@playwright/test";

const base = process.env.BASE ?? "http://127.0.0.1:4180";
const out = process.argv[2] ?? null;
const W = Number(process.env.W ?? 1280);
const H = Number(process.env.H ?? 720);
const S = Number(process.env.S ?? 1.5);
const QUALITY = process.env.QUALITY ?? "0";
const NUMBERS = process.env.NUMBERS === "1";
const LIMITS = Number(process.env.LIMITS ?? 1);
const MODES = new Set((process.env.MODE ?? "fly,card,budget").split(","));
const list = (v, d) => (v ?? d).split(",").filter(Boolean);
// The owner's flights (his order of 29 November 2026): a near ship and a far
// one in the British pass, the Santa Ana across the allied line, a ship in a
// close-up, a flight on to another ship with a card open; and the farthest
// of the allied pass and one from the review's first screens.
const FLIES = list(
  process.env.FLIES,
  "11.2:tonnant,11.2:victory,14.3:santa-ana,12.6:victory,14.3:aigle>any,14.0:redoutable,9.5:intrepide",
);
const CARDS = list(process.env.CARDS, "11.2:mars,14.3:algesiras,10.8:prince");
const BUDGET = list(
  process.env.BUDGET,
  "11.2:victory,11.2:mars,14.3:santa-ana,14.6:bucentaure,12.6:victory,15.7:santisima-trinidad",
);
const LATE_MS = 25;
const GPU_MS = 11;
const CPU_MS = 5;
const MAIN_MS = 8;
const INTERVAL_P95_MS = 20;
const FRAMES = Number(process.env.FRAMES ?? 90);
const SWEEPS = Number(process.env.SWEEPS ?? 3);
const BENCH = 60;
const SKIP = 6;
const GPU_TIMED_LEAST = 0.9;
const LENGTH = 18;

const quantile = (v, q) => {
  if (!v.length) return Number.NaN;
  const s = [...v].sort((a, b) => a - b);
  return s[Math.min(s.length - 1, Math.floor(q * s.length))];
};
const f2 = (v) => (Number.isFinite(v) ? v.toFixed(2) : "-");
const flights = (specs) =>
  specs.map((f) => {
    const m = f.match(/^([\d.]+):([a-z-]+)(?:>([a-z-]+))?$/);
    if (!m) throw new Error(`a place is screen:ship[>ship], not "${f}"`);
    return { screen: Number(m[1]), ship: m[2], next: m[3] ?? null, name: f };
  });

/** The page's frames (an init script): the interval, the main thread, the chart's GPU, the long tasks. */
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
      dt: ts - lastTs,
      start,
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
      new PerformanceObserver((l) => {
        for (const entry of l.getEntries()) push(entry);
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
    // (The chart's own canvas only: a context asked of any other canvas
    // would be a new one.)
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
  rec.stop = async () => {
    rec.on = false;
    rec.t1 = performance.now();
    close();
    rec.gl?.flush();
    for (let k = 0; k < 60 && rec.pending.length; k++)
      await new Promise((r) => requestAnimationFrame(r));
    const within = (e) => e.start >= rec.t0 && e.start <= rec.t1;
    return {
      frames: rec.frames.map((f) => [f.dt, f.cpu, f.gpu, f.start]),
      longTasks: rec.longTasks.filter(within),
      loafs: rec.loafs.filter(within),
      t0: rec.t0,
      t1: rec.t1,
    };
  };
}

/** The frames of a record from `from` to `to` (page ms) in numbers. */
const stats = (run, from = -Infinity, to = Infinity) => {
  const fr = run.frames.filter((f) => f[3] >= from && f[3] <= to);
  const fin = (v) => v.filter(Number.isFinite);
  const dt = fin(fr.map((f) => f[0]));
  const cpu = fin(fr.map((f) => f[1]));
  const gpu = fin(fr.map((f) => f[2]));
  const tasks = run.longTasks.filter((t) => t.start >= from && t.start <= to);
  const loafs = run.loafs.filter((t) => t.start >= from && t.start <= to);
  return {
    frames: fr.length,
    gpuTimed: gpu.length,
    intervalMedian: quantile(dt, 0.5),
    intervalP95: quantile(dt, 0.95),
    intervalMax: dt.length ? Math.max(...dt) : Number.NaN,
    late: dt.filter((v) => v > LATE_MS).length,
    lateAt: fr.filter((f) => f[0] > LATE_MS).map((f) => [f[3] - from, f[0]]),
    mainMedian: quantile(cpu, 0.5),
    mainP95: quantile(cpu, 0.95),
    mainMax: cpu.length ? Math.max(...cpu) : Number.NaN,
    gpuMedian: quantile(gpu, 0.5),
    gpuP95: quantile(gpu, 0.95),
    gpuMax: gpu.length ? Math.max(...gpu) : Number.NaN,
    longTasks: tasks.length,
    longest: tasks.length ? Math.max(...tasks.map((t) => t.duration)) : 0,
    loafWorst: loafs.length ? Math.max(...loafs.map((t) => t.blocking)) : 0,
  };
};
const row = (s) =>
  `${String(s.frames).padStart(5)} | ${f2(s.intervalMedian)} ${f2(s.intervalP95)} ${f2(s.intervalMax).padStart(6)} ${String(s.late).padStart(3)} | ${f2(s.mainMedian)} ${f2(s.mainP95)} ${f2(s.mainMax).padStart(6)} | ${f2(s.gpuMedian)} ${f2(s.gpuP95)} ${f2(s.gpuMax).padStart(6)} | ${s.longTasks} ${f2(s.longest)} | ${f2(s.loafWorst)}`;
const HEAD =
  "frames | interval med p95 max late | main med p95 max | chart GPU (frame window) med p95 max | long tasks, longest | LoAF worst blocking";

const result = { size: `${W}x${H}@${S}`, numbers: NUMBERS, steps: [] };
const problems = [];
const fail = (what) => {
  problems.push(what);
  console.log(
    `    ${NUMBERS ? "(a number, not a condition here) " : ""}NOT MET: ${what}`,
  );
};
let broken = null;
const finish = async (code) => {
  result.problems = problems;
  result.broken = broken;
  if (out) await writeFile(out, JSON.stringify(result));
  await browser.close().catch(() => {});
  process.exit(code);
};
const step = async (name, seconds, fn) => {
  let timer;
  const hung = new Promise((r) => {
    timer = setTimeout(() => r("HUNG"), seconds * 1000 * LIMITS);
  });
  try {
    const r = await Promise.race([fn(), hung]);
    clearTimeout(timer);
    if (r === "HUNG") {
      broken = `${name}: not done in ${seconds * LIMITS} s`;
      console.log(`\nBROKEN: ${broken}`);
      await finish(2);
    }
    return r;
  } catch (e) {
    clearTimeout(timer);
    broken = `${name}: ${e?.message ?? e}`;
    console.log(`\nBROKEN: ${broken}`);
    await finish(2);
  }
};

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
page.on("crash", async () => {
  broken = "the page crashed";
  console.log("\nBROKEN: the page crashed");
  await finish(2);
});
await step("opening the page", 300, async () => {
  await page.goto(`${base}/?quality=${QUALITY}`);
  await page.waitForFunction(
    () => window.__road?.ready === true && window.__fleets?.ready === true,
    null,
    { timeout: 240_000 },
  );
});
const html = await (await fetch(`${base}/`)).text();
const buildId =
  html.match(/\\?"b\\?":\\?"([A-Za-z0-9_-]{6,64})\\?"/)?.[1] ?? "?";
result.buildId = buildId;
// The layers made at scene 2's end, in idle time, as a reader who came
// through it has them (fleets-bench.mjs).
await step("the layers at scene 2's end", 120, async () => {
  await page.evaluate(() => window.__fleets.jump(-0.02));
  await page.waitForFunction(() => window.__fleets.state().made, null, {
    timeout: 90_000,
  });
  await page.waitForTimeout(1000);
});
const renderer = await page.evaluate(() => {
  const gl = document
    .querySelector("[data-layer=chart] canvas")
    ?.getContext("webgl2");
  const ext = gl?.getExtension("WEBGL_debug_renderer_info");
  return ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : "?";
});
console.log(
  `build ${buildId} at ${base}; renderer: ${renderer}; ${W}x${H} at ${S}, quality ${QUALITY}; ${NUMBERS ? "numbers only (the conditions reported, not failing the run)" : "the conditions fail the run"}; headless Chromium: a late frame is a frame over ${LATE_MS} ms after the last by the page's own clock; a long task is the browser's (over 50 ms)`,
);

/** The drawings at rest: none waiting for a painter for twelve polls, then the springs' last easing. */
const settle = async () => {
  await page.waitForTimeout(1400);
  let calm = 0;
  for (let k = 0; k < 400 && calm < 12; k++) {
    await page.waitForTimeout(50);
    const busy = await page.evaluate(() => {
      const sp = window.__fleets.sprites;
      return sp ? sp.queued + sp.inFlight : 0;
    });
    calm = busy === 0 ? calm + 1 : 0;
  }
  await page.waitForTimeout(1500);
};
const to = async (screen) => {
  await page.evaluate((q) => window.__fleets.jump(q), screen / LENGTH);
  await page.waitForFunction(
    () => {
      const st = window.__fleets.state();
      return st.made && st.active;
    },
    null,
    { timeout: 120_000 },
  );
  await settle();
};
const now = () => page.evaluate(() => performance.now());
const card = () => page.evaluate(() => window.__fleets.card());
const laid = (id) =>
  page.waitForFunction(
    (ship) => {
      const leaf = document.querySelector("[data-el=ship-card]");
      return (
        window.__fleets.card().placed &&
        leaf?.getAttribute("data-ship") === ship &&
        Number(getComputedStyle(leaf).opacity) > 0.999
      );
    },
    id,
    { timeout: 60_000, polling: "raf" },
  );
const atView = () =>
  page.waitForFunction(() => window.__fleets.card().phase === 2, null, {
    timeout: 60_000,
    polling: "raf",
  });
const backHome = () =>
  page.waitForFunction(() => window.__fleets.card().phase === 0, null, {
    timeout: 60_000,
    polling: "raf",
  });
const groundWhole = () =>
  page.waitForFunction(
    () => {
      const o = (s) => {
        const el = document.querySelector(s);
        return el ? Number(getComputedStyle(el).opacity) : 1;
      };
      return (
        o("#fleets [data-el=card-inner]") > 0.999 &&
        o("#fleets [data-el=chapter-inner]") > 0.999 &&
        document.querySelector("[data-el=ship-card]") === null
      );
    },
    null,
    { timeout: 60_000, polling: "raf" },
  );
/** A point of her to click, or (">any") of the ship nearest the frame's middle off the open leaf. */
const spotOf = (id, besides) =>
  page.evaluate(
    ([ship, other]) => {
      const f = window.__fleets;
      if (ship !== "any") {
        const s = f.shipSpot(ship);
        return s ? { id: ship, spot: s } : null;
      }
      const leaf = document
        .querySelector("[data-el=ship-card]")
        ?.getBoundingClientRect();
      let least = Number.POSITIVE_INFINITY;
      let best = null;
      for (const id of f.ids) {
        if (id === other) continue;
        const s = f.shipSpot(id);
        if (
          !s ||
          (leaf &&
            s[0] >= leaf.left - 2 &&
            s[0] <= leaf.right + 2 &&
            s[1] >= leaf.top - 2 &&
            s[1] <= leaf.bottom + 2)
        )
          continue;
        const off = Math.hypot(
          s[0] / window.innerWidth - 0.5,
          s[1] / window.innerHeight - 0.5,
        );
        if (off < least) {
          least = off;
          best = { id, spot: s };
        }
      }
      return best;
    },
    [id, besides ?? ""],
  );
const gpuShort = (s) => s.frames > 0 && s.gpuTimed < GPU_TIMED_LEAST * s.frames;
/** Holds a stretch of a record to the conditions of a glide or a card's opening and closing. */
const hold = (what, s) => {
  if (s.late)
    fail(
      `${what}: ${s.late} late frames (${s.lateAt.map(([t, dt]) => `${dt.toFixed(1)} ms at ${t.toFixed(0)} ms`).join(", ")})`,
    );
  if (s.longTasks)
    fail(
      `${what}: ${s.longTasks} long tasks, the longest ${s.longest.toFixed(0)} ms`,
    );
};

if (MODES.has("fly")) {
  console.log(
    `\nfly: the click, the glide to her, her leaf, a second open, (the flight on,) Escape, the glide back (the page's own whole within it)\n  flight: stretch | ${HEAD}`,
  );
  for (const fl of flights(FLIES)) {
    await step(`fly ${fl.name}`, 180, async () => {
      await to(fl.screen);
      const first = await spotOf(fl.ship);
      if (!first) {
        fail(`${fl.name}: she cannot be clicked from that screen`);
        return;
      }
      await page.mouse.move(first.spot[0], first.spot[1]);
      await page.waitForTimeout(400);
      const gpu = await page.evaluate(() => window.__frames.start());
      await page.waitForTimeout(300);
      const m = { t0: await now() };
      await page.mouse.click(first.spot[0], first.spot[1]);
      m.click = await now();
      await atView();
      m.atView = await now();
      const secondsIn = (await card()).seconds;
      await laid(first.id);
      m.leaf = await now();
      await page.mouse.move(8, H - 8);
      await page.waitForTimeout(1000);
      let onTo = null;
      let secondsOn = Number.NaN;
      if (fl.next) {
        const second = await spotOf(fl.next, first.id);
        if (!second) {
          fail(
            `${fl.name}: the second ship cannot be clicked from the first's card`,
          );
          await page.evaluate(() => window.__frames.stop());
          await page.keyboard.press("Escape");
          await backHome();
          return;
        }
        onTo = second.id;
        await page.mouse.move(second.spot[0], second.spot[1]);
        await page.waitForTimeout(200);
        m.on = await now();
        await page.mouse.click(second.spot[0], second.spot[1]);
        await page.waitForFunction(
          () => window.__fleets.card().phase === 1,
          null,
          { timeout: 10_000, polling: "raf" },
        );
        await atView();
        m.onView = await now();
        secondsOn = (await card()).seconds;
        await laid(second.id);
        m.onLeaf = await now();
        await page.mouse.move(8, H - 8);
        await page.waitForTimeout(1000);
      }
      m.close = await now();
      await page.keyboard.press("Escape");
      const secondsBack = (await card()).seconds;
      // (The caption, the date line and the chapter marker come back within
      // the glide back: watched from the close, beside it.)
      const groundAt = groundWhole().then(() => now());
      await backHome();
      m.back = await now();
      m.ground = await groundAt;
      await page.waitForTimeout(300);
      const run = await page.evaluate(() => window.__frames.stop());
      const parts = [
        ["whole", run.t0, run.t1],
        ["the glide to her", m.click, m.atView],
        ["her leaf in", m.atView, m.leaf],
        ...(fl.next
          ? [
              ["open", m.leaf, m.on],
              [`on to ${onTo}`, m.on, m.onView],
              ["her leaf in", m.onView, m.onLeaf],
              ["open", m.onLeaf, m.close],
            ]
          : [["open", m.leaf, m.close]]),
        ["the glide back", m.close, m.back],
        ...(m.ground > m.back
          ? [["the page's own after it", m.back, m.ground]]
          : []),
      ];
      const got = parts.map(([what, a, b]) => ({
        what,
        ms: b - a,
        ...stats(run, a, b),
      }));
      const whole = got[0];
      result.steps.push({
        mode: "fly",
        flight: fl.name,
        onTo,
        gpuTimer: gpu,
        seconds: { in: secondsIn, on: secondsOn, back: secondsBack },
        parts: got,
      });
      console.log(
        `  ${fl.name}${onTo && fl.next === "any" ? ` (on to ${onTo})` : ""}: the glide to her ${secondsIn.toFixed(3)} s${fl.next ? `, on ${secondsOn.toFixed(3)} s` : ""}, back ${secondsBack.toFixed(3)} s; the caption, the date line and the chapter marker whole ${((m.ground - m.close) / 1000).toFixed(2)} s after the close, the camera back ${((m.back - m.close) / 1000).toFixed(2)} s after it`,
      );
      for (const g of got)
        console.log(
          `    ${g.what.padEnd(20)} ${(g.ms / 1000).toFixed(2).padStart(5)} s | ${row(g)}`,
        );
      if (!gpu || gpuShort(whole))
        fail(
          `${fl.name}: the GPU timer answered for ${whole.gpuTimed} of ${whole.frames} frames`,
        );
      hold(fl.name, whole);
    });
  }
}

if (MODES.has("card")) {
  console.log(
    `\ncard: opened by a click, closed by "Close", by Escape and by a click on the open sea: the caption out and her leaf in, a second open, the leaf out and the caption back\n  card, closed by: stretch | ${HEAD}`,
  );
  const ways = ["Close", "Escape", "a click on the sea"];
  for (const [i, c] of flights(CARDS).entries()) {
    const way = ways[i % ways.length];
    await step(`card ${c.name} ${way}`, 180, async () => {
      await to(c.screen);
      const at = await spotOf(c.ship);
      if (!at) {
        fail(`${c.name}: she cannot be clicked from that screen`);
        return;
      }
      await page.mouse.move(at.spot[0], at.spot[1]);
      await page.waitForTimeout(400);
      const gpu = await page.evaluate(() => window.__frames.start());
      await page.waitForTimeout(300);
      const m = { click: await now() };
      await page.mouse.click(at.spot[0], at.spot[1]);
      await atView();
      m.atView = await now();
      await laid(at.id);
      m.leaf = await now();
      await page.mouse.move(8, H - 8);
      await page.waitForTimeout(1000);
      m.close = await now();
      if (way === "Close")
        await page.locator("[data-el=ship-card-close]").click();
      else if (way === "Escape") await page.keyboard.press("Escape");
      else {
        const sea = await page.evaluate(() => {
          const f = window.__fleets;
          const h = window.innerHeight;
          const leaf = document
            .querySelector("[data-el=ship-card]")
            ?.getBoundingClientRect();
          for (let x = 30; x < window.innerWidth - 30; x += 40) {
            if (leaf && x >= leaf.left - 4 && x <= leaf.right + 4) continue;
            if (f.shipAt(x, h - 30) === null) return [x, h - 30];
          }
          return null;
        });
        if (!sea) {
          fail(`${c.name}: no point of open sea to click`);
          await page.keyboard.press("Escape");
        } else await page.mouse.click(sea[0], sea[1]);
      }
      // (The caption, the date line and the chapter marker come back within
      // the glide back: watched from the close, beside it.)
      const groundAt = groundWhole().then(() => now());
      await backHome();
      m.back = await now();
      m.ground = await groundAt;
      await page.waitForTimeout(300);
      const run = await page.evaluate(() => window.__frames.stop());
      const parts = [
        ["whole", run.t0, run.t1],
        ["the caption out, the glide", m.click, m.atView],
        ["her leaf in", m.atView, m.leaf],
        ["open", m.leaf, m.close],
        ["the leaf out, the glide back", m.close, m.back],
        ...(m.ground > m.back
          ? [["the caption after it", m.back, m.ground]]
          : []),
      ];
      const got = parts.map(([what, a, b]) => ({
        what,
        ms: b - a,
        ...stats(run, a, b),
      }));
      result.steps.push({
        mode: "card",
        card: c.name,
        way,
        gpuTimer: gpu,
        parts: got,
      });
      console.log(
        `  ${c.name}, closed by ${way}: the caption, the date line and the chapter marker whole ${((m.ground - m.close) / 1000).toFixed(2)} s after the close, the camera back ${((m.back - m.close) / 1000).toFixed(2)} s after it`,
      );
      for (const g of got)
        console.log(
          `    ${g.what.padEnd(28)} ${(g.ms / 1000).toFixed(2).padStart(5)} s | ${row(g)}`,
        );
      if (!gpu || gpuShort(got[0]))
        fail(
          `${c.name}: the GPU timer answered for ${got[0].gpuTimed} of ${got[0].frames} frames`,
        );
      hold(`${c.name} (${way})`, got[0]);
    });
  }
}

if (MODES.has("budget")) {
  console.log(
    `\nbudget: a card open and at rest; the page's own frames, ${SWEEPS} sweeps of ${FRAMES} (the best sweep's main thread p95 under ${MAIN_MS} ms and its intervals' p95 under ${INTERVAL_P95_MS}, the tests' method; no late frame and no long task in any sweep); the chart's own frames (__fleets.bench, ${BENCH} after ${SKIP}: GPU p95 at most ${GPU_MS} ms, CPU p95 at most ${CPU_MS})\n  card: sweep | ${HEAD}`,
  );
  for (const c of flights(BUDGET)) {
    await step(`budget ${c.name}`, 240, async () => {
      await to(c.screen);
      const at = await spotOf(c.ship);
      if (!at) {
        fail(`${c.name}: she cannot be clicked from that screen`);
        return;
      }
      await page.mouse.move(at.spot[0], at.spot[1]);
      await page.waitForTimeout(300);
      await page.mouse.click(at.spot[0], at.spot[1]);
      await laid(at.id);
      await page.mouse.move(8, H - 8);
      await settle();
      const sweeps = [];
      for (let k = 0; k < SWEEPS; k++) {
        const gpu = await page.evaluate(() => window.__frames.start());
        await page.waitForFunction(
          (n) => window.__frames.frames.length >= n,
          FRAMES,
          { timeout: 60_000, polling: 100 },
        );
        const run = await page.evaluate(() => window.__frames.stop());
        const s = stats(run);
        sweeps.push({ gpuTimer: gpu, ...s });
        console.log(`  ${c.name.padEnd(26)} ${k + 1} | ${row(s)}`);
        await page.waitForTimeout(300);
      }
      const r = await page.evaluate(
        (k) => window.__fleets.bench(k, undefined, undefined, false),
        BENCH + SKIP,
      );
      const g = r.gpu.slice(SKIP);
      const cpu = r.cpu.slice(SKIP);
      const chart = {
        gpuMedian: quantile(g, 0.5),
        gpuP95: quantile(g, 0.95),
        gpuMax: g.length ? Math.max(...g) : Number.NaN,
        cpuMedian: quantile(cpu, 0.5),
        cpuP95: quantile(cpu, 0.95),
        cpuMax: cpu.length ? Math.max(...cpu) : Number.NaN,
        gpuFrames: g.length,
      };
      const still = await card();
      await page.keyboard.press("Escape");
      await backHome();
      await groundWhole();
      const best = sweeps.reduce((a, b) => (b.mainP95 < a.mainP95 ? b : a));
      result.steps.push({
        mode: "budget",
        card: c.name,
        sweeps,
        chart,
        open: still,
      });
      console.log(
        `  ${c.name.padEnd(26)}   the chart's own frames: GPU med ${f2(chart.gpuMedian)} p95 ${f2(chart.gpuP95)} max ${f2(chart.gpuMax)} | CPU med ${f2(chart.cpuMedian)} p95 ${f2(chart.cpuP95)} max ${f2(chart.cpuMax)}; the best sweep: main p95 ${f2(best.mainP95)} ms, intervals p95 ${f2(best.intervalP95)}; the card still open through the bench: ${still.id === at.id && still.phase === 2}`,
      );
      if (still.id !== at.id || still.phase !== 2)
        fail(
          `${c.name}: her card was not open through the bench (${JSON.stringify(still)})`,
        );
      if (chart.gpuFrames < GPU_TIMED_LEAST * BENCH)
        fail(
          `${c.name}: the chart's GPU timer answered for ${chart.gpuFrames} of ${BENCH} frames`,
        );
      if (!(chart.gpuP95 <= GPU_MS))
        fail(
          `${c.name}: the chart's GPU p95 ${f2(chart.gpuP95)} ms, over ${GPU_MS}`,
        );
      if (!(chart.cpuP95 <= CPU_MS))
        fail(
          `${c.name}: the chart's CPU p95 ${f2(chart.cpuP95)} ms, over ${CPU_MS}`,
        );
      if (!(best.mainP95 < MAIN_MS))
        fail(
          `${c.name}: the main thread p95 ${f2(best.mainP95)} ms with her card open, not under ${MAIN_MS}`,
        );
      if (!(best.intervalP95 < INTERVAL_P95_MS))
        fail(
          `${c.name}: the intervals' p95 ${f2(best.intervalP95)} ms, not under ${INTERVAL_P95_MS}`,
        );
      for (const [k, s] of sweeps.entries()) {
        if (!s.gpuTimer || gpuShort(s))
          fail(
            `${c.name}, sweep ${k + 1}: the GPU timer answered for ${s.gpuTimed} of ${s.frames} frames`,
          );
        hold(`${c.name}, sweep ${k + 1}`, s);
      }
    });
  }
}

if (MODES.has("index")) {
  const INDEX_AT = list(process.env.INDEX_AT, "10.8,14.2,12.6").map(Number);
  const INDEX_FLIES = list(
    process.env.INDEX_FLIES,
    "10.8:neptuno,14.2:africa,15.7:mont-blanc",
  );
  const indexIn = () =>
    page.waitForFunction(
      () => {
        const leaf = document.querySelector("[data-el=ship-index]");
        return (
          window.__fleetsIndex?.state().shown === true &&
          leaf !== null &&
          Number(getComputedStyle(leaf).opacity) > 0.999
        );
      },
      null,
      { timeout: 30_000, polling: "raf" },
    );
  // (Gone, and the scroll let go: it waits for the wheel to be still.)
  const indexGone = () =>
    page.waitForFunction(
      () =>
        document.querySelector("[data-el=ship-index]") === null &&
        window.__fleetsIndex?.state().open === false &&
        window.__fleets.card().held === false,
      null,
      { timeout: 30_000, polling: "raf" },
    );
  /** The middle of the running head, or of a name in the open leaf. */
  const middle = (selector) =>
    page.evaluate((s) => {
      const r = document.querySelector(s)?.getBoundingClientRect();
      return r && r.width > 0
        ? [r.left + r.width / 2, r.top + r.height / 2]
        : null;
    }, selector);
  const HEAD_WORD = "#fleets [data-el=index-word]";
  /** The pointer onto the running head, the record begun, the click, the leaf in. Null where the head cannot be clicked. */
  const openIndex = async (m) => {
    const at = await middle(HEAD_WORD);
    if (!at) return null;
    await page.mouse.move(at[0], at[1]);
    await page.waitForTimeout(400);
    const gpu = await page.evaluate(() => window.__frames.start());
    await page.waitForTimeout(300);
    m.click = await now();
    await page.mouse.click(at[0], at[1]);
    await indexIn();
    m.leaf = await now();
    return { gpu };
  };

  console.log(
    `\nindex: the index of the ships opened by a click on its running head and closed in turn by "Close", by Escape and by a click on the open sea: its leaf in, a second open, its leaf out and the scroll let go\n  screen, closed by: stretch | ${HEAD}`,
  );
  const ways = ["Close", "Escape", "a click on the sea"];
  for (const [i, screen] of INDEX_AT.entries()) {
    const way = ways[i % ways.length];
    const name = `the index at ${screen}`;
    await step(`index ${screen} ${way}`, 180, async () => {
      await to(screen);
      const m = {};
      const begun = await openIndex(m);
      if (!begun) {
        fail(`${name}: the running head cannot be clicked there`);
        return;
      }
      await page.mouse.move(8, H - 8);
      await page.waitForTimeout(1000);
      m.close = await now();
      if (way === "Close")
        await page.locator("[data-el=ship-index-close]").click();
      else if (way === "Escape") await page.keyboard.press("Escape");
      else {
        const sea = await page.evaluate(() => {
          const f = window.__fleets;
          const h = window.innerHeight;
          const leaf = document
            .querySelector("[data-el=ship-index]")
            ?.getBoundingClientRect();
          for (let x = 30; x < window.innerWidth - 30; x += 40) {
            if (leaf && x >= leaf.left - 4 && x <= leaf.right + 4) continue;
            if (f.shipAt(x, h - 30) === null) return [x, h - 30];
          }
          return null;
        });
        if (!sea) {
          fail(`${name}: no point of open sea to click`);
          await page.keyboard.press("Escape");
        } else await page.mouse.click(sea[0], sea[1]);
      }
      await indexGone();
      m.gone = await now();
      await page.waitForTimeout(300);
      const run = await page.evaluate(() => window.__frames.stop());
      const parts = [
        ["whole", run.t0, run.t1],
        ["its leaf in", m.click, m.leaf],
        ["open", m.leaf, m.close],
        ["its leaf out, the scroll let go", m.close, m.gone],
      ];
      const got = parts.map(([what, a, b]) => ({
        what,
        ms: b - a,
        ...stats(run, a, b),
      }));
      result.steps.push({
        mode: "index",
        index: screen,
        way,
        gpuTimer: begun.gpu,
        parts: got,
      });
      console.log(`  ${name}, closed by ${way}:`);
      for (const g of got)
        console.log(
          `    ${g.what.padEnd(32)} ${(g.ms / 1000).toFixed(2).padStart(5)} s | ${row(g)}`,
        );
      if (!begun.gpu || gpuShort(got[0]))
        fail(
          `${name}: the GPU timer answered for ${got[0].gpuTimed} of ${got[0].frames} frames`,
        );
      hold(`${name} (${way})`, got[0]);
    });
  }

  console.log(
    `\nindex, the flight: a click on the running head, its leaf, a click on a name of a ship the passes never show, the index out and the glide to her, her leaf, a second open, Escape, the glide back\n  flight: stretch | ${HEAD}`,
  );
  for (const fl of flights(INDEX_FLIES)) {
    await step(`index fly ${fl.name}`, 180, async () => {
      await to(fl.screen);
      const m = {};
      const begun = await openIndex(m);
      if (!begun) {
        fail(`${fl.name}: the running head cannot be clicked there`);
        return;
      }
      const her = await middle(
        `[data-el=ship-index-name][data-ship="${fl.ship}"]`,
      );
      if (!her) {
        fail(`${fl.name}: her name is not in the index`);
        await page.evaluate(() => window.__frames.stop());
        await page.keyboard.press("Escape");
        await indexGone();
        return;
      }
      await page.mouse.move(her[0], her[1]);
      await page.waitForTimeout(300);
      m.pick = await now();
      await page.mouse.click(her[0], her[1]);
      await atView();
      m.atView = await now();
      const secondsIn = (await card()).seconds;
      await laid(fl.ship);
      m.cardIn = await now();
      await page.mouse.move(8, H - 8);
      await page.waitForTimeout(1000);
      m.close = await now();
      await page.keyboard.press("Escape");
      const secondsBack = (await card()).seconds;
      const groundAt = groundWhole().then(() => now());
      await backHome();
      m.back = await now();
      m.ground = await groundAt;
      await page.waitForTimeout(300);
      const run = await page.evaluate(() => window.__frames.stop());
      const parts = [
        ["whole", run.t0, run.t1],
        ["the index's leaf in", m.click, m.leaf],
        ["the index out, the glide to her", m.pick, m.atView],
        ["her leaf in", m.atView, m.cardIn],
        ["open", m.cardIn, m.close],
        ["the glide back", m.close, m.back],
        ...(m.ground > m.back
          ? [["the page's own after it", m.back, m.ground]]
          : []),
      ];
      const got = parts.map(([what, a, b]) => ({
        what,
        ms: b - a,
        ...stats(run, a, b),
      }));
      result.steps.push({
        mode: "index-fly",
        flight: fl.name,
        gpuTimer: begun.gpu,
        seconds: { in: secondsIn, back: secondsBack },
        parts: got,
      });
      console.log(
        `  ${fl.name}, from the index: the glide to her ${secondsIn.toFixed(3)} s, back ${secondsBack.toFixed(3)} s; the caption, the date line and the chapter marker whole ${((m.ground - m.close) / 1000).toFixed(2)} s after the close`,
      );
      for (const g of got)
        console.log(
          `    ${g.what.padEnd(32)} ${(g.ms / 1000).toFixed(2).padStart(5)} s | ${row(g)}`,
        );
      if (!begun.gpu || gpuShort(got[0]))
        fail(
          `${fl.name}: the GPU timer answered for ${got[0].gpuTimed} of ${got[0].frames} frames`,
        );
      hold(`${fl.name} (from the index)`, got[0]);
    });
  }

  console.log(
    `\nindex, the budget: the index's leaf open and at rest; the page's own frames, ${SWEEPS} sweeps of ${FRAMES} (the best sweep's main thread p95 under ${MAIN_MS} ms and its intervals' p95 under ${INTERVAL_P95_MS}; no late frame and no long task in any sweep); the chart's own frames (__fleets.bench, ${BENCH} after ${SKIP}: GPU p95 at most ${GPU_MS} ms, CPU p95 at most ${CPU_MS})\n  screen: sweep | ${HEAD}`,
  );
  for (const screen of INDEX_AT) {
    const name = `the index open at ${screen}`;
    await step(`index budget ${screen}`, 240, async () => {
      await to(screen);
      const at = await middle(HEAD_WORD);
      if (!at) {
        fail(`${name}: the running head cannot be clicked there`);
        return;
      }
      await page.mouse.move(at[0], at[1]);
      await page.waitForTimeout(300);
      await page.mouse.click(at[0], at[1]);
      await indexIn();
      await page.mouse.move(8, H - 8);
      await settle();
      const sweeps = [];
      for (let k = 0; k < SWEEPS; k++) {
        const gpu = await page.evaluate(() => window.__frames.start());
        await page.waitForFunction(
          (n) => window.__frames.frames.length >= n,
          FRAMES,
          { timeout: 60_000, polling: 100 },
        );
        const run = await page.evaluate(() => window.__frames.stop());
        const s = stats(run);
        sweeps.push({ gpuTimer: gpu, ...s });
        console.log(`  ${name.padEnd(26)} ${k + 1} | ${row(s)}`);
        await page.waitForTimeout(300);
      }
      const r = await page.evaluate(
        (k) => window.__fleets.bench(k, undefined, undefined, false),
        BENCH + SKIP,
      );
      const g = r.gpu.slice(SKIP);
      const cpu = r.cpu.slice(SKIP);
      const chart = {
        gpuMedian: quantile(g, 0.5),
        gpuP95: quantile(g, 0.95),
        gpuMax: g.length ? Math.max(...g) : Number.NaN,
        cpuMedian: quantile(cpu, 0.5),
        cpuP95: quantile(cpu, 0.95),
        cpuMax: cpu.length ? Math.max(...cpu) : Number.NaN,
        gpuFrames: g.length,
      };
      const still = await page.evaluate(
        () => window.__fleetsIndex?.state().shown === true,
      );
      await page.keyboard.press("Escape");
      await indexGone();
      const best = sweeps.reduce((a, b) => (b.mainP95 < a.mainP95 ? b : a));
      result.steps.push({ mode: "index-budget", index: screen, sweeps, chart });
      console.log(
        `  ${name.padEnd(26)}   the chart's own frames: GPU med ${f2(chart.gpuMedian)} p95 ${f2(chart.gpuP95)} max ${f2(chart.gpuMax)} | CPU med ${f2(chart.cpuMedian)} p95 ${f2(chart.cpuP95)} max ${f2(chart.cpuMax)}; the best sweep: main p95 ${f2(best.mainP95)} ms, intervals p95 ${f2(best.intervalP95)}; the leaf still open through the bench: ${still}`,
      );
      if (!still) fail(`${name}: the leaf was not open through the bench`);
      if (chart.gpuFrames < GPU_TIMED_LEAST * BENCH)
        fail(
          `${name}: the chart's GPU timer answered for ${chart.gpuFrames} of ${BENCH} frames`,
        );
      if (!(chart.gpuP95 <= GPU_MS))
        fail(
          `${name}: the chart's GPU p95 ${f2(chart.gpuP95)} ms, over ${GPU_MS}`,
        );
      if (!(chart.cpuP95 <= CPU_MS))
        fail(
          `${name}: the chart's CPU p95 ${f2(chart.cpuP95)} ms, over ${CPU_MS}`,
        );
      if (!(best.mainP95 < MAIN_MS))
        fail(
          `${name}: the main thread p95 ${f2(best.mainP95)} ms with the leaf open, not under ${MAIN_MS}`,
        );
      if (!(best.intervalP95 < INTERVAL_P95_MS))
        fail(
          `${name}: the intervals' p95 ${f2(best.intervalP95)} ms, not under ${INTERVAL_P95_MS}`,
        );
      for (const [k, s] of sweeps.entries()) {
        if (!s.gpuTimer || gpuShort(s))
          fail(
            `${name}, sweep ${k + 1}: the GPU timer answered for ${s.gpuTimed} of ${s.frames} frames`,
          );
        hold(`${name}, sweep ${k + 1}`, s);
      }
    });
  }
}

if (errors.length) {
  problems.push(`page errors: ${errors.join("; ")}`);
  console.log(`\nNOT MET: page errors: ${errors.join("; ")}`);
}
console.log(
  `\ncard-measure ${W}x${H}@${S}: ${problems.length ? `${problems.length} not met${NUMBERS ? " (numbers only at this size)" : ""}` : "every condition met"}`,
);
await finish(problems.length && (!NUMBERS || errors.length) ? 1 : 0);
