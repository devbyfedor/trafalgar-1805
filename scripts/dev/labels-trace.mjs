// The fleets' labels' every decision, frame by frame, on a held clock
// (B1 part 3's local aid, session 68; in the repository since B5 part 1 for
// the night's chain, scripts/dev/b5-night.mjs), so two builds can be held
// against each other exactly (no real clock, no shot's timing). Scene 2's
// whole scroll at a reader's 300 px/s (window.__road.labels(p) a frame, the
// labels' clock at a sixtieth of a second, as label-flicker.mjs), and with
// SCENE3=1 also scene 3's plan beat, 7.6 to 9.8 and back (__fleets.frameAt,
// the names' clock held too). Each frame: every place read and its room and
// every factor of it (routeLabels(true): HeadLabels.explain) and every
// drawing as drawn (routeLabels(false), planNames()). Writes one JSON line
// a frame, gzipped.
//   node scripts/dev/labels-trace.mjs <out.ndjson.gz>
//   node scripts/dev/labels-trace.mjs --compare <a.ndjson.gz> <b.ndjson.gz>
// BASE (http://127.0.0.1:4180), W, H, S (1280, 720, 1.5). --compare: ONLY=road
// holds scene 2's frames alone (main has no plan in ink); exit 1 if a frame
// differs, 2 if there is no frame to compare. Development only.
import { readFileSync, writeFileSync } from "node:fs";
import { gunzipSync, gzipSync } from "node:zlib";

if (process.argv[2] === "--compare") {
  // ONLY=road: scene 2's frames alone (main has no plan in ink).
  const only = process.env.ONLY;
  const read = (f) => {
    const all = gunzipSync(readFileSync(f)).toString("utf8").split("\n");
    return only
      ? [all[0], ...all.slice(1).filter((l) => l.startsWith(`{"s":"${only}"`))]
      : all;
  };
  const a = read(process.argv[3]);
  const b = read(process.argv[4]);
  const head = (l) => (l ? JSON.parse(l) : null);
  console.log(`a: ${a[0]}\nb: ${b[0]}`);
  const n = Math.max(a.length, b.length);
  let differ = 0;
  let first = -1;
  const scenes = {};
  for (let i = 1; i < n; i++) {
    const s = (a[i] ?? b[i] ?? "").slice(0, 12);
    const key = s.includes("road")
      ? "scene 2"
      : s.includes("plan")
        ? "the plan"
        : "?";
    scenes[key] = (scenes[key] ?? 0) + 1;
    if (a[i] !== b[i]) {
      differ++;
      if (first < 0) first = i;
    }
  }
  console.log(
    `${n - 1} frames (${Object.entries(scenes)
      .map(([k, v]) => `${k} ${v}`)
      .join(", ")}): ${differ} differ`,
  );
  if (first >= 0) {
    const fa = head(a[first]);
    const fb = head(b[first]);
    console.log(`first at line ${first}: ${fa?.s} ${fa?.at}`);
    console.log(`  a: ${JSON.stringify(fa).slice(0, 1500)}`);
    console.log(`  b: ${JSON.stringify(fb).slice(0, 1500)}`);
  }
  // (Nothing compared is not "no difference".)
  if (a.length < 2 || b.length < 2) {
    console.log("no frames to compare in one of the traces");
    process.exit(2);
  }
  process.exit(differ ? 1 : 0);
}

const { chromium } = await import("@playwright/test");
// (Beside it: in scripts/dev, and in the chain's copy of the tools, the
// same tool on every build.)
const { waitForRoad } = await import("./road-scroll.mjs");
const out = process.argv[2];
const base = process.env.BASE ?? "http://127.0.0.1:4180";
const W = Number(process.env.W ?? 1280);
const H = Number(process.env.H ?? 720);
const S = Number(process.env.S ?? 1.5);
const FPS = 60;
const html = await (await fetch(`${base}/`)).text();
const build = html.match(/\\?"b\\?":\\?"([A-Za-z0-9_-]{6,64})\\?"/)?.[1] ?? "?";
const browser = await chromium.launch({ channel: "chromium" });
const page = await browser.newPage({
  viewport: { width: W, height: H },
  deviceScaleFactor: S,
});
await page.goto(`${base}/?quality=0`);
await waitForRoad(page, { timeout: 180_000 });
const lines = [JSON.stringify({ build, viewport: `${W}x${H}@${S}` })];
const road = await page.evaluate((FPS) => {
  const r = window.__road;
  const pxPerP = Math.abs(r.scrollFor(1) - r.scrollFor(0));
  const dp = 300 / FPS / pxPerP;
  r.labelClock(1 / FPS);
  const rows = [];
  try {
    for (let k = 0; k < FPS; k++) r.labels(0);
    for (let p = 0; p <= 1; p += dp) {
      r.labels(p);
      rows.push(
        JSON.stringify({
          s: "road",
          at: p,
          places: r.routeLabels(true),
          drawn: r.routeLabels(false),
        }),
      );
    }
  } finally {
    r.labelClock(null);
  }
  return rows;
}, FPS);
lines.push(...road);
if (process.env.SCENE3 === "1") {
  await page.waitForFunction(() => window.__fleets?.ready === true, null, {
    timeout: 240_000,
  });
  await page.evaluate(() =>
    window.__fleets.jump(7.6 / window.__fleets.pin.length),
  );
  await page.waitForFunction(() => window.__fleets.state().made, null, {
    timeout: 60_000,
  });
  await page.waitForTimeout(1500);
  const plan = await page.evaluate((FPS) => {
    const r = window.__road;
    const f = window.__fleets;
    r.labelClock(1 / FPS);
    f.planClock?.(1 / FPS);
    f.hold(true);
    const rows = [];
    const pass = (from, to, speed) => {
      const ds = (Math.sign(to - from) * speed) / FPS / window.innerHeight;
      for (let k = 0; k < FPS; k++) f.frameAt(from);
      for (let s = from; (to - s) * Math.sign(to - from) > -1e-9; s += ds) {
        f.frameAt(s);
        rows.push(
          JSON.stringify({
            s: "plan",
            at: s,
            places: r.routeLabels(true),
            drawn: r.routeLabels(false),
            names: f.planNames?.() ?? [],
          }),
        );
      }
    };
    try {
      pass(7.6, 9.8, 300);
      pass(9.8, 7.6, 800);
    } finally {
      f.hold(false);
      r.labelClock(null);
      f.planClock?.(null);
    }
    return rows;
  }, FPS);
  lines.push(...plan);
}
await browser.close();
writeFileSync(out, gzipSync(lines.join("\n")));
console.log(`${build}: ${lines.length - 1} frames into ${out}`);
