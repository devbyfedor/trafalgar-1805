// The site on phones, tablets and small or touch screens: what each one
// gets (the fallback screen, the scene, or the scene's stills where WebGL
// fails) and that none ends on a black screen, a crash, a request to
// another host or a page that will not scroll to its end.
//
//   npm run build && npm run preview, then
//   node scripts/dev/devices.mjs [out-dir] [case-name ...]
//
// BASE (http://127.0.0.1:4173); ENGINE=webkit runs Safari's engine (after
// `npx playwright install webkit`), else Chromium. Each case prints one
// line: the mode, the frames' luminance (mean and spread, 0-255: a black
// screen has both near 0), whether the page reached its end, page errors
// and foreign requests; screenshots go to out-dir (.claude/devices). On the
// fallback the page scrolls through the list of the ships under the screen
// (B3 part 1) to its end, and the line says how many names it has, whether
// a tap opens a card that reads, its smallest text and shortest row, any
// sideways scroll, and whether anything of the chart loaded (by the
// requests' paths and by marker strings in every script fetched).

import { mkdirSync } from "node:fs";
import path from "node:path";
import { chromium, webkit } from "@playwright/test";
import sharp from "sharp";

const base = process.env.BASE ?? "http://127.0.0.1:4173";
const engine = process.env.ENGINE === "webkit" ? webkit : chromium;
const [outArg, ...only] = process.argv.slice(2);
const outDir = path.resolve(outArg ?? ".claude/devices");
mkdirSync(outDir, { recursive: true });

const phone = { isMobile: true, hasTouch: true };
const CASES = [
  { name: "phone-390x844", viewport: [390, 844], scale: 3, ...phone },
  { name: "phone-landscape-844x390", viewport: [844, 390], scale: 3, ...phone },
  { name: "phone-360x640", viewport: [360, 640], scale: 2, ...phone },
  { name: "android-412x915", viewport: [412, 915], scale: 2.625, ...phone },
  { name: "tablet-820x1180", viewport: [820, 1180], scale: 2, ...phone },
  {
    name: "tablet-landscape-1180x820",
    viewport: [1180, 820],
    scale: 2,
    ...phone,
  },
  { name: "tablet-pro-1024x1366", viewport: [1024, 1366], scale: 2, ...phone },
  {
    name: "tablet-pro-landscape-1366x1024",
    viewport: [1366, 1024],
    scale: 2,
    ...phone,
  },
  // A touch screen that is not a phone's (a laptop's, a tablet asking for
  // the desktop site): what the pointer says decides.
  {
    name: "touch-laptop-1366x768",
    viewport: [1366, 768],
    scale: 1.5,
    hasTouch: true,
  },
  // Desktop windows the size of tablets, with a mouse: the scene itself.
  { name: "window-1024x768", viewport: [1024, 768], scale: 1 },
  { name: "window-portrait-1024x1366", viewport: [1024, 1366], scale: 1 },
  // A small window where WebGL fails: the scene's stills.
  {
    name: "window-1024x768-no-webgl",
    viewport: [1024, 768],
    scale: 1,
    noWebgl: true,
  },
].filter((c) => !only.length || only.includes(c.name));

async function frameStats(buffer) {
  const { channels } = await sharp(buffer).stats();
  const luma = (i) => channels[i];
  const mean =
    0.2126 * luma(0).mean + 0.7152 * luma(1).mean + 0.0722 * luma(2).mean;
  const spread = Math.max(luma(0).stdev, luma(1).stdev, luma(2).stdev);
  return { mean: Math.round(mean), spread: Math.round(spread) };
}

/**
 * Strings found only in what a phone must not load: three.js, the chart
 * engine, scene 3's director, the ships' data module, scene 4's stage (as
 * scripts/dev/phones-weight.mjs and tests/e2e/fallback.spec.ts).
 */
const CHART_MARKERS = [
  ["three.js", "isWebGLRenderer"],
  ["the chart engine", "half-float render targets are not supported"],
  ["scene 3's director", "scene 3: no ship"],
  ["the ships' data module", "Dictionnaire des capitaines de vaisseau"],
  // Scene 4's director chunk (A3 part 1): the far ships' boards' shader.
  ["scene 4's stage", "boardSwell"],
];

const origin = new URL(base).origin;
const rows = [];
for (const c of CASES) {
  const browser = await engine.launch(
    engine === chromium
      ? {
          channel: "chromium",
          args: c.noWebgl ? ["--disable-3d-apis"] : [],
        }
      : {},
  );
  const context = await browser.newContext({
    viewport: { width: c.viewport[0], height: c.viewport[1] },
    deviceScaleFactor: c.scale,
    isMobile: engine === chromium ? Boolean(c.isMobile) : c.isMobile,
    hasTouch: Boolean(c.hasTouch),
  });
  const page = await context.newPage();
  const errors = [];
  const foreign = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(`console: ${m.text()}`);
  });
  page.on("request", (r) => {
    const u = r.url();
    if (!u.startsWith(origin) && !/^(data|blob):/.test(u)) foreign.push(u);
  });
  const requested = [];
  const scripts = [];
  page.on("request", (r) => requested.push(r.url()));
  page.on("response", (r) => {
    if (r.request().resourceType() === "script")
      scripts.push(
        r
          .text()
          .then((body) => ({ url: r.url(), body }))
          .catch(() => ({ url: r.url(), body: "" })),
      );
  });
  let list = "";
  const shots = [];
  const shoot = async (label) => {
    const buffer = await page.screenshot();
    await sharp(buffer).toFile(path.join(outDir, `${c.name}-${label}.png`));
    shots.push({ label, ...(await frameStats(buffer)) });
  };
  let mode = "?";
  let reachedEnd = false;
  try {
    await page.goto(`${base}/`, { waitUntil: "load" });
    await page.waitForTimeout(2500);
    const state = await page.evaluate(() => ({
      fallback:
        getComputedStyle(document.querySelector("[data-fallback]")).display !==
        "none",
      coarse: matchMedia("(pointer: coarse)").matches,
      road: document.querySelector("#road")?.getAttribute("data-mode"),
    }));
    mode = state.fallback
      ? `fallback${state.coarse ? " (coarse pointer)" : ""}`
      : `scene (${state.road ?? "?"})`;
    await shoot("top");
    if (!state.fallback) {
      // Scene 2 ready, or its stills, then through the page to its end.
      await page
        .waitForFunction(
          () =>
            window.__road?.ready ||
            document.querySelector("#road")?.getAttribute("data-mode") ===
              "stills",
          null,
          { timeout: 180_000 },
        )
        .catch(() => {});
      mode = `scene (${await page.evaluate(() => document.querySelector("#road")?.getAttribute("data-mode"))})`;
      const max = await page.evaluate(
        () => document.documentElement.scrollHeight - innerHeight,
      );
      for (const f of [0.03, 0.2, 0.5, 0.8, 1]) {
        await page.evaluate((y) => {
          if (window.__lenis)
            window.__lenis.scrollTo(y, { immediate: true, force: true });
          else window.scrollTo(0, y);
        }, f * max);
        await page.waitForTimeout(2000);
        await shoot(`at-${Math.round(f * 100)}`);
      }
      reachedEnd = await page.evaluate(
        () =>
          Math.abs(
            scrollY - (document.documentElement.scrollHeight - innerHeight),
          ) < 4,
      );
    } else {
      // The screen, then the list of the ships under it (B3 part 1): down
      // through the list to its end (by script: mobile WebKit takes no
      // wheel), a card opened by a tap, and what a phone must not get.
      await page
        .locator("[data-ship-list]")
        .waitFor({ timeout: 60_000 })
        .catch(() => {});
      const max = await page.evaluate(
        () => document.documentElement.scrollHeight - innerHeight,
      );
      for (const f of [0.25, 0.5, 0.75, 1]) {
        await page.evaluate((y) => window.scrollTo(0, y), f * max);
        await page.waitForTimeout(500);
        await shoot(`list-${Math.round(f * 100)}`);
      }
      reachedEnd = await page.evaluate(
        () =>
          Math.abs(
            scrollY - (document.documentElement.scrollHeight - innerHeight),
          ) < 4,
      );
      const names = page.locator("[data-ship-list] button[aria-expanded]");
      const count = await names.count();
      let card = "no card";
      if (count) {
        const first = names.first();
        await first.scrollIntoViewIfNeeded();
        await first.tap();
        const shown = page.locator("[data-list-card]").first();
        await shown.waitFor({ timeout: 10_000 }).catch(() => {});
        const text = (await shown.innerText().catch(() => "")).trim();
        card =
          text.includes("The battle.") && text.includes("Close")
            ? `a tap opens her card (${text.split(/\s+/).length} words)`
            : "A TAP OPENS NO CARD";
        await page.waitForTimeout(400);
        await shoot("card");
      }
      const read = await page.evaluate(() => {
        const root = document.querySelector("[data-ship-list]");
        let least = Number.POSITIVE_INFINITY;
        if (root) {
          const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
          for (let n = walk.nextNode(); n; n = walk.nextNode())
            if (n.textContent?.trim() && n.parentElement)
              least = Math.min(
                least,
                Number.parseFloat(getComputedStyle(n.parentElement).fontSize),
              );
        }
        const rows = [
          ...document.querySelectorAll(
            "[data-ship-list] button[aria-expanded]",
          ),
        ].map((b) => b.getBoundingClientRect().height);
        return {
          least,
          row: rows.length ? Math.min(...rows) : 0,
          sideways: document.documentElement.scrollWidth - innerWidth,
        };
      });
      const bodies = await Promise.all(scripts);
      const chart = [
        ...requested.filter((u) =>
          ["/chart/", "/stills/", "/fonts/3d/"].some((p) => u.includes(p)),
        ),
        ...bodies.flatMap(({ url, body }) =>
          CHART_MARKERS.filter(([, m]) => body.includes(m)).map(
            ([what]) => `${what} in ${url}`,
          ),
        ),
      ];
      list = `; the list: ${count} names, ${card}, smallest text ${read.least} px, shortest row ${read.row.toFixed(1)} px, ${read.sideways > 0 ? `SIDEWAYS SCROLL ${read.sideways} px` : "no sideways scroll"}, ${chart.length ? `CHART LOADED: ${chart.join(" ")}` : `nothing of the chart (${requested.length} requests, ${bodies.length} scripts read)`}`;
    }
  } catch (e) {
    errors.push(`run: ${e.message.split("\n")[0]}`);
  }
  await browser.close();
  const dark = shots.filter((s) => s.mean < 12 && s.spread < 8);
  rows.push(
    `${c.name}: ${mode}; frames ${shots.map((s) => `${s.label} ${s.mean}/${s.spread}`).join(", ")}; ${dark.length ? `BLACK: ${dark.map((s) => s.label).join(", ")}` : "none black"}; ${reachedEnd ? "reaches its end" : "DOES NOT REACH ITS END"}${list}; ${errors.length ? `ERRORS: ${errors.join(" | ")}` : "no errors"}; ${foreign.length ? `FOREIGN: ${foreign.join(" ")}` : "same origin only"}`,
  );
  console.log(rows.at(-1));
}

// The run's verdict (B5's night chain): a case with a marked problem fails
// it, and so does one with errors, but for the case without WebGL, whose
// errors are three.js's own lines that no context could be made (they stand
// in its record: B3 part 1). No case run is a failure too.
const MARKS =
  /A TAP OPENS NO CARD|SIDEWAYS SCROLL|CHART LOADED:|BLACK:|DOES NOT REACH ITS END|FOREIGN:/;
const bad = rows.filter((row) => {
  if (MARKS.test(row)) return true;
  // (The fallback's list: the 60 ships of the line.)
  const listed = row.match(/the list: (\d+) names/)?.[1];
  if (listed !== undefined && listed !== "60") return true;
  const errs = row.match(/ERRORS: (.*?); (?:FOREIGN:|same origin only)/)?.[1];
  if (errs === undefined) return false;
  return !(
    /-no-webgl: /.test(row) &&
    errs.split(" | ").every((e) => /WebGL context/.test(e))
  );
});
console.log(
  bad.length || !rows.length
    ? `devices: ${bad.length} of ${rows.length} cases with a problem: ${bad.map((r) => r.split(":")[0]).join(", ")}`
    : `devices: ${rows.length} cases, none with a problem (no black frame, every page reaches its end, same origin only, no errors but three.js's own where WebGL is off; on the fallback the list reads and nothing of the chart loads)`,
);
process.exit(bad.length || !rows.length ? 1 : 0);
