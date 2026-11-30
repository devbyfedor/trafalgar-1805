// The index of the ships and the ships' cards where scene 3 is its stills
// (stage B, B3 part 2; the owner's order of 30 November 2026, points 1 and
// 4): development only, not part of the site or the tests.
//   MODE=nowebgl|reduced|lost node scripts/dev/stills-dialogs.mjs
// Needs a server with the production build (BASE, http://127.0.0.1:4180);
// confirm it with served.mjs first. SIZES as WxH@scale, comma separated
// (1280x720@1.5,2560x1440@1 for nowebgl and reduced; 1280x720@1.5 for
// lost); OUT the frames' folder (.claude/b3p2/dialogs-frames). Exit 1 on any
// failure. Nothing is timed: the waits are for states.
//
// MODE=nowebgl (Chromium without its 3D APIs: the pinned stills mode):
// - the running head shows through the review and nowhere else (screens),
//   on its scrim at full strength, its words 4.5:1 or more over the stills
//   (measured as contrast.mjs measures a text: its colour against the 95th
//   percentile of the ground under its line box, shot without it; also on
//   each review still in MODE=reduced);
// - the index opens by a click on it and by Enter on it, its leaf where the
//   scene lays it (top 4.6vh, right 4.6vw), the focus on a name; Escape
//   closes it, the focus back on the running head, the scroll unmoved;
// - each of the 60 names opens her own card (her id; her printed name the
//   index's), at once, no camera (no director on the page), the leaf whole
//   in the frame and centred in it, the caption, the date line and the
//   chapter marker out; Escape closes it, the focus back on the running
//   head, the scroll unmoved and let go once the wheel is still;
// - a turn of the wheel and a click elsewhere close a card, the scroll
//   unmoved.
// MODE=reduced (reduced motion: the stacked stills): the running head on
// every still of the review and on no other; then as above, the leaves
// fixed in the viewport (the index at top 4.6vh, right 4.6vw; a card
// centred), the page not scrolled.
// MODE=lost (the chart's context lost mid-scene 3, through its own canvas):
// at the plan (9.0), the British pass (10.8), a card open after a flight,
// the index open, and the approach (17.0): no page error; scene 3 goes to
// its pinned stills; the scroll where it was; the card or the index closed,
// the scroll let go, the focus not in a removed element; then the stills by
// the scroll, the running head, the index, a card without a flight, Escape,
// and the scroll on to the closing card.
import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import { chromium } from "@playwright/test";
import sharp from "sharp";

const base = process.env.BASE ?? "http://127.0.0.1:4180";
const mode = process.env.MODE ?? "nowebgl";
if (!["nowebgl", "reduced", "lost"].includes(mode))
  throw new Error(`MODE is nowebgl, reduced or lost, not "${mode}"`);
const sizes = (
  process.env.SIZES ??
  (mode === "lost" ? "1280x720@1.5" : "1280x720@1.5,2560x1440@1")
)
  .split(",")
  .map((s) => {
    const m = s.match(/^(\d+)x(\d+)(?:@([\d.]+))?$/);
    if (!m) throw new Error(`a size is WxH@scale, not "${s}"`);
    return { w: Number(m[1]), h: Number(m[2]), scale: Number(m[3] ?? 1) };
  });
const out =
  process.env.OUT ?? "D:/dev/trafalgar-1805/.claude/b3p2/dialogs-frames";
await mkdir(out, { recursive: true });

/** Must match FLEETS_LENGTH (scenes/handoff.ts). */
const FLEETS_LENGTH = 18;
/** Screens at which the running head is looked for (pinned): in the review (CARD_CLICKS, 9.4 to 16.4, 03-fleets/beats.ts) away from its fades, and out of it. */
const HEAD_ON = [9.8, 10.8, 12.0, 13.5, 14.5, 15.5, 16.0];
const HEAD_OFF = [2, 6.9, 8.7, 9.2, 16.7, 17.2];

let failed = 0;
const fail = (what) => {
  failed++;
  console.log(`  FAIL ${what}`);
};
const check = (ok, what) => {
  if (!ok) fail(what);
  return ok;
};

const browser = await chromium.launch({
  channel: "chromium",
  ...(mode === "nowebgl" ? { args: ["--disable-3d-apis"] } : {}),
});

/** In the page: helpers on `window.__sd`. */
const PAGE_HELPERS = () => {
  const opacity = (el) => {
    let o = 1;
    for (let e = el; e && e !== document.documentElement; e = e.parentElement)
      o *= Number(getComputedStyle(e).opacity);
    return o;
  };
  const shows = (el) => {
    if (!el?.isConnected) return 0;
    const r = el.getBoundingClientRect();
    if (r.width < 1 || r.height < 1) return 0;
    if (getComputedStyle(el).visibility !== "visible") return 0;
    return opacity(el);
  };
  /** The text a reader sees: without a visually hidden span (1 px). */
  const visibleText = (el) => {
    let text = "";
    const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    for (let n = walk.nextNode(); n; n = walk.nextNode()) {
      const r = n.parentElement?.getBoundingClientRect();
      if (r && r.width > 1 && r.height > 1) text += n.textContent;
    }
    return text.replace(/\s+/g, " ").trim();
  };
  const box = (el) => {
    const r = el.getBoundingClientRect();
    return [r.left, r.top, r.right, r.bottom];
  };
  window.__sd = { opacity, shows, visibleText, box };
};

async function newPage({ w, h, scale }, reduced = false) {
  const context = await browser.newContext({
    viewport: { width: w, height: h },
    deviceScaleFactor: scale,
    ...(reduced ? { reducedMotion: "reduce" } : {}),
  });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.addInitScript(PAGE_HELPERS);
  return { context, page, errors };
}

const pause = (page, ms) => page.waitForTimeout(ms);

/** Each 8-bit channel's linear value, and a colour's relative luminance (WCAG). */
const lin = (c) => {
  const v = c / 255;
  return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
};
const luminance = (r, g, b) =>
  0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);

/**
 * A word's contrast as contrast.mjs takes a text's: its colour at full
 * strength against the 95th percentile of the ground's luminance under its
 * line boxes, the frame shot with the word made transparent.
 */
async function contrast(page, selector, scale) {
  const info = await page.evaluate((sel) => {
    const el = document.querySelector(sel);
    const range = document.createRange();
    range.selectNodeContents(el);
    const boxes = [...range.getClientRects()]
      .filter((r) => r.width > 2 && r.height > 2)
      .map((r) => [r.left, r.top, r.width, r.height]);
    const color = getComputedStyle(el)
      .color.match(/[\d.]+/g)
      .map(Number);
    el.style.setProperty("color", "transparent", "important");
    return { boxes, color };
  }, selector);
  await pause(page, 150);
  const png = await page.screenshot();
  await page.evaluate(
    (sel) => document.querySelector(sel)?.style.removeProperty("color"),
    selector,
  );
  const { data, info: im } = await sharp(png)
    .raw()
    .toBuffer({ resolveWithObject: true });
  const ground = [];
  for (const [x, y, w, h] of info.boxes)
    for (let py = Math.floor(y * scale); py < Math.ceil((y + h) * scale); py++)
      for (
        let px = Math.floor(x * scale);
        px < Math.ceil((x + w) * scale);
        px++
      ) {
        if (px < 0 || py < 0 || px >= im.width || py >= im.height) continue;
        const o = (py * im.width + px) * im.channels;
        ground.push(luminance(data[o], data[o + 1], data[o + 2]));
      }
  if (!ground.length) return 0;
  ground.sort((a, b) => a - b);
  const bg = ground[Math.floor(0.95 * (ground.length - 1))];
  const fg = luminance(info.color[0], info.color[1], info.color[2]);
  return (Math.max(fg, bg) + 0.05) / (Math.min(fg, bg) + 0.05);
}

/** Pinned: to `screens` of scene 3's scroll, the scrub settled. */
async function toScreens(page, screens) {
  await page.evaluate((s) => {
    const end = window.__roadScroll?.scrollFor(1) ?? Number.NaN;
    const y = Math.round(end + s * window.innerHeight);
    if (window.__lenis)
      window.__lenis.scrollTo(y, { immediate: true, force: true });
    else window.scrollTo(0, y);
  }, screens);
  // (The scrub takes 0.6 s.)
  await pause(page, 1500);
}

const shot = async (page, name) => {
  await page.screenshot({ path: join(out, `${name}.png`) });
  console.log(`  frame ${name}.png`);
};

// ---------------------------------------------------------------- pinned

/** The pinned mode's state: its running head, the index's leaf, a card. */
const pinnedState = (page) =>
  page.evaluate(() => {
    const sd = window.__sd;
    const fleets = document.querySelector("#fleets");
    const word = fleets?.querySelector("[data-el=index-word]");
    const leaf = fleets?.querySelector("[data-el=ship-index]");
    const card = fleets?.querySelector("[data-el=ship-card]");
    const scrim = fleets?.querySelector("[data-el=scrim-index]");
    const frame = fleets?.getBoundingClientRect();
    return {
      mode: fleets?.getAttribute("data-mode") ?? null,
      head: word ? sd.shows(word) : 0,
      scrim: scrim ? Number(getComputedStyle(scrim).opacity) : Number.NaN,
      leaf: leaf ? sd.shows(leaf) : 0,
      leafBox: leaf ? sd.box(leaf) : null,
      card: card ? sd.shows(card) : 0,
      cardId: card?.getAttribute("data-ship") ?? null,
      cardBox: card ? sd.box(card) : null,
      cardName: card
        ? sd.visibleText(card.querySelector("[data-el=ship-card-name]"))
        : null,
      text: Math.max(
        sd.shows(fleets?.querySelector("[data-el=card-inner]")),
        sd.shows(fleets?.querySelector("[data-el=chapter-inner]")),
      ),
      frame: frame ? [frame.left, frame.top, frame.right, frame.bottom] : null,
      held: window.__fleetsStills?.card().held ?? null,
      placed: window.__fleetsStills?.card().placed ?? null,
      index: window.__fleetsIndex?.state() ?? null,
      director: window.__fleets !== undefined,
      y: window.scrollY,
      vw: window.innerWidth,
      vh: window.innerHeight,
      focus: document.activeElement?.getAttribute("data-el") ?? null,
      focusShip: document.activeElement?.getAttribute("data-ship") ?? null,
      focusMark: document.activeElement?.matches(":focus-visible") ?? false,
      focusConnected: document.activeElement?.isConnected ?? false,
    };
  });

const wordCentre = (page, selector) =>
  page.evaluate((sel) => {
    const r = document.querySelector(sel)?.getBoundingClientRect();
    return r ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : null;
  }, selector);

/** A click with the mouse in the middle of a word. */
async function clickWord(page, selector) {
  const c = await wordCentre(page, selector);
  if (!check(c, `no ${selector} to click`)) return;
  await page.mouse.click(c.x, c.y);
}

/** Waits for the scroll to be let go (pinned: nothing held). */
const waitLetGo = (page) =>
  page.waitForFunction(
    () => window.__fleetsStills?.card().held === false,
    null,
    {
      timeout: 10_000,
    },
  );

/** Pinned: the index opened by a click on its running head (or Enter on it); its leaf in and laid. */
async function openIndexPinned(page, how, at) {
  if (how === "click") {
    const c = await wordCentre(page, "#fleets [data-el=index-word]");
    if (!check(c, `${at}: no running head to click`)) return false;
    await page.mouse.click(c.x, c.y);
  } else {
    await page.evaluate(() =>
      document
        .querySelector("#fleets [data-el=index-word]")
        ?.focus({ preventScroll: true }),
    );
    await page.keyboard.press("Enter");
  }
  try {
    await page.waitForFunction(
      () => {
        const leaf = document.querySelector("#fleets [data-el=ship-index]");
        return (
          window.__fleetsIndex?.state().shown &&
          leaf &&
          window.__sd.opacity(leaf) > 0.999
        );
      },
      null,
      { timeout: 10_000 },
    );
  } catch {
    fail(`${at}: the index did not open by ${how}`);
    return false;
  }
  return true;
}

/** The checks of an open index's leaf: in its place, whole, the focus on a name (opened by the keyboard) or on the leaf itself (by the pointer: `keys.ts`, `focusIndex`; B3 part 2's review). */
function checkIndexLeaf(s, at, fixed, byPointer = false) {
  const [l, t, r, b] = s.leafBox ?? [0, 0, 0, 0];
  check(
    Math.abs(t - 0.046 * s.vh) <= 1.5,
    `${at}: the index's top ${t.toFixed(1)} px, not 4.6vh (${(0.046 * s.vh).toFixed(1)})`,
  );
  const right = fixed ? s.vw - r : (s.frame?.[2] ?? s.vw) - r;
  const want = 0.046 * s.vw;
  check(
    Math.abs(right - want) <= 1.5 || !fixed,
    `${at}: the index's right ${right.toFixed(1)} px from the frame's, not 4.6vw (${want.toFixed(1)})`,
  );
  check(
    l >= 0 && t >= 0 && r <= s.vw && b <= s.vh,
    `${at}: the index's leaf not whole in the frame [${[l, t, r, b].map((v) => v.toFixed(1))}]`,
  );
  check(
    byPointer ? s.focus === "ship-index" : s.focus === "ship-index-name",
    `${at}: the focus on ${s.focus}, not ${byPointer ? "the leaf itself" : "a name of the index"}`,
  );
}

/** A card's leaf whole in the frame and centred in it (within the frame's margins). */
function checkCardBox(box, frame, at) {
  const [fl, ft, fr, fb] = frame;
  const W = fr - fl;
  const H = fb - ft;
  const [l, t, r, b] = box;
  const margin = Math.max(16, 0.046 * H);
  check(
    l >= fl + margin - 1 &&
      t >= ft + margin - 1 &&
      r <= fr - margin + 1 &&
      b <= fb - margin + 1,
    `${at}: the card not whole within the frame's margins [${[l, t, r, b].map((v) => v.toFixed(1))}] in ${W}x${H}`,
  );
  check(
    Math.abs(l - fl - (fr - r)) <= 1.5,
    `${at}: the card not centred across (${(l - fl).toFixed(1)} | ${(fr - r).toFixed(1)})`,
  );
  const fits = b - t <= H - 2 * margin;
  check(
    !fits || Math.abs(t - ft - (fb - b)) <= 1.5,
    `${at}: the card not centred down (${(t - ft).toFixed(1)} | ${(fb - b).toFixed(1)})`,
  );
  return { l: l - fl, r: fr - r, t: t - ft, b: fb - b, h: b - t };
}

/** The index's names in their order: id and the name printed. */
const indexNames = (page, scope) =>
  page.evaluate(
    (sc) =>
      Array.from(
        document.querySelectorAll(`${sc} [data-el=ship-index-name]`),
      ).map((el) => ({
        id: el.getAttribute("data-ship"),
        name: window.__sd.visibleText(el),
      })),
    scope,
  );

async function pinned(size, label) {
  const { context, page, errors } = await newPage(size);
  console.log(`\n${label}`);
  await page.goto(`${base}/`);
  await page.waitForSelector("#fleets[data-mode=stills]", {
    state: "attached",
    timeout: 60_000,
  });
  await page.waitForSelector(
    "#road [data-fleets-stills=crossfade] [data-still=british]",
    { state: "attached", timeout: 30_000 },
  );
  await page.waitForFunction(
    () =>
      [...document.querySelectorAll("#road img")].every(
        (img) => img.complete && img.naturalWidth > 0,
      ),
    null,
    { timeout: 60_000 },
  );
  // The running head through the review and nowhere else, its words 4.5:1
  // or more over the stills.
  const ratios = [];
  for (const s of HEAD_ON) {
    await toScreens(page, s);
    const st = await pinnedState(page);
    check(
      st.head > 0.999,
      `screen ${s}: the running head at ${st.head.toFixed(3)}, not shown`,
    );
    check(
      st.scrim === 1,
      `screen ${s}: its scrim at ${st.scrim}, not full strength`,
    );
    const ratio = await contrast(
      page,
      "#fleets [data-el=index-word]",
      size.scale,
    );
    ratios.push(ratio);
    check(ratio >= 4.5, `screen ${s}: the running head ${ratio.toFixed(2)}:1`);
  }
  console.log(
    `  the running head's contrast: ${ratios.map((r) => r.toFixed(2)).join(", ")} (least ${Math.min(...ratios).toFixed(2)}:1)`,
  );
  for (const s of HEAD_OFF) {
    await toScreens(page, s);
    const st = await pinnedState(page);
    check(
      st.head < 0.001,
      `screen ${s}: the running head at ${st.head.toFixed(3)} outside the review`,
    );
  }
  console.log(
    `  the running head: on at ${HEAD_ON.join(", ")}; off at ${HEAD_OFF.join(", ")}`,
  );

  await toScreens(page, 11);
  const y0 = await page.evaluate(() => window.scrollY);
  await shot(page, `${label}-head`);
  // The index by a click, then by the keyboard; Escape; the focus back.
  for (const how of ["click", "enter"]) {
    if (!(await openIndexPinned(page, how, `index by ${how}`))) continue;
    const s = await pinnedState(page);
    checkIndexLeaf(s, `index by ${how}`, false, how === "click");
    check(
      how !== "click" || !s.focusMark,
      "index by click: a focus mark after a click",
    );
    check(!s.director, "a director on the page in the stills' mode");
    if (how === "click") await shot(page, `${label}-index`);
    await page.keyboard.press("Escape");
    await page.waitForFunction(
      () => !document.querySelector("#fleets [data-el=ship-index]"),
      null,
      { timeout: 10_000 },
    );
    const after = await pinnedState(page);
    check(
      after.focus === "index-word",
      `index by ${how}: the focus back on ${after.focus}, not the running head`,
    );
    check(
      Math.abs(after.y - y0) <= 1,
      `index by ${how}: the scroll moved ${after.y - y0} px`,
    );
    await waitLetGo(page);
  }

  // Every name opens her own card.
  await openIndexPinned(page, "click", "the names");
  const names = await indexNames(page, "#fleets");
  check(names.length === 60, `the index has ${names.length} names, not 60`);
  // (Closed by its "Close", with the mouse: a reader by the mouse alone,
  // who sees no focus mark. A mark the keyboard left on a word stays on it
  // when it is clicked again: Chromium's own way.)
  await clickWord(page, "#fleets [data-el=ship-index-close]");
  await waitLetGo(page);
  let tallest = 0;
  let worstOff = 0;
  for (const [k, { id, name }] of names.entries()) {
    const at = `${id}`;
    const how = k % 2 ? "enter" : "click";
    if (!(await openIndexPinned(page, how, at))) continue;
    if (how === "click") {
      const c = await wordCentre(
        page,
        `#fleets [data-el=ship-index-name][data-ship="${id}"]`,
      );
      await page.mouse.click(c.x, c.y);
    } else {
      await page.evaluate(
        (i) =>
          document
            .querySelector(
              `#fleets [data-el=ship-index-name][data-ship="${i}"]`,
            )
            ?.focus({ preventScroll: true }),
        id,
      );
      await page.keyboard.press("Enter");
    }
    try {
      await page.waitForFunction(
        (i) => {
          const card = document.querySelector("#fleets [data-el=ship-card]");
          return (
            card?.getAttribute("data-ship") === i &&
            window.__fleetsStills?.card().placed &&
            window.__sd.opacity(card) > 0.999 &&
            window.__sd.opacity(
              document.querySelector("#fleets [data-el=card-inner]"),
            ) < 0.001
          );
        },
        id,
        { timeout: 10_000 },
      );
    } catch {
      fail(`${at}: her card did not open`);
      await page.keyboard.press("Escape");
      await waitLetGo(page).catch(() => {});
      continue;
    }
    const s = await pinnedState(page);
    check(s.cardId === id, `${at}: the card is ${s.cardId}'s`);
    check(
      s.cardName === name,
      `${at}: the card's name "${s.cardName}", the index's "${name}"`,
    );
    check(
      s.text < 0.001,
      `${at}: the caption or the marker at ${s.text.toFixed(3)} under the card`,
    );
    check(
      s.head < 0.001,
      `${at}: the running head at ${s.head.toFixed(3)} under the card`,
    );
    check(
      s.index && !s.index.open,
      `${at}: the index still open under her card`,
    );
    check(!s.director, `${at}: a director on the page`);
    check(
      s.focus === "ship-card-close" ||
        (s.focusShip === id && s.focus === "ship-card"),
      `${at}: the focus on ${s.focus}, not in her card`,
    );
    check(
      how !== "click" || !s.focusMark,
      `${at}: a focus mark in her card after a click`,
    );
    const m = checkCardBox(s.cardBox, s.frame, at);
    tallest = Math.max(tallest, m.h / (s.frame[3] - s.frame[1]));
    worstOff = Math.max(
      worstOff,
      Math.abs(m.l - m.r),
      m.h <= s.vh * 0.908 ? Math.abs(m.t - m.b) : 0,
    );
    if (id === "victory" || id === "santisima-trinidad")
      await shot(page, `${label}-card-${id}`);
    // Closed by its "Close" after a click, by Escape after the keyboard (by
    // the wheel and a click elsewhere, below).
    if (how === "click")
      await clickWord(page, "#fleets [data-el=ship-card-close]");
    else await page.keyboard.press("Escape");
    await page.waitForFunction(
      () => !document.querySelector("#fleets [data-el=ship-card]"),
      null,
      { timeout: 10_000 },
    );
    const after = await pinnedState(page);
    check(
      how !== "click" || !after.focusMark,
      `${at}: a focus mark on the running head after a click`,
    );
    // (Closed by the pointer, the focus goes to the page; by the keyboard,
    // back to the running head: B3 part 2's review.)
    check(
      how === "click" ? after.focus === null : after.focus === "index-word",
      `${at}: the focus on ${after.focus}, not ${how === "click" ? "the page" : "the running head"}`,
    );
    check(
      Math.abs(after.y - y0) <= 1,
      `${at}: the scroll moved ${after.y - y0} px`,
    );
    await waitLetGo(page);
  }
  console.log(
    `  60 cards: the tallest ${(tallest * 100).toFixed(1)}% of the frame; off centre at most ${worstOff.toFixed(2)} px`,
  );

  // A turn of the wheel closes a card and scrolls nothing; so does a click elsewhere.
  for (const how of ["wheel", "click"]) {
    await openIndexPinned(page, "click", `close by ${how}`);
    const c = await wordCentre(
      page,
      `#fleets [data-el=ship-index-name][data-ship="victory"]`,
    );
    await page.mouse.click(c.x, c.y);
    await page.waitForFunction(
      () => window.__fleetsStills?.card().placed === true,
      null,
      { timeout: 10_000 },
    );
    await pause(page, 400);
    if (how === "wheel") {
      await page.mouse.move(size.w * 0.1, size.h * 0.5);
      await page.mouse.wheel(0, 120);
      await pause(page, 100);
      await page.mouse.wheel(0, 120);
    } else await page.mouse.click(size.w * 0.08, size.h * 0.5);
    await page.waitForFunction(
      () => !document.querySelector("#fleets [data-el=ship-card]"),
      null,
      { timeout: 10_000 },
    );
    await waitLetGo(page);
    await pause(page, 600);
    const after = await pinnedState(page);
    check(
      Math.abs(after.y - y0) <= 1,
      `close by ${how}: the scroll moved ${after.y - y0} px`,
    );
    check(
      after.text > 0.999,
      `close by ${how}: the caption at ${after.text.toFixed(3)} after`,
    );
  }
  check(errors.length === 0, `page errors: ${errors.join(" | ")}`);
  await context.close();
}

// ---------------------------------------------------------------- stacked

const stackedState = (page) =>
  page.evaluate(() => {
    const sd = window.__sd;
    const layer = document.querySelector("[data-el=stills-dialogs]");
    const leaf = layer?.querySelector("[data-el=ship-index]");
    const card = layer?.querySelector("[data-el=ship-card]");
    return {
      leaf: leaf ? sd.shows(leaf) : 0,
      leafBox: leaf ? sd.box(leaf) : null,
      card: card ? sd.shows(card) : 0,
      cardId: card?.getAttribute("data-ship") ?? null,
      cardBox: card ? sd.box(card) : null,
      cardName: card
        ? sd.visibleText(card.querySelector("[data-el=ship-card-name]"))
        : null,
      y: window.scrollY,
      vw: document.documentElement.clientWidth,
      vh: window.innerHeight,
      frame: [0, 0, document.documentElement.clientWidth, window.innerHeight],
      focus: document.activeElement?.getAttribute("data-el") ?? null,
      focusWord: document.activeElement?.getAttribute("data-word") ?? null,
      focusShip: document.activeElement?.getAttribute("data-ship") ?? null,
      focusMark: document.activeElement?.matches(":focus-visible") ?? false,
    };
  });

async function stacked(size, label) {
  const { context, page, errors } = await newPage(size, true);
  console.log(`\n${label}`);
  await page.goto(`${base}/`);
  await page.waitForSelector("[data-fleets-stills=stacked] figure img", {
    state: "attached",
    timeout: 60_000,
  });
  // The running head on every still of the review, and on no other.
  const heads = await page.evaluate(() => {
    const figures = Array.from(
      document.querySelectorAll("[data-fleets-stills=stacked] figure"),
    );
    return figures.map((f, i) => {
      const word = f.querySelector("[data-el=stills-index-word]");
      if (word) word.setAttribute("data-word", String(i));
      const img = f.querySelector("img")?.getBoundingClientRect();
      const r = word?.getBoundingClientRect();
      return {
        i,
        // (Its beat: the review's four stills, one a caption, B3 part 2.)
        beat: f.getAttribute("data-beat"),
        word: word !== null,
        // Where it stands on the still: its top and right from the still's, by the still's height and width.
        top: r && img ? (r.top - img.top) / img.height : null,
        right: r && img ? (img.right - r.right) / img.width : null,
      };
    });
  });
  for (const f of heads) {
    check(
      f.word === (f.beat === "review"),
      `figure ${f.i} (${f.beat}): the running head ${f.word ? "on" : "not on"} it`,
    );
    if (f.word) {
      check(
        Math.abs(f.top - 0.046) < 0.004 && Math.abs(f.right - 0.046) < 0.004,
        `figure ${f.i}: the running head at ${f.top?.toFixed(4)} from the still's top, ${f.right?.toFixed(4)} from its right`,
      );
    }
  }
  const words = heads.filter((f) => f.word);
  console.log(
    `  the running head on figures ${words.map((f) => `${f.i} (${f.beat})`).join(", ")} of ${heads.length}`,
  );
  check(words.length >= 1, "no running head on the review's still");
  for (const [n, f] of words.entries()) {
    const sel = `[data-el=stills-index-word][data-word="${f.i}"]`;
    // The still's top at the viewport's top.
    await page.evaluate((i) => {
      const fig = document.querySelectorAll(
        "[data-fleets-stills=stacked] figure",
      )[i];
      window.scrollTo(
        0,
        Math.round(fig.getBoundingClientRect().top + window.scrollY),
      );
    }, f.i);
    await page.waitForFunction(
      (i) => {
        const img = document
          .querySelectorAll("[data-fleets-stills=stacked] figure")
          [i]?.querySelector("img");
        return img?.complete && img.naturalWidth > 0;
      },
      f.i,
      { timeout: 30_000 },
    );
    await pause(page, 300);
    const y0 = await page.evaluate(() => window.scrollY);
    const shows = await page.evaluate(
      (s) => window.__sd.shows(document.querySelector(s)),
      sel,
    );
    check(shows > 0.999, `figure ${f.i}: the running head at ${shows}`);
    const ratio = await contrast(page, sel, size.scale);
    console.log(`  figure ${f.i}: the running head ${ratio.toFixed(2)}:1`);
    check(
      ratio >= 4.5,
      `figure ${f.i}: the running head ${ratio.toFixed(2)}:1`,
    );
    if (n === 0) await shot(page, `${label}-head`);
    const openIndex = async (how, at) => {
      if (how === "click") {
        const c = await wordCentre(page, sel);
        await page.mouse.click(c.x, c.y);
      } else {
        await page.evaluate((s) => document.querySelector(s)?.focus(), sel);
        await page.keyboard.press("Enter");
      }
      try {
        await page.waitForFunction(
          () => {
            const leaf = document.querySelector(
              "[data-el=stills-dialogs] [data-el=ship-index]",
            );
            return leaf && window.__sd.opacity(leaf) > 0.999;
          },
          null,
          { timeout: 10_000 },
        );
        return true;
      } catch {
        fail(`${at}: the index did not open by ${how}`);
        return false;
      }
    };
    for (const how of ["click", "enter"]) {
      const at = `figure ${f.i}, index by ${how}`;
      if (!(await openIndex(how, at))) continue;
      const s = await stackedState(page);
      checkIndexLeaf(s, at, true, how === "click");
      check(
        how !== "click" || !s.focusMark,
        `${at}: a focus mark after a click`,
      );
      const under = await page.evaluate(
        (q) => window.__sd.shows(document.querySelector(q)),
        sel,
      );
      check(
        under < 0.001,
        `${at}: the running head at ${under} under the open index`,
      );
      if (n === 0 && how === "click") await shot(page, `${label}-index`);
      // Keys that scroll a page scroll nothing while it is open.
      await page.keyboard.press("PageDown");
      await page.keyboard.press("End");
      await page.keyboard.press("Escape");
      await page.waitForFunction(
        () => !document.querySelector("[data-el=stills-dialogs]"),
        null,
        { timeout: 10_000 },
      );
      const after = await stackedState(page);
      check(
        after.focusWord === String(f.i),
        `${at}: the focus back on ${after.focus} ${after.focusWord}, not its word`,
      );
      check(
        Math.abs(after.y - y0) <= 1,
        `${at}: the page scrolled ${after.y - y0} px`,
      );
    }
    if (n > 0) continue;
    // Every name opens her own card.
    await openIndex("click", "the names");
    const names = await indexNames(page, "[data-el=stills-dialogs]");
    check(names.length === 60, `the index has ${names.length} names, not 60`);
    await clickWord(
      page,
      "[data-el=stills-dialogs] [data-el=ship-index-close]",
    );
    let tallest = 0;
    let worstOff = 0;
    for (const [k, { id, name }] of names.entries()) {
      const how = k % 2 ? "enter" : "click";
      if (!(await openIndex(how, id))) continue;
      const nameSel = `[data-el=stills-dialogs] [data-el=ship-index-name][data-ship="${id}"]`;
      if (how === "click") {
        const c = await wordCentre(page, nameSel);
        await page.mouse.click(c.x, c.y);
      } else {
        await page.evaluate((s) => document.querySelector(s)?.focus(), nameSel);
        await page.keyboard.press("Enter");
      }
      try {
        await page.waitForFunction(
          (i) => {
            const card = document.querySelector(
              "[data-el=stills-dialogs] [data-el=ship-card]",
            );
            return (
              card?.getAttribute("data-ship") === i &&
              window.__sd.opacity(card) > 0.999
            );
          },
          id,
          { timeout: 10_000 },
        );
      } catch {
        fail(`${id}: her card did not open`);
        await page.keyboard.press("Escape");
        continue;
      }
      const s = await stackedState(page);
      check(
        s.cardName === name,
        `${id}: the card's name "${s.cardName}", the index's "${name}"`,
      );
      check(s.leaf === 0, `${id}: the index still open under her card`);
      check(
        s.focus === "ship-card-close" || s.focus === "ship-card",
        `${id}: the focus on ${s.focus}, not in her card`,
      );
      check(
        how !== "click" || !s.focusMark,
        `${id}: a focus mark in her card after a click`,
      );
      const m = checkCardBox(s.cardBox, s.frame, id);
      tallest = Math.max(tallest, m.h / s.vh);
      worstOff = Math.max(
        worstOff,
        Math.abs(m.l - m.r),
        m.h <= s.vh * 0.908 ? Math.abs(m.t - m.b) : 0,
      );
      if (id === "victory") await shot(page, `${label}-card-${id}`);
      // Closed by its "Close" after a click; after the keyboard, an arrow
      // (which reads, and closes nothing), then Escape.
      if (how === "click")
        await clickWord(
          page,
          "[data-el=stills-dialogs] [data-el=ship-card-close]",
        );
      else {
        await page.keyboard.press("ArrowDown");
        await page.keyboard.press("Escape");
      }
      await page.waitForFunction(
        () => !document.querySelector("[data-el=stills-dialogs]"),
        null,
        { timeout: 10_000 },
      );
      const after = await stackedState(page);
      check(
        how !== "click" || !after.focusMark,
        `${id}: a focus mark on the running head after a click`,
      );
      check(
        how === "click"
          ? after.focus === null
          : after.focusWord === String(f.i),
        `${id}: the focus on ${after.focus} ${after.focusWord}, not ${how === "click" ? "the page" : "its word"}`,
      );
      check(
        Math.abs(after.y - y0) <= 1,
        `${id}: the page scrolled ${after.y - y0} px`,
      );
    }
    console.log(
      `  60 cards: the tallest ${(tallest * 100).toFixed(1)}% of the viewport; off centre at most ${worstOff.toFixed(2)} px`,
    );
    // The wheel and a click elsewhere close a card; the page does not scroll.
    for (const how of ["wheel", "click"]) {
      await openIndex("click", `close by ${how}`);
      const c = await wordCentre(
        page,
        `[data-el=stills-dialogs] [data-el=ship-index-name][data-ship="victory"]`,
      );
      await page.mouse.click(c.x, c.y);
      await page.waitForSelector(
        "[data-el=stills-dialogs] [data-el=ship-card]",
        { timeout: 10_000 },
      );
      if (how === "wheel") {
        await page.mouse.move(size.w * 0.08, size.h * 0.5);
        await page.mouse.wheel(0, 120);
        await pause(page, 100);
        await page.mouse.wheel(0, 120);
      } else await page.mouse.click(size.w * 0.08, size.h * 0.5);
      await page.waitForFunction(
        () => !document.querySelector("[data-el=stills-dialogs]"),
        null,
        { timeout: 10_000 },
      );
      await pause(page, 600);
      const after = await stackedState(page);
      check(
        Math.abs(after.y - y0) <= 1,
        `close by ${how}: the page scrolled ${after.y - y0} px`,
      );
    }
  }
  check(errors.length === 0, `page errors: ${errors.join(" | ")}`);
  await context.close();
}

// ---------------------------------------------------------------- lost

const POINTS = [
  { name: "plan", screens: 9.0 },
  { name: "british", screens: 10.8 },
  { name: "card", screens: 10.8, card: "victory" },
  { name: "index", screens: 11.0, index: true },
  { name: "approach", screens: 17.0 },
];

async function lost(size, label) {
  for (const point of POINTS) {
    const at = `${label} ${point.name}`;
    console.log(`\n${at} (screen ${point.screens})`);
    const { context, page, errors } = await newPage(size);
    await page.goto(`${base}/?quality=0`);
    await page.waitForFunction(
      () => window.__road?.ready === true && window.__fleets?.ready === true,
      null,
      { timeout: 120_000 },
    );
    await toScreens(page, point.screens);
    // The director drawing the frame.
    await page.waitForFunction(
      () => {
        const st = window.__fleets?.state();
        return st?.made && st.active;
      },
      null,
      { timeout: 120_000 },
    );
    await pause(page, 1500);
    if (point.card) {
      const opened = await page.evaluate(
        (id) => window.__fleets?.openCard(id),
        point.card,
      );
      check(opened === true, `${at}: her card did not open by its hook`);
      try {
        await page.waitForFunction(
          () => window.__fleets?.card().placed === true,
          null,
          { timeout: 120_000 },
        );
      } catch {
        fail(`${at}: her card was not laid after the flight`);
      }
    }
    if (point.index) {
      await page.evaluate(() => {
        document
          .querySelector("#fleets [data-el=index-word]")
          ?.focus({ preventScroll: true });
      });
      await page.keyboard.press("Enter");
      try {
        await page.waitForFunction(
          () => window.__fleetsIndex?.state().shown === true,
          null,
          { timeout: 15_000 },
        );
      } catch {
        fail(`${at}: the index did not open`);
      }
    }
    const y0 = await page.evaluate(() => window.scrollY);
    // Lost through the chart's own canvas, for good.
    const how = await page.evaluate(() => {
      const canvas = document.querySelector("#road [data-layer=chart] canvas");
      const lose = canvas
        ?.getContext("webgl2")
        ?.getExtension("WEBGL_lose_context");
      if (!lose) return "no WEBGL_lose_context";
      lose.loseContext();
      return "lost";
    });
    check(how === "lost", `${at}: ${how}`);
    try {
      await page.waitForSelector("#fleets[data-mode=stills]", {
        state: "attached",
        timeout: 20_000,
      });
    } catch {
      fail(`${at}: scene 3 did not go to its stills`);
      await context.close();
      continue;
    }
    await pause(page, 1200);
    const s = await pinnedState(page);
    check(
      Math.abs(s.y - y0) <= 1,
      `${at}: the scroll moved ${s.y - y0} px as the context was lost`,
    );
    check(s.card === 0 && s.cardId === null, `${at}: a card still open`);
    check(!s.index?.open, `${at}: the index still open`);
    check(s.held === false, `${at}: the scroll still held`);
    check(s.focusConnected, `${at}: the focus in a removed element`);
    check(!s.director, `${at}: a director left on the page`);
    console.log(
      `  after: mode ${s.mode}, scroll moved ${s.y - y0} px, focus on ${s.focus ?? "the page"}, held ${s.held}`,
    );
    // The stills by the scroll: the review's first, the British pass's.
    await toScreens(page, 11);
    const review = await page.evaluate(() =>
      Number(
        getComputedStyle(
          document.querySelector(
            "#road [data-fleets-stills=crossfade] [data-still=british]",
          ),
        ).opacity,
      ),
    );
    check(review === 1, `${at}: the review's still at ${review} at screen 11`);
    const st = await pinnedState(page);
    check(
      st.head > 0.999,
      `${at}: the running head at ${st.head.toFixed(3)} at screen 11`,
    );
    const y1 = st.y;
    if (await openIndexPinned(page, "click", at)) {
      const c = await wordCentre(
        page,
        `#fleets [data-el=ship-index-name][data-ship="neptune-fr"]`,
      );
      if (check(c, `${at}: no name neptune-fr`)) {
        await page.mouse.click(c.x, c.y);
        try {
          await page.waitForFunction(
            () =>
              window.__fleetsStills?.card().placed === true &&
              window.__sd.opacity(
                document.querySelector("#fleets [data-el=ship-card]"),
              ) > 0.999,
            null,
            { timeout: 10_000 },
          );
          const c2 = await pinnedState(page);
          check(
            c2.cardId === "neptune-fr",
            `${at}: the card is ${c2.cardId}'s`,
          );
          checkCardBox(c2.cardBox, c2.frame, at);
          if (point.name === "card") await shot(page, `${label}-after-card`);
        } catch {
          fail(`${at}: a card did not open over the stills`);
        }
        await page.keyboard.press("Escape");
        await page.waitForFunction(
          () => !document.querySelector("#fleets [data-el=ship-card]"),
          null,
          { timeout: 10_000 },
        );
        const after = await pinnedState(page);
        check(
          after.focus === "index-word",
          `${at}: the focus back on ${after.focus}`,
        );
        check(
          Math.abs(after.y - y1) <= 1,
          `${at}: the scroll moved ${after.y - y1} px with the card`,
        );
        await waitLetGo(page);
      }
    }
    // On to the closing card.
    await toScreens(page, FLEETS_LENGTH + 1.2);
    const closing = await page.evaluate(() => {
      const h = Array.from(document.querySelectorAll("h1, h2")).find(
        (e) => e.textContent?.trim() === "To be continued",
      );
      const r = h?.getBoundingClientRect();
      return r ? r.top < window.innerHeight && r.bottom > 0 : false;
    });
    check(closing, `${at}: the closing card not in view after the scene`);
    check(errors.length === 0, `${at}: page errors: ${errors.join(" | ")}`);
    await context.close();
  }
}

for (const size of sizes) {
  const label = `${mode}-${size.w}x${size.h}`;
  if (mode === "nowebgl") await pinned(size, label);
  else if (mode === "reduced") await stacked(size, label);
  else await lost(size, label);
}
await browser.close();
console.log(failed ? `\n${failed} failed` : "\nall clean");
process.exit(failed ? 1 : 0);
