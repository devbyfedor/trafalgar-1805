// The paths' checks in the fleet pass lab's morning (/lab/fleet-pass/
// ?morning=top; A3 part 3, item 6), on the ships as the page has them at
// every minute of the story's clock from 6.00 to 11.40 (`__pass.fleet`):
// - no ship on the land: the coast's distance at her place, from the
//   chart's own field (positive at sea);
// - no two hulls meet on the water: for every pair, the distance between
//   their centres less half of each hull's length (so they cannot touch
//   however they lie), and the true gap between the two hulls as boxes of
//   their length and beam on their headings.
// Exits with 1 if a ship is ashore or two hulls come within GAP m (10).
// Development only.
//   node scripts/dev/pass-morning-check.mjs [out.json]
// BASE (http://127.0.0.1:3000), W, H, S, QUALITY (0), GAP, EVERY (minutes, 1).
import { writeFile } from "node:fs/promises";
import { chromium } from "@playwright/test";

const base = process.env.BASE ?? "http://127.0.0.1:3000";
const W = Number(process.env.W ?? 1280);
const H = Number(process.env.H ?? 720);
const S = Number(process.env.S ?? 1.5);
const GAP = Number(process.env.GAP ?? 10);
const EVERY = Number(process.env.EVERY ?? 1);
const out = process.argv[2];
const FROM = 6;
const MINUTES = 340;
const hm = (h) =>
  `${Math.floor(h + 1e-6)}.${String(Math.round(((h + 1e-6) % 1) * 60)).padStart(2, "0")}`;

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
  `${base}/lab/fleet-pass/?quality=${process.env.QUALITY ?? 0}&morning=top`,
  { timeout: 300_000 },
);
await page.waitForFunction(() => window.__pass?.ready === true, null, {
  timeout: 300_000,
});
// The build the page is of, read as served.mjs reads it (pass-measure.mjs).
const build =
  (await (await fetch(`${base}/`)).text()).match(
    /\\?"b\\?":\\?"([A-Za-z0-9_-]{6,64})\\?"/,
  )?.[1] ?? null;
console.log(
  `the paths' checks on ${base} (${build ? `build ${build}` : "no build id: a dev server"}), ${W}x${H} at ${S}`,
);

/** The gap between two hulls as boxes (m): 0 if they overlap. */
function gap(a, b) {
  const corners = (s) => {
    const h = (s.heading * Math.PI) / 180;
    const fx = Math.sin(h);
    const fy = Math.cos(h);
    const l = s.length / 2;
    const w = s.beam / 2;
    return [
      [s.mx + fx * l + fy * w, s.my + fy * l - fx * w],
      [s.mx + fx * l - fy * w, s.my + fy * l + fx * w],
      [s.mx - fx * l - fy * w, s.my - fy * l + fx * w],
      [s.mx - fx * l + fy * w, s.my - fy * l - fx * w],
    ];
  };
  const A = corners(a);
  const B = corners(b);
  const seg = (p, q, r) => {
    const dx = r[0] - q[0];
    const dy = r[1] - q[1];
    const t = Math.min(
      1,
      Math.max(
        0,
        ((p[0] - q[0]) * dx + (p[1] - q[1]) * dy) / (dx * dx + dy * dy),
      ),
    );
    return Math.hypot(p[0] - q[0] - t * dx, p[1] - q[1] - t * dy);
  };
  const inside = (p, C) => {
    let sign = 0;
    for (let i = 0; i < 4; i++) {
      const q = C[i];
      const r = C[(i + 1) % 4];
      const c = (r[0] - q[0]) * (p[1] - q[1]) - (r[1] - q[1]) * (p[0] - q[0]);
      if (c !== 0) {
        if (sign !== 0 && Math.sign(c) !== sign) return false;
        sign = Math.sign(c);
      }
    }
    return true;
  };
  if (A.some((p) => inside(p, B)) || B.some((p) => inside(p, A))) return 0;
  let d = Number.POSITIVE_INFINITY;
  for (let i = 0; i < 4; i++)
    for (let j = 0; j < 4; j++) {
      d = Math.min(d, seg(A[i], B[j], B[(j + 1) % 4]));
      d = Math.min(d, seg(B[i], A[j], A[(j + 1) % 4]));
    }
  return d;
}

const M_PER_KM = 1000 * Math.cos((36.15 * Math.PI) / 180);
let land = { km: Number.POSITIVE_INFINITY, id: "", t: 0 };
let centres = { m: Number.POSITIVE_INFINITY, a: "", b: "", t: 0 };
let hulls = { m: Number.POSITIVE_INFINITY, a: "", b: "", t: 0 };
let clear = { m: Number.POSITIVE_INFINITY, a: "", b: "", t: 0 };
let ashore = 0;
let places = 0;
let ships = 0;
for (let minute = 0; minute <= MINUTES; minute += EVERY) {
  const fleet = await page.evaluate(
    (p) =>
      new Promise((done) => {
        window.__pass.jump(p);
        requestAnimationFrame(() =>
          requestAnimationFrame(() =>
            done({
              clock: window.__pass.clock(),
              fleet: window.__pass.fleet(),
            }),
          ),
        );
      }),
    minute / MINUTES,
  );
  const t = FROM + minute / 60;
  if (Math.abs((fleet.clock ?? -1) - t) > 0.01)
    throw new Error(`the page's clock is ${fleet.clock}, not ${t}`);
  places++;
  ships = fleet.fleet.length;
  const f = fleet.fleet.map((s) => ({
    ...s,
    mx: s.x * M_PER_KM,
    my: s.y * M_PER_KM,
  }));
  for (const s of f) {
    if (s.sea < land.km) land = { km: s.sea, id: s.id, t };
    if (s.sea <= 0) ashore++;
  }
  for (let i = 0; i < f.length; i++)
    for (let j = i + 1; j < f.length; j++) {
      const d = Math.hypot(f[i].mx - f[j].mx, f[i].my - f[j].my);
      if (d < centres.m) centres = { m: d, a: f[i].id, b: f[j].id, t };
      const c = d - (f[i].length + f[j].length) / 2;
      if (c < clear.m) clear = { m: c, a: f[i].id, b: f[j].id, t };
      if (d < 400) {
        const g = gap(f[i], f[j]);
        if (g < hulls.m) hulls = { m: g, a: f[i].id, b: f[j].id, t };
      }
    }
}
console.log(
  `${ships} ships at ${places} minutes of the clock, ${hm(FROM)} to ${hm(FROM + MINUTES / 60)}:`,
);
console.log(
  `- on the land: ${ashore} (the nearest any ship comes to it: ${land.km.toFixed(1)} km of sea, ${land.id} at ${hm(land.t)})`,
);
console.log(
  `- the nearest two ships, centre to centre: ${centres.m.toFixed(0)} m (${centres.a} and ${centres.b} at ${hm(centres.t)})`,
);
console.log(
  `- the least room between two hulls however they lie (the centres' distance less half of each length): ${clear.m.toFixed(0)} m (${clear.a} and ${clear.b} at ${hm(clear.t)})`,
);
console.log(
  `- the least gap between two hulls as they lie (boxes of their length and beam on their headings): ${hulls.m.toFixed(0)} m (${hulls.a} and ${hulls.b} at ${hm(hulls.t)})`,
);
const failed = ashore > 0 || hulls.m < GAP || ships !== 73 || errors.length > 0;
if (errors.length)
  console.log(`page errors: ${errors.slice(0, 5).join(" | ")}`);
if (out)
  await writeFile(
    out,
    JSON.stringify({
      build,
      ships,
      places,
      ashore,
      land,
      centres,
      clear,
      hulls,
    }),
  );
await browser.close();
console.log(failed ? "FAILED" : "all passed");
process.exit(failed ? 1 : 0);
