import assert from "node:assert/strict";
import path from "node:path";
import { describe, test } from "node:test";
import { build } from "esbuild";

/**
 * Scene 4 on the site (A3 part 1; `src/scenes/04-expects/`): its clock,
 * its captions' places, its camera's path and its ships, by the scroll.
 * - No ship on another: at every quarter of a fleet minute of the scene
 *   every two ships' hulls (her waterline's length by her breadth, about
 *   her middle and along her head) stand apart, the Victory's among them
 *   (scene 3's rule for its fleets' paths, the brief's "no ship on
 *   another").
 * - The camera stays outside every ship and above the water, and keeps
 *   clear of every hull (the brief: outside and with her; "compose round
 *   her, never through her").
 * - Through the join the camera stands at the chart's own last view.
 * - The clock runs on from 11.40 to 12.55 and never back; the captions
 *   come one at a time inside the scene; the date line's hour.
 * `npm run test:unit`. Bundled with esbuild and imported from memory.
 */

const ROOT = path.resolve(import.meta.dirname, "..", "..");

interface ShipAt {
  id: string;
  x: number;
  z: number;
  heading: number;
}
interface View {
  eye: [number, number, number];
  look: number;
  pitch: number;
  vfov: number;
  horizon: number;
}
interface HoistRun {
  up: number;
  upBy: number;
  down: number;
  downBy: number;
}
interface Bundle {
  length: number;
  join: number;
  alive: readonly [number, number];
  clock: (s: number) => number;
  captions: Record<string, readonly [number, number, number, number]>;
  card: { in: readonly [number, number]; out: readonly [number, number] };
  hourText: (minute: number) => string;
  shipsAt: (minute: number) => ShipAt[];
  heading: (minute: number) => number;
  form: (id: string) => { length: number; beam: number } | null;
  chart: () => View;
  camera: (chart: View) => {
    viewAt: (s: number, heading: number, out: View) => View;
  };
  plan: readonly {
    hoist: { mast: string; flags: readonly string[] };
    up: number;
    down: number;
  }[];
  hoistsAt: (minute: number) => { mast: string; flags: readonly string[] }[];
  expects: readonly (readonly string[])[];
  show: readonly { plan: number; line: number; up: number; down: number }[];
  run: number;
  hoistRun: (s: {
    plan: number;
    line: number;
    up: number;
    down: number;
  }) => HoistRun;
  hoistUp: (r: HoistRun, minute: number) => number;
  flagShown: (length: number, at: number, hoist: number, off: number) => number;
  hoistTravel: (length: number, firstAt: number) => number;
  moments: readonly (readonly [number, number, number, number, string])[];
  damage: {
    studding: readonly { side: number; minute: number; cut: number }[];
    topmast: number;
  };
  splashes: readonly { minute: number; far: boolean; fall: string }[];
}

async function load(): Promise<Bundle> {
  const entry = `
    import * as b from "@/scenes/04-expects/beats";
    import { EXPECTS_JOIN } from "@/scenes/handoff";
    import { hourText } from "@/scenes/04-expects/content";
    import { shipsAt, victoryAt } from "@/scenes/04-expects/look/chrono";
    import { shipLook } from "@/scenes/03-fleets/look/catalog";
    import { VICTORY_TYPE } from "@/scenes/04-expects/look/victory";
    import { chartView, ExpectsCamera } from "@/scenes/04-expects/camera";
    import { ENGLAND_EXPECTS, SIGNAL_PLAN, hoistsAt } from "@/scenes/04-expects/look/victory";
    import { flagShown, hoistRun, hoistTravel, hoistUp, RUN, SIGNAL_SHOW } from "@/scenes/04-expects/signals";
    import { DAMAGE_MINUTES } from "@/scenes/04-expects/look/damage";
    import { splashPlan } from "@/scenes/04-expects/look/fire/splashPlan";
    const form = (id) => {
      const t = id === "victory" ? VICTORY_TYPE : shipLook(id)?.type;
      return t ? { length: t.spec.hull.waterlineLength, beam: t.form.beam } : null;
    };
    export const bundle = {
      length: b.EXPECTS_LENGTH, join: EXPECTS_JOIN, alive: b.JOIN.alive,
      clock: b.expectsClock, captions: b.EXPECTS_CAPTIONS, card: b.EXPECTS_CARD,
      hourText, shipsAt, heading: (m) => victoryAt(m).heading, form,
      chart: chartView, camera: (v) => new ExpectsCamera(v),
      plan: SIGNAL_PLAN, hoistsAt, expects: ENGLAND_EXPECTS,
      hoistUp, flagShown, hoistTravel, hoistRun, show: SIGNAL_SHOW, run: RUN,
      moments: b.FIRE_MOMENTS, damage: DAMAGE_MINUTES,
      splashes: splashPlan().map((e) => ({ minute: e.minute, far: e.far, fall: e.fall })),
    };
  `;
  const out = await build({
    stdin: { contents: entry, resolveDir: ROOT, loader: "ts" },
    bundle: true,
    write: false,
    format: "esm",
    platform: "node",
    tsconfig: path.join(ROOT, "tsconfig.json"),
    logLevel: "silent",
  });
  const url = `data:text/javascript;base64,${Buffer.from(out.outputFiles[0].text).toString("base64")}`;
  return ((await import(url)) as { bundle: Bundle }).bundle;
}

const RAD = Math.PI / 180;
/** A hull's corners on the water: her middle, her head, her length and breadth. */
function corners(x: number, z: number, heading: number, l: number, w: number) {
  const a = [Math.sin(heading * RAD), -Math.cos(heading * RAD)];
  const s = [-a[1], a[0]];
  return [
    [1, 1],
    [1, -1],
    [-1, -1],
    [-1, 1],
  ].map(([u, v]) => [
    x + (a[0] * u * l) / 2 + (s[0] * v * w) / 2,
    z + (a[1] * u * l) / 2 + (s[1] * v * w) / 2,
  ]);
}
/** Whether two convex quads overlap (separating axes). */
function overlap(p: number[][], q: number[][]): boolean {
  for (const poly of [p, q])
    for (let i = 0; i < 4; i++) {
      const [x1, y1] = poly[i];
      const [x2, y2] = poly[(i + 1) % 4];
      const n = [y2 - y1, x1 - x2];
      const proj = (r: number[][]) => r.map(([x, y]) => x * n[0] + y * n[1]);
      const a = proj(p);
      const b = proj(q);
      if (Math.max(...a) < Math.min(...b) || Math.max(...b) < Math.min(...a))
        return false;
    }
  return true;
}
/** Distance from a point to a hull's quad (0 inside). */
function toHull(px: number, pz: number, quad: number[][]): number {
  let pos = 0;
  let neg = 0;
  let best = Number.POSITIVE_INFINITY;
  for (let i = 0; i < 4; i++) {
    const [x1, y1] = quad[i];
    const [x2, y2] = quad[(i + 1) % 4];
    const cross = (x2 - x1) * (pz - y1) - (y2 - y1) * (px - x1);
    if (cross > 0) pos++;
    if (cross < 0) neg++;
    const dx = x2 - x1;
    const dy = y2 - y1;
    const t = Math.max(
      0,
      Math.min(1, ((px - x1) * dx + (pz - y1) * dy) / (dx * dx + dy * dy)),
    );
    best = Math.min(best, Math.hypot(px - (x1 + t * dx), pz - (y1 + t * dy)));
  }
  return pos === 4 || neg === 4 ? 0 : best;
}

describe("scene 4 on the site", async () => {
  const b = await load();

  test("the clock runs from 11.40 to 12.57.30 and never back", () => {
    assert.equal(b.clock(0), 0);
    assert.equal(b.clock(b.length), 77.5);
    let last = -1;
    for (let s = 0; s <= b.length + 1e-9; s += 0.005) {
      const m = b.clock(s);
      assert.ok(m >= last - 1e-9, `the clock goes back at screen ${s}`);
      last = m;
    }
    // It stands at 11.40 through the join: the chart's frame is 11.40's.
    for (let s = 0; s <= b.join; s += 0.05) assert.equal(b.clock(s), 0);
  });

  test("the clock slows for the fire's moments at A2's own minutes, under their captions", () => {
    // Each moment a second or three after its event in A2's schedule (the
    // splash's strike, a starboard studding sail's shot or cut, the
    // topmast's shot): no minute of the fire moves.
    const events: [string, number][] = [
      ...b.splashes
        .filter((e) => !e.far && e.minute > 40 && e.minute < 43)
        .map((e) => [e.fall, e.minute] as [string, number]),
      ...b.damage.studding
        .filter((s) => s.side === 1)
        .flatMap((s) => [
          ["shot away", s.minute] as [string, number],
          ["cut away", s.cut] as [string, number],
        ]),
      ["mizzen topmast", b.damage.topmast],
    ];
    const caption = (what: string) =>
      what === "short"
        ? "sovereign"
        : ["alongside", "over"].includes(what)
          ? "underFire"
          : "rigging";
    // The screen at which the clock reaches a minute.
    const screenOf = (minute: number) => {
      let lo = 0;
      let hi = b.length;
      for (let i = 0; i < 60; i++) {
        const mid = (lo + hi) / 2;
        if (b.clock(mid) < minute) lo = mid;
        else hi = mid;
      }
      return hi;
    };
    for (const [s, minute, around, over, what] of b.moments) {
      const lead = events
        .filter(([kind]) => what.includes(kind) || kind.includes(what))
        .map(([, m]) => m)
        .filter((m) => minute - m >= 0 && minute - m <= 3 / 60);
      assert.equal(
        lead.length,
        1,
        `${what} at ${minute}: not one event of A2's a second or three before it`,
      );
      // The event's first three seconds within the slow stretch, the clock
      // at least 10 px of scroll a fleet second there (720 px a screen).
      for (let t = 0; t <= 3; t += 0.5) {
        const m = lead[0] + t / 60;
        assert.ok(
          Math.abs(m - minute) <= around,
          `${what}: ${t} s after it outside its stretch`,
        );
        const at = screenOf(m);
        assert.ok(
          Math.abs(at - s) <= over + 1e-6,
          `${what}: ${t} s after it at ${at}, off ${s}`,
        );
        const perScreen = (b.clock(at + 0.002) - b.clock(at - 0.002)) / 0.004;
        const px = 720 / (perScreen * 60);
        assert.ok(
          px >= 10,
          `${what}, ${t} s after it, at ${at.toFixed(3)}: ${px.toFixed(1)} px a fleet second`,
        );
        const [, whole, out] = b.captions[caption(what)];
        assert.ok(
          at >= whole && at <= out,
          `${what} at ${at}: its caption ${caption(what)} is not whole there`,
        );
      }
    }
  });

  test("the captions come one at a time, inside the scene and the card", () => {
    const list = Object.values(b.captions).sort((p, q) => p[0] - q[0]);
    for (const [a, c, d, e] of list) {
      assert.ok(a < c && c <= d && d < e, `${a} ${c} ${d} ${e}`);
      assert.ok(a >= b.card.in[0] && e <= b.card.out[1]);
    }
    for (let i = 1; i < list.length; i++)
      assert.ok(
        list[i][0] >= list[i - 1][3],
        `captions ${i - 1} and ${i} overlap`,
      );
  });

  test("the date line's hour: 11.40 a.m., noon, 12.55 p.m.", () => {
    assert.equal(b.hourText(0), ", 11.40 a.m.");
    assert.equal(b.hourText(20), ", noon");
    assert.equal(b.hourText(25.2), ", 12.05 p.m.");
    assert.equal(b.hourText(75), ", 12.55 p.m.");
    // Through the first broadside it stays at 12.55 (session 98).
    assert.equal(b.hourText(77.5), ", 12.55 p.m.");
    assert.equal(b.hourText(80), ", 1.00 p.m.");
  });

  test("no ship on another: every two hulls apart at every quarter minute, and every second of the pass", () => {
    const victory = b.form("victory");
    assert.ok(victory);
    let pairs = 0;
    // To 12.55 by quarter minutes; through the first broadside (session
    // 98: she runs on under the Bucentaure's stern, the Redoutable on her
    // starboard side, to 12.57.30) second by second.
    const minutes: number[] = [];
    for (let m = 0; m <= 75; m += 0.25) minutes.push(m);
    for (let sec = 1; sec <= 150; sec++) minutes.push(75 + sec / 60);
    for (const m of minutes) {
      const hulls: { id: string; quad: number[][] }[] = [
        {
          id: "victory",
          quad: corners(0, 0, b.heading(m), victory.length, victory.beam),
        },
      ];
      for (const s of b.shipsAt(m)) {
        const f = b.form(s.id);
        if (f)
          hulls.push({
            id: s.id,
            quad: corners(s.x, s.z, s.heading, f.length, f.beam),
          });
      }
      for (let i = 0; i < hulls.length; i++)
        for (let j = i + 1; j < hulls.length; j++) {
          pairs++;
          assert.ok(
            !overlap(hulls[i].quad, hulls[j].quad),
            `${hulls[i].id} on ${hulls[j].id} at minute ${m}`,
          );
        }
    }
    assert.ok(pairs > 100000);
  });

  test("the camera stands at the chart's own view through the join, outside every ship after", () => {
    const chart = b.chart();
    const camera = b.camera(chart);
    const out: View = {
      eye: [0, 0, 0],
      look: 0,
      pitch: 0,
      vfov: 40,
      horizon: 0.5,
    };
    for (let s = 0; s <= b.alive[1]; s += 0.05) {
      camera.viewAt(s, b.heading(b.clock(s)), out);
      for (let k = 0; k < 3; k++)
        assert.ok(
          Math.abs(out.eye[k] - chart.eye[k]) < 1e-6,
          `the eye at ${s}`,
        );
      assert.ok(Math.abs(((out.look - chart.look + 540) % 360) - 180) < 1e-6);
      assert.ok(Math.abs(out.pitch - chart.pitch) < 1e-9);
      assert.ok(Math.abs(out.vfov - chart.vfov) < 1e-9);
    }
    const victory = b.form("victory");
    assert.ok(victory);
    let nearest = Number.POSITIVE_INFINITY;
    for (let s = 0; s <= b.length + 1e-9; s += 0.01) {
      const m = b.clock(s);
      camera.viewAt(s, b.heading(m), out);
      assert.ok(out.eye[1] >= 2.5, `the eye at ${out.eye[1]} m at screen ${s}`);
      const hulls = [
        {
          id: "victory",
          q: corners(
            0,
            0,
            b.heading(m),
            victory.length * 1.6,
            victory.beam * 3,
          ),
        },
      ];
      for (const sh of b.shipsAt(m)) {
        const f = b.form(sh.id);
        if (f)
          hulls.push({
            id: sh.id,
            q: corners(sh.x, sh.z, sh.heading, f.length * 1.6, f.beam * 3),
          });
      }
      for (const h of hulls) {
        const d = toHull(out.eye[0], out.eye[2], h.q);
        nearest = Math.min(nearest, d);
        // Her rig and bowsprit: 1.6 times her length, three times her breadth.
        assert.ok(
          d > 15,
          `the eye ${d.toFixed(0)} m from ${h.id}'s rig at screen ${s.toFixed(2)}`,
        );
      }
    }
    assert.ok(nearest < Number.POSITIVE_INFINITY);
  });

  test("the camera has no step: its eye, line of sight and lens run on smoothly", () => {
    const camera = b.camera(b.chart());
    const step = 0.001;
    const views: View[] = [];
    for (let s = 0; s <= b.length + 1e-9; s += step)
      views.push(
        camera.viewAt(s, b.heading(b.clock(s)), {
          eye: [0, 0, 0],
          look: 0,
          pitch: 0,
          vfov: 40,
          horizon: 0.5,
        }),
      );
    const channels: [string, (p: View, q: View) => number, number][] = [
      [
        "eye",
        (p, q) =>
          Math.hypot(
            q.eye[0] - p.eye[0],
            q.eye[1] - p.eye[1],
            q.eye[2] - p.eye[2],
          ),
        0.01,
      ],
      [
        "look",
        (p, q) => Math.abs(((q.look - p.look + 540) % 360) - 180),
        0.005,
      ],
      ["pitch", (p, q) => Math.abs(q.pitch - p.pitch), 0.005],
      ["vfov", (p, q) => Math.abs(q.vfov - p.vfov), 0.005],
      ["level", (p, q) => Math.abs(q.horizon - p.horizon), 1e-5],
    ];
    // A step is a change from one thousandth of a screen to the next (under
    // a CSS pixel of scroll) far larger than its neighbours': none, on any
    // channel, however fast the camera moves (the way down from the chart).
    for (const [name, delta, floor] of channels) {
      const d = views.slice(1).map((v, i) => delta(views[i], v));
      for (let k = 1; k < d.length - 1; k++)
        assert.ok(
          d[k] <= 1.5 * Math.max(d[k - 1], d[k + 1]) + floor,
          `the camera's ${name} steps at screen ${(k * step).toFixed(3)}: ${d[k - 1]} ${d[k]} ${d[k + 1]}`,
        );
    }
  });
  test("no ship jumps: every ship's place and head run on smoothly, minute by minute", () => {
    const step = 0.01;
    const track = new Map<string, { x: number; z: number; h: number }[]>();
    for (let m = 0; m <= 75 + 1e-9; m += step) {
      const list = [
        { id: "victory", x: 0, z: 0, heading: b.heading(m) },
        ...b.shipsAt(m),
      ];
      for (const s of list) {
        let t = track.get(s.id);
        if (!t) {
          t = [];
          track.set(s.id, t);
        }
        t.push({ x: s.x, z: s.z, h: s.heading });
      }
    }
    let ships = 0;
    for (const [id, t] of track) {
      if (t.length < 3) continue;
      ships++;
      const dp = t
        .slice(1)
        .map((q, i) => Math.hypot(q.x - t[i].x, q.z - t[i].z));
      const dh = t
        .slice(1)
        .map((q, i) => Math.abs(((q.h - t[i].h + 540) % 360) - 180));
      for (let k = 1; k < dp.length - 1; k++) {
        assert.ok(
          dp[k] <= 1.5 * Math.max(dp[k - 1], dp[k + 1]) + 0.05,
          `${id} jumps at minute ${(k * step).toFixed(2)}: ${dp[k - 1]} ${dp[k]} ${dp[k + 1]}`,
        );
        assert.ok(
          dh[k] <= 1.5 * Math.max(dh[k - 1], dh[k + 1]) + 0.01,
          `${id} turns in a step at minute ${(k * step).toFixed(2)}: ${dh[k]}`,
        );
      }
    }
    assert.ok(ships > 20, `${ships} ships`);
  });
  test("her signals: the plan gives the hoists A2 gave, minute by minute", () => {
    // A2's rule (look/victory.ts before A3 part 2), written out again.
    const a2 = (m: number) => {
      const out: { mast: string; flags: readonly string[] }[] = [];
      if (m >= 2 && m < 10) {
        out.push({ mast: "mizzen", flags: ["telegraph"] });
        const k = Math.min(b.expects.length - 1, Math.floor((m - 2) / 0.5));
        out.push({ mast: "main", flags: b.expects[k] });
      } else if (m >= 16 && m < 20) {
        out.push({ mast: "main", flags: ["preparative", "6", "3", "white"] });
      } else if (m >= 20.5 && m < 25.5) {
        out.push({
          mast: "main",
          flags: ["pendant-yellow", "pendant-yellow", "2", "6", "9"],
        });
        if (m >= 23)
          out.push({
            mast: "mizzen",
            flags: ["pendant-yellow", "pendant-red"],
          });
      } else if (m >= 27) {
        out.push({ mast: "main", flags: ["1", "6"] });
      }
      return out;
    };
    for (let m = 0; m <= 75; m += 0.01)
      assert.deepEqual(b.hoistsAt(m), a2(m), `minute ${m.toFixed(2)}`);
  });

  test("no hoist jumps: each runs up from the rail and back down, a flag at a time", () => {
    // A halyard of about her main's (55 m), a three-flag hoist.
    const length = 55;
    const ats = [0.45, 0.45 + 2.82, 0.45 + 5.64];
    const hoist = 2.5;
    const travel = b.hoistTravel(length, ats[0]);
    const step = 1e-4;
    for (const s of b.show) {
      const r = b.hoistRun(s);
      const name = b.plan[s.plan].hoist.flags.join(" ");
      const to = Math.min(75, Number.isFinite(r.downBy) ? r.downBy + 0.2 : 75);
      let prevUp = b.hoistUp(r, r.up - 0.2);
      let prevShown = ats.map(() => 0);
      let mostUp = 0;
      let mostShown = 0;
      for (let m = r.up - 0.2; m <= to; m += step) {
        const up = b.hoistUp(r, m);
        const off = (1 - up) * travel;
        const shown = ats.map((at) =>
          up > 0 ? b.flagShown(length, at, hoist, off) : 0,
        );
        mostUp = Math.max(mostUp, Math.abs(up - prevUp));
        for (let k = 0; k < ats.length; k++)
          mostShown = Math.max(mostShown, Math.abs(shown[k] - prevShown[k]));
        prevUp = up;
        prevShown = shown;
      }
      // A ten-thousandth of a minute: the quickest run (RUN screens where
      // the clock runs slowest, about a quarter of a minute) moves a hoist
      // at most 1.5 / 0.25 of its way a minute, so a step moves it under a
      // five-hundredth of its way and a flag's part drawn over the rail by
      // less than a twentieth.
      assert.ok(mostUp < 0.002, `${name}: ${mostUp}`);
      assert.ok(mostShown < 0.05, `${name}: ${mostShown}`);
      const mid = Number.isFinite(r.down) ? (r.upBy + r.down) / 2 : r.upBy + 1;
      assert.equal(b.hoistUp(r, mid), 1, `${name}: at the masthead`);
      assert.equal(b.hoistUp(r, r.up), 0, `${name}: at the rail`);
      assert.ok(r.upBy <= r.down, `${name}: up before it is hauled down`);
    }
  });

  test("her signals by the scroll: each run long enough for the eye, no masthead bare between two signals, the plan's minutes kept", () => {
    // (Session 95, the owner's order of 5 December 2026: no flag comes or
    // goes in a frame; a change of hoists reads over no less scroll than
    // one of beat 4's events; the telegraph flag and each hoist fly until
    // the next goes up.)
    const step = 0.001;
    const at = (screens: number) => {
      const m = b.clock(screens);
      return b.show.map((s) => b.hoistUp(b.hoistRun(s), m));
    };
    // Each run, by the screens where the hoist is between the rail and the
    // masthead: RUN, no shorter than the window of one of beat 4's events,
    // and (session 96, the owner's answer 4 of 6 December 2026) a quarter
    // of a screen at least.
    const event = Math.min(...b.moments.map(([, , , over]) => 2 * over));
    assert.ok(b.run >= event - 1e-9, `a run ${b.run}, an event ${event}`);
    assert.ok(b.run >= 0.25, `a run ${b.run}`);
    // Each hoist stands at the masthead at least 0.2 screens before it is
    // hauled down (the same answer), by the screens where it is at rest
    // there (below, at every thousandth).
    const standing = b.show.map(() => 0);
    const first = Math.min(...b.show.map((s) => s.up));
    const moving = b.show.map(() => [0, 0]);
    const before = b.show.map(() => 0);
    for (let s = first - 0.1; s <= b.length + 1e-9; s += step) {
      const ups = at(s);
      ups.forEach((up, k) => {
        if (up > 0 && up < 1)
          moving[k][
            before[k] < 1 && up > before[k] - 1e-12 && s < b.show[k].down
              ? 0
              : 1
          ] += step;
        if (up === 1) standing[k] += step;
        before[k] = up;
      });
    }
    b.show.forEach((s, k) => {
      const name = b.plan[s.plan].hoist.flags.join(" ");
      if (Number.isFinite(s.down))
        assert.ok(
          standing[k] >= 0.2,
          `${name}: stands at the masthead ${standing[k].toFixed(3)} screens`,
        );
      assert.ok(
        Math.abs(moving[k][0] - b.run) < 3 * step,
        `${name}: its run up takes ${moving[k][0].toFixed(3)} screens`,
      );
      if (Number.isFinite(s.down))
        assert.ok(
          Math.abs(moving[k][1] - b.run) < 3 * step,
          `${name}: its haul down takes ${moving[k][1].toFixed(3)} screens`,
        );
      // The chronology's minute within a minute of the run's beginning or
      // its middle (the Victory's pendants at the mizzen, the second hoist
      // of No. 269, go up with it, up to three and a half minutes before
      // the chronology's: where they are still seen clear).
      const r = b.hoistRun(s);
      const planned = b.plan[s.plan].up;
      const second = b.plan[s.plan].hoist.flags[1] === "pendant-red";
      assert.ok(
        Math.min(
          Math.abs(r.up - planned),
          Math.abs((r.up + r.upBy) / 2 - planned),
        ) <= (second ? 3.5 : 1),
        `${name}: up at ${r.up.toFixed(2)} to ${r.upBy.toFixed(2)}, the plan's ${planned}`,
      );
    });
    // The main masthead from the message's first hoist to the end, and the
    // telegraph flag at the mizzen through the whole message: at a change
    // one hoist comes down as the next goes up, the two halfway at once.
    const main = b.show
      .map((s, k) => ({ s, k }))
      .filter(({ s }) => b.plan[s.plan].hoist.mast === "main");
    const mainUp = Math.min(...main.map(({ s }) => s.up));
    const telegraph = b.show.findIndex(
      (s) => b.plan[s.plan].hoist.flags[0] === "telegraph",
    );
    const no63 = b.show.find(
      (s) => b.plan[s.plan].hoist.flags[0] === "preparative",
    );
    assert.ok(telegraph >= 0 && no63);
    assert.ok(
      b.show[telegraph].up + b.run <= mainUp + 1e-9,
      "the telegraph flag is at the masthead before the first hoist leaves the rail",
    );
    for (let s = mainUp + b.run; s <= b.length + 1e-9; s += step) {
      const ups = at(s);
      const most = Math.max(...main.map(({ k }) => ups[k]));
      assert.ok(
        most >= 0.5 - 1e-6,
        `the main bare at screen ${s.toFixed(3)}: ${most}`,
      );
      if (s <= no63.up)
        assert.equal(
          ups[telegraph],
          1,
          `the telegraph flag at screen ${s.toFixed(3)}`,
        );
    }
    // Two hoists that change places are on the mast's two halyards; no two
    // hoists are on one halyard at once.
    for (let i = 0; i < b.show.length; i++)
      for (let j = i + 1; j < b.show.length; j++) {
        const [p, q] = [b.show[i], b.show[j]];
        if (
          b.plan[p.plan].hoist.mast !== b.plan[q.plan].hoist.mast ||
          p.line !== q.line
        )
          continue;
        const apart =
          p.down + b.run <= q.up + 1e-9 || q.down + b.run <= p.up + 1e-9;
        assert.ok(apart, `two hoists on one halyard: ${p.plan} and ${q.plan}`);
      }
    // The message's twelve hoists leave the rail from 11.42 to 11.48.
    const message = b.show.filter(
      (s) => s.plan >= 1 && s.plan <= b.expects.length,
    );
    assert.equal(message.length, b.expects.length);
    assert.ok(Math.abs(b.clock(message[0].up) - 2) < 0.5);
    assert.ok(b.clock(message[message.length - 1].up) <= 8.5);
    // Beat 1's still (the middle of the stretch where its caption stands
    // whole: layers/stills.ts) shows a hoist at the masthead and none on
    // its way.
    const still = (b.captions.expects[1] + b.captions.expects[2]) / 2;
    const ups = at(still);
    assert.ok(
      ups.every((up) => up === 0 || up === 1),
      `a hoist on its way in beat 1's still, screen ${still}`,
    );
    assert.equal(Math.max(...main.map(({ k }) => ups[k])), 1);
    assert.equal(ups[telegraph], 1);
  });
});
