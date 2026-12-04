"use client";

import { useEffect, useRef, useState } from "react";
import { gsap } from "@/lib/gsap";
import {
  type EyeId,
  FRAMES,
  type FrameId,
} from "@/scenes/04-expects/look/frames";
import type { Depth } from "@/scenes/04-expects/look/paint";
import { LookStage, type StageStats } from "@/scenes/04-expects/look/stage";

/**
 * Development page for scene 4's look (A2 part 1): the Victory at noon as
 * the painting's geometry, on the noon sea, through the chronology's frames.
 *
 * Query: `?frame=` beam | quarter | bow (the eye's place, `look/frames.ts`);
 * `?eye=` low | high (by the water, or from a little height); `?depth=` 1 |
 * 2 (the painting's depth: as scene 1, or richer); `?bearing=`, `?dist=`,
 * `?height=` override the frame's eye (degrees from her bow, metres);
 * `?time=` holds the idle clock at that second (for frames that compare);
 * `?setting=off` draws her alone; `?panel=off` hides the figures.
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
      /** Mean and worst of the last frames' main-thread time, ms (rough). */
      frames?: () => { n: number; mean: number; max: number };
    };
  }
}

export function ExpectsLab() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [panel, setPanel] = useState(true);
  const [info, setInfo] = useState("");

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const q = new URLSearchParams(window.location.search);
    const frame = (q.get("frame") ?? "beam") as FrameId;
    const eye = (q.get("eye") ?? "low") as EyeId;
    const depth = (q.get("depth") === "1" ? 1 : 2) as Depth;
    const held = num(q, "time");
    if (q.get("panel") === "off") setPanel(false);
    window.__expectsLab = { ready: false };

    let stage: LookStage;
    try {
      stage = new LookStage(canvas, {
        frame: frame in FRAMES ? frame : "beam",
        eye: eye === "high" ? "high" : "low",
        depth,
        bearing: num(q, "bearing"),
        distance: num(q, "dist"),
        height: num(q, "height"),
        setting: q.get("setting") !== "off",
      });
    } catch (e) {
      window.__expectsLab = { ready: true, error: String(e) };
      setInfo(String(e));
      return;
    }
    const size = () =>
      stage.resize(
        window.innerWidth,
        window.innerHeight,
        window.devicePixelRatio,
      );
    size();
    window.addEventListener("resize", size);

    const times = new Float32Array(240);
    let count = 0;
    let shown = 0;
    const tick = (time: number) => {
      const t0 = performance.now();
      stage.render(held ?? time);
      times[count++ % times.length] = performance.now() - t0;
      if (count === 3 && window.__expectsLab) window.__expectsLab.ready = true;
      if (count - shown >= 30 || count === 3) {
        shown = count;
        const s = stage.stats();
        const f = FRAMES[stage.options.frame];
        const mb = (b: number) => (b / 1048576).toFixed(1);
        setInfo(
          [
            `${f.label}; eye ${stage.options.eye}; depth ${stage.options.depth}`,
            `${s.width} × ${s.height} px; ${s.pxPerMetre.toFixed(1)} px a metre; her rig ${(s.rigShare * 100).toFixed(0)} % of the frame's height`,
            `${s.calls} draw calls, ${s.triangles.toLocaleString("en")} triangles a frame`,
            `the ship: ${s.ship.triangles.toLocaleString("en")} triangles (${s.ship.lineSegments.toLocaleString("en")} line segments), built in ${s.ship.buildMs.toFixed(0)} ms`,
            `GPU memory: buffers ${mb(s.bytes.geometry)} MB, atlas ${mb(s.bytes.atlas)} MB, sea and sky ${mb(s.bytes.setting)} MB, shadow ${mb(s.bytes.shadow)} MB`,
          ].join("\n"),
        );
      }
    };
    gsap.ticker.add(tick);
    window.__expectsLab.stats = () => stage.stats();
    window.__expectsLab.frames = () => {
      const n = Math.min(count, times.length);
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
      {panel ? (
        <pre
          data-el="expects-lab-info"
          className="absolute top-3 left-3 whitespace-pre-wrap bg-black/45 px-3 py-2 font-text text-[12px] text-white/90 leading-[1.45]"
        >
          {info}
        </pre>
      ) : null}
    </main>
  );
}
