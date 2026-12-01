// Do scene 3's captions fit their card (stage B, B2 part 4: the review's two
// passes' captions with the hint of the ships' cards at their end)?
// (Development only, not part of the site or the tests.)
//   node scripts/dev/captions-fit.mjs [caption:screen ...]
// Without arguments: the British pass's at screen 10.9 and the allied pass's
// at 14.15, each whole there. Needs a server with the production build
// (BASE, http://127.0.0.1:4180); confirm it with served.mjs first. SIZES the
// sizes as WxH@scale, comma separated (the four sizes); SHOTS=<folder> saves
// each frame as hint-<W>x<H>-<caption>.png (HALF=1: at half size from 2560
// px wide).
//
// For each caption at each size it checks (exit 1 if any fails):
// - it shows whole (its strength 1 with its card's) and ends with the hint,
//   HINT;
// - its lines, as the browser breaks them, lie within the captions' own
//   field of its card (the box the card keeps for them, four lines of the
//   caption's type): none below it, none beyond its right edge;
// - its card lies within the frame, the scene's margin from its edges.
// It prints each caption's lines and the room left under its last.
import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import { chromium } from "@playwright/test";
import sharp from "sharp";

const base = process.env.BASE ?? "http://127.0.0.1:4180";
// QUERY=<a=b&c=d> adds to the page's address; with index=caption (the index
// of the ships' caption variant, B3 part 1) the hint is the sample that takes
// its place there (src/scenes/03-fleets/shiplist/words.ts, HINT_SAMPLE).
const query = process.env.QUERY ?? "";
const HINT = /(^|&)index=caption(&|$)/.test(query)
  ? "Click any ship of the line to open her card, or find her in the index of the ships."
  : "Click any ship of the line to open her card.";
const sizes = (
  process.env.SIZES ?? "1280x720@1.5,1920x1080@1,2560x1440@1,3440x1440@1"
)
  .split(",")
  .map((s) => {
    const m = s.match(/^(\d+)x(\d+)(?:@([\d.]+))?$/);
    if (!m) throw new Error(`a size is WxH@scale, not "${s}"`);
    return { w: Number(m[1]), h: Number(m[2]), scale: Number(m[3] ?? 1) };
  });
const captions = (
  process.argv.length > 2
    ? process.argv.slice(2)
    : ["british:10.9", "allied:14.15"]
).map((c) => {
  const m = c.match(/^([a-z]+):([\d.]+)$/);
  if (!m) throw new Error(`a caption is id:screen, not "${c}"`);
  return { id: m[1], screen: Number(m[2]) };
});
const shots = process.env.SHOTS ?? "";
const half = process.env.HALF === "1";
if (shots) await mkdir(shots, { recursive: true });

const browser = await chromium.launch({ channel: "chromium" });
let failed = 0;
for (const { w, h, scale } of sizes) {
  const context = await browser.newContext({
    viewport: { width: w, height: h },
    deviceScaleFactor: scale,
  });
  const page = await context.newPage();
  await page.goto(`${base}/?quality=0${query ? `&${query}` : ""}`);
  await page.waitForFunction(
    () => window.__road?.ready === true && window.__fleets?.ready === true,
    null,
    { timeout: 240_000 },
  );
  for (const { id, screen } of captions) {
    await page.evaluate((q) => window.__fleets.jump(q), screen / 18);
    await page.waitForFunction(
      () => {
        const st = window.__fleets.state();
        return st.made && st.active;
      },
      null,
      { timeout: 120_000 },
    );
    await page.waitForTimeout(2500);
    const got = await page.evaluate((id) => {
      const caption = document.querySelector(`#fleets [data-caption=${id}]`);
      const card = document.querySelector("#fleets [data-el=card]");
      if (!caption || !card) return null;
      let strength = 1;
      for (let el = caption; el; el = el.parentElement)
        strength *= Number(getComputedStyle(el).opacity);
      const range = document.createRange();
      range.selectNodeContents(caption);
      // The lines as the browser breaks them: the boxes' distinct tops.
      const boxes = [...range.getClientRects()].filter(
        (r) => r.width > 1 && r.height > 1,
      );
      const tops = [...new Set(boxes.map((r) => Math.round(r.top)))];
      const field = caption.parentElement.getBoundingClientRect();
      const box = card.getBoundingClientRect();
      return {
        text: caption.textContent ?? "",
        strength,
        lines: tops.length,
        right: Math.max(...boxes.map((r) => r.right)),
        bottom: Math.max(...boxes.map((r) => r.bottom)),
        field: [field.left, field.top, field.right, field.bottom],
        card: [box.left, box.top, box.right, box.bottom],
        type: Number.parseFloat(getComputedStyle(caption).fontSize),
        frame: [window.innerWidth, window.innerHeight],
      };
    }, id);
    const problems = [];
    if (!got) problems.push("no such caption on the page");
    else {
      if (!(got.strength > 0.999))
        problems.push(`it shows at ${got.strength.toFixed(2)}`);
      if (!got.text.endsWith(` ${HINT}`))
        problems.push("it does not end with the hint");
      if (got.bottom > got.field[3] + 0.5)
        problems.push(
          `its last line ends ${(got.bottom - got.field[3]).toFixed(1)} px below its field`,
        );
      if (got.right > got.field[2] + 0.5)
        problems.push("a line runs beyond its field's right edge");
      const [l, t, r, b] = got.card;
      if (l < 0 || t < 0 || r > got.frame[0] || b > got.frame[1])
        problems.push("its card is beyond the frame");
    }
    if (shots) {
      const file = join(shots, `hint-${w}x${h}-${id}.png`);
      const small = half && w >= 2560;
      const buffer = await page.screenshot({ path: small ? undefined : file });
      if (small)
        await sharp(buffer)
          .resize(Math.round((w * scale) / 2))
          .toFile(file);
    }
    if (problems.length) failed++;
    console.log(
      `${w}x${h}@${scale} ${id} at screen ${screen}: ${problems.length ? `FAILED: ${problems.join("; ")}` : "met"}${got ? `; ${got.lines} lines of ${got.type.toFixed(1)} px type, the last ending ${(got.field[3] - got.bottom).toFixed(1)} px above its field's foot (the field ${(got.field[3] - got.field[1]).toFixed(0)} px tall, ${(got.field[2] - got.field[0]).toFixed(0)} wide); its card's foot ${(got.frame[1] - got.card[3]).toFixed(0)} px above the frame's` : ""}`,
    );
  }
  await context.close();
}
await browser.close();
if (failed) {
  console.error(`captions-fit: ${failed} failed`);
  process.exit(1);
}
console.log(
  "captions-fit: each caption whole, with the hint at its end, within its card's field",
);
