// The contrast of scene 2's text over the chart and over Boulogne's
// painting (development only, not part of the site or the tests).
//   node scripts/dev/contrast.mjs [from] [to] [step]
//   node scripts/dev/contrast.mjs 0.2..0.22:0.005 hold:0..1:0.1 dive:0.9..1:0.02
// The points: bare numbers keep their old meaning (p from, to, step;
// 0.085, 1, 0.01); anything else is the road tools' point syntax
// (road-scroll.mjs). With no arguments: p 0.085 to 1 by 0.01, then
// Boulogne's interlude: its dive and rise every 0.05 (the transition's
// ends, where the text steps out and comes back over the painting) and
// its hold every 0.25. At each point the scene is scrolled there by the
// page's own map and settled; the line boxes of every text that shows
// (the chapter marker, the date line, the captions) are read with each
// one's opacity as it shows (its own times every ancestor's: the text
// layer's, which the scene fades through the interlude's transition, and
// a caption's own as they cross); one under 0.05 is hidden and skipped.
// Then the frame is shot with the text made transparent (the scrims stay
// as the scene has them: over the painting the chapter marker's is
// hidden) and, under each box, the background's relative luminance is
// taken at its 95th percentile (the bright end a letter can sit on). The
// contrast is WCAG's (L1 + 0.05) / (L2 + 0.05) of the text's colour at
// full strength against that: what the text reads at wherever it shows
// (a row keeps the opacity it had). AA asks 4.5:1 for body text (the
// captions) and 3:1 for large text.
//
// The fleets' labels lettered on the chart at their tracks' heads
// ("Villeneuve, 20 sail"; window.__road.routeLabels) are measured too, each
// at 0.05 opacity or more: the frame is shot again with them hidden (they
// stay placed, so the chart under them is the chart they lie on), and under
// each label's outline every pixel's contrast against the ink drawn there
// is taken, the ink's own pixels telling which (pale on the sea, dark on
// the land: a pixel lighter with the label than without it was drawn in
// the pale ink); the label's ratio is the 5th percentile of those, which
// for pale ink is the old rule's 95th percentile of the ground and also
// holds for dark ink on the land. A label drawn in both inks at once
// (across a coast) is counted apart as mixed. A label whose outline the
// frame doesn't change when it is hidden doesn't show (the painting covers
// the chart, which isn't drawn then, or it is too faint to see): skipped.
// At the end, the worst row of each element (each caption, the date line,
// the chapter marker, each fleet's label) and how many rows fall below
// 4.5:1. Needs a server, as road.mjs does: BASE (http://127.0.0.1:3000),
// W, H, S; JSON=<file> writes the rows; SHOTS=<dir> keeps the frames.
// NOWEBGL=1 measures the scene as it shows where WebGL is unavailable
// (Chromium without its 3D APIs): its stills under the text, Boulogne's
// view from the sea through the interlude (layers/RoadStills.tsx); no
// fleets' labels there.
import { writeFile } from "node:fs/promises";
import { chromium } from "@playwright/test";
import sharp from "sharp";
import {
  inInterlude,
  pointFile,
  pointName,
  pointP,
  pointsFromArgs,
  roadPin,
  scrollToPoint,
  waitForRoad,
} from "./road-scroll.mjs";

const base = process.env.BASE ?? "http://127.0.0.1:3000";
// SCENE=fleets: scene 3's text (its chapter marker, date line and captions)
// and the fleets' labels over scene 3's views. The points are screens of
// scene 3's scroll, 0 to 18: numbers, or from..to:step (0.1..18:0.25 with
// no arguments); each is jumped to by the scene's own hook
// (`__fleets.jump`), the drawings' queue waited for, and measured the same
// way. The plan in ink's lettering, the admirals' names by their arrows
// (stage B; `__fleets.plan().names`), is measured with the fleets' labels
// and as they are, its rows named route:plan-<admiral>; and the ships' names
// in the review (`__fleets.shipNames().names`), route:name-<ship>, counted
// apart as well ("ships' names below 4.5:1"). QUERY=<a=b&c=d> adds
// to the page's address. With CARD=<a ship of the line's id> (stage B, B2
// parts 3 and 4) her card is opened at each point as a click on her opens
// it (`__fleets.openCard`: the camera flies to her from that point's
// view), waited for until its leaf is laid and whole, and its rows are
// measured with the rest, named card:<row> (her name, her rate, her lines,
// each paragraph, "Close"), in the card's view of her (the caption, the
// date line and the chapter marker are out then, and are skipped as
// hidden); then it is closed. The card's ink is dark on its paper: a row
// of dark text is held against the darkest of its ground (the 5th
// percentile), as a row of pale text is against the brightest.
// The index of the ships (stage B, B3 part 1) is measured too: its opening
// word wherever it shows (index-word: the running head of the margin
// variant, or the words in the pass captions with QUERY=index=caption), and
// with INDEX=1 its leaf, opened at each point as a click on its word opens
// it (`__fleetsIndex.open`), its rows named index:<row> (its title, the
// fleets' and the columns' heads, each ship's line, "Close"), dark ink on
// its paper as the card's; then it is closed.
// Scene 3 where it is its stills (SCENE=fleets NOWEBGL=1: the pinned stage
// without WebGL; SCENE=fleets REDUCED=1: the reduced-motion page), and the
// phones (PHONE=1: the fallback's first screen and the phones' list), B3
// part 2: the same measure by their own ways through the page
// (`stillsAndPhones`, at the end).
const fleets = process.env.SCENE === "fleets";
const card = fleets ? (process.env.CARD ?? "") : "";
const indexLeaf = fleets && process.env.INDEX === "1";
const ROOT = fleets ? "#fleets" : "#road";
const FLEETS_LENGTH = 18;
function fleetsPoints(args) {
  const out = [];
  for (const arg of args.length ? args : ["0.1..18:0.25"]) {
    const m = arg.match(/^([\d.]+)\.\.([\d.]+):([\d.]+)$/);
    if (!m) {
      out.push({ s: Number(arg) });
      continue;
    }
    for (let s = Number(m[1]); s <= Number(m[2]) + 1e-9; s += Number(m[3]))
      out.push({ s: Math.round(s * 1e4) / 1e4 });
  }
  return out;
}
const points = fleets
  ? fleetsPoints(process.argv.slice(2))
  : pointsFromArgs(process.argv.slice(2), {
      order: ["from", "to", "step"],
      defaults: { from: 0.085, to: 1, step: 0.01 },
      fallback: "0.085..1:0.01 dive:0..1:0.05 hold:0..1:0.25 rise:0..1:0.05",
    });
const inLude = (point) => !fleets && inInterlude(point);
const width = Number(process.env.W ?? 1280);
const height = Number(process.env.H ?? 720);
const scale = Number(process.env.S ?? 1.5);
const SETTLE_MS = 1700;
/** Below this opacity a text or a label is hidden. */
const HIDDEN = 0.05;

const linOf = (c) => {
  const v = c / 255;
  return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
};
/** Each 8-bit channel's linear value, computed once (the frames' pixels). */
const LIN = Float64Array.from({ length: 256 }, (_, c) => linOf(c));
const lin = (c) =>
  Number.isInteger(c) && c >= 0 && c < 256 ? LIN[c] : linOf(c);
const luminance = (r, g, b) =>
  0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
const contrast = (a, b) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);

const noWebGL = process.env.NOWEBGL === "1";
// Scene 3 as its stills, and the phones (B3 part 2): their own way through
// the page, the same measure (`stillsAndPhones`, below).
const reduced = fleets && process.env.REDUCED === "1";
const phone = process.env.PHONE === "1";
if (phone || reduced || (fleets && noWebGL)) {
  await stillsAndPhones();
  process.exit(0);
}
const browser = await chromium.launch({
  channel: "chromium",
  ...(noWebGL ? { args: ["--disable-3d-apis"] } : {}),
});
const context = await browser.newContext({
  viewport: { width, height },
  deviceScaleFactor: scale,
});
const page = await context.newPage();
await page.goto(
  `${base}/?quality=0${process.env.QUERY ? `&${process.env.QUERY}` : ""}`,
);
let pin;
if (fleets) {
  await page.waitForFunction(
    () => window.__road?.ready === true && window.__fleets?.ready === true,
    null,
    { timeout: 240_000 },
  );
  pin = { base: 0, interludes: [] };
} else if (noWebGL) {
  // The chart fails and the stills take its place; every still loaded.
  await page.waitForSelector("#road [data-still=boulogne]", {
    state: "attached",
    timeout: 60_000,
  });
  await page.waitForFunction(
    () =>
      [...document.querySelectorAll("#road img")].every(
        (img) => img.complete && img.naturalWidth > 0,
      ),
    null,
    { timeout: 60_000 },
  );
  // No window.__road: the one interlude's p (interludes.ts, BOULOGNE_AT).
  pin = { base: 30, interludes: [{ id: "boulogne", at: 0.21 }] };
} else {
  await waitForRoad(page, {
    sea: points.some(inLude),
    timeout: points.some(inLude) ? 240_000 : 120_000,
  });
  pin = await roadPin(page);
}

/** Switches the style that makes the text transparent for a shot. */
const hideText = (on) =>
  page.evaluate((on) => {
    let style = document.getElementById("contrast-hide");
    if (!style) {
      style = document.createElement("style");
      style.id = "contrast-hide";
      style.textContent =
        "#road [data-layer=text] h2, #road [data-layer=text] p, #fleets [data-layer=text] h2, #fleets [data-layer=text] p, #fleets [data-el=ship-card], #fleets [data-el=ship-card] *, #fleets [data-el=index-word], #fleets [data-el=ship-index], #fleets [data-el=ship-index] * { color: transparent !important; }";
      document.head.append(style);
    }
    style.disabled = !on;
  }, on);

const rows = [];
for (const point of points) {
  if (fleets) {
    await page.evaluate(
      (q) => window.__fleets.jump(q),
      point.s / FLEETS_LENGTH,
    );
    // The drawings this view wants drawn, then the frame at rest.
    await page.waitForTimeout(700);
    for (let k = 0, calm = 0; k < 300 && calm < 8; k++) {
      await page.waitForTimeout(50);
      const busy = await page.evaluate(() => {
        const sp = window.__fleets.sprites;
        const st = window.__fleets.state();
        return (
          (sp ? sp.queued + sp.inFlight : 0) +
          (st.screens > 0.6 && !st.made ? 1 : 0)
        );
      });
      calm = busy === 0 ? calm + 1 : 0;
    }
    await page.evaluate(() => window.__fleets.rest(true));
    await page.waitForTimeout(600);
    // A ship's card, opened from this point's view: laid and whole.
    if (card) {
      const opened = await page.evaluate(
        (id) => window.__fleets.openCard(id),
        card,
      );
      if (!opened) throw new Error(`no card of ${card} at screen ${point.s}`);
      await page.waitForFunction(
        (id) => {
          const leaf = document.querySelector("[data-el=ship-card]");
          return (
            window.__fleets.card().placed &&
            leaf?.getAttribute("data-ship") === id &&
            Number(getComputedStyle(leaf).opacity) > 0.999
          );
        },
        card,
        { timeout: 120_000 },
      );
      await page.waitForTimeout(900);
    }
    // The index of the ships, opened from this point's view.
    if (indexLeaf) {
      const opened = await page.evaluate(() => window.__fleetsIndex?.open());
      if (!opened) throw new Error(`the index did not open at ${point.s}`);
      await page.waitForFunction(
        () => {
          const leaf = document.querySelector("[data-el=ship-index]");
          return leaf && Number(getComputedStyle(leaf).opacity) > 0.999;
        },
        null,
        { timeout: 60_000 },
      );
      await page.waitForTimeout(500);
    }
  } else {
    await scrollToPoint(page, point);
    await page.waitForTimeout(SETTLE_MS);
  }
  const at = fleets
    ? { point: point.s.toFixed(2), p: point.s / FLEETS_LENGTH }
    : {
        point: pointName(point),
        p: pointP(pin, point),
        ...(inInterlude(point) ? { phase: point.phase, t: point.t } : {}),
      };
  // The texts that show, their opacity as they show, and their line boxes
  // (CSS px).
  const texts = await page.evaluate(
    ([hidden, rootSelector]) => {
      const out = [];
      const root = document.querySelector(`${rootSelector} [data-layer=text]`);
      if (!root) return out;
      for (const el of root.querySelectorAll(
        "[data-el=chapter], [data-el=dateline], [data-caption], [data-el=ship-card] [data-card-row], [data-el=index-word], [data-el=ship-index] [data-index-row]",
      )) {
        const style = getComputedStyle(el);
        let opacity = Number(style.opacity);
        for (let a = el.parentElement; a; a = a.parentElement)
          opacity *= Number(getComputedStyle(a).opacity);
        if (
          opacity < hidden ||
          style.visibility !== "visible" ||
          !el.textContent?.trim()
        )
          continue;
        const range = document.createRange();
        range.selectNodeContents(el);
        const boxes = [...range.getClientRects()]
          .filter((r) => r.width > 2 && r.height > 2)
          .map((r) => [r.left, r.top, r.width, r.height]);
        const [r, g, b] = style.color.match(/[\d.]+/g).map(Number);
        const row = el.getAttribute("data-card-row");
        const indexRow = el.getAttribute("data-index-row");
        out.push({
          id: row
            ? `card:${row}`
            : indexRow
              ? `index:${indexRow}`
              : (el.getAttribute("data-caption") ?? el.getAttribute("data-el")),
          size: Number.parseFloat(style.fontSize),
          color: [r, g, b],
          opacity,
          boxes,
        });
      }
      return out;
    },
    [HIDDEN, ROOT],
  );
  await hideText(true);
  await page.waitForTimeout(150);
  const shot = await page.screenshot();
  await hideText(false);
  if (process.env.SHOTS)
    await writeFile(
      `${process.env.SHOTS}/contrast-${fleets ? `fleets-${point.s.toFixed(2)}` : pointFile(point)}.png`,
      shot,
    );
  const { data, info } = await sharp(shot)
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  // The fleets' labels in the frame shot, and the frame again without them.
  const heads = (
    await page.evaluate(() => [
      ...(window.__road?.routeLabels?.() ?? []),
      // Scene 3's plan in ink: the admirals' names.
      ...(window.__fleets?.plan?.()?.names ?? []).map((n) => ({
        ...n,
        id: `plan-${n.id}`,
      })),
      // Scene 3's ships' names in the review.
      ...(window.__fleets?.shipNames?.()?.names ?? []).map((n) => ({
        ...n,
        id: `name-${n.id}`,
      })),
    ])
  ).filter((h) => h.opacity >= HIDDEN);
  let under = null;
  if (heads.length) {
    await page.evaluate(() => {
      window.__road.hideRouteLabels(true);
      window.__fleets?.hidePlanNames?.(true);
      window.__fleets?.hideShipNames?.(true);
    });
    await page.waitForTimeout(150);
    await hideText(true);
    under = await sharp(await page.screenshot())
      .removeAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });
    await hideText(false);
    await page.evaluate(() => {
      window.__road.hideRouteLabels(false);
      window.__fleets?.hidePlanNames?.(false);
      window.__fleets?.hideShipNames?.(false);
    });
  }
  let unseen = 0;
  for (const h of heads) {
    const q = h.quad.map((v) => v * scale);
    const xs = q.filter((_, i) => i % 2 === 0);
    const ys = q.filter((_, i) => i % 2 === 1);
    const ratios = [];
    let pale = 0;
    let dark = 0;
    let changed = 0;
    const inkPale = luminance(...h.inkPale);
    const inkDark = luminance(...h.inkDark);
    const x0 = Math.max(0, Math.floor(Math.min(...xs)));
    const x1 = Math.min(info.width, Math.ceil(Math.max(...xs)));
    const y0 = Math.max(0, Math.floor(Math.min(...ys)));
    const y1 = Math.min(info.height, Math.ceil(Math.max(...ys)));
    const grounds = [];
    for (let y = y0; y < y1; y++)
      for (let x = x0; x < x1; x++) {
        if (!inQuad(q, x + 0.5, y + 0.5)) continue;
        const o = (y * info.width + x) * 3;
        const a = data;
        const b = under.data;
        const lb = luminance(b[o], b[o + 1], b[o + 2]);
        grounds.push(lb);
        const most = Math.max(
          Math.abs(a[o] - b[o]),
          Math.abs(a[o + 1] - b[o + 1]),
          Math.abs(a[o + 2] - b[o + 2]),
        );
        if (most > 8) changed++;
        const diff =
          Math.abs(a[o] - b[o]) +
          Math.abs(a[o + 1] - b[o + 1]) +
          Math.abs(a[o + 2] - b[o + 2]);
        if (diff > 24) {
          if (luminance(a[o], a[o + 1], a[o + 2]) > lb) pale++;
          else dark++;
        }
      }
    if (!grounds.length) continue;
    // Hidden: the frame is the same with it and without it.
    if (changed < Math.max(3, 0.01 * grounds.length)) {
      unseen++;
      continue;
    }
    const ink = pale >= dark ? inkPale : inkDark;
    for (const l of grounds) ratios.push(contrast(ink, l));
    ratios.sort((u, v) => u - v);
    rows.push({
      ...at,
      id: `route:${h.id}`,
      text: h.text,
      size: h.emPx,
      opacity: h.opacity,
      ratio: ratios[Math.floor(0.05 * (ratios.length - 1))],
      mixed: Math.min(pale, dark) > 0.1 * (pale + dark),
    });
  }
  for (const t of texts) {
    const lums = [];
    for (const [x, y, w, h] of t.boxes) {
      const x0 = Math.max(0, Math.floor(x * scale));
      const y0 = Math.max(0, Math.floor(y * scale));
      const x1 = Math.min(info.width, Math.ceil((x + w) * scale));
      const y1 = Math.min(info.height, Math.ceil((y + h) * scale));
      for (let yy = y0; yy < y1; yy++)
        for (let xx = x0; xx < x1; xx++) {
          const o = (yy * info.width + xx) * 3;
          lums.push(luminance(data[o], data[o + 1], data[o + 2]));
        }
    }
    if (!lums.length) continue;
    lums.sort((a, b) => a - b);
    const bright = lums[Math.floor(0.95 * (lums.length - 1))];
    const ink = luminance(...t.color);
    // (Dark ink on a paler ground, a ship's card and no other row: the dark
    // end of its ground is the one it reads worst on.)
    const darkInk =
      (t.id.startsWith("card:") || t.id.startsWith("index:")) &&
      ink < lums[Math.floor(0.5 * (lums.length - 1))];
    const ground = darkInk
      ? lums[Math.floor(0.05 * (lums.length - 1))]
      : bright;
    rows.push({
      ...at,
      id: t.id,
      size: t.size,
      opacity: t.opacity,
      ratio: contrast(ink, ground),
    });
  }
  const line = rows
    .filter((r) => r.point === at.point)
    .map(
      (r) =>
        `${r.id} ${r.ratio.toFixed(2)}${r.opacity < 0.995 ? `@${r.opacity.toFixed(2)}` : ""}`,
    )
    .join("  ");
  console.log(
    `${at.point.padStart(10)}  ${line || "(no text shows)"}${unseen ? `  (${unseen} fleet labels unseen)` : ""}`,
  );
  if (indexLeaf) {
    await page.evaluate(() => window.__fleetsIndex?.close());
    await page.waitForFunction(
      () =>
        document.querySelector("[data-el=ship-index]") === null &&
        !window.__fleets.card().held,
      null,
      { timeout: 30_000 },
    );
  }
}

// The worst row of each element, worst first.
const worst = new Map();
for (const r of rows) {
  const w = worst.get(r.id);
  if (!w || r.ratio < w.ratio) worst.set(r.id, r);
}
console.log("worst per element:");
for (const r of [...worst.values()].sort((a, b) => a.ratio - b.ratio))
  console.log(
    `  ${r.id.padEnd(28)} ${r.ratio.toFixed(2)} at ${r.point}${r.opacity < 0.995 ? ` (opacity ${r.opacity.toFixed(2)})` : ""}${r.text ? ` "${r.text}"` : ""}${r.mixed ? " (across a coast)" : ""}`,
  );
const routes = rows.filter((r) => r.id.startsWith("route:"));
if (routes.length)
  console.log(
    `route labels below 4.5:1: ${routes.filter((r) => r.ratio < 4.5).length} of ${routes.length}; across a coast: ${routes.filter((r) => r.mixed).length}`,
  );
const shipNames = rows.filter((r) => r.id.startsWith("route:name-"));
if (shipNames.length) {
  const sorted = shipNames.map((r) => r.ratio).sort((a, b) => a - b);
  console.log(
    `ships' names below 4.5:1: ${shipNames.filter((r) => r.ratio < 4.5).length} of ${shipNames.length} (the least ${sorted[0].toFixed(2)}, the median ${sorted[Math.floor(sorted.length / 2)].toFixed(2)}); readable ones (0.5 or more) below 4.5:1: ${shipNames.filter((r) => r.ratio < 4.5 && r.opacity >= 0.5).length} of ${shipNames.filter((r) => r.opacity >= 0.5).length}`,
  );
}
const painted = rows.filter((r) => r.phase);
if (painted.length)
  console.log(
    `in the interlude, below 4.5:1: ${painted.filter((r) => r.ratio < 4.5).length} of ${painted.length}`,
  );
console.log(
  `below 4.5:1: ${rows.filter((r) => r.ratio < 4.5).length} of ${rows.length}`,
);
if (process.env.JSON) await writeFile(process.env.JSON, JSON.stringify(rows));
await browser.close();

/** Whether a point lies inside a convex quad (corners x, y in order). */
function inQuad(q, x, y) {
  let sign = 0;
  for (let i = 0; i < 4; i++) {
    const ax = q[i * 2];
    const ay = q[i * 2 + 1];
    const bx = q[((i + 1) % 4) * 2];
    const by = q[((i + 1) % 4) * 2 + 1];
    const c = (bx - ax) * (y - ay) - (by - ay) * (x - ax);
    if (c === 0) continue;
    if (!sign) sign = Math.sign(c);
    else if (Math.sign(c) !== sign) return false;
  }
  return true;
}

/**
 * Scene 3 as its stills, and the phones (B3 part 2), by the same measure:
 * the text made transparent, the ground under each line box, pale text held
 * against the 95th percentile of its ground and dark ink against the 5th.
 * Every text that shows is measured, with the opacity it shows at (a row
 * keeps it; below 0.05 skipped), where its line boxes lie in the frame.
 * - SCENE=fleets NOWEBGL=1: scene 3 over its stills in the pinned stage
 *   (the browser's 3D APIs off), its screens reached by the page's own
 *   scroll (there is no `__fleets` there: scene 2's map to its end, then a
 *   viewport height a screen, as no-webgl.spec.ts does): its chapter
 *   marker, date line, captions and the index's running head. With INDEX=1
 *   the index's leaf is opened at each point by a click on the running
 *   head, and with CARD=<id> her card by a click on her name in it; where
 *   the running head does not show (outside the review) the point is
 *   measured without them. Then Escape until both are gone.
 * - SCENE=fleets REDUCED=1: the reduced-motion page's scene 3, each figure
 *   twice: its still at the screen's top (the running heads over the
 *   review's, and with INDEX=1 or CARD=<id> the leaves opened from it), and
 *   its caption read under it (the caption's foot at the screen's foot).
 *   Points, if any, name the figures to measure (all by default).
 * - PHONE=1 (W, H, S as a phone's, with touch): the fallback's first screen
 *   (its date line, title, notice and the line under it), the phones' list
 *   a screen at a time (its title, opening line, heads, every name and its
 *   number), then one card unfolded and read through (CARD=<id>, or the
 *   first with the most rows). The list's ink is dark on its paper. A row's
 *   opacity is a constant of its style here (the names' numbers), so its
 *   colour is laid over the ground pixel it is held against, as it shows.
 * JSON and SHOTS as above. Ends with the worst row of each element, every
 * row below 4.5:1 and how many there are; exit 1 on a page error or a leaf
 * that would not open or close.
 */
async function stillsAndPhones() {
  const mode = phone ? "phone" : reduced ? "reduced" : "nowebgl";
  const browser = await chromium.launch({
    channel: "chromium",
    ...(noWebGL ? { args: ["--disable-3d-apis"] } : {}),
  });
  const context = await browser.newContext({
    viewport: { width, height },
    deviceScaleFactor: scale,
    ...(phone ? { isMobile: true, hasTouch: true } : {}),
    ...(reduced ? { reducedMotion: "reduce" } : {}),
  });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(
    `${base}/${process.env.QUERY ? `?${process.env.QUERY}` : ""}`,
  );
  await page.evaluate(() => document.fonts.ready);

  /** What is measured: a selector, and how its rows are named. */
  const specs = phone
    ? [
        ["[data-fallback] p", "fallback"],
        ["[data-ship-list] h2", "list:title"],
        ["[data-ship-list] .sl-lede", "list:lede"],
        ["[data-ship-list] h3", "list:fleet"],
        ["[data-ship-list] h4", "list:column"],
        ["[data-ship-list] [data-list-name]", "list:name"],
        ["[data-ship-list] .sl-num", "list:number"],
        ["[data-list-card] [data-card-row]", "list:card"],
      ]
    : [
        [
          "#fleets [data-layer=text] :is([data-el=chapter], [data-el=dateline], [data-caption], [data-el=index-word])",
          "scene",
        ],
        [
          "[data-fleets-stills=stacked] :is([data-caption], [data-el=index-word], [data-el=stills-index-word])",
          "scene",
        ],
        ["[data-el=ship-card] [data-card-row]", "card"],
        ["[data-el=ship-index] [data-index-row]", "index"],
      ];
  const HIDE = phone
    ? "[data-fallback] p, [data-ship-list], [data-ship-list] * { color: transparent !important; }"
    : "#fleets [data-layer=text] h2, #fleets [data-layer=text] p, #fleets [data-el=index-word], [data-fleets-stills=stacked] figcaption, [data-fleets-stills=stacked] figcaption *, [data-fleets-stills=stacked] [data-el=index-word], [data-fleets-stills=stacked] [data-el=stills-index-word], [data-el=ship-card], [data-el=ship-card] *, [data-el=ship-index], [data-el=ship-index] * { color: transparent !important; }";
  const hide = (on) =>
    page.evaluate(
      ([on, css]) => {
        let style = document.getElementById("contrast-hide");
        if (!style) {
          style = document.createElement("style");
          style.id = "contrast-hide";
          style.textContent = css;
          document.head.append(style);
        }
        style.disabled = !on;
      },
      [on, HIDE],
    );

  /** The texts that show now, their opacity as they show, their line boxes in the frame (CSS px). */
  const collect = () =>
    page.evaluate(
      ([specs, hidden]) => {
        const out = [];
        const seen = new Set();
        const toRgb = (color) => {
          const m = color.match(/^rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)/);
          if (m) return [Number(m[1]), Number(m[2]), Number(m[3])];
          // (Any other notation: as a 2D canvas of its own paints it.)
          const c = document.createElement("canvas").getContext("2d");
          c.fillStyle = color;
          c.fillRect(0, 0, 1, 1);
          return [...c.getImageData(0, 0, 1, 1).data.slice(0, 3)];
        };
        const FALLBACK = ["dateline", "title", "notice"];
        for (const [selector, rule] of specs) {
          [...document.querySelectorAll(selector)].forEach((el, i) => {
            if (seen.has(el)) return;
            seen.add(el);
            const style = getComputedStyle(el);
            let opacity = Number(style.opacity);
            for (let a = el.parentElement; a; a = a.parentElement)
              opacity *= Number(getComputedStyle(a).opacity);
            if (
              opacity < hidden ||
              style.visibility !== "visible" ||
              !el.textContent?.trim()
            )
              return;
            const range = document.createRange();
            range.selectNodeContents(el);
            const boxes = [...range.getClientRects()]
              .filter(
                (r) =>
                  r.width > 2 &&
                  r.height > 2 &&
                  r.bottom > 0 &&
                  r.top < innerHeight &&
                  r.right > 0 &&
                  r.left < innerWidth,
              )
              .map((r) => [r.left, r.top, r.width, r.height]);
            if (!boxes.length) return;
            let id = rule;
            if (rule === "scene")
              id =
                el.getAttribute("data-caption") ?? el.getAttribute("data-el");
            else if (rule === "card")
              id = `card:${el.getAttribute("data-card-row")}`;
            else if (rule === "index")
              id = `index:${el.getAttribute("data-index-row")}`;
            else if (rule === "list:card")
              id = `list:card-${el.getAttribute("data-card-row")}`;
            else if (rule === "fallback")
              id = `fallback:${el.getAttribute("data-el") ?? FALLBACK[i] ?? i}`;
            out.push({
              id,
              text: el.textContent.trim().replace(/\s+/g, " ").slice(0, 48),
              size: Number.parseFloat(style.fontSize),
              color: toRgb(style.color),
              opacity,
              boxes,
            });
          });
        }
        return out;
      },
      [specs, HIDDEN],
    );

  const rows = [];
  /** Measures what shows now, as the point `point`. */
  async function measure(point) {
    const texts = await collect();
    await hide(true);
    await page.waitForTimeout(150);
    const shot = await page.screenshot();
    await hide(false);
    if (process.env.SHOTS)
      await writeFile(
        `${process.env.SHOTS}/contrast-${mode}-${width}x${height}-${point.replace(/[^\w.-]+/g, "_")}.png`,
        shot,
      );
    const { data, info } = await sharp(shot)
      .removeAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });
    const s = info.width / width;
    const here = [];
    for (const t of texts) {
      // Each ground pixel: its luminance and its place in the frame.
      const lums = [];
      const places = [];
      for (const [x, y, w, h] of t.boxes) {
        const x0 = Math.max(0, Math.floor(x * s));
        const y0 = Math.max(0, Math.floor(y * s));
        const x1 = Math.min(info.width, Math.ceil((x + w) * s));
        const y1 = Math.min(info.height, Math.ceil((y + h) * s));
        for (let yy = y0; yy < y1; yy++)
          for (let xx = x0; xx < x1; xx++) {
            const o = (yy * info.width + xx) * 3;
            lums.push(luminance(data[o], data[o + 1], data[o + 2]));
            places.push(o);
          }
      }
      if (!lums.length) continue;
      const order = Uint32Array.from(lums.keys()).sort(
        (a, b) => lums[a] - lums[b],
      );
      const at = (q) => order[Math.floor(q * (order.length - 1))];
      const ink = luminance(...t.color);
      // Dark ink on a paler ground (the leaves, the phones' list): held
      // against the dark end of its ground; pale text against the bright.
      const dark =
        (phone || /^(card|index):/.test(t.id)) && ink < lums[at(0.5)];
      const g = at(dark ? 0.05 : 0.95);
      let shown = ink;
      if (phone && t.opacity < 0.995) {
        const o = places[g];
        shown = luminance(
          ...t.color.map(
            (v, k) => t.opacity * v + (1 - t.opacity) * data[o + k],
          ),
        );
      }
      const row = {
        mode,
        point,
        id: t.id,
        text: t.text,
        size: t.size,
        opacity: t.opacity,
        ratio: contrast(shown, lums[g]),
      };
      rows.push(row);
      here.push(row);
    }
    console.log(
      `${point.padStart(18)}  ${here.map((r) => `${r.id} ${r.ratio.toFixed(2)}${r.opacity < 0.995 ? `@${r.opacity.toFixed(2)}` : ""}`).join("  ") || "(no text shows)"}`,
    );
  }

  let failed = 0;
  /** The index's leaf by its running head within `scope`, and with CARD her card from it; false where the running head does not show. */
  async function openLeaves(scope) {
    if (!indexLeaf && !card) return false;
    const word = page
      .locator(
        `${scope} :is([data-el=index-word], [data-el=stills-index-word])`,
      )
      .first();
    if (!(await word.count()) || !(await word.isVisible())) return false;
    const shows = await word.evaluate((el) => {
      let o = 1;
      for (let a = el; a; a = a.parentElement)
        o *= Number(getComputedStyle(a).opacity);
      return o;
    });
    if (shows < 0.5) return false;
    try {
      await word.click({ timeout: 15_000 });
      await page.waitForFunction(
        () => {
          const leaf = document.querySelector("[data-el=ship-index]");
          return leaf && Number(getComputedStyle(leaf).opacity) > 0.999;
        },
        null,
        { timeout: 30_000 },
      );
      if (card) {
        await page
          .locator(
            `[data-el=ship-index] [data-el=ship-index-name][data-ship="${card}"]`,
          )
          .click({ timeout: 15_000 });
        await page.waitForFunction(
          (id) => {
            const leaf = document.querySelector("[data-el=ship-card]");
            return (
              leaf?.getAttribute("data-ship") === id &&
              Number(getComputedStyle(leaf).opacity) > 0.999
            );
          },
          card,
          { timeout: 30_000 },
        );
      }
    } catch (e) {
      failed++;
      console.log(
        `FAIL the leaves did not open in ${scope}: ${e.message.split("\n")[0]}`,
      );
      return true;
    }
    await page.waitForTimeout(500);
    return true;
  }
  /** Escape until neither leaf shows. */
  async function closeLeaves() {
    for (let k = 0; k < 4; k++) {
      const open = await page.evaluate(() =>
        [
          ...document.querySelectorAll(
            "[data-el=ship-card], [data-el=ship-index]",
          ),
        ].some(
          (el) =>
            el.getBoundingClientRect().width > 0 &&
            Number(getComputedStyle(el).opacity) > 0.01,
        ),
      );
      if (!open) return;
      await page.keyboard.press("Escape");
      await page.waitForTimeout(900);
    }
    failed++;
    console.log("FAIL a leaf still shows after Escape");
  }
  const scrollTop = (y) =>
    page.evaluate((top) => {
      if (window.__lenis)
        window.__lenis.scrollTo(top, { immediate: true, force: true });
      else window.scrollTo(0, top);
    }, y);
  const imagesIn = (selector) =>
    page.waitForFunction(
      (sel) =>
        [...document.querySelectorAll(sel)].every(
          (img) => img.complete && img.naturalWidth > 0,
        ),
      selector,
      { timeout: 60_000 },
    );
  const span = (selector) =>
    page.evaluate((sel) => {
      const r = document.querySelector(sel).getBoundingClientRect();
      return [r.top + window.scrollY, r.bottom + window.scrollY];
    }, selector);

  if (mode === "nowebgl") {
    // The chart fails and the stills take its place; every still loaded.
    await page
      .locator("#road [data-fleets-stills=crossfade] [data-still=dawn]")
      .waitFor({ state: "attached", timeout: 60_000 });
    await imagesIn("#road img");
    const end = await page.evaluate(
      () => window.__roadScroll?.scrollFor(1) ?? Number.NaN,
    );
    if (!Number.isFinite(end)) throw new Error("no window.__roadScroll");
    for (const point of points) {
      await scrollTop(end + point.s * height);
      // The scrub takes 0.6 s.
      await page.waitForTimeout(1400);
      const opened = await openLeaves("#fleets");
      await measure(point.s.toFixed(2));
      if (opened) await closeLeaves();
    }
  } else if (mode === "reduced") {
    const figures = page.locator("[data-fleets-stills=stacked] figure");
    await figures.first().waitFor({ timeout: 60_000 });
    const ids = await figures.evaluateAll((els) =>
      els.map((el) => el.getAttribute("data-still")),
    );
    const only = process.argv.slice(2);
    for (const id of ids) {
      if (only.length && !only.includes(id)) continue;
      const figure = `[data-fleets-stills=stacked] figure[data-still="${id}"]`;
      // Its still at the screen's top.
      await scrollTop((await span(figure))[0]);
      await imagesIn(`${figure} img`);
      await page.waitForTimeout(400);
      const opened = await openLeaves(figure);
      await measure(`${id}:still`);
      if (opened) await closeLeaves();
      // Its caption read under it, the caption's foot at the screen's foot.
      await scrollTop((await span(`${figure} figcaption`))[1] - height);
      await page.waitForTimeout(400);
      await measure(`${id}:caption`);
    }
  } else {
    await page.locator("[data-fallback]").waitFor({ timeout: 60_000 });
    await page.waitForFunction(
      () =>
        document.querySelectorAll("[data-ship-list] [data-list-name]").length >=
        60,
      null,
      { timeout: 60_000 },
    );
    await page.waitForTimeout(1000);
    await scrollTop(0);
    await page.waitForTimeout(300);
    await measure("first-screen");
    // The list a screen at a time.
    const [top, bottom] = await span("[data-ship-list]");
    let k = 0;
    for (let y = top; y < bottom - 0.2 * height; y += 0.85 * height) {
      await scrollTop(y);
      await page.waitForTimeout(250);
      await measure(`list-${k++}`);
    }
    // One card unfolded: CARD, or the first with the most rows.
    let id = process.env.CARD ?? "";
    if (!id)
      id = await page.evaluate(async () => {
        const frame = () => new Promise((r) => requestAnimationFrame(r));
        let best = "";
        let most = 0;
        for (const li of document.querySelectorAll("[data-list-ship]")) {
          const ship = li.getAttribute("data-list-ship");
          li.querySelector("button").click();
          await frame();
          await frame();
          const n = document.querySelectorAll(
            `[data-list-card="${ship}"] [data-card-row]`,
          ).length;
          li.querySelector("button").click();
          await frame();
          if (n > most) {
            most = n;
            best = ship;
          }
        }
        return best;
      });
    const name = page.locator(`[data-list-ship="${id}"] button.sl-name`);
    await name.scrollIntoViewIfNeeded();
    await name.tap();
    await page.locator(`[data-list-card="${id}"]`).waitFor();
    const [from, to] = await span(`[data-list-ship="${id}"]`);
    k = 0;
    for (
      let y = from - 0.1 * height;
      y < to - 0.2 * height;
      y += 0.85 * height
    ) {
      await scrollTop(y);
      await page.waitForTimeout(250);
      await measure(`card-${id}-${k++}`);
    }
  }

  const worst = new Map();
  for (const r of rows) {
    const w = worst.get(r.id);
    if (!w || r.ratio < w.ratio) worst.set(r.id, r);
  }
  console.log(`worst per element (${mode}, ${width}x${height} at ${scale}):`);
  for (const r of [...worst.values()].sort((a, b) => a.ratio - b.ratio))
    console.log(
      `  ${r.id.padEnd(28)} ${r.ratio.toFixed(2)} at ${r.point}${r.opacity < 0.995 ? ` (opacity ${r.opacity.toFixed(2)})` : ""} "${r.text}"`,
    );
  const below = rows.filter((r) => r.ratio < 4.5);
  for (const r of below)
    console.log(
      `  below 4.5:1: ${r.id} ${r.ratio.toFixed(2)} at ${r.point}${r.opacity < 0.995 ? ` (opacity ${r.opacity.toFixed(2)})` : ""} "${r.text}"`,
    );
  console.log(`below 4.5:1: ${below.length} of ${rows.length}`);
  if (errors.length) console.log(`page errors: ${errors.join(" | ")}`);
  if (failed) console.log(`${failed} failures opening or closing the leaves`);
  if (process.env.JSON) await writeFile(process.env.JSON, JSON.stringify(rows));
  await browser.close();
  if (failed || errors.length) process.exit(1);
}
