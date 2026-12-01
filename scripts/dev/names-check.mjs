// Scene 3's ships' names in the review (stage B, B2): do they lie on a ship,
// on each other or on the scene's text, at rest and on a reader's scroll; do
// they jerk or blink on a scroll; and how many of the 60 ships of the line
// does a reader who stops find named? (Development only, not part of the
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
// that shows (SHOWN, 0.05, or more) against every other vessel's box as the
// names' own rule boxes her (`ShipNames`, HULL_*; a name stands over her own
// mastheads, in her own box), against every other name that shows, and
// against the scene's text boxes (its card, which holds the date line and
// every caption, and its chapter marker): a gap of 0 or less is one thing
// lying on another; each is listed and the run exits 1. And no name twice:
// a close-up's own ship named (READABLE, 0.5, or more) while her caption
// shows (0.05 or more). It prints how many of the 60 ships are named
// readably (READABLE or more, the contrast check's "readable", and wholly
// in the frame) in one settled frame at least: what a reader who stops on
// the passes finds (the owner's measure of 28 November 2026); and for each
// ship never so named, why: never asked for (her ship never in the frame at
// a size to be named), or what took her name's room in the frames she was
// asked for (the layer's own reason, `__fleets.shipNames().asked[].why`).
//
// `pass` (9.4 to 16.4 without arguments; DIR=back from the range's end to
// its start): a reader's scroll at SPEED px a second (300), a frame a
// sixtieth of a second, the names' clock held to that. The same things
// lying on one another, frame by frame; a name at OVER (0.5) or more lying
// on a ship, on the scene's text or on another name that shows at all fails
// the pass (the owner's order: none at 0.5 or more), the rest are counted.
// And each name's strength frame to frame, as `label-flicker.mjs` reads the
// fleets' labels: a jerk is a change of more than JUMP (0.25) in a frame
// (fails the pass); a blink, from 0.5 or more down under DIP (0.25) and back
// to 0.5 within BLINK seconds (0.5); a flash, up from under DIP to 0.5 or
// more and back under DIP within that. Each blink and flash is listed with
// the layer's reason at its turn, to be explained; they do not fail the
// pass. It prints, for the record, how long each ship is named readably,
// unbroken.
// Needs a server with the production build: BASE (http://127.0.0.1:4180), W,
// H, S (1280, 720, 1.5); JSON=<file> writes every row.
import { writeFile } from "node:fs/promises";
import { chromium } from "@playwright/test";

const mode = process.argv[2];
if (mode !== "rest" && mode !== "pass")
  throw new Error("names-check.mjs rest|pass [from..to[:step]]");
const base = process.env.BASE ?? "http://127.0.0.1:4180";
const width = Number(process.env.W ?? 1280);
const height = Number(process.env.H ?? 720);
const scale = Number(process.env.S ?? 1.5);
const SPEED = Number(process.env.SPEED ?? 300);
const back = process.env.DIR === "back";
const SHOWN = 0.05;
const READABLE = 0.5;
const OVER = 0.5;
const JUMP = 0.25;
const DIP = 0.25;
const BLINK = 0.5;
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
await page.goto(`${base}/?quality=0`);
await page.waitForFunction(
  () => window.__road?.ready === true && window.__fleets?.ready === true,
  null,
  { timeout: 240_000 },
);
const html = await (await fetch(`${base}/`)).text();
const build = html.match(/\\?"b\\?":\\?"([A-Za-z0-9_-]{6,64})\\?"/)?.[1] ?? "?";
const start = mode === "pass" && back ? to : from;
await page.evaluate((q) => window.__fleets.jump(q), start / 18);
await page.waitForFunction(() => window.__fleets.state().made, null, {
  timeout: 120_000,
});
await page.waitForTimeout(1500);

const got = await page.evaluate(
  ({ mode, from, to, step, SPEED, FPS, back }) => {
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
          quad: x.quad,
        })),
        hulls: n.hulls,
        text: n.text,
        // (How much of each name the layer asked for: her ship in the frame
        // and large enough to be named, whatever then had room; and why it
        // shows less.)
        asked: n.asked.map((a) => a.asked),
        why: n.asked.map((a) => a.why ?? ""),
        parts: n.asked.map((a) => a.parts ?? null),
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
        const a = back ? to : from;
        const b = back ? from : to;
        const dir = back ? -1 : 1;
        for (let k = 0; k < FPS; k++) f.frameAt(a);
        for (let s = a; (b - s) * dir > -1e-9; s += dir * ds) {
          f.frameAt(s);
          take(s);
        }
      }
    } finally {
      f.hold(false);
      f.shipNamesClock(null);
    }
    return {
      ids: f.shipNames().asked.map((a) => a.id),
      frames,
      view: [window.innerWidth, window.innerHeight],
    };
  },
  { mode, from, to, step, SPEED, FPS, back },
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

const { frames, ids } = got;
const [vw, vh] = got.view;
const index = new Map(ids.map((id, k) => [id, k]));
const textOf = new Map();
for (const fr of frames) for (const n of fr.names) textOf.set(n.id, n.text);
const nameOf = (id) => textOf.get(id) ?? id;
const rows = [];
const least = new Map();
/** One thing lying on another: `over` when the name lies on it at OVER or more (a pass's failure). */
const note = (kind, gap, s, what, over) => {
  const was = least.get(kind);
  if (!was || gap < was.gap) least.set(kind, { gap, s, what });
  if (gap <= 0) rows.push({ s, kind, gap, what, over });
};
let named = 0;
let most = { n: 0, s: 0 };
/** The ships named readably in one frame at least, and the first screen each was. */
const everRead = new Map();
/** Per ship: the most she was asked for, and her name's reasons in the frames she was asked for at READABLE or more and not named readably. */
const askedMost = new Map(ids.map((id) => [id, 0]));
/** Per ship: what she was asked for by its parts in the frame she was asked for most. */
const partsMost = new Map();
const reasons = new Map(ids.map((id) => [id, new Map()]));
const run = new Map(ids.map((id) => [id, { now: 0, best: 0, at: 0 }]));
const series = new Map(ids.map((id) => [id, []]));
for (const fr of frames) {
  const names = fr.names.filter((n) => n.opacity >= SHOWN);
  if (names.length) named++;
  if (names.length > most.n) most = { n: names.length, s: fr.s };
  for (const n of names) {
    const over = n.opacity >= OVER;
    // (A name stands over her own mastheads, within her own box as the
    // names' rule draws it: her own ship is not counted.)
    for (const hull of fr.hulls)
      if (hull.box.length && hull.id !== n.id)
        note(
          "a name and a ship",
          apart(n.quad, rect(hull.box)),
          fr.s,
          `${n.text} ${n.opacity.toFixed(2)} / ${hull.id}`,
          over,
        );
    for (const t of fr.text)
      if (!Number.isNaN(t[0]))
        note(
          "a name and the scene's text",
          apart(n.quad, t),
          fr.s,
          `${n.text} ${n.opacity.toFixed(2)} / text`,
          over,
        );
    for (const other of names)
      if (other.id > n.id)
        note(
          "a name and a name",
          apart(n.quad, other.quad),
          fr.s,
          `${n.text} ${n.opacity.toFixed(2)} / ${other.text} ${other.opacity.toFixed(2)}`,
          over || other.opacity >= OVER,
        );
  }
  // No name twice: a close-up's own ship named while her caption shows.
  for (const n of fr.names) {
    const cap = captions[n.id];
    if (cap && n.opacity >= READABLE && captionShows(cap, fr.s) >= SHOWN)
      rows.push({
        s: fr.s,
        kind: "a name twice",
        gap: 0,
        what: `${n.text} ${n.opacity.toFixed(2)} / the caption "${cap}" ${captionShows(cap, fr.s).toFixed(2)}`,
        over: true,
      });
  }
  const readable = new Set();
  const strength = new Map();
  for (const n of fr.names) {
    strength.set(n.id, n.opacity);
    if (n.opacity < READABLE) continue;
    const xs = n.quad.filter((_, i) => i % 2 === 0);
    const ys = n.quad.filter((_, i) => i % 2 === 1);
    if (
      Math.min(...xs) >= 0 &&
      Math.max(...xs) <= vw &&
      Math.min(...ys) >= 0 &&
      Math.max(...ys) <= vh
    )
      readable.add(n.id);
  }
  for (const id of readable) if (!everRead.has(id)) everRead.set(id, fr.s);
  for (const id of ids) {
    const k = index.get(id);
    const asked = fr.asked[k];
    if (asked > askedMost.get(id)) {
      askedMost.set(id, asked);
      partsMost.set(id, fr.parts?.[k] ?? null);
    }
    if (asked >= READABLE && !readable.has(id)) {
      const why = fr.why[k] || "shown under 0.5 or partly out of the frame";
      const m = reasons.get(id);
      m.set(why, (m.get(why) ?? 0) + 1);
    }
    series.get(id).push({ o: strength.get(id) ?? 0, why: fr.why[k], s: fr.s });
    const r = run.get(id);
    if (readable.has(id)) {
      r.now++;
      if (r.now > r.best) {
        r.best = r.now;
        r.at = fr.s;
      }
    } else r.now = 0;
  }
}

const label =
  mode === "pass"
    ? `pass at ${SPEED} px/s ${back ? "back" : "forward"}`
    : "rest";
console.log(
  `${build} ${width}x${height} at ${scale}, ${label}: ${frames.length} frames (screens ${back && mode === "pass" ? `${to} to ${from}` : `${from} to ${to}`}), a name in ${named}, the most at once ${most.n} (at ${most.s.toFixed(2)})`,
);
for (const [kind, { gap, s, what }] of [...least].sort(
  (a, b) => a[1].gap - b[1].gap,
))
  console.log(
    `  ${kind.padEnd(28)} least gap ${gap.toFixed(1)} px at ${s.toFixed(3)} (${what})`,
  );
const failing = mode === "rest" ? rows : rows.filter((r) => r.over);
const shownRows = failing.slice(0, 40);
for (const r of shownRows)
  console.log(
    `  ON: ${r.kind} at ${r.s.toFixed(3)}: ${r.what} (${r.gap.toFixed(1)} px)`,
  );
if (failing.length > shownRows.length)
  console.log(`  ... and ${failing.length - shownRows.length} more`);
console.log(
  `things lying on one another: ${rows.length} name-frames (a name at ${SHOWN} or more); with a name at ${OVER} or more: ${rows.filter((r) => r.over).length} (on a ship ${rows.filter((r) => r.over && r.kind === "a name and a ship").length}, on a name ${rows.filter((r) => r.over && r.kind === "a name and a name").length}, on the text ${rows.filter((r) => r.over && r.kind === "a name and the scene's text").length}, a name twice ${rows.filter((r) => r.kind === "a name twice").length})`,
);
let fail = failing.length > 0;
if (mode === "pass") {
  let jerks = 0;
  let blinks = 0;
  let flashes = 0;
  const span = Math.round(BLINK * FPS);
  const at = (p) => `${p.s.toFixed(3)}`;
  const out = [];
  for (const id of ids) {
    const sr = series.get(id);
    const o = sr.map((p) => p.o);
    for (let k = 1; k < o.length; k++) {
      if (Math.abs(o[k] - o[k - 1]) > JUMP) {
        jerks++;
        out.push(
          `  jerk: ${nameOf(id)} at ${at(sr[k])}: ${o[k - 1].toFixed(2)} -> ${o[k].toFixed(2)} (${sr[k].why || sr[k - 1].why || "-"})`,
        );
      }
      if (o[k - 1] >= 0.5 && o[k] < 0.5) {
        let low = o[k];
        for (let j = k; j < Math.min(o.length, k + span); j++) {
          low = Math.min(low, o[j]);
          if (o[j] >= 0.5) {
            if (low < DIP) {
              blinks++;
              // (The reason as it began to go: the frames before it fell under half.)
              let w = k;
              while (w > 0 && o[w - 1] > o[w]) w--;
              out.push(
                `  blink: ${nameOf(id)} at ${at(sr[k])}: down to ${low.toFixed(2)} for ${((j - k) / FPS).toFixed(2)} s (${sr[w].why || sr[k].why || "asked for less"})`,
              );
            }
            break;
          }
        }
      }
      if (o[k - 1] < DIP && o[k] >= DIP) {
        let high = o[k];
        for (let j = k; j < Math.min(o.length, k + span); j++) {
          high = Math.max(high, o[j]);
          if (o[j] < DIP) {
            if (high >= 0.5) {
              flashes++;
              let w = j;
              while (w > k && o[w - 1] > o[w]) w--;
              out.push(
                `  flash: ${nameOf(id)} at ${at(sr[k])}: up to ${high.toFixed(2)} for ${((j - k) / FPS).toFixed(2)} s (${sr[w].why || sr[j].why || "asked for less"})`,
              );
            }
            break;
          }
        }
      }
    }
  }
  for (const line of out) console.log(line);
  console.log(
    `the names frame to frame: ${jerks} jerks, ${blinks} blinks, ${flashes} flashes`,
  );
  fail ||= jerks > 0;
  const read = [...run].filter(([, r]) => r.best > 0);
  console.log(
    `for the record, named readably on this pass: ${read.length} of ${ids.length}; the longest unbroken: ${read
      .sort((a, b) => b[1].best - a[1].best)
      .map(([id, r]) => `${nameOf(id)} ${(r.best / FPS).toFixed(2)}`)
      .join(", ")}`,
  );
} else {
  // At rest: the ships a reader who stops anywhere in the review finds named
  // readably in one settled frame at least, and why the others are not.
  console.log(
    `at rest: ${everRead.size} of ${ids.length} ships named readably in a settled frame at least`,
  );
  console.log(
    `  named (the first screen): ${[...everRead]
      .sort((a, b) => a[1] - b[1])
      .map(([id, s]) => `${nameOf(id)} ${s.toFixed(2)}`)
      .join(", ")}`,
  );
  for (const id of ids) {
    if (everRead.has(id)) continue;
    const most = askedMost.get(id);
    let why;
    if (most <= 0.001) why = "never in the frame at a size to be named";
    else if (most < READABLE) {
      // (Which part held her back where she was asked for most: the beat or
      // a close-up's glide, her size, her caption, her foot in the frame, the
      // haze.)
      const parts = partsMost.get(id);
      const names = [
        "the names' time in the beat (a close-up's glide)",
        "her ship too small on screen",
        "her own close-up's caption",
        "her ship at the frame's edge",
        "the haze",
      ];
      let held = "";
      if (parts) {
        let low = 2;
        for (let i = 0; i < 5; i++)
          if (parts[i] < low) {
            low = parts[i];
            held = names[i];
          }
      }
      why = `asked for at most ${most.toFixed(2)}${held ? `, held back by ${held}` : ""}${parts ? ` (there her truck ${parts[5].toFixed(2)} ems tall, her foot ${parts[3].toFixed(2)} in the frame; named from 1.5 ems)` : ""}`;
    } else
      why = [...reasons.get(id)]
        .sort((a, b) => b[1] - a[1])
        .map(([w, c]) => `${w}: ${c} frames`)
        .join("; ");
    console.log(`  not named: ${id}: ${why}`);
  }
}
// (At rest a review without a name is a broken page. On a quick pass it can
// be the names' own rule: none comes in where it would not stay, or streaks
// across the frame; said, not failed, as nothing lay on anything.)
if (named === 0 && mode === "rest") {
  console.log("no frame had a name: nothing was checked");
  fail = true;
} else if (named === 0)
  console.log(
    "no name came in on this pass (none at 0.05 or more in any frame)",
  );
if (process.env.JSON)
  await writeFile(
    process.env.JSON,
    JSON.stringify({ rows, least: [...least], run: [...run] }),
  );
process.exit(fail ? 1 : 0);
