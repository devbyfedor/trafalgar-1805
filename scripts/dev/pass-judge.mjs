// Holds a reader's pass through scene 3 (pass-measure.mjs's JSON, MODE=scroll,
// PAGE=/) to its conditions (stage B, B2 part 5; development only, not part
// of the site or the tests).
//   node scripts/dev/pass-judge.mjs pass <pass.json> [NUMBERS=1]
//   node scripts/dev/pass-judge.mjs gate <pass.json>
// pass: the brief's (<performance>; the owner's order of 29 November 2026):
//   in every way of the pass (300 and 800 px/s, forward and back) no late
//   frame (pass-measure.mjs's own: over 25 ms after the last), no long task
//   (the browser's: over 50 ms), no ship vanished, no jerk of a drawing's
//   place or size (pass-measure.mjs's own thresholds, 0.1 of her height and
//   0.05 of her size); and the GPU timer answering for nine frames in ten.
//   The four ways must all be there. NUMBERS=1 (2560x1440 and 3440x1440, the
//   owner's word): the same lines, and a failure is a number, not the run's.
// gate: the control pass on main's build (B1 part 3's criterion, A5's state
//   of the machine, docs/decisions.md, "Scene 3, stage B: B1 part 3"): no
//   late frame in any way, and a worker's drawing at most 16 ms in each (A5
//   and A6: 12.3 to 13.6 ms). Not met: the machine is not quiet, and nothing
//   measured after it would count.
// Exit 0 met; 1 not met; 2 the pass is not all there (or failed in itself).
import { readFileSync } from "node:fs";

const [kind, file] = process.argv.slice(2);
if (!["pass", "gate"].includes(kind) || !file) {
  console.log("usage: node scripts/dev/pass-judge.mjs pass|gate <pass.json>");
  process.exit(2);
}
const NUMBERS = process.env.NUMBERS === "1";
const WORKER_MS = 16;
const GPU_TIMED_LEAST = 0.9;
const r = JSON.parse(readFileSync(file, "utf8"));
const rows = r.scroll ?? [];
const f2 = (v) => (Number.isFinite(v) ? v.toFixed(2) : "-");
const ways = ["300 fwd", "300 back", "800 fwd", "800 back"];
const byWay = new Map(rows.map((x) => [`${x.speed} ${x.dir}`, x]));
const problems = [];
let broken =
  r.failed || r.hung
    ? `the pass failed in itself: ${JSON.stringify(r.failed ?? r.hung)}`
    : null;
for (const w of ways) if (!byWay.has(w)) broken ??= `the way ${w} is not there`;
console.log(
  `${kind === "gate" ? "the control pass" : "a reader's pass"} through scene 3 (${file}): build ${r.buildId ?? "?"}; ${r.renderer ?? ""}`,
);
for (const w of ways) {
  const x = byWay.get(w);
  if (!x) continue;
  const s = x.ships ?? {};
  const worker = x.pass?.drawn ? x.pass.workMs / x.pass.drawn : 0;
  const glyph = s.asGlyph ?? { shipFrames: 0, large: 0, longest: 0 };
  // A number that is not there is not a condition met, and a way with no
  // frame held nothing (stage B's review, M7): the pass is then broken, not
  // passed. For the gate, a pass in which no worker drew tells nothing of
  // the machine.
  const held =
    kind === "gate"
      ? [x.frames, x.late, x.pass?.drawn, x.pass?.workMs]
      : [x.frames, x.late, x.longTasks, s.vanished, s.jerks, s.sizeJerks];
  if (!held.every((v) => Number.isFinite(v)) || !(x.frames > 0))
    broken ??= `the way ${w}: a number to hold is wanting (${held.join(", ")})`;
  else if (kind === "gate" && !(x.pass.drawn > 0))
    broken ??= `the way ${w}: no worker drew, so the gate's time is not known`;
  console.log(
    `  ${w.padEnd(8)}: ${x.frames} frames, ${x.late} late (the longest interval ${f2(x.intervalMax)} ms), ${x.longTasks} long tasks (the longest ${f2(x.longest)} ms); the main thread p95 ${f2(x.mainP95)} ms; the chart's GPU p95 ${f2(x.gpuP95)} ms${x.gpuDraw ? `, its own drawing p95 ${f2(x.gpuDraw.p95)}` : ""} (the timer answered for ${x.gpuTimed} of ${x.gpuOf}); ships vanished ${s.vanished}, jerks of place ${s.jerks} (${f2(s.maxMove)} at the most), of size ${s.sizeJerks} (${(s.maxSize ?? 0).toFixed(3)}); large ships as their glyph alone ${glyph.shipFrames} of ${glyph.large} ship-frames (${glyph.large ? ((100 * glyph.shipFrames) / glyph.large).toFixed(2) : "0.00"} %), the longest ${glyph.longest} frames; a worker's drawing ${worker.toFixed(1)} ms; ${f2(x.pxPerSecond)} px/s measured`,
  );
  for (const l of x.lateFrames ?? [])
    console.log(`      a late frame: ${f2(l.dt)} ms at screen ${f2(l.screen)}`);
  if (kind === "gate") {
    if (x.late > 0) problems.push(`${w}: ${x.late} late frames`);
    if (!(worker <= WORKER_MS))
      problems.push(
        `${w}: a worker's drawing ${worker.toFixed(1)} ms, over ${WORKER_MS}`,
      );
  } else {
    if (x.late > 0) problems.push(`${w}: ${x.late} late frames`);
    if (x.longTasks > 0) problems.push(`${w}: ${x.longTasks} long tasks`);
    if (s.vanished > 0)
      problems.push(`${w}: ${s.vanished} ship-frames vanished`);
    if (s.jerks > 0)
      problems.push(`${w}: ${s.jerks} jerks of a drawing's place`);
    if (s.sizeJerks > 0)
      problems.push(
        `${w}: ${s.sizeJerks} jerks of a drawing's size (${(s.sizeSteps ?? []).map((q) => `${q.id} at ${f2(q.screen)} ${q.size}`).join(", ")})`,
      );
    if (x.gpuOf && x.gpuTimed < GPU_TIMED_LEAST * x.gpuOf)
      problems.push(
        `${w}: the GPU timer answered for ${x.gpuTimed} of ${x.gpuOf} frames`,
      );
  }
}
for (const p of problems)
  console.log(
    `  ${NUMBERS ? "(a number, not a condition at this size) " : ""}NOT MET: ${p}`,
  );
if (broken) {
  console.log(`  BROKEN: ${broken}`);
  process.exit(2);
}
if (kind === "gate")
  console.log(
    problems.length
      ? "gate: NOT A5's state: the machine is not quiet; nothing measured after it would count"
      : `gate: A5's state (0 late frames, every worker's drawing at most ${WORKER_MS} ms)`,
  );
else
  console.log(
    problems.length
      ? `pass: ${problems.length} not met${NUMBERS ? " (numbers only at this size)" : ""}`
      : "pass: every condition met (0 late frames, 0 long tasks, 0 vanished, 0 jerks)",
  );
process.exit(problems.length && (kind === "gate" || !NUMBERS) ? 1 : 0);
