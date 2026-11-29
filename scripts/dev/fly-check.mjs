// The fly-to to a ship of the line and the glide back, frame by frame (stage
// B, B2 part 4): does the camera, a ship or a name jump? No timing: the
// fly-to's clock, the names' and the frame's own time (by which the drawings
// ease) are held to a sixtieth of a second a frame (`__fleets.flyClock`,
// `shipNamesClock`, `frameAt`'s time), the scene's own frames drawn one to
// each of the browser's by its hook (scene 2's loop standing by), so the
// painters deliver their drawings between frames as they do for a reader,
// and every run steps through the same camera. The page's own tweens (the
// leaf's, the caption's and the chapter marker's strength) run by the real
// clock: run it alone, on a machine doing nothing else, or a frame that took
// long reads as a step of theirs. (Development only,
// not part of the site or the tests.)
//   node scripts/dev/fly-check.mjs [screen:ship[>ship] ...]
// A flight is the scroll's screen and the ship flown to ("11.2:victory"); with
// ">ship" the card of a second ship is opened from the first's, the camera
// flying on ("14.3:aigle>san-ildefonso"; ">any": the first other ship of the
// line that can be clicked in the first's card's view, off the leaf). A
// flight begins as a reader's does, on a ship that can be clicked from there
// (`__fleets.shipSpot`): one that cannot fails. Without arguments: FLIGHTS
// below.
// Needs a server with the production build: BASE (http://127.0.0.1:4180);
// confirm it with served.mjs first. SIZES the sizes as WxH@scale, comma
// separated (1280x720@1.5); JSON=<file> writes every flight's numbers;
// SELFTEST=1 takes four frames out of the middle of each first glide, and the
// check must then fail (it can tell a jump).
//
// Each flight: twelve frames at rest; her card opened as a click opens it
// (`__fleets.openCard`); frames until her leaf is laid and whole; twelve
// more; closed as "Close" closes it; frames until the camera is the scroll's
// again; forty more. It fails (exit 1) on:
// - the camera: after the glide back the eye, the aim and the lens are not
//   those before the click (to 1e-9: world km, degrees); at rest in the
//   card's view they move; in a glide a frame's step of the eye, of the aim
//   or of the lens stands out of its neighbours' (over SPIKE times the larger
//   of the two and a floor: a jump), or its first or last frame steps over
//   END of the glide's whole way (it does not start or end from rest);
// - the card's ship on screen: her own place steps so (a jump);
// - any ship: vanished (in the frame, her glyph laid out to show, and neither
//   her glyph nor her drawing, as drawn, at half), or her drawing jerks: the
//   second difference of her drawing's place against her own over
//   JERK_PLACE of her drawn height, or of the logarithm of her drawn size
//   against her own over JERK_SIZE (the pass script's rules and thresholds,
//   scripts/dev/pass-measure.mjs);
// - a ship's name: its strength changes by more than JUMP in a frame (the
//   names check's rule, scripts/dev/names-check.mjs);
// - the page's own: the leaf's, the caption's or the chapter marker's
//   strength steps by more than FADE in a frame; at the end the leaf is not
//   gone, or the caption or the marker not whole; the scroll has moved;
// - the glide's time (the owner's answer 3 of 29 November 2026; `cards/view.ts`,
//   `flySeconds`): a glide's time, as the scene has it, outside 0.9 to 1.4 s,
//   or its frames not that time's (by more than a frame); in a flight with no
//   flight on, the way back not as long as the way to her, to the bit.
import { writeFile } from "node:fs/promises";
import { chromium } from "@playwright/test";

const base = process.env.BASE ?? "http://127.0.0.1:4180";
const sizes = (process.env.SIZES ?? "1280x720@1.5").split(",").map((s) => {
  const m = s.match(/^(\d+)x(\d+)(?:@([\d.]+))?$/);
  if (!m) throw new Error(`a size is WxH@scale, not "${s}"`);
  return { w: Number(m[1]), h: Number(m[2]), scale: Number(m[3] ?? 1) };
});
const FLIGHTS = [
  // The British pass: a near ship, a far one, the other column's.
  "10.8:prince",
  "11.2:victory",
  "11.2:royal-sovereign",
  // Within the Victory's close-up, to her (no other ship can be clicked there).
  "12.6:victory",
  // The allied pass: the eye crosses the line to her lit side; a ship of
  // the doubled rear, seen from her shaded side.
  "14.3:santa-ana",
  "14.3:algesiras",
  "14.6:bucentaure",
  // Within the Santísima Trinidad's close-up.
  "15.7:santisima-trinidad",
  // From the review's first screens, still high over both fleets, to a ship
  // the passes never show (the plan's ink going out under the glide).
  "9.5:intrepide",
  // And on from one ship's card to another's.
  "14.3:aigle>any",
];
const flights = (process.argv.length > 2 ? process.argv.slice(2) : FLIGHTS).map(
  (f) => {
    const m = f.match(/^([\d.]+):([a-z-]+)(?:>([a-z-]+))?$/);
    // (">any" is found on the page, in the first ship's card's view.)
    if (!m) throw new Error(`a flight is screen:ship[>ship], not "${f}"`);
    return { screen: Number(m[1]), ship: m[2], next: m[3] ?? null, name: f };
  },
);
const FPS = 60;
const SPIKE = 1.6;
const END = 0.012;
const JERK_PLACE = 0.1;
const JERK_SIZE = 0.05;
const JUMP = 0.25;
const FADE = 0.35;
/** Real metres a world km at the fleets' latitude. */
const M_PER_KM = 1000 * Math.cos((36.15 * Math.PI) / 180);

const browser = await chromium.launch({ channel: "chromium" });
const out = [];
let failed = 0;
for (const { w, h, scale } of sizes) {
  const context = await browser.newContext({
    viewport: { width: w, height: h },
    deviceScaleFactor: scale,
  });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto(`${base}/?quality=0`);
  await page.waitForFunction(
    () => window.__road?.ready === true && window.__fleets?.ready === true,
    null,
    { timeout: 240_000 },
  );
  const html = await (await fetch(`${base}/`)).text();
  const build =
    html.match(/\\?"b\\?":\\?"([A-Za-z0-9_-]{6,64})\\?"/)?.[1] ?? "?";
  console.log(`${build} ${w}x${h} at ${scale}: ${flights.length} flights`);
  for (const flight of flights) {
    await page.evaluate((q) => window.__fleets.jump(q), flight.screen / 18);
    await page.waitForFunction(
      () => {
        const st = window.__fleets.state();
        return st.made && st.active;
      },
      null,
      { timeout: 120_000 },
    );
    await page.waitForTimeout(2500);
    const got = await page.evaluate(
      async ({ ship, next, FPS }) => {
        const f = window.__fleets;
        const s = f.state().screens;
        const y0 = window.scrollY;
        const raf = () => new Promise((r) => requestAnimationFrame(r));
        const strength = (selector) => {
          const el = document.querySelector(selector);
          return el ? Number(getComputedStyle(el).opacity) : -1;
        };
        const names = [];
        const doms = [];
        const secs = [];
        const marks = {};
        let k = 0;
        // (The frames in which the names' layer answered at all: in a
        // close-up and on the review's first screens it letters none.)
        let named = 0;
        // A flight begins as a reader's does: on a ship he can click.
        const clickable = f.shipSpot(ship) !== null;
        // (Every clock of a frame held to the one step: the frame's own
        // time too, by which the drawings ease, so a frame that took long
        // on a busy machine is still a sixtieth of a second to them.)
        const t0 = performance.now() / 1000;
        const frame = async () => {
          await raf();
          f.frameAt(s, t0 + k / FPS);
          const n = f.shipNames();
          if (n) named++;
          names.push(n ? n.names.map((x) => [x.id, x.opacity]) : []);
          doms.push([
            strength("[data-el=ship-card]"),
            strength("#fleets [data-el=card-inner]"),
            strength("#fleets [data-el=chapter-inner]"),
          ]);
          secs.push(f.card().seconds);
          k++;
        };
        const laid = (id) => {
          const leaf = document.querySelector("[data-el=ship-card]");
          return (
            f.card().placed &&
            leaf?.getAttribute("data-ship") === id &&
            Number(getComputedStyle(leaf).opacity) > 0.999
          );
        };
        f.hold(true);
        f.flyClock(1 / FPS);
        f.shipNamesClock(1 / FPS);
        f.record(true, 3000);
        f.flight(true);
        let opened = true;
        let clickableNext = true;
        let flownOn = "";
        try {
          for (let i = 0; i < 12; i++) await frame();
          marks.open = k;
          opened = await f.openCard(ship);
          for (let i = 0; i < 900 && !laid(ship); i++) await frame();
          marks.placed = k;
          for (let i = 0; i < 12; i++) await frame();
          if (next) {
            marks.on = k;
            if (next === "any") {
              const leaf = document
                .querySelector("[data-el=ship-card]")
                .getBoundingClientRect();
              // (The one nearest the frame's middle: the same at every size.)
              let least = Number.POSITIVE_INFINITY;
              next = "";
              for (const id of f.ids) {
                if (id === ship) continue;
                const spot = f.shipSpot(id);
                if (
                  !spot ||
                  (spot[0] >= leaf.left - 2 &&
                    spot[0] <= leaf.right + 2 &&
                    spot[1] >= leaf.top - 2 &&
                    spot[1] <= leaf.bottom + 2)
                )
                  continue;
                const off = Math.hypot(
                  spot[0] / window.innerWidth - 0.5,
                  spot[1] / window.innerHeight - 0.5,
                );
                if (off < least) {
                  least = off;
                  next = id;
                }
              }
            }
            if (!next || f.shipSpot(next) === null) clickableNext = false;
            flownOn = next;
            opened = next ? (await f.openCard(next)) && opened : false;
            for (let i = 0; i < 900 && next && !laid(next); i++) await frame();
            marks.placedNext = k;
            for (let i = 0; i < 12; i++) await frame();
          }
          marks.close = k;
          f.closeCard();
          for (let i = 0; i < 900 && f.card().phase !== 0; i++) await frame();
          marks.back = k;
          for (let i = 0; i < 40; i++) await frame();
        } finally {
          f.hold(false);
          f.flyClock(null);
          f.shipNamesClock(null);
        }
        return {
          opened,
          clickable,
          clickableNext,
          flownOn,
          named: named > 0,
          shown: names.reduce((n, row) => Math.max(n, row.length), 0),
          rec: f.record(false),
          flight: f.flight(false),
          names,
          doms,
          secs,
          marks,
          ids: f.ids,
          y: [y0, window.scrollY],
          leafLeft: document.querySelector("[data-el=ship-card]") !== null,
          card: f.card(),
        };
      },
      { ship: flight.ship, next: flight.next, FPS },
    );
    const problems = [];
    // (SELFTEST=1: four frames taken out of the middle of the first glide,
    // which the check must then call a jump.)
    if (process.env.SELFTEST) {
      const cut = got.marks.open + 25;
      got.flight.splice(cut, 4);
      got.rec.data.splice(cut * got.rec.stride, 4 * got.rec.stride);
      got.rec.frames -= 4;
      got.names.splice(cut, 4);
      got.doms.splice(cut, 4);
      got.secs.splice(cut, 4);
      for (const key of Object.keys(got.marks))
        if (got.marks[key] > cut) got.marks[key] -= 4;
    }
    const F = got.flight;
    const { rec, marks, ids } = got;
    const n = ids.length;
    const at = (k, i, j) =>
      rec.data[k * rec.stride + rec.head + i * rec.ship + j];
    if (!got.opened) problems.push("her card did not open");
    if (!got.clickable)
      problems.push(
        "she cannot be clicked from that screen (a flight is to begin as a reader's does: choose another)",
      );
    if (!got.clickableNext)
      problems.push(
        "the second ship cannot be clicked from the first's card (choose another)",
      );
    if (F.length !== rec.frames)
      problems.push(`${F.length} camera frames for ${rec.frames} of ships`);
    const frames = Math.min(F.length, rec.frames);
    // The camera.
    const eye = (k) => [F[k][2], F[k][3], F[k][4]];
    const aim = (k) => [F[k][5], F[k][6], F[k][7]];
    const lens = (k) => [Math.log(F[k][8])];
    const dist = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]));
    const before = marks.open - 1;
    const last = frames - 1;
    const back = Math.max(
      dist(eye(before), eye(last)),
      dist(aim(before), aim(last)),
      Math.abs(F[before][8] - F[last][8]),
    );
    if (back > 1e-9)
      problems.push(
        `the camera after the glide back is not the one before the click (${back.toExponential(2)})`,
      );
    // At rest in a card's view: no step.
    const rests = [[marks.placed, marks.on ?? marks.close]];
    if (marks.placedNext) rests.push([marks.placedNext, marks.close]);
    let restStep = 0;
    for (const [a, b] of rests)
      for (let k = a + 1; k < b; k++)
        restStep = Math.max(
          restStep,
          dist(eye(k), eye(k - 1)) * M_PER_KM,
          dist(aim(k), aim(k - 1)) * M_PER_KM,
        );
    if (restStep > 1e-4)
      problems.push(
        `the camera moves at rest in the card's view (${restStep.toFixed(4)} m a frame)`,
      );
    // The glides: each from its first frame to its last (the frames in which
    // the fly-to's phase is a glide's, and the frame before and after).
    const glides = [];
    for (let k = 1; k < frames; k++) {
      const p = F[k][0];
      const gliding = p === 1 || p === 3;
      const was = F[k - 1][0] === 1 || F[k - 1][0] === 3;
      // (A glide begins where the phase becomes a glide's, or changes from
      // one glide to another: the way back, or on to another ship.)
      if (gliding && (!was || F[k - 1][0] !== p || F[k][1] < F[k - 1][1]))
        glides.push({ from: k, to: k, phase: p });
      else if (gliding) glides[glides.length - 1].to = k;
    }
    const spikes = (series, from, to, floor, what, ends = true) => {
      const step = (k) => dist(series(k), series(k - 1));
      let whole = 0;
      for (let k = from; k <= to; k++) whole += step(k);
      let most = 0;
      for (let k = from; k <= to; k++) {
        const here = step(k);
        most = Math.max(most, here);
        const near = Math.max(
          k - 1 >= 1 ? step(k - 1) : 0,
          k + 1 < frames ? step(k + 1) : 0,
        );
        if (here > SPIKE * near + floor(whole))
          problems.push(
            `${what} jumps at frame ${k} (${k - from + 1} of the glide): a step of ${here.toPrecision(3)} beside ${near.toPrecision(3)}`,
          );
      }
      // From rest and to rest.
      for (const k of ends ? [from, to] : [])
        if (whole > 0 && step(k) > END * whole + floor(whole))
          problems.push(
            `${what} steps ${((100 * step(k)) / whole).toFixed(1)} % of its way in the glide's ${k === from ? "first" : "last"} frame`,
          );
      return { whole, most };
    };
    // (The check cannot pass having checked nothing: a glide to her and one
    // back, a second to her for a flight on, each of some length; a frame of
    // the names and of the page for each of the camera.)
    const wanted = flight.next ? 3 : 2;
    if (
      glides.length !== wanted ||
      glides.some((g) => g.to - g.from < 30) ||
      glides[glides.length - 1].phase !== 3
    )
      problems.push(
        `${glides.length} glides found (${glides.map((g) => `${g.phase}: ${g.to - g.from + 1} frames`).join(", ")}), not ${wanted}`,
      );
    if (got.names.length !== frames || got.doms.length !== frames)
      problems.push("the names' or the page's frames are not the camera's");
    if (!got.named)
      problems.push("the names' layer gave no frame (no names were read)");
    const ways = [];
    for (const g of glides) {
      // (The frame after the glide's last is the view it came to.)
      const to = Math.min(frames - 1, g.to + 1);
      const e = spikes(
        (k) => eye(k).map((v) => v * M_PER_KM),
        g.from,
        to,
        (whole) => 0.004 * whole + 0.02,
        "the eye",
      );
      spikes(
        (k) => aim(k).map((v) => v * M_PER_KM),
        g.from,
        to,
        (whole) => 0.004 * whole + 0.02,
        "the aim",
      );
      spikes(lens, g.from, to, () => 0.002, "the lens");
      const high = Math.max(
        ...F.slice(g.from, to + 1).map((r) => r[4] * M_PER_KM),
      );
      // Its time, and its frames by it.
      const seconds = got.secs[g.from];
      const count = g.to - g.from + 1;
      if (!(seconds >= 0.9 - 1e-9 && seconds <= 1.4 + 1e-9))
        problems.push(`a glide of ${seconds} s (0.9 to 1.4)`);
      else if (Math.abs(count - seconds * FPS) > 1)
        problems.push(`a glide of ${seconds.toFixed(3)} s in ${count} frames`);
      ways.push({
        phase: g.phase,
        seconds,
        frames: count,
        metres: e.whole,
        most: e.most,
        high,
      });
    }
    // The way back as long as the way to her (a flight with no flight on).
    if (
      !flight.next &&
      ways.length === 2 &&
      ways[1].seconds !== ways[0].seconds
    )
      problems.push(
        `the way back takes ${ways[1].seconds} s, the way to her ${ways[0].seconds}`,
      );
    // The card's ship on screen: her own place, device px.
    // (Only while she is in the frame or within half a frame of it: beyond
    // that there is nothing of her to see step, and a place reckoned for a
    // ship beside or behind the eye runs off to any distance. The frames of
    // a glide she spends out there are counted, for the record.)
    const carded = (k) => F[k][9];
    const fw = w * scale;
    const fh = h * scale;
    let outside = 0;
    for (const g of glides) {
      const i = carded(g.from);
      if (i < 0) continue;
      const near = (k) =>
        at(k, i, 5) > -0.5 * fw &&
        at(k, i, 5) < 1.5 * fw &&
        at(k, i, 6) > -0.5 * fh &&
        at(k, i, 6) < 1.5 * fh;
      const to = Math.min(frames - 1, g.to + 1);
      // The stretches of the glide she is near the frame, each by itself.
      let from = -1;
      for (let k = g.from; k <= to + 1; k++) {
        const in_ = k <= to && near(k) && near(k - 1);
        if (k <= to && !near(k)) outside++;
        if (in_ && from < 0) from = k;
        if (!in_ && from >= 0) {
          if (k - 1 > from)
            spikes(
              (j) => [at(j, i, 5), at(j, i, 6)],
              from,
              k - 1,
              (whole) => 0.004 * whole + 1,
              `${ids[i]} on screen`,
              false,
            );
          from = -1;
        }
      }
    }
    // Every ship: vanished, or her drawing jerks (pass-measure.mjs's rules).
    let vanished = 0;
    let jerks = 0;
    let sizeJerks = 0;
    let maxMove = 0;
    let maxSize = 0;
    const examples = [];
    for (let i = 0; i < n; i++)
      for (let k = Math.max(1, marks.open - 1); k < frames; k++) {
        const inF = at(k, i, 8);
        const g = at(k, i, 0);
        const d = at(k, i, 1);
        const lay = at(k, i, 9);
        const dn = at(k, i, 10);
        const pres = 1 - (1 - g) * (1 - dn);
        if (inF && lay >= 0.5 && pres < 0.5) {
          vanished++;
          if (examples.length < 6)
            examples.push(
              `${ids[i]} vanished at frame ${k} (phase ${F[k][0]}, ${F[k][1].toFixed(2)}): glyph ${g.toFixed(2)}, drawn ${dn.toFixed(2)}`,
            );
        }
        if (
          k + 1 < frames &&
          inF &&
          d >= 0.5 &&
          at(k - 1, i, 1) >= 0.5 &&
          at(k + 1, i, 1) >= 0.5
        ) {
          const tall = Math.max(1, at(k, i, 4));
          const ox = (j) => at(j, i, 2) - at(j, i, 5);
          const oy = (j) => at(j, i, 3) - at(j, i, 6);
          const move =
            Math.hypot(
              ox(k + 1) - 2 * ox(k) + ox(k - 1),
              oy(k + 1) - 2 * oy(k) + oy(k - 1),
            ) / tall;
          const r = (j) =>
            Math.log(Math.max(1, at(j, i, 4)) / Math.max(1, at(j, i, 7)));
          const size = Math.abs(r(k + 1) - 2 * r(k) + r(k - 1));
          maxMove = Math.max(maxMove, move);
          maxSize = Math.max(maxSize, size);
          if (move > JERK_PLACE) {
            jerks++;
            if (examples.length < 6)
              examples.push(
                `${ids[i]} jerks in place at frame ${k} (phase ${F[k][0]}, ${F[k][1].toFixed(2)}): ${move.toFixed(3)} of her ${tall.toFixed(0)} px`,
              );
          }
          if (size > JERK_SIZE) {
            sizeJerks++;
            if (examples.length < 6)
              examples.push(
                `${ids[i]} jerks in size at frame ${k} (phase ${F[k][0]}, ${F[k][1].toFixed(2)}): ${size.toFixed(3)}, drawn ${tall.toFixed(0)} px of her own ${at(k, i, 7).toFixed(0)}`,
              );
          }
        }
      }
    if (vanished) problems.push(`${vanished} ship-frames vanished`);
    if (jerks) problems.push(`${jerks} jerks of a drawing's place`);
    if (sizeJerks) problems.push(`${sizeJerks} jerks of a drawing's size`);
    // The names.
    let nameJerks = 0;
    let nameMost = 0;
    const seen = new Map();
    got.names.forEach((row, k) => {
      const now = new Map(row);
      for (const id of new Set([...seen.keys(), ...now.keys()])) {
        const a = seen.get(id) ?? 0;
        const b = now.get(id) ?? 0;
        if (k > 0) {
          nameMost = Math.max(nameMost, Math.abs(b - a));
          if (Math.abs(b - a) > JUMP) {
            nameJerks++;
            if (examples.length < 8)
              examples.push(
                `the name ${id} steps ${a.toFixed(2)} to ${b.toFixed(2)} at frame ${k}`,
              );
          }
        }
        seen.set(id, b);
      }
    });
    if (nameJerks) problems.push(`${nameJerks} jerks of a name's strength`);
    // The page's own.
    let fadeMost = 0;
    for (let k = 1; k < got.doms.length; k++)
      for (let j = 0; j < 3; j++) {
        const a = got.doms[k - 1][j];
        const b = got.doms[k][j];
        // (The leaf is not on the page before it opens and after it has gone.)
        if (a < 0 || b < 0) continue;
        fadeMost = Math.max(fadeMost, Math.abs(b - a));
        if (Math.abs(b - a) > FADE)
          problems.push(
            `${["the leaf", "the caption", "the chapter marker"][j]} steps ${a.toFixed(2)} to ${b.toFixed(2)} at frame ${k}`,
          );
      }
    const end = got.doms[got.doms.length - 1];
    if (end[1] < 0.999) problems.push(`the caption is left at ${end[1]}`);
    if (end[2] < 0.999)
      problems.push(`the chapter marker is left at ${end[2]}`);
    if (got.card.id !== null || got.card.held || got.card.phase !== 0)
      problems.push(`the card is left ${JSON.stringify(got.card)}`);
    if (Math.abs(got.y[1] - got.y[0]) > 0.5)
      problems.push(`the scroll moved from ${got.y[0]} to ${got.y[1]}`);
    const leafFrames = marks.placed - marks.open;
    console.log(
      `  ${flight.name}${got.flownOn && flight.next === "any" ? ` (on to ${got.flownOn})` : ""}: ${problems.length ? "FAILED" : "met"}; ${ways
        .map(
          (g) =>
            `${g.phase === 1 ? "to her" : "back"} ${g.seconds.toFixed(3)} s, ${g.frames} frames, the eye's way ${g.metres.toFixed(0)} m (${g.most.toFixed(1)} m a frame at the most, ${g.high.toFixed(0)} m up at the highest)`,
        )
        .join("; ")}; her leaf whole ${leafFrames} frames after the click; ` +
        `ships: ${vanished} vanished, ${jerks} jerks of place (${maxMove.toFixed(3)} at the most), ${sizeJerks} of size (${maxSize.toFixed(3)}); ` +
        `the card's ship beyond half a frame of the frame in ${outside} frames of the glides; names: ${got.shown} at the most in a frame, ${nameJerks} jerks (${nameMost.toFixed(2)} a frame at the most); the page's own ${fadeMost.toFixed(2)} a frame at the most; the camera back to ${back.toExponential(1)}`,
    );
    for (const p of problems.slice(0, 12)) console.log(`    ${p}`);
    for (const e of examples) console.log(`    ${e}`);
    if (problems.length) failed++;
    out.push({
      size: `${w}x${h}@${scale}`,
      flight: flight.name,
      problems,
      ways,
      leafFrames,
      vanished,
      jerks,
      sizeJerks,
      maxMove,
      maxSize,
      nameJerks,
      nameMost,
      fadeMost,
      back,
    });
  }
  if (errors.length) {
    failed++;
    console.log(`${w}x${h}: page errors: ${errors.join("; ")}`);
  }
  await context.close();
}
await browser.close();
if (process.env.JSON) await writeFile(process.env.JSON, JSON.stringify(out));
if (failed) {
  console.error(`fly-check: ${failed} of ${out.length} flights failed`);
  process.exit(1);
}
console.log(
  `fly-check: ${out.length} flights, none with a jump of the camera, a ship vanished or jerking, or a name or a caption stepping; every glide 0.9 to 1.4 s by its frames, every way back as long as its way in`,
);
