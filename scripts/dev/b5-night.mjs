// B5's night: the whole merge condition of stage B in one run, step after
// step (the owner's order of 30 November 2026, session 78; docs/progress.md
// has the night's plan, docs/scene-03-brief.md, <stage_b>, the condition).
// Development only, not part of the site or the tests. Run it on a quiet
// machine (on the charger, nothing else open: no browser, no preview,
// nobody at the laptop), from the main tree, on the branch scene3-stage-b
// with nothing uncommitted, and start nothing else while it runs (a tool
// call of one's own makes late frames; while main is checked out a git
// command or an edit lands on main's tree).
//   node scripts/dev/b5-night.mjs            the whole night (the four sizes)
//   node scripts/dev/b5-night.mjs --trial    a trial at 1280x720 alone, every
//                                            step in a short form, no npm run
//                                            check; its records go to
//                                            .claude/night/b5-trial/, the gate
//                                            does not stop it
// --sizes=WxH@S,...  the sizes (the four by default); --no-check: without
// npm run check; --keep-going: past a gate that says the machine is not
// quiet (its numbers then do not count); --only=<steps>: those steps alone
// (a comma list of the steps' names below: a step done again, once, by the
// owner's rule), with main's part first unless --no-control (then what a
// step needs of main is taken as the night kept it, .claude/night/b5-out/
// main/: say so in the record); --tag=<word>: the records named
// b5-<step>-<word>.txt, so a step done again does not write over the first.
//
// In order (each step's name in brackets):
//  1. Main's part [control-main]: main checked out in this tree, built,
//     served on 4180 and confirmed by served.mjs. The control: a reader's
//     pass through scene 3 at 1280x720 at 1.5, 300 and 800 px/s both ways,
//     held to B1 part 3's gate (pass-judge.mjs gate: no late frame, a
//     worker's drawing at most 16 ms). The gate not met: the machine is not
//     quiet; the chain goes back to the branch and stops (exit 3). Met:
//     main's pass at 2560x1440 and 3440x1440 (for [sizes]); every decision
//     of the label engine over scene 2 on a held clock (labels-trace.mjs,
//     for [trace]); scene 2's labels on a reader's scroll (label-flicker.mjs,
//     for [labels]); scene 2's frames, four takes (look-diff.mjs REF=1, the
//     chart alone and with its text, for [look]). All by this branch's
//     tools, copied first. Then back to the branch, whatever happened.
//  2. The branch built and served, confirmed by served.mjs before every run.
//  3. The timed steps, first, while the machine is as the control found it:
//     [bench] the chart's frame at scene 3's places at 1280x720 at 1.5
//     (fleets-bench.mjs: GPU p95 at most 11 ms, CPU at most 5); [rest] the
//     page's main thread at the pauses there (fleets-rest.mjs: p95 under 8
//     ms, no late frame, no long task); [fly] [card] [budget] the flights, a
//     card opened and closed, the budget with a card open, as B2
//     (card-measure.mjs); [index] the index's leaf opened and closed, a
//     flight from the index to a ship the passes never show, the budget with
//     the leaf open (card-measure.mjs MODE=index); [pass] a reader's pass
//     through scene 3 whole (pass-measure.mjs, pass-judge.mjs). At 2560x1440
//     and 3440x1440 their numbers are numbers, not conditions (the owner).
//  4. Main again (built, served, confirmed): its pass at 2560x1440 and
//     3440x1440 a second time; back to the branch, built and served. [sizes]:
//     at each of those sizes the branch's jerks of a drawing's place and
//     size and its vanished ships over the four ways are no more than main's
//     own in the worse of its two passes of the same night.
//  5. Scene 2 unchanged: [trace] the label engine's decisions over scene 2
//     against main's, frame by frame on the held clock, 0 differ; [look]
//     scene 2's frames, two takes, each a take of main's to the pixel or
//     within main's own spread (look-sets.mjs), the chart alone and with its
//     text; the fleets' labels out of these frames (their states hang on the
//     real clock and scatter between takes of one build: the trace holds
//     them), a take's few stray pixels listed and let be, and the points of
//     scene 2's last stretch (p over 0.92, the night's lanterns) numbers, as
//     the merge condition has it; [join] the join 0 px (fleets-check.mjs
//     join).
//  6. [glyphs] scene 2: no ink on land, no glyph on another (glyph-clash.mjs)
//     and no jerk (glyph-motion.mjs) at the four sizes.
//  7. [labels] the fleets' labels on a reader's scroll, 300 and 800 px/s both
//     ways (label-flicker.mjs, the clock held): scene 2's output main's own,
//     line for line; scene 3's at the four sizes; 0 jerks in every run; every
//     blink, flash and flick is in the record, to be explained. [names] the
//     ships' names at rest and on a reader's scroll at the four sizes
//     (names-check.mjs: nothing lying on a ship, a name or the text, 0 jerks;
//     each blink and flash listed with the layer's reason).
//  8. [contrast] at the four sizes: scene 2, scene 3 with the chart, with a
//     card open and with the index open: 0 rows under 4.5:1 (contrast.mjs).
//     [contrast-stills] scene 3 as its stills (no WebGL, reduced motion, with
//     the index and a card open) at the four sizes, and the phones.
//  9. [stills] the owner's stills command (npx playwright test
//     --project=stills -g "one still per beat"): it passes (each of scene 3's
//     stills twice the same), scene 2's four steady stills come out as
//     committed to the pixel; what it wrote is restored. [devices]
//     devices.mjs whole.
// 10. [paths] the labs build, served and confirmed: no ship on the land, no
//     two hulls meeting through the morning (pass-morning-check.mjs) at the
//     four sizes.
// 11. [check] npm run check whole (scene 1's regression in it), the server
//     stopped first (it builds out/ again).
// A step fails by itself where a number is worse than its condition and the
// chain goes on (a step's failure does not touch the others); each step
// writes its record, docs/research/scene-03/measurements/b5-<step>.txt, and
// the chain its summary, b5-night.txt, with every verdict and time. Exit 0
// every condition met; 1 a condition not met; 2 a step broke (a build, a
// server, a script that did not finish); 3 the gate stopped it.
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
  "bench",
  "rest",
  "fly",
  "card",
  "budget",
  "index",
  "pass",
  "sizes",
  "trace",
  "look",
  "join",
  "glyphs",
  "labels",
  "names",
  "contrast",
  "contrast-stills",
  "stills",
  "devices",
  "paths",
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
const KEEP_GOING = TRIAL || flag("keep-going");
const BRANCH = "scene3-stage-b";
const MAIN = "main";
const PORT = 4180;
const BASE = `http://127.0.0.1:${PORT}`;
// The tools, copied first: main checked out has none of this branch's, and
// pass-measure.mjs reads the movements from ../../src (so two folders deep).
const TOOLS = join(root, ".claude", "night");
const RUN = TRIAL ? "b5-trial" : TAG ? `b5-out-${TAG}` : "b5-out";
const OUT = join(TOOLS, RUN);
// What the steps need of main, kept for a step done again (--no-control).
const KEPT = TRIAL ? join(OUT, "main") : join(TOOLS, "b5-out", "main");
const RECORDS = TRIAL
  ? join(OUT, "records")
  : join(root, "docs", "research", "scene-03", "measurements");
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
const night = TRIAL ? "trial (not counted: the machine was busy)" : "night";

const git = (...a) =>
  spawnSync("git", a, { cwd: root, encoding: "utf8" }).stdout.trim();
/** Runs a command to its end (a time limit, minutes), its output into `file`; its exit code (null: killed for the time). */
const run = (cmd, argv, file, env = {}, limitMin = 60) => {
  const r = spawnSync(cmd, argv, {
    cwd: root,
    env: { ...process.env, ...env },
    encoding: "utf8",
    shell: cmd === "npm" || cmd === "npx",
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
const tool = (name) => join(TOOLS, name);
const text = (file) => (existsSync(file) ? readFileSync(file, "utf8") : "");
/**
 * A failure that is the tool's or the browser's, not a number's: a broken
 * step (exit 2), to be mended and run again. The headless browser closing
 * under a shot (A5's flake), no server, or the script itself thrown out by
 * node (its "Node.js v..." line under the stack).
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
/** served.mjs must say OK, of the commit expected; its line (or null). */
const served = async (commit) => {
  for (let k = 0; k < 20; k++) {
    const file = join(OUT, "served.txt");
    const code = node(tool("served.mjs"), [String(PORT), "."], file, {}, 2);
    const line = text(file).trim().split("\n")[0];
    if (code === 0) {
      if (!line.includes(`made from ${commit}`)) {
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
// RECORDS once the branch is back: the branch tracks its records, so one left
// in main's tree blocks the switch back (B5 part 2's first full run, session
// 80: the control's record stopped the chain at the end of main's part).
const PENDING = join(OUT, "pending");
const pending = [];
/** The records this run has written into RECORDS. */
const written = new Set();
const record = (step, title, parts) => {
  const name = `b5-${tagged(step)}.txt`;
  const onBranch = git("branch", "--show-current") === BRANCH;
  if (!onBranch) {
    mkdirSync(PENDING, { recursive: true });
    pending.push(name);
  } else written.add(name);
  const file = join(onBranch ? RECORDS : PENDING, name);
  writeFileSync(
    file,
    `${title}\n\n${parts.map(([head, body]) => `--- ${head}\n${String(body).trim()}\n`).join("\n")}`,
  );
  log(
    `record: ${file}${onBranch ? "" : " (main checked out: into the records once the branch is back)"}`,
  );
};
/** The records written while main was checked out, into RECORDS (on the branch only). */
const flushPending = () => {
  if (git("branch", "--show-current") !== BRANCH) return;
  while (pending.length) {
    const name = pending.shift();
    copyFileSync(join(PENDING, name), join(RECORDS, name));
    rmSync(join(PENDING, name));
    written.add(name);
    log(`record: ${join(RECORDS, name)}`);
  }
};
// This run's records out of the tree before main is checked out, a record the
// branch tracks put back as committed (a changed one blocks the checkout: B5
// part 2's second full run, session 80, at main's second part); they come
// back by flushPending once the branch is back.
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
const end = async (code) => {
  await unserve();
  if (git("branch", "--show-current") !== BRANCH) git("switch", "-q", BRANCH);
  flushPending();
  const lines = verdicts.map(
    (v) => `${v.step} ${v.size}: ${v.v}${v.note ? ` (${v.note})` : ""}`,
  );
  const took = minutes(Date.now() - T0);
  writeFileSync(
    join(RECORDS, `b5-${tagged("night")}.txt`),
    `B5's ${night}: scripts/dev/b5-night.mjs ${args.join(" ")}; from ${new Date(T0).toTimeString().slice(0, 8)} to ${stamp()}, ${took}; exit ${code}${code === 3 ? " (the gate: the machine not quiet; nothing measured after it)" : ""}.\nThe branch ${BRANCH} at ${git("rev-parse", "--short", "HEAD")}; the chain's log in .claude/night/${RUN}/night.log.\n\n${lines.join("\n")}\n`,
  );
  log(`the chain ends: exit ${code}, ${took}`);
  process.exit(code);
};
process.on("SIGINT", () => void end(2));

// --- 0. The start.
log(
  `B5's ${TRIAL ? "trial" : "night"}: sizes ${SIZES.map((z) => z.name).join(", ")}${ONLY.length ? `; only ${ONLY.join(", ")}` : ""}${CHECK ? ", then npm run check" : ""}`,
);
if (git("branch", "--show-current") !== BRANCH) {
  log(`not on ${BRANCH}: stop`);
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
// Nothing of another run left: a headless browser of an earlier check, a
// measurement or another chain would take the machine's time (session 74
// found one left running for half an hour by a stopped chain).
if (process.platform === "win32") {
  const names = [
    "pass-measure",
    "card-measure",
    "fly-check",
    "fleets-bench",
    "fleets-rest",
    "look-diff",
    "labels-trace",
    "label-flicker",
    "names-check",
    "contrast.mjs",
    "glyph-",
    "index-keys",
    "index-check",
    "stills-dialogs",
    "devices.mjs",
    "b2p5-night",
    "b5-night",
    "playwright*test",
    "test-e2e",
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
const branchHead = git("rev-parse", "--short", "HEAD");
mkdirSync(TOOLS, { recursive: true });
mkdirSync(KEPT, { recursive: true });
for (const f of [
  "served.mjs",
  "build-stamp.mjs",
  "road-scroll.mjs",
  "pass-measure.mjs",
  "pass-judge.mjs",
  "card-measure.mjs",
  "labels-trace.mjs",
  "label-flicker.mjs",
  "look-diff.mjs",
  "look-sets.mjs",
])
  copyFileSync(join(root, "scripts", "dev", f), tool(f));
if (
  node(
    tool("served.mjs"),
    ["--free", String(PORT)],
    join(OUT, "free.txt"),
    {},
    1,
  ) !== 0
) {
  log(`port ${PORT} is taken: ${text(join(OUT, "free.txt")).trim()}`);
  process.exit(2);
}
const sizeEnv = (z) => ({ BASE, W: z.w, H: z.h, S: z.s });
// (The trial's pass: half the scene, so the chain is tried in minutes; its
// numbers are not counted anyway. Not shorter: over a short way the wheel
// does not carry 800 px/s and pass-measure.mjs refuses the pass, its own
// rule of 97 % scrolled when the last turn is sent.)
const passEnv = (z) => ({
  ...sizeEnv(z),
  PAGE: "/",
  EXTRA: "&morning=scene",
  MODE: "scroll",
  FROM: TRIAL ? "0.30" : "-0.03",
  TO: TRIAL ? "0.80" : "0.99",
  ALLOW_NO_CELL: "1",
  GPU_WINDOW: "both",
});
/** The sizes whose pass is held against main's own: 2560x1440 and 3440x1440 (in a trial the one size, so the comparison is tried). */
const AGAINST = SIZES.filter((z) => z.numbers || TRIAL);
/** The four runs of label-flicker: 300 and 800 px/s, forward and back. */
const FLICKER = TRIAL
  ? [
      [300, false],
      [800, true],
    ]
  : [
      [300, false],
      [300, true],
      [800, false],
      [800, true],
    ];
/** label-flicker over a range, every flag listed; all its runs' output. */
const flicker = (from, to, env, file) => {
  let out = "";
  let worst = 0;
  for (const [speed, back] of FLICKER) {
    const a = back ? [to, from] : [from, to];
    const one = `${file}.run`;
    const code = node(
      tool("label-flicker.mjs"),
      [String(a[0]), String(a[1]), String(speed)],
      one,
      env,
      20,
    );
    const got = text(one);
    out += `== label-flicker ${a[0]} ${a[1]} ${speed}\n${got.trim()}\n`;
    // (It has no exit code of its own: its last line counts the jerks.)
    const sum = got.match(/: (\d+) jerks, (\d+) blinks, (\d+) flicks/);
    worst = Math.max(
      worst,
      code !== 0 || !sum ? 2 : Number(sum[1]) > 0 ? 1 : 0,
    );
  }
  writeFileSync(file, out);
  return worst;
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
        // (The fleets' labels out of the frames: fresh takes of one build
        // scatter over their states, which hang on the real clock; the
        // trace holds their every decision and drawing on a held clock.)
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
// Scene 2's last stretch, whose frames are numbers (the night's lanterns
// settle a pixel apart from take to take on one build: A5; the merge
// condition's "outside its last stretch"), and the stray pixels of a shot a
// take may differ by and still hold (look-sets.mjs, STRAY_PX).
const LOOK_LAST = "0.92";
const LOOK_STRAY = "4";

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
  const mainHead = git("rev-parse", "--short", "HEAD");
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
    log(`back to ${BRANCH}: ${back.status === 0 ? "done" : back.stderr}`);
    if (back.status !== 0) process.exit(2);
    flushPending();
  }
  return stop;
};
/** Main's pass at the sizes held against it: `which` a (before the branch's) or b (after). */
const mainPasses = (which) => {
  for (const z of AGAINST) {
    const json = join(KEPT, `pass-main-${which}-${z.w}.json`);
    rmSync(json, { force: true });
    const code = node(
      tool("pass-measure.mjs"),
      [json],
      join(KEPT, `pass-main-${which}-${z.w}.txt`),
      passEnv(z),
      40,
    );
    log(`main's pass ${which} at ${z.name}: exit ${code}`);
  }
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
    const code = node(
      tool("pass-measure.mjs"),
      [json],
      txt,
      passEnv(LAPTOP),
      30,
    );
    log(`the control pass: exit ${code}`);
    const judge = join(OUT, "control-main-judge.txt");
    const gate = existsSync(json)
      ? node(tool("pass-judge.mjs"), ["gate", json], judge, {}, 2)
      : 2;
    record(
      "control-main",
      `B5's ${night}: the control pass on main's build (${MAIN} at ${mainHead}), scene 3 ${TRIAL ? "over a stretch of the review" : "whole"} at 1280x720 at 1.5, 300 and 800 px/s forward and back (scripts/dev/pass-measure.mjs, the branch's copy), held to B1 part 3's gate (scripts/dev/pass-judge.mjs gate: no late frame, a worker's drawing at most 16 ms in every way); served on ${PORT} by the main tree's serve: ${line}.`,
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
    // The timed part of main's first: its pass at the larger sizes.
    if (wanted("sizes")) mainPasses("a");
    if (wanted("trace")) {
      const code = node(
        tool("labels-trace.mjs"),
        [join(KEPT, "trace-main.ndjson.gz")],
        join(KEPT, "trace-main.txt"),
        sizeEnv(LAPTOP),
        20,
      );
      log(
        `main's trace: exit ${code}; ${text(join(KEPT, "trace-main.txt")).trim()}`,
      );
    }
    if (wanted("labels")) {
      const code = flicker(
        0,
        1,
        sizeEnv(LAPTOP),
        join(KEPT, "flicker-main.txt"),
      );
      log(`main's labels over scene 2: ${code === 2 ? "BROKEN" : "written"}`);
    }
    if (wanted("look"))
      for (let k = 1; k <= MAIN_TAKES; k++) {
        const code = lookTake(
          join(KEPT, `look-m${k}`),
          join(KEPT, `look-m${k}.txt`),
        );
        log(`main's frames of scene 2, take ${k}: exit ${code}`);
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
  `B5's ${night}: ${what}; on the production build ${buildId()} of ${branchHead} (${builtLine.match(/\(source [^)]+\)/)?.[0] ?? ""}), served on ${PORT} by the main tree's serve, served.mjs OK before every run (the chain's log: .claude/night/${RUN}/night.log); ${new Date().toISOString().slice(0, 10)}.`;

/**
 * A step of several runs at several sizes: `runs(z)` gives each run as
 * [label, script (in scripts/dev), argv, env, limit in minutes, `numbers`
 * (true: its failure is a number at this size, not the step's)]. Each size's
 * verdict is its worst run's; the record has every run's output.
 */
const stepOf = async (step, what, sizes, runs) => {
  if (!wanted(step)) return;
  const parts = [];
  for (const z of sizes) {
    let worst = 0;
    const notes = [];
    const t = Date.now();
    for (const [label, script, argv, env, limit, numbers] of runs(z)) {
      const file = join(OUT, `${step}-${z.w}x${z.h}-${label}.txt`);
      if (!(await served(branchHead))) {
        worst = 2;
        parts.push([`${z.name}, ${label}`, "not run: served.mjs not OK"]);
        continue;
      }
      const t1 = Date.now();
      const code = node(
        join(root, "scripts", "dev", script),
        argv,
        file,
        { ...sizeEnv(z), ...env },
        limit ?? 30,
      );
      const out = text(file);
      const mine = judged(code, out);
      parts.push([
        `${z.name}, ${label}: exit ${code}, ${minutes(Date.now() - t1)}${numbers && mine === 1 ? " (a number at this size, not a condition)" : ""}`,
        out || "(no output)",
      ]);
      if (numbers && mine === 1) notes.push(`${label}: its numbers not met`);
      else worst = Math.max(worst, mine);
      if (mine !== 0 && !numbers) notes.push(`${label}: exit ${code}`);
      // (At 2560x1440 and 3440x1440 a timed tool does not fail by its
      // numbers: its own last line says whether they would have met the
      // conditions.)
      const last = (out.match(/^card-measure \S+: .*$/gm) ?? []).pop();
      if (z.numbers && last) notes.push(`numbers: ${last}`);
    }
    verdict(
      step,
      z.name,
      worst,
      `${minutes(Date.now() - t)}${notes.length ? `; ${notes.join("; ")}` : ""}`,
    );
  }
  await served(branchHead);
  record(step, header(what), parts);
};
const screensP = (list) => list.map((s) => (s / 18).toFixed(5));

// --- 3. The timed steps.
// Scene 3's dense places and both close-ups (A5's sixteen), the plan's beat
// (B1) and the two passes' middles.
const PLACES = TRIAL
  ? [8.8, 10.9, 14.1]
  : [
      4.0, 6.3, 8.2, 8.8, 9.2, 10.9, 11.5, 14.1, 14.6, 17.2, 12.1, 12.25,
      12.675, 13.1, 13.25, 15.3, 15.45, 15.775, 16.1, 16.25,
    ];
await stepOf(
  "bench",
  `the chart's frame at rest at scene 3's places (scripts/dev/fleets-bench.mjs, the layers made at scene 2's end first; screens ${PLACES.join(", ")}; GPU p95 at most 11 ms and CPU p95 at most 5 at every one, the brief's budget at 1280x720 at 1.5)`,
  [LAPTOP],
  () => [
    [
      "bench",
      "fleets-bench.mjs",
      screensP(PLACES),
      { GPU_MS: "11", CPU_MS: "5" },
      30,
    ],
  ],
);
await stepOf(
  "rest",
  `the page's main thread at the pauses (scripts/dev/fleets-rest.mjs at the same screens: ${TRIAL ? 1 : 3} sweeps of 90 frames, each place keeping its best; p95 under 8 ms, the intervals' p95 under 20, no frame over 25 ms, no long task)`,
  [LAPTOP],
  () => [
    [
      "rest",
      "fleets-rest.mjs",
      PLACES.map(String),
      TRIAL ? { SWEEPS: "1" } : {},
      40,
    ],
  ],
);
const cardStep = (step, what, mode, trialEnv) =>
  stepOf(step, what, SIZES, (z) => [
    [
      step,
      "card-measure.mjs",
      [join(OUT, `${step}-${z.w}x${z.h}.json`)],
      { MODE: mode, NUMBERS: z.numbers ? "1" : "", ...(TRIAL ? trialEnv : {}) },
      40,
    ],
  ]);
await cardStep(
  "fly",
  "the fly-to and the glide back, timed (scripts/dev/card-measure.mjs MODE=fly: the Tonnant and the Victory from 11.2, the Santa Ana from 14.3, the Victory in her close-up at 12.6, the Aigle at 14.3 and on to another ship, the Redoutable from 14.0, the Intrépide from 9.5; no late frame over 25 ms and no long task in any flight)",
  "fly",
  { FLIES: "11.2:tonnant" },
);
await cardStep(
  "card",
  "a card opened and closed, the caption going and coming back (scripts/dev/card-measure.mjs MODE=card: the Mars at 11.2 closed by Close, the Algésiras at 14.3 by Escape, the Prince at 10.8 by a click on the sea; no late frame and no long task)",
  "card",
  { CARDS: "11.2:mars" },
);
await cardStep(
  "budget",
  "the frame budget with a card open (scripts/dev/card-measure.mjs MODE=budget: the Victory, the Mars, the Santa Ana, the Bucentaure, the Victory in her close-up, the Santísima Trinidad in hers; the chart's GPU p95 at most 11 ms and CPU p95 at most 5; the page's main thread p95 under 8 ms with the card open, the best of three sweeps; no late frame and no long task at rest)",
  "budget",
  { BUDGET: "11.2:victory", SWEEPS: "1" },
);
await cardStep(
  "index",
  "the index of the ships, timed (scripts/dev/card-measure.mjs MODE=index: its leaf opened by a click on the running head at screens 10.8, 14.2 and 12.6 and closed by Close, by Escape and by a click on the sea; the flights from the index to ships the passes never show, the Neptuno from 10.8, the Africa from 14.2, the Mont-Blanc from 15.7, and back; no late frame over 25 ms and no long task; with the leaf open and at rest the chart's GPU p95 at most 11 ms and CPU p95 at most 5, the page's main thread p95 under 8 ms, the best of three sweeps)",
  "index",
  { INDEX_AT: "10.8", INDEX_FLIES: "10.8:neptuno", SWEEPS: "1" },
);
// A reader's pass through scene 3 whole, held by pass-judge.mjs.
if (wanted("pass") || wanted("sizes")) {
  const parts = [];
  for (const z of SIZES) {
    const tag = `pass-${z.w}x${z.h}`;
    const json = join(OUT, `${tag}.json`);
    const txt = join(OUT, `${tag}.txt`);
    if (!(await served(branchHead))) {
      verdict("pass", z.name, 2, "served.mjs not OK");
      parts.push([z.name, "not run: served.mjs not OK"]);
      continue;
    }
    const t = Date.now();
    rmSync(json, { force: true });
    const code = node(tool("pass-measure.mjs"), [json], txt, passEnv(z), 40);
    let mine = 2;
    let judgement = "(no judgement: the pass wrote nothing)";
    if (existsSync(json)) {
      const held = node(
        tool("pass-judge.mjs"),
        ["pass", json],
        `${txt}.judge`,
        { NUMBERS: z.numbers ? "1" : "" },
        2,
      );
      judgement = text(`${txt}.judge`);
      mine = code === 0 ? (held === 0 ? 0 : held === 1 ? 1 : 2) : 2;
    }
    parts.push([
      `${z.name}${z.numbers ? " (numbers, not conditions)" : ""}: exit ${code}, ${minutes(Date.now() - t)}`,
      `${judgement}\n--- pass-measure.mjs's own output (exit ${code})\n${text(txt)}`,
    ]);
    const last = (judgement.match(/^pass: .*$/gm) ?? []).pop();
    verdict(
      "pass",
      z.name,
      mine,
      `${minutes(Date.now() - t)}${z.numbers && last ? `; numbers: ${last}` : ""}`,
    );
  }
  await served(branchHead);
  record(
    "pass",
    header(
      `a reader's pass through scene 3 ${TRIAL ? "over a stretch of the review" : "whole"}, 300 and 800 px/s forward and back (scripts/dev/pass-measure.mjs PAGE=/ MODE=scroll FROM=${passEnv(LAPTOP).FROM} TO=${passEnv(LAPTOP).TO} GPU_WINDOW=both, held by scripts/dev/pass-judge.mjs pass: no late frame, no long task, no ship vanished, no jerk of place or size)`,
    ),
    parts,
  );
}

// --- 4. Main again, for the larger sizes; then the branch built and served again.
if (wanted("sizes") && AGAINST.length) {
  if (CONTROL) {
    await unserve();
    const stop = await onMain("b", async () => {
      mainPasses("b");
      return 0;
    });
    if (stop) log("main's second passes: not taken (its build or its server)");
    if (!build("branch-again")) await end(2);
    serve();
    builtLine = await served(branchHead);
    if (!builtLine) await end(2);
  }
  const rowsOf = (file) => {
    if (!existsSync(file)) return null;
    try {
      const r = JSON.parse(readFileSync(file, "utf8"));
      const rows = r.scroll ?? [];
      if (rows.length < 4 || r.failed || r.hung) return null;
      const sum = (f) => rows.reduce((n, x) => n + (f(x) ?? 0), 0);
      return {
        build: r.buildId ?? "?",
        late: sum((x) => x.late),
        long: sum((x) => x.longTasks),
        vanished: sum((x) => x.ships?.vanished),
        jerks: sum((x) => x.ships?.jerks),
        sizeJerks: sum((x) => x.ships?.sizeJerks),
        ways: rows
          .map(
            (x) =>
              `${x.speed} ${x.dir}: ${x.late} late, ${x.ships?.vanished ?? "?"} vanished, ${x.ships?.jerks ?? "?"} jerks of place, ${x.ships?.sizeJerks ?? "?"} of size`,
          )
          .join("; "),
      };
    } catch {
      return null;
    }
  };
  const parts = [];
  for (const z of AGAINST) {
    const a = rowsOf(join(KEPT, `pass-main-a-${z.w}.json`));
    const b = rowsOf(join(KEPT, `pass-main-b-${z.w}.json`));
    const mine = rowsOf(join(OUT, `pass-${z.w}x${z.h}.json`));
    const mains = [a, b].filter(Boolean);
    const line = (name, r) =>
      r
        ? `${name} (build ${r.build}): ${r.late} late frames, ${r.long} long tasks, ${r.vanished} vanished, ${r.jerks} jerks of place, ${r.sizeJerks} jerks of size over the four ways (${r.ways})`
        : `${name}: no pass (it failed or was not taken)`;
    const body = [
      line("main, before", a),
      line("the branch", mine),
      line("main, after", b),
    ];
    let code = 2;
    let note = "a pass is wanting";
    if (mine && mains.length) {
      const most = (k) => Math.max(...mains.map((m) => m[k]));
      const worse = ["vanished", "jerks", "sizeJerks"].filter(
        (k) => mine[k] > most(k),
      );
      code = worse.length ? 1 : 0;
      note = `the branch ${mine.sizeJerks} jerks of size, ${mine.jerks} of place, ${mine.vanished} vanished; main at the most ${most("sizeJerks")}, ${most("jerks")}, ${most("vanished")} (${mains.length} of its two passes); late frames, numbers: the branch ${mine.late}, main ${mains.map((m) => m.late).join(" and ")}`;
      body.push(
        worse.length
          ? `NOT MET: worse than main's own in ${worse.join(", ")}`
          : "met: no worse than main's own the same night",
      );
    }
    parts.push([z.name, body.join("\n")]);
    verdict("sizes", z.name, code, note);
  }
  record(
    "sizes",
    header(
      `the pass at the larger sizes against main's own the same night (the owner's order: at 2560x1440 and 3440x1440 the jerks are counted against main, no worse than main; the late frames there are numbers): main's pass before the branch's and after it, by the same tool; the branch's jerks of a drawing's place and size and its vanished ships over the four ways no more than main's in the worse of its two. ${mainLine}`,
    ),
    parts,
  );
}

// --- 5. Scene 2 unchanged.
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
      join(root, "scripts", "dev", "labels-trace.mjs"),
      [mine],
      join(OUT, "trace-branch.txt"),
      sizeEnv(LAPTOP),
      20,
    );
    body = `main: ${text(join(KEPT, "trace-main.txt")).trim()}\nthe branch (exit ${made}): ${text(join(OUT, "trace-branch.txt")).trim()}\n`;
    if (made === 0 && existsSync(mine)) {
      const cmp = node(
        join(root, "scripts", "dev", "labels-trace.mjs"),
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
      `every decision of the label engine over the whole of scene 2, frame by frame on a held clock, against main's (scripts/dev/labels-trace.mjs at 1280x720 at 1.5: each place's room and every factor of it, every drawing as drawn; a reader's 300 px/s, the labels' clock a sixtieth of a second a frame): 0 frames differ. ${mainLine}`,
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
if (wanted("look")) {
  const parts = [];
  let worst = 0;
  const takes = [];
  if (await served(branchHead))
    for (let k = 1; k <= BRANCH_TAKES; k++) {
      const code = lookTake(
        join(OUT, `look-b${k}`),
        join(OUT, `look-b${k}.txt`),
      );
      log(`the branch's frames of scene 2, take ${k}: exit ${code}`);
      if (code === 0) takes.push(k);
      else worst = 2;
    }
  else worst = 2;
  for (const kind of LOOK_KINDS) {
    const mains = [];
    for (let k = 1; k <= MAIN_TAKES; k++)
      if (existsSync(join(KEPT, `look-m${k}-${kind}`)))
        mains.push(join(KEPT, `look-m${k}-${kind}`));
    const mine = takes.map((k) => join(OUT, `look-b${k}-${kind}`));
    const file = join(OUT, `look-sets-${kind}.txt`);
    let code = 2;
    if (mains.length >= 2 && mine.length) {
      code = node(
        join(root, "scripts", "dev", "look-sets.mjs"),
        [mains.join(","), mine.join(",")],
        file,
        { LAST: LOOK_LAST, STRAY_PX: LOOK_STRAY },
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
      `${kind === "text" ? "scene 2 with its text (TEXT=1)" : "the chart alone"}: ${mains.length} takes of main's, ${mine.length} of the branch's; look-sets.mjs exit ${code}`,
      text(file),
    ]);
  }
  record(
    "look",
    header(
      `scene 2's frames against main's (scripts/dev/look-diff.mjs REF=1 takes by the branch's tool on both builds, scene 2 at p 0 to 1 ${TRIAL ? "at three points at 1280x720" : "every 0.02 at 1280x720 at 1.5 and every 0.1 at the other three sizes"}; ${MAIN_TAKES} takes of main's build, ${BRANCH_TAKES} of the branch's; the fleets' labels out of the frames, LABELS=0: their states hang on the real clock and scatter from take to take of one build, and the trace holds their every decision and drawing instead; scripts/dev/look-sets.mjs: a point holds if each branch take is a take of main's to the pixel, or within main's own spread, in pixels and inside the box of main's own differences, or differs from its nearest main take in at most ${LOOK_STRAY} stray pixels in all, listed; the points of scene 2's last stretch, p over ${LOOK_LAST}, are numbers, not held: the merge condition's "outside its last stretch"). ${mainLine}`,
    ),
    parts,
  );
  verdict(
    "look",
    TRIAL ? LAPTOP.name : "the four sizes",
    worst,
    parts
      .map(([, body]) => (body.match(/^\d+ points held .*$/m) ?? [""])[0])
      .filter(Boolean)
      .join("; "),
  );
}
await stepOf(
  "join",
  "the join of scene 2 and scene 3 by the page's frames (scripts/dev/fleets-check.mjs join: scene 3 at +1, +3 and +40 px against scene 2's last frame, 0 pixels of the page differ; the chart's read-back beside the read's own noise)",
  [LAPTOP],
  () => [["join", "fleets-check.mjs", ["join", join(OUT, "join")], {}, 20]],
);

// --- 6. Scene 2's glyphs.
if (wanted("glyphs")) {
  const parts = [];
  const sizes = SIZES.map((z) => z.name).join(",");
  let worst = 0;
  const clash = TRIAL
    ? [["whole", ["road", "0", "1", "0.05"]]]
    : [
        ["whole", ["road", "0", "1", "0.01"]],
        ["end", ["road", "0.9", "1", "0.0005"]],
      ];
  for (const [label, argv] of clash) {
    const file = join(OUT, `glyphs-clash-${label}.txt`);
    const code = (await served(branchHead))
      ? node(
          join(root, "scripts", "dev", "glyph-clash.mjs"),
          argv,
          file,
          { BASE, SIZES: sizes },
          60,
        )
      : 2;
    const out = text(file);
    worst = Math.max(worst, judged(code, out));
    parts.push([
      `glyph-clash ${argv.join(" ")} at ${sizes}: exit ${code}`,
      out,
    ]);
  }
  for (const z of SIZES) {
    const file = join(OUT, `glyphs-motion-${z.w}.txt`);
    const code = (await served(branchHead))
      ? node(
          join(root, "scripts", "dev", "glyph-motion.mjs"),
          TRIAL ? ["0.3", "0.4"] : ["0", "1"],
          file,
          sizeEnv(z),
          40,
        )
      : 2;
    const out = text(file);
    worst = Math.max(worst, judged(code, out));
    parts.push([`glyph-motion at ${z.name}: exit ${code}`, out]);
  }
  record(
    "glyphs",
    header(
      "scene 2's ships: no ink on land and no glyph on another (scripts/dev/glyph-clash.mjs, scene 2 every 0.01 and its last tenth every 0.0005) and no jerk of a glyph's place, height or opacity (scripts/dev/glyph-motion.mjs, every 0.0005), at the four sizes",
    ),
    parts,
  );
  verdict("glyphs", sizes, worst);
}

// --- 7. The fleets' labels and the ships' names on a reader's scroll.
if (wanted("labels")) {
  const parts = [];
  let worst = 0;
  const flagged = (out) =>
    (out.match(/^ {2}(jerk|blink|flash|flick) .*$/gm) ?? []).length;
  // Scene 2: main's own, line for line.
  const mine = join(OUT, "flicker-branch.txt");
  let code = (await served(branchHead))
    ? flicker(0, 1, sizeEnv(LAPTOP), mine)
    : 2;
  const mainOut = text(join(KEPT, "flicker-main.txt"));
  const same = mainOut !== "" && mainOut === text(mine);
  if (code === 0 && !same) code = mainOut === "" ? 2 : 1;
  worst = Math.max(worst, code);
  parts.push([
    `scene 2 at ${LAPTOP.name}, 0 to 1 and back: ${mainOut === "" ? "main's output is wanting" : same ? "the branch's output is main's own, line for line" : "the branch's output is NOT main's"}; ${flagged(text(mine))} flagged`,
    `--- the branch\n${text(mine)}${same ? "" : `\n--- main\n${mainOut}`}`,
  ]);
  const notes = [
    `scene 2: ${same ? "main's own line for line" : "NOT main's"}`,
  ];
  // Scene 3, at every size.
  for (const z of SIZES) {
    const file = join(OUT, `flicker-fleets-${z.w}.txt`);
    const c = (await served(branchHead))
      ? flicker(
          TRIAL ? 7.6 : 0.6,
          TRIAL ? 11 : 18,
          { ...sizeEnv(z), SCENE: "fleets" },
          file,
        )
      : 2;
    worst = Math.max(worst, c);
    const n = flagged(text(file));
    notes.push(`scene 3 at ${z.name}: ${n} flagged`);
    parts.push([
      `scene 3 at ${z.name}, screens ${TRIAL ? "7.6 to 11" : "0.6 to 18"} and back: ${c === 0 ? "0 jerks" : c === 1 ? "JERKS" : "BROKEN"}; ${n} blinks, flashes and flicks, each below, to be explained`,
      text(file),
    ]);
  }
  record(
    "labels",
    header(
      `the fleets' labels and the admirals' names on a reader's scroll, 300 and 800 px/s forward and back, frame by frame with the labels' clock held to a sixtieth of a second (scripts/dev/label-flicker.mjs, every flag listed): 0 jerks in every run; scene 2's output the same as main's, line for line (its blinks are main's own); scene 3's blinks, flashes and flicks listed for their explanation (accepted so far, docs/decisions.md, B1 parts 2 and 3: the flashes at 800 px/s in the plan's beat). ${mainLine}`,
    ),
    parts,
  );
  verdict(
    "labels",
    SIZES.map((z) => z.name).join(","),
    worst,
    notes.join("; "),
  );
}
await stepOf(
  "names",
  "the ships' names in the review (scripts/dev/names-check.mjs): at rest every 0.02 screen and on a reader's scroll at 300 and 800 px/s forward and back, nothing at half strength or more lying on a ship, on a name or on the scene's text, 0 jerks; each blink and flash listed with the layer's own reason",
  SIZES,
  (z) =>
    TRIAL
      ? [
          ["rest", "names-check.mjs", ["rest", "10.6..11.2:0.1"], {}, 20],
          [
            "pass-300-fwd",
            "names-check.mjs",
            ["pass", "10.4..11.4"],
            { SPEED: "300" },
            20,
          ],
        ]
      : [
          [
            "rest",
            "names-check.mjs",
            ["rest"],
            { JSON: join(OUT, `names-rest-${z.w}.json`) },
            30,
          ],
          ...[300, 800].flatMap((speed) =>
            ["fwd", "back"].map((dir) => [
              `pass-${speed}-${dir}`,
              "names-check.mjs",
              ["pass"],
              {
                SPEED: String(speed),
                ...(dir === "back" ? { DIR: "back" } : {}),
              },
              30,
            ]),
          ),
        ],
);

// --- 8. The contrast.
await stepOf(
  "contrast",
  "the contrast of every readable text with the chart (scripts/dev/contrast.mjs: 0 rows under 4.5:1): scene 2 (its own points and Boulogne's interlude); scene 3 (every 0.25 screen, the review every 0.1 with the ships' names, the scene's end every 0.01); with a card open (the Victory from 11.2, the Santísima Trinidad from 14.6, the Aigle from 14.3, the Intrépide from 9.5); with the index open (9.7, 10.8, 12.6, 14, 15.7)",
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
);
await stepOf(
  "contrast-stills",
  "the contrast where scene 3 is its stills (scripts/dev/contrast.mjs SCENE=fleets: NOWEBGL=1 over the whole scene, with the index's leaf open and with a card open; REDUCED=1 the reduced-motion page, with the index and with a card): 0 rows under 4.5:1",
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
);
// (The phones' list and first screen: nine fallback devices, as devices.mjs's.)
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
          join(root, "scripts", "dev", "contrast.mjs"),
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
      "the contrast on the phones (scripts/dev/contrast.mjs PHONE=1 at the nine fallback sizes: the first screen's four lines, the list a screen at a time, a card unfolded by a tap): 0 rows under 4.5:1",
    ),
    parts,
  );
  verdict("contrast-phones", `${PHONES.length} sizes`, worst);
}

// --- 9. The stills by the owner's command, and the devices.
if (wanted("stills")) {
  await unserve();
  const file = join(OUT, "stills-command.txt");
  const t = Date.now();
  const code = run(
    "npx",
    ["playwright", "test", "--project=stills", "-g", '"one still per beat"'],
    file,
    { TRAFALGAR_E2E_PORT: "4174" },
    30,
  );
  const status = git("status", "--short", "public/stills");
  const same2 = join(OUT, "stills-same-2.txt");
  const steady = node(
    join(root, "scripts", "dev", "stills-same.mjs"),
    [
      "--dir",
      "public/stills/scene-02",
      "--files",
      "boulogne,chase,finisterre,cadiz",
    ],
    same2,
    {},
    5,
  );
  const unsteady = join(OUT, "stills-same-2u.txt");
  node(
    join(root, "scripts", "dev", "stills-same.mjs"),
    ["--dir", "public/stills/scene-02", "--files", "transition,night"],
    unsteady,
    {},
    5,
  );
  const same3 = join(OUT, "stills-same-3.txt");
  node(
    join(root, "scripts", "dev", "stills-same.mjs"),
    [
      "--dir",
      "public/stills/scene-03",
      "--files",
      "dawn,columns,wear,plan,british,victory,allied,trinidad,approach",
    ],
    same3,
    {},
    5,
  );
  // What the command wrote is restored: the committed stills stand.
  spawnSync(
    "git",
    ["checkout", "--", "public/stills/scene-02", "public/stills/scene-03"],
    { cwd: root },
  );
  const after = git("status", "--short", "public/stills");
  const takes = (text(file).match(/the two takes differ in \d+ pixels/g) ?? [])
    .length;
  const mine =
    code === 0 && steady === 0 && after === "" && takes >= 9
      ? 0
      : code === 0 && takes < 9
        ? 2
        : BROKE.test(text(file)) || code === null
          ? 2
          : 1;
  record(
    "stills",
    `B5's ${night}: the stills by the owner's command alone, npx playwright test --project=stills -g "one still per beat" (Playwright's own server on 4174 serving out/, the production build of ${branchHead}); exit ${code}, ${minutes(Date.now() - t)}. Held: the command passes (each of scene 3's nine stills taken twice, 0 pixels between the takes); scene 2's four steady stills come out as committed, to the pixel; what it wrote restored (git checkout), the committed stills untouched after. Scene 2's transition and night never come out as committed (B3 part 1's finding) and five of scene 3's differ from run to run by the GPU's last level: their lines are numbers.`,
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
        text(same2),
      ],
      ["scene 2's transition and night (numbers)", text(unsteady)],
      ["scene 3's nine against the committed (numbers)", text(same3)],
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
    `${minutes(Date.now() - t)}; ${takes} pairs of takes`,
  );
  serve();
  builtLine = (await served(branchHead)) ?? builtLine;
}
await stepOf(
  "devices",
  "the site on phones, tablets and small or touch screens (scripts/dev/devices.mjs whole: what each one gets, no black frame, the page reaches its end, the same origin only; on the fallback the list of the 60 reads and nothing of the chart loads)",
  [LAPTOP],
  () => [
    [
      "devices",
      "devices.mjs",
      [
        join(OUT, "devices"),
        ...(TRIAL ? ["phone-390x844", "window-1024x768-no-webgl"] : []),
      ],
      {},
      40,
    ],
  ],
);

// --- 10. Scene 3's paths, on the labs build.
if (wanted("paths")) {
  await unserve();
  const parts = [];
  let labsLine = null;
  if (build("labs", "build:labs")) {
    serve();
    labsLine = await served(branchHead);
  }
  for (const z of SIZES) {
    const file = join(OUT, `paths-${z.w}.txt`);
    const code = labsLine
      ? node(
          join(root, "scripts", "dev", "pass-morning-check.mjs"),
          [join(OUT, `paths-${z.w}.json`)],
          file,
          { ...sizeEnv(z), ...(TRIAL ? { EVERY: "20" } : {}) },
          30,
        )
      : 2;
    const out = text(file);
    parts.push([
      `${z.name}: exit ${code}`,
      out || "(not run: the labs build or its server)",
    ]);
    verdict("paths", z.name, labsLine ? judged(code, out) : 2);
  }
  record(
    "paths",
    `B5's ${night}: scene 3's ships through the morning, no ship on the land and no two hulls meeting (scripts/dev/pass-morning-check.mjs on the fleet pass lab's morning, every ${TRIAL ? "twenty minutes" : "minute"} of the story's clock from 6.00 to 11.40), at the four sizes; on the labs build of ${branchHead}: ${labsLine ?? "NOT CONFIRMED"}.`,
    parts,
  );
  // The site's own build again, for whatever follows.
  await unserve();
  if (build("branch-site")) {
    serve();
    builtLine = (await served(branchHead)) ?? builtLine;
  }
}

// --- 11. npm run check whole.
if (CHECK) {
  await unserve();
  const file = join(OUT, "check.txt");
  const t = Date.now();
  const code = run("npm", ["run", "check"], file, {}, 150);
  const all = text(file);
  const summary = all
    .split("\n")
    .filter((l) =>
      /passed|failed|flaky|skipped|^== |exit|Checked|tests? \d|ℹ (tests|pass|fail)|error/i.test(
        l,
      ),
    )
    .slice(-80)
    .join("\n");
  record(
    "check",
    `B5's night: npm run check whole (the lint, the type check, the unit tests, the lettering, the notices, the end-to-end tests on the labs build and on the production build, scene 1's regression among them), on the branch at ${branchHead}; exit ${code}, ${minutes(Date.now() - t)}. Its full output: .claude/night/${RUN}/check.txt.`,
    [["its lines of results", summary || all.slice(-4000)]],
  );
  verdict(
    "check",
    "-",
    code === 0 ? 0 : code === null ? 2 : 1,
    minutes(Date.now() - t),
  );
}

const worst = verdicts.reduce((m, v) => Math.max(m, v.code), 0);
await end(worst === 0 ? 0 : worst === 1 ? 1 : 2);
