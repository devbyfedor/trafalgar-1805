// Frames of the engraved sea in the fleet pass lab (/lab/fleet-pass/; the
// sub-brief docs/scene-03-sea-and-close-ups-brief.md, the sea's done
// criteria): low views at dawn toward the sun and away from it, the light
// of about 11.00, and the water at a hull close up, at the laptop's size
// (1280×720 at 1.5), each once its drawings have settled, at rest.
// Development only; not `npm run screenshots`.
//   node scripts/dev/pass-sea.mjs <out-dir> [name ...]
// A name of the form p=0.05 or forenoon:p=0.05 is a frame of the flight
// there.
// BASE (http://127.0.0.1:3000), W, H, S, QUALITY (0), NOSEA=1 (the same
// frames without the engraved sea, for comparison).
import { mkdir } from "node:fs/promises";
import path from "node:path";
import { chromium } from "@playwright/test";

const base = process.env.BASE ?? "http://127.0.0.1:3000";
const [outDir, ...only] = process.argv.slice(2);
if (!outDir) {
  console.log("usage: node scripts/dev/pass-sea.mjs <out-dir> [name ...]");
  process.exit(1);
}
const W = Number(process.env.W ?? 1280);
const H = Number(process.env.H ?? 720);
const S = Number(process.env.S ?? 1.5);

// look: [ship, the eye's bearing from her, km off, km up, the aim's km above her waterline].
const SHOTS = [
  // Dawn, the sun at 102.5°: the eye west-north-west of her, looking at the sun.
  {
    name: "dawn-toward-the-sun",
    state: "dawn",
    look: ["victory", 286, 0.75, 0.07, 0.03],
  },
  {
    name: "dawn-toward-the-sun-2",
    state: "dawn",
    look: ["royal-sovereign", 278, 1.0, 0.07, 0.03],
  },
  // Dawn, the sun behind the eye.
  {
    name: "dawn-from-the-sun",
    state: "dawn",
    look: ["victory", 100, 0.75, 0.07, 0.03],
  },
  {
    name: "dawn-from-the-sun-2",
    state: "dawn",
    look: ["bucentaure", 96, 0.9, 0.07, 0.03],
  },
  // The flight's own low views.
  { name: "dawn-pass-0.380", state: "dawn", p: 0.38 },
  { name: "dawn-pass-0.620", state: "dawn", p: 0.62 },
  // The middle views, and the engraved water fading into the chart's sea.
  { name: "dawn-pass-0.480", state: "dawn", p: 0.48 },
  { name: "dawn-pass-0.530", state: "dawn", p: 0.53 },
  { name: "dawn-pass-0.030", state: "dawn", p: 0.03 },
  { name: "dawn-pass-0.000-handoff", state: "dawn", p: 0 },
  // About 11.00, the sun 41° up at 160°.
  {
    name: "forenoon-toward-the-sun",
    state: "forenoon",
    look: ["victory", 340, 0.75, 0.07, 0.03],
  },
  {
    name: "forenoon-across-the-sun",
    state: "forenoon",
    look: ["royal-sovereign", 250, 0.9, 0.07, 0.03],
  },
  { name: "forenoon-pass-0.620", state: "forenoon", p: 0.62 },
  { name: "forenoon-pass-0.380", state: "forenoon", p: 0.38 },
  // The water at a hull, close: the fly-to, and a crop of it.
  { name: "hull-victory-fly", state: "dawn", fly: "victory" },
  {
    name: "hull-victory-fly-crop",
    state: "dawn",
    fly: "victory",
    clip: [240, 330, 800, 300],
  },
  {
    name: "hull-santa-ana-fly-crop",
    state: "dawn",
    fly: "santa-ana",
    clip: [240, 330, 800, 300],
  },
  {
    name: "hull-victory-forenoon-fly-crop",
    state: "forenoon",
    fly: "victory",
    clip: [240, 330, 800, 300],
  },
  {
    name: "hull-near-crop",
    state: "dawn",
    look: ["royal-sovereign", 300, 0.3, 0.05, 0.02],
    clip: [240, 260, 800, 360],
  },
];

await mkdir(outDir, { recursive: true });
const browser = await chromium.launch({ channel: "chromium" });
const errors = [];
const shots = SHOTS.filter((s) => !only.length || only.includes(s.name));
for (const name of only) {
  const m = /^(?:(dawn|forenoon):)?p=([\d.]+)$/.exec(name);
  if (m)
    shots.push({
      name: `${m[1] ?? "dawn"}-pass-${Number(m[2]).toFixed(3)}`,
      state: m[1] ?? "dawn",
      p: Number(m[2]),
    });
}
for (const state of ["dawn", "forenoon"]) {
  const mine = shots.filter((s) => s.state === state);
  if (!mine.length) continue;
  const page = await (
    await browser.newContext({
      viewport: { width: W, height: H },
      deviceScaleFactor: S,
    })
  ).newPage();
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  await page.goto(
    `${base}/lab/fleet-pass/?quality=${process.env.QUALITY ?? 0}&rest&state=${state}${process.env.NOSEA ? "&nosea" : ""}`,
  );
  await page.waitForFunction(() => window.__pass?.ready === true, null, {
    timeout: 180_000,
  });
  const settle = async () => {
    let calm = 0;
    for (let k = 0; k < 400 && calm < 20; k++) {
      await page.waitForTimeout(50);
      const s = await page.evaluate(() => window.__pass.sprites);
      calm = s && s.queued === 0 && s.inFlight === 0 ? calm + 1 : 0;
    }
    await page.waitForTimeout(600);
  };
  let flown = false;
  for (const shot of mine) {
    if (flown) {
      await page.evaluate(() => window.__pass.flyBack());
      flown = false;
    }
    if (shot.fly) {
      await page.evaluate(() => window.__pass.jump(0.2));
      await settle();
      await page.evaluate((id) => window.__pass.flyTo(id), shot.fly);
      flown = true;
    } else if (shot.look) {
      await page.evaluate(() => window.__pass.jump(0.2));
      const ok = await page.evaluate(
        (l) => window.__pass.lookAt(l[0], l[1], l[2], l[3], l[4]),
        shot.look,
      );
      if (!ok) errors.push(`${shot.name}: no ship ${shot.look[0]}`);
    } else await page.evaluate((p) => window.__pass.jump(p), shot.p);
    await settle();
    const sea = await page.evaluate(() => window.__pass.sea());
    const file = path.join(outDir, `${shot.name}.png`);
    const [x, y, width, height] = shot.clip ?? [0, 0, W, H];
    await page.screenshot({ path: file, clip: { x, y, width, height } });
    console.log(
      `${shot.name}: sea ${sea ? `${sea.strength.toFixed(2)}, ${sea.hulls} hulls` : "off"} -> ${file}`,
    );
  }
  await page.close();
}
if (errors.length)
  console.log(
    `page errors:\n  ${[...new Set(errors)].slice(0, 12).join("\n  ")}`,
  );
await browser.close();
