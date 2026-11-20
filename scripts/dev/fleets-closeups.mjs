// Scene 3's two close-ups (A4 part 3): their frames and their checks.
// Development only; not `npm run screenshots`.
//   node scripts/dev/fleets-closeups.mjs shots <out-dir> [screen ...]
//     Frames at screens of the scene's scroll (default: each close-up's
//     closest frame), each once its drawings and the large drawing have
//     settled, with the close-up's numbers: her main truck on screen, the
//     large drawing's size, memory and texels a device pixel, the times of
//     its making. NAME=<prefix> names the files.
//   node scripts/dev/fleets-closeups.mjs scroll <out-dir>
//     A reader's scroll through both close-ups at SPEED px a second (300
//     and 800 by default), forward and back, by the wheel: for each
//     close-up and pass, whether the large drawing was ready before the
//     glide began to show her larger than the atlas draws her, the frames
//     in which she showed no drawing, the frames late by more than a frame
//     and a half, and the largest change of her size's step between frames
//     (a jerk). Exit 1 on a failure. Not a measurement of the frame's time.
// BASE (http://127.0.0.1:3000), W, H, S (1280, 720, 1.5), QUALITY (0),
// QUERY (more of the page's query).
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { chromium } from "@playwright/test";

const base = process.env.BASE ?? "http://127.0.0.1:3000";
const [mode, outDir, ...rest] = process.argv.slice(2);
if (!mode || !outDir) {
  console.log(
    "usage: node scripts/dev/fleets-closeups.mjs shots|scroll <out-dir> [screen ...]",
  );
  process.exit(1);
}
const W = Number(process.env.W ?? 1280);
const H = Number(process.env.H ?? 720);
const S = Number(process.env.S ?? 1.5);
await mkdir(outDir, { recursive: true });
const browser = await chromium.launch({ channel: "chromium" });
const page = await (
  await browser.newContext({
    viewport: { width: W, height: H },
    deviceScaleFactor: S,
  })
).newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
page.on("console", (m) => {
  if (m.type() === "error") errors.push(m.text());
});
await page.goto(
  `${base}/?quality=${process.env.QUALITY ?? 0}${process.env.QUERY ?? ""}`,
);
await page.waitForFunction(
  () => window.__road?.ready === true && window.__fleets?.ready === true,
  null,
  { timeout: 240_000 },
);
const html = await (await fetch(`${base}/`)).text();
const buildId =
  html.match(/\\?"b\\?":\\?"([A-Za-z0-9_-]{6,64})\\?"/)?.[1] ?? "dev";
console.log(`build ${buildId} at ${base}; ${W}x${H} at ${S}`);
let failed = false;
const length = await page.evaluate(() => window.__fleets.pin.length);
const closeUps = await page.evaluate(() => window.__fleets.closeUps().list);

/** Waits until the scrub has come to rest, the drawings' queue is empty and the large drawing, if one is asked for, is ready. */
const settle = async (ms = 1200) => {
  await page.waitForTimeout(ms);
  let calm = 0;
  for (let k = 0; k < 600 && calm < 12; k++) {
    await page.waitForTimeout(50);
    const s = await page.evaluate(() => {
      const f = window.__fleets;
      const sp = f.sprites;
      const st = f.state();
      const large = f.closeUps().large;
      return {
        busy: sp ? sp.queued + sp.inFlight + sp.pending : 0,
        waiting: st.screens > 0.6 && !st.made,
        large: large
          ? large.asked || (large.ship !== "" && !large.ready && !large.refused)
          : false,
      };
    });
    calm = s.busy === 0 && !s.waiting && !s.large ? calm + 1 : 0;
  }
  await page.waitForTimeout(600);
};
const numbers = () =>
  page.evaluate(() => {
    const f = window.__fleets;
    const sp = f.sprites;
    const c = f.closeUps();
    return {
      screens: f.state().screens,
      clock: f.clock(),
      list: c.list,
      large: c.large,
      stats: sp && {
        largeMB: sp.largeMB,
        largeMaxMB: sp.largeMaxMB,
        largeW: sp.largeW,
        largeH: sp.largeH,
        wideW: sp.wideW,
        wideH: sp.wideH,
        largeShown: sp.largeShown,
        largeTexels: sp.largeTexels,
        largePaintMs: sp.largePaintMs,
        largeUploadMs: sp.largeUploadMs,
        largeUploadMaxMs: sp.largeUploadMaxMs,
        largeStorageMs: sp.largeStorageMs,
        largeMipMs: sp.largeMipMs,
        largeMadeMs: sp.largeMadeMs,
        largeMade: sp.largeMade,
        largeReleased: sp.largeReleased,
        atlasMB: sp.atlasMB,
        painterErrors: sp.painterErrors,
        shownLost: sp.shownLost,
      },
      gpuMB: f.stats.gpuMB ?? null,
      dpr: window.devicePixelRatio,
    };
  });

if (mode === "shots") {
  const screens = rest.length
    ? rest.map(Number)
    : closeUps.map((c) => (c.span[1] + c.span[2]) / 2);
  const name = process.env.NAME ?? "close-up";
  for (const s of screens) {
    await page.evaluate((p) => window.__fleets.jump(p), s / length);
    await settle();
    const n = await numbers();
    const at = n.list.find((c) => c.share > 0) ?? null;
    const file = path.join(
      outDir,
      `${name}-${at ? `${at.id}-` : ""}${s.toFixed(2)}-${W}x${H}.png`,
    );
    await page.screenshot({ path: file });
    const st = n.stats;
    console.log(
      `screen ${s.toFixed(2)} (the clock ${n.clock.toFixed(2)}): ${
        at
          ? `${at.id} in by ${at.share.toFixed(3)}, her main truck ${at.truck.toFixed(0)} device px (${(at.truck / n.dpr).toFixed(0)} CSS), her drawing ${at.drawAlpha.toFixed(2)}`
          : "no close-up"
      }; the large drawing ${
        n.large?.ship
          ? `of ${n.large.ship}: the whole of her ${st.wideW} x ${st.wideH} texels and the frame's part ${st.largeW} x ${st.largeH}, ${st.largeMB.toFixed(1)} MB together with their mip levels (the most since the page loaded ${st.largeMaxMB.toFixed(1)}), ${n.large.ready ? "ready" : n.large.refused ? "REFUSED" : "not ready"}, shown ${st.largeShown.toFixed(2)}, ${st.largeTexels ? `${st.largeTexels.toFixed(3)} texels a device px` : "not on screen"}; painted in ${st.largePaintMs.toFixed(0)} ms (the two), uploaded in ${st.largeUploadMs.toFixed(1)} ms of the main thread (the longest call ${st.largeUploadMaxMs.toFixed(2)}: the storage ${st.largeStorageMs.toFixed(2)}, the mip levels ${st.largeMipMs.toFixed(2)}), ready ${st.largeMadeMs.toFixed(0)} ms after its asking; made ${st.largeMade}, let go ${st.largeReleased}`
          : "none"
      }; the atlas ${st.atlasMB.toFixed(0)} MB; -> ${path.basename(file)}`,
    );
    if (at && at.share > 0.999) {
      if (!n.large?.ready || st.largeShown < 0.999) {
        console.log(
          `FAILED: the large drawing does not show whole in ${at.id}'s closest frame`,
        );
        failed = true;
      } else if (st.largeTexels < 1) {
        console.log(
          `FAILED: ${st.largeTexels.toFixed(3)} texels a device pixel in ${at.id}'s closest frame, under one`,
        );
        failed = true;
      }
    }
  }
} else if (mode === "scroll") {
  const speeds = (process.env.SPEED ?? "300,800").split(",").map(Number);
  const vh = await page.evaluate(() => window.innerHeight);
  const first = Math.min(...closeUps.map((c) => c.span[0])) - 3.2;
  const last = Math.max(...closeUps.map((c) => c.span[3])) + 1.2;
  const lines = [];
  for (const speed of speeds)
    for (const dir of [1, -1]) {
      const from = dir > 0 ? first : Math.min(length, last + 2);
      const to = dir > 0 ? last : first + 1.5;
      await page.evaluate((p) => window.__fleets.jump(p), from / length);
      await settle(800);
      // The frames, recorded in the page: the time, the scroll's screen,
      // each close-up's share, her drawn truck and drawing, the large
      // drawing's state.
      await page.evaluate(() => {
        const f = window.__fleets;
        const rows = [];
        window.__closeRec = rows;
        const tick = () => {
          if (window.__closeRec !== rows) return;
          const c = f.closeUps();
          const sp = f.sprites;
          rows.push([
            performance.now(),
            f.state().screens,
            ...c.list.flatMap((x) => [x.share, x.truck, x.drawAlpha]),
            c.large?.ready ? 1 : 0,
            c.large?.shown ?? 0,
            c.large?.ship ?? "",
            sp ? sp.shownLost : 0,
          ]);
          requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      });
      // The wheel, as a reader's: a step every 16 ms.
      const total = Math.abs(to - from) * vh;
      const step = (speed * 16) / 1000;
      await page.mouse.move(W / 2, H / 2);
      const t0 = Date.now();
      let sent = 0;
      while (sent < total) {
        const due = Math.min(total, ((Date.now() - t0) / 1000) * speed);
        if (due - sent >= step * 0.5 || due >= total) {
          // (The wheel's turn is in device px: pass-measure.mjs.)
          await page.mouse.wheel(0, dir * (due - sent) * S);
          sent = due;
        } else await page.waitForTimeout(4);
      }
      await page.waitForTimeout(1800);
      const rows = await page.evaluate(() => {
        const r = window.__closeRec;
        window.__closeRec = null;
        return r;
      });
      const n = closeUps.length;
      const col = (k) => 2 + k * 3;
      let late = 0;
      let worst = 0;
      const lateAt = [];
      const median = (() => {
        const d = [];
        for (let i = 1; i < rows.length; i++)
          d.push(rows[i][0] - rows[i - 1][0]);
        d.sort((a, b) => a - b);
        return d[d.length >> 1] ?? 16.7;
      })();
      const moving = rows.filter(
        (r, i) => i > 0 && Math.abs(r[1] - rows[i - 1][1]) > 1e-5,
      );
      for (let i = 1; i < rows.length; i++) {
        if (Math.abs(rows[i][1] - rows[i - 1][1]) <= 1e-5) continue;
        const d = rows[i][0] - rows[i - 1][0];
        worst = Math.max(worst, d);
        if (d > median * 1.5 + 1) {
          late++;
          lateAt.push(`${rows[i][1].toFixed(2)} (${d.toFixed(0)} ms)`);
        }
      }
      const head = `${speed} px/s ${dir > 0 ? "forward" : "back"} (screens ${from.toFixed(1)} to ${to.toFixed(1)}, ${moving.length} frames in motion, the frame ${median.toFixed(1)} ms, the longest ${worst.toFixed(1)} ms, ${late} late${lateAt.length ? `: at screens ${lateAt.slice(0, 12).join(", ")}` : ""})`;
      console.log(head);
      lines.push(head);
      closeUps.forEach((c, k) => {
        // The frames of this close-up, in the order the reader met them.
        const mine = rows.filter((r) => r[col(k)] > 0);
        if (!mine.length) {
          const line = `  ${c.id}: FAILED: the scroll never came into it`;
          console.log(line);
          lines.push(line);
          failed = true;
          return;
        }
        // From where she is drawn larger than the atlas's largest drawing
        // (432 device px for the main truck), she needs the large one.
        const needs = mine.filter((r) => r[col(k) + 1] > 432 * 1.3);
        const notReady = needs.filter(
          (r) => !(r[2 + n * 3] === 1 && r[4 + n * 3] === c.ship),
        );
        // The closest frame (the close-up wholly in): the large drawing whole in it?
        const hold = mine.filter((r) => r[col(k)] >= 0.999);
        const notShown = hold.filter((r) => r[3 + n * 3] < 0.999);
        const least = mine.reduce(
          (m, r) => (r[col(k) + 1] > 432 ? Math.min(m, r[col(k) + 2]) : m),
          1,
        );
        // (Large on screen and her drawing not whole: gone, or going. A ship
        // that only comes into the frame as the glide begins is not that.)
        const gone = mine.filter(
          (r) => r[col(k) + 1] > 432 && r[col(k) + 2] < 0.999,
        ).length;
        const readyAt = rows.findIndex(
          (r) => r[2 + n * 3] === 1 && r[4 + n * 3] === c.ship,
        );
        const firstIn = rows.indexOf(mine[0]);
        // Jerks: her drawn size's logarithm, its step's change from frame to frame.
        let jerk = 0;
        for (let i = 2; i < mine.length; i++) {
          // (Only while her drawing is whole: coming in, it takes its size unseen.)
          if (
            mine[i][col(k) + 2] < 0.999 ||
            mine[i - 1][col(k) + 2] < 0.999 ||
            mine[i - 2][col(k) + 2] < 0.999
          )
            continue;
          const a = Math.log(mine[i][col(k) + 1] / mine[i - 1][col(k) + 1]);
          const b = Math.log(mine[i - 1][col(k) + 1] / mine[i - 2][col(k) + 1]);
          if (Number.isFinite(a) && Number.isFinite(b))
            jerk = Math.max(jerk, Math.abs(a - b));
        }
        const lost = rows[rows.length - 1][5 + n * 3] - rows[0][5 + n * 3];
        const ok =
          notReady.length === 0 &&
          gone === 0 &&
          lost === 0 &&
          hold.length > 0 &&
          notShown.length <= hold.length / 2;
        const line = `  ${c.id}: ${mine.length} frames in the close-up, ${needs.length} with her over 1.3 of the atlas's largest; the large drawing ${
          readyAt >= 0 && readyAt <= firstIn
            ? `ready ${((mine[0][0] - rows[readyAt][0]) / 1000).toFixed(2)} s before the glide began`
            : readyAt >= 0
              ? `ready ${((rows[readyAt][0] - mine[0][0]) / 1000).toFixed(2)} s AFTER the glide began`
              : "never ready"
        }; frames needing it without it ${notReady.length}; ${hold.length} frames of the closest view, ${notShown.length} of them before the large drawing was whole; frames with her large on screen and her drawing not whole ${gone} (its least ${least.toFixed(2)}); drawings lost ${lost}; her size's largest change of step ${jerk.toFixed(4)}${ok ? "" : "  FAILED"}`;
        console.log(line);
        lines.push(line);
        if (!ok) failed = true;
      });
    }
  await writeFile(
    path.join(outDir, `scroll-${W}x${H}.txt`),
    [`build ${buildId} at ${base}; ${W}x${H} at ${S}`, ...lines, ""].join("\n"),
  );
}
if (errors.length) {
  console.log(`page errors: ${errors.slice(0, 5).join(" | ")}`);
  failed = true;
}
await browser.close();
process.exit(failed ? 1 : 0);
