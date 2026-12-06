"use client";

import { useEffect, useRef, useState } from "react";
import { type BenchResult, benchFrames } from "@/components/chart/engine/bench";
import { buildShip } from "@/components/ship/geometry/index";
import { ShipOfTheLine } from "@/components/ship/ShipOfTheLine";
import { VICTORY_1805 } from "@/components/ship/specs/victory-1805";
import { gsap } from "@/lib/gsap";
import { fleetTime, minuteOf } from "@/scenes/04-expects/look/chrono";
import {
  type EyeId,
  FRAMES,
  type FrameId,
  pxPerMetre,
} from "@/scenes/04-expects/look/frames";
import type { Depth } from "@/scenes/04-expects/look/paint";
import { sampleOf } from "@/scenes/04-expects/look/samples";
import { LookStage, type StageStats } from "@/scenes/04-expects/look/stage";

/**
 * Development page for scene 4's look (A2): the Victory at noon and the
 * ships about her, as the painting's geometry near and the worker's
 * drawings far, on the noon sea, through the chronology's frames.
 *
 * Query: `?at=` fleet time, 11.40 to 12.55 (12.00 by default): every
 * ship's place by the chronology, her state, the sun; `?frame=` side |
 * quarter | bow | sovereign | end (the eye's place, `look/frames.ts`);
 * `?eye=` low | high (by the water, or from a little height); `?depth=` 1 |
 * 2 (the painting's depth: as scene 1, or the richer one the owner chose);
 * `?near=` the other ships built as geometry (roster ids, comma-separated,
 * or `none`; by default those within 300 m whose drawing is built);
 * `?view=compare` (scene 1's Victory at dawn and this one at noon from
 * abeam, side by side at one scale); `?bearing=`, `?dist=`, `?height=`
 * override the frame's eye (degrees from her bow, metres); `?far=off`
 * leaves the far ships out; `?time=` holds the idle clock at that second
 * (for frames that compare); `?setting=off` draws her alone; `?panel=off`
 * hides the figures; `?orbit=` seconds: the eye goes round her by itself,
 * from her bow (45°) to her quarter (150°) and back in that time;
 * `?finish=1` waits for the GPU inside each frame's timed span (rough,
 * never a measurement that counts); `?shadows=off` leaves the cast
 * shadows out; `?maps=` at most this many sun's maps (the Victory's
 * first), to weigh their cost. The fire (A2 part 2b): `?at=` takes seconds
 * too ("12.42.30"); `?smoke=none` (or `off`), `?splashes=off`,
 * `?damage=off` leave a part of it out (to see it alone, or to weigh its
 * cost). The quarterdeck's close-up (A2 part 3): `?frame=deck` (close) and
 * `?frame=deck-wide`; `?people=` built | flat | none (how its people are
 * drawn); `?eyex=&eyey=&eyez=` and `?atx=&aty=&atz=` move its eye and its
 * aim (ship space, metres: x from her aft perpendicular, y up from the
 * water, z to starboard), `?vfov=` its height as an angle, `?aim=` where
 * the aim lies down the frame. `?play=`
 * fleet seconds a second: the fire's minute runs on from `?at=` for
 * `?span=` fleet seconds (60 unless told) and back again, the ships held
 * where they stand at `?at=` (the story's scroll is A3's; this shows that
 * the fire moves smoothly through the minutes, forward and back).
 *
 * Session 97's samples, for the owner's eye, none of them in the scene:
 * `?sample=` b4-light | b4-dense (beat 4 under fire: more shot holes, her
 * foresail in strips by the end, parted ropes hanging, more of the shot on
 * the water, splinters over her quarterdeck's and poop's bulwarks; the
 * camera is the address's own) and b7-lee | b7-bow | b7-glide (beat 7,
 * the first broadside, 12.55 to 12.57.30, each from its own eye: `?at=`
 * runs past 12.55 here, the Victory going on under the Bucentaure's stern);
 * `?sample=b7-spot&spot=` east, north, height, the place looked at (east,
 * north), the frame's angle, the horizon's place: the broadside from an
 * eye tried.
 */

function num(q: URLSearchParams, name: string): number | undefined {
  const v = q.get(name);
  if (v === null || v === "") return undefined;
  const n = Number(v);
  return Number.isFinite(n) ? n : undefined;
}

declare global {
  interface Window {
    __expectsLab?: {
      ready: boolean;
      error?: string;
      stats?: () => StageStats;
      /** Mean and worst of the frames' main-thread time since the lab was ready, the last 240 at most, ms (rough). */
      frames?: () => { n: number; mean: number; max: number };
      /** The graphics card as the browser names it (what a rough time was taken on). */
      gpu?: () => string;
      /** The GPU's and the main thread's time for `frames` frames, the lab's own loop held (the chart's bench; rough here: by day, on a busy machine). */
      rough?: (frames: number) => Promise<BenchResult>;
      /** Sets the fleet minute the fire shows (the ships stay): for checks that one minute is one frame. */
      fire?: (minute: number) => void;
    };
  }
}

/** Scene 1's Victory laid over the frame: her box, CSS px (cut at her waterline). */
interface Overlay {
  left: number;
  top: number;
  width: number;
  height: number;
  /** The frame's waterline and the half's edges, CSS px (the comparison's dawn ground). */
  waterline: number;
  horizon: number;
  half: number;
}

/** The comparison's distance, m: both ships whole in half a frame each. */
const COMPARE_DISTANCE = 178;

/** Scene 1's dawn (`01-dawn/layers/Sky.tsx`, `composition.ts`): the sky's colours down to the horizon, the sea's bands below it. */
const DAWN_SKY =
  "linear-gradient(to bottom, #2f4459 0%, #3b5068 8%, #55687e 34%, #7a8494 58%, #ab9a8f 76%, #d0a283 88%, #e2a878 95%, #ecbd88 100%)";
const DAWN_SEA = [
  { body: "#6f7473", crest: "#bfa47f" },
  { body: "#566469", crest: "#a99677" },
  { body: "#45585f", crest: "#958771" },
  { body: "#3b4f57", crest: "#867b68" },
  { body: "#344a53", crest: "#7d7464" },
];

/**
 * The lab's own tints, as inline styles: a utility class that only a lab
 * page uses would still be written into the public site's stylesheet (the
 * stylesheet is made from every source file's class names), and the public
 * build must stay as it is on main.
 */
const WHITE_90 = "rgba(255, 255, 255, 0.9)";
const WHITE_40 = "rgba(255, 255, 255, 0.4)";
const BLACK_45 = "rgba(0, 0, 0, 0.45)";

/**
 * The panel's ready addresses: each row changes some of the address's
 * parameters and keeps the rest (null removes one).
 */
const LINKS: {
  row: string;
  links: { label: string; set: Record<string, string | null> }[];
}[] = [
  {
    row: "time",
    links: [
      { label: "11.45, England expects", set: { at: "11.45" } },
      { label: "12.00", set: { at: "12.00" } },
      { label: "12.07, No. 16", set: { at: "12.07" } },
      { label: "12.15", set: { at: "12.15" } },
      { label: "12.20", set: { at: "12.20" } },
      { label: "12.30", set: { at: "12.30" } },
      { label: "12.45", set: { at: "12.45" } },
      { label: "12.55, the end", set: { at: "12.55" } },
    ],
  },
  {
    row: "frame",
    links: [
      { label: "her side, 28° before her beam", set: { frame: "side" } },
      { label: "on her quarter", set: { frame: "quarter" } },
      { label: "on her bow", set: { frame: "bow" } },
      {
        label: "toward the Royal Sovereign",
        set: { frame: "sovereign", at: "12.15" },
      },
      // The end is seen low (the owner's answer of 4 December 2026).
      { label: "the end", set: { frame: "end", at: "12.55", eye: "low" } },
      {
        label: "astern",
        set: { frame: "quarter", bearing: "178", dist: "120" },
      },
      { label: "close on her quarter", set: { frame: "quarter", dist: "95" } },
      { label: "close on her side", set: { frame: "side", dist: "75" } },
    ],
  },
  {
    // The quarterdeck's close-up (A2 part 3): 12.47, the shot through the
    // fore-brace bitts; two treatments, and the two ways of drawing its
    // people in either frame.
    row: "quarterdeck",
    links: [
      {
        label: "1: close, the people built and lit",
        set: { at: "12.47.03", frame: "deck", people: "built", eye: null },
      },
      {
        label: "2: from farther off, the people drawn flat",
        set: { at: "12.47.03", frame: "deck-wide", people: "flat", eye: null },
      },
      { label: "the people built", set: { people: "built" } },
      { label: "the people flat", set: { people: "flat" } },
      { label: "no people", set: { people: "none" } },
      { label: "12.41, the wheel whole", set: { at: "12.41" } },
      { label: "12.46.58, walking", set: { at: "12.46.58" } },
      { label: "12.47.03, the shot", set: { at: "12.47.03" } },
    ],
  },
  {
    // The fire's samples (A2 parts 2b and 2c): each its own minute, frame
    // and eye.
    row: "fire",
    links: [
      {
        label: "12.20.14, a shot falls short",
        set: { at: "12.20.14", frame: "side", eye: "low" },
      },
      {
        label: "12.20.30, the Royal Sovereign breaks the line",
        set: { at: "12.20.30", frame: "sovereign", eye: "low" },
      },
      {
        label: "12.21.04, a shot alongside",
        set: { at: "12.21.04.0", frame: "side", eye: "low" },
      },
      {
        label: "12.21.04, its splash near, falling",
        set: { at: "12.21.04.4", frame: "side", dist: "75", eye: "low" },
      },
      {
        label: "12.24, the hole in her main topgallant sail",
        set: { at: "12.24", frame: "quarter", dist: "95", eye: "high" },
      },
      {
        label: "12.26.10, a ricochet's row",
        set: {
          at: "12.26.10.9",
          frame: "side",
          bearing: "-90",
          dist: "180",
          eye: "high",
        },
      },
      {
        label: "12.30, the broadsides open on her",
        set: { at: "12.30.06", frame: "side", eye: "high" },
      },
      {
        label: "12.34, a studding sail shot away",
        set: { at: "12.34.25", frame: "side", eye: "low" },
      },
      {
        label: "12.41, the holes in her sails, from her bow",
        set: { at: "12.41", frame: "bow", dist: "90", eye: "low" },
      },
      {
        label: "12.41, the holes, from above her side",
        set: { at: "12.41", frame: "side", dist: "60", eye: "high" },
      },
      {
        label: "12.42, her mizzen topmast falls",
        set: { at: "12.42.02", frame: "side", dist: "110", eye: "low" },
      },
      {
        label: "12.43, her first gun, from her larboard bow",
        set: {
          at: "12.43.00.2",
          frame: "side",
          bearing: "-50",
          dist: "70",
          eye: "low",
        },
      },
      {
        label: "12.43.03, its billow three seconds on",
        set: {
          at: "12.43.03",
          frame: "side",
          bearing: "-50",
          dist: "70",
          eye: "low",
        },
      },
      {
        label: "12.44, its smoke lies on the water",
        set: {
          at: "12.44",
          frame: "side",
          bearing: "-50",
          dist: "70",
          eye: "low",
        },
      },
      {
        label: "12.46, her guns' smoke beyond her, from our side",
        set: { at: "12.46.30", frame: "side", eye: "low" },
      },
      {
        label: "12.50, the line's smoke",
        set: { at: "12.50", frame: "quarter", eye: "low" },
      },
      {
        label: "12.51, a broadside near",
        set: {
          at: "12.51.34",
          frame: "side",
          bearing: "125",
          dist: "280",
          eye: "low",
        },
      },
      {
        label: "12.52, the smoke beside the sky's clouds",
        set: {
          at: "12.52",
          frame: "side",
          bearing: "-140",
          dist: "180",
          eye: "low",
        },
      },
    ],
  },
  {
    // The smoke, or none of it to compare (the owner chose part 2d's variant
    // b on 5 December 2026; variant a left the code); the frame stays.
    // Session 97's samples (none of them in the scene): beat 4 under fire
    // in three variants (the camera and how dense the hits are), and the
    // first broadside from three eyes.
    row: "samples, beat 4 under fire",
    links: [
      {
        label: "A: off her quarter, the hits lighter (12.46)",
        set: {
          sample: "b4-light",
          at: "12.46",
          frame: "quarter",
          eye: "low",
          bearing: "118",
          dist: "95",
        },
      },
      {
        label: "B: nearer her, the hits denser (12.46)",
        set: {
          sample: "b4-dense",
          at: "12.46",
          frame: "quarter",
          eye: "low",
          bearing: "124",
          dist: "82",
        },
      },
      {
        label: "C: close under her side, denser (12.46)",
        set: {
          sample: "b4-dense",
          at: "12.46",
          frame: "quarter",
          eye: "low",
          bearing: "115",
          dist: "68",
        },
      },
      { label: "12.30", set: { at: "12.30" } },
      { label: "12.38", set: { at: "12.38" } },
      { label: "12.42.05.6, splinters", set: { at: "12.42.05.6" } },
      { label: "12.52.00.6, splinters", set: { at: "12.52.00.6" } },
      { label: "12.54.30, her foresail in strips", set: { at: "12.54.30" } },
      {
        label: "plays 12.51.50 to 12.52.20 at life's pace",
        set: { at: "12.51.50", play: "1", span: "30" },
      },
      {
        label: "plays 40 s, four times as fast",
        set: { play: "4", span: "40" },
      },
      { label: "no sample", set: { sample: null } },
    ],
  },
  {
    row: "samples, beat 7, the first broadside",
    links: [
      {
        label: "A: from leeward, into the gap",
        set: { sample: "b7-lee", at: "12.55.40", frame: "end", eye: "low" },
      },
      {
        label: "B: from off her starboard bow, the stern's face",
        set: { sample: "b7-bow", at: "12.55.40", frame: "end", eye: "low" },
      },
      {
        label: "C: the eye glides from B to A",
        set: { sample: "b7-glide", at: "12.55.40", frame: "end", eye: "low" },
      },
      { label: "12.55", set: { at: "12.55" } },
      { label: "12.55.32.1, the carronade", set: { at: "12.55.32.1" } },
      { label: "12.55.40", set: { at: "12.55.40" } },
      { label: "12.56", set: { at: "12.56" } },
      { label: "12.56.30", set: { at: "12.56.30" } },
      { label: "12.57", set: { at: "12.57" } },
      { label: "12.57.30, in the smoke", set: { at: "12.57.30" } },
      {
        label: "plays the 150 s from 12.55 at life's pace",
        set: { at: "12.55", play: "1", span: "150" },
      },
      {
        label: "plays them five times as fast",
        set: { at: "12.55", play: "5", span: "150" },
      },
    ],
  },
  {
    row: "smoke",
    links: [
      { label: "on", set: { smoke: "on" } },
      { label: "none", set: { smoke: "none" } },
    ],
  },
  {
    row: "eye",
    links: [
      { label: "low, 3 m", set: { eye: "low" } },
      { label: "from a little height, 20 m", set: { eye: "high" } },
    ],
  },
  {
    row: "depth",
    links: [
      { label: "2, the owner's", set: { depth: "2" } },
      { label: "1, as scene 1 (not developed)", set: { depth: "1" } },
    ],
  },
  {
    row: "more",
    links: [
      { label: "beside scene 1's Victory", set: { view: "compare" } },
      { label: "the eye goes round her", set: { orbit: "90" } },
      {
        label: "the fire plays on from here (40 s, forward and back)",
        set: { play: "4", span: "40" },
      },
      { label: "the fire held", set: { play: null, span: null } },
      { label: "no figures", set: { panel: "off" } },
    ],
  },
];

/** What a frame's link clears, so one frame's own places do not stay in the next. */
const FRAME_KEYS = [
  "bearing",
  "dist",
  "height",
  "far",
  "near",
  "view",
  "orbit",
  "play",
  "span",
];

function address(
  search: string,
  row: string,
  set: Record<string, string | null>,
): string {
  const q = new URLSearchParams(search);
  if (row === "frame" || row === "fire") {
    for (const k of FRAME_KEYS) q.delete(k);
    // A frame's or a fire sample's own address shows the scene's fire.
    q.delete("sample");
  }
  if (row !== "more") q.delete("view");
  for (const [k, v] of Object.entries(set)) {
    if (v === null) q.delete(k);
    else q.set(k, v);
  }
  return `?${q.toString()}`;
}

export function ExpectsLab() {
  const [search, setSearch] = useState("");
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const shipRef = useRef<HTMLDivElement>(null);
  const [panel, setPanel] = useState(true);
  const [info, setInfo] = useState("");
  const [overlay, setOverlay] = useState<Overlay | null>(null);
  const [compare, setCompare] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const q = new URLSearchParams(window.location.search);
    setSearch(window.location.search);
    const comparing = q.get("view") === "compare";
    // The comparison is from abeam, where scene 1's elevation stands.
    const frame = comparing ? "side" : ((q.get("frame") ?? "side") as FrameId);
    const eye = (q.get("eye") ?? "low") as EyeId;
    const depth = (q.get("depth") === "1" ? 1 : 2) as Depth;
    const held = num(q, "time");
    // Fleet time, "12.55" (11.40 to 12.55): the ships' places, her head, the sun.
    const at = q.get("at");
    const minute = at ? minuteOf(at) : undefined;
    const nearAsked = q.get("near");
    const near =
      nearAsked === null
        ? undefined
        : nearAsked === "none"
          ? []
          : nearAsked.split(",").filter(Boolean);
    const finish = q.get("finish") === "1";
    const orbit = num(q, "orbit");
    const play = num(q, "play");
    const span = num(q, "span") ?? 60;
    if (q.get("panel") === "off") setPanel(false);
    setCompare(comparing);
    window.__expectsLab = { ready: false };

    const distance =
      num(q, "dist") ?? (comparing ? COMPARE_DISTANCE : undefined);
    const shift = comparing ? 0.5 : 0;
    let stage: LookStage;
    try {
      stage = new LookStage(canvas, {
        frame: frame in FRAMES ? frame : "side",
        eye: eye === "high" ? "high" : "low",
        depth,
        minute:
          minute !== undefined && Number.isFinite(minute) ? minute : undefined,
        near: comparing ? [] : near,
        bearing: comparing ? 90 : num(q, "bearing"),
        distance,
        height: num(q, "height"),
        setting: q.get("setting") !== "off",
        far:
          q.get("far") === "on"
            ? true
            : q.get("far") === "off"
              ? false
              : undefined,
        shift,
        shadows: q.get("shadows") !== "off",
        maps: num(q, "maps"),
        smoke: q.get("smoke") !== "off" && q.get("smoke") !== "none",
        splashes: q.get("splashes") !== "off",
        damage: q.get("damage") !== "off",
        people:
          q.get("people") === "flat"
            ? "flat"
            : q.get("people") === "none"
              ? "none"
              : "built",
        deckEye: (() => {
          const x = num(q, "eyex");
          const y = num(q, "eyey");
          const z = num(q, "eyez");
          return x !== undefined && y !== undefined && z !== undefined
            ? ([x, y, z] as [number, number, number])
            : undefined;
        })(),
        deckAt: (() => {
          const x = num(q, "atx");
          const y = num(q, "aty");
          const z = num(q, "atz");
          return x !== undefined && y !== undefined && z !== undefined
            ? ([x, y, z] as [number, number, number])
            : undefined;
        })(),
        vfov: num(q, "vfov"),
        aim: num(q, "aim"),
        sample: sampleOf(q.get("sample"), q.get("spot")),
      });
    } catch (e) {
      window.__expectsLab = { ready: true, error: String(e) };
      setInfo(String(e));
      return;
    }
    const o = stage.options;
    const f = FRAMES[o.frame];
    const size = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      stage.resize(w, h, window.devicePixelRatio);
      if (!comparing) return;
      // Scene 1's elevation at the frame's scale, her waterline amidships
      // where the frame has it: under the horizon by the eye's height.
      const k = pxPerMetre(f.vfov, h, o.distance ?? f.distance);
      const box = buildShip(VICTORY_1805).viewBox;
      const horizon = f.horizon[o.eye] * h;
      const waterline = horizon + (o.height ?? f.eye[o.eye]) * k;
      const cx = w / 4;
      setOverlay({
        left: cx - (VICTORY_1805.hull.waterlineLength / 2 - box.x) * k,
        top: waterline + box.y * k,
        width: box.width * k,
        height: -box.y * k,
        waterline,
        horizon,
        half: w / 2,
      });
    };
    size();
    window.addEventListener("resize", size);

    const times = new Float32Array(240);
    let count = 0;
    let timed = 0;
    let shown = 0;
    let settledAt = -1;
    let benching = false;
    const tick = (time: number) => {
      if (benching) return;
      const t0 = performance.now();
      if (orbit && orbit > 0) {
        // From her bow to her quarter and back, eased at the ends.
        const u = 0.5 - 0.5 * Math.cos((time / orbit) * 2 * Math.PI);
        stage.options.bearing = 45 + (150 - 45) * u;
      }
      if (play && play > 0 && span > 0) {
        // On from the stage's minute by the span and back, at a steady
        // rate: the same minutes pass forward and backward.
        const run = ((time * play) / span) % 2;
        const u = run < 1 ? run : 2 - run;
        stage.fireMinute = stage.minute + (u * span) / 60;
      }
      stage.render(held ?? time);
      if (finish) stage.renderer.getContext().finish();
      const took = performance.now() - t0;
      count++;
      // The first frames compile the shaders and wait for the worker: the
      // rough time is of the frames after them.
      if (settledAt > 0 && count > settledAt + 12)
        times[timed++ % times.length] = took;
      if (settledAt < 0 && count >= 3 && stage.settled) settledAt = count;
      if (settledAt > 0 && count === settledAt + 2 && window.__expectsLab)
        window.__expectsLab.ready = true;
      if (count - shown >= 30 || count === 3 || count === settledAt + 2) {
        shown = count;
        const s = stage.stats();
        const mb = (b: number) => (b / 1048576).toFixed(1);
        const lines = [
          comparing
            ? "one scale: scene 1's Victory at dawn (her SVG) and scene 4's at noon"
            : `${fleetTime(s.minute)}, her head ${s.heading.toFixed(0)}°; ${o.sample ? `sample: ${o.sample.label}` : f.label}; eye ${o.eye}; depth ${o.depth}`,
          `${s.width} × ${s.height} px; ${s.pxPerMetre.toFixed(1)} px a metre; her rig ${(s.rigShare * 100).toFixed(0)} % of the frame's height`,
          `${s.calls} draw calls, ${s.triangles.toLocaleString("en")} triangles a frame`,
          `the Victory: ${s.ship.triangles.toLocaleString("en")} triangles (${s.ship.lineSegments.toLocaleString("en")} line segments), built in ${s.ship.buildMs.toFixed(0)} ms`,
        ];
        if (s.near.ids.length)
          lines.push(
            `near, as geometry: ${s.near.ids.join(", ")}; ${s.near.stats.triangles.toLocaleString("en")} triangles, built in ${s.near.stats.buildMs.toFixed(0)} ms`,
          );
        if (s.shadowMaps.length)
          lines.push(`the sun's maps: ${s.shadowMaps.join(", ")}`);
        if (s.far)
          lines.push(
            `the far ships: ${s.far.drawings} drawings on ${s.far.width} × ${s.far.height} px, ${s.far.ms.toFixed(0)} ms in the worker (the longest ${s.far.msMax.toFixed(0)})`,
          );
        if (s.fire.length)
          lines.push(
            `the fire${stage.fireMinute === s.minute ? "" : ` at ${fleetTime(stage.fireMinute)}`}: ${s.fire.join("; ")}`,
          );
        lines.push(
          `GPU memory: buffers ${mb(s.bytes.geometry)} MB, atlas ${mb(s.bytes.atlas)} MB, drawings ${mb(s.bytes.drawn)} MB, sea and sky ${mb(s.bytes.setting)} MB, shadow ${mb(s.bytes.shadow)} MB`,
        );
        setInfo(lines.join("\n"));
      }
    };
    gsap.ticker.add(tick);
    window.__expectsLab.stats = () => stage.stats();
    window.__expectsLab.fire = (m) => {
      stage.fireMinute = m;
    };
    window.__expectsLab.rough = async (frames) => {
      benching = true;
      try {
        return await benchFrames(
          stage.renderer.getContext() as WebGL2RenderingContext,
          (t) => stage.render(held ?? t),
          frames,
        );
      } finally {
        benching = false;
      }
    };
    window.__expectsLab.gpu = () => {
      const gl = stage.renderer.getContext();
      const ext = gl.getExtension("WEBGL_debug_renderer_info");
      return String(
        ext
          ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)
          : gl.getParameter(gl.RENDERER),
      );
    };
    window.__expectsLab.frames = () => {
      const n = Math.min(timed, times.length);
      let sum = 0;
      let max = 0;
      for (let i = 0; i < n; i++) {
        sum += times[i];
        max = Math.max(max, times[i]);
      }
      return { n, mean: n ? sum / n : 0, max };
    };
    return () => {
      gsap.ticker.remove(tick);
      window.removeEventListener("resize", size);
      stage.dispose();
    };
  }, []);

  return (
    <main
      data-lab
      className="relative h-screen w-full overflow-hidden bg-deep-sea"
    >
      <canvas
        ref={canvasRef}
        className="absolute inset-0 block h-full w-full"
      />
      {overlay && compare ? (
        // Scene 1's dawn under her: its sky down to the horizon, its sea below.
        <div
          className="absolute top-0 left-0 h-full overflow-hidden"
          style={{ width: overlay.half }}
        >
          <div
            className="absolute inset-x-0 top-0"
            style={{ height: overlay.horizon, background: DAWN_SKY }}
          />
          <div
            className="absolute inset-x-0 bottom-0"
            style={{ top: overlay.horizon, background: DAWN_SEA[0].body }}
          />
        </div>
      ) : null}
      {overlay ? (
        <div
          ref={shipRef}
          className="absolute overflow-hidden"
          style={{
            left: overlay.left,
            top: overlay.top,
            width: overlay.width,
            height: overlay.height,
          }}
        >
          <div style={{ width: overlay.width }}>
            <ShipOfTheLine
              spec={VICTORY_1805}
              lighting={compare ? "dawn" : "neutral"}
              warmth={compare ? 1 : 0}
              showBowWave={false}
            />
          </div>
        </div>
      ) : null}
      {overlay && compare ? (
        <>
          {/* Scene 1's sea before her: flat bands, each with its crest's line. */}
          <div
            className="absolute left-0 overflow-hidden"
            style={{
              top: overlay.waterline,
              width: overlay.half,
              bottom: 0,
            }}
          >
            {DAWN_SEA.slice(1).map((b, i, all) => (
              <div
                key={b.body}
                className="absolute inset-x-0"
                style={{
                  top: `${(i / all.length) ** 1.6 * 100}%`,
                  bottom: 0,
                  background: b.body,
                  borderTop: `2px solid ${b.crest}`,
                }}
              />
            ))}
          </div>
          <div
            className="absolute top-0 h-full w-px"
            style={{ left: overlay.half, background: WHITE_40 }}
          />
          <p
            className="absolute bottom-3 left-4 font-text text-[13px]"
            style={{ color: WHITE_90 }}
          >
            Scene 1: the Victory at dawn, her SVG
          </p>
          <p
            className="absolute bottom-3 font-text text-[13px]"
            style={{ left: overlay.half + 16, color: WHITE_90 }}
          >
            Scene 4: the Victory at noon, at the same scale
          </p>
        </>
      ) : null}
      {panel ? (
        <div
          className="absolute top-3 left-3 px-3 py-2 font-text text-[12px] leading-[1.45]"
          style={{ maxWidth: "44rem", background: BLACK_45, color: WHITE_90 }}
        >
          <pre
            data-el="expects-lab-info"
            className="font-text"
            style={{ whiteSpace: "pre-wrap" }}
          >
            {info}
          </pre>
          <nav aria-label="The samples' addresses" className="mt-2">
            {LINKS.map((r) => (
              <p key={r.row}>
                {r.row}:{" "}
                {r.links.map((l, i) => (
                  <span key={l.label}>
                    {i ? " · " : ""}
                    <a
                      className="underline"
                      href={address(search, r.row, l.set)}
                      style={{ textUnderlineOffset: 2 }}
                    >
                      {l.label}
                    </a>
                  </span>
                ))}
              </p>
            ))}
          </nav>
        </div>
      ) : null}
    </main>
  );
}
