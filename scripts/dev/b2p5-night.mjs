// B2 part 5's night: the measurements of the click, the fly-to and the card
// in one run, step after step (the owner's order of 29 November 2026,
// session 74; docs/progress.md has the plan, docs/decisions.md the
// conditions). Development only, not part of the site or the tests. Run it
// on a quiet machine (rebooted, on the charger, nothing else open: no
// browser, no preview, nobody at the laptop), from the main tree, on the
// branch scene3-stage-b with nothing uncommitted, and start nothing else
// while it runs (a tool call of one's own makes late frames).
//   node scripts/dev/b2p5-night.mjs            the whole night (the four sizes)
//   node scripts/dev/b2p5-night.mjs --trial    a trial at 1280x720 alone, no
//                                              npm run check; its records go
//                                              to .claude/night/trial/, the
//                                              gate does not stop it
// --sizes=WxH@S,...  the sizes (the four by default); --no-check: without
// npm run check; --keep-going: past a gate that says the machine is not
// quiet (its numbers then do not count); --only=<steps>: those steps alone
// (a comma list of fly, card, budget, pass, check: a step done again, once,
// by the owner's rule), with the control first unless --no-control (the
// night's own control stands for it: say so in the record); --tag=<word>:
// the records named b2p5-<step>-<word>.txt and b2p5-night-<word>.txt, so a
// step done again does not write over the first.
//
// In order:
// 1. The control on main's build: main checked out in this tree, built
//    (npm run build), served on 4180 by this tree's serve and confirmed by
//    served.mjs (its build, of main's commit, its source unchanged); a
//    reader's pass through scene 3 whole at 1280x720 at 1.5, 300 and 800
//    px/s both ways (pass-measure.mjs, this branch's copy), held to B1 part
//    3's gate (pass-judge.mjs gate: no late frame, a worker's drawing at
//    most 16 ms in every way). Then back to the branch, whatever happened.
//    The gate not met: the machine is not quiet; the chain stops and
//    measures nothing more (exit 3).
// 2. The branch built and served, confirmed by served.mjs (its build, of
//    the branch's commit, its source unchanged), before every step.
// 3. The flights (card-measure.mjs MODE=fly): a near and a far ship in the
//    British pass (the Tonnant and the Victory from screen 11.2), the Santa
//    Ana across the allied line (14.3), a ship in a close-up (the Victory at
//    12.6), a flight on to another ship with a card open (the Aigle at 14.3
//    and on), the farthest of the allied pass (the Redoutable from 14.0)
//    and one from the review's first screens (the Intrépide from 9.5).
// 4. A card opened and closed, the caption going and coming back
//    (MODE=card: closed by "Close", Escape and a click on the sea).
// 5. The frame budget with a card open (MODE=budget).
// 6. A reader's pass through scene 3 whole, 300 and 800 px/s both ways
//    (pass-measure.mjs, held by pass-judge.mjs pass).
// 7. npm run check whole (scene 1's regression in it), the server stopped
//    first (it builds out/ again).
// Each of 3 to 6 at every size, each size by itself: a step fails by itself
// where a number is worse than its condition (at 2560x1440 and 3440x1440 the
// numbers are numbers, not conditions: the owner's word) and the chain goes
// on (a step's failure does not touch the others); each step writes its
// record, docs/research/scene-03/measurements/b2p5-<step>.txt (all sizes in
// one), and the chain its summary, b2p5-night.txt, with every verdict and
// time. Exit 0 every condition met; 1 a condition not met; 2 a step broke
// (a build, a server, a script that did not finish); 3 the gate stopped it.
import { spawn, spawnSync } from "node:child_process";
import {
  appendFileSync,
  copyFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import { join, resolve } from "node:path";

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
const ONLY = value("only", "").split(",").filter(Boolean);
for (const o of ONLY)
  if (!["fly", "card", "budget", "pass", "check"].includes(o))
    throw new Error(`--only takes fly, card, budget, pass, check, not "${o}"`);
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
const RUN = TRIAL ? "trial" : TAG ? `out-${TAG}` : "out";
const OUT = join(TOOLS, RUN);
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

const git = (...a) =>
  spawnSync("git", a, { cwd: root, encoding: "utf8" }).stdout.trim();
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
        join(TOOLS, "served.mjs"),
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
    const code = node(
      join(TOOLS, "served.mjs"),
      [String(PORT), "."],
      file,
      {},
      2,
    );
    const line = readFileSync(file, "utf8").trim().split("\n")[0];
    if (code === 0) {
      if (!line.includes(`made from ${commit}`)) {
        log(`served.mjs: not the commit expected (${commit}): ${line}`);
        return null;
      }
      return line;
    }
    await new Promise((r) => setTimeout(r, 1000));
  }
  log(
    `served.mjs: no OK: ${readFileSync(join(OUT, "served.txt"), "utf8").trim()}`,
  );
  return null;
};
const build = (name) => {
  const file = join(OUT, `build-${name}.txt`);
  const code = run("npm", ["run", "build"], file, {}, 30);
  const tail =
    readFileSync(file, "utf8")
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
const record = (step, title, parts) => {
  const file = join(RECORDS, `b2p5-${tagged(step)}.txt`);
  writeFileSync(
    file,
    `${title}\n\n${parts.map(([head, body]) => `--- ${head}\n${body.trim()}\n`).join("\n")}`,
  );
  log(`record: ${file}`);
};
const end = async (code) => {
  await unserve();
  if (git("branch", "--show-current") !== BRANCH) git("switch", "-q", BRANCH);
  const lines = verdicts.map(
    (v) => `${v.step} ${v.size}: ${v.v}${v.note ? ` (${v.note})` : ""}`,
  );
  const took = minutes(Date.now() - T0);
  writeFileSync(
    join(RECORDS, `b2p5-${tagged("night")}.txt`),
    `B2 part 5's ${TRIAL ? "trial run (not counted: the machine was busy)" : "night"}: scripts/dev/b2p5-night.mjs ${args.join(" ")}; from ${new Date(T0).toTimeString().slice(0, 8)} to ${stamp()}, ${took}; exit ${code}${code === 3 ? " (the gate: the machine not quiet; nothing measured after it)" : ""}.\nThe branch ${BRANCH} at ${git("rev-parse", "--short", "HEAD")}; the chain's log in .claude/night/${RUN}/night.log.\n\n${lines.join("\n")}\n`,
  );
  log(`the chain ends: exit ${code}, ${took}`);
  process.exit(code);
};
process.on("SIGINT", () => void end(2));

// --- 0. The start.
log(
  `B2 part 5's ${TRIAL ? "trial" : "night"}: sizes ${SIZES.map((z) => z.name).join(", ")}${CHECK ? ", then npm run check" : ""}`,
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
// Nothing of another run left: a headless browser of an earlier check, or a
// measurement, would take the machine's time (session 74 found one left
// running for half an hour by a stopped chain).
if (process.platform === "win32") {
  const ps = [
    "Get-CimInstance Win32_Process | Where-Object {",
    "($_.Name -eq 'chrome.exe' -and $_.CommandLine -like '*ms-playwright*') -or",
    "($_.Name -eq 'node.exe' -and ($_.CommandLine -like '*pass-measure*' -or",
    "$_.CommandLine -like '*card-measure*' -or $_.CommandLine -like '*fly-check*' -or",
    "$_.CommandLine -like '*playwright*test*')) } | ForEach-Object {",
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
for (const f of [
  "served.mjs",
  "build-stamp.mjs",
  "pass-measure.mjs",
  "pass-judge.mjs",
  "card-measure.mjs",
])
  copyFileSync(join(root, "scripts", "dev", f), join(TOOLS, f));
if (
  node(
    join(TOOLS, "served.mjs"),
    ["--free", String(PORT)],
    join(OUT, "free.txt"),
    {},
    1,
  ) !== 0
) {
  log(
    `port ${PORT} is taken: ${readFileSync(join(OUT, "free.txt"), "utf8").trim()}`,
  );
  process.exit(2);
}
const passEnv = (z) => ({
  BASE,
  PAGE: "/",
  EXTRA: "&morning=scene",
  MODE: "scroll",
  FROM: "-0.03",
  TO: "0.99",
  ALLOW_NO_CELL: "1",
  GPU_WINDOW: "both",
  W: z.w,
  H: z.h,
  S: z.s,
});

// --- 1. The control on main's build.
if (CONTROL) {
  log(`checkout ${MAIN}`);
  const sw = spawnSync("git", ["checkout", "-q", MAIN], {
    cwd: root,
    encoding: "utf8",
  });
  if (sw.status !== 0) {
    log(`checkout ${MAIN} failed: ${sw.stderr}`);
    await end(2);
  }
  const mainHead = git("rev-parse", "--short", "HEAD");
  let gate = 2;
  let line = null;
  let body = "";
  try {
    if (build("main")) {
      serve();
      line = await served(mainHead);
      if (line) {
        const json = join(OUT, "control-main.json");
        const txt = join(OUT, "control-main.txt");
        const code = node(
          join(TOOLS, "pass-measure.mjs"),
          [json],
          txt,
          passEnv({ w: "1280", h: "720", s: "1.5" }),
          30,
        );
        log(`the control pass: exit ${code}`);
        const judge = join(OUT, "control-main-judge.txt");
        gate = existsSync(json)
          ? node(join(TOOLS, "pass-judge.mjs"), ["gate", json], judge, {}, 2)
          : 2;
        body = `${existsSync(judge) ? readFileSync(judge, "utf8") : "(no judgement: the pass wrote nothing)"}\n\n--- pass-measure.mjs's own output\n${readFileSync(txt, "utf8")}`;
        await served(mainHead);
      }
    }
  } finally {
    await unserve();
    const back = spawnSync("git", ["switch", "-q", BRANCH], {
      cwd: root,
      encoding: "utf8",
    });
    log(`back to ${BRANCH}: ${back.status === 0 ? "done" : back.stderr}`);
    if (back.status !== 0) process.exit(2);
  }
  record(
    "control-main",
    `B2 part 5's ${TRIAL ? "trial (not counted)" : "night"}: the control pass on main's build (${MAIN} at ${mainHead}), scene 3 whole at 1280x720 at 1.5, 300 and 800 px/s forward and back (scripts/dev/pass-measure.mjs, the branch's copy), held to B1 part 3's gate (scripts/dev/pass-judge.mjs gate: no late frame, a worker's drawing at most 16 ms in every way); served on ${PORT} by the main tree's serve: ${line ?? "NOT CONFIRMED"}.`,
    [["the gate", body || "(not run: the build or the server failed)"]],
  );
  verdict(
    "control-main",
    "1280x720@1.5",
    gate,
    gate === 0
      ? "the machine quiet"
      : gate === 1
        ? "the machine NOT quiet"
        : "",
  );
  if (gate !== 0 && !KEEP_GOING) await end(gate === 1 ? 3 : 2);
}

// --- 2. The branch.
if (!build("branch")) await end(2);
serve();
const builtLine = await served(branchHead);
if (!builtLine) await end(2);
const buildId = builtLine.match(/serves build (\S+),/)?.[1] ?? "?";
const header = (what) =>
  `B2 part 5's ${TRIAL ? "trial (not counted: the machine was busy)" : "night"}: ${what}; on the production build ${buildId} of ${branchHead} (${builtLine.match(/\(source [^)]+\)/)?.[0] ?? ""}), served on ${PORT} by the main tree's serve, served.mjs OK before every size (the chain's log: .claude/night/${RUN}/night.log); ${new Date().toISOString().slice(0, 10)}.`;

// --- 3 to 6, each at every size.
const STEPS = [
  {
    step: "fly",
    what: "the fly-to and the glide back, timed (scripts/dev/card-measure.mjs MODE=fly: the Tonnant and the Victory from 11.2, the Santa Ana from 14.3, the Victory in her close-up at 12.6, the Aigle at 14.3 and on to another ship, the Redoutable from 14.0, the Intrépide from 9.5; no late frame over 25 ms and no long task in any flight)",
    run: (z, json, txt) =>
      node(
        join(TOOLS, "card-measure.mjs"),
        [json],
        txt,
        {
          BASE,
          MODE: "fly",
          W: z.w,
          H: z.h,
          S: z.s,
          NUMBERS: z.numbers ? "1" : "",
        },
        40,
      ),
  },
  {
    step: "card",
    what: "a card opened and closed, the caption going and coming back (scripts/dev/card-measure.mjs MODE=card: the Mars at 11.2 closed by Close, the Algésiras at 14.3 by Escape, the Prince at 10.8 by a click on the sea; no late frame and no long task)",
    run: (z, json, txt) =>
      node(
        join(TOOLS, "card-measure.mjs"),
        [json],
        txt,
        {
          BASE,
          MODE: "card",
          W: z.w,
          H: z.h,
          S: z.s,
          NUMBERS: z.numbers ? "1" : "",
        },
        30,
      ),
  },
  {
    step: "budget",
    what: "the frame budget with a card open (scripts/dev/card-measure.mjs MODE=budget: the Victory, the Mars, the Santa Ana, the Bucentaure, the Victory in her close-up, the Santísima Trinidad in hers; the chart's GPU p95 at most 11 ms and CPU p95 at most 5; the page's main thread p95 under 8 ms with the card open, the best of three sweeps; no late frame and no long task at rest)",
    run: (z, json, txt) =>
      node(
        join(TOOLS, "card-measure.mjs"),
        [json],
        txt,
        {
          BASE,
          MODE: "budget",
          W: z.w,
          H: z.h,
          S: z.s,
          NUMBERS: z.numbers ? "1" : "",
        },
        40,
      ),
  },
  {
    step: "pass",
    what: "a reader's pass through scene 3 whole, 300 and 800 px/s forward and back (scripts/dev/pass-measure.mjs PAGE=/ MODE=scroll FROM=-0.03 TO=0.99 GPU_WINDOW=both, held by scripts/dev/pass-judge.mjs pass: no late frame, no long task, no ship vanished, no jerk of place or size)",
    run: (z, json, txt) => {
      const code = node(
        join(TOOLS, "pass-measure.mjs"),
        [json],
        txt,
        passEnv(z),
        40,
      );
      if (!existsSync(json)) return 2;
      const judged = node(
        join(TOOLS, "pass-judge.mjs"),
        ["pass", json],
        `${txt}.judge`,
        { NUMBERS: z.numbers ? "1" : "" },
        2,
      );
      writeFileSync(
        txt,
        `${readFileSync(`${txt}.judge`, "utf8")}\n--- pass-measure.mjs's own output (exit ${code})\n${readFileSync(txt, "utf8")}`,
      );
      return code === 0 ? judged : 2;
    },
  },
];
for (const s of STEPS.filter((x) => wanted(x.step))) {
  const parts = [];
  for (const z of SIZES) {
    const tag = `${s.step}-${z.w}x${z.h}`;
    const ok = await served(branchHead);
    if (!ok) {
      verdict(s.step, z.name, 2, "served.mjs not OK");
      parts.push([z.name, "not run: served.mjs not OK"]);
      continue;
    }
    const t = Date.now();
    const code = s.run(z, join(OUT, `${tag}.json`), join(OUT, `${tag}.txt`));
    const txt = join(OUT, `${tag}.txt`);
    parts.push([
      `${z.name}${z.numbers ? " (numbers, not conditions)" : ""}: exit ${code}, ${minutes(Date.now() - t)}`,
      existsSync(txt) ? readFileSync(txt, "utf8") : "(no output)",
    ]);
    // (At 2560x1440 and 3440x1440 a step does not fail by its numbers: its
    // own last line says whether they would have met the conditions.)
    const last = existsSync(txt)
      ? (
          readFileSync(txt, "utf8").match(
            /^(?:card-measure \S+|pass): .*$/gm,
          ) ?? []
        ).pop()
      : undefined;
    verdict(
      s.step,
      z.name,
      code === 0 ? 0 : code === 1 ? 1 : 2,
      `${minutes(Date.now() - t)}${z.numbers && last ? `; numbers: ${last}` : ""}`,
    );
  }
  await served(branchHead);
  record(s.step, header(s.what), parts);
}

// --- 7. npm run check whole.
if (CHECK) {
  await unserve();
  const file = join(OUT, "check.txt");
  const t = Date.now();
  const code = run("npm", ["run", "check"], file, {}, 150);
  const text = readFileSync(file, "utf8");
  const summary = text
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
    `B2 part 5's night: npm run check whole (the lint, the type check, the unit tests, the lettering, the notices, the end-to-end tests on the labs build and on the production build, scene 1's regression among them), on the branch at ${branchHead}; exit ${code}, ${minutes(Date.now() - t)}. Its full output: .claude/night/${RUN}/check.txt.`,
    [["its lines of results", summary || text.slice(-4000)]],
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
