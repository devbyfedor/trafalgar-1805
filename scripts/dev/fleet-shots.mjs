// Screenshots of the fleet lab (/lab/fleet/, scene 3's ships, A2) at the
// laptop's size, 1280×720 at 1.5 (development only; not `npm run
// screenshots`, which would overwrite scene 1's approved frames).
//   node scripts/dev/fleet-shots.mjs <out-dir> [name ...]
// Needs a server with the lab pages: `npm run dev` (the default base,
// http://127.0.0.1:3000) or a labs build served on another port with
// BASE=http://127.0.0.1:<port>. Each shot waits for the lab's ships to be
// painted (window.__fleetLab.ready) and prints the drawings' times.
import { mkdir } from "node:fs/promises";
import path from "node:path";
import { chromium } from "@playwright/test";

const SHOTS = {
  // Part 1's two types (A2 part 1), under their first names.
  "british-dawn-sheet": "view=sheet&type=british&light=dawn",
  "british-forenoon-sheet": "view=sheet&type=british&light=forenoon",
  "french-dawn-sheet": "view=sheet&type=french&light=dawn",
  "french-forenoon-sheet": "view=sheet&type=french&light=forenoon",
  "british-dawn-fly": "view=fly&type=british&light=dawn",
  "british-forenoon-fly": "view=fly&type=british&light=forenoon",
  "british-approach-fly": "view=fly&type=british&light=approach",
  "french-dawn-fly": "view=fly&type=french&light=dawn",
  "french-forenoon-fly": "view=fly&type=french&light=forenoon",
  "british-dawn-sizes": "view=sizes&type=british&light=dawn",
  "french-forenoon-sizes": "view=sizes&type=french&light=forenoon",
  "against-the-sun": "view=against&light=dawn",
  "engraving-british-dawn": "view=engraving&type=british&light=dawn",
  "compare-one-scale": "view=compare&light=dawn",
  // A2 part 2: every bearing at dawn and about 11.00, the fly-to at both
  // hours, the pass's sizes; the paints; every type at one scale.
  ...Object.fromEntries(
    [
      "four-decker",
      "spanish-three-decker",
      "french-80",
      "spanish-80",
      "british-74",
      "spanish-74",
      "british-64",
      "spanish-64",
    ].flatMap((t) => [
      [`${t}-dawn-sheet`, `view=sheet&type=${t}&light=dawn`],
      [`${t}-forenoon-sheet`, `view=sheet&type=${t}&light=forenoon`],
      [`${t}-dawn-fly`, `view=fly&type=${t}&light=dawn`],
      [`${t}-forenoon-fly`, `view=fly&type=${t}&light=forenoon`],
      [`${t}-sizes`, `view=sizes&type=${t}&light=dawn`],
    ]),
  ),
  "british-74-approach-fly": "view=fly&type=british-74&light=approach",
  // A2 part 3: the frigates and small craft by the same method (their
  // fly-to only a close look: they have no cards), the figureheads close,
  // the Spanish red lids, every type at one scale, each fleet ship by ship.
  ...Object.fromEntries(
    [
      "british-frigate",
      "french-frigate",
      "british-schooner",
      "british-cutter",
      "french-brig",
    ].flatMap((t) => [
      [`${t}-dawn-sheet`, `view=sheet&type=${t}&light=dawn`],
      [`${t}-forenoon-sheet`, `view=sheet&type=${t}&light=forenoon`],
      [`${t}-dawn-fly`, `view=fly&type=${t}&light=dawn`],
      [`${t}-forenoon-fly`, `view=fly&type=${t}&light=forenoon`],
      [`${t}-sizes`, `view=sizes&type=${t}&light=dawn`],
    ]),
  ),
  "british-frigate-approach-fly":
    "view=fly&type=british-frigate&light=approach",
  "british-schooner-approach-fly":
    "view=fly&type=british-schooner&light=approach",
  "heads-dawn": "view=heads&light=dawn",
  "heads-forenoon": "view=heads&light=forenoon",
  "spanish-red-lids-forenoon":
    "view=ships&ids=montanes,santa-ana,santisima-trinidad&light=forenoon",
  "spanish-red-lids-dawn":
    "view=ships&ids=montanes,santa-ana,santisima-trinidad&light=dawn",
  "fleet-british-dawn": "view=line&fleet=british&light=dawn",
  "fleet-british-forenoon": "view=line&fleet=british&light=forenoon",
  "fleet-british-approach": "view=line&fleet=british&light=approach",
  "fleet-combined-dawn": "view=line&fleet=combined&light=dawn",
  "fleet-combined-forenoon": "view=line&fleet=combined&light=forenoon",
  "french-paints": "view=paints&type=french-74&light=forenoon",
  "spanish-paints": "view=paints&type=spanish-74&light=forenoon",
  "spanish-three-decker-paints":
    "view=paints&type=spanish-three-decker&light=forenoon",
  "lineup-one-scale": "view=lineup&light=dawn",
  "line-allied-forenoon": "view=line&fleet=allied&light=forenoon",
  "line-weather-forenoon": "view=line&fleet=weather&light=forenoon",
  "line-lee-forenoon": "view=line&fleet=lee&light=forenoon",
};

const base = process.env.BASE ?? "http://127.0.0.1:3000";
const [outDir, ...only] = process.argv.slice(2);
if (!outDir) {
  console.log("usage: node scripts/dev/fleet-shots.mjs <out-dir> [name ...]");
  process.exit(1);
}
await mkdir(outDir, { recursive: true });
const browser = await chromium.launch({ channel: "chromium" });
const context = await browser.newContext({
  viewport: { width: 1280, height: 720 },
  deviceScaleFactor: 1.5,
});
const page = await context.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
page.on("console", (m) => {
  if (m.type() === "error") errors.push(m.text());
});
for (const [name, query] of Object.entries(SHOTS)) {
  if (only.length && !only.includes(name)) continue;
  await page.goto(`${base}/lab/fleet/?${query}`);
  try {
    await page.waitForFunction(() => window.__fleetLab?.ready, null, {
      timeout: 120_000,
    });
  } catch {
    console.log(`${name}: not ready after 120 s`);
    continue;
  }
  await page.waitForTimeout(500);
  const out = path.join(outDir, `${name}.png`);
  await page.screenshot({ path: out });
  const times = await page.evaluate(() => window.__fleetTimes ?? []);
  console.log(
    `${name}: ${times.map((t) => t.toFixed(1)).join(" ")} ms -> ${out}`,
  );
}
await browser.close();
if (errors.length) {
  console.log(`page errors:\n  ${[...new Set(errors)].join("\n  ")}`);
  process.exit(2);
}
