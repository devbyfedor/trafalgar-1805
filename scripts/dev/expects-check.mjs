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
//     At each screen (every 0.1 of the scene by default): every readable
//     text's line boxes (scene 4's chapter marker, date line and caption,
//     and scene 3's marker while it shows in the join; each at its own
//     opacity, 0.05 and more) against every ship's silhouette as the frame
//     draws her (A3 part 2: the frame drawn once more without the ships,
//     their shadows and marks on the water kept; a pixel that differs is a
//     ship's): a line box on any of her pixels is a failure. Each line box
//     against every ship's box as the stage lays it (hull and rig, longer
//     and wider than the ship) is still counted, for the record. And each text's
//     contrast as contrast.mjs measures scene 2's and scene 3's: the frame
//     shot with the text made transparent, the background's relative
//     luminance under each line box at its 95th percentile, WCAG's ratio of
//     the text's colour at full strength against it; under 4.5:1 is a
//     failure. (No ship on another is the unit test's, in the world:
//     tests/unit/expects-scene.test.ts.) Exit 1 on either.
//   node scripts/dev/expects-check.mjs fit <out-dir>
//     Each caption's lines as the browser breaks them at this size: at most
//     four, none below the captions' field of the card (four lines of the
//     caption's type), none beyond the card's right edge; the card within
//     the frame. Exit 1 if any fails.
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
/** A pixel that differs by more than this many levels with the ships left out is a ship's (the text check). */
const SHIP_LEVELS = 4;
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

/**
 * The scene's length in screens, read off the page: scrolled past its end,
 * its scrub comes to rest at its last screen (A3 part 3: the defaults below
 * were the 15.0 screens of part 2).
 */
const sceneLength = async () => {
  await scrollTo(await page.evaluate(() => window.__expects.scrollFor(60)));
  await settle();
  const s = await page.evaluate(() => window.__expects.state().screens);
  return Math.round(s * 100) / 100;
};
/** Every tenth of a screen from 0 to the scene's end, its end too. */
const everyTenth = (length) => {
  const out = Array.from(
    { length: Math.floor(length * 10 + 1e-6) + 1 },
    (_, i) => i / 10,
  );
  if (out[out.length - 1] < length - 1e-6) out.push(length);
  return out;
};

if (mode === "shots") {
  const screens = rest.length
    ? rest.map(Number)
    : [
        0, 0.6, 0.9, 1.2, 1.6, 2.2, 3.0, 4.0, 5.2, 6.5, 7.9, 8.8, 9.9, 10.8,
        11.6, 12.3, 13.6, 15.0,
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
  // The page's frame stands: two shots 0.4 s apart the same to the pixel
  // (the chart's drawings may settle a moment after the scrub has).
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
  // Scroll offsets in whole device pixels: at a scale of 1.5 an odd CSS
  // pixel puts the page half a device pixel off, and the text of a sticky
  // stage (scene 3's marker) is then laid a half pixel off: a property of
  // the page's scroll, shown below by scene 3 against itself.
  const step = Number.isInteger(S) ? 1 : 2;
  const join = await page.evaluate(() => window.__expects.scrollFor(0));
  await scrollTo(join);
  await settle(2000);
  const stood = await stand();
  const a = await raw(path.join(outDir, "join-scene3-last.png"));
  const before = await page.evaluate(() => ({
    fleets: window.__fleets.state().screens,
    expects: window.__expects.state(),
  }));
  console.log(
    `scene 3's last frame at scroll ${join.toFixed(1)}${stood < 0 ? " (did not stand still in 16 s)" : ""}: scene 3's screens ${before.fleets}, scene 4's ${before.expects.screens.toFixed(4)}, its canvas ${before.expects.opacity}`,
  );
  for (const px of [step, 2 * step, 20, 40]) {
    await scrollTo(join + px);
    await settle(1600);
    await stand();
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
  await stand();
  const back = differ(a, await raw(path.join(outDir, "join-scene3-again.png")));
  console.log(`back at scene 3's last frame: ${back.n} pixels differ`);
  if (back.n) failed = true;
  if (step === 2) {
    // Half a device pixel off: scene 4 at +1 and +3 CSS px against each
    // other (each against the frame above differs only at scene 3's
    // sticky marker's edges, laid a half pixel off).
    await scrollTo(join + 1);
    await settle(1600);
    await stand();
    const h1 = await raw(path.join(outDir, "join-scene4-first-plus-1.png"));
    await scrollTo(join + 3);
    await settle(1600);
    await stand();
    const h3 = await raw(path.join(outDir, "join-scene4-first-plus-3.png"));
    const half = differ(h1, h3);
    const off = differ(a, h1);
    console.log(
      `(half a device pixel off, +1 and +3 CSS px: ${half.n} pixels differ between them; against the whole-pixel frame ${off.n}, most ${off.worst} levels: the sticky marker's phase, not the join)`,
    );
  }
}

if (mode === "text") {
  const screens = rest.length
    ? rest.map(Number)
    : everyTenth(await sceneLength());
  const linOf = (c) => {
    const v = c / 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  };
  const LIN = Float64Array.from({ length: 256 }, (_, c) => linOf(c));
  const luminance = (r, g, b) =>
    0.2126 * LIN[r] + 0.7152 * LIN[g] + 0.0722 * LIN[b];
  const lumOf = (r, g, b) =>
    0.2126 * linOf(r) + 0.7152 * linOf(g) + 0.0722 * linOf(b);
  const contrast = (a, b) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
  let onShip = 0;
  let boxOnly = 0;
  let low = 0;
  let rows = 0;
  let worst = { ratio: Number.POSITIVE_INFINITY, at: "" };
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
      for (const scene of ["fleets", "expects"]) {
        const root = document.querySelector(
          `[data-scene=${scene}] [data-layer=text]`,
        );
        if (!root) continue;
        for (const el of root.querySelectorAll(
          "[data-el=chapter], [data-el=dateline], [data-caption]",
        )) {
          const o = shown(el);
          const style = getComputedStyle(el);
          if (o < 0.05 || style.visibility !== "visible") continue;
          if (!el.textContent?.trim()) continue;
          const range = document.createRange();
          range.selectNodeContents(el);
          const boxes = [...range.getClientRects()]
            .filter((b) => b.width > 2 && b.height > 2)
            .map((b) => [b.left, b.top, b.right, b.bottom]);
          texts.push({
            id: `${scene === "fleets" ? "III:" : ""}${el.dataset.caption ?? el.dataset.el}`,
            o,
            color: style.color
              .match(/[\d.]+/g)
              .map(Number)
              .slice(0, 3),
            boxes,
            scene,
          });
        }
      }
      return { texts, ships: window.__expects.boxes() };
    });
    // Text against a ship's box (session 92's check, kept for the record):
    // scene 4's own text against its ships (scene 3's marker stands over
    // the chart, where scene 4 draws nothing yet).
    const boxHits = [];
    const opacity = await page.evaluate(() => window.__expects.state().opacity);
    for (const t of r.texts) {
      if (t.scene !== "expects" || opacity <= 0) continue;
      for (const [l, tp, rt, b] of t.boxes)
        for (const sh of r.ships) {
          const [sl, st2, sr, sb] = sh.box;
          if (l < sr && rt > sl && tp < sb && b > st2)
            boxHits.push(`${t.id} on ${sh.id}`);
        }
    }
    // The contrast: the frame with the text made transparent.
    await page.addStyleTag({
      content:
        "[data-scene=fleets] [data-layer=text] h2, [data-scene=fleets] [data-layer=text] p, [data-scene=expects] [data-layer=text] h2, [data-scene=expects] [data-layer=text] p { color: transparent !important; }",
    });
    await page.waitForTimeout(150);
    const shot = await page.screenshot();
    // Text on a ship, by her silhouette (A3 part 2; the owner's word of 5
    // December 2026: a finer check, not a lower bar): the same frame drawn
    // without the ships (their shadows and marks on the water kept), the
    // text still transparent; a pixel that differs is a ship's (her hull,
    // rig, flags, a far ship's drawing). A text's line box on any such
    // pixel is a failure.
    const hits = [];
    let shipPx = 0;
    if (opacity > 0) {
      await page.evaluate(() => window.__expects.hideShips(true));
      await page.waitForTimeout(200);
      const bare = await page.screenshot();
      await page.evaluate(() => window.__expects.hideShips(false));
      await page.waitForTimeout(100);
      const a = await sharp(shot).removeAlpha().raw().toBuffer();
      const b = await sharp(bare).removeAlpha().raw().toBuffer();
      const ship = new Uint8Array(a.length / 3);
      for (let i = 0, o = 0; o < a.length; i++, o += 3) {
        const d = Math.max(
          Math.abs(a[o] - b[o]),
          Math.abs(a[o + 1] - b[o + 1]),
          Math.abs(a[o + 2] - b[o + 2]),
        );
        if (d > SHIP_LEVELS) {
          ship[i] = 1;
          shipPx++;
        }
      }
      const wpx = Math.round(W * S);
      const hpx = Math.round(H * S);
      for (const t of r.texts) {
        if (t.scene !== "expects") continue;
        let n = 0;
        for (const [l, tp, rt, bt] of t.boxes) {
          const x0 = Math.max(0, Math.floor(l * S));
          const y0 = Math.max(0, Math.floor(tp * S));
          const x1 = Math.min(wpx, Math.ceil(rt * S));
          const y1 = Math.min(hpx, Math.ceil(bt * S));
          for (let yy = y0; yy < y1; yy++)
            for (let xx = x0; xx < x1; xx++) n += ship[yy * wpx + xx];
        }
        if (n) hits.push(`${t.id} (${n} px)`);
      }
      if (hits.length || process.env.SHOTS) {
        const mask = Buffer.alloc(ship.length * 3);
        for (let i = 0; i < ship.length; i++)
          if (ship[i]) mask[i * 3] = mask[i * 3 + 1] = mask[i * 3 + 2] = 255;
        await sharp(mask, { raw: { width: wpx, height: hpx, channels: 3 } })
          .png()
          .toFile(path.join(outDir, `ships-${W}x${H}-s${s.toFixed(2)}.png`));
        await sharp(shot).toFile(
          path.join(outDir, `frame-${W}x${H}-s${s.toFixed(2)}.png`),
        );
      }
    }
    await page.evaluate(() => {
      const tags = document.querySelectorAll("style");
      tags[tags.length - 1].remove();
    });
    if (process.env.SHOTS)
      await page.screenshot({
        path: path.join(outDir, `text-${W}x${H}-s${s.toFixed(2)}.png`),
      });
    const { data, info } = await sharp(shot)
      .removeAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });
    const ratios = [];
    for (const t of r.texts) {
      const lums = [];
      for (const [l, tp, rt, b] of t.boxes) {
        const x0 = Math.max(0, Math.floor(l * S));
        const y0 = Math.max(0, Math.floor(tp * S));
        const x1 = Math.min(info.width, Math.ceil(rt * S));
        const y1 = Math.min(info.height, Math.ceil(b * S));
        for (let yy = y0; yy < y1; yy++)
          for (let xx = x0; xx < x1; xx++) {
            const o = (yy * info.width + xx) * 3;
            lums.push(luminance(data[o], data[o + 1], data[o + 2]));
          }
      }
      if (!lums.length) continue;
      lums.sort((a, b) => a - b);
      const bright = lums[Math.floor(0.95 * (lums.length - 1))];
      const ratio = contrast(lumOf(...t.color), bright);
      rows++;
      if (ratio < 4.5) low++;
      if (ratio < worst.ratio)
        worst = { ratio, at: `${t.id} at ${s.toFixed(2)}` };
      ratios.push(
        `${t.id} ${ratio.toFixed(2)}${t.o < 0.995 ? `@${t.o.toFixed(2)}` : ""}`,
      );
    }
    onShip += hits.length;
    boxOnly += boxHits.length;
    console.log(
      `s ${s.toFixed(2)}: ${ratios.join("  ") || "(no text)"}; ships ${shipPx} px${hits.length ? `; ON A SHIP: ${hits.join(", ")}` : ""}${boxHits.length ? `; (a box only: ${[...new Set(boxHits)].join(", ")})` : ""}`,
    );
  }
  console.log(
    `${W}x${H}: ${screens.length} points; text on a ship (her silhouette): ${onShip}; against a ship's box: ${boxOnly}; ${rows} rows of text, ${low} under 4.5:1; the lowest ${worst.ratio.toFixed(2)} (${worst.at})`,
  );
  if (onShip || low) failed = true;
}

if (mode === "fit") {
  // In the scene, its stage stuck at the window's top.
  await scrollTo(await page.evaluate(() => window.__expects.scrollFor(5)));
  await settle(1200);
  const rows = await page.evaluate(() => {
    const root = document.querySelector("[data-scene=expects]");
    const card = root.querySelector("[data-el=card]").getBoundingClientRect();
    const out = [];
    for (const el of root.querySelectorAll("[data-caption]")) {
      const field = el.parentElement.getBoundingClientRect();
      const range = document.createRange();
      range.selectNodeContents(el);
      const tops = new Set();
      let bottom = 0;
      let right = 0;
      for (const r of range.getClientRects()) {
        if (r.width < 1) continue;
        tops.add(Math.round(r.top));
        bottom = Math.max(bottom, r.bottom);
        right = Math.max(right, r.right);
      }
      out.push({
        id: el.dataset.caption,
        lines: tops.size,
        below: bottom - field.bottom,
        beyond: right - card.right,
      });
    }
    return {
      out,
      card: [card.left, card.top, card.right, card.bottom],
      w: window.innerWidth,
      h: window.innerHeight,
    };
  });
  for (const r of rows.out) {
    const bad = r.lines > 4 || r.below > 0.5 || r.beyond > 0.5;
    if (bad) failed = true;
    console.log(
      `${r.id}: ${r.lines} lines, ${(-r.below).toFixed(1)} px of the field left under the last${r.beyond > 0.5 ? `, ${r.beyond.toFixed(1)} px BEYOND the card` : ""}${bad ? "  FAILED" : ""}`,
    );
  }
  const [l, t, rt, b] = rows.card;
  const inside = l >= 0 && t >= 0 && rt <= rows.w && b <= rows.h;
  if (!inside) failed = true;
  console.log(
    `the card at ${l.toFixed(0)},${t.toFixed(0)} to ${rt.toFixed(0)},${b.toFixed(0)} in ${rows.w}x${rows.h}: ${inside ? "within the frame" : "OUTSIDE THE FRAME"}`,
  );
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
