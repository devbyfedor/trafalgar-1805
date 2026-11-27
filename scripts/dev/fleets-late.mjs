// Scene 3 on the site: where a reader's first pass through it has its late
// frames. A fresh page, the wheel through Lenis at SPEED px a second from
// FROM to TO of the scene's scroll (under 0: back in scene 2), and every
// frame over LATE ms after the last by the page's own clock, with the
// scene's screen and the clock there, the drawings waiting, and the long
// tasks. Development only.
//   node scripts/dev/fleets-late.mjs [out.json]
// BASE (http://127.0.0.1:4180), W, H, S (1280, 720, 1.5), QUALITY (0),
// QUERY, SPEED (300), FROM (-0.2), TO (1), LATE (25). WARM=1: the stretch is
// scrolled once first and come back to, with the layers' making held back
// (the page opened with &approach=2), so scene 2's own first-pass costs on
// a fresh page (27 frames late in its last stretch here) are out of the
// way; then the making is let go (ARM=1, the scene's own p) or still held
// (ARM=0: scene 2's frames alone, for comparison), and the pass recorded.
// It prints how far the page scrolled, and exits 1 if under MIN_SCROLLED
// (0.97) of the way when the last turn was sent, or on any page error.
import { writeFile } from "node:fs/promises";
import { chromium } from "@playwright/test";

const base = process.env.BASE ?? "http://127.0.0.1:4180";
const W = Number(process.env.W ?? 1280);
const H = Number(process.env.H ?? 720);
const S = Number(process.env.S ?? 1.5);
const SPEED = Number(process.env.SPEED ?? 300);
const FROM = Number(process.env.FROM ?? -0.2);
const TO = Number(process.env.TO ?? 1);
const LATE = Number(process.env.LATE ?? 25);
const browser = await chromium.launch({ channel: "chromium" });
const page = await (
  await browser.newContext({
    viewport: { width: W, height: H },
    deviceScaleFactor: S,
  })
).newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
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
const [y0, y1] = await page.evaluate(
  ([a, b]) => [window.__fleets.scrollFor(a), window.__fleets.scrollFor(b)],
  [FROM, TO],
);
/** The wheel from `from` to `to`; what the page had scrolled when its last turn was sent, and at rest after, px. */
const wheel = async (from, to) => {
  const total = Math.abs(to - from);
  const sign = Math.sign(to - from);
  const y0 = await page.evaluate(() => window.scrollY);
  let sent = 0;
  const t0 = Date.now();
  while (sent < total - 0.5) {
    await page.waitForTimeout(16);
    const due = Math.min(total, (SPEED * (Date.now() - t0)) / 1000);
    const d = due - sent;
    if (d < 1 && due < total) continue;
    await page.mouse.wheel(0, sign * d * S);
    sent += d;
  }
  const atEnd = Math.abs((await page.evaluate(() => window.scrollY)) - y0);
  await page.waitForTimeout(1500);
  const atRest = Math.abs((await page.evaluate(() => window.scrollY)) - y0);
  return { atEnd, atRest, seconds: (Date.now() - t0) / 1000 - 1.5 };
};
// A pass counts only if the wheel carried the page the way asked (as
// pass-measure.mjs's MIN_SCROLLED): a page that stood still has only even
// frames (stage A's review, 5.2).
const MIN_SCROLLED = Number(process.env.MIN_SCROLLED ?? 0.97);
const toStart = async () => {
  await page.evaluate((y) => {
    window.__lenis.scrollTo(y, { immediate: true, force: true });
  }, y0);
  await page.waitForTimeout(3000);
};
await toStart();
await page.mouse.move(W / 2, H / 2);
if (process.env.WARM === "1") {
  // (Not past the join: scene 3's own frames would make the layers.)
  const hold = await page.evaluate(() => window.__fleets.scrollFor(0.03));
  await wheel(y0, Math.min(y1, hold));
  await toStart();
  if (process.env.ARM !== "0")
    await page.evaluate(() => window.__fleets.setApproach());
}
const made0 = await page.evaluate(() => window.__fleets.state().made);
await page.mouse.move(W / 2, H / 2);
await page.evaluate((late) => {
  const rec = { frames: 0, late: [], tasks: [], last: 0, on: true };
  window.__late = rec;
  new PerformanceObserver((list) => {
    for (const e of list.getEntries())
      rec.tasks.push([e.startTime, e.duration]);
  }).observe({ entryTypes: ["longtask"] });
  const tick = (t) => {
    if (!rec.on) return;
    if (rec.last && t - rec.last > late) {
      const f = window.__fleets;
      const st = f.state();
      rec.late.push({
        // The page's clock at the late frame and at the one before it: a
        // step of the making whose own time lies between them is its cause.
        t,
        from: rec.last,
        ms: t - rec.last,
        screens: st.screens,
        roadP: st.roadP,
        clock: f.clock(),
        made: st.made,
        active: st.active,
        queued: f.sprites ? f.sprites.queued + f.sprites.inFlight : -1,
      });
    }
    rec.last = t;
    rec.frames++;
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}, LATE);
const total = Math.abs(y1 - y0);
const moved = await wheel(y0, y1);
const rec = await page.evaluate(() => {
  window.__late.on = false;
  return window.__late;
});
console.log(
  `build ${buildId} at ${base}; ${W}x${H} at ${S}; a fresh page, the wheel at ${SPEED} px/s from ${FROM} to ${TO} of scene 3's scroll (${(total / H).toFixed(1)} screens); the layers made before the pass: ${made0}`,
);
console.log(
  `the page scrolled ${moved.atEnd.toFixed(0)} of ${total.toFixed(0)} px (${((100 * moved.atEnd) / total).toFixed(1)} %) when the last turn was sent, ${((100 * moved.atRest) / total).toFixed(1)} % at rest; ${(moved.atEnd / moved.seconds).toFixed(0)} px/s measured for ${SPEED} asked`,
);
let failed = false;
if (moved.atEnd < MIN_SCROLLED * total) {
  console.log(
    `FAILED: the page scrolled under ${100 * MIN_SCROLLED} % of the way when the last turn was sent: the wheel did not carry the pass, and its frames are not a reader's`,
  );
  failed = true;
}
console.log(
  `${rec.frames} frames, ${rec.late.length} over ${LATE} ms, ${rec.tasks.length} long tasks${rec.tasks.length ? ` (the longest ${Math.max(...rec.tasks.map((t) => t[1])).toFixed(0)} ms)` : ""}`,
);
for (const l of rec.late)
  console.log(
    `  ${l.ms.toFixed(1)} ms at ${l.screens > 0 ? `${l.screens.toFixed(2)} screens of scene 3 (${l.clock.toFixed(2)} h)` : `scene 2's p ${l.roadP.toFixed(4)}`} (the page's clock ${l.from.toFixed(0)} to ${l.t.toFixed(0)} ms); layers made ${l.made}, on ${l.active}, drawings waiting ${l.queued}`,
  );
const made = await page.evaluate(() => ({
  steps: window.__fleets.madeMs?.() ?? [],
  primeMs: window.__fleets.primeMs(),
}));
// Each step's main thread's ms, and (builds from session 59 on) the page's
// clock at its end, with a mark where a late frame's interval holds it.
console.log(
  `the layers' making, the main thread's ms a step${made.steps.some((s) => s.length > 2) ? " (ended at, by the page's clock; * within a late frame's interval)" : ""}: ${made.steps
    .map(([n, ms, at]) =>
      at === undefined
        ? `${n} ${ms.toFixed(0)}`
        : `${n} ${ms.toFixed(1)} (${at.toFixed(0)}${rec.late.some((l) => at - ms < l.t && at > l.from - 17) ? " *" : ""})`,
    )
    .join(
      "; ",
    )}; the atlas written in idle slices over ${made.primeMs.toFixed(0)} ms`,
);
if (process.argv[2])
  await writeFile(
    process.argv[2],
    JSON.stringify({ buildId, moved, total, rec }, null, 1),
  );
if (errors.length) {
  console.log(`FAILED: page errors:\n  ${errors.join("\n  ")}`);
  failed = true;
}
await browser.close();
// Exit 1 on a pass the wheel did not carry or a page error (it ended 0
// whatever happened: stage A's review, 5.2).
process.exit(failed ? 1 : 0);
