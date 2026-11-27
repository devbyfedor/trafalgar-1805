// Scene 3 on the site (A4 part 1): its join with scene 2 and its frames.
// Development only; not `npm run screenshots`.
//   node scripts/dev/fleets-check.mjs join <out-dir>
//     The join, proven by frames: the page shot a little before scene 2's
//     end (scene 2's own frame) and a little after it (scene 3's first
//     frames), the two compared pixel by pixel; and, as a reference, the
//     chart's own pixels read back in the page, scene 2's last frame
//     against scene 3's at points of its join (`__fleets.joinDiffer`), at
//     one time of the clock, beside the read's own noise (JOIN_READS pairs
//     of scene 2's last frame against itself, 100). Exit 1 if any pixel of
//     the page's frames differs, or a reading of the join differs outside
//     the read's own noise (stage A's review, 1.1).
//   node scripts/dev/fleets-check.mjs shots <out-dir> [p ...]
//     Frames at points of the scene's scroll (0 the join, 1 the end), each
//     once its drawings have settled, with the ships in the frame.
//   node scripts/dev/fleets-check.mjs card <out-dir>
//     The closing card after the scene: the page's end.
// BASE (http://127.0.0.1:3000), W, H, S (1280, 720, 1.5), QUALITY (0),
// QUERY (more of the page's query).
import { mkdir } from "node:fs/promises";
import path from "node:path";
import { chromium } from "@playwright/test";
import sharp from "sharp";

const base = process.env.BASE ?? "http://127.0.0.1:3000";
const [mode, outDir, ...rest] = process.argv.slice(2);
if (!mode || !outDir) {
  console.log(
    "usage: node scripts/dev/fleets-check.mjs join|shots|card <out-dir> [p ...]",
  );
  process.exit(1);
}
const W = Number(process.env.W ?? 1280);
const H = Number(process.env.H ?? 720);
const S = Number(process.env.S ?? 1.5);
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
page.on("console", (m) => {
  if (m.type() === "error") errors.push(m.text());
});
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
console.log(`build ${buildId} at ${base}; ${W}x${H} at ${S}`);
let failed = false;

const scrollTo = async (y) => {
  await page.evaluate((to) => {
    if (window.__lenis)
      window.__lenis.scrollTo(to, { immediate: true, force: true });
    else window.scrollTo(0, to);
  }, y);
};
/** Waits until the scrub has come to rest and the drawings' queue is empty. */
const settle = async (ms = 1400) => {
  await page.waitForTimeout(ms);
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
  await page.waitForTimeout(500);
};
/** Waits until the page's frame stands: two shots 0.4 s apart the same to the pixel (scene 2's lanterns settle for some seconds after a jump). */
const stand = async () => {
  let last = null;
  for (let k = 0; k < 40; k++) {
    const { data } = await sharp(await page.screenshot())
      .removeAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });
    if (last && Buffer.compare(last, data) === 0) return k;
    last = data;
    await page.waitForTimeout(400);
  }
  return -1;
};
const raw = async (file) => {
  const png = await page.screenshot({ path: file });
  const { data, info } = await sharp(png)
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  return { data, info };
};
const differ = (a, b) => {
  let n = 0;
  let worst = 0;
  for (let o = 0; o < a.data.length; o += 3) {
    const d = Math.max(
      Math.abs(a.data[o] - b.data[o]),
      Math.abs(a.data[o + 1] - b.data[o + 1]),
      Math.abs(a.data[o + 2] - b.data[o + 2]),
    );
    if (d > 0) n++;
    if (d > worst) worst = d;
  }
  return { n, worst };
};

if (mode === "join") {
  const join = await page.evaluate(() => window.__fleets.scrollFor(0));
  const vh = await page.evaluate(() => window.innerHeight);
  console.log(
    `the join at scroll ${join.toFixed(1)} px (scene 2's story ends there; ${(join / vh).toFixed(2)} screens down the page)`,
  );
  // Scene 2's last frame: its very end (p 1, scene 3's scroll at 0: scene
  // 2 draws it), at rest.
  await scrollTo(join);
  await settle();
  const stood = await stand();
  console.log(
    stood < 0
      ? "scene 2's last frame did not come to rest in 16 s"
      : `scene 2's last frame at rest (the same to the pixel in two shots 0.4 s apart, after ${stood} tries)`,
  );
  const before = await page.evaluate(() => ({
    screens: window.__fleets.state().screens,
    active: window.__fleets.state().active,
    y: window.scrollY,
  }));
  const a = await raw(path.join(outDir, "join-scene2-last.png"));
  if (before.screens !== 0) {
    console.log(
      `FAILED: at scene 2's end scene 3's scroll reads ${before.screens}, not 0: the frame there is not scene 2's own`,
    );
    failed = true;
  }
  // Scene 3's first frames: on from scene 2's end, at rest, the page come
  // to as a reader comes to it, from scene 2's last frame (scene 2's own
  // last frames depend on the way they are come to: its lanterns settle a
  // pixel apart after a jump and after a step; decisions.md).
  const rows = [];
  for (const [name, px] of [
    ["first", 1],
    ["first-plus-3", 3],
    ["first-plus-40", 40],
  ]) {
    await scrollTo(join + px);
    await settle();
    await stand();
    const st = await page.evaluate(() => ({
      screens: window.__fleets.state().screens,
      y: window.scrollY,
    }));
    const b = await raw(path.join(outDir, `join-scene3-${name}.png`));
    const d = differ(a, b);
    rows.push({ name, px, ...st, ...d });
  }
  // And back: scene 2's last frame again.
  await scrollTo(join);
  await settle();
  await stand();
  const back = differ(a, await raw(path.join(outDir, "join-scene2-again.png")));
  console.log(
    `scene 2's last frame: scroll ${before.y.toFixed(1)}, scene 3's screens ${before.screens} (0: scene 2 draws); back at it from scene 3: ${back.n} pixels differ`,
  );
  if (back.n !== 0) failed = true;
  // The chart's own pixels read back in the page (`joinDiffer`), at one
  // time of the clock: scene 2's last frame against scene 3's through its
  // join. A reference beside the page's frames, which judge the join (stage
  // A's review, 1.1, and the owner's answer): a read-back of the chart
  // differs from itself now and then in one pixel, at a stroke's edge on
  // the far coast (on Intel Arc; never in software, never in the page's
  // own frames, and as often without scene 3's layers). So its noise is
  // measured here, JOIN_READS pairs of scene 2's last frame against itself
  // drawn again the same way, and a reading of the join may differ only
  // where that noise did, and in no more pixels.
  const READS = Number(process.env.JOIN_READS ?? 100);
  const points = [0, 0.001, 0.2, 0.4, 0.6, 0, 0.3, 0.6];
  // JOIN_WAIT (ms): a wait before the readings (session 60's question).
  await page.waitForTimeout(Number(process.env.JOIN_WAIT ?? 0));
  const noise = new Map();
  let noiseMost = 0;
  let noisy = 0;
  const joins = [];
  for (let k = 0; k < READS; k++) {
    const s = points[k % points.length];
    const d = await page.evaluate((q) => window.__fleets.joinDiffer(q), s);
    if (d.own > 0) noisy++;
    noiseMost = Math.max(noiseMost, d.own);
    for (const p of d.ownAll) noise.set(p, (noise.get(p) ?? 0) + 1);
    joins.push({ s, n: d.join, at: d.joinAll, colours: d.joinAt });
  }
  const differing = joins.filter((j) => j.n > 0);
  const outside = joins.filter(
    (j) => j.n > noiseMost || j.at.some((p) => !noise.has(p)),
  );
  // For scale: scene 2's own frame 3 px before its end against its last.
  await scrollTo(join - 3);
  await settle();
  await stand();
  const own = differ(
    a,
    await raw(path.join(outDir, "join-scene2-3px-before.png")),
  );
  console.log(
    `for scale, scene 2's own frame 3 px before its end against its last: ${own.n} pixels differ (the largest step ${own.worst}): scene 2's own`,
  );
  for (const r of rows)
    console.log(
      `scene 3 at +${r.px} px (its scroll at ${r.screens.toFixed(5)} screens): ${r.n} pixels of the page differ from scene 2's last frame (the largest step ${r.worst} of 255)`,
    );
  console.log(
    `the chart's own pixels read back (a reference: the page's frames above judge the join): scene 2's last frame against itself drawn again the same way, ${READS} pairs: ${noisy} differ, in at most ${noiseMost} px${noise.size ? ` (x,y from the bottom left, times: ${[...noise].map(([p, t]) => `${p} ${t}x`).join(", ")})` : ""}; scene 2's last frame against scene 3's within its join, ${READS} readings: ${differing.length} differ${differing.length ? ` (at ${[...new Set(differing.flatMap((j) => j.at))].join(", ")}; the first's colours ${differing[0].colours})` : ""}; outside the read's own noise: ${outside.length}`,
  );
  // The page's first frames of scene 3 must be scene 2's last to the
  // pixel; the chart's own read back may differ only by the read's noise.
  if (rows.some((r) => r.n !== 0)) failed = true;
  if (outside.length) {
    console.log(
      `FAILED: a reading of the join differs outside the read's own noise: ${outside
        .slice(0, 5)
        .map((j) => `at ${j.s}, ${j.n} px (${j.at.slice(0, 4).join(" ")})`)
        .join("; ")}`,
    );
    failed = true;
  }
  // Past the join's hold: how the frame moves on from it (not a failure:
  // the camera has left).
  const after = await page.evaluate(() =>
    [0.6000001, 0.6001, 0.601, 0.62, 0.7, 1].map((s) => [
      s,
      window.__fleets.joinDiffer(s).join,
    ]),
  );
  console.log(
    `past the join, where scene 3's director takes the frame up (its first frame, then the camera leaving), the chart's pixels against scene 2's last frame at one clock: ${after.map(([s, d]) => `${s}: ${d}`).join(", ")}`,
  );
}

if (mode === "shots") {
  const points = (
    rest.length
      ? rest
      : [
          "0",
          "0.06",
          "0.12",
          "0.19",
          "0.26",
          "0.31",
          "0.37",
          "0.45",
          "0.5",
          "0.58",
          "0.62",
          "0.67",
          "0.72",
          "0.78",
          "0.82",
          "0.88",
          "0.95",
          "1",
        ]
  ).map(Number);
  await page.evaluate(() => window.__fleets.rest(true));
  for (const p of points) {
    await page.evaluate((q) => window.__fleets.jump(q), p);
    await settle(900);
    await page.evaluate(() => window.__fleets.rest(true));
    await settle(300);
    const c = await page.evaluate((dpr) => {
      const f = window.__fleets;
      f.record(true, 2);
      return new Promise((done) =>
        requestAnimationFrame(() =>
          requestAnimationFrame(() => {
            const rec = f.record(false);
            const { stride, head, ship, data } = rec;
            const o = (rec.frames - 1) * stride;
            let inFrame = 0;
            let drawn = 0;
            const own = [];
            for (let i = 0; rec.frames && i < (stride - head) / ship; i++) {
              const b = o + head + i * ship;
              if (!data[b + 8]) continue;
              inFrame++;
              if (data[b + 10] > 0.5) drawn++;
              own.push(data[b + 7] / dpr);
            }
            own.sort((x, y) => x - y);
            done({
              inFrame,
              drawn,
              largest: own.length ? own[own.length - 1] : 0,
              over40: own.filter((v) => v >= 40).length,
              clock: f.clock(),
              stats: { gpuMB: f.stats.gpuMB, altitude: f.stats.altitude },
              sprites: f.sprites
                ? { ready: f.sprites.ready, cells: [...f.sprites.cellsUsed] }
                : null,
            });
          }),
        ),
      );
    }, S);
    const hh = Math.floor(c.clock);
    const mm = Math.round((c.clock - hh) * 60);
    const file = path.join(outDir, `fleets-${p.toFixed(3)}.png`);
    await page.screenshot({ path: file });
    console.log(
      `p ${p.toFixed(3)} (${(p * 18).toFixed(2)} screens, ${hh}.${String(mm).padStart(2, "0")}): the eye ${c.stats.altitude} km up; ${c.inFrame} ships in the frame, ${c.drawn} as drawings, ${c.over40} of 40 CSS px or more (the largest ${c.largest.toFixed(0)}); ${c.sprites ? `cells ${c.sprites.cells.join("/")}` : "no drawings' layer"} -> ${file}`,
    );
  }
}

if (mode === "card") {
  const end = await page.evaluate(() =>
    Math.max(0, document.documentElement.scrollHeight - window.innerHeight),
  );
  const last = await page.evaluate(() => window.__fleets.scrollFor(1));
  console.log(
    `scene 3 ends at scroll ${last.toFixed(0)} px; the page ends at ${end.toFixed(0)} px`,
  );
  for (const [name, y] of [
    ["scene3-end", last],
    ["card-rising", last + 0.5 * H],
    ["card", end],
  ]) {
    await scrollTo(y);
    await settle(1800);
    const file = path.join(outDir, `card-${name}.png`);
    await page.screenshot({ path: file });
    const card = await page.evaluate(() => {
      const el = document.querySelector("[data-scene=continued] h2");
      const r = el?.getBoundingClientRect();
      return r ? { top: r.top, bottom: r.bottom, text: el.textContent } : null;
    });
    console.log(
      `${name} at scroll ${y.toFixed(0)}: the card's title ${card ? `"${card.text}" from ${card.top.toFixed(0)} to ${card.bottom.toFixed(0)} px of the window` : "not found"} -> ${file}`,
    );
  }
}

if (errors.length) {
  console.log(`page errors:\n  ${errors.slice(0, 10).join("\n  ")}`);
  failed = true;
}
await browser.close();
process.exit(failed ? 1 : 0);
