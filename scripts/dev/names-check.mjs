// Scene 3's ships' names in the review (stage B, B2): do they lie on a ship,
// on each other or on the scene's text, and is each of the 60 ships of the
// line named readably on a reader's pass? (Development only, not part of the
// site or the tests.)
//   node scripts/dev/names-check.mjs rest [from..to:step]
//   node scripts/dev/names-check.mjs pass [from..to]
// Both draw the scene's own frames by its hook (`__fleets.frameAt`, scene
// 2's loop standing by): a name depends on the frame's camera, the ships'
// places and the names' own clock alone, never on which drawings are ready,
// so the frames need no waiting and are the same every run.
//
// `rest` (screens 9.4 to 16.4 every 0.02 without arguments): each frame as it
// settles (the names' clock run out: every change made at once). Every name
// that shows (0.05 or more) against every vessel's box as the names' own
// rule boxes her (`ShipNames`, HULL_*), against every other name, and
// against the scene's text boxes (its card, which holds the date line and
// every caption, and its chapter marker): a gap of 0 or less is one thing
// lying on another; each is listed and the run exits 1. It prints as well
// how many of the 60 ships are named readably (as `pass` reads it) in one
// settled frame at least: what a reader who stops finds. And no name twice:
// a close-up's own ship named on the chart (0.5 or more) while her caption
// shows (0.05 or more).
//
// `pass` (9.4 to 16.4 without arguments): a reader's scroll at SPEED px a
// second (300), a frame a sixtieth of a second, the names' clock held to
// that. For each of the 60 ships the longest unbroken time her name is
// readable: it shows 0.5 or more (the contrast check's "readable"), stands
// tall enough (TALL: half its letters' own height or more across its line,
// the label engine's READ_TALL), its line within LEVEL degrees of level and
// its letters within LEAN degrees of upright on screen (lettering lying on
// the sea leans as the eye leaves the bearing it was laid for), and it lies
// within the frame. Lists the ships read for less than NEED seconds (0.5)
// and exits 1 if there are any. The same things lying on one another are
// counted on the way (a move's crossfade is in these frames), for the
// record: they do not fail the pass.
// Needs a server with the production build: BASE (http://127.0.0.1:4180), W,
// H, S (1280, 720, 1.5); NAMES is the page's `?names=` (none: the scene's
// own, "chart"; "square"); JSON=<file> writes every row.
import { writeFile } from "node:fs/promises";
import { chromium } from "@playwright/test";

const mode = process.argv[2];
if (mode !== "rest" && mode !== "pass")
  throw new Error("names-check.mjs rest|pass [from..to[:step]]");
const base = process.env.BASE ?? "http://127.0.0.1:4180";
const width = Number(process.env.W ?? 1280);
const height = Number(process.env.H ?? 720);
const scale = Number(process.env.S ?? 1.5);
const lie = process.env.NAMES ?? "";
const SPEED = Number(process.env.SPEED ?? 300);
const NEED = 0.5;
const SHOWN = 0.05;
const READABLE = 0.5;
const TALL = 0.5;
const LEVEL = 20;
const LEAN = 20;
const FPS = 60;
const range = (process.argv[3] ?? "9.4..16.4:0.02").match(
  /^([\d.]+)\.\.([\d.]+)(?::([\d.]+))?$/,
);
if (!range)
  throw new Error(`a range is from..to[:step], not "${process.argv[3]}"`);
const from = Number(range[1]);
const to = Number(range[2]);
const step = Number(range[3] ?? 0.02);

const browser = await chromium.launch({ channel: "chromium" });
const context = await browser.newContext({
  viewport: { width, height },
  deviceScaleFactor: scale,
});
const page = await context.newPage();
await page.goto(`${base}/?quality=0${lie ? `&names=${lie}` : ""}`);
await page.waitForFunction(
  () => window.__road?.ready === true && window.__fleets?.ready === true,
  null,
  { timeout: 240_000 },
);
const html = await (await fetch(`${base}/`)).text();
const build = html.match(/\\?"b\\?":\\?"([A-Za-z0-9_-]{6,64})\\?"/)?.[1] ?? "?";
await page.evaluate((q) => window.__fleets.jump(q), from / 18);
await page.waitForFunction(() => window.__fleets.state().made, null, {
  timeout: 120_000,
});
await page.waitForTimeout(1500);

const got = await page.evaluate(
  ({ mode, from, to, step, SPEED, FPS }) => {
    const f = window.__fleets;
    if (!f.shipNames?.()) return null;
    const frames = [];
    const take = (s) => {
      const n = f.shipNames();
      frames.push({
        s,
        names: n.names.map((x) => ({
          id: x.id,
          text: x.text,
          opacity: x.opacity,
          emPx: x.emPx,
          quad: x.quad,
        })),
        hulls: n.hulls,
        text: n.text,
        // (How much of each name the layer asked for: her ship in the frame
        // and large enough to be named, whatever then had room.)
        asked: n.asked.map((a) => a.asked),
      });
    };
    f.hold(true);
    try {
      if (mode === "rest") {
        f.shipNamesClock(Number.POSITIVE_INFINITY);
        for (let s = from; s <= to + 1e-9; s += step) {
          const at = Math.round(s * 1e4) / 1e4;
          // (Four frames: the names keep clear of the glyphs as the frame
          // before laid them, and a name comes in only once the name it
          // waited for has gone.)
          for (let k = 0; k < 4; k++) f.frameAt(at);
          take(at);
        }
      } else {
        f.shipNamesClock(1 / FPS);
        const ds = SPEED / FPS / window.innerHeight;
        for (let k = 0; k < FPS; k++) f.frameAt(from);
        for (let s = from; s <= to + 1e-9; s += ds) {
          f.frameAt(s);
          take(s);
        }
      }
    } finally {
      f.hold(false);
      f.shipNamesClock(null);
    }
    return {
      lie: f.shipNames().lie,
      ids: f.shipNames().asked.map((a) => a.id),
      frames,
      view: [window.innerWidth, window.innerHeight],
    };
  },
  { mode, from, to, step, SPEED, FPS },
);
// The close-ups' captions' stretches (the page's own): where each shows.
const captions = await page.evaluate(() => {
  const out = {};
  for (const c of window.__fleets.closeUps().list) out[c.ship] = c.id;
  return out;
});
await browser.close();
if (!got) {
  console.log("the page has no ships' names (__fleets.shipNames)");
  process.exit(1);
}

/** The scene's captions' stretches of the scroll (src/scenes/03-fleets/beats.ts, FLEETS_CAPTIONS): in from [0], whole from [1] to [2], out by [3]. */
const CAPTIONS = {
  victory: [12.2, 12.4, 12.95, 13.15],
  trinidad: [15.35, 15.55, 16.0, 16.2],
};
const captionShows = (id, s) => {
  const c = CAPTIONS[id];
  if (!c) return 0;
  if (s <= c[0] || s >= c[3]) return 0;
  // (The timeline's own eases: a sine out coming in, a sine in going out.)
  const up = Math.sin((Math.min(1, (s - c[0]) / (c[1] - c[0])) * Math.PI) / 2);
  const down =
    s > c[2] ? 1 - Math.cos(((s - c[2]) / (c[3] - c[2])) * (Math.PI / 2)) : 0;
  return Math.max(0, Math.min(up, 1 - down));
};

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
/** The distance between two convex polygons (0 if they touch or one holds the other). */
function apart(a, b) {
  if (a.some((v) => Number.isNaN(v)) || b.some((v) => Number.isNaN(v)))
    return Number.POSITIVE_INFINITY;
  if (inside(b, a[0], a[1]) || inside(a, b[0], b[1])) return 0;
  let best = Number.POSITIVE_INFINITY;
  const n = a.length / 2;
  const m = b.length / 2;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    for (let k = 0; k < m; k++) {
      const l = (k + 1) % m;
      best = Math.min(
        best,
        segments(
          a[i * 2],
          a[i * 2 + 1],
          a[j * 2],
          a[j * 2 + 1],
          b[k * 2],
          b[k * 2 + 1],
          b[l * 2],
          b[l * 2 + 1],
        ),
      );
      if (best === 0) return 0;
    }
  }
  return best;
}
const rect = ([x0, y0, x1, y1]) => [x0, y0, x1, y0, x1, y1, x0, y1];

/**
 * How a name's outline stands on screen (its corners in order: its line's
 * left and right ends, then the letters' heads right and left): the height
 * across its line as a share of its letters' own (the engine's READ_TALL;
 * a name's ink is about 1.05 em from its descenders to its ascenders), its
 * line's slope against level and its letters' lean against upright, degrees.
 */
function standing(n) {
  const q = n.quad;
  const bx = q[2] - q[0];
  const by = q[3] - q[1];
  const mx = 0.5 * (q[6] - q[0] + q[4] - q[2]);
  const my = 0.5 * (q[7] - q[1] + q[5] - q[3]);
  const b = Math.hypot(bx, by);
  const across = b > 1e-6 ? Math.abs(bx * my - by * mx) / b : 0;
  // (Level: the line's slope whichever way it runs. Upright: the letters'
  // heads straight above their feet across the line.)
  const level = Math.abs(
    (Math.atan2(by, Math.abs(bx) > 1e-9 ? Math.abs(bx) : 1e-9) * 180) / Math.PI,
  );
  const along = b > 1e-6 ? (mx * bx + my * by) / b : 0;
  const lean = (Math.atan2(Math.abs(along), across || 1e-9) * 180) / Math.PI;
  return { across, level, lean, reversed: bx < 0 };
}
const INK_EM = 1.05;

const { frames, ids } = got;
const [vw, vh] = got.view;
const rows = [];
const least = new Map();
const note = (kind, gap, s, what, both = true) => {
  const was = least.get(kind);
  if (!was || gap < was.gap) least.set(kind, { gap, s, what });
  if (gap <= 0) rows.push({ s, kind, gap, what, both });
};
let named = 0;
let most = { n: 0, s: 0 };
/** The ships named readably in one frame at least. */
const everRead = new Set();
/** Of every name lettered at 0.5 or more, frame by frame: its letters' lean, its line's slope, and its height across its line as a share of its letters' own. */
const leans = [];
const levels = [];
const talls = [];
const run = new Map(
  ids.map((id) => [id, { now: 0, best: 0, at: 0, seen: 0, asked: 0 }]),
);
for (const fr of frames) {
  const names = fr.names.filter((n) => n.opacity >= SHOWN);
  if (names.length) named++;
  if (names.length > most.n) most = { n: names.length, s: fr.s };
  for (const n of names) {
    // (A standing name is over her own mastheads, within her own box as
    // the names' rule draws it, a quarter over her truck.)
    for (const hull of fr.hulls)
      if (hull.box.length && !(got.lie === "upright" && hull.id === n.id))
        note(
          "a name and a ship",
          apart(n.quad, rect(hull.box)),
          fr.s,
          `${n.text} / ${hull.id}`,
        );
    for (const t of fr.text)
      if (!Number.isNaN(t[0]))
        note(
          "a name and the scene's text",
          apart(n.quad, t),
          fr.s,
          `${n.text} / text`,
        );
    for (const other of names)
      if (other !== n && other.id !== n.id)
        note(
          "a name and a name",
          apart(n.quad, other.quad),
          fr.s,
          `${n.text} ${n.opacity.toFixed(2)} / ${other.text} ${other.opacity.toFixed(2)}`,
          n.opacity >= READABLE && other.opacity >= READABLE,
        );
  }
  // No name twice: a close-up's own ship named on the chart while her caption shows.
  for (const n of fr.names) {
    const cap = captions[n.id];
    if (cap && n.opacity >= READABLE && captionShows(cap, fr.s) >= SHOWN)
      rows.push({
        s: fr.s,
        kind: "a name twice",
        gap: 0,
        what: `${n.text} ${n.opacity.toFixed(2)} / the caption "${cap}" ${captionShows(cap, fr.s).toFixed(2)}`,
      });
  }
  {
    const readable = new Set();
    for (const n of fr.names) {
      if (n.opacity < READABLE) continue;
      const st = standing(n);
      leans.push(st.lean);
      levels.push(st.reversed ? 180 - st.level : st.level);
      talls.push(st.across / (INK_EM * n.emPx));
      const xs = n.quad.filter((_, i) => i % 2 === 0);
      const ys = n.quad.filter((_, i) => i % 2 === 1);
      const inFrame =
        Math.min(...xs) >= 0 &&
        Math.max(...xs) <= vw &&
        Math.min(...ys) >= 0 &&
        Math.max(...ys) <= vh;
      if (
        st.across >= TALL * INK_EM * n.emPx * 0.95 &&
        st.level <= LEVEL &&
        st.lean <= LEAN &&
        !st.reversed &&
        inFrame
      )
        readable.add(n.id);
    }
    for (const id of readable) everRead.add(id);
    let k = 0;
    for (const [id, r] of run) {
      if (fr.asked[k++] >= READABLE) r.asked++;
      if (fr.names.some((n) => n.id === id && n.opacity >= READABLE)) r.seen++;
      if (readable.has(id)) {
        r.now++;
        if (r.now > r.best) {
          r.best = r.now;
          r.at = fr.s;
        }
      } else r.now = 0;
    }
  }
}

console.log(
  `${build} ${got.lie} ${width}x${height} at ${scale}, ${mode}: ${frames.length} frames (screens ${from} to ${to}), a name in ${named}, the most at once ${most.n} (at ${most.s.toFixed(2)})`,
);
for (const [kind, { gap, s, what }] of [...least].sort(
  (a, b) => a[1].gap - b[1].gap,
))
  console.log(
    `  ${kind.padEnd(28)} least gap ${gap.toFixed(1)} px at ${s.toFixed(3)} (${what})`,
  );
const shownRows = rows.slice(0, 40);
for (const r of shownRows)
  console.log(
    `  ON: ${r.kind} at ${r.s.toFixed(3)}: ${r.what} (${r.gap.toFixed(1)} px)`,
  );
if (rows.length > shownRows.length)
  console.log(`  ... and ${rows.length - shownRows.length} more`);
console.log(
  `things lying on one another: ${rows.length} (a name on a name with both at ${READABLE} or more: ${rows.filter((r) => r.kind === "a name and a name" && r.both).length})`,
);
if (leans.length) {
  const q = (v, p) =>
    [...v].sort((a, b) => a - b)[
      Math.min(v.length - 1, Math.floor(p * v.length))
    ];
  const three = (v, d) =>
    `${q(v, 0.05).toFixed(d)} / ${q(v, 0.5).toFixed(d)} / ${q(v, 0.95).toFixed(d)}`;
  console.log(
    `names lettered at ${READABLE} or more, ${leans.length} name-frames (the 5th centile / the median / the 95th): the letters' lean ${three(leans, 0)} degrees (readable to ${LEAN}), the line's slope ${three(levels, 0)} degrees (to ${LEVEL}), the height shown ${three(talls, 2)} of the letters' own (from ${TALL})`,
  );
}
let fail = false;
if (mode === "pass") {
  const need = Math.round(NEED * FPS);
  const short = [...run].filter(([, r]) => r.best < need);
  console.log(
    `a reader's pass at ${SPEED} px/s: ${ids.length - short.length} of ${ids.length} ships named readably for ${NEED} s or more`,
  );
  console.log(
    `  read: ${[...run]
      .filter(([, r]) => r.best >= need)
      .map(([id, r]) => `${id} ${(r.best / FPS).toFixed(2)}@${r.at.toFixed(2)}`)
      .join(", ")}`,
  );
  console.log(
    `  not read (the longest readable run, s / the time lettered at 0.5 or more, s / the time her ship is in the frame and large enough to be named, s): ${short
      .map(
        ([id, r]) =>
          `${id} ${(r.best / FPS).toFixed(2)}/${(r.seen / FPS).toFixed(2)}/${(r.asked / FPS).toFixed(2)}`,
      )
      .join(", ")}`,
  );
  const never = [...run].filter(([, r]) => r.asked === 0).map(([id]) => id);
  const brief = [...run]
    .filter(([, r]) => r.asked > 0 && r.asked < need)
    .map(([id]) => id);
  console.log(
    `  never in the frame at a size to be named: ${never.length} (${never.join(", ")})`,
  );
  console.log(
    `  in the frame at such a size for under ${NEED} s: ${brief.length} (${brief.join(", ")})`,
  );
  fail = short.length > 0;
} else {
  // At rest: the ships a reader who stops anywhere in the review finds named
  // readably in one settled frame at least (the same reading as the pass's).
  console.log(
    `at rest: ${everRead.size} of ${ids.length} ships named readably in a settled frame at least; never: ${ids.filter((id) => !everRead.has(id)).join(", ") || "none"}`,
  );
  fail = rows.length > 0;
}
if (named === 0) {
  console.log("no frame had a name: nothing was checked");
  fail = true;
}
if (process.env.JSON)
  await writeFile(
    process.env.JSON,
    JSON.stringify({ rows, least: [...least], run: [...run] }),
  );
process.exit(fail ? 1 : 0);
