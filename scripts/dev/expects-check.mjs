// Scene 4 on the site (A3 part 1): its frames, its join with scene 3, and
// where its text stands against its ships. Development only; not `npm run
// screenshots`.
//   node scripts/dev/expects-check.mjs shots <out-dir> [screen ...]
//     Frames at screens of scene 4's scroll (0 its first, scene 3's last
//     frame; EXPECTS_LENGTH its end), each at rest: the page jumped there,
//     the scrub settled, the far drawings laid, the idle clock held at
//     HOLD seconds (2 by default) so two takes are the same.
//   node scripts/dev/expects-check.mjs join <out-dir>
//     The join, proven by frames: scene 3's last frame (its story's end, the
//     page at rest) against scene 4's first frames (a pixel, three and
//     twenty pixels of scroll on), pixel by pixel, and back. Exit 1 if any
//     pixel differs.
//   node scripts/dev/expects-check.mjs text <out-dir> [screen ...]
//     At each screen: every readable text's line boxes (the chapter marker,
//     the date line, the caption, each at its own opacity, 0.05 and more)
//     against every ship's box as the stage lays it (hull and rig; a box
//     is larger than the ship, so a clear text is surely clear); a text on
//     a ship is a failure. And no ship on another: two ships' boxes of
//     which one holds the other's middle at nearly the same range (within
//     a ship's length) are one ship on another. Exit 1 on either.
// BASE (http://127.0.0.1:3000), W, H, S (1280, 720, 1.5), HOLD (2).

import { mkdir } from "node:fs/promises";
import path from "node:path";
import { chromium } from "@playwright/test";
import sharp from "sharp";

const base = process.env.BASE ?? "http://127.0.0.1:3000";
const [mode, outDir, ...rest] = process.argv.slice(2);
if (!mode || !outDir) {
  console.log(
    "usage: node scripts/dev/expects-check.mjs shots|join|text <out-dir> [screen ...]",
  );
  process.exit(1);
}
const W = Number(process.env.W ?? 1280);
const H = Number(process.env.H ?? 720);
const S = Number(process.env.S ?? 1.5);
const HOLD = Number(process.env.HOLD ?? 2);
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
const foreign = [];
page.on("request", (r) => {
  const u = new URL(r.url());
  if (
    !["127.0.0.1", "localhost"].includes(u.hostname) &&
    u.protocol !== "data:" &&
    u.protocol !== "blob:"
  )
    foreign.push(r.url());
});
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
let failed = false;

const scrollTo = async (y) => {
  await page.evaluate((to) => {
    if (window.__lenis)
      window.__lenis.scrollTo(to, { immediate: true, force: true });
    else window.scrollTo(0, to);
  }, y);
};
/** Scene 4 made: its director loaded and its stage prepared. */
const made = async () => {
  await page.evaluate(() => window.__expects.load());
  await page.waitForFunction(
    () =>
      window.__expects.state().loaded && window.__expects.ready !== undefined,
    null,
    { timeout: 120_000 },
  );
  for (let k = 0; k < 600; k++) {
    const r = await page.evaluate(() => ({
      failed: window.__expects.failed,
      ready: !!window.__expects.stats(),
    }));
    if (r.failed) throw new Error("scene 4's stage failed to start");
    if (r.ready) break;
    await page.waitForTimeout(100);
  }
};
/** Waits until the scrub has come to rest and the far drawings are laid. */
const settle = async (ms = 1400) => {
  await page.waitForTimeout(ms);
  let calm = 0;
  for (let k = 0; k < 400 && calm < 10; k++) {
    await page.waitForTimeout(60);
    const s = await page.evaluate(() => {
      const st = window.__expects.state();
      const f = window.__fleets;
      const sp = f?.sprites;
      return {
        busy: st.drawing || (sp ? sp.queued + sp.inFlight : 0) > 0,
        screens: st.screens,
      };
    });
    calm = !s.busy ? calm + 1 : 0;
  }
  await page.waitForTimeout(400);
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

await page.evaluate((t) => window.__expects.hold(t), HOLD);
await made();

if (mode === "shots") {
  const screens = rest.length
    ? rest.map(Number)
    : [
        0, 0.6, 0.9, 1.2, 1.6, 2.2, 3.0, 4.0, 5.2, 6.5, 7.9, 8.8, 9.9, 10.8,
        11.6, 12.3, 13.6, 14.6,
      ];
  for (const s of screens) {
    await scrollTo(
      await page.evaluate((x) => window.__expects.scrollFor(x), s),
    );
    await settle();
    const st = await page.evaluate(() => window.__expects.state());
    const file = path.join(outDir, `expects-${W}x${H}-s${s.toFixed(2)}.png`);
    await page.screenshot({ path: file });
    const stats = await page.evaluate(() => window.__expects.stats());
    console.log(
      `s ${s.toFixed(2)}: screens ${st.screens.toFixed(3)}, minute ${st.minute.toFixed(2)}, canvas ${st.opacity.toFixed(2)}; ${stats ? `${stats.calls} calls, ${stats.triangles} triangles, near ${stats.near.join(",") || "none"}, far ${stats.far}` : "no stage"} -> ${path.basename(file)}`,
    );
  }
}

if (mode === "join") {
  // Scene 3's last frame: its story's end (scene 4's screen 0), at rest.
  const join = await page.evaluate(() => window.__expects.scrollFor(0));
  await scrollTo(join);
  await settle(2000);
  const a = await raw(path.join(outDir, "join-scene3-last.png"));
  const before = await page.evaluate(() => ({
    fleets: window.__fleets.state().screens,
    expects: window.__expects.state(),
  }));
  console.log(
    `scene 3's last frame at scroll ${join.toFixed(1)}: scene 3's screens ${before.fleets}, scene 4's ${before.expects.screens.toFixed(4)}, its canvas ${before.expects.opacity}`,
  );
  for (const px of [1, 3, 20]) {
    await scrollTo(join + px);
    await settle(1600);
    const st = await page.evaluate(() => window.__expects.state());
    const b = await raw(path.join(outDir, `join-scene4-first-plus-${px}.png`));
    const d = differ(a, b);
    console.log(
      `scene 4 at +${px} px (its screens ${st.screens.toFixed(4)}, canvas ${st.opacity}): ${d.n} pixels differ (most ${d.worst} levels)`,
    );
    if (d.n) failed = true;
  }
  await scrollTo(join);
  await settle(1600);
  const back = differ(a, await raw(path.join(outDir, "join-scene3-again.png")));
  console.log(`back at scene 3's last frame: ${back.n} pixels differ`);
  if (back.n) failed = true;
}

if (mode === "text") {
  const screens = rest.length
    ? rest.map(Number)
    : [
        3.4, 4.0, 4.9, 5.5, 6.3, 7.0, 8.6, 9.2, 10.4, 10.9, 11.5, 12.0, 12.4,
        12.8, 13.8, 14.3,
      ];
  let onShip = 0;
  let stacked = 0;
  for (const s of screens) {
    await scrollTo(
      await page.evaluate((x) => window.__expects.scrollFor(x), s),
    );
    await settle(1200);
    const r = await page.evaluate(() => {
      const shown = (el) => {
        let o = 1;
        for (let e = el; e; e = e.parentElement)
          o *= Number(getComputedStyle(e).opacity);
        return o;
      };
      const texts = [];
      const root = document.querySelector("[data-scene=expects]");
      for (const el of root.querySelectorAll(
        "[data-el=chapter], [data-el=dateline], [data-caption]",
      )) {
        const o = shown(el);
        if (o < 0.05) continue;
        const range = document.createRange();
        range.selectNodeContents(el);
        for (const r of range.getClientRects())
          texts.push({
            id: el.dataset.caption ?? el.dataset.el,
            o,
            box: [r.left, r.top, r.right, r.bottom],
          });
      }
      return { texts, ships: window.__expects.boxes() };
    });
    const hits = [];
    for (const t of r.texts)
      for (const sh of r.ships) {
        const [l, tp, rt, b] = t.box;
        const [sl, st2, sr, sb] = sh.box;
        if (l < sr && rt > sl && tp < sb && b > st2)
          hits.push(`${t.id} on ${sh.id}`);
      }
    const stack = [];
    for (let i = 0; i < r.ships.length; i++)
      for (let j = i + 1; j < r.ships.length; j++) {
        const a = r.ships[i];
        const b = r.ships[j];
        const mid = (x) => [
          (x.box[0] + x.box[2]) / 2,
          (x.box[1] + x.box[3]) / 2,
        ];
        const inside = (x, p) =>
          p[0] > x.box[0] &&
          p[0] < x.box[2] &&
          p[1] > x.box[1] &&
          p[1] < x.box[3];
        if (
          Math.abs(a.range - b.range) < 60 &&
          (inside(a, mid(b)) || inside(b, mid(a)))
        )
          stack.push(`${a.id}/${b.id}`);
      }
    onShip += hits.length;
    stacked += stack.length;
    console.log(
      `s ${s.toFixed(2)}: ${r.texts.length} text lines, ${r.ships.length} ships in the frame; text on a ship: ${hits.length ? [...new Set(hits)].join(", ") : "none"}; ship on ship: ${stack.length ? stack.join(", ") : "none"}`,
    );
    await page.screenshot({
      path: path.join(outDir, `text-${W}x${H}-s${s.toFixed(2)}.png`),
    });
  }
  console.log(`text on a ship: ${onShip}; ship on another: ${stacked}`);
  if (onShip || stacked) failed = true;
}

if (errors.length) {
  console.log(`page errors:\n  ${errors.join("\n  ")}`);
  failed = true;
}
if (foreign.length) {
  console.log(`requests to other hosts:\n  ${foreign.join("\n  ")}`);
  failed = true;
}
await browser.close();
process.exit(failed ? 1 : 0);
