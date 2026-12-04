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
import {
  LookStage,
  type StageStats,
  type Way,
} from "@/scenes/04-expects/look/stage";

/**
 * Development page for scene 4's look (A2 part 1): the Victory at noon as
 * the painting's geometry, on the noon sea, through the chronology's frames.
 *
 * Query: `?frame=` beam | quarter | bow (the eye's place, `look/frames.ts`);
 * `?eye=` low | high (by the water, or from a little height); `?depth=` 1 |
 * 2 (the painting's depth: as scene 1, or richer); `?way=` gpu | drawn |
 * svg (the ways of painting compared: her geometry painted on the GPU; one
 * drawing of her by scene 3's painter in a worker; scene 1's SVG, which has
 * the one view from abeam); `?view=compare` (scene 1's Victory at dawn and
 * this one at noon, side by side at one scale); `?bearing=`, `?dist=`,
 * `?height=` override the frame's eye (degrees from her bow, metres);
 * `?far=on|off` the far ships at their noon places (on in the quarter
 * frame); `?time=` holds the idle clock at that second (for frames that
 * compare); `?setting=off` draws her alone; `?panel=off` hides the figures;
 * `?orbit=` seconds: the eye goes round her by itself, from her bow (45°)
 * to her quarter (150°) and back in that time, to judge the way while the
 * camera moves; `?finish=1` waits for the GPU inside each frame's timed span (a rough
 * whole-frame time for the ways' comparison, never a measurement that
 * counts); `?shadows=off` leaves the cast shadows out.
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
      /** The worker's time for her drawing from twelve bearings, ms each (rough). */
      bench?: () => Promise<number[]>;
      /** Scene 1's SVG as laid over the frame: its elements and its box, device px. */
      svg?: () => { elements: number; width: number; height: number } | null;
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
    row: "frame",
    links: [
      { label: "abeam", set: { frame: "beam" } },
      { label: "28° before her beam", set: { frame: "beam", bearing: "62" } },
      { label: "28° abaft it", set: { frame: "beam", bearing: "118" } },
      { label: "on her quarter", set: { frame: "quarter" } },
      { label: "on her bow", set: { frame: "bow" } },
      {
        label: "astern",
        set: { frame: "quarter", bearing: "178", dist: "120", far: "off" },
      },
      {
        label: "close on her quarter",
        set: { frame: "quarter", dist: "95", far: "off" },
      },
      { label: "close abeam", set: { frame: "beam", dist: "75" } },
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
      { label: "1, as scene 1", set: { depth: "1" } },
      { label: "2, richer", set: { depth: "2" } },
    ],
  },
  {
    row: "way",
    links: [
      { label: "geometry on the GPU", set: { way: "gpu" } },
      { label: "a worker's drawing", set: { way: "drawn" } },
      { label: "scene 1's SVG (abeam)", set: { way: "svg", frame: "beam" } },
    ],
  },
  {
    row: "more",
    links: [
      { label: "beside scene 1's Victory", set: { view: "compare" } },
      { label: "the eye goes round her", set: { orbit: "90" } },
      { label: "no figures", set: { panel: "off" } },
    ],
  },
];

/** What a frame's link clears, so one frame's own places do not stay in the next. */
const FRAME_KEYS = ["bearing", "dist", "height", "far", "view", "orbit"];

function address(
  search: string,
  row: string,
  set: Record<string, string | null>,
): string {
  const q = new URLSearchParams(search);
  if (row === "frame") for (const k of FRAME_KEYS) q.delete(k);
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
    const frame = comparing ? "beam" : ((q.get("frame") ?? "beam") as FrameId);
    const eye = (q.get("eye") ?? "low") as EyeId;
    const depth = (q.get("depth") === "1" ? 1 : 2) as Depth;
    const asked = q.get("way");
    const way: Way = comparing
      ? "gpu"
      : asked === "drawn" || asked === "svg"
        ? asked
        : "gpu";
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
    if (q.get("panel") === "off") setPanel(false);
    setCompare(comparing);
    window.__expectsLab = { ready: false };

    const distance =
      num(q, "dist") ?? (comparing ? COMPARE_DISTANCE : undefined);
    const shift = comparing ? 0.5 : 0;
    let stage: LookStage;
    try {
      stage = new LookStage(canvas, {
        frame: frame in FRAMES ? frame : "beam",
        eye: eye === "high" ? "high" : "low",
        depth,
        way,
        minute:
          minute !== undefined && Number.isFinite(minute) ? minute : undefined,
        near,
        bearing: num(q, "bearing"),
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
      if (way !== "svg" && !comparing) return;
      // Scene 1's elevation at the frame's scale, her waterline amidships
      // where the frame has it: under the horizon by the eye's height.
      const k = pxPerMetre(f.vfov, h, o.distance ?? f.distance);
      const box = buildShip(VICTORY_1805).viewBox;
      const horizon = f.horizon[o.eye] * h;
      const waterline = horizon + (o.height ?? f.eye[o.eye]) * k;
      const cx = comparing ? w / 4 : w / 2;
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
            : `${fleetTime(s.minute)}, her head ${s.heading.toFixed(0)}°; ${f.label}; eye ${o.eye}; depth ${o.depth}; way ${s.way}`,
          `${s.width} × ${s.height} px; ${s.pxPerMetre.toFixed(1)} px a metre; her rig ${(s.rigShare * 100).toFixed(0)} % of the frame's height`,
          `${s.calls} draw calls, ${s.triangles.toLocaleString("en")} triangles a frame`,
        ];
        if (s.way === "gpu")
          lines.push(
            `the ship: ${s.ship.triangles.toLocaleString("en")} triangles (${s.ship.lineSegments.toLocaleString("en")} line segments), built in ${s.ship.buildMs.toFixed(0)} ms`,
          );
        if (s.near.ids.length)
          lines.push(
            `near, as geometry: ${s.near.ids.join(", ")}; ${s.near.stats.triangles.toLocaleString("en")} triangles, built in ${s.near.stats.buildMs.toFixed(0)} ms`,
          );
        if (s.drawn)
          lines.push(
            `her drawing: ${s.drawn.width} × ${s.drawn.height} px, ${s.drawn.ms.toFixed(0)} ms in the worker, again for every view`,
          );
        if (s.way === "svg")
          lines.push(
            o.frame === "beam"
              ? "scene 1's SVG: her starboard elevation, the one view it has"
              : "scene 1's SVG has one view, from abeam: nothing to show here",
          );
        if (s.far)
          lines.push(
            `the far ships: ${s.far.drawings} drawings on ${s.far.width} × ${s.far.height} px, ${s.far.ms.toFixed(0)} ms in the worker (the longest ${s.far.msMax.toFixed(0)})`,
          );
        lines.push(
          `GPU memory: buffers ${mb(s.bytes.geometry)} MB, atlas ${mb(s.bytes.atlas)} MB, drawings ${mb(s.bytes.drawn)} MB, sea and sky ${mb(s.bytes.setting)} MB, shadow ${mb(s.bytes.shadow)} MB`,
        );
        setInfo(lines.join("\n"));
      }
    };
    gsap.ticker.add(tick);
    window.__expectsLab.stats = () => stage.stats();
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
    window.__expectsLab.bench = () => stage.bench();
    window.__expectsLab.svg = () => {
      const el = shipRef.current;
      if (!el) return null;
      const r = el.getBoundingClientRect();
      const dpr = window.devicePixelRatio;
      return {
        elements: el.querySelectorAll("*").length,
        width: Math.round(r.width * dpr),
        height: Math.round(r.height * dpr),
      };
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
