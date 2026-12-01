// The index of the ships (stage B, B3), opened by its word (the running
// head, the one way left by the owner's answer 1 of B3 part 2), at the four
// sizes (development only, not part of the site or
// the tests):
//   node scripts/dev/index-check.mjs
// Needs a server with the production build (BASE, http://127.0.0.1:4180);
// confirm it with served.mjs first. SIZES the sizes as WxH@scale, comma
// separated (the four sizes); ALL=0 skips the 60
// names opened one by one at 1280x720 (ALL=1 by default). Exit 1 on any
// failure. No timing.
//
// For each size, at several screens through the review:
// - the opening word shows and takes a real mouse click (`page.mouse.click`
//   at its middle), and the index opens;
// - its leaf lies whole within the frame (the stage's own width, which a
//   classic scroll bar narrows), its rows within it, no name on two lines;
//   its box does not meet the chapter marker's;
// - each name a target at least 24 px tall, the rows at least 24 px apart
//   (before publication, the owner's order of 1 December 2026), and "Close"
//   24 px tall or 12 px from every name (WCAG 2.5.8's spacing);
// - where its box meets the caption card's (the date line and the caption,
//   with any caption that runs below the card's box), the caption and the
//   date line are gone while it is open (their strength at most 0.01), with
//   scene 2's scrims under them; where it does not, the caption stays as it
//   was; closed, the caption is back as it was;
// - it lists the 60 ships of the line in the data module's order, each her
//   module's very name (`shiplist/entries.ts`, bundled here);
// - the keyboard's focus is in it;
// - it closes, by "Close", Escape, a click on open sea and a turn of the
//   wheel in turn, and the page's scroll is where it was.
// Outside the review no opening word shows and the index does not open.
// At 1280x720 at 1.5: every one of the 60 opened by
// a real click on her name in the index from one point of the British pass,
// her card's ship and printed name hers, her leaf whole in the frame, then
// closed by Escape with the camera back and the scroll where it was before
// the next; then the eight ships the passes never show and four far ones
// from four other points of the review.
import path from "node:path";
import { chromium } from "@playwright/test";
import { build } from "esbuild";

const ROOT = path.resolve(import.meta.dirname, "..", "..");
const base = process.env.BASE ?? "http://127.0.0.1:4180";
const variants = ["margin"];
const all = process.env.ALL !== "0";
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
/** Where the index is opened and measured: through the review. */
const SCREENS = {
  margin: [9.7, 10.8, 12.6, 14.0, 15.7, 16.1],
};
/** Where no opening word may show. */
const OUTSIDE = {
  margin: [9.0, 16.9],
};
/** The one point of the British pass the 60 are opened from. */
const FROM = 10.8;
/** The eight ships the passes never show and four far ones, from four other points: the review's first screens, the Victory's close-up, the allied pass, the Santísima Trinidad's close-up. */
const OTHERS = [
  [9.7, ["neptuno", "spartiate", "berwick"]],
  [12.6, ["scipion", "africa", "san-juan-nepomuceno"]],
  [14.0, ["intrepide", "formidable", "prince"]],
  [15.7, ["duguay-trouin", "mont-blanc", "defence"]],
];
const CLOSERS = ["Close", "Escape", "sea", "wheel"];
/** A name's row and target at the least, CSS px (`ShipIndexLeaf.tsx`, ROW_PX). */
const ROW_PX = 24;

// The index's entries as the site makes them.
const bundled = await build({
  stdin: {
    contents: `export { indexGroups } from "./src/scenes/03-fleets/shiplist/entries";`,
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
const { indexGroups } = await import(
  `data:text/javascript;base64,${Buffer.from(bundled.outputFiles[0].text).toString("base64")}`
);
const expected = indexGroups().flatMap((g) => g.entries);
const nameOf = new Map(expected.map((e) => [e.id, e.name]));
for (const [, ids] of OTHERS)
  for (const id of ids)
    if (!nameOf.has(id)) throw new Error(`no ship of the line ${id}`);
if (expected.length !== 60)
  throw new Error(`the index has ${expected.length} entries, not 60`);

const browser = await chromium.launch({ channel: "chromium" });
let failed = 0;
const fail = (line) => {
  failed++;
  console.log(`  FAILED: ${line}`);
};

/** The caption and the date line's strength (the card's inner box with its ancestors). */
function captionStrength(page) {
  return page.evaluate(() => {
    let o = 1;
    for (
      let a = document.querySelector("#fleets [data-el=card-inner]");
      a;
      a = a.parentElement
    )
      o *= Number(getComputedStyle(a).opacity);
    return o;
  });
}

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

/** The opening word that shows (visible, at half strength or more, in the frame): its middle, or null. */
function opener(page) {
  return page.evaluate(() => {
    const stage = document.querySelector("#fleets");
    const W = stage.clientWidth;
    const H = stage.clientHeight;
    for (const el of document.querySelectorAll("[data-el=index-word]")) {
      const style = getComputedStyle(el);
      if (style.visibility !== "visible" || style.display === "none") continue;
      let opacity = Number(style.opacity);
      for (let a = el.parentElement; a; a = a.parentElement)
        opacity *= Number(getComputedStyle(a).opacity);
      const r = el.getBoundingClientRect();
      if (opacity < 0.5 || r.width < 1 || r.height < 1) continue;
      if (r.left < 0 || r.top < 0 || r.right > W || r.bottom > H) continue;
      return [r.left + r.width / 2, r.top + r.height / 2];
    }
    return null;
  });
}

/** Opens the index by a real click on its word; true once its leaf is in. */
async function openIndex(page) {
  const at = await opener(page);
  if (!at) return "no opening word shows";
  await page.mouse.click(at[0], at[1]);
  const ok = await page
    .waitForFunction(
      () => {
        const leaf = document.querySelector("[data-el=ship-index]");
        return (
          window.__fleetsIndex?.state().shown &&
          leaf &&
          Number(getComputedStyle(leaf).opacity) > 0.999
        );
      },
      null,
      { timeout: 30_000 },
    )
    .then(
      () => true,
      () => false,
    );
  return ok
    ? null
    : `a click on the opening word at ${at.map((v) => v.toFixed(0)).join(", ")} did not open the index`;
}

/** The open leaf, measured against the frame, the caption and the chapter marker. */
function measure(page) {
  return page.evaluate(() => {
    const stage = document.querySelector("#fleets");
    const W = stage.clientWidth;
    const H = stage.clientHeight;
    const leaf = document.querySelector("[data-el=ship-index]");
    const box = (r) => [r.left, r.top, r.right, r.bottom];
    const l = leaf.getBoundingClientRect();
    const strength = (el) => {
      let o = Number(getComputedStyle(el).opacity);
      for (let a = el.parentElement; a; a = a.parentElement)
        o *= Number(getComputedStyle(a).opacity);
      return o;
    };
    // The caption card: its box, and any caption showing that runs out of it.
    const card = document.querySelector("#fleets [data-el=card]");
    const c = card.getBoundingClientRect();
    const caption = [c.left, c.top, c.right, c.bottom];
    for (const p of card.querySelectorAll("[data-caption]")) {
      if (strength(p) < 0.05) continue;
      const r = p.getBoundingClientRect();
      caption[0] = Math.min(caption[0], r.left);
      caption[1] = Math.min(caption[1], r.top);
      caption[2] = Math.max(caption[2], r.right);
      caption[3] = Math.max(caption[3], r.bottom);
    }
    const chapter = box(
      document
        .querySelector("#fleets [data-el=chapter]")
        .getBoundingClientRect(),
    );
    let cut = 0;
    for (const el of leaf.querySelectorAll("[data-index-row]")) {
      const r = el.getBoundingClientRect();
      if (
        r.left < l.left - 0.5 ||
        r.right > l.right + 0.5 ||
        r.top < l.top - 0.5 ||
        r.bottom > l.bottom + 0.5
      )
        cut++;
    }
    const em = Number.parseFloat(getComputedStyle(leaf).fontSize);
    const names = [...leaf.querySelectorAll("[data-el=ship-index-name]")];
    // A name on two lines: its button taller than a line and a half (of
    // its row's own height, at least 24 px since the rows were opened).
    const wrapped = names
      .filter(
        (b) =>
          b.getBoundingClientRect().height >
          1.6 * Number.parseFloat(getComputedStyle(b).lineHeight),
      )
      .map((b) => b.textContent);
    // Each name a target: its button's height, and the rows' pitch (the
    // distance from one name's top to the next's in the same column).
    const heights = names.map((b) => b.getBoundingClientRect().height);
    const shortest = names.reduce(
      (best, b, i) =>
        heights[i] < best.h ? { h: heights[i], name: b.textContent } : best,
      { h: Number.POSITIVE_INFINITY, name: "" },
    );
    let pitch = Number.POSITIVE_INFINITY;
    for (let i = 1; i < names.length; i++) {
      const a = names[i - 1].getBoundingClientRect();
      const b = names[i].getBoundingClientRect();
      if (Math.abs(a.left - b.left) < 1 && b.top > a.top)
        pitch = Math.min(pitch, b.top - a.top);
    }
    // "Close", the leaf's other target: its height, and its room (from its
    // middle to the nearest name's box; WCAG 2.5.8's spacing asks 12 px).
    const closeEl = leaf.querySelector("[data-el=ship-index-close]");
    const c2 = closeEl.getBoundingClientRect();
    const cx = c2.left + c2.width / 2;
    const cy = c2.top + c2.height / 2;
    let closeRoom = Number.POSITIVE_INFINITY;
    for (const b of names) {
      const r = b.getBoundingClientRect();
      const dx = Math.max(r.left - cx, 0, cx - r.right);
      const dy = Math.max(r.top - cy, 0, cy - r.bottom);
      closeRoom = Math.min(closeRoom, Math.hypot(dx, dy));
    }
    // The caption and the date line (the card's inner box), and scene 2's
    // scrims under them: their strength now.
    const inner = document.querySelector("#fleets [data-el=card-inner]");
    const scrims = [
      ...document.querySelectorAll(
        "[data-scene=road] [data-el=scrim], [data-scene=road] [data-el=scrim-deep]",
      ),
    ].map((s) => getComputedStyle(s).filter);
    return {
      captionStrength: strength(inner),
      innerOpacity: getComputedStyle(inner).opacity,
      scrims,
      shortest,
      pitch,
      closeH: c2.height,
      closeRoom,
      frame: [W, H],
      leaf: box(l),
      caption,
      chapter,
      cut,
      wrapped,
      em,
      captionShown: caption[3] - caption[1],
      names: names.map((b) => [b.getAttribute("data-ship"), b.textContent]),
      focus: leaf.contains(document.activeElement),
      role: leaf.getAttribute("role"),
      label: document.getElementById(leaf.getAttribute("aria-labelledby") ?? "")
        ?.textContent,
      lists: leaf.querySelectorAll("ol").length,
    };
  });
}

const meets = (a, b) =>
  a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];

/** Waits until the index is gone and the scroll is let go. */
function indexGone(page) {
  return page
    .waitForFunction(
      () =>
        document.querySelector("[data-el=ship-index]") === null &&
        !window.__fleetsIndex?.state().open &&
        !window.__fleets.card().held,
      null,
      { timeout: 30_000 },
    )
    .then(
      () => true,
      () => false,
    );
}

/** Closes the open index one way; null, or what went wrong. */
async function closeBy(page, how, m) {
  const [W, H] = m.frame;
  if (how === "Close") {
    const at = await page.evaluate(() => {
      const r = document
        .querySelector("[data-el=ship-index-close]")
        .getBoundingClientRect();
      return [r.left + r.width / 2, r.top + r.height / 2];
    });
    await page.mouse.click(at[0], at[1]);
  } else if (how === "Escape") await page.keyboard.press("Escape");
  else if (how === "sea") {
    const at = await page.evaluate(
      ([W, H, leaf, caption]) => {
        const inside = (x, y, b) =>
          x >= b[0] - 4 && x <= b[2] + 4 && y >= b[1] - 4 && y <= b[3] + 4;
        for (const y of [H - 30, 0.55 * H, 0.75 * H])
          for (let x = W - 30; x > 30; x -= 37)
            if (
              window.__fleets.shipAt(x, y) === null &&
              !inside(x, y, leaf) &&
              !inside(x, y, caption)
            )
              return [Math.round(x), Math.round(y)];
        return null;
      },
      [W, H, m.leaf, m.caption],
    );
    if (!at) return "no point of open sea to click";
    await page.mouse.click(at[0], at[1]);
  } else {
    // (Over the sea at the frame's left, below the chapter marker.)
    await page.mouse.move(0.15 * W, 0.45 * H);
    await page.mouse.wheel(0, 600);
  }
  if (!(await indexGone(page))) return `${how} did not close it`;
  return null;
}

/** Opens her card by a real click on her name in the open index, checks it, and closes it by Escape. */
async function byName(page, id) {
  const before = await page.evaluate(() => ({
    y: window.scrollY,
    s: window.__fleets.state().screens,
  }));
  const problem = await openIndex(page);
  if (problem) return problem;
  const at = await page.evaluate((id) => {
    const r = document
      .querySelector(`[data-el=ship-index-name][data-ship="${id}"]`)
      ?.getBoundingClientRect();
    return r ? [r.left + r.width / 2, r.top + r.height / 2] : null;
  }, id);
  if (!at) return `no name of ${id} in the index`;
  await page.mouse.click(at[0], at[1]);
  const laid = await page
    .waitForFunction(
      (id) => {
        const leaf = document.querySelector("[data-el=ship-card]");
        return (
          window.__fleets.card().placed &&
          leaf?.getAttribute("data-ship") === id &&
          Number(getComputedStyle(leaf).opacity) > 0.999
        );
      },
      id,
      { timeout: 60_000 },
    )
    .then(
      () => true,
      () => false,
    );
  if (!laid) {
    const card = await page.evaluate(() => window.__fleets.card());
    await page.keyboard.press("Escape");
    await page.waitForTimeout(2000);
    return `her card did not open (${JSON.stringify(card)})`;
  }
  const got = await page.evaluate(() => {
    const stage = document.querySelector("#fleets");
    const leaf = document.querySelector("[data-el=ship-card]");
    const r = leaf.getBoundingClientRect();
    return {
      id: window.__fleets.card().id,
      ship: leaf.getAttribute("data-ship"),
      name: leaf.querySelector("[data-card-row=name]")?.textContent?.trim(),
      leaf: [r.left, r.top, r.right, r.bottom],
      frame: [stage.clientWidth, stage.clientHeight],
      index: document.querySelector("[data-el=ship-index]") !== null,
      focus: leaf.contains(document.activeElement),
      held: window.__fleets.card().held,
    };
  });
  const problems = [];
  if (got.id !== id || got.ship !== id)
    problems.push(`the card open is ${got.id} (${got.ship})`);
  if (got.name !== nameOf.get(id))
    problems.push(`her card prints "${got.name}", not "${nameOf.get(id)}"`);
  const [l, t, r, b] = got.leaf;
  if (l < 0 || t < 0 || r > got.frame[0] || b > got.frame[1])
    problems.push(
      `her leaf ${got.leaf.map((v) => v.toFixed(0)).join(",")} beyond the frame ${got.frame.join("x")}`,
    );
  if (got.index) problems.push("the index is still on the page");
  if (!got.focus) problems.push("the focus is not in her card");
  if (!got.held) problems.push("the scroll is not held");
  await page.keyboard.press("Escape");
  const back = await page
    .waitForFunction(
      () => {
        const c = window.__fleets.card();
        return (
          c.phase === 0 &&
          !c.held &&
          c.id === null &&
          document.querySelector("[data-el=ship-card]") === null
        );
      },
      null,
      { timeout: 30_000 },
    )
    .then(
      () => true,
      () => false,
    );
  if (!back) problems.push("her card did not close, or the camera is not back");
  const after = await page.evaluate(() => ({
    y: window.scrollY,
    s: window.__fleets.state().screens,
  }));
  if (Math.abs(after.y - before.y) > 0.5)
    problems.push(`the scroll moved from ${before.y} to ${after.y}`);
  if (Math.abs(after.s - before.s) > 1e-6)
    problems.push(`the screen moved from ${before.s} to ${after.s}`);
  return problems.length ? problems.join("; ") : null;
}

for (const variant of variants) {
  for (const { w, h, scale } of sizes) {
    console.log(`${variant} ${w}x${h}@${scale}:`);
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
    let closer = 0;
    let opened = 0;
    let lowest = Number.POSITIVE_INFINITY;
    let room = Number.POSITIVE_INFINITY;
    let gone = 0;
    let shortest = Number.POSITIVE_INFINITY;
    let pitch = Number.POSITIVE_INFINITY;
    let closeH = 0;
    let closeRoom = Number.POSITIVE_INFINITY;
    let leafH = 0;
    let leafW = 0;
    for (const screen of SCREENS[variant]) {
      await toScreen(page, screen);
      const y0 = await page.evaluate(() => window.scrollY);
      const captionBefore = await captionStrength(page);
      const problem = await openIndex(page);
      if (problem) {
        fail(`screen ${screen}: ${problem}`);
        continue;
      }
      opened++;
      // (The caption's own fade, as long as the leaf's.)
      await page.waitForTimeout(300);
      const m = await measure(page);
      const [W, H] = m.frame;
      const [l, t, r, b] = m.leaf;
      const problems = [];
      if (l < 0 || t < 0 || r > W || b > H)
        problems.push(
          `the leaf ${m.leaf.map((v) => v.toFixed(0)).join(",")} beyond the frame ${W}x${H}`,
        );
      if (m.cut) problems.push(`${m.cut} of its rows beyond its box`);
      if (m.wrapped.length)
        problems.push(`names on two lines: ${m.wrapped.join(", ")}`);
      // Each name a target at least ROW_PX tall, its rows that far apart
      // (before publication, the owner's order of 1 December 2026).
      if (!(m.shortest.h >= ROW_PX - 0.01))
        problems.push(
          `a name ${m.shortest.h.toFixed(2)} px tall (${m.shortest.name}), under ${ROW_PX}`,
        );
      if (!(m.pitch >= ROW_PX - 0.01))
        problems.push(`names ${m.pitch.toFixed(2)} px apart, under ${ROW_PX}`);
      if (!(m.closeH >= ROW_PX - 0.01 || m.closeRoom >= ROW_PX / 2))
        problems.push(
          `"Close" ${m.closeH.toFixed(1)} px tall with ${m.closeRoom.toFixed(1)} px to the nearest name`,
        );
      shortest = Math.min(shortest, m.shortest.h);
      pitch = Math.min(pitch, m.pitch);
      closeH = m.closeH;
      closeRoom = Math.min(closeRoom, m.closeRoom);
      // The leaf on the caption's card: the caption and the date line gone
      // while it is open, with scene 2's scrims under them, as for a card;
      // clear of it: the caption as it was.
      const onCaption = meets(m.leaf, m.caption);
      if (onCaption) {
        gone++;
        if (!(m.captionStrength <= 0.01))
          problems.push(
            `the leaf meets the caption card ${m.caption.map((v) => v.toFixed(0)).join(",")} and the caption shows at ${m.captionStrength.toFixed(3)}`,
          );
        if (m.scrims.some((f) => f !== "opacity(0)"))
          problems.push(`scene 2's scrims under it: ${m.scrims.join(", ")}`);
      } else {
        lowest = Math.min(lowest, m.caption[1] - b);
        if (Math.abs(m.captionStrength - captionBefore) > 0.01)
          problems.push(
            `the leaf clear of the caption, which went from ${captionBefore.toFixed(3)} to ${m.captionStrength.toFixed(3)}`,
          );
      }
      if (meets(m.leaf, m.chapter))
        problems.push("the leaf meets the chapter marker");
      const ids = m.names.map(([id]) => id).join(",");
      const texts = m.names.map(([, n]) => n).join("|");
      if (ids !== expected.map((e) => e.id).join(","))
        problems.push(`its ${m.names.length} names are not the 60 in order`);
      else if (texts !== expected.map((e) => e.name).join("|"))
        problems.push("a name is not the module's spelling");
      if (!m.focus) problems.push("the focus is not in the leaf");
      if (m.role !== "dialog" || !m.label)
        problems.push("not a labelled dialog");
      if (m.lists !== 3) problems.push(`${m.lists} lists, not 3`);
      room = Math.min(room, l - m.chapter[2]);
      leafH = Math.max(leafH, b - t);
      leafW = Math.max(leafW, r - l);
      const how = CLOSERS[closer++ % CLOSERS.length];
      const closing = await closeBy(page, how, m);
      if (closing) problems.push(closing);
      // (The wheel's smoothing would have run out by now.)
      await page.waitForTimeout(1200);
      const y1 = await page.evaluate(() => window.scrollY);
      if (Math.abs(y1 - y0) > 0.5)
        problems.push(`the scroll moved from ${y0} to ${y1} (${how})`);
      // The caption back as it was.
      const captionAfter = await captionStrength(page);
      if (Math.abs(captionAfter - captionBefore) > 0.01)
        problems.push(
          `the caption at ${captionAfter.toFixed(3)} after the index closed, ${captionBefore.toFixed(3)} before`,
        );
      if (problems.length) fail(`screen ${screen}: ${problems.join("; ")}`);
      else
        console.log(
          `  screen ${screen}: opened by a click on its word; the leaf ${m.leaf.map((v) => v.toFixed(0)).join(",")} in the frame ${W}x${H}, ${onCaption ? `on the caption's card ${m.caption.map((v) => v.toFixed(0)).join(",")}: the caption and the date line gone (${m.captionStrength.toFixed(3)}), scene 2's scrims ${[...new Set(m.scrims)].join(", ")}` : `${(m.caption[1] - b).toFixed(0)} px above the caption, which stays (${m.captionStrength.toFixed(3)})`}, ${(l - m.chapter[2]).toFixed(0)} px right of the chapter marker; names ${m.shortest.h.toFixed(2)} px tall at the least, ${m.pitch.toFixed(2)} px apart; "Close" ${m.closeH.toFixed(1)} px tall, ${m.closeRoom.toFixed(1)} px from the nearest name; 60 names in order; closed by ${how}, the scroll where it was, the caption back (${captionAfter.toFixed(3)})`,
        );
    }
    // Nowhere else.
    for (const screen of OUTSIDE[variant]) {
      await toScreen(page, screen);
      const at = await opener(page);
      // (Outside the review nothing opens it.)
      const review = screen >= 9.4 && screen <= 16.4;
      const did =
        !review && (await page.evaluate(() => window.__fleetsIndex.open()));
      if (at || did) {
        fail(
          `screen ${screen}: ${at ? "an opening word shows" : ""}${at && did ? " and " : ""}${did ? "the index opened" : ""}`,
        );
        if (did) {
          await page.evaluate(() => window.__fleetsIndex.close());
          await indexGone(page);
        }
      }
    }
    console.log(
      `  ${variant} ${w}x${h}: opened at ${opened} of ${SCREENS[variant].length} screens; the leaf ${leafW.toFixed(0)} x ${leafH.toFixed(0)} px (${((leafH / h) * 100).toFixed(1)} % of the frame's height); ${gone ? `on the caption's card at ${gone} (the caption and the date line gone while open)` : ""}${gone && Number.isFinite(lowest) ? ", " : ""}${Number.isFinite(lowest) ? `at least ${lowest.toFixed(0)} px above the caption at ${SCREENS[variant].length - gone}` : ""}; ${room.toFixed(0)} px right of the chapter marker; the names ${shortest.toFixed(2)} px tall at the least, ${pitch.toFixed(2)} px apart; "Close" ${closeH.toFixed(1)} px tall, ${closeRoom.toFixed(1)} px from the nearest name; no opening word at ${OUTSIDE[variant].join(", ")}`,
    );
    // Cards by their names.
    const names =
      w === 1280
        ? [...(all ? [[FROM, expected.map((e) => e.id)]] : []), ...OTHERS]
        : [[SCREENS[variant][1], ["africa"]]];
    let cards = 0;
    let cardFails = 0;
    for (const [screen, ids] of names) {
      await toScreen(page, screen);
      for (const id of ids) {
        const problem = await byName(page, id);
        cards++;
        if (problem) {
          cardFails++;
          fail(`screen ${screen}, ${id}: ${problem}`);
        }
      }
    }
    console.log(
      `  ${variant} ${w}x${h}: ${cards} cards opened by a click on a name in the index, ${cardFails} failed (from screens ${names.map(([s, ids]) => `${s}: ${ids.length}`).join(", ")})`,
    );
    // A click on a ship on the chart with the index open: it goes, and the
    // camera flies to her.
    if (w === 1280) {
      await toScreen(page, FROM);
      const problem = await openIndex(page);
      if (problem) fail(`a ship clicked with the index open: ${problem}`);
      else {
        const box = await page.evaluate(() => {
          const r = document
            .querySelector("[data-el=ship-index]")
            .getBoundingClientRect();
          return [r.left, r.top, r.right, r.bottom];
        });
        let hit = null;
        for (const id of await page.evaluate(() =>
          window.__fleets.shipNames().asked.map((a) => a.id),
        )) {
          const spot = await page.evaluate(
            (id) => window.__fleets.shipSpot(id),
            id,
          );
          if (
            !spot ||
            (spot[0] >= box[0] - 4 &&
              spot[0] <= box[2] + 4 &&
              spot[1] >= box[1] - 4 &&
              spot[1] <= box[3] + 4)
          )
            continue;
          await page.mouse.move(spot[0], spot[1]);
          if (
            (await page.evaluate(
              ([x, y]) => window.__fleets.shipAt(x, y),
              spot,
            )) === id
          ) {
            hit = { id, spot };
            break;
          }
        }
        if (!hit) fail("no ship to click beside the open index");
        else {
          await page.mouse.down();
          await page.mouse.up();
          const laid = await page
            .waitForFunction(
              (id) => {
                const leaf = document.querySelector("[data-el=ship-card]");
                return (
                  window.__fleets.card().placed &&
                  leaf?.getAttribute("data-ship") === id &&
                  document.querySelector("[data-el=ship-index]") === null
                );
              },
              hit.id,
              { timeout: 60_000 },
            )
            .then(
              () => true,
              () => false,
            );
          if (!laid)
            fail(
              `a click on ${hit.id} with the index open did not open her card`,
            );
          else
            console.log(
              `  ${variant} ${w}x${h}: a click on ${hit.id} on the chart with the index open closed it and opened her card`,
            );
          await page.keyboard.press("Escape");
          await page.waitForFunction(() => !window.__fleets.card().held, null, {
            timeout: 30_000,
          });
        }
      }
    }
    if (errors.length) fail(`page errors: ${errors.join("; ")}`);
    await context.close();
  }
}
await browser.close();
if (failed) {
  console.error(`index-check: ${failed} failed`);
  process.exit(1);
}
console.log(
  "index-check: the index opened by a click on its word at each size, whole within the frame, clear of the chapter marker, clear of the caption or the caption and the date line gone while it is open and back after, every name at least 24 px tall and the rows 24 px apart, its 60 names in order; closed every way with the scroll where it was; every card asked for opened by her name",
);
