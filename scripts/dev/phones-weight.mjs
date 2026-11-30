// What a phone fetches, file by file: its bytes as they are and as our
// server sent them (it gzips), and whether any script it fetched holds the
// chart (three.js, the chart engine, scene 3's director, the ships' data
// module), told by marker strings looked for in each body.
//
//   npm run build, serve out/ (served.mjs must print OK), then
//   node scripts/dev/phones-weight.mjs <out.json> [base.json]
//
// BASE (http://127.0.0.1:4173). A phone 390x844 at scale 3 (`isMobile`,
// `hasTouch`) opens the page, waits for it to be quiet, scrolls to the end,
// opens the first ship's card (where there is a list), waits again; every
// response goes into out.json. With base.json (the same run on the build
// before), a file whose URL the base did not fetch is marked "new" (names
// are hashed by content: an unchanged file keeps its name), one the base
// fetched and this build does not "gone".

import { readFileSync, writeFileSync } from "node:fs";
import { chromium } from "@playwright/test";

/** Strings found only in what the phone must not load (minified names change; these do not). */
export const CHART_MARKERS = [
  ["three.js", "isWebGLRenderer"],
  ["the chart engine", "half-float render targets are not supported"],
  ["scene 3's director", "scene 3: no ship"],
  ["the ships' data module", "Dictionnaire des capitaines de vaisseau"],
];
export const CHART_PATHS = ["/chart/", "/stills/", "/fonts/3d/"];

const [outFile, baseFile] = process.argv.slice(2);
if (!outFile) {
  console.error("usage: phones-weight.mjs <out.json> [base.json]");
  process.exit(2);
}
const base = process.env.BASE ?? "http://127.0.0.1:4173";

// DESKTOP=1: the owner's laptop instead (1280x720 at 1.5, a mouse), the
// page left at its top: to show that a desktop page fetches nothing of
// the list (no script holding it; its chart markers are expected there).
const desktop = Boolean(process.env.DESKTOP);
const browser = await chromium.launch();
const context = await browser.newContext(
  desktop
    ? { viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1.5 }
    : {
        viewport: { width: 390, height: 844 },
        deviceScaleFactor: 3,
        isMobile: true,
        hasTouch: true,
      },
);
const page = await context.newPage();
const responses = [];
const pending = new Set();
page.on("request", (r) => {
  if (!/^(data|blob):/.test(r.url())) pending.add(r);
});
page.on("requestfailed", (r) => pending.delete(r));
page.on("requestfinished", (r) => pending.delete(r));
page.on("response", (r) => responses.push(r));
const quiet = async () => {
  const deadline = Date.now() + 60_000;
  let since = Date.now();
  while (Date.now() < deadline) {
    if (pending.size) since = Date.now();
    else if (Date.now() - since > 1200) return;
    await page.waitForTimeout(100);
  }
};

await page.goto(`${base}/`, { waitUntil: "load" });
await quiet();
let hasList = false;
if (!desktop) {
  const height = await page.evaluate(
    () => document.documentElement.scrollHeight,
  );
  for (let y = 0; y <= height; y += 600) {
    await page.evaluate((to) => window.scrollTo(0, to), y);
    await page.waitForTimeout(60);
  }
  await page.evaluate(() =>
    window.scrollTo(0, document.documentElement.scrollHeight),
  );
  const name = page.locator("[data-ship-list] button[aria-expanded]").first();
  hasList = (await name.count()) > 0;
  if (hasList) {
    await name.scrollIntoViewIfNeeded();
    await name.tap();
  }
  await quiet();
} else {
  await page.waitForTimeout(3000);
  hasList = (await page.locator("[data-ship-list]").count()) > 0;
}

const rows = [];
for (const r of responses) {
  const url = new URL(r.url());
  let raw = null;
  let body = null;
  try {
    const buffer = await r.body();
    raw = buffer.length;
    if (r.request().resourceType() === "script") body = buffer.toString("utf8");
  } catch {}
  const sizes = await r.request().sizes();
  rows.push({
    path: url.pathname,
    type: r.request().resourceType(),
    status: r.status(),
    encoding: r.headers()["content-encoding"] ?? "none",
    raw,
    transferred: sizes.responseBodySize,
    headers: sizes.responseHeadersSize,
    chart: body
      ? CHART_MARKERS.filter(([, m]) => body.includes(m)).map(([what]) => what)
      : [],
    list: body ? body.includes("data-ship-list") : false,
  });
}
await browser.close();

const was = baseFile
  ? new Set(JSON.parse(readFileSync(baseFile, "utf8")).rows.map((r) => r.path))
  : null;
const kb = (n) => (n == null ? "?" : `${(n / 1024).toFixed(1)} KB`);
let raw = 0;
let sent = 0;
for (const r of rows) {
  raw += r.raw ?? 0;
  sent += r.transferred + r.headers;
  const mark = was && !was.has(r.path) ? "new " : "";
  console.log(
    `${mark}${r.path} (${r.type}, ${r.status}, ${r.encoding}): ${kb(r.raw)} raw, ${kb(r.transferred)} sent${r.chart.length ? `; CHART: ${r.chart.join(", ")}` : ""}${r.list ? "; holds the list" : ""}`,
  );
}
if (was) {
  const now = new Set(rows.map((r) => r.path));
  for (const p of was) if (!now.has(p)) console.log(`gone ${p}`);
}
const chartFiles = rows.filter(
  (r) => r.chart.length || CHART_PATHS.some((p) => r.path.includes(p)),
);
const listFiles = rows.filter((r) => r.list).map((r) => r.path);
if (desktop)
  console.log(
    `desktop: ${rows.length} responses; ${kb(raw)} raw, ${kb(sent)} transferred; ${hasList ? "THE LIST IS IN THE PAGE" : "no list in the page"}; ${listFiles.length ? `SCRIPTS HOLDING THE LIST: ${listFiles.join(" ")}` : "no script holding the list"}; ${rows.some((r) => r.path.includes("Italic")) ? "the italic face fetched" : "no italic face fetched"}`,
  );
else
  console.log(
    `${rows.length} responses; ${kb(raw)} raw, ${kb(sent)} transferred (bodies and headers); ${hasList ? "list opened a card" : "no list on this build"}; ${chartFiles.length ? `CHART LOADED: ${chartFiles.map((r) => r.path).join(" ")}` : "nothing of the chart (no path under /chart/, /stills/, /fonts/3d/, no script with a chart marker)"}`,
  );
writeFileSync(
  outFile,
  JSON.stringify({ base, hasList, raw, transferred: sent, rows }, null, 2),
);
