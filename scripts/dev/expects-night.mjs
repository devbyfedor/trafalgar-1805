// Scene 4's night (stage A, A5): the brief's whole merge condition in one run,
// step after step, and the merge if every condition is met (the owner's order
// of 7 December 2026, session 100; docs/scene-04-brief.md, <performance>,
// <integration> and the merge condition in <stage_b>; docs/progress.md has
// the night's plan). Made after scripts/dev/b5-night.mjs (scene 3's night).
// Development only, not part of the site or the tests. Run it on a quiet
// machine (on the charger, nothing else open: no browser, no preview, no
// other Claude session at work, nobody at the laptop), from the main tree,
// with the branch checked out and nothing uncommitted, and start nothing
// else while it runs (a tool call of one's own makes late frames; while
// main is checked out a git command or an edit lands on main's tree).
//   node scripts/dev/expects-night.mjs --branch=scene4-stage-a
//       the whole night: the four sizes, then npm run check, then the merge
//   node scripts/dev/expects-night.mjs --branch=scene4-stage-a --trial
//       a trial at 1280x720 alone, every step in a short form, no npm run
//       check and no merge; its records go to .claude/night/a5-trial/records/,
//       the gate does not stop it, its numbers do not count
// The branch is a setting (--branch=<name>, required: the chain refuses to
// start on any other); --main=<name> the line it is held against and merged
// into (main). --sizes=WxH@S,... the sizes (the four by default);
// --no-check without npm run check; --no-merge: everything but the merge;
// --keep-going past a gate that says the machine is not quiet (its numbers
// then do not count); --only=<steps>: those steps alone (a comma list of the
// names below: a step done again, once, by the owner's rule), main's part
// first unless --no-control (then what a step needs of main is taken as the
// night kept it, .claude/night/a5-out/main/); never a merge with --only;
// --tag=<word>: the records named a5-<step>-<word>.txt and the run's folder
// .claude/night/a5-out-<word>/, so a step done again writes over nothing.
//
// In order (each step's name in brackets):
//  0. The start: on the branch, the tree clean, no run of another chain or
//     check left on the machine (its own old ones included: a node process of
//     any of the tools below, a Chromium of Playwright's), ports 4180 and
//     4174 free; the tools main must run copied to .claude/night/.
//  1. Main's part [control-main]: main checked out in this tree, built,
//     served on 4180 and confirmed by served.mjs. The control: a reader's
//     pass through scene 3 at 1280x720 at 1.5, 300 and 800 px/s both ways
//     (pass-measure.mjs), held to the gate (pass-judge.mjs gate: no late
//     frame, a worker's drawing at most 16 ms a ship). The gate not met: the
//     machine is not quiet; back to the branch, nothing measured, exit 3.
//     Met: what the branch is held against, all by the branch's tools: the
//     label engine's every decision over scene 2 on a held clock
//     (labels-trace.mjs, for [trace]); scene 2's frames, four takes
//     (look-diff.mjs REF=1, the chart alone and with its text, for [look]);
//     scene 3's frames with its text, four takes (review-shots.mjs, for
//     [scene3]). Then back to the branch, whatever happened.
//  2. The branch built and served, confirmed by served.mjs before every run.
//  3. The timed steps, first, while the machine is as the control found it.
//     [pass] a reader's scroll through scene 4 whole, 300 and 800 px/s,
//     forward and back (expects-measure.mjs pass: no late frame, no long
//     task, GPU p95 at most 11 ms, the scene's CPU p95 at most 5 ms);
//     [rest] the page at rest at scene 4's sixteen places (expects-measure.mjs
//     rest: the main thread's p95 at most 8 ms, no late frame, no long task,
//     GPU p95 at most 11, CPU p95 at most 5); both conditions at 1280x720 at
//     1.5 and 1920x1080, numbers at 2560x1440 and 3440x1440 (the owner).
//     Before publication: [index] scene 3's index timed (card-measure.mjs
//     MODE=index, as b5-night.mjs: its leaf opened and closed three ways, the
//     flights from it and back, no late frame over 25 ms, no long task, the
//     budget with it open) at the four sizes, numbers at the larger two;
//     [boulogne] scene 2's frame budget through Boulogne's interlude
//     (tests/e2e/chart-frames.spec.ts, "scene 2's frame budget through
//     Boulogne's interlude": the dive, the hold and the rise inside a 60 fps
//     frame, the main thread at the hold under 8 ms; and the wheel through it
//     and back, no long task), alone on the GPU, on this production build.
//  4. Scene 2 unchanged: [trace] its label engine's decisions against
//     main's, frame by frame on the held clock, 0 differ; [look] its frames,
//     two takes, each a take of main's to the pixel or within main's own
//     spread (look-sets.mjs), the chart alone and with its text, the fleets'
//     labels out of the frames (the trace holds them), a take's few stray
//     pixels listed and let be, the points of its last stretch (p over 0.92)
//     numbers. Scene 3 unchanged outside its last stretch: [scene3] its
//     frames with every word over it at screens 1 to 16.1, two takes against
//     main's four (look-sets.mjs PREFIX=fleets), the last stretch (16.6 to
//     18, where the handoff begins) numbers. [join] the join of scenes 3 and
//     4, 0 px, forward and back (expects-check.mjs join), at the four sizes.
//  5. Scene 4 at the four sizes: [ships] no ship on another (the unit test,
//     tests/unit/expects-scene.test.ts, in the world: every two hulls apart
//     through the scene, which no size changes); [steps] no jerk of a ship's
//     place or size, nor of the frame (the smoke's and the far drawings'
//     steps among its changes), by frames over the scene (expects-steps.mjs,
//     1.6 to 24, every 0.01 at 1280x720, 0.02 at the others); [flags] no
//     blink of a signal flag, none hidden while it flies, every flag whole
//     in the frame in beat 1, one position one frame, the runs and stands
//     no shorter than the thresholds (expects-flags.mjs as it is, 3.0 to
//     11.6, 0.005 at 1280x720, 0.01 at the others); [text] no text on a ship
//     by her silhouette and 0 rows of readable text under 4.5:1 over the
//     whole scene, every 0.1 (expects-check.mjs text); [fit] every caption
//     at most four lines, the card within the frame (expects-check.mjs fit).
//  6. The contrast in the stills' modes: [stills-contrast] scene 4 over its
//     stills without WebGL, every 0.1, and with reduced motion, its stills
//     stacked (expects-stills-check.mjs crossfade, stacked): 0 rows under
//     4.5:1. Before publication: [contrast] scene 3's text over the chart,
//     with a card open and with the index open, and scene 2's (contrast.mjs,
//     b5-night.mjs's step); [contrast-stills] scene 3's stills' modes and
//     the phones (b5-night.mjs's step): 0 rows under 4.5:1.
//  7. [stills] the owner's stills command, "one still per beat" of the
//     stills project (its own server on 4174, this build): it passes, each
//     still taken twice the same (scene 3's nine and scene 4's six); scene
//     2's four steady stills come out as committed to the pixel; scene 4's
//     six against the committed are numbers; what it wrote is restored.
//  8. [check] npm run check whole (lint, types, unit tests, lettering,
//     notices, the end-to-end tests on the labs build and on the production
//     build, scene 1's regression among them), the server stopped first (it
//     builds out/ again), with E2E_ALONE=road: the end-to-end project `road`
//     run by itself right after the other site projects, nothing beside it
//     (it failed by timeouts beside them and passed alone: sessions 98, 99).
//  9. The merge, if every verdict is "met" (not in a trial, not with --only
//     or --no-merge): the night's records and the brief's status ("Stage A
//     — complete, awaiting owner review", a line in its log) committed on the
//     branch; main checked out; git merge --no-ff (a true merge, not squash);
//     main's tree held to the branch's; main built (its stamp in the log).
//     Main is left checked out. A verdict not met: no merge; the records
//     committed on the branch; the branch left checked out.
// A step fails by itself where a number is worse than its condition and the
// chain goes on (a step's failure does not touch the others); each step
// writes its record, docs/research/scene-04/measurements/a5-<step>.txt, and
// the chain its summary, a5-night.txt, with every verdict and time. Exit 0
// every condition met (and merged, unless told not to); 1 a condition not
// met (no merge); 2 a step broke (a build, a server, a script that did not
// finish, a failed checkout or merge); 3 the gate stopped it.
import { spawn, spawnSync } from "node:child_process";
import {
  appendFileSync,
  copyFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { join, relative, resolve } from "node:path";

const root = resolve(import.meta.dirname, "..", "..");
const args = process.argv.slice(2);
const flag = (name) => args.includes(`--${name}`);
const value = (name, d) =>
  args.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? d;
const TRIAL = flag("trial");
const BRANCH = value("branch", "");
const MAIN = value("main", "main");
if (!BRANCH) {
  console.log(
    "usage: node scripts/dev/expects-night.mjs --branch=<the branch> [--trial] (see the head of the file)",
  );
  process.exit(2);
}
if (BRANCH === MAIN) {
  console.log(`the branch measured cannot be ${MAIN} itself`);
  process.exit(2);
}
const SIZES = value(
  "sizes",
  TRIAL ? "1280x720@1.5" : "1280x720@1.5,1920x1080@1,2560x1440@1,3440x1440@1",
)
  .split(",")
  .map((s) => {
    const m = s.match(/^(\d+)x(\d+)@([\d.]+)$/);
    if (!m) throw new Error(`a size is WxH@scale, not "${s}"`);
    return {
      w: m[1],
      h: m[2],
      s: m[3],
      name: s,
      numbers: Number(m[1]) >= 2560,
    };
  });
/** The owner's size: the brief's frame budget is stated at it. */
const LAPTOP = { w: "1280", h: "720", s: "1.5", name: "1280x720@1.5" };
const STEPS = [
  "pass",
  "rest",
  "index",
  "boulogne",
  "trace",
  "look",
  "scene3",
  "join",
  "ships",
  "steps",
  "flags",
  "text",
  "fit",
  "stills-contrast",
  "contrast",
  "contrast-stills",
  "stills",
  "check",
];
const ONLY = value("only", "").split(",").filter(Boolean);
for (const o of ONLY)
  if (!STEPS.includes(o))
    throw new Error(`--only takes ${STEPS.join(", ")}, not "${o}"`);
const wanted = (step) => !ONLY.length || ONLY.includes(step);
const CONTROL = !flag("no-control");
const TAG = value("tag", "");
const tagged = (name) => (TAG ? `${name}-${TAG}` : name);
const CHECK = !TRIAL && !flag("no-check") && wanted("check");
const MERGE = !TRIAL && !ONLY.length && !flag("no-merge");
const KEEP_GOING = TRIAL || flag("keep-going");
const PORT = 4180;
const E2E_PORT = 4174;
const BASE = `http://127.0.0.1:${PORT}`;
// The tools, copied first: main checked out has none of this branch's, and
// pass-measure.mjs reads the movements from ../../src (so two folders deep).
const TOOLS = join(root, ".claude", "night");
const RUN = `a5-${TRIAL ? "trial" : "out"}${TAG ? `-${TAG}` : ""}`;
const OUT = join(TOOLS, RUN);
// What the steps need of main, kept for a step done again (--no-control).
const KEPT = join(TOOLS, TRIAL ? "a5-trial" : "a5-out", "main");
const RECORDS = TRIAL
  ? join(OUT, "records")
  : join(root, "docs", "research", "scene-04", "measurements");
mkdirSync(OUT, { recursive: true });
mkdirSync(RECORDS, { recursive: true });
const LOG = join(OUT, "night.log");
writeFileSync(LOG, "");
const stamp = () => new Date().toTimeString().slice(0, 8);
const log = (line) => {
  const l = `${stamp()} ${line}`;
  console.log(l);
  appendFileSync(LOG, `${l}\n`);
};
const T0 = Date.now();
const minutes = (ms) =>
  `${Math.floor(ms / 60000)} min ${Math.round((ms % 60000) / 1000)} s`;
const night = TRIAL ? "trial (not counted)" : "night";

const git = (...a) =>
  (spawnSync("git", a, { cwd: root, encoding: "utf8" }).stdout ?? "").trim();
/** Runs a command to its end (a time limit, minutes), its output into `file`; its exit code (null: killed for the time). */
const run = (cmd, argv, file, env = {}, limitMin = 60) => {
  const r = spawnSync(cmd, argv, {
    cwd: root,
    env: { ...process.env, ...env },
    encoding: "utf8",
    shell: cmd === "npm",
    timeout: limitMin * 60_000,
    maxBuffer: 256 * 1024 * 1024,
  });
  writeFileSync(
    file,
    `${r.stdout ?? ""}${r.stderr ? `\n--- stderr\n${r.stderr}` : ""}`,
  );
  if (r.error) appendFileSync(file, `\n--- error\n${r.error.message}\n`);
  return r.status;
};
const node = (script, argv, file, env, limitMin) =>
  run(process.execPath, [script, ...argv], file, env, limitMin);
const dev = (name) => join(root, "scripts", "dev", name);
const tool = (name) => join(TOOLS, name);
const text = (file) => (existsSync(file) ? readFileSync(file, "utf8") : "");
const PLAYWRIGHT = join(root, "node_modules", "@playwright", "test", "cli.js");
/**
 * A failure that is the tool's or the browser's, not a number's: a broken
 * step (exit 2), to be mended and run again. The headless browser closing
 * under a shot, no server, or the script itself thrown out by node.
 */
const BROKE =
  /Target page, context or browser has been closed|browserType\.launch|ERR_CONNECTION_REFUSED|ECONNREFUSED|Cannot find module|\nNode\.js v\d+/;
/** A run's exit code as the chain's: 0 met, 1 not met, 2 broken. */
const judged = (code, out) =>
  code === 0 ? 0 : code === 1 && !BROKE.test(out) ? 1 : 2;

let server = null;
const serve = () => {
  server = spawn(
    process.execPath,
    [
      join(root, "node_modules", "serve", "build", "main.js"),
      "out",
      "--listen",
      `tcp://127.0.0.1:${PORT}`,
      "--no-clipboard",
      "--no-port-switching",
    ],
    { cwd: root, stdio: "ignore" },
  );
};
const unserve = async () => {
  if (!server) return;
  server.kill();
  server = null;
  for (let k = 0; k < 40; k++) {
    if (
      node(
        tool("served.mjs"),
        ["--free", String(PORT)],
        join(OUT, "free.txt"),
        {},
        1,
      ) === 0
    )
      return;
    await new Promise((r) => setTimeout(r, 250));
  }
};
/**
 * served.mjs must say OK, of the commit expected (`commit`, its full hash:
 * the build's stamp names it by an abbreviation of its own length, which
 * need not be git's --short); its line (or null).
 */
const served = async (commit) => {
  for (let k = 0; k < 20; k++) {
    const file = join(OUT, "served.txt");
    const code = node(tool("served.mjs"), [String(PORT), "."], file, {}, 2);
    const line = text(file).trim().split("\n")[0];
    if (code === 0) {
      const from = line.match(/made from ([0-9a-f]{4,40})\b/)?.[1] ?? "";
      if (!from || !commit.startsWith(from)) {
        log(`served.mjs: not the commit expected (${commit}): ${line}`);
        return null;
      }
      return line;
    }
    await new Promise((r) => setTimeout(r, 1000));
  }
  log(`served.mjs: no OK: ${text(join(OUT, "served.txt")).trim()}`);
  return null;
};
const build = (name, script = "build") => {
  const file = join(OUT, `build-${name}.txt`);
  const code = run("npm", ["run", script], file, {}, 30);
  const tail =
    text(file)
      .trim()
      .split("\n")
      .filter((l) => l.startsWith("build stamp"))
      .pop() ?? "";
  log(`build ${name}: exit ${code}; ${tail}`);
  return code === 0;
};

const verdicts = [];
const verdict = (step, size, code, note = "") => {
  const v = code === 0 ? "met" : code === 1 ? "NOT MET" : "BROKEN";
  verdicts.push({ step, size, code, v, note });
  log(`${step} ${size}: ${v}${note ? ` (${note})` : ""}`);
};
// A record written while main is checked out waits in PENDING and goes into
// RECORDS once the branch is back (b5-night.mjs, session 80: a record left
// in main's tree blocked the switch back).
const PENDING = join(OUT, "pending");
const pending = [];
/** The records this run has written into RECORDS. */
const written = new Set();
const onBranch = () => git("branch", "--show-current") === BRANCH;
const record = (step, title, parts) => {
  const name = `a5-${tagged(step)}.txt`;
  const here = onBranch();
  if (!here) {
    mkdirSync(PENDING, { recursive: true });
    pending.push(name);
  } else written.add(name);
  const file = join(here ? RECORDS : PENDING, name);
  writeFileSync(
    file,
    `${title}\n\n${parts.map(([head, body]) => `--- ${head}\n${String(body).trim()}\n`).join("\n")}`,
  );
  log(
    `record: ${file}${here ? "" : " (main checked out: into the records once the branch is back)"}`,
  );
};
/** The records written while main was checked out, into RECORDS (on the branch only). */
const flushPending = () => {
  if (!onBranch()) return;
  while (pending.length) {
    const name = pending.shift();
    copyFileSync(join(PENDING, name), join(RECORDS, name));
    rmSync(join(PENDING, name));
    written.add(name);
    log(`record: ${join(RECORDS, name)}`);
  }
};
// This run's records out of the tree before main is checked out, a record
// the branch tracks put back as committed (a changed one blocks the
// checkout: b5-night.mjs, session 80); back by flushPending.
const holdRecords = () => {
  const held = [];
  for (const name of written) {
    const file = join(RECORDS, name);
    if (!existsSync(file)) continue;
    mkdirSync(PENDING, { recursive: true });
    copyFileSync(file, join(PENDING, name));
    rmSync(file);
    if (!pending.includes(name)) pending.push(name);
    const path = relative(root, file).replaceAll("\\", "/");
    if (git("ls-files", "--", path)) git("checkout", "-q", "--", path);
    held.push(name);
  }
  if (held.length)
    log(
      `held while main is checked out (back once the branch is): ${held.join(", ")}`,
    );
};

/** The summary, a5-night.txt (into RECORDS). */
const summary = (code, extra = "") => {
  const lines = verdicts.map(
    (v) => `${v.step} ${v.size}: ${v.v}${v.note ? ` (${v.note})` : ""}`,
  );
  const took = minutes(Date.now() - T0);
  writeFileSync(
    join(RECORDS, `a5-${tagged("night")}.txt`),
    `A5's ${night}: scripts/dev/expects-night.mjs ${args.join(" ")}; from ${new Date(T0).toTimeString().slice(0, 8)} to ${stamp()}, ${took}; exit ${code}${code === 3 ? " (the gate: the machine not quiet; nothing measured after it)" : ""}.\nThe branch ${BRANCH} at ${branchHead}; the chain's log in .claude/night/${RUN}/night.log.${extra ? `\n${extra}` : ""}\n\n${lines.join("\n")}\n`,
  );
  return took;
};
/** The night's records committed on the branch (not in a trial). */
const commitRecords = (message) => {
  if (TRIAL || !onBranch()) return false;
  const rel = relative(root, RECORDS).replaceAll("\\", "/");
  git("add", "--", rel);
  const staged = git("diff", "--cached", "--name-only");
  if (!staged) return false;
  const msgFile = join(OUT, "commit-message.txt");
  writeFileSync(
    msgFile,
    `${message}\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\n`,
  );
  const r = spawnSync("git", ["commit", "-q", "-F", msgFile], {
    cwd: root,
    encoding: "utf8",
  });
  log(
    `committed on ${BRANCH}: ${r.status === 0 ? git("log", "--oneline", "-1") : `FAILED ${r.stderr}`}`,
  );
  return r.status === 0;
};
// (Full hashes: served.mjs is held to them by their abbreviation in the stamp.)
let branchHead = git("rev-parse", "HEAD");
const end = async (code) => {
  await unserve();
  if (!onBranch()) git("switch", "-q", BRANCH);
  flushPending();
  const took = summary(code);
  commitRecords(
    `Scene 4, A5: the night's records (scripts/dev/expects-night.mjs, exit ${code}; not merged)`,
  );
  log(`the chain ends: exit ${code}, ${took}; not merged`);
  process.exit(code);
};
process.on("SIGINT", () => void end(2));

// --- 0. The start.
log(
  `A5's ${TRIAL ? "trial" : "night"} for ${BRANCH} against ${MAIN}: sizes ${SIZES.map((z) => z.name).join(", ")}${ONLY.length ? `; only ${ONLY.join(", ")}` : ""}${CHECK ? ", then npm run check" : ""}${MERGE ? ", then the merge if every condition is met" : ", no merge"}`,
);
if (!onBranch()) {
  log(`not on ${BRANCH} (on ${git("branch", "--show-current")}): stop`);
  process.exit(2);
}
if (!git("rev-parse", "--verify", "-q", MAIN)) {
  log(`no branch ${MAIN}: stop`);
  process.exit(2);
}
const dirty = git("status", "--porcelain")
  .split("\n")
  .filter((l) => l && !/^\?\? (desktop\.ini|.*\/desktop\.ini)$/.test(l));
if (dirty.length) {
  log(
    `the tree is not clean (main must be checked out in it): ${dirty.join("; ")}`,
  );
  process.exit(2);
}
// Nothing of another run left, its own old ones first: a headless browser of
// an earlier check, a measurement or another chain would take the machine's
// time (session 74 found one left running for half an hour by a stopped
// chain; session 79 another session's Playwright Chromium spoiled a night).
if (process.platform === "win32") {
  const names = [
    "expects-night",
    "expects-measure",
    "expects-check",
    "expects-flags",
    "expects-steps",
    "expects-frames",
    "expects-stills-check",
    "expects-swap",
    "pass-measure",
    "card-measure",
    "fly-check",
    "fleets-bench",
    "fleets-rest",
    "look-diff",
    "look-sets",
    "review-shots",
    "labels-trace",
    "label-flicker",
    "names-check",
    "contrast.mjs",
    "glyph-",
    "index-keys",
    "index-check",
    "stills-dialogs",
    "stills-same",
    "devices.mjs",
    "b2p5-night",
    "b5-night",
    "playwright*test",
    "test-e2e",
    "next*build",
  ];
  const ps = [
    "Get-CimInstance Win32_Process | Where-Object {",
    `$_.ProcessId -ne ${process.pid} -and (`,
    "($_.Name -eq 'chrome.exe' -and $_.CommandLine -like '*ms-playwright*') -or",
    `($_.Name -eq 'node.exe' -and (${names.map((n) => `$_.CommandLine -like '*${n}*'`).join(" -or ")}))) } | ForEach-Object {`,
    "'pid ' + $_.ProcessId + ': ' + $_.CommandLine.Substring(0, [Math]::Min(100, $_.CommandLine.Length)) }",
  ].join(" ");
  const stray = (
    spawnSync("powershell", ["-NoProfile", "-Command", ps], {
      encoding: "utf8",
    }).stdout ?? ""
  ).trim();
  if (stray) {
    log(
      `another run is still going (stop it first: Stop-Process -Id <pid>): ${stray.split(/\r?\n/).join("; ")}`,
    );
    process.exit(2);
  }
}
mkdirSync(TOOLS, { recursive: true });
mkdirSync(KEPT, { recursive: true });
for (const f of [
  "served.mjs",
  "build-stamp.mjs",
  "road-scroll.mjs",
  "pass-measure.mjs",
  "pass-judge.mjs",
  "labels-trace.mjs",
  "look-diff.mjs",
  "look-sets.mjs",
  "review-shots.mjs",
])
  copyFileSync(dev(f), tool(f));
for (const port of [PORT, E2E_PORT])
  if (
    node(
      tool("served.mjs"),
      ["--free", String(port)],
      join(OUT, "free.txt"),
      {},
      1,
    ) !== 0
  ) {
    log(`port ${port} is taken: ${text(join(OUT, "free.txt")).trim()}`);
    process.exit(2);
  }
const sizeEnv = (z) => ({ BASE, W: z.w, H: z.h, S: z.s });
// The control: scene 3's pass on main's build (b5-night.mjs's; in a trial
// half the scene: over a shorter way the wheel does not carry 800 px/s and
// pass-measure.mjs refuses the pass by its own 97 % rule).
const controlEnv = {
  ...sizeEnv(LAPTOP),
  PAGE: "/",
  EXTRA: "&morning=scene",
  MODE: "scroll",
  FROM: TRIAL ? "0.30" : "-0.03",
  TO: TRIAL ? "0.80" : "0.99",
  ALLOW_NO_CELL: "1",
  GPU_WINDOW: "both",
};
/** look-diff's reference takes of scene 2 into `dir`-<kind>: the chart alone and with its text. Its worst exit code. */
const LOOK_KINDS = TRIAL ? ["text"] : ["chart", "text"];
const lookTake = (dir, file) => {
  let worst = 0;
  let out = "";
  for (const kind of LOOK_KINDS) {
    const target = `${dir}-${kind}`;
    rmSync(target, { recursive: true, force: true });
    const one = `${file}.${kind}`;
    const code = node(
      tool("look-diff.mjs"),
      [target],
      one,
      {
        BASE,
        REF: "1",
        PAGES: "road",
        // (The fleets' labels out of the frames: their states hang on the
        // real clock; the trace holds their every decision and drawing.)
        LABELS: "0",
        ...(kind === "text" ? { TEXT: "1" } : {}),
        ...(TRIAL
          ? { SIZES: "1280x720@1.5", P: "0.2,0.56,0.9" }
          : SIZES.length === 4
            ? { ALL: "1" }
            : { SIZES: SIZES.map((z) => z.name).join(",") }),
      },
      40,
    );
    out += `== ${kind}: exit ${code}\n${text(one).trim()}\n`;
    worst = Math.max(worst, code === 0 ? 0 : 2);
  }
  writeFileSync(file, out);
  return worst;
};
const MAIN_TAKES = TRIAL ? 2 : 4;
const BRANCH_TAKES = TRIAL ? 1 : 2;
// Scene 2's last stretch, whose frames are numbers, and the stray pixels a
// take may differ by and still hold (look-sets.mjs), as b5-night.mjs.
const LOOK_LAST = "0.92";
const LOOK_STRAY = "4";
// Scene 3's screens held against main's (review-shots.mjs, whole frames with
// its text): its beats outside the last stretch, and the last stretch itself
// (16.6 to 18, where the handoff to scene 4 begins and the card no longer
// rises: numbers, LAST).
const SCENE3_SCREENS = TRIAL
  ? "9.7,14,17"
  : "1,2.5,4,5.5,7,8.5,9.7,10.8,12.6,14,15.7,16.1,16.6,17,17.5,18";
const SCENE3_LAST = "16.5";
// Three seconds more at rest before each shot, on both builds: from the review
// on scene 4 is made under scene 3 and a drawing's last easing could still run
// (review-shots.mjs, EXTRA_WAIT; session 100's calibration). The takes held by
// look-sets.mjs with SET_NOISE: main's own takes differ by a level here and
// there, a different place each take, and failed the per-point rule against
// each other.
const SCENE3_WAIT = "3000";
const SCENE3_SIZES = SIZES.map((z) => z.name).join(",");
const scene3Take = (dir, file) => {
  rmSync(dir, { recursive: true, force: true });
  const code = node(
    tool("review-shots.mjs"),
    [dir],
    file,
    {
      BASE,
      SIZES: SCENE3_SIZES,
      SCREENS: SCENE3_SCREENS,
      EXTRA_WAIT: SCENE3_WAIT,
    },
    60,
  );
  return code === 0 ? 0 : 2;
};

/** Main checked out, built, served and confirmed; `jobs` run on its build; then back to the branch, whatever happened. */
const onMain = async (name, jobs) => {
  log(`checkout ${MAIN} (${name})`);
  holdRecords();
  const sw = spawnSync("git", ["checkout", "-q", MAIN], {
    cwd: root,
    encoding: "utf8",
  });
  if (sw.status !== 0) {
    log(`checkout ${MAIN} failed: ${sw.stderr}`);
    await end(2);
  }
  const mainHead = git("rev-parse", "HEAD");
  let stop = 0;
  try {
    if (build(`main-${name}`)) {
      serve();
      const line = await served(mainHead);
      if (line) stop = (await jobs(mainHead, line)) ?? 0;
      else stop = 2;
      await served(mainHead);
    } else stop = 2;
  } finally {
    await unserve();
    const back = spawnSync("git", ["switch", "-q", BRANCH], {
      cwd: root,
      encoding: "utf8",
    });
    log(`back to ${BRANCH}: ${back.status === 0 ? "switched" : back.stderr}`);
    if (back.status !== 0) process.exit(2);
    flushPending();
  }
  return stop;
};

// --- 1. Main's part.
let mainLine =
  "(main's part not run tonight: --no-control; main's data as the night kept it)";
if (CONTROL) {
  const stop = await onMain("a", async (mainHead, line) => {
    mainLine = `${MAIN} at ${mainHead}: ${line}`;
    const json = join(OUT, "control-main.json");
    const txt = join(OUT, "control-main.txt");
    rmSync(json, { force: true });
    const code = node(tool("pass-measure.mjs"), [json], txt, controlEnv, 30);
    log(`the control pass: exit ${code}`);
    const judge = join(OUT, "control-main-judge.txt");
    const gate = existsSync(json)
      ? node(tool("pass-judge.mjs"), ["gate", json], judge, {}, 2)
      : 2;
    record(
      "control-main",
      `A5's ${night}: the control pass on main's build (${MAIN} at ${mainHead}), scene 3 ${TRIAL ? "over a stretch of the review" : "whole"} at 1280x720 at 1.5, 300 and 800 px/s forward and back (scripts/dev/pass-measure.mjs, the branch's copy), held to the gate (scripts/dev/pass-judge.mjs gate: no late frame, a worker's drawing at most 16 ms a ship, in every way); served on ${PORT} by the main tree's serve: ${line}.`,
      [
        [
          "the gate",
          `${text(judge) || "(no judgement: the pass wrote nothing)"}\n\n--- pass-measure.mjs's own output\n${text(txt)}`,
        ],
      ],
    );
    verdict(
      "control-main",
      LAPTOP.name,
      gate === 0 ? 0 : gate === 1 ? 1 : 2,
      gate === 0
        ? "the machine quiet"
        : gate === 1
          ? "the machine NOT quiet"
          : "",
    );
    if (gate !== 0 && !KEEP_GOING) return gate === 1 ? 3 : 2;
    if (wanted("trace")) {
      const c = node(
        tool("labels-trace.mjs"),
        [join(KEPT, "trace-main.ndjson.gz")],
        join(KEPT, "trace-main.txt"),
        sizeEnv(LAPTOP),
        20,
      );
      log(
        `main's trace: exit ${c}; ${text(join(KEPT, "trace-main.txt")).trim()}`,
      );
    }
    if (wanted("look"))
      for (let k = 1; k <= MAIN_TAKES; k++) {
        const c = lookTake(
          join(KEPT, `look-m${k}`),
          join(KEPT, `look-m${k}.txt`),
        );
        log(`main's frames of scene 2, take ${k}: exit ${c}`);
      }
    if (wanted("scene3"))
      for (let k = 1; k <= MAIN_TAKES; k++) {
        const c = scene3Take(
          join(KEPT, `scene3-m${k}`),
          join(KEPT, `scene3-m${k}.txt`),
        );
        log(`main's frames of scene 3, take ${k}: exit ${c}`);
      }
    return 0;
  });
  if (stop) await end(stop);
}

// --- 2. The branch.
if (!build("branch")) await end(2);
serve();
let builtLine = await served(branchHead);
if (!builtLine) await end(2);
const buildId = () => builtLine.match(/serves build (\S+),/)?.[1] ?? "?";
const header = (what) =>
  `A5's ${night}: ${what}; on the production build ${buildId()} of ${branchHead} (${builtLine.match(/\(source [^)]+\)/)?.[0] ?? ""}), served on ${PORT} by the main tree's serve, served.mjs OK before every run (the chain's log: .claude/night/${RUN}/night.log); ${new Date().toISOString().slice(0, 10)}.`;

/**
 * Runs a command without blocking the chain (the untimed frame checks, two
 * sizes at once), its output into `file`; its exit code (null: killed for
 * the time).
 */
const runAsync = (cmd, argv, file, env = {}, limitMin = 60) =>
  new Promise((resolveRun) => {
    const child = spawn(cmd, argv, {
      cwd: root,
      env: { ...process.env, ...env },
      stdio: ["ignore", "pipe", "pipe"],
    });
    const out = [];
    const err = [];
    child.stdout.on("data", (d) => out.push(d));
    child.stderr.on("data", (d) => err.push(d));
    let killed = false;
    let done = false;
    const timer = setTimeout(() => {
      killed = true;
      child.kill();
    }, limitMin * 60_000);
    const finish = (status, error = "") => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      const so = Buffer.concat(out).toString("utf8");
      const se = Buffer.concat(err).toString("utf8");
      writeFileSync(
        file,
        `${so}${se ? `\n--- stderr\n${se}` : ""}${error ? `\n--- error\n${error}\n` : ""}${killed ? `\n--- killed: past its ${limitMin} min\n` : ""}`,
      );
      resolveRun(killed ? null : status);
    };
    child.on("error", (e) => finish(null, e.message));
    child.on("close", (status) => finish(status));
  });

/**
 * A step of several runs at several sizes: `runs(z)` gives each run as
 * [label, script (in scripts/dev), argv, env, limit in minutes]. A run's
 * failure by its numbers at 2560x1440 or 3440x1440 is a number there, not
 * the step's, where `numbersThere` says so (the timed steps). `parallel`:
 * how many sizes at once (each size's runs one after another); 1 for every
 * timed step, 2 for the untimed frame checks, whose numbers another
 * Chromium beside them does not change. Each size's verdict is its worst
 * run's; the record has every run's output, in the sizes' order.
 */
const stepOf = async (
  step,
  what,
  sizes,
  runs,
  { numbersThere = false, parallel = 1 } = {},
) => {
  if (!wanted(step)) return;
  const bySize = new Map();
  const one = async (z) => {
    const parts = [];
    let worst = 0;
    const notes = [];
    const t = Date.now();
    const numbers = numbersThere && z.numbers;
    for (const [label, script, argv, env, limit] of runs(z)) {
      const file = join(OUT, `${step}-${z.w}x${z.h}-${label}.txt`);
      if (!(await served(branchHead))) {
        worst = 2;
        parts.push([`${z.name}, ${label}`, "not run: served.mjs not OK"]);
        continue;
      }
      const t1 = Date.now();
      const runEnv = {
        ...sizeEnv(z),
        ...(numbers ? { NUMBERS: "1" } : {}),
        ...env,
      };
      const code =
        parallel > 1
          ? await runAsync(
              process.execPath,
              [dev(script), ...argv],
              file,
              runEnv,
              limit ?? 30,
            )
          : node(dev(script), argv, file, runEnv, limit ?? 30);
      const out = text(file);
      const mine = judged(code, out);
      parts.push([
        `${z.name}, ${label}: exit ${code}, ${minutes(Date.now() - t1)}${numbers && mine === 1 ? " (a number at this size, not a condition)" : ""}`,
        out || "(no output)",
      ]);
      if (numbers && mine === 1) notes.push(`${label}: its numbers not met`);
      else worst = Math.max(worst, mine);
      if (mine !== 0 && !numbers) notes.push(`${label}: exit ${code}`);
      // The timed tools' last line says whether the numbers would have met
      // the conditions; kept in the verdict at the larger sizes.
      const last = (
        out.match(/^(card-measure \S+|expects-measure \S+ \S+): .*$/gm) ?? []
      ).pop();
      if (numbers && last) notes.push(`numbers: ${last}`);
    }
    bySize.set(z.name, { parts, worst, notes, took: Date.now() - t });
  };
  const queue = [...sizes];
  if (parallel > 1)
    log(`${step}: ${Math.min(parallel, queue.length)} sizes at once`);
  await Promise.all(
    Array.from({ length: Math.min(parallel, queue.length) }, async () => {
      while (queue.length) await one(queue.shift());
    }),
  );
  const parts = [];
  for (const z of sizes) {
    const r = bySize.get(z.name);
    parts.push(...r.parts);
    verdict(
      step,
      z.name,
      r.worst,
      `${minutes(r.took)}${r.notes.length ? `; ${r.notes.join("; ")}` : ""}`,
    );
  }
  await served(branchHead);
  record(step, header(what), parts);
};
/** The untimed frame checks: two sizes at once (see `stepOf`). */
const FRAME_CHECKS = { parallel: 2 };

// --- 3. The timed steps.
const PASS_TRIAL = { FROM: "12", TO: "23.95", SPEEDS: "800" };
await stepOf(
  "pass",
  `a reader's scroll through scene 4 ${TRIAL ? "from screen 12 to its end at 800 px/s" : "whole (screens 0.1 to 23.95), 300 and 800 px/s"}, forward and back (scripts/dev/expects-measure.mjs pass: the wheel through Lenis by the clock; the page's frames recorded from before its scripts run; held in every way: no frame over 25 ms, no long task, the frame's GPU p95 (scene 4's context and the chart's, the "draw" window) at most 11 ms, the scene's own draw on the main thread p95 at most 5 ms; a way counts only if the wheel carried 97 % of it by its last turn and the GPU's timer answered for nine frames in ten); conditions at 1280x720 at 1.5 and 1920x1080, numbers at 2560x1440 and 3440x1440 (the brief's <performance>)`,
  SIZES,
  (z) => [
    [
      "pass",
      "expects-measure.mjs",
      ["pass", join(OUT, `pass-${z.w}x${z.h}.json`)],
      TRIAL ? PASS_TRIAL : {},
      40,
    ],
  ],
  { numbersThere: true },
);
await stepOf(
  "rest",
  `the page at rest at scene 4's places (scripts/dev/expects-measure.mjs rest: ${TRIAL ? "screens 14.2, 21.7 and 24, one sweep" : "screens 1.2, 2.4, 4, 6.5, 9.3, 10.6, 12.5, 14.2, 15.6, 17.4, 19.2, 20.9, 21.7, 22.6, 23.5 and 24, three sweeps"} of 90 frames each, the idle clock running; each place held by its best sweep: the main thread's p95 at most 8 ms (the brief's holds), no frame over 25 ms, no long task, the GPU's p95 at most 11 ms and the scene's CPU p95 at most 5 ms); conditions at 1280x720 at 1.5 and 1920x1080, numbers at the larger sizes`,
  SIZES,
  (z) => [
    [
      "rest",
      "expects-measure.mjs",
      ["rest", join(OUT, `rest-${z.w}x${z.h}.json`)],
      TRIAL ? { PLACES: "14.2,21.7,24", SWEEPS: "1" } : {},
      40,
    ],
  ],
  { numbersThere: true },
);
await stepOf(
  "index",
  "before publication: scene 3's index of the ships, timed (scripts/dev/card-measure.mjs MODE=index, as b5-night.mjs: its leaf opened by a click on the running head at screens 10.8, 14.2 and 12.6 and closed by Close, by Escape and by a click on the sea; the flights from the index to the Neptuno, the Africa and the Mont-Blanc and back; no late frame over 25 ms and no long task; with the leaf open and at rest the chart's GPU p95 at most 11 ms and CPU p95 at most 5, the page's main thread p95 under 8 ms, the best of three sweeps); numbers at 2560x1440 and 3440x1440",
  SIZES,
  (z) => [
    [
      "index",
      "card-measure.mjs",
      [join(OUT, `index-${z.w}x${z.h}.json`)],
      {
        MODE: "index",
        ...(TRIAL
          ? { INDEX_AT: "10.8", INDEX_FLIES: "10.8:neptuno", SWEEPS: "1" }
          : {}),
      },
      40,
    ],
  ],
  { numbersThere: true },
);
// Scene 2's budget at Boulogne, before publication (session 83's: it failed
// on the branch and on main alike with the owner's Chrome open; to be run
// whole on a quiet machine, the owner's order of 1 December 2026).
if (wanted("boulogne")) {
  await unserve();
  const file = join(OUT, "boulogne.txt");
  const t = Date.now();
  const code = run(
    process.execPath,
    [
      PLAYWRIGHT,
      "test",
      "--project=road-frames",
      "--no-deps",
      "-g",
      "Boulogne's interlude",
      `--output=${join("test-results", "a5-boulogne")}`,
    ],
    file,
    {
      TRAFALGAR_E2E_PORT: String(E2E_PORT),
      PLAYWRIGHT_HTML_OUTPUT_DIR: join("playwright-report", "a5-boulogne"),
    },
    20,
  );
  const out = text(file);
  const passed = Number(out.match(/(\d+) passed/)?.[1] ?? 0);
  const mine =
    code === 0 && passed >= 2 ? 0 : code === 0 ? 2 : judged(code, out);
  record(
    "boulogne",
    `A5's ${night}: before publication, scene 2's frame budget through Boulogne's interlude (tests/e2e/chart-frames.spec.ts, "scene 2's frame budget through Boulogne's interlude": "draws the dive, the hold and the rise well inside a 60 fps frame", the main thread at the hold under 8 ms, and "scrolls through the interlude and back with the wheel, no long tasks"), the project road-frames alone on the GPU (--no-deps), Playwright's own server on ${E2E_PORT} serving out/, the production build of ${branchHead}; exit ${code}, ${minutes(Date.now() - t)}.`,
    [
      [
        "its lines",
        (out.match(/^.*(passed|failed|skipped|flaky|✓|✘|Error|ms).*$/gm) ?? [])
          .slice(-60)
          .join("\n") || out.slice(-4000),
      ],
    ],
  );
  verdict(
    "boulogne",
    LAPTOP.name,
    mine,
    `${minutes(Date.now() - t)}; ${passed} passed`,
  );
  serve();
  builtLine = (await served(branchHead)) ?? builtLine;
}

// --- 4. Scene 2 and scene 3 unchanged, the join.
if (wanted("trace")) {
  const mine = join(OUT, "trace-branch.ndjson.gz");
  const main = join(KEPT, "trace-main.ndjson.gz");
  let code = 2;
  let body = "";
  if (!existsSync(main))
    body = "main's trace is wanting (its part of the night did not write it)";
  else if (await served(branchHead)) {
    rmSync(mine, { force: true });
    const made = node(
      dev("labels-trace.mjs"),
      [mine],
      join(OUT, "trace-branch.txt"),
      sizeEnv(LAPTOP),
      20,
    );
    body = `main: ${text(join(KEPT, "trace-main.txt")).trim()}\nthe branch (exit ${made}): ${text(join(OUT, "trace-branch.txt")).trim()}\n`;
    if (made === 0 && existsSync(mine)) {
      const cmp = node(
        dev("labels-trace.mjs"),
        ["--compare", main, mine],
        join(OUT, "trace-compare.txt"),
        { ONLY: "road" },
        10,
      );
      body += `\n--- labels-trace.mjs --compare (ONLY=road), exit ${cmp}\n${text(join(OUT, "trace-compare.txt"))}`;
      code = cmp === 0 ? 0 : cmp === 1 ? 1 : 2;
    }
  } else body = "not run: served.mjs not OK";
  record(
    "trace",
    header(
      `scene 2 unchanged: every decision of the label engine over the whole of scene 2, frame by frame on a held clock, against main's (scripts/dev/labels-trace.mjs at 1280x720 at 1.5; code shared with scene 2 changed on the branch: scenes/handoff.ts, the scene's tail): 0 frames differ. ${mainLine}`,
    ),
    [["main against the branch", body]],
  );
  verdict(
    "trace",
    LAPTOP.name,
    code,
    (text(join(OUT, "trace-compare.txt")).match(/^\d+ frames.*$/m) ?? [""])[0],
  );
}
/** Takes of the branch against main's kept ones, by look-sets.mjs; [worst, parts]. */
const holdSets = (kinds, takeOf, mainDir, env, describe) => {
  const parts = [];
  let worst = 0;
  for (const kind of kinds) {
    const mains = [];
    for (let k = 1; k <= MAIN_TAKES; k++)
      if (existsSync(mainDir(k, kind))) mains.push(mainDir(k, kind));
    const mine = takeOf(kind);
    const file = join(OUT, `sets-${kind}.txt`);
    let code = 2;
    if (mains.length >= 2 && mine.length) {
      code = node(
        dev("look-sets.mjs"),
        [mains.join(","), mine.join(",")],
        file,
        env,
        30,
      );
      code = code === 0 ? 0 : code === 1 ? 1 : 2;
    } else
      writeFileSync(
        file,
        `not compared: ${mains.length} takes of main's (two at the least), ${mine.length} of the branch's`,
      );
    worst = Math.max(worst, code);
    parts.push([
      `${describe(kind)}: ${mains.length} takes of main's, ${mine.length} of the branch's; look-sets.mjs exit ${code}`,
      text(file),
    ]);
  }
  return [worst, parts];
};
if (wanted("look")) {
  let worst = 0;
  const takes = [];
  if (await served(branchHead))
    for (let k = 1; k <= BRANCH_TAKES; k++) {
      const c = lookTake(join(OUT, `look-b${k}`), join(OUT, `look-b${k}.txt`));
      log(`the branch's frames of scene 2, take ${k}: exit ${c}`);
      if (c === 0) takes.push(k);
      else worst = 2;
    }
  else worst = 2;
  const [w, parts] = holdSets(
    LOOK_KINDS,
    (kind) => takes.map((k) => join(OUT, `look-b${k}-${kind}`)),
    (k, kind) => join(KEPT, `look-m${k}-${kind}`),
    { LAST: LOOK_LAST, STRAY_PX: LOOK_STRAY },
    (kind) =>
      kind === "text" ? "scene 2 with its text (TEXT=1)" : "the chart alone",
  );
  worst = Math.max(worst, w);
  record(
    "look",
    header(
      `scene 2's frames against main's (scripts/dev/look-diff.mjs REF=1 takes by the branch's tool on both builds, scene 2 at p 0 to 1 ${TRIAL ? "at three points at 1280x720" : SIZES.length === 4 ? "every 0.02 at 1280x720 at 1.5 and every 0.1 at the other three sizes" : `at ${SIZES.map((z) => z.name).join(", ")}`}; ${MAIN_TAKES} takes of main's build, ${BRANCH_TAKES} of the branch's; the fleets' labels out of the frames, LABELS=0, the trace holding their every decision; scripts/dev/look-sets.mjs: a point holds if each branch take is a take of main's to the pixel, or within main's own spread, in pixels and inside the box of main's own differences, or differs from its nearest main take in at most ${LOOK_STRAY} stray pixels in all, listed; the points of scene 2's last stretch, p over ${LOOK_LAST}, are numbers: the merge condition's "within the measured noise"). ${mainLine}`,
    ),
    parts,
  );
  verdict(
    "look",
    SIZES.length === 4 ? "the four sizes" : SIZES.map((z) => z.name).join(","),
    worst,
    parts
      .map(([, body]) => (body.match(/^\d+ points held .*$/m) ?? [""])[0])
      .filter(Boolean)
      .join("; "),
  );
}
if (wanted("scene3")) {
  let worst = 0;
  const takes = [];
  if (await served(branchHead))
    for (let k = 1; k <= BRANCH_TAKES; k++) {
      const c = scene3Take(
        join(OUT, `scene3-b${k}`),
        join(OUT, `scene3-b${k}.txt`),
      );
      log(`the branch's frames of scene 3, take ${k}: exit ${c}`);
      if (c === 0) takes.push(k);
      else worst = 2;
    }
  else worst = 2;
  const [w, parts] = holdSets(
    ["fleets"],
    () => takes.map((k) => join(OUT, `scene3-b${k}`)),
    (k) => join(KEPT, `scene3-m${k}`),
    {
      PREFIX: "fleets",
      LAST: SCENE3_LAST,
      STRAY_PX: LOOK_STRAY,
      SET_NOISE: "1",
    },
    () => "scene 3 with its text",
  );
  worst = Math.max(worst, w);
  record(
    "scene3",
    header(
      `scene 3 unchanged outside its last stretch: its whole frames, the chart and every word over it, at rest at screens ${SCENE3_SCREENS} (scripts/dev/review-shots.mjs by the branch's tool on both builds, at ${SCENE3_SIZES}; ${MAIN_TAKES} takes of main's build, ${BRANCH_TAKES} of the branch's); each shot ${SCENE3_WAIT} ms longer at rest on both builds (EXTRA_WAIT: a drawing's last easing while scene 4 is made under the review); scripts/dev/look-sets.mjs PREFIX=fleets SET_NOISE=1: a point holds if each branch take is a take of main's to the pixel, within main's own spread at the point, ${LOOK_STRAY} stray pixels off its nearest, or within the largest difference between two of main's own takes anywhere in the set (pixels and levels); the screens past ${SCENE3_LAST} are scene 3's last stretch, where the handoff to scene 4 begins and the closing card no longer rises under its last frame: numbers, by the merge condition's "outside its last stretch". ${mainLine}`,
    ),
    parts,
  );
  verdict(
    "scene3",
    SCENE3_SIZES,
    worst,
    parts
      .map(([, body]) => (body.match(/^\d+ points held .*$/m) ?? [""])[0])
      .filter(Boolean)
      .join("; "),
  );
}
await stepOf(
  "join",
  "the join of scenes 3 and 4 by the page's frames (scripts/dev/expects-check.mjs join: scene 3's last frame at rest against scene 4's first frames a whole device pixel, two, twenty and forty CSS px of scroll on, and back: 0 pixels of the page differ)",
  SIZES,
  (z) => [
    ["join", "expects-check.mjs", ["join", join(OUT, `join-${z.w}`)], {}, 20],
  ],
);

// --- 5. Scene 4 at the four sizes.
if (wanted("ships")) {
  const file = join(OUT, "ships.txt");
  const t = Date.now();
  const code = run(
    process.execPath,
    [
      "--disable-warning=MODULE_TYPELESS_PACKAGE_JSON",
      "--test",
      "tests/unit/expects-scene.test.ts",
    ],
    file,
    {},
    20,
  );
  const out = text(file);
  record(
    "ships",
    `A5's ${night}: no ship on another in scene 4 (tests/unit/expects-scene.test.ts, node --test, on the branch at ${branchHead}): every two hulls apart through the scene, by the stage's own placing in the world, second by second through the broadside's pass; no size of the frame changes it, so it holds at the four sizes; exit ${code}, ${minutes(Date.now() - t)}.`,
    [
      [
        "its lines",
        (
          out.match(
            /^.*(✔|✖|# (tests|pass|fail)|not ok|ok \d|ships|hull).*$/gm,
          ) ?? []
        )
          .slice(-80)
          .join("\n") || out.slice(-4000),
      ],
    ],
  );
  verdict("ships", "the world", judged(code, out), minutes(Date.now() - t));
}
await stepOf(
  "steps",
  `no jerk of a ship or of the frame in scene 4, by frames (scripts/dev/expects-steps.mjs: each step's change of the frame against its neighbours', a step that stands out kept for the eye; each ship's box, a step of her place or size far above the steps on either side and over a pixel and a half is a jerk; exit 1 on a jerk or a page error), ${TRIAL ? "screens 20.5 to 21.5 by 0.02" : "screens 1.6 to 24 by 0.02 at every size"}; the smoke's and the far drawings' steps are among the frame's changes, listed as standing out where they do`,
  SIZES,
  (z) => [
    [
      "steps",
      "expects-steps.mjs",
      [
        join(OUT, `steps-${z.w}`),
        ...(TRIAL ? ["20.5", "21.5", "0.02"] : ["1.6", "24", "0.02"]),
      ],
      {},
      TRIAL ? 20 : 150,
    ],
  ],
  FRAME_CHECKS,
);
await stepOf(
  "flags",
  `no blink of a signal flag (scripts/dev/expects-flags.mjs as it is: its thresholds, runs 0.25 and stands 0.2 screens, and its check "every flag whole in the frame in beat 1"; ${TRIAL ? "screens 3.0 to 5.0 by 0.01" : "screens 3.0 to 11.6, by 0.005 at 1280x720 and 0.01 at the others"}, forward, back and in leaps: 0 blinks, no flag hidden while it flies in beat 1, none not whole in the frame in beat 1, one position one frame, no run or stand shorter than its threshold, no page error)`,
  SIZES,
  (z) => [
    [
      "flags",
      "expects-flags.mjs",
      [
        join(OUT, `flags-${z.w}`),
        ...(TRIAL
          ? ["3.0", "5.0", "0.01"]
          : ["3.0", "11.6", z.w === "1280" ? "0.005" : "0.01"]),
      ],
      {},
      TRIAL ? 30 : 180,
    ],
  ],
  FRAME_CHECKS,
);
const textScreens = () => {
  const out = [];
  for (let k = 0; k <= 240; k++) out.push((k / 10).toFixed(1));
  return TRIAL ? ["19.8", "20.8", "21.7", "22.8", "24.0"] : out;
};
await stepOf(
  "text",
  `scene 4's text against its ships and its contrast (scripts/dev/expects-check.mjs text: ${TRIAL ? "five screens of beat 7" : "every 0.1 of the scene, 0 to 24"}; every readable text's line boxes, the chapter marker, the date line and the captions, and scene 3's marker in the join, against every ship's silhouette as the frame draws her: none on a ship; each text's contrast as contrast.mjs measures, the background's 95th percentile under it: 0 rows under 4.5:1)`,
  SIZES,
  (z) => [
    [
      "text",
      "expects-check.mjs",
      ["text", join(OUT, `text-${z.w}`), ...textScreens()],
      {},
      TRIAL ? 20 : 90,
    ],
  ],
  FRAME_CHECKS,
);
await stepOf(
  "fit",
  "scene 4's captions as the browser breaks them (scripts/dev/expects-check.mjs fit: each at most four lines, none below the card's field of four lines, none beyond its right edge; the card within the frame)",
  SIZES,
  (z) => [
    ["fit", "expects-check.mjs", ["fit", join(OUT, `fit-${z.w}`)], {}, 10],
  ],
);

// --- 6. The contrast in the stills' modes; scene 3's before publication.
await stepOf(
  "stills-contrast",
  `the contrast where scene 4 is its stills (scripts/dev/expects-stills-check.mjs: crossfade, without WebGL, scene 4 over its stills by its scroll ${TRIAL ? "at 17.4 and 21.74" : "every 0.1"}, its chapter marker, date line and caption and scene 3's marker in the join; stacked, with reduced motion, its stills stacked with their captions): 0 rows under 4.5:1, every still loaded`,
  SIZES,
  (z) => [
    [
      "crossfade",
      "expects-stills-check.mjs",
      [
        "crossfade",
        join(OUT, `stills-crossfade-${z.w}`),
        ...(TRIAL ? ["17.4", "21.74"] : []),
      ],
      {},
      TRIAL ? 15 : 60,
    ],
    [
      "stacked",
      "expects-stills-check.mjs",
      ["stacked", join(OUT, `stills-stacked-${z.w}`)],
      {},
      20,
    ],
  ],
  FRAME_CHECKS,
);
await stepOf(
  "contrast",
  "before publication: the contrast of every readable text with the chart (scripts/dev/contrast.mjs, b5-night.mjs's step: 0 rows under 4.5:1): scene 2 (its own points and Boulogne's interlude); scene 3 (every 0.25 screen, the review every 0.1 with the ships' names, the scene's end every 0.01); with a card open (the Victory from 11.2, the Santísima Trinidad from 14.6, the Aigle from 14.3, the Intrépide from 9.5); with the index open (9.7, 10.8, 12.6, 14, 15.7)",
  SIZES,
  (z) => {
    const j = (name) => ({ JSON: join(OUT, `contrast-${name}-${z.w}.json`) });
    return TRIAL
      ? [
          [
            "scene-2",
            "contrast.mjs",
            ["0.3", "0.34", "0.02"],
            j("scene-2"),
            20,
          ],
          [
            "scene-3",
            "contrast.mjs",
            ["8.8", "10.8", "14.2"],
            { SCENE: "fleets", ...j("scene-3") },
            20,
          ],
          [
            "card-victory",
            "contrast.mjs",
            ["11.2"],
            { SCENE: "fleets", CARD: "victory", ...j("card-victory") },
            20,
          ],
          [
            "index",
            "contrast.mjs",
            ["10.8"],
            { SCENE: "fleets", INDEX: "1", ...j("index") },
            20,
          ],
        ]
      : [
          ["scene-2", "contrast.mjs", [], j("scene-2"), 40],
          [
            "scene-3",
            "contrast.mjs",
            [
              "0.1..9.35:0.25",
              "9.4..16.4:0.1",
              "16.5..18:0.25",
              "17.95..18:0.01",
            ],
            { SCENE: "fleets", ...j("scene-3") },
            60,
          ],
          ...[
            ["victory", "11.2"],
            ["santisima-trinidad", "14.6"],
            ["aigle", "14.3"],
            ["intrepide", "9.5"],
          ].map(([id, at]) => [
            `card-${id}`,
            "contrast.mjs",
            [at],
            { SCENE: "fleets", CARD: id, ...j(`card-${id}`) },
            20,
          ]),
          [
            "index",
            "contrast.mjs",
            ["9.7", "10.8", "12.6", "14", "15.7"],
            { SCENE: "fleets", INDEX: "1", ...j("index") },
            30,
          ],
        ];
  },
  FRAME_CHECKS,
);
await stepOf(
  "contrast-stills",
  "before publication: the contrast where scene 3 is its stills (scripts/dev/contrast.mjs SCENE=fleets, b5-night.mjs's step: NOWEBGL=1 over the whole scene, with the index's leaf open and with a card open; REDUCED=1 the reduced-motion page, with the index and with a card): 0 rows under 4.5:1",
  SIZES,
  (z) => {
    const j = (name) => ({ JSON: join(OUT, `contrast-${name}-${z.w}.json`) });
    const F = { SCENE: "fleets" };
    return TRIAL
      ? [
          [
            "nowebgl",
            "contrast.mjs",
            ["10.8", "14.2"],
            { ...F, NOWEBGL: "1", ...j("nowebgl") },
            20,
          ],
          [
            "reduced-card",
            "contrast.mjs",
            ["trinidad"],
            {
              ...F,
              REDUCED: "1",
              CARD: "santisima-trinidad",
              ...j("reduced-card"),
            },
            20,
          ],
        ]
      : [
          [
            "nowebgl",
            "contrast.mjs",
            [],
            { ...F, NOWEBGL: "1", ...j("nowebgl") },
            40,
          ],
          [
            "nowebgl-index",
            "contrast.mjs",
            ["10.8", "14.2"],
            { ...F, NOWEBGL: "1", INDEX: "1", ...j("nowebgl-index") },
            20,
          ],
          [
            "nowebgl-card",
            "contrast.mjs",
            ["11", "15.8"],
            { ...F, NOWEBGL: "1", CARD: "victory", ...j("nowebgl-card") },
            20,
          ],
          [
            "reduced",
            "contrast.mjs",
            [],
            { ...F, REDUCED: "1", ...j("reduced") },
            20,
          ],
          [
            "reduced-index",
            "contrast.mjs",
            ["british", "allied"],
            { ...F, REDUCED: "1", INDEX: "1", ...j("reduced-index") },
            20,
          ],
          [
            "reduced-card",
            "contrast.mjs",
            ["trinidad"],
            {
              ...F,
              REDUCED: "1",
              CARD: "santisima-trinidad",
              ...j("reduced-card"),
            },
            20,
          ],
        ];
  },
  FRAME_CHECKS,
);
// (The phones' list and first screen: nine fallback devices, as b5-night.mjs.)
const PHONES = TRIAL
  ? ["390x844@3"]
  : [
      "390x844@3",
      "844x390@3",
      "360x640@2",
      "412x915@2.625",
      "820x1180@2",
      "1180x820@2",
      "1024x1366@2",
      "1366x1024@2",
      "1366x768@1.5",
    ];
if (wanted("contrast-stills")) {
  const parts = [];
  let worst = 0;
  for (const p of PHONES) {
    const [, w, h, s] = p.match(/^(\d+)x(\d+)@([\d.]+)$/);
    const file = join(OUT, `contrast-phone-${w}x${h}.txt`);
    const code = (await served(branchHead))
      ? node(
          dev("contrast.mjs"),
          [],
          file,
          {
            BASE,
            PHONE: "1",
            W: w,
            H: h,
            S: s,
            JSON: join(OUT, `contrast-phone-${w}x${h}.json`),
          },
          20,
        )
      : 2;
    const out = text(file);
    worst = Math.max(worst, judged(code, out));
    parts.push([`${p}: exit ${code}`, out]);
  }
  record(
    "contrast-phones",
    header(
      "before publication: the contrast on the phones (scripts/dev/contrast.mjs PHONE=1 at the nine fallback sizes: the first screen's four lines, the list a screen at a time, a card unfolded by a tap): 0 rows under 4.5:1",
    ),
    parts,
  );
  verdict("contrast-phones", `${PHONES.length} sizes`, worst);
}

// --- 7. The stills by the owner's command.
if (wanted("stills")) {
  await unserve();
  const file = join(OUT, "stills-command.txt");
  const t = Date.now();
  const code = run(
    process.execPath,
    [
      PLAYWRIGHT,
      "test",
      "--project=stills",
      "-g",
      "one still per beat",
      `--output=${join("test-results", "a5-stills")}`,
    ],
    file,
    {
      TRAFALGAR_E2E_PORT: String(E2E_PORT),
      PLAYWRIGHT_HTML_OUTPUT_DIR: join("playwright-report", "a5-stills"),
    },
    30,
  );
  const status = git("status", "--short", "public/stills");
  const same = (dir, files, name) => {
    const f = join(OUT, `stills-same-${name}.txt`);
    const c = node(
      dev("stills-same.mjs"),
      ["--dir", dir, "--files", files],
      f,
      {},
      5,
    );
    return [c, text(f)];
  };
  const [steady, steadyOut] = same(
    "public/stills/scene-02",
    "boulogne,chase,finisterre,cadiz",
    "2",
  );
  const [, unsteadyOut] = same(
    "public/stills/scene-02",
    "transition,night",
    "2u",
  );
  const [, s3Out] = same(
    "public/stills/scene-03",
    "dawn,columns,wear,plan,british,victory,allied,trinidad,approach",
    "3",
  );
  const [s4, s4Out] = same(
    "public/stills/scene-04",
    "expects,firstGun,sovereign,underFire,stern,broadside",
    "4",
  );
  // What the command wrote is restored: the committed stills stand.
  spawnSync(
    "git",
    [
      "checkout",
      "--",
      "public/stills/scene-02",
      "public/stills/scene-03",
      "public/stills/scene-04",
    ],
    { cwd: root },
  );
  const after = git("status", "--short", "public/stills");
  const takes = (text(file).match(/the two takes differ in \d+ pixels/g) ?? [])
    .length;
  const unequal = (
    text(file).match(/the two takes differ in [1-9]\d* pixels/g) ?? []
  ).length;
  const mine =
    code === 0 && steady === 0 && after === "" && takes >= 15
      ? 0
      : code === 0 && takes < 15
        ? 2
        : BROKE.test(text(file)) || code === null
          ? 2
          : 1;
  record(
    "stills",
    `A5's ${night}: the stills by the owner's command, "one still per beat" of the stills project (node_modules/@playwright/test/cli.js test --project=stills -g "one still per beat", the same as npx playwright test; Playwright's own server on ${E2E_PORT} serving out/, the production build of ${branchHead}); exit ${code}, ${minutes(Date.now() - t)}. Held: the command passes (each of scene 3's nine stills and scene 4's six taken twice, the test holding the takes); scene 2's four steady stills come out as committed, to the pixel; what it wrote restored (git checkout), the committed stills untouched after. Numbers: scene 2's transition and night (never as committed: B3 part 1's finding), scene 3's nine and scene 4's six against the committed (the GPU's last level from run to run). ${takes} pairs of takes, ${unequal} of them not the same.`,
    [
      [
        "the command's lines",
        (
          text(file).match(/^.*(passed|failed|differ in|✓|✘|Error).*$/gm) ?? []
        ).join("\n") || text(file).slice(-3000),
      ],
      [
        "what it wrote (git status --short public/stills)",
        status || "(nothing differs from the committed files)",
      ],
      [
        `scene 2's four steady stills against the committed (stills-same.mjs, exit ${steady})`,
        steadyOut,
      ],
      ["scene 2's transition and night (numbers)", unsteadyOut],
      ["scene 3's nine against the committed (numbers)", s3Out],
      [
        `scene 4's six against the committed (numbers; stills-same.mjs exit ${s4})`,
        s4Out,
      ],
      [
        "after the restore (git status --short public/stills)",
        after || "(clean)",
      ],
    ],
  );
  verdict(
    "stills",
    "1920x1080@1",
    mine,
    `${minutes(Date.now() - t)}; ${takes} pairs of takes; scene 4's six ${s4 === 0 ? "as committed" : "not all as committed (numbers)"}`,
  );
  serve();
  builtLine = (await served(branchHead)) ?? builtLine;
}

// --- 8. npm run check whole, `road` alone in it.
if (CHECK) {
  await unserve();
  const file = join(OUT, "check.txt");
  const t = Date.now();
  const code = run("npm", ["run", "check"], file, { E2E_ALONE: "road" }, 150);
  const all = text(file);
  const lines = all
    .split("\n")
    .filter((l) =>
      /passed|failed|flaky|skipped|^== |exit|Checked|tests? \d|ℹ (tests|pass|fail)|error/i.test(
        l,
      ),
    )
    .slice(-90)
    .join("\n");
  record(
    "check",
    `A5's night: npm run check whole (the lint, the type check, the unit tests, the lettering, the notices, the end-to-end tests on the labs build and on the production build, scene 1's regression among them), on the branch at ${branchHead}, with E2E_ALONE=road (scripts/dev/test-e2e.mjs: the project road taken out of the site's step and run right after it by itself, nothing beside it: the owner's order of 7 December 2026); exit ${code}, ${minutes(Date.now() - t)}. Its full output: .claude/night/${RUN}/check.txt.`,
    [["its lines of results", lines || all.slice(-4000)]],
  );
  verdict(
    "check",
    "-",
    code === 0 ? 0 : code === null ? 2 : 1,
    `${minutes(Date.now() - t)}; ${(all.match(/^ {2}site-road-alone: \S+/m) ?? ["road alone: ?"])[0].trim()}`,
  );
}

// --- 9. The verdict, and the merge.
const worst = verdicts.reduce((m, v) => Math.max(m, v.code), 0);
const code = worst === 0 ? 0 : worst === 1 ? 1 : 2;
if (code !== 0 || !MERGE) await end(code);
// Every condition met: the brief's status, the records, then the true merge.
await unserve();
flushPending();
const brief = join(root, "docs", "scene-04-brief.md");
const today = new Date().toISOString().slice(0, 10);
{
  let b = readFileSync(brief, "utf8");
  const before = b;
  b = b.replace(
    /^Status: \*\*.*\*\*$/m,
    "Status: **Stage A — complete, awaiting owner review**",
  );
  // The log's last line, then this night's.
  const logAt = b.indexOf("\nLog:\n");
  const next = b.indexOf("\n## ", logAt + 1);
  if (logAt < 0 || next < 0 || b === before) {
    log("the brief's status or log not found: no merge");
    await end(2);
  }
  const entry = `- ${today} — A5, the night: \`scripts/dev/expects-night.mjs --branch=${BRANCH}\` met every condition of the merge (its records: \`docs/research/scene-04/measurements/a5-*.txt\`, the summary \`a5-night.txt\`); \`${BRANCH}\` merged into \`${MAIN}\` by a true merge. Status: "Stage A — complete, awaiting owner review".`;
  const head = b.slice(0, next).replace(/\s+$/, "");
  b = `${head}\n${entry}\n${b.slice(next)}`;
  writeFileSync(brief, b);
}
summary(0, "Every condition met: the merge follows (its commit in the log).");
git("add", "--", relative(root, brief).replaceAll("\\", "/"));
if (
  !commitRecords(
    `Scene 4, A5: the night's records; every condition of the merge met (scripts/dev/expects-night.mjs); the brief's status "Stage A — complete, awaiting owner review"`,
  )
) {
  log("the records and the status could not be committed: no merge");
  await end(2);
}
branchHead = git("rev-parse", "HEAD");
const sw = spawnSync("git", ["checkout", "-q", MAIN], {
  cwd: root,
  encoding: "utf8",
});
if (sw.status !== 0) {
  log(`checkout ${MAIN} for the merge failed: ${sw.stderr}`);
  await end(2);
}
const msgFile = join(OUT, "merge-message.txt");
writeFileSync(
  msgFile,
  `Merge ${BRANCH} into ${MAIN}: scene 4, stage A (the night's chain met every condition of the merge)\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\n`,
);
const merged = spawnSync("git", ["merge", "--no-ff", "-F", msgFile, BRANCH], {
  cwd: root,
  encoding: "utf8",
});
if (merged.status !== 0) {
  log(`the merge failed: ${merged.stdout} ${merged.stderr}`);
  spawnSync("git", ["merge", "--abort"], { cwd: root });
  git("switch", "-q", BRANCH);
  log(`the merge aborted; back on ${BRANCH}`);
  process.exit(2);
}
const sameTree =
  spawnSync("git", ["diff", "--quiet", BRANCH, "HEAD"], { cwd: root })
    .status === 0;
const mergeHead = git("log", "--oneline", "-1");
log(
  `merged: ${mergeHead}; its parents ${git("log", "-1", "--format=%p")}; its tree the branch's: ${sameTree ? "yes" : "NO"}`,
);
const mainBuilt = build("main-merged");
log(
  `the chain ends: exit ${sameTree && mainBuilt ? 0 : 2}, ${minutes(Date.now() - T0)}; ${MAIN} at ${git("rev-parse", "--short", "HEAD")} checked out (the merge)`,
);
process.exit(sameTree && mainBuilt ? 0 : 2);
