// Scene 3: a step of the chart's quality ladder under the drawings' layer
// (A4 part 4, second half, item 6). Development only.
//   node scripts/dev/quality-step.mjs [screen ...]
// At each screen of scene 3's scroll (default: the review's lee column, the
// Victory's closest frame, the allied line, the Santísima Trinidad's closest
// frame), once the drawings have settled at the top rung: the chart is
// stepped down a rung (1: the pixel ratio 1.5 to 1.25 at 1280x720 at 1.5),
// held for a second and a half, and stepped back to 0. At each step, what
// the drawings' layer changed: ships whose shown drawing changed (another
// key), ships that went from drawing to glyph or back, drawings asked for
// and drawn, the large drawing made again; and the page's frames in the
// second after the step (the late ones, over 25 ms). The layer is right if
// a step changes nothing of what it shows (sizes are reckoned in the top
// rung's px, session 60); the buffer's own reallocation is the chart's.
// BASE (http://127.0.0.1:4180), W, H, S (1280, 720, 1.5), LEVEL (1).
import { chromium } from "@playwright/test";

const base = process.env.BASE ?? "http://127.0.0.1:4180";
const W = Number(process.env.W ?? 1280);
const H = Number(process.env.H ?? 720);
const S = Number(process.env.S ?? 1.5);
const LEVEL = Number(process.env.LEVEL ?? 1);
const screens = process.argv.slice(2).map(Number);
const points = screens.length ? screens : [10.6, 12.675, 14.1, 15.775];

const browser = await chromium.launch({ channel: "chromium" });
const page = await (
  await browser.newContext({
    viewport: { width: W, height: H },
    deviceScaleFactor: S,
  })
).newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
// The ladder pinned at the top rung (it does not step by itself while the
// page loads or the test runs); the steps are forced by the hook.
await page.goto(`${base}/?quality=0${process.env.QUERY ?? ""}`);
await page.waitForFunction(
  () => window.__road?.ready === true && window.__fleets?.ready === true,
  null,
  { timeout: 240_000 },
);
const html = await (await fetch(`${base}/`)).text();
const buildId =
  html.match(/\\?"b\\?":\\?"([A-Za-z0-9_-]{6,64})\\?"/)?.[1] ?? "dev";
console.log(
  `build ${buildId} at ${base}; ${W}x${H} at ${S}; the step to rung ${LEVEL} and back`,
);
const length = await page.evaluate(() => window.__fleets.pin.length);
const ids = await page.evaluate(() => window.__fleets.ids);
if (
  (await page.evaluate(() => typeof window.__fleets.quality)) !== "function"
) {
  console.log("this build has no quality hook");
  process.exit(1);
}

const settle = async () => {
  await page.waitForTimeout(800);
  let calm = 0;
  for (let k = 0; k < 400 && calm < 12; k++) {
    await page.waitForTimeout(50);
    const s = await page.evaluate(() => {
      const sp = window.__fleets.sprites;
      const large = window.__fleets.closeUps().large;
      return {
        busy: sp ? sp.queued + sp.inFlight + sp.pending : 0,
        large: large
          ? large.ship !== "" && !large.ready && !large.refused
          : false,
      };
    });
    calm = s.busy === 0 && !s.large ? calm + 1 : 0;
  }
};
/** What the layer shows now, ship by ship, and its counters. */
const look = () =>
  page.evaluate((ids) => {
    const f = window.__fleets;
    const ships = {};
    for (const id of ids) {
      const v = f.view(id);
      if (v) ships[id] = [v.shownKey, v.drawAlpha > 0.5 ? 1 : 0, v.truckPx];
    }
    const sp = f.sprites;
    return {
      ships,
      drawn: sp?.drawn ?? 0,
      largeMade: sp?.largeMade ?? 0,
      large: f.closeUps().large,
      ratio: window.devicePixelRatio,
    };
  }, ids);
/** The page's frame intervals for `ms`, from now. */
const intervals = (ms) =>
  page.evaluate(
    (ms) =>
      new Promise((resolve) => {
        const dt = [];
        let last = -1;
        const t0 = performance.now();
        const tick = (t) => {
          if (last >= 0) dt.push(t - last);
          last = t;
          if (performance.now() - t0 < ms) requestAnimationFrame(tick);
          else resolve(dt);
        };
        requestAnimationFrame(tick);
      }),
    ms,
  );
const compare = (a, b) => {
  let changed = 0;
  let flips = 0;
  const names = [];
  for (const id of Object.keys(a.ships)) {
    const x = a.ships[id];
    const y = b.ships[id];
    if (!y) continue;
    if (x[1] !== y[1]) {
      flips++;
      names.push(`${id} ${x[1] ? "drawing to glyph" : "glyph to drawing"}`);
    } else if (x[1] && x[0] !== y[0]) {
      changed++;
      names.push(`${id} another drawing`);
    }
  }
  return { changed, flips, names };
};

let bad = false;
for (const s of points) {
  await page.evaluate((p) => window.__fleets.jump(p), s / length);
  await settle();
  const a = await look();
  const ratioA = await page.evaluate(() => window.__fleets.quality(0));
  const timing = intervals(1500);
  const ratioB = await page.evaluate((l) => window.__fleets.quality(l), LEVEL);
  const dtDown = await timing;
  await settle();
  const b = await look();
  const timingUp = intervals(1500);
  const ratioC = await page.evaluate(() => window.__fleets.quality(0));
  const dtUp = await timingUp;
  await settle();
  const c = await look();
  const down = compare(a, b);
  const up = compare(b, c);
  const late = (dt) => dt.filter((v) => v > 25);
  const shown = Object.values(a.ships).filter((x) => x[1]).length;
  console.log(
    `screen ${s.toFixed(3)}: ${shown} ships drawn; the chart's pixel ratio ${ratioA} -> ${ratioB} -> ${ratioC}`,
  );
  for (const [name, d, x, y, dt] of [
    ["down", down, a, b, dtDown],
    ["up", up, b, c, dtUp],
  ]) {
    const l = late(dt);
    console.log(
      `  step ${name}: ${d.changed} ships showed another drawing, ${d.flips} went between drawing and glyph; drawings drawn ${y.drawn - x.drawn}; the large drawing made ${y.largeMade - x.largeMade} times${x.large?.ship ? ` (${x.large.ship}: ready ${x.large.ready} -> ${y.large?.ready})` : ""}; frames in the 1.5 s after it ${dt.length}, late ${l.length}${l.length ? ` (${l.map((v) => v.toFixed(1)).join(", ")} ms)` : ""}${d.names.length ? `; ${d.names.slice(0, 8).join(", ")}` : ""}`,
    );
    if (d.changed + d.flips > 0 || y.largeMade - x.largeMade > 0) bad = true;
  }
}
if (errors.length) console.log(`page errors: ${errors.join(" | ")}`);
console.log(
  bad
    ? "\nthe layer changed what it shows at a step"
    : "\nthe layer showed the same at every step",
);
await browser.close();
process.exit(bad ? 1 : 0);
