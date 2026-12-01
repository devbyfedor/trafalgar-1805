// The review's M5 and M6 reproduced on a production build (development only,
// session 83; no timing):
//   node scripts/dev/index-chunks.mjs [case ...]
// Cases: m5-open (the index's chunk fails), m5-pick (the cards' chunk fails
// at a name picked in the index; m5-keys, the same by the keyboard), m6-out (the first click's card while its
// chunk is slow, the reader scrolled out of the review), m6-in (the same,
// the reader still in the review), m6-preload (the chunk slow, the click
// long after the page is up). BASE the server (http://127.0.0.1:4180),
// DELAY the slow chunk's delay in ms (m6: 25000; m6-preload: 4000).
// Each case finds the chunks by a first page of its own (the requests made in
// the 8 s after the page is up, and those a
// first opening of the index and a first card make), then reproduces the case
// on a fresh page. Exit 2 where a chunk is not found.
import { chromium } from "@playwright/test";

const base = process.env.BASE ?? "http://127.0.0.1:4180";
const FLEETS_LENGTH = 18;
const cases = process.argv.slice(2).length
  ? process.argv.slice(2)
  : ["m5-open", "m5-pick", "m5-keys", "m6-out", "m6-in", "m6-preload"];
const browser = await chromium.launch({ channel: "chromium" });

async function fresh() {
  const context = await browser.newContext({
    viewport: { width: 1280, height: 720 },
    deviceScaleFactor: 1.5,
  });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e).slice(0, 200)));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(`console: ${m.text().slice(0, 200)}`);
  });
  const asked = [];
  page.on("request", (r) => {
    const u = r.url();
    if (u.includes("/_next/static/chunks/") && u.endsWith(".js"))
      asked.push(u.replace(base, ""));
  });
  return { context, page, errors, asked };
}

async function ready(page) {
  await page.goto(`${base}/?quality=0`);
  await page.waitForFunction(
    () =>
      window.__road?.ready === true &&
      window.__fleets?.ready === true &&
      window.__fleetsIndex !== undefined,
    null,
    { timeout: 240_000 },
  );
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
  await page.waitForTimeout(3000);
}

function opener(page) {
  return page.evaluate(() => {
    for (const el of document.querySelectorAll("[data-el=index-word]")) {
      if (getComputedStyle(el).visibility !== "visible") continue;
      const r = el.getBoundingClientRect();
      if (r.width > 0 && r.height > 0)
        return [r.left + r.width / 2, r.top + r.height / 2];
    }
    return null;
  });
}

const state = (page) =>
  page.evaluate(() => ({
    screens: Number(window.__fleets.state().screens.toFixed(3)),
    y: Math.round(window.scrollY),
    index: window.__fleetsIndex.state().open,
    shown: window.__fleetsIndex.state().shown,
    leaf: document.querySelector("[data-el=ship-index]") !== null,
    card: window.__fleets.card().id,
    placed: window.__fleets.card().placed,
    held: window.__fleets.card().held,
    focus:
      document.activeElement?.getAttribute("data-el") ??
      document.activeElement?.tagName,
    caption: (() => {
      const el = document.querySelector("#fleets [data-el=card-inner]");
      return el ? getComputedStyle(el).opacity : null;
    })(),
  }));

/**
 * The chunks a first opening of the index asks for, and a first card's after
 * it; with the cards' (`cards`) any chunk asked for in the 8 s after the page
 * is up (where the cards' chunk is loaded ahead, in idle time, the first card
 * asks for nothing).
 */
async function discover() {
  const { context, page, asked } = await fresh();
  await ready(page);
  let seen = asked.length;
  await page.waitForTimeout(8000);
  const idle = asked.slice(seen).filter((u) => !u.includes("worker"));
  await toScreen(page, 10.8);
  seen = asked.length;
  const at = await opener(page);
  await page.mouse.click(at[0], at[1]);
  await page.waitForFunction(() => window.__fleetsIndex.state().shown, null, {
    timeout: 30_000,
  });
  await page.waitForTimeout(800);
  const index = asked.slice(seen).filter((u) => !u.includes("worker"));
  seen = asked.length;
  await page.keyboard.press("Escape");
  await page.waitForTimeout(1500);
  await page.evaluate(() => window.__fleets.openCard("victory"));
  await page.waitForFunction(() => window.__fleets.card().placed, null, {
    timeout: 60_000,
  });
  const cards = asked.slice(seen).filter((u) => !u.includes("worker"));
  await context.close();
  return {
    idle: [...new Set(idle)],
    index: [...new Set(index)],
    cards: [...new Set([...idle, ...cards])],
  };
}

/** A ship of the line under the pointer at this screen: her id and the point. */
async function shipToClick(page) {
  for (const id of await page.evaluate(() =>
    window.__fleets.shipNames().asked.map((a) => a.id),
  )) {
    const spot = await page.evaluate((id) => window.__fleets.shipSpot(id), id);
    if (!spot) continue;
    await page.mouse.move(spot[0], spot[1]);
    if (
      (await page.evaluate(([x, y]) => window.__fleets.shipAt(x, y), spot)) ===
      id
    )
      return { id, spot };
  }
  return null;
}

const found = await discover();
console.log(
  `asked for in the 8 s after the page is up: ${found.idle.join(", ") || "(nothing)"}`,
);
console.log(
  `the index's first opening asked for: ${found.index.join(", ") || "(nothing)"}`,
);
console.log(
  `the cards' chunk (asked for in those 8 s or at a first card): ${found.cards.join(", ") || "(nothing)"}`,
);
if (!found.index.length || !found.cards.length) {
  console.error("index-chunks: a chunk was not found; nothing reproduced");
  process.exit(2);
}

for (const name of cases) {
  console.log(`\n== ${name}`);
  const { context, page, errors } = await fresh();
  if (name === "m5-open") {
    for (const u of found.index)
      await page.route(`${base}${u}`, (r) => r.abort("internetdisconnected"));
    await ready(page);
    await toScreen(page, 10.8);
    console.log(`  before the click: ${JSON.stringify(await state(page))}`);
    const at = await opener(page);
    await page.mouse.click(at[0], at[1]);
    await page.waitForTimeout(1500);
    console.log(
      `  1.5 s after a click on the running head: ${JSON.stringify(await state(page))}`,
    );
    await page.mouse.move(0.15 * 1280, 0.45 * 720);
    await page.mouse.wheel(0, 300);
    await page.waitForTimeout(1500);
    console.log(
      `  1.5 s after one turn of the wheel (300 px): ${JSON.stringify(await state(page))}`,
    );
    await page.mouse.wheel(0, 300);
    await page.waitForTimeout(1500);
    console.log(
      `  1.5 s after a second turn: ${JSON.stringify(await state(page))}`,
    );
    // The network back: does the next click open it?
    await page.unrouteAll();
    await page.mouse.wheel(0, -600);
    await page.waitForTimeout(1500);
    const again = await opener(page);
    if (again) {
      await page.mouse.click(again[0], again[1]);
      await page.waitForTimeout(2500);
      console.log(
        `  the network back, a click again: ${JSON.stringify(await state(page))}`,
      );
    } else console.log("  the network back: no running head shows");
  } else if (name === "m5-pick") {
    for (const u of found.cards)
      await page.route(`${base}${u}`, (r) => r.abort("internetdisconnected"));
    await ready(page);
    await toScreen(page, 10.8);
    const at = await opener(page);
    await page.mouse.click(at[0], at[1]);
    await page
      .waitForFunction(() => window.__fleetsIndex.state().shown, null, {
        timeout: 30_000,
      })
      .catch(() => {});
    await page.waitForTimeout(800);
    console.log(`  the index open: ${JSON.stringify(await state(page))}`);
    const name = await page.evaluate(() => {
      const r = document
        .querySelector('[data-el=ship-index-name][data-ship="victory"]')
        ?.getBoundingClientRect();
      return r ? [r.left + r.width / 2, r.top + r.height / 2] : null;
    });
    await page.mouse.click(name[0], name[1]);
    await page.waitForTimeout(2500);
    console.log(
      `  2.5 s after a click on the Victory's name: ${JSON.stringify(await state(page))}`,
    );
    await page.mouse.move(0.15 * 1280, 0.45 * 720);
    for (let k = 1; k <= 3; k++) {
      await page.mouse.wheel(0, 300);
      await page.waitForTimeout(1500);
      console.log(
        `  1.5 s after turn ${k} of the wheel: ${JSON.stringify(await state(page))}`,
      );
    }
    await page.keyboard.press("PageDown");
    await page.waitForTimeout(1500);
    console.log(
      `  1.5 s after Page Down: ${JSON.stringify(await state(page))}`,
    );
  } else if (name === "m5-keys") {
    for (const u of found.cards)
      await page.route(`${base}${u}`, (r) => r.abort("internetdisconnected"));
    await ready(page);
    await toScreen(page, 10.8);
    await page.mouse.click(200, 400);
    await page.waitForTimeout(300);
    await page.keyboard.press("Tab");
    await page.waitForTimeout(300);
    console.log(`  Tab from the scene: ${JSON.stringify(await state(page))}`);
    await page.keyboard.press("Enter");
    await page
      .waitForFunction(() => window.__fleetsIndex.state().shown, null, {
        timeout: 30_000,
      })
      .catch(() => {});
    await page.waitForTimeout(800);
    const on = await page.evaluate(() =>
      document.activeElement?.getAttribute("data-ship"),
    );
    console.log(`  Enter: ${JSON.stringify(await state(page))}, on ${on}`);
    await page.keyboard.press("Enter");
    await page.waitForTimeout(2500);
    console.log(
      `  2.5 s after Enter on ${on}: ${JSON.stringify(await state(page))}`,
    );
    await page.keyboard.press("PageDown");
    await page.waitForTimeout(1500);
    console.log(
      `  1.5 s after Page Down: ${JSON.stringify(await state(page))}`,
    );
  } else if (name.startsWith("m6")) {
    const delay = Number(
      process.env.DELAY ?? (name === "m6-preload" ? 4000 : 25000),
    );
    const t0 = Date.now();
    const when = [];
    for (const u of found.cards)
      await page.route(`${base}${u}`, async (r) => {
        when.push(`asked at ${((Date.now() - t0) / 1000).toFixed(1)} s`);
        await new Promise((done) => setTimeout(done, delay));
        await r.continue().catch(() => {});
        when.push(`given at ${((Date.now() - t0) / 1000).toFixed(1)} s`);
      });
    await ready(page);
    console.log(
      `  ready at ${((Date.now() - t0) / 1000).toFixed(1)} s; the cards' chunk delayed ${delay} ms`,
    );
    const screen = name === "m6-in" ? 10.8 : 16.1;
    await toScreen(page, screen);
    const hit = await shipToClick(page);
    if (!hit) {
      console.log("  no ship to click");
    } else {
      console.log(
        `  at ${((Date.now() - t0) / 1000).toFixed(1)} s a click on ${hit.id} at ${hit.spot.join(",")}: ${JSON.stringify(await state(page))}`,
      );
      await page.mouse.click(hit.spot[0], hit.spot[1]);
      await page.waitForTimeout(300);
      console.log(`  0.3 s after: ${JSON.stringify(await state(page))}`);
      if (name === "m6-out") {
        await page.mouse.wheel(0, 600);
        await page.waitForTimeout(1500);
        console.log(
          `  the reader scrolled on (600 px): ${JSON.stringify(await state(page))}`,
        );
      }
      const until = Date.now() + delay + 8000;
      let s = await state(page);
      while (Date.now() < until && !s.placed) {
        await page.waitForTimeout(500);
        s = await state(page);
      }
      await page.waitForTimeout(1000);
      console.log(
        `  at ${((Date.now() - t0) / 1000).toFixed(1)} s: ${JSON.stringify(await state(page))}`,
      );
    }
    console.log(`  the cards' chunk: ${when.join("; ") || "never asked"}`);
  }
  console.log(`  errors: ${errors.length ? errors.join(" | ") : "none"}`);
  await context.close();
}
await browser.close();
