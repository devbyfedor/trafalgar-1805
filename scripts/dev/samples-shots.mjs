// Session 97's shots of the lab (/lab/expects/): a list of named addresses
// at one or more sizes, each optionally at a row of fire minutes on one
// page load (a strip). Development only; rough figures, never counted.
//
//   node scripts/dev/samples-shots.mjs <list.json> <out-dir> [sizes]
//
// list.json: [{ "name": "...", "query": "sample=...&at=12.55", "fire":
// ["12.55.10", ...] (optional), "rough": true (optional) }]
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { chromium } from "@playwright/test";

const SIZES = {
  laptop: { width: 1280, height: 720, scale: 1.5, tag: "1280x720" },
  wide: { width: 3440, height: 1440, scale: 1, tag: "3440x1440" },
};
const [listFile, out, sizesArg] = process.argv.slice(2);
const list = JSON.parse(await readFile(listFile, "utf8"));
const sizes = (sizesArg ?? "laptop").split(",");
const base = process.env.BASE ?? "http://127.0.0.1:3000";
const minuteOf = (v) => {
  const parts = String(v).split(/[.:]/);
  const [h, m, sec] = parts.map(Number);
  const part = parts[3] ? Number(`0.${parts[3]}`) : 0;
  return (h - 11) * 60 + (m ?? 0) - 40 + ((sec ?? 0) + part) / 60;
};
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ channel: "chromium" });
const lines = [];
const say = (s) => {
  console.log(s);
  lines.push(s);
};
try {
  for (const key of sizes) {
    const size = SIZES[key];
    const context = await browser.newContext({
      viewport: { width: size.width, height: size.height },
      deviceScaleFactor: size.scale,
    });
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", (e) => errors.push(String(e)));
    page.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });
    for (const item of list) {
      if (item.sizes && !item.sizes.includes(key)) continue;
      errors.length = 0;
      const held = /(^|&)time=/.test(item.query) ? "" : "&time=12";
      const url = `${base}/lab/expects/?${item.query}${held}&panel=off`;
      await page.goto(url, { waitUntil: "load" });
      await page.waitForFunction(() => window.__expectsLab?.ready === true, {
        timeout: 180000,
      });
      const err = await page.evaluate(() => window.__expectsLab?.error ?? null);
      if (err) say(`  ERROR ${item.name}: ${err}`);
      const steps = item.fire ?? [null];
      let n = 0;
      for (const at of steps) {
        if (at !== null) {
          await page.evaluate((m) => window.__expectsLab.fire(m), minuteOf(at));
          // The far ships' drawings follow the eye: time for the worker.
          await page.waitForTimeout(item.wait ?? 700);
        } else {
          await page.waitForTimeout(900);
        }
        const tag =
          at === null
            ? ""
            : `-${String(n).padStart(2, "0")}-${String(at).replaceAll(".", "")}`;
        const file = path.join(out, `${item.name}${tag}-${size.tag}.png`);
        await page.screenshot({ path: file });
        const s = await page.evaluate(
          () => window.__expectsLab?.stats?.() ?? null,
        );
        say(
          `${item.name}${tag} ${size.tag}: ${s ? `${s.calls} calls, ${s.triangles} triangles; ${s.fire.join("; ")}` : "no figures"}`,
        );
        if (item.rough && (at === null || item.roughAt === at)) {
          const r = await page.evaluate(() => window.__expectsLab.rough(120));
          const q = (a, p) => {
            const t = [...a].sort((x, y) => x - y);
            return t.length
              ? t[Math.min(t.length - 1, Math.floor(p * t.length))]
              : Number.NaN;
          };
          const gpu = await page.evaluate(() => window.__expectsLab.gpu());
          say(
            `  rough, ${r.cpu.length} frames on ${gpu}: GPU ${q(r.gpu, 0.5).toFixed(2)} ms median, ${q(r.gpu, 0.95).toFixed(2)} p95 (${r.gpu.length} timed); main thread ${q(r.cpu, 0.5).toFixed(2)} ms median, ${q(r.cpu, 0.95).toFixed(2)} p95`,
          );
        }
        n++;
      }
      if (errors.length)
        say(`  ERRORS ${item.name}: ${errors.slice(0, 4).join(" | ")}`);
    }
    await context.close();
  }
} finally {
  await browser.close();
}
await writeFile(
  path.join(out, `figures-${Date.now()}.txt`),
  `${lines.join("\n")}\n`,
);
