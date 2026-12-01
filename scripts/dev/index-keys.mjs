// The index of the ships and the ships' cards by the keyboard alone, and
// what a screen reader is given (stage B, B3 part 2; the owner's points 2
// and 3; `src/scenes/03-fleets/shiplist/keys.ts`). Development only, not
// part of the site or the tests:
//   node scripts/dev/index-keys.mjs
// Needs a server with the production build (BASE, http://127.0.0.1:4180);
// confirm it with served.mjs first. SIZES the sizes as WxH@scale, comma
// separated (the four sizes); ALL=0 skips the 60 opened one by one at
// 1280x720; A11Y=0 skips the accessibility trees; FRAMES a folder for the
// frames of the focus marks at 1280x720 (none without it); OUT the folder
// for the trees (docs/research/scene-03/measurements); BUILT the served
// build's commit, named in the trees. Exit 1 on any failure. No timing.
//
// At 1280x720 at 1.5, every one of the 60 by the keyboard alone, from the
// British pass (screen 10.8), and the eight the passes never show again
// from the review's first screens (9.7): with nothing focused, Tab reaches
// the running head, which shows its focus, the page unmoved; Enter opens
// the index; the arrows (from where the focus is, or from Home or End) go
// to her name; Enter flies to her and opens her card; it is hers (her id,
// her printed name), its focus on the card itself, shown by its third rule
// (the owner's edit of 30 November 2026, B5 part 1: not on "Close"); the
// arrows, the space bar and Page Down leave it open and the page unmoved;
// Tab goes to its "Close", shown, and Tab and Shift+Tab keep the focus in
// it; the arrows on "Close" leave it open; Escape closes it, or, for every
// other ship, the space bar on "Close", as on any button; the camera is
// back, the scroll where it was, and the focus on the running head, shown.
// At each size: the index opened by the keyboard; the focus mark drawn on
// the running head, on a name, on a card itself and on its "Close" (the
// rule each draws, and its pixels against the same thing unfocused); the
// index's leaf and the card's whole in the frame; outside the review (9.0,
// 16.9) Tab does not reach the running head.
// The trees (A11Y): the index's dialog with its three lists and 60 names,
// the six ships of three shared names told apart; the card's dialog of each
// of the six, her name, nation and description; the phones' list (390x844,
// touch) with two of them unfolded: by Playwright's `ariaSnapshot` and
// CDP's `Accessibility.getFullAXTree`, written as
// b3p2-a11y-index.txt, -card.txt and -phones.txt.
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { chromium } from "@playwright/test";
import { build } from "esbuild";
import sharp from "sharp";

const ROOT = path.resolve(import.meta.dirname, "..", "..");
const base = process.env.BASE ?? "http://127.0.0.1:4180";
const all = process.env.ALL !== "0";
const a11y = process.env.A11Y !== "0";
const frames = process.env.FRAMES ? path.resolve(process.env.FRAMES) : null;
const outDir = path.resolve(
  process.env.OUT ??
    path.join(ROOT, "docs", "research", "scene-03", "measurements"),
);
const sizes = (
  process.env.SIZES ?? "1280x720@1.5,1920x1080@1,2560x1440@1,3440x1440@1"
)
  .split(",")
  .map((s) => {
    const m = s.match(/^(\d+)x(\d+)(?:@([\d.]+))?$/);
    if (!m) throw new Error(`a size is WxH@scale, not "${s}"`);
    return { w: Number(m[1]), h: Number(m[2]), scale: Number(m[3] ?? 1) };
  });
const FLEETS_LENGTH = 18;
/** The British pass, where the 60 are opened from. */
const FROM = 10.8;
/** The review's first screens, where the eight the passes never show are in the frame. */
const EARLY = 9.7;
/** Outside the review, before and after it (as index-check.mjs). */
const OUTSIDE = [9.0, 16.9];
const UNSEEN = [
  "neptuno",
  "scipion",
  "intrepide",
  "formidable",
  "duguay-trouin",
  "mont-blanc",
  "spartiate",
  "africa",
];
const TWINS = [
  "neptune-gb",
  "neptune-fr",
  "achille-gb",
  "achille-fr",
  "swiftsure-gb",
  "swiftsure-fr",
];
/** The keys a reader reads an open card with: none may close it or scroll the page. */
const READING = ["ArrowDown", "ArrowUp", " ", "PageDown"];

// The index's entries and the cards as the site makes them.
const bundled = await build({
  stdin: {
    contents: `export { indexGroups } from "./src/scenes/03-fleets/shiplist/entries";
export { shipCards } from "./src/scenes/03-fleets/cards/card";`,
    resolveDir: ROOT,
    loader: "ts",
  },
  bundle: true,
  write: false,
  format: "esm",
  platform: "node",
  tsconfig: path.join(ROOT, "tsconfig.json"),
  logLevel: "silent",
});
const { indexGroups, shipCards } = await import(
  `data:text/javascript;base64,${Buffer.from(bundled.outputFiles[0].text).toString("base64")}`
);
const expected = indexGroups().flatMap((g) => g.entries);
if (expected.length !== 60)
  throw new Error(`the index has ${expected.length} entries, not 60`);
const entryOf = new Map(expected.map((e) => [e.id, e]));
const cardOf = new Map(shipCards().map((c) => [c.id, c]));
for (const id of [...UNSEEN, ...TWINS])
  if (!entryOf.has(id)) throw new Error(`no ship of the line ${id}`);

const browser = await chromium.launch({ channel: "chromium" });
/** The trees' source line: the script, the server, the build (BUILT, its commit, as served.mjs confirmed it), the day and the browser. */
const made = `# scripts/dev/index-keys.mjs on ${base}${process.env.BUILT ? `, the production build of ${process.env.BUILT}` : ""}, ${new Date().toISOString().slice(0, 10)}; headless Chromium ${browser.version()}`;
let failed = 0;
const fail = (line) => {
  failed++;
  console.log(`  FAILED: ${line}`);
};
const until = (page, fn, arg, timeout = 30_000) =>
  page.waitForFunction(fn, arg, { timeout }).then(
    () => true,
    () => false,
  );

async function toScreen(page, screen) {
  await page.evaluate((q) => window.__fleets.jump(q), screen / FLEETS_LENGTH);
  await page.waitForFunction(
    () => {
      const st = window.__fleets.state();
      return st.made && st.active;
    },
    null,
    { timeout: 120_000 },
  );
  await page.waitForTimeout(1500);
  await page.waitForFunction(
    () => {
      const s = window.__fleets.sprites;
      return !s || (s.queued === 0 && s.inFlight === 0);
    },
    null,
    { timeout: 60_000 },
  );
  await page.waitForTimeout(300);
}

/** The focused element: its `data-el`, its ship, whether it shows the focus, and the rule under it. */
function focused(page) {
  return page.evaluate(() => {
    const a = document.activeElement;
    const s = a ? getComputedStyle(a) : null;
    return {
      el: a?.getAttribute("data-el") ?? a?.tagName ?? null,
      ship: a?.getAttribute("data-ship") ?? null,
      visible: a?.matches(":focus-visible") ?? false,
      line: s?.textDecorationLine ?? null,
      style: s?.textDecorationStyle ?? null,
      // A card's leaf focused by the keyboard: its mark, a third rule.
      keyed: a?.hasAttribute("data-keyed") ?? false,
      rule: (() => {
        const r = a?.querySelector?.("[data-el=leaf-focus]");
        return r ? Number(getComputedStyle(r).opacity) : null;
      })(),
    };
  });
}

/** Where the page stands: its scroll and scene 3's screen. */
const place = (page) =>
  page.evaluate(() => ({
    y: window.scrollY,
    s: window.__fleets.state().screens,
  }));

/** The camera of the frame last drawn (the eye, the aim, the lens). */
async function camera(page) {
  await page.evaluate(() => window.__fleets.flight(true));
  await page.evaluate(
    () =>
      new Promise((r) =>
        requestAnimationFrame(() =>
          requestAnimationFrame(() => requestAnimationFrame(r)),
        ),
      ),
  );
  const f = await page.evaluate(() => window.__fleets.flight(false));
  return f.length ? f[f.length - 1].slice(2, 9) : null;
}

const indexIn = (page) =>
  until(page, () => {
    const leaf = document.querySelector("[data-el=ship-index]");
    return (
      window.__fleetsIndex?.state().shown &&
      leaf &&
      Number(getComputedStyle(leaf).opacity) > 0.999
    );
  });

const cardLaid = (page, id) =>
  until(
    page,
    (id) => {
      const leaf = document.querySelector("[data-el=ship-card]");
      return (
        window.__fleets.card().placed &&
        leaf?.getAttribute("data-ship") === id &&
        Number(getComputedStyle(leaf).opacity) > 0.999
      );
    },
    id,
    60_000,
  );

const cardGone = (page) =>
  until(page, () => {
    const c = window.__fleets.card();
    return (
      c.phase === 0 &&
      !c.held &&
      c.id === null &&
      document.querySelector("[data-el=ship-card]") === null
    );
  });

/** With nothing focused (the reader in the scene), Tab: the running head, its focus shown, the page unmoved; null or what went wrong. */
async function tabToHead(page) {
  const before = await place(page);
  await page.evaluate(() => {
    const a = document.activeElement;
    if (a && a !== document.body) a.blur();
  });
  await page.keyboard.press("Tab");
  const f = await focused(page);
  const after = await place(page);
  const problems = [];
  if (f.el !== "index-word") problems.push(`Tab went to ${f.el}`);
  else if (!f.visible) problems.push("the running head's focus does not show");
  else if (f.style !== "double")
    problems.push(`the running head's rule is ${f.style}, not doubled`);
  if (after.y !== before.y)
    problems.push(`Tab moved the page by ${after.y - before.y} px`);
  return problems.length ? problems.join("; ") : null;
}

/** The arrows (from where the focus is, from Home or from End, the fewest presses) to her name; null or what went wrong. */
async function arrowTo(page, id) {
  const t = expected.findIndex((e) => e.id === id);
  const c = await page.evaluate(() =>
    [...document.querySelectorAll("[data-el=ship-index-name]")].indexOf(
      document.activeElement,
    ),
  );
  if (c < 0) return "the focus is not on a name";
  const ways = [
    { first: null, n: t - c },
    { first: "Home", n: t },
    { first: "End", n: t - 59 },
  ].sort(
    (a, b) =>
      (a.first ? 1 : 0) + Math.abs(a.n) - (b.first ? 1 : 0) - Math.abs(b.n),
  );
  const way = ways[0];
  if (way.first) await page.keyboard.press(way.first);
  for (let k = 0; k < Math.abs(way.n); k++)
    await page.keyboard.press(way.n > 0 ? "ArrowDown" : "ArrowUp");
  const f = await focused(page);
  if (f.ship !== id) return `the arrows reached ${f.ship}, not ${id}`;
  if (!f.visible || f.line !== "underline")
    return `her name's focus does not show (${f.line}, focus-visible ${f.visible})`;
  return null;
}

/** One ship by the keyboard alone, from the screen the page is at, her card closed by Escape or by the space bar on its "Close" (`closeBy`); null or what went wrong. */
async function byKeys(page, id, closeBy = "Escape") {
  const problems = [];
  const before = await place(page);
  const view = await camera(page);
  const head = await tabToHead(page);
  if (head) return head;
  await page.keyboard.press("Enter");
  if (!(await indexIn(page)))
    return "Enter on the running head did not open the index";
  const way = await arrowTo(page, id);
  if (way) {
    await page.keyboard.press("Escape");
    await until(page, () => !window.__fleets.card().held);
    return way;
  }
  await page.keyboard.press("Enter");
  if (!(await cardLaid(page, id))) {
    const card = await page.evaluate(() => window.__fleets.card());
    await page.keyboard.press("Escape");
    await until(page, () => !window.__fleets.card().held);
    return `Enter on her name did not lay her card (${JSON.stringify(card)})`;
  }
  const got = await page.evaluate(() => {
    const leaf = document.querySelector("[data-el=ship-card]");
    return {
      id: window.__fleets.card().id,
      ship: leaf.getAttribute("data-ship"),
      name: leaf
        .querySelector("[data-card-row=name]")
        ?.firstChild?.textContent?.trim(),
      index: document.querySelector("[data-el=ship-index]") !== null,
    };
  });
  if (got.id !== id || got.ship !== id)
    problems.push(`the card open is ${got.id} (${got.ship})`);
  if (got.name !== entryOf.get(id).name)
    problems.push(`her card prints "${got.name}"`);
  if (got.index) problems.push("the index is still on the page");
  let f = await focused(page);
  if (f.el !== "ship-card" || f.ship !== id || !f.keyed || f.rule !== 1)
    problems.push(
      `the card's focus: ${f.el} ${f.ship}, marked ${f.keyed}, its rule ${f.rule}`,
    );
  for (const key of READING) {
    await page.keyboard.press(key);
    await page.waitForTimeout(150);
    const c = await page.evaluate(() => window.__fleets.card());
    const at = await place(page);
    if (c.id !== id || !c.placed)
      problems.push(`${JSON.stringify(key)} closed the card`);
    if (at.y !== before.y || Math.abs(at.s - before.s) > 1e-9)
      problems.push(`${JSON.stringify(key)} moved the page`);
  }
  for (const key of ["Tab", "Shift+Tab"]) {
    await page.keyboard.press(key);
    f = await focused(page);
    if (f.el !== "ship-card-close")
      problems.push(`${key} took the focus to ${f.el}`);
    else if (!f.visible || f.line !== "underline")
      problems.push(`after ${key} the focus on "Close" does not show`);
  }
  // On "Close" the arrows still read the card: open, the page unmoved.
  for (const key of ["ArrowDown", "ArrowUp", "PageDown"]) {
    await page.keyboard.press(key);
    await page.waitForTimeout(150);
    const c = await page.evaluate(() => window.__fleets.card());
    const at = await place(page);
    if (c.id !== id || !c.placed)
      problems.push(`${JSON.stringify(key)} on "Close" closed the card`);
    if (at.y !== before.y || Math.abs(at.s - before.s) > 1e-9)
      problems.push(`${JSON.stringify(key)} on "Close" moved the page`);
  }
  // Escape; or the space bar on "Close", which presses it as any button.
  await page.keyboard.press(closeBy === "Space" ? " " : "Escape");
  if (!(await cardGone(page)))
    problems.push(
      closeBy === "Space"
        ? 'the space bar on "Close" did not close her card'
        : "Escape did not close her card",
    );
  const back = await until(
    page,
    () => document.activeElement?.getAttribute("data-el") === "index-word",
    null,
    10_000,
  );
  f = await focused(page);
  if (!back) problems.push(`the focus went back to ${f.el}`);
  else if (!f.visible || f.style !== "double")
    problems.push("the running head's focus does not show after her card");
  const after = await place(page);
  if (after.y !== before.y)
    problems.push(`the scroll moved from ${before.y} to ${after.y}`);
  if (Math.abs(after.s - before.s) > 1e-9)
    problems.push(`the screen moved from ${before.s} to ${after.s}`);
  const there = await camera(page);
  if (!view || !there) problems.push("no camera read");
  else if (view.some((v, k) => Math.abs(v - there[k]) > 1e-9))
    problems.push(
      `the camera is not back (${view.map((v, k) => (there[k] - v).toExponential(1)).join(", ")})`,
    );
  return problems.length ? problems.join("; ") : null;
}

/** Pixels that differ between two shots (any channel by more than 24 of 255). */
async function differ(a, b) {
  const [x, y] = await Promise.all(
    [a, b].map((s) => sharp(s).removeAlpha().raw().toBuffer()),
  );
  let n = 0;
  for (let i = 0; i < x.length; i += 3)
    if (
      Math.abs(x[i] - y[i]) > 24 ||
      Math.abs(x[i + 1] - y[i + 1]) > 24 ||
      Math.abs(x[i + 2] - y[i + 2]) > 24
    )
      n++;
  return n;
}

/**
 * The focus mark of the focused word, in pixels: the word focused against
 * it unfocused (blurred; then focused again by the keys `again` presses),
 * and the noise of two unfocused shots. Writes the focused frame and a crop
 * of it where `shot` is given. Null or what went wrong.
 */
async function mark(page, what, again, shot) {
  const clip = await page.evaluate(() => {
    const a = document.activeElement;
    const r = a.getBoundingClientRect();
    const em = Number.parseFloat(getComputedStyle(a).fontSize);
    const x = Math.max(0, Math.floor(r.left - 4));
    const y = Math.max(0, Math.floor(r.top - 4));
    return {
      x,
      y,
      width: Math.min(window.innerWidth - x, Math.ceil(r.width + 8)),
      height: Math.min(
        window.innerHeight - y,
        Math.ceil(r.height + 0.6 * em + 8),
      ),
    };
  });
  const was = await focused(page);
  const on = await page.screenshot({ clip });
  if (shot) {
    await page.screenshot({ path: `${shot}.png` });
    await sharp(on)
      .resize({ width: clip.width * 4, kernel: "nearest" })
      .toFile(`${shot}-crop.png`);
  }
  await page.evaluate(() => document.activeElement?.blur());
  await page.waitForTimeout(120);
  const off = await page.screenshot({ clip });
  await page.waitForTimeout(120);
  const off2 = await page.screenshot({ clip });
  const marked = await differ(on, off);
  const noise = await differ(off, off2);
  await again();
  const now = await focused(page);
  if (now.el !== was.el || now.ship !== was.ship || !now.visible)
    return `${what}: the keys did not give the focus back (${now.el} ${now.ship})`;
  console.log(
    `    ${what}: its focus mark ${marked} device px against it unfocused (noise ${noise})`,
  );
  if (marked < 30 + 3 * noise)
    return `${what}: its focus mark is not drawn (${marked} px, noise ${noise})`;
  return null;
}

/**
 * The focus mark of a card focused by the keyboard, in pixels: its leaf with
 * the focus on it against it blurred, and the noise of two blurred shots.
 * Leaves the focus on nothing (Tab then goes to its "Close"). Null or what
 * went wrong.
 */
async function cardMark(page, shot) {
  const f = await focused(page);
  if (f.el !== "ship-card" || !f.keyed || f.rule !== 1)
    return `the card's focus is on ${f.el}, marked ${f.keyed}, its rule ${f.rule}`;
  const clip = await page.evaluate(() => {
    const r = document.activeElement.getBoundingClientRect();
    const x = Math.max(0, Math.floor(r.left - 4));
    const y = Math.max(0, Math.floor(r.top - 4));
    return {
      x,
      y,
      width: Math.min(window.innerWidth - x, Math.ceil(r.width + 8)),
      height: Math.min(window.innerHeight - y, Math.ceil(r.height + 8)),
    };
  });
  const on = await page.screenshot({ clip });
  if (shot) {
    await page.screenshot({ path: `${shot}.png` });
    const meta = await sharp(on).metadata();
    const cw = Math.min(meta.width, 330);
    const ch = Math.min(meta.height, 240);
    await sharp(on)
      .extract({ left: 0, top: 0, width: cw, height: ch })
      .resize({ width: cw * 4, kernel: "nearest" })
      .toFile(`${shot}-crop.png`);
  }
  await page.evaluate(() => document.activeElement?.blur());
  await page.waitForTimeout(120);
  const off = await page.screenshot({ clip });
  await page.waitForTimeout(120);
  const off2 = await page.screenshot({ clip });
  const marked = await differ(on, off);
  const noise = await differ(off, off2);
  console.log(
    `    the card itself: its focus mark ${marked} device px against it unfocused (noise ${noise})`,
  );
  if (marked < 30 + 3 * noise)
    return `the card itself: its focus mark is not drawn (${marked} px, noise ${noise})`;
  return null;
}

/** The open leaf's box within the frame (the stage's own size); null or what went wrong. */
function whole(page, selector) {
  return page.evaluate((selector) => {
    const stage = document.querySelector("#fleets");
    const W = stage.clientWidth;
    const H = stage.clientHeight;
    const r = document.querySelector(selector).getBoundingClientRect();
    return r.left < 0 || r.top < 0 || r.right > W || r.bottom > H
      ? `${selector} ${[r.left, r.top, r.right, r.bottom].map((v) => v.toFixed(0)).join(",")} beyond the frame ${W}x${H}`
      : null;
  }, selector);
}

// ---- The accessibility trees: CDP's, as the browser gives it. ----

/** The subtree of each node `pick` chooses, as indented lines (ignored nodes skipped, their children kept). */
async function axTree(page, pick) {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Accessibility.enable");
  const { nodes } = await cdp.send("Accessibility.getFullAXTree");
  await cdp.detach();
  const byId = new Map(nodes.map((n) => [n.nodeId, n]));
  const lines = [];
  const text = (v) => (v?.value === undefined ? "" : String(v.value));
  const walk = (n, depth) => {
    // (Not the text's own boxes, which repeat its text line by line.)
    if (!n || text(n.role) === "InlineTextBox") return;
    let d = depth;
    if (!n.ignored) {
      const props = (n.properties ?? [])
        .filter((p) =>
          ["modal", "focused", "expanded", "level", "focusable"].includes(
            p.name,
          ),
        )
        .map((p) => `${p.name}=${text(p.value)}`);
      const name = text(n.name);
      const desc = text(n.description);
      lines.push(
        `${"  ".repeat(depth)}${text(n.role)}${name ? ` "${name}"` : ""}${desc ? ` description="${desc}"` : ""}${props.length ? ` [${props.join(", ")}]` : ""}`,
      );
      d = depth + 1;
    }
    for (const c of n.childIds ?? []) walk(byId.get(c), d);
  };
  for (const n of nodes) if (!n.ignored && pick(n, text)) walk(n, 0);
  return lines;
}

async function trees(page) {
  mkdirSync(outDir, { recursive: true });
  const head = (title) => `# ${title}\n${made}\n\n`;
  // The index, opened by the keyboard.
  await toScreen(page, FROM);
  const problem = await tabToHead(page);
  if (problem) fail(`trees: ${problem}`);
  await page.keyboard.press("Enter");
  if (!(await indexIn(page))) {
    fail("trees: the index did not open");
    return;
  }
  const snap = await page.locator("[data-el=ship-index]").ariaSnapshot();
  const cdp = await axTree(
    page,
    (n, t) => t(n.role) === "dialog" && t(n.name) === "The ships of the line",
  );
  writeFileSync(
    path.join(outDir, "b3p2-a11y-index.txt"),
    `${head("The index of the ships' leaf, opened by the keyboard at screen 10.8, 1280x720")}## Playwright, locator("[data-el=ship-index]").ariaSnapshot()\n\n${snap}\n\n## CDP, Accessibility.getFullAXTree: the dialog's subtree\n\n${cdp.join("\n")}\n`,
  );
  // Its lists, names and the six, from the tree itself.
  const names = cdp.filter((l) => /^\s*button "/.test(l));
  const lists = cdp.filter((l) => /^\s*list\b/.test(l)).length;
  const items = cdp.filter((l) => /^\s*listitem\b/.test(l)).length;
  const said = names.map((l) => /button "([^"]*)"/.exec(l)?.[1]);
  const twins = TWINS.map((id) => {
    const e = entryOf.get(id);
    return `${e.name}, ${e.nation}`;
  });
  const missing = twins.filter((s) => said.filter((x) => x === s).length !== 1);
  console.log(
    `  trees: the index's dialog has ${lists} lists, ${items} list items, ${names.length} buttons (60 names and "Close"), ${new Set(said).size} names told apart; the six: ${twins.join(" / ")}`,
  );
  if (
    lists !== 3 ||
    items !== 60 ||
    names.length !== 61 ||
    new Set(said).size !== 61
  )
    fail("trees: the index's dialog is not three lists of 60 names told apart");
  if (missing.length) fail(`trees: not once each: ${missing.join(", ")}`);
  if (!cdp[0]?.includes("modal=true"))
    fail("trees: the index's dialog is not modal");
  await page.keyboard.press("Escape");
  await until(page, () => !window.__fleets.card().held);
  // The six's cards, each opened by the keyboard from the index.
  const parts = [];
  for (const id of TWINS) {
    const e = entryOf.get(id);
    const card = cardOf.get(id);
    await toScreen(page, FROM);
    await tabToHead(page);
    await page.keyboard.press("Enter");
    await indexIn(page);
    const way = await arrowTo(page, id);
    if (way) {
      fail(`trees, ${id}: ${way}`);
      continue;
    }
    await page.keyboard.press("Enter");
    if (!(await cardLaid(page, id))) {
      fail(`trees, ${id}: her card did not open`);
      continue;
    }
    const label = `${e.name}, ${e.nation}`;
    const snap = await page.locator("[data-el=ship-card]").ariaSnapshot();
    const tree = await axTree(
      page,
      (n, t) => t(n.role) === "dialog" && t(n.name) === label,
    );
    const top = tree[0] ?? "";
    const desc = /description="([^"]*)"/.exec(top)?.[1] ?? "";
    console.log(
      `  trees: ${id}: the dialog "${label}"${top.includes("modal=true") ? ", modal" : ""}, its description ${desc.length} characters, from "${desc.slice(0, 40)}"`,
    );
    if (!top) fail(`trees, ${id}: no dialog named "${label}"`);
    else {
      if (!top.includes("modal=true")) fail(`trees, ${id}: not modal`);
      if (!desc.startsWith(`${card.rate} ${card.captain}`))
        fail(`trees, ${id}: her description is not her card's text`);
      if (!desc.includes(card.battle))
        fail(`trees, ${id}: her description lacks her battle`);
    }
    parts.push(
      `## ${label} (${id})\n\n### Playwright, locator("[data-el=ship-card]").ariaSnapshot()\n\n${snap}\n\n### CDP, Accessibility.getFullAXTree: the dialog's subtree\n\n${tree.join("\n")}\n`,
    );
    await page.keyboard.press("Escape");
    await cardGone(page);
  }
  writeFileSync(
    path.join(outDir, "b3p2-a11y-card.txt"),
    `${head("The cards of the six ships of three shared names, each opened by the keyboard from the index at screen 10.8, 1280x720")}${parts.join("\n")}`,
  );
}

async function phones() {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 3,
    isMobile: true,
    hasTouch: true,
  });
  const page = await context.newPage();
  await page.goto(`${base}/`, { waitUntil: "load" });
  await page.locator("[data-ship-list]").waitFor({ timeout: 60_000 });
  // Two of the six unfolded by a tap.
  for (const id of ["neptune-gb", "neptune-fr"]) {
    const b = page.locator(`[data-list-ship="${id}"] button[aria-expanded]`);
    await b.scrollIntoViewIfNeeded();
    await b.tap();
    await page.locator(`[data-list-card="${id}"]`).waitFor();
  }
  const snap = await page.locator("[data-ship-list]").ariaSnapshot();
  const tree = await axTree(
    page,
    (n, t) => t(n.role) === "region" && t(n.name) === "The ships of the line",
  );
  const said = tree
    .map((l) => /^\s*button "([^"]*)"/.exec(l)?.[1])
    .filter((s) => s && s !== "Close");
  const twins = TWINS.map((id) => {
    const e = entryOf.get(id);
    return `${e.name}, ${e.nation}`;
  });
  const regions = tree.filter((l) =>
    /^\s*region "Neptune, (British|French)"/.test(l),
  ).length;
  console.log(
    `  trees: the phones' list: ${said.length} names, ${new Set(said).size} told apart; the six once each: ${twins.every((s) => said.filter((x) => x === s).length === 1)}; the two cards unfolded labelled "Neptune, British" and "Neptune, French": ${regions}`,
  );
  if (said.length !== 60 || new Set(said).size !== 60)
    fail("trees: the phones' list's 60 names are not told apart");
  if (!twins.every((s) => said.filter((x) => x === s).length === 1))
    fail("trees: the phones' list does not tell the six apart");
  if (regions !== 2)
    fail("trees: the unfolded cards are not labelled by name and nation");
  writeFileSync(
    path.join(outDir, "b3p2-a11y-phones.txt"),
    `# The list of the ships on a phone (390x844, touch), the Neptune and the Neptune unfolded by a tap\n${made}\n\n## Playwright, locator("[data-ship-list]").ariaSnapshot()\n\n${snap}\n\n## CDP, Accessibility.getFullAXTree: the list's region\n\n${tree.join("\n")}\n`,
  );
  await context.close();
}

for (const { w, h, scale } of sizes) {
  console.log(`${w}x${h}@${scale}:`);
  const context = await browser.newContext({
    viewport: { width: w, height: h },
    deviceScaleFactor: scale,
  });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto(`${base}/?quality=0`);
  await page.waitForFunction(
    () =>
      window.__road?.ready === true &&
      window.__fleets?.ready === true &&
      window.__fleetsIndex !== undefined,
    null,
    { timeout: 240_000 },
  );
  const big = w === 1280;
  if (big && frames) mkdirSync(frames, { recursive: true });
  const shot = (name) =>
    big && frames ? path.join(frames, `${w}x${h}-${name}`) : null;
  // The marks, the leaves whole: the running head, a name, "Close".
  await toScreen(page, FROM);
  const y0 = (await place(page)).y;
  let problem = await tabToHead(page);
  if (problem) fail(`${w}x${h}: ${problem}`);
  else {
    const tab = () => page.keyboard.press("Tab");
    problem = await mark(page, "the running head", tab, shot("head-focused"));
    if (problem) fail(`${w}x${h}: ${problem}`);
    await page.keyboard.press("Enter");
    if (!(await indexIn(page))) fail(`${w}x${h}: Enter did not open the index`);
    else {
      problem = await whole(page, "[data-el=ship-index]");
      if (problem) fail(`${w}x${h}: ${problem}`);
      // (A name in the allied line's second column, by the arrows.)
      problem = await arrowTo(page, "africa");
      if (problem) fail(`${w}x${h}: ${problem}`);
      else {
        // (Blurred, the index's Tab gives the focus to its first name: the
        // arrows bring it back to her.)
        problem = await mark(page, "a name in the index", async () => {
          await tab();
          await arrowTo(page, "africa");
        });
        if (problem) fail(`${w}x${h}: ${problem}`);
        if (shot("name-focused")) {
          await page.screenshot({ path: `${shot("name-focused")}.png` });
          const crop = await page.evaluate(() => {
            const r = document.activeElement.getBoundingClientRect();
            return {
              x: Math.max(0, Math.floor(r.left - 40)),
              y: Math.max(0, Math.floor(r.top - 30)),
              width: Math.ceil(r.width + 120),
              height: Math.ceil(r.height + 60),
            };
          });
          const c = await page.screenshot({ clip: crop });
          await sharp(c)
            .resize({ width: crop.width * 3, kernel: "nearest" })
            .toFile(`${shot("name-focused")}-crop.png`);
        }
        await page.keyboard.press("Enter");
        if (!(await cardLaid(page, "africa")))
          fail(`${w}x${h}: Enter on the Africa's name did not lay her card`);
        else {
          problem = await whole(page, "[data-el=ship-card]");
          if (problem) fail(`${w}x${h}: ${problem}`);
          // The card itself, where its focus stands as it opens; then Tab
          // to its "Close".
          problem = await cardMark(page, shot("card-focused"));
          if (problem) fail(`${w}x${h}: ${problem}`);
          await tab();
          problem = await mark(
            page,
            "the card's Close",
            tab,
            shot("close-focused"),
          );
          if (problem) fail(`${w}x${h}: ${problem}`);
          await page.keyboard.press("Escape");
          if (!(await cardGone(page)))
            fail(`${w}x${h}: Escape did not close her card`);
          const f = await until(
            page,
            () =>
              document.activeElement?.getAttribute("data-el") === "index-word",
            null,
            10_000,
          );
          if (!f)
            fail(`${w}x${h}: the focus did not come back to the running head`);
        }
      }
    }
  }
  if ((await place(page)).y !== y0) fail(`${w}x${h}: the scroll moved`);
  console.log(`  ${w}x${h}: the marks and the leaves checked`);
  // Outside the review the running head is hidden and takes no focus.
  for (const screen of OUTSIDE) {
    await toScreen(page, screen);
    await page.evaluate(() => document.activeElement?.blur());
    await page.keyboard.press("Tab");
    const f = await focused(page);
    if (f.el === "index-word")
      fail(`${w}x${h}: screen ${screen}: Tab focused the running head`);
  }
  console.log(
    `  ${w}x${h}: outside the review (${OUTSIDE.join(", ")}) Tab does not reach the running head`,
  );
  // Every one of the 60, and the eight again from the review's first screens.
  if (big && all) {
    for (const [screen, ids] of [
      [FROM, expected.map((e) => e.id)],
      [EARLY, UNSEEN],
    ]) {
      await toScreen(page, screen);
      let bad = 0;
      let turn = 0;
      for (const id of ids) {
        // (Every other card closed by the space bar on its "Close".)
        const p = await byKeys(page, id, turn++ % 2 ? "Space" : "Escape");
        if (p) {
          bad++;
          fail(`screen ${screen}, ${id}: ${p}`);
        }
      }
      console.log(
        `  ${w}x${h}: ${ids.length} cards opened by the keyboard alone from screen ${screen}, ${bad} failed`,
      );
    }
  }
  if (big && a11y) {
    await trees(page);
    await phones();
  }
  if (errors.length) fail(`${w}x${h}: page errors: ${errors.join("; ")}`);
  await context.close();
}
await browser.close();
if (failed) {
  console.error(`index-keys: ${failed} failed`);
  process.exit(1);
}
console.log(
  'index-keys: every card asked for opened by the keyboard alone, its focus on the card itself and shown, and closed by Escape or by the space bar on its "Close" in turn, the page unmoved, the camera back, the focus on the running head and shown; the focus marks drawn at each size; the trees as written',
);
