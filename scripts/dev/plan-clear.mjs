// Scene 3's plan in ink (stage B, B1): do its strokes and its lettering lie
// on a ship or on text? (Development only, not part of the site or the
// tests.)
//   node scripts/dev/plan-clear.mjs [screen | from..to:step ...]
// With no arguments: screens 8 to 9.65 of scene 3's scroll every 0.05 (the
// plan's beat and the ink's going out). At each the page is jumped there by
// the scene's hook, brought to rest, and the plan's own report read
// (`__fleets.plan()`: each stroke's points on screen up to the pen, each
// admiral's name's outline, every ship drawn as the labels' own rule boxes
// her) with the fleets' labels (`__road.routeLabels()`) and the line boxes of
// the scene's text that shows (the chapter marker, the date line, the
// caption). Then, in CSS px:
//
// - every stroke that shows (0.02 or more of it) against every ship's box,
//   every fleet label's outline and every line of text: the gap from the
//   pen's edge (half the pen's width off the stroke's middle);
// - every name that shows (0.05 or more) against the same, and against the
//   strokes.
//
// A gap of 0 or less is one thing lying on another: each is listed, and the
// run exits 1. The least gap of each kind is printed for every size.
// Needs a server with the production build: BASE (http://127.0.0.1:4180), W,
// H, S (1280, 720, 1.5), INK (solid; the strokes lie alike in both); JSON=
// <file> writes every row.
import { writeFile } from "node:fs/promises";
import { chromium } from "@playwright/test";

const base = process.env.BASE ?? "http://127.0.0.1:4180";
const width = Number(process.env.W ?? 1280);
const height = Number(process.env.H ?? 720);
const scale = Number(process.env.S ?? 1.5);
const variant = process.env.INK ?? "solid";
const FLEETS_LENGTH = 18;
const STROKE_SHOWN = 0.02;
const TEXT_SHOWN = 0.05;

const points = [];
for (const arg of process.argv.length > 2
  ? process.argv.slice(2)
  : ["8..9.65:0.05"]) {
  const m = arg.match(/^([\d.]+)\.\.([\d.]+):([\d.]+)$/);
  if (!m) points.push(Number(arg));
  else
    for (let s = Number(m[1]); s <= Number(m[2]) + 1e-9; s += Number(m[3]))
      points.push(Math.round(s * 1e4) / 1e4);
}

/** The distance between two segments (0 if they cross). */
function segments(ax, ay, bx, by, cx, cy, dx, dy) {
  const cross = (ux, uy, vx, vy) => ux * vy - uy * vx;
  const d1 = cross(dx - cx, dy - cy, ax - cx, ay - cy);
  const d2 = cross(dx - cx, dy - cy, bx - cx, by - cy);
  const d3 = cross(bx - ax, by - ay, cx - ax, cy - ay);
  const d4 = cross(bx - ax, by - ay, dx - ax, dy - ay);
  if (d1 * d2 < 0 && d3 * d4 < 0) return 0;
  const point = (px, py, qx, qy, rx, ry) => {
    const ex = rx - qx;
    const ey = ry - qy;
    const l = ex * ex + ey * ey;
    const t =
      l > 0
        ? Math.min(1, Math.max(0, ((px - qx) * ex + (py - qy) * ey) / l))
        : 0;
    return Math.hypot(px - qx - t * ex, py - qy - t * ey);
  };
  return Math.min(
    point(ax, ay, cx, cy, dx, dy),
    point(bx, by, cx, cy, dx, dy),
    point(cx, cy, ax, ay, bx, by),
    point(dx, dy, ax, ay, bx, by),
  );
}

/** Whether a point lies inside a convex polygon (x, y pairs in order). */
function inside(poly, x, y) {
  let sign = 0;
  const n = poly.length / 2;
  for (let i = 0; i < n; i++) {
    const ax = poly[i * 2];
    const ay = poly[i * 2 + 1];
    const bx = poly[((i + 1) % n) * 2];
    const by = poly[((i + 1) % n) * 2 + 1];
    const c = (bx - ax) * (y - ay) - (by - ay) * (x - ax);
    if (c === 0) continue;
    if (!sign) sign = Math.sign(c);
    else if (Math.sign(c) !== sign) return false;
  }
  return true;
}

/** The distance between a polyline (or a closed polygon) and a convex polygon (0 if they touch or one holds the other). */
function apart(line, closed, poly) {
  if (line.length < 2 || poly.some((v) => Number.isNaN(v)))
    return Number.POSITIVE_INFINITY;
  if (inside(poly, line[0], line[1])) return 0;
  if (closed && inside(line, poly[0], poly[1])) return 0;
  let best = Number.POSITIVE_INFINITY;
  const n = line.length / 2;
  const m = poly.length / 2;
  const last = closed ? n : n - 1;
  for (let i = 0; i < Math.max(1, last); i++) {
    const j = (i + 1) % n;
    for (let k = 0; k < m; k++) {
      const l = (k + 1) % m;
      best = Math.min(
        best,
        segments(
          line[i * 2],
          line[i * 2 + 1],
          line[j * 2],
          line[j * 2 + 1],
          poly[k * 2],
          poly[k * 2 + 1],
          poly[l * 2],
          poly[l * 2 + 1],
        ),
      );
      if (best === 0) return 0;
    }
  }
  return best;
}

const rect = ([x0, y0, x1, y1]) => [x0, y0, x1, y0, x1, y1, x0, y1];

const browser = await chromium.launch({ channel: "chromium" });
const context = await browser.newContext({
  viewport: { width, height },
  deviceScaleFactor: scale,
});
const page = await context.newPage();
await page.goto(`${base}/?quality=0&ink=${variant}`);
await page.waitForFunction(
  () => window.__road?.ready === true && window.__fleets?.ready === true,
  null,
  { timeout: 240_000 },
);

const rows = [];
const least = new Map();
const note = (kind, gap, s, what) => {
  const was = least.get(kind);
  if (!was || gap < was.gap) least.set(kind, { gap, s, what });
  if (gap <= 0) rows.push({ s, kind, gap, what });
};
let frames = 0;
let inked = 0;
let named = 0;
for (const s of points) {
  await page.evaluate((q) => window.__fleets.jump(q), s / FLEETS_LENGTH);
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
  // The lettering's own clock: a label's least time at a place and its crossfade.
  await page.waitForTimeout(2000);
  const got = await page.evaluate((hidden) => {
    const plan = window.__fleets.plan?.() ?? null;
    const labels = (window.__road?.routeLabels?.() ?? []).filter(
      (h) => h.opacity >= hidden,
    );
    const text = [];
    const root = document.querySelector("#fleets [data-layer=text]");
    for (const el of root?.querySelectorAll(
      "[data-el=chapter], [data-el=dateline], [data-caption]",
    ) ?? []) {
      const style = getComputedStyle(el);
      let opacity = Number(style.opacity);
      for (let a = el.parentElement; a; a = a.parentElement)
        opacity *= Number(getComputedStyle(a).opacity);
      if (opacity < hidden || !el.textContent?.trim()) continue;
      const range = document.createRange();
      range.selectNodeContents(el);
      for (const r of range.getClientRects())
        if (r.width > 2 && r.height > 2)
          text.push({
            id: el.getAttribute("data-caption") ?? el.getAttribute("data-el"),
            box: [r.left, r.top, r.right, r.bottom],
          });
    }
    return { plan, labels, text };
  }, TEXT_SHOWN);
  await page.evaluate(() => window.__fleets.rest(false));
  if (!got.plan) throw new Error("the page has no plan in ink (__fleets.plan)");
  frames++;
  const { plan, labels, text } = got;
  const half = plan.penPx / 2;
  const strokes = plan.strokes.filter(
    (t) => t.shown >= STROKE_SHOWN && t.px.length >= 4,
  );
  const names = plan.names.filter((n) => n.opacity >= TEXT_SHOWN);
  if (strokes.length) inked++;
  if (names.length) named++;
  for (const t of strokes) {
    for (const ship of plan.ships)
      note(
        "a stroke and a ship",
        apart(t.px, false, rect(ship.box)) - half,
        s,
        `${t.id} / ${ship.id}`,
      );
    for (const l of labels)
      note(
        "a stroke and a fleet's label",
        apart(t.px, false, l.quad) - half,
        s,
        `${t.id} / ${l.text}`,
      );
    for (const line of text)
      note(
        "a stroke and the scene's text",
        apart(t.px, false, rect(line.box)) - half,
        s,
        `${t.id} / ${line.id}`,
      );
  }
  for (const n of names) {
    for (const ship of plan.ships)
      note(
        "a name and a ship",
        apart(n.quad, true, rect(ship.box)),
        s,
        `${n.text} / ${ship.id}`,
      );
    for (const l of labels)
      note(
        "a name and a fleet's label",
        apart(n.quad, true, l.quad),
        s,
        `${n.text} / ${l.text}`,
      );
    for (const line of text)
      note(
        "a name and the scene's text",
        apart(n.quad, true, rect(line.box)),
        s,
        `${n.text} / ${line.id}`,
      );
    for (const t of strokes)
      note(
        "a name and a stroke",
        apart(t.px, false, n.quad) - half,
        s,
        `${n.text} / ${t.id}`,
      );
    for (const other of names)
      if (other !== n)
        note(
          "a name and a name",
          apart(n.quad, true, other.quad),
          s,
          `${n.text} / ${other.text}`,
        );
  }
  // No name twice in a frame: a fleet's label and an admiral's name of one
  // commander both readable (half strength or more).
  for (const n of plan.names)
    for (const l of labels)
      if (
        n.opacity >= 0.5 &&
        l.opacity >= 0.5 &&
        l.text.startsWith(`${n.text},`)
      )
        rows.push({
          s,
          kind: "a name twice",
          gap: 0,
          what: `${n.text} ${n.opacity.toFixed(2)} / ${l.text} ${l.opacity.toFixed(2)}`,
        });
}
await browser.close();

console.log(
  `${width}x${height} at ${scale}, ${variant}: ${frames} frames (screens ${points[0]} to ${points.at(-1)}), the ink in ${inked}, a name in ${named}`,
);
for (const [kind, { gap, s, what }] of [...least].sort(
  (a, b) => a[1].gap - b[1].gap,
))
  console.log(
    `  ${kind.padEnd(30)} least gap ${gap.toFixed(1)} px at ${s} (${what})`,
  );
for (const r of rows)
  console.log(`  ON: ${r.kind} at ${r.s}: ${r.what} (${r.gap.toFixed(1)} px)`);
console.log(
  `things lying on one another: ${rows.length}${inked === 0 ? " (but no frame had the ink: nothing was checked)" : ""}`,
);
if (process.env.JSON)
  await writeFile(
    process.env.JSON,
    JSON.stringify({ rows, least: [...least] }),
  );
process.exit(rows.length > 0 || inked === 0 ? 1 : 0);
