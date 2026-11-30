// The fallback's first screen with the line under its notice (B3 part 2, the
// owner's answer 2: "The sixty ships of the line, each with her card, are
// listed below." under "This story is designed for a desktop browser.", in
// the same face and colour, the rest of the first screen unchanged), at the
// nine fallback devices of devices.mjs (development only):
//
//   npm run build, serve out/ (served.mjs must print OK), then
//   node scripts/dev/phones-first-line.mjs <out-dir> [<part-1-frames-dir>]
//
// At each device, the page at its top, once its art, its list and its faces
// are in (headless shell: it draws in software, the same pixels take after
// take):
// - the frame as it is (`<name>.png`), and the boxes and styles of the first
//   screen's text and of the ship's box;
// - then the new line taken out of the page (`[data-el=list-notice]`
//   removed: the page's own DOM without it, which is the screen before this
//   part) and the same again (`<name>-without.png`).
// Checked:
// - the new line shows, within the first screen (its foot at least the
//   screen's bottom padding above the screen's foot, as the notice's was),
//   directly under the notice (its top the notice's foot), in the notice's
//   face, size, weight, style, colour, line height and measure; how many
//   lines it takes;
// - the date line, the title and the notice: the same text, the same
//   styles and the same size with and without it, each moved by the same
//   height (the new line's) straight up, not sideways;
// - every pixel of the frame outside the text's boxes (each one's box with
//   and without the line, widened by a fifth of its type's size for its
//   letters' strokes) the same with and without it: the sky, the sun, the
//   ship, the sea, the shades;
// - the text block does not meet the ship's box where it did not before.
// With <part-1-frames-dir> (part 1's `phones-first-screen.mjs` frames of
// its five devices, `.claude/b3p1/phones-after`): each frame without the
// line is part 1's to the pixel, which proves that taking the line out
// gives the screen as it was.
// BASE (http://127.0.0.1:4173). Exit 1 on any failure.

import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { chromium } from "@playwright/test";
import sharp from "sharp";

const DEVICES = [
  { name: "phone-390x844", viewport: [390, 844], scale: 3 },
  { name: "phone-landscape-844x390", viewport: [844, 390], scale: 3 },
  { name: "phone-360x640", viewport: [360, 640], scale: 2 },
  { name: "android-412x915", viewport: [412, 915], scale: 2.625 },
  { name: "tablet-820x1180", viewport: [820, 1180], scale: 2 },
  { name: "tablet-landscape-1180x820", viewport: [1180, 820], scale: 2 },
  { name: "tablet-pro-1024x1366", viewport: [1024, 1366], scale: 2 },
  {
    name: "tablet-pro-landscape-1366x1024",
    viewport: [1366, 1024],
    scale: 2,
  },
  { name: "touch-laptop-1366x768", viewport: [1366, 768], scale: 1.5 },
];
const STYLE_KEYS = [
  "fontFamily",
  "fontSize",
  "fontWeight",
  "fontStyle",
  "color",
  "lineHeight",
  "letterSpacing",
  "maxWidth",
];

const base = process.env.BASE ?? "http://127.0.0.1:4173";
const [outArg, part1Arg] = process.argv.slice(2);
if (!outArg) {
  console.error("usage: phones-first-line.mjs <out-dir> [<part-1-frames-dir>]");
  process.exit(2);
}
const outDir = path.resolve(outArg);
mkdirSync(outDir, { recursive: true });
const part1 = part1Arg ? path.resolve(part1Arg) : null;

/** The first screen's text and the ship's box, as the page lays them. */
function layout(keys) {
  const screen = document.querySelector("[data-fallback]");
  const block = screen?.lastElementChild;
  const ps = block ? [...block.querySelectorAll(":scope > p")] : [];
  const line = document.querySelector("[data-el=list-notice]");
  // (The ship's box, cut at her waterline.)
  const ship =
    screen?.querySelector("[aria-hidden=true] > div.overflow-hidden") ?? null;
  const box = (el) => {
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return [r.left, r.top, r.right, r.bottom];
  };
  const item = (el) => {
    if (!el) return null;
    const cs = getComputedStyle(el);
    const lh = Number.parseFloat(cs.lineHeight);
    return {
      text: el.textContent,
      box: box(el),
      style: Object.fromEntries(keys.map((k) => [k, cs[k]])),
      fontSize: Number.parseFloat(cs.fontSize),
      lines: lh > 0 ? Math.round(el.getBoundingClientRect().height / lh) : 0,
    };
  };
  const others = ps.filter((p) => p !== line);
  return {
    W: innerWidth,
    H: innerHeight,
    scrollY,
    paddingBottom: screen
      ? Number.parseFloat(getComputedStyle(screen).paddingBottom)
      : Number.NaN,
    screenBox: box(screen),
    texts: others.map(item),
    line: item(line),
    ship: box(ship),
  };
}

const meets = (a, b) =>
  a && b && a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];

async function raw(file) {
  return sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
}

async function differing(fileA, fileB, skip, scale) {
  const [a, b] = await Promise.all([raw(fileA), raw(fileB)]);
  if (a.info.width !== b.info.width || a.info.height !== b.info.height)
    return { size: false };
  const { width, height } = a.info;
  let differ = 0;
  let most = 0;
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      const cx = x / scale;
      const cy = y / scale;
      if (
        skip.some(
          ([l, t, r, btm]) => cx >= l && cx <= r && cy >= t && cy <= btm,
        )
      )
        continue;
      const i = (y * width + x) * 4;
      const d = Math.max(
        Math.abs(a.data[i] - b.data[i]),
        Math.abs(a.data[i + 1] - b.data[i + 1]),
        Math.abs(a.data[i + 2] - b.data[i + 2]),
        Math.abs(a.data[i + 3] - b.data[i + 3]),
      );
      if (d) {
        differ++;
        most = Math.max(most, d);
      }
    }
  return { size: true, differ, most };
}

const browser = await chromium.launch();
const failures = [];
const fail = (name, what) => {
  failures.push(`${name}: ${what}`);
  console.log(`  FAIL ${what}`);
};
const records = [];
try {
  for (const d of DEVICES) {
    console.log(`${d.name} (${d.viewport.join("x")} at ${d.scale}):`);
    const context = await browser.newContext({
      viewport: { width: d.viewport[0], height: d.viewport[1] },
      deviceScaleFactor: d.scale,
      isMobile: d.name !== "touch-laptop-1366x768",
      hasTouch: true,
    });
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", (e) => errors.push(String(e)));
    const pending = new Set();
    page.on("request", (r) => {
      if (!/^(data|blob):/.test(r.url())) pending.add(r);
    });
    page.on("requestfinished", (r) => pending.delete(r));
    page.on("requestfailed", (r) => pending.delete(r));
    await page.goto(`${base}/`, { waitUntil: "load" });
    const deadline = Date.now() + 60_000;
    let quiet = Date.now();
    while (Date.now() < deadline) {
      if (pending.size) quiet = Date.now();
      else if (Date.now() - quiet > 1000) break;
      await page.waitForTimeout(100);
    }
    await page.evaluate(() => document.fonts.ready);
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(600);
    const withFile = path.join(outDir, `${d.name}.png`);
    const withoutFile = path.join(outDir, `${d.name}-without.png`);
    const a = await page.evaluate(layout, STYLE_KEYS);
    await page.screenshot({ path: withFile });
    await page.evaluate(() =>
      document.querySelector("[data-el=list-notice]")?.remove(),
    );
    await page.waitForTimeout(400);
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(200);
    const b = await page.evaluate(layout, STYLE_KEYS);
    await page.screenshot({ path: withoutFile });
    await context.close();
    if (errors.length) fail(d.name, `page errors: ${errors.join("; ")}`);

    // The new line.
    const notice = a.texts[2];
    const line = a.line;
    if (!line || !notice) {
      fail(d.name, "no new line, or no notice");
      continue;
    }
    if (a.scrollY !== 0) fail(d.name, `not at the page's top (${a.scrollY})`);
    for (const k of STYLE_KEYS)
      if (line.style[k] !== notice.style[k])
        fail(
          d.name,
          `the line's ${k} ${line.style[k]} not the notice's ${notice.style[k]}`,
        );
    const gap = line.box[1] - notice.box[3];
    if (Math.abs(gap) > 0.5)
      fail(d.name, `the line ${gap.toFixed(2)} px from the notice's foot`);
    if (Math.abs(line.box[0] - notice.box[0]) > 0.5)
      fail(d.name, "the line not set at the notice's left");
    const foot = a.H - line.box[3];
    if (foot + 0.5 < b.paddingBottom || foot + 0.5 < a.paddingBottom)
      fail(
        d.name,
        `the line's foot ${foot.toFixed(1)} px above the screen's foot, under its padding ${a.paddingBottom}`,
      );
    if (
      line.text !==
      "The sixty ships of the line, each with her card, are listed below."
    )
      fail(d.name, `the line reads "${line.text}"`);
    // The rest: the same text, styles and sizes, each moved straight up by
    // the line's height.
    const rise = line.box[3] - line.box[1];
    const moved = [];
    if (b.texts.length !== a.texts.length)
      fail(
        d.name,
        `${b.texts.length} texts without the line, ${a.texts.length} with it`,
      );
    a.texts.forEach((t, i) => {
      const o = b.texts[i];
      if (!o) return;
      if (t.text !== o.text) fail(d.name, `text ${i} reads otherwise`);
      for (const k of STYLE_KEYS)
        if (t.style[k] !== o.style[k])
          fail(d.name, `text ${i}'s ${k} ${t.style[k]} for ${o.style[k]}`);
      const dw = t.box[2] - t.box[0] - (o.box[2] - o.box[0]);
      const dh = t.box[3] - t.box[1] - (o.box[3] - o.box[1]);
      if (Math.abs(dw) > 0.01 || Math.abs(dh) > 0.01)
        fail(
          d.name,
          `text ${i}'s size changed by ${dw.toFixed(2)} x ${dh.toFixed(2)}`,
        );
      const dx = t.box[0] - o.box[0];
      const dy = o.box[1] - t.box[1];
      if (Math.abs(dx) > 0.01) fail(d.name, `text ${i} moved sideways ${dx}`);
      if (Math.abs(dy - rise) > 0.01)
        fail(
          d.name,
          `text ${i} rose ${dy.toFixed(2)} px, the line is ${rise.toFixed(2)}`,
        );
      moved.push(dy);
    });
    // Every pixel outside the text's boxes.
    const skip = [];
    for (const [layoutAt, list] of [
      [a, [...a.texts, a.line]],
      [b, b.texts],
    ]) {
      void layoutAt;
      for (const t of list) {
        if (!t) continue;
        const pad = Math.max(4, 0.2 * t.fontSize);
        skip.push([
          t.box[0] - pad,
          t.box[1] - pad,
          t.box[2] + pad,
          t.box[3] + pad,
        ]);
      }
    }
    const px = await differing(withFile, withoutFile, skip, d.scale);
    if (!px.size) fail(d.name, "the two frames differ in size");
    else if (px.differ)
      fail(
        d.name,
        `${px.differ} pixels outside the text differ (by ${px.most} of 255 at most)`,
      );
    // The ship.
    const blockA = [
      Math.min(...a.texts.map((t) => t.box[0]), line.box[0]),
      Math.min(...a.texts.map((t) => t.box[1])),
      Math.max(...a.texts.map((t) => t.box[2]), line.box[2]),
      line.box[3],
    ];
    const blockB = [
      Math.min(...b.texts.map((t) => t.box[0])),
      Math.min(...b.texts.map((t) => t.box[1])),
      Math.max(...b.texts.map((t) => t.box[2])),
      Math.max(...b.texts.map((t) => t.box[3])),
    ];
    const shipNow = Boolean(meets(blockA, a.ship));
    const shipBefore = Boolean(meets(blockB, b.ship));
    if (shipNow && !shipBefore)
      fail(d.name, "the text block now meets the ship's box");
    // Part 1's frame, where there is one.
    let same = "";
    if (part1 && existsSync(path.join(part1, `${d.name}.png`))) {
      const p1 = await differing(
        path.join(part1, `${d.name}.png`),
        withoutFile,
        [],
        d.scale,
      );
      if (!p1.size) fail(d.name, "part 1's frame is of another size");
      else if (p1.differ)
        fail(
          d.name,
          `without the line, ${p1.differ} pixels differ from part 1's frame (by ${p1.most})`,
        );
      else same = "; without it, part 1's frame to the pixel";
    }
    const record = {
      device: d.name,
      lines: line.lines,
      rise,
      gap,
      foot,
      paddingBottom: a.paddingBottom,
      textTopWith: blockA[1],
      textTopWithout: blockB[1],
      shipBottom: a.ship ? a.ship[3] : null,
      shipMeetsBefore: shipBefore,
      shipMeetsNow: shipNow,
      outsideTextDiffer: px.differ ?? null,
    };
    records.push(record);
    console.log(
      `  the line in ${line.lines} line(s), ${line.style.fontSize} ${line.style.fontFamily.split(",")[0]} ${line.style.color}, directly under the notice (${gap.toFixed(2)} px), its foot ${foot.toFixed(1)} px above the screen's foot (the padding ${a.paddingBottom}); the date line, the title and the notice the same, each up by ${moved.map((v) => v.toFixed(2)).join(", ")} px; outside the text ${px.differ ?? "?"} pixels differ; the text's top ${blockA[1].toFixed(1)} (was ${blockB[1].toFixed(1)}), the ship's box to ${a.ship ? a.ship[3].toFixed(1) : "?"}, meeting it ${shipNow ? "yes" : "no"} (before: ${shipBefore ? "yes" : "no"})${same}`,
    );
  }
} finally {
  await browser.close();
}
writeFileSync(
  path.join(outDir, "records.json"),
  JSON.stringify(records, null, 1),
);
console.log(
  failures.length
    ? `phones-first-line: ${failures.length} failures`
    : `phones-first-line: the new line at all ${DEVICES.length} devices; the rest of the first screen as it was`,
);
process.exit(failures.length ? 1 : 0);
