// Scene 2's frames, several takes of main's build and several of the
// branch's (A5's local aid, session 64; in the repository since B5 part 1
// for the night's chain, scripts/dev/b5-night.mjs), compared pair by pair at
// each point
// they share (look-diff.mjs's frames, REF=1 takes: road-<size>-p<p>.png;
// PREFIX=fleets for review-shots.mjs's of scene 3's review).
// For each point: every pair's differing pixels (any channel by more than
// 0 levels; and by more than 8) and their box; main's own spread (the most
// pixels any two of its takes differ by); for each branch take, the main
// take nearest to it. A point holds if each branch take is the same to the
// pixel as one of main's takes, or nearer to one of them than main's own
// takes are to each other (in pixels, and inside the box of main's own
// differences, NOISE_MARGIN device px about it). Exit 1 if a point does not;
// 2 if the takes share no point (nothing compared). Development only.
// LAST=<p>: the points beyond p are scene 2's last stretch (the night's
// lanterns settle a pixel apart from take to take on one build, hundreds of
// pixels in the band of the ships: A5): listed with their numbers, not held
// (the merge condition's "outside its last stretch").
// STRAY_PX=<n>: a branch take that differs from its nearest main take in at
// most n pixels in all holds, and is listed as such: a stray pixel or two of
// a shot (B5 part 1: one build shot seven times at one point gave five
// frames the same to the pixel, one with one pixel a level off and one with
// one pixel of the frame's last column 57 levels off). 0 without it.
//   node scripts/dev/look-sets.mjs <main-dirs, comma> <branch-dirs, comma>
import { readdir } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const [mainArg, branchArg] = process.argv.slice(2);
if (!mainArg || !branchArg) {
  console.log(
    "usage: node scripts/dev/look-sets.mjs <main-dir,main-dir,...> <branch-dir,...>",
  );
  process.exit(2);
}
const margin = Number(process.env.NOISE_MARGIN ?? 8);
const last = process.env.LAST
  ? Number(process.env.LAST)
  : Number.POSITIVE_INFINITY;
const stray = Number(process.env.STRAY_PX ?? 0);
// SET_NOISE=1 (the night of scene 4's stage A, session 100: scene 3's whole
// frames with their text, where a level's noise moves from point to point
// between takes of one build: main's own four takes failed this per-point
// rule against each other): a branch take outside its point's spread still
// holds if its difference from its nearest main take is no larger than the
// largest difference between two of main's own takes at any point outside
// the last stretch, both in pixels and in levels; listed as such.
const setNoise = process.env.SET_NOISE === "1";
// (PREFIX=fleets: review-shots.mjs's frames of scene 3, fleets-<size>-p<screen>.png.)
const prefix = process.env.PREFIX ?? "road";
const pOf = (file) => Number(file.match(/-p([\d.]+)\.png$/)?.[1] ?? Number.NaN);
const mains = mainArg.split(",");
const branches = branchArg.split(",");
const names = async (d) =>
  new Set(
    (await readdir(d)).filter(
      (f) => f.startsWith(`${prefix}-`) && f.endsWith(".png"),
    ),
  );
const sets = await Promise.all([...mains, ...branches].map(names));
const shared = [...sets[0]].filter((f) => sets.every((s) => s.has(f))).sort();
// (Nothing compared is not "every point holds".)
if (!shared.length) {
  console.log("the takes share no point: nothing compared");
  process.exit(2);
}
const load = async (file) => {
  const { data, info } = await sharp(file)
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  return { data, w: info.width, h: info.height };
};
const differ = (a, b) => {
  let n = 0;
  let n8 = 0;
  let worst = 0;
  let x0 = Infinity;
  let y0 = Infinity;
  let x1 = -1;
  let y1 = -1;
  for (let i = 0, o = 0; o < a.data.length; i++, o += 3) {
    const d = Math.max(
      Math.abs(a.data[o] - b.data[o]),
      Math.abs(a.data[o + 1] - b.data[o + 1]),
      Math.abs(a.data[o + 2] - b.data[o + 2]),
    );
    if (d === 0) continue;
    n++;
    if (d > 8) n8++;
    if (d > worst) worst = d;
    const x = i % a.w;
    const y = (i / a.w) | 0;
    if (x < x0) x0 = x;
    if (y < y0) y0 = y;
    if (x > x1) x1 = x;
    if (y > y1) y1 = y;
  }
  return { n, n8, worst, box: n ? [x0, y0, x1, y1] : null };
};
/** Pixels of a pair's difference outside a box (with the margin). */
const outside = (a, b, box) => {
  let n = 0;
  for (let i = 0, o = 0; o < a.data.length; i++, o += 3) {
    if (
      a.data[o] === b.data[o] &&
      a.data[o + 1] === b.data[o + 1] &&
      a.data[o + 2] === b.data[o + 2]
    )
      continue;
    const x = i % a.w;
    const y = (i / a.w) | 0;
    if (
      box &&
      x >= box[0] - margin &&
      x <= box[2] + margin &&
      y >= box[1] - margin &&
      y <= box[3] + margin
    )
      continue;
    n++;
  }
  return n;
};
const fmtBox = (b) => (b ? `x ${b[0]}..${b[2]}, y ${b[1]}..${b[3]}` : "-");
let failed = 0;
let judged = 0;
let beyond = 0;
let beyondOut = 0;
let strays = 0;
let bySet = 0;
// Main's own largest difference over the set (SET_NOISE): pixels and levels,
// every pair of its takes at every point outside the last stretch.
const setSpread = { n: 0, worst: 0, at: "" };
if (setNoise)
  for (const f of shared) {
    if (pOf(f) > last + 1e-9) continue;
    const m = await Promise.all(mains.map((d) => load(path.join(d, f))));
    for (let i = 0; i < m.length; i++)
      for (let j = i + 1; j < m.length; j++) {
        const r = differ(m[i], m[j]);
        if (r.n > setSpread.n) {
          setSpread.n = r.n;
          setSpread.at = f.replace(/\.png$/, "");
        }
        setSpread.worst = Math.max(setSpread.worst, r.worst);
      }
  }
console.log(
  `main's takes: ${mains.join(", ")}; the branch's: ${branches.join(", ")}; ${shared.length} points shared; a point holds if each branch take is a main take to the pixel, or within main's own spread (pixels, and inside the box of main's own differences, ${margin} px about it)${setNoise ? `, or within main's own largest difference over the set (SET_NOISE: ${setSpread.n} px at ${setSpread.at || "-"}, ${setSpread.worst} levels at the most)` : ""}`,
);
for (const f of shared) {
  const m = await Promise.all(mains.map((d) => load(path.join(d, f))));
  const b = await Promise.all(branches.map((d) => load(path.join(d, f))));
  // Main's own spread: every pair of its takes.
  let spread = 0;
  let spreadBox = null;
  const pairs = [];
  for (let i = 0; i < m.length; i++)
    for (let j = i + 1; j < m.length; j++) {
      const r = differ(m[i], m[j]);
      pairs.push(`m${i + 1}/m${j + 1} ${r.n}`);
      if (r.n > spread) spread = r.n;
      if (r.box)
        spreadBox = spreadBox
          ? [
              Math.min(spreadBox[0], r.box[0]),
              Math.min(spreadBox[1], r.box[1]),
              Math.max(spreadBox[2], r.box[2]),
              Math.max(spreadBox[3], r.box[3]),
            ]
          : r.box;
    }
  const verdicts = [];
  let ok = true;
  for (let k = 0; k < b.length; k++) {
    let best = null;
    for (let i = 0; i < m.length; i++) {
      const r = differ(b[k], m[i]);
      if (!best || r.n < best.r.n) best = { i, r };
    }
    const out = best.r.n ? outside(b[k], m[best.i], spreadBox) : 0;
    const within = best.r.n === 0 || (best.r.n <= spread && out === 0);
    const aStray = !within && best.r.n <= stray;
    const inSet =
      !within &&
      !aStray &&
      setNoise &&
      best.r.n <= setSpread.n &&
      best.r.worst <= setSpread.worst;
    const holds = within || aStray || inSet;
    if (aStray) strays++;
    if (inSet) bySet++;
    if (!holds) ok = false;
    verdicts.push(
      `b${k + 1}: nearest m${best.i + 1}, ${best.r.n} px (${best.r.n8} by more than 8, at most ${best.r.worst} levels; ${fmtBox(best.r.box)}), outside main's own box ${out}${holds ? (aStray ? "  (held: stray pixels)" : inSet ? "  (held: within main's own over the set)" : "") : "  OUTSIDE"}`,
    );
  }
  // (The last stretch: its numbers, not held.)
  const inLast = pOf(f) > last + 1e-9;
  if (inLast) {
    beyond++;
    if (!ok) beyondOut++;
  } else {
    judged++;
    if (!ok) failed++;
  }
  console.log(
    `${f.replace(/\.png$/, "")}: main's own ${pairs.join(", ")} (box ${fmtBox(spreadBox)}) | ${verdicts.join(" | ")}${ok ? "" : inLast ? "  <- outside (the last stretch: a number)" : "  <- does not hold"}`,
  );
}
console.log(
  `\n${judged} points held to main's own spread, ${failed} where a branch take is outside it${stray ? `; ${strays} takes held as stray pixels (at most ${stray} px in all)` : ""}${setNoise ? `; ${bySet} takes held within main's own largest difference over the set (${setSpread.n} px, ${setSpread.worst} levels)` : ""}${beyond ? `; ${beyond} points of the last stretch (p over ${last}) not held, ${beyondOut} of them outside (numbers)` : ""}`,
);
// (Nothing held is not "every point holds".)
process.exit(failed ? 1 : judged ? 0 : 2);
