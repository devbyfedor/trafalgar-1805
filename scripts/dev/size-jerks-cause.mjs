// Session 81 (the owner's order of 1 December 2026): the cause of the jerks
// of a drawing's size at 3440x1440, where B5's night found the branch's more
// than main's. One chain, so that nothing of one's own runs beside a pass
// and no git command lands on main's tree: main checked out, built, served
// and confirmed, the control pass held to the gate (pass-judge.mjs gate: not
// met, the chain goes back to the branch and stops, exit 3), then the passes
// asked for on main's build; back to the branch, built, served, confirmed,
// the same passes and the branch's own. Development only, not part of the
// site or the tests.
//   node scripts/dev/size-jerks-cause.mjs [--out=<folder under .claude>]
//     [--runs=<name,...>] [--order=main,branch] [--no-control]
//     [--from=0.55] [--to=0.99] [--size=3440x1440@1]
// The runs (each a reader's pass, pass-measure.mjs PAGE=/ MODE=scroll, 300
// and 800 px/s both ways, over the same stretch of scene 3):
//   q0      the top rung pinned (?quality=0), as B5's night measured;
//   auto    no rung pinned: the chart's quality ladder runs as a reader's;
//   q3      the lowest rung pinned (?quality=3);
//   q0-nonames (the branch alone)  the top rung, the ships' names out of the
//           frame (HIDE=names).
// Every pass's JSON and output go to the folder (.claude/s81 by default,
// git-ignored); the summary, one line a pass, to its summary.txt.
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
const value = (name, d) =>
  args.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? d;
const OUT = join(root, ".claude", value("out", "s81"));
const TOOLS = join(root, ".claude", `${value("out", "s81")}-tools`);
mkdirSync(OUT, { recursive: true });
mkdirSync(TOOLS, { recursive: true });
const RUNS = value("runs", "q0,auto,q3,q0-nonames").split(",");
const ORDER = value("order", "main,branch").split(",");
const CONTROL = !args.includes("--no-control");
const FROM = value("from", "0.55");
const TO = value("to", "0.99");
const SIZE = value("size", "3440x1440@1").match(/^(\d+)x(\d+)@([\d.]+)$/);
if (!SIZE) throw new Error("a size is WxH@scale");
const BRANCH = "scene3-stage-b";
const PORT = 4180;
const BASE = `http://127.0.0.1:${PORT}`;
const LOG = join(OUT, "chain.log");
const stamp = () => new Date().toTimeString().slice(0, 8);
const log = (l) => {
  const line = `${stamp()} ${l}`;
  console.log(line);
  appendFileSync(LOG, `${line}\n`);
};
// The branch's tools, copied before main is checked out (main's tree has
// its own, older ones). They find the site's source two folders up, so the
// copy stands at the same depth as scripts/dev: .claude/<out>-tools.
for (const f of [
  "pass-measure.mjs",
  "pass-judge.mjs",
  "served.mjs",
  "build-stamp.mjs",
])
  copyFileSync(join(import.meta.dirname, f), join(TOOLS, f));
const git = (...a) => spawnSync("git", a, { cwd: root, encoding: "utf8" });
const head = () => git("rev-parse", "--short", "HEAD").stdout.trim();
const run = (cmd, argv, file, env = {}, limitMin = 30) => {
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
  return r.status;
};
const node = (script, argv, file, env, limitMin) =>
  run(process.execPath, [join(TOOLS, script), ...argv], file, env, limitMin);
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
        "served.mjs",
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
const served = async (commit) => {
  for (let k = 0; k < 20; k++) {
    const file = join(OUT, "served.txt");
    const code = node("served.mjs", [String(PORT), "."], file, {}, 2);
    const line = readFileSync(file, "utf8").trim().split("\n")[0];
    if (code === 0) return line.includes(`made from ${commit}`) ? line : null;
    await new Promise((r) => setTimeout(r, 1000));
  }
  return null;
};

if (git("branch", "--show-current").stdout.trim() !== BRANCH) {
  log(`not on ${BRANCH}: stop`);
  process.exit(2);
}
const dirty = git("status", "--porcelain")
  .stdout.split("\n")
  .filter((l) => l && !/desktop\.ini$/.test(l));
if (dirty.length) {
  log(`the tree is not clean: ${dirty.join("; ")}`);
  process.exit(2);
}
if (
  node("served.mjs", ["--free", String(PORT)], join(OUT, "free.txt"), {}, 1) !==
  0
) {
  log(`port ${PORT} is taken`);
  process.exit(2);
}
const passEnv = (w, h, s, from, to) => ({
  BASE,
  W: w,
  H: h,
  S: s,
  PAGE: "/",
  EXTRA: "&morning=scene",
  MODE: "scroll",
  FROM: from,
  TO: to,
  ALLOW_NO_CELL: "1",
  GPU_WINDOW: "both",
});
const VARIANTS = {
  q0: { QUALITY: "0" },
  auto: { QUALITY: "auto" },
  q3: { QUALITY: "3" },
  "q0-nonames": { QUALITY: "0", HIDE: "names" },
};
const f2 = (v) => (Number.isFinite(v) ? v.toFixed(2) : "-");
/** One line a way of a pass, from its JSON. */
const lines = (json) => {
  const r = JSON.parse(readFileSync(json, "utf8"));
  const out = [];
  let jerks = 0;
  let late = 0;
  let byClock = 0;
  let uneven = 0;
  let atRung = 0;
  for (const x of r.scroll ?? []) {
    const s = x.ships;
    jerks += s.sizeJerks;
    late += x.late;
    byClock += s.sizeJerksByClock;
    uneven += s.sizeJerksUneven;
    atRung += s.sizeJerksAtRung;
    out.push(
      `    ${x.speed} ${x.dir}: ${x.frames} frames, ${x.late} late, the chart's GPU p95 ${f2(x.gpuP95)} ms (its own drawing ${f2(x.gpuDraw?.p95)}), the main thread p95 ${f2(x.mainP95)}; jerks of size ${s.sizeJerks} (the largest ${s.maxSize.toFixed(3)}), of them ${s.sizeJerksUneven} at an uneven pair of intervals and ${s.sizeJerksAtRung} within 100 ms of a step of the ladder; by the clock ${s.sizeJerksByClock} (the largest ${s.maxSizeByClock.toFixed(3)}); frames off the beat ${s.unevenFrames} of ${s.frames}; of place ${s.jerks}, vanished ${s.vanished}; rung ${x.rungAtStart} to ${x.rungAtEnd}, steps: ${(x.rungs ?? []).map((c) => `${c.from}>${c.to} at ${c.screen.toFixed(2)}`).join(", ") || "none"}; jerks by half a screen: ${s.sizeJerkScreens.map(([a, c]) => `${a}: ${c}`).join(", ") || "none"}`,
    );
  }
  out.unshift(
    `  build ${r.buildId}, quality ${r.quality}: jerks of size ${jerks} over the ways run (${uneven} at an uneven pair of intervals, ${atRung} within 100 ms of a step of the ladder; by the clock ${byClock}), late frames ${late}`,
  );
  return out;
};
const summary = [];
const say = (l) => {
  summary.push(l);
  log(l);
  writeFileSync(join(OUT, "summary.txt"), `${summary.join("\n")}\n`);
};
let worst = 0;
for (const [i, ref] of ORDER.entries()) {
  const onMain = ref === "main";
  const tag = `${i + 1}-${ref}`;
  if (onMain) {
    const sw = git("checkout", "-q", "main");
    if (sw.status !== 0) {
      log(`checkout main failed: ${sw.stderr}`);
      process.exit(2);
    }
  }
  const commit = head();
  let stop = 0;
  try {
    const b = run("npm", ["run", "build"], join(OUT, `build-${tag}.txt`));
    const st =
      readFileSync(join(OUT, `build-${tag}.txt`), "utf8")
        .split("\n")
        .filter((l) => l.startsWith("build stamp"))
        .pop() ?? "";
    log(`${tag}: build exit ${b}; ${st}`);
    if (b !== 0) {
      worst = 2;
      continue;
    }
    serve();
    const first = await served(commit);
    if (!first) {
      log(`${tag}: served.mjs not OK of ${commit}`);
      worst = 2;
      continue;
    }
    say(`${tag} (${commit}): ${first}`);
    if (onMain && CONTROL && i === 0) {
      const json = join(OUT, "control-main.json");
      const code = node(
        "pass-measure.mjs",
        [json],
        join(OUT, "control-main.txt"),
        passEnv("1280", "720", "1.5", "-0.03", "0.99"),
        30,
      );
      const judge = join(OUT, "control-main-judge.txt");
      const gate = existsSync(json)
        ? node("pass-judge.mjs", ["gate", json], judge, {}, 2)
        : 2;
      say(
        `the control pass on main's build at 1280x720 at 1.5: pass-measure exit ${code}, gate exit ${gate}\n${existsSync(judge) ? readFileSync(judge, "utf8").trim() : "(no judgement)"}`,
      );
      if (gate !== 0) {
        stop = gate === 1 ? 3 : 2;
        continue;
      }
    }
    for (const name of RUNS) {
      if (name === "q0-nonames" && onMain) continue;
      const line = await served(commit);
      if (!line) {
        log(`${tag} ${name}: served.mjs not OK of ${commit}`);
        worst = 2;
        continue;
      }
      const json = join(OUT, `pass-${tag}-${name}.json`);
      const t = Date.now();
      const code = node(
        "pass-measure.mjs",
        [json],
        join(OUT, `pass-${tag}-${name}.txt`),
        { ...passEnv(SIZE[1], SIZE[2], SIZE[3], FROM, TO), ...VARIANTS[name] },
        40,
      );
      if (code !== 0 || !existsSync(json)) {
        worst = 2;
        say(`${tag} ${name}: pass-measure exit ${code}: BROKEN`);
        continue;
      }
      say(
        `${tag} ${name} (${SIZE[0]}, p ${FROM} to ${TO}, ${Math.round((Date.now() - t) / 1000)} s):\n${lines(json).join("\n")}`,
      );
    }
    const after = await served(commit);
    log(`${tag}: served.mjs after: ${after ?? "NOT OK"}`);
    if (!after) worst = 2;
  } finally {
    await unserve();
    if (onMain) {
      const back = git("switch", "-q", BRANCH);
      log(`back to ${BRANCH}: ${back.status === 0 ? "done" : back.stderr}`);
      if (back.status !== 0) process.exit(2);
    }
    if (stop) {
      log(
        `the gate: the machine is not quiet (exit ${stop}); nothing measured`,
      );
      process.exit(stop);
    }
  }
}
// Leave the branch's build in out/ whatever was built last.
if (ORDER.at(-1) !== "branch") {
  const last = run("npm", ["run", "build"], join(OUT, "build-last-branch.txt"));
  log(`the branch built again for out/: exit ${last}`);
}
log(`size-jerks-cause ends: exit ${worst}`);
process.exit(worst);
