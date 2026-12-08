// Scene 4's stills' modes (A3 part 3; 04-expects/layers/ExpectsStills.tsx):
// the contrast of every readable text over them, as contrast.mjs measures
// scenes 2 and 3 and expects-check.mjs scene 4 over its painting: the frame
// shot with the text made transparent, the background's relative luminance
// under each text's line boxes at its 95th percentile, WCAG's ratio of the
// text's colour at full strength against it; under 4.5:1 is a failure.
// Development only.
//   node scripts/dev/expects-stills-check.mjs crossfade <out-dir> [screen ...]
//     Without WebGL (the browser's 3D APIs off): scene 4 over its stills by
//     its scroll, every 0.1 of the scene by default; its chapter marker,
//     date line and caption, and scene 3's marker while it shows in the
//     join. Each point's frame is kept with SHOTS=1.
//   node scripts/dev/expects-stills-check.mjs stacked <out-dir>
//     With reduced motion: scene 4's stills stacked with their captions,
//     each figure brought into view, its captions measured over what is
//     under them (the page's deep sea).
// Exit 1 if any text is under 4.5:1, or a still failed to load.
// BASE (http://127.0.0.1:3000), W, H, S (1280, 720, 1.5).

import { mkdir } from "node:fs/promises";
import path from "node:path";
import { chromium } from "@playwright/test";
import sharp from "sharp";

const base = process.env.BASE ?? "http://127.0.0.1:3000";
const [mode, outDir, ...rest] = process.argv.slice(2);
if (!["crossfade", "stacked"].includes(mode) || !outDir) {
  console.log(
    "usage: node scripts/dev/expects-stills-check.mjs crossfade|stacked <out-dir> [screen ...]",
  );
  process.exit(1);
}
const W = Number(process.env.W ?? 1280);
const H = Number(process.env.H ?? 720);
const S = Number(process.env.S ?? 1.5);
await mkdir(outDir, { recursive: true });
const browser = await chromium.launch({
  channel: "chromium",
  args: mode === "crossfade" ? ["--disable-3d-apis"] : [],
});
const page = await (
  await browser.newContext({
    viewport: { width: W, height: H },
    deviceScaleFactor: S,
    reducedMotion: mode === "stacked" ? "reduce" : "no-preference",
  })
).newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
await page.goto(`${base}/`);
const html = await (await fetch(`${base}/`)).text();
const buildId =
  html.match(/\\?"b\\?":\\?"([A-Za-z0-9_-]{6,64})\\?"/)?.[1] ?? "dev";
console.log(`build ${buildId} at ${base}; ${W}x${H} at ${S}; ${mode}`);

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

let rows = 0;
let low = 0;
let unloaded = 0;
let worst = { ratio: Number.POSITIVE_INFINITY, at: "" };

/** Each text's ratio over the frame shot with the texts transparent. */
const measure = async (texts, label, file) => {
  const tag = await page.addStyleTag({
    content:
      "[data-scene] [data-layer=text] h2, [data-scene] [data-layer=text] p, [data-expects-stills=stacked] figcaption, [data-expects-stills=stacked] figcaption * { color: transparent !important; }",
  });
  await page.waitForTimeout(150);
  const shot = await page.screenshot();
  await tag.evaluate((el) => el.remove());
  if (file) await sharp(shot).toFile(file);
  const { data, info } = await sharp(shot)
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const out = [];
  for (const t of texts) {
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
    if (ratio < worst.ratio) worst = { ratio, at: `${t.id} at ${label}` };
    out.push(
      `${t.id} ${ratio.toFixed(2)}${t.o < 0.995 ? `@${t.o.toFixed(2)}` : ""}`,
    );
  }
  return out;
};

/** The readable texts under `selector` and their line boxes, each at its own strength (0.05 and more). */
const texts = (roots, items) =>
  page.evaluate(
    ([roots, items]) => {
      const shown = (el) => {
        let o = 1;
        for (let e = el; e; e = e.parentElement)
          o *= Number(getComputedStyle(e).opacity);
        return o;
      };
      const out = [];
      for (const [name, selector] of roots) {
        const root = document.querySelector(selector);
        if (!root) continue;
        for (const el of root.querySelectorAll(items)) {
          const o = shown(el);
          const style = getComputedStyle(el);
          if (o < 0.05 || style.visibility !== "visible") continue;
          if (style.display === "none" || !el.textContent?.trim()) continue;
          const range = document.createRange();
          range.selectNodeContents(el);
          const boxes = [...range.getClientRects()]
            .filter(
              (b) =>
                b.width > 2 &&
                b.height > 2 &&
                b.bottom > 0 &&
                b.top < window.innerHeight,
            )
            .map((b) => [b.left, b.top, b.right, b.bottom]);
          if (!boxes.length) continue;
          out.push({
            id: `${name}${el.dataset.caption ?? el.dataset.el}`,
            o,
            color: style.color
              .match(/[\d.]+/g)
              .map(Number)
              .slice(0, 3),
            boxes,
          });
        }
      }
      return out;
    },
    [roots, items],
  );

if (mode === "crossfade") {
  await page.waitForSelector("#expects[data-mode=stills]", {
    state: "attached",
    timeout: 120_000,
  });
  // Every tenth of a screen to the scene's end, read off the page: scrolled
  // past it, its scrub rests at its last screen (A3 part 3: the default was
  // part 2's 15.0 screens).
  let length = 0;
  if (!rest.length) {
    await page.evaluate(() => {
      const y = Math.round(window.__expects.scrollFor(60));
      if (window.__lenis)
        window.__lenis.scrollTo(y, { immediate: true, force: true });
      else window.scrollTo(0, y);
    });
    await page.waitForTimeout(2500);
    length =
      Math.round(
        (await page.evaluate(() => window.__expects.state().screens)) * 100,
      ) / 100;
  }
  const tenths = Array.from(
    { length: Math.floor(length * 10 + 1e-6) + 1 },
    (_, i) => i / 10,
  );
  if (tenths[tenths.length - 1] < length - 1e-6) tenths.push(length);
  const screens = rest.length ? rest.map(Number) : tenths;
  for (const s of screens) {
    await page.evaluate((x) => {
      const y = Math.round(window.__expects.scrollFor(x));
      if (window.__lenis)
        window.__lenis.scrollTo(y, { immediate: true, force: true });
      else window.scrollTo(0, y);
    }, s);
    await page.waitForTimeout(1400);
    // The stills shown, loaded.
    const notYet = await page.evaluate(async () => {
      const imgs = [
        ...document.querySelectorAll(
          "#expects [data-expects-stills=crossfade] [data-still], #road [data-still], #road [data-fleets-stills] [data-still]",
        ),
      ].filter((i) => Number(getComputedStyle(i).opacity) > 0);
      for (let k = 0; k < 100 && imgs.some((i) => !i.complete); k++)
        await new Promise((r) => setTimeout(r, 50));
      return imgs
        .filter((i) => i.tagName === "IMG" && !(i.complete && i.naturalWidth))
        .map((i) => i.getAttribute("data-still"));
    });
    if (notYet.length) unloaded++;
    const found = await texts(
      [
        ["III:", "[data-scene=fleets] [data-layer=text]"],
        ["", "[data-scene=expects] [data-layer=text]"],
      ],
      "[data-el=chapter], [data-el=dateline], [data-caption]",
    );
    const ratios = await measure(
      found,
      s.toFixed(2),
      process.env.SHOTS
        ? path.join(outDir, `stills-${W}x${H}-s${s.toFixed(2)}.png`)
        : null,
    );
    console.log(
      `s ${s.toFixed(2)}: ${ratios.join("  ") || "(no text)"}${notYet.length ? `; NOT LOADED: ${notYet.join(", ")}` : ""}`,
    );
  }
}

if (mode === "stacked") {
  const figures = page.locator("[data-expects-stills=stacked] figure");
  const n = await figures.count();
  for (let i = 0; i < n; i++) {
    const fig = figures.nth(i);
    const id = await fig.getAttribute("data-still");
    const img = fig.locator("img");
    await img.scrollIntoViewIfNeeded();
    const ok = await img
      .evaluate(
        (el) =>
          new Promise((r) => {
            const done = () => r(el.naturalWidth > 0);
            if (el.complete) done();
            else el.addEventListener("load", done, { once: true });
            setTimeout(() => r(el.naturalWidth > 0), 10_000);
          }),
      )
      .catch(() => false);
    if (!ok) unloaded++;
    // The caption in view: its figure's foot at the window's foot.
    await fig.evaluate((el) =>
      window.scrollTo(
        0,
        Math.max(0, el.getBoundingClientRect().bottom + scrollY - innerHeight),
      ),
    );
    await page.waitForTimeout(300);
    const found = await texts(
      [["", `[data-expects-stills=stacked] figure[data-still="${id}"]`]],
      "[data-caption]",
    );
    const ratios = await measure(
      found,
      id,
      process.env.SHOTS
        ? path.join(outDir, `stacked-${W}x${H}-${id}.png`)
        : null,
    );
    console.log(
      `${id}: ${ratios.join("  ") || "(no text)"}${ok ? "" : "; NOT LOADED"}`,
    );
  }
}

console.log(
  `${W}x${H} ${mode}: ${rows} rows of text, ${low} under 4.5:1; the lowest ${worst.ratio.toFixed(2)} (${worst.at}); stills not loaded at ${unloaded} points; page errors ${errors.length}`,
);
await browser.close();
process.exit(low || unloaded ? 1 : 0);
