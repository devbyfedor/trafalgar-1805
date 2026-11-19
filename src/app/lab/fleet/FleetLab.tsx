"use client";

import { useEffect, useRef, useState } from "react";
import { Vector3 } from "three";
import { worldX, worldY } from "@/components/chart/geo/mercator";
import { Craft } from "@/components/ship/craft/Craft";
import { CRAFT_SPECS } from "@/components/ship/craft/specs";
import { buildShip } from "@/components/ship/geometry/index";
import { ShipOfTheLine } from "@/components/ship/ShipOfTheLine";
import { VICTORY_1805 } from "@/components/ship/specs/victory-1805";
import { gsap } from "@/lib/gsap";
import { drawShip, type ShipView } from "@/scenes/03-fleets/look/draw";
import {
  BRITISH_APPROACH,
  BRITISH_DAWN,
  BRITISH_FORENOON,
  BRITISH_THREE_DECKER,
} from "@/scenes/03-fleets/look/fleet";
import {
  FRENCH_74,
  FRENCH_DAWN,
  FRENCH_FORENOON,
} from "@/scenes/03-fleets/look/french";
import { DAWN, FORENOON, type Light } from "@/scenes/03-fleets/look/light";
import { lookFor } from "@/scenes/03-fleets/look/math";
import type { LookType, Moment } from "@/scenes/03-fleets/look/types";

/**
 * Dev page for scene 3's ships (A2): the drawings by type, heading, light
 * and size, laid over the chart's own sea at Trafalgar (the chart engine,
 * as scene 2 draws it, with no other layer). The drawings are painted once
 * on a canvas over the chart; the chart draws on the shared ticker.
 *
 * Query: `?view=` sheet (the eight bearings at the pass size), fly (one
 * drawing at 40 % of the frame, on her lit side), sizes (40 to 120 px),
 * against (the hero view's line against the dawn sun, placed on the chart
 * in its perspective), compare (both types beside scene 1's Victory and
 * Boulogne's chaloupe at one scale), engraving (the print before its
 * colour); `?type=` british | french; `?light=` dawn | forenoon | approach
 * (11.30–11.40, the British colours up); `?bearing=` the eye's bearing
 * from her head (degrees); `?dep=` how far down the eye looks; `?panel=off`
 * hides the labels.
 */

type View = "sheet" | "fly" | "sizes" | "against" | "compare" | "engraving";
type Which = "british" | "french";
type LightKey = "dawn" | "forenoon" | "approach";

const TYPE: Record<Which, LookType> = {
  british: BRITISH_THREE_DECKER,
  french: FRENCH_74,
};
const MOMENT: Record<Which, Record<LightKey, Moment>> = {
  british: {
    dawn: BRITISH_DAWN,
    forenoon: BRITISH_FORENOON,
    approach: BRITISH_APPROACH,
  },
  french: {
    dawn: FRENCH_DAWN,
    forenoon: FRENCH_FORENOON,
    approach: FRENCH_FORENOON,
  },
};
const LIGHT: Record<LightKey, Light> = {
  dawn: DAWN,
  forenoon: FORENOON,
  approach: FORENOON,
};
/** Her fleet's heading at the hour (history-notes, "Positions and headings by the hour"). */
const HEADING: Record<Which, Record<LightKey, number>> = {
  british: { dawn: 47, forenoon: 58, approach: 58 },
  french: { dawn: 182, forenoon: 0, approach: 0 },
};
/** The fly-to's three-quarter view on her lit side (history-look map, 7). */
const LIT_SIDE: Record<Which, Record<LightKey, number>> = {
  british: { dawn: 52, forenoon: 125, approach: 125 },
  french: { dawn: 300, forenoon: 140, approach: 140 },
};
const BEARINGS: readonly [number, string][] = [
  [0, "ahead"],
  [45, "starboard bow"],
  [90, "starboard beam"],
  [135, "starboard quarter"],
  [180, "astern"],
  [225, "port quarter"],
  [270, "port beam"],
  [315, "port bow"],
];

/** The chart's eye at the fleets, low over the sea, looking east. */
const EYE = { lon: -6.43, lat: 36.125, km: 0.32 };
/** The hero view's eye: low, as scene 1's (50 m), astern of the British. */
const HERO_EYE = { lon: -6.43, lat: 36.125, km: 0.06 };

function param(q: URLSearchParams, name: string): number | null {
  const v = q.get(name);
  if (v === null || v === "") return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

function truckOf(t: LookType): number {
  return Math.max(...t.spec.rig.masts.map((m) => m.truckY));
}

interface Placed {
  view: ShipView;
  /** Waterline amidships, CSS px. */
  x: number;
  y: number;
  /** Canvas px a metre. */
  pxPerM: number;
  label?: string;
  colour?: number;
}

export function FleetLab() {
  const hostRef = useRef<HTMLDivElement>(null);
  const overlayRef = useRef<HTMLCanvasElement>(null);
  const [setup, setSetup] = useState<{
    view: View;
    which: Which;
    light: LightKey;
    panel: boolean;
    pxPerM: number;
  } | null>(null);

  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const view = (q.get("view") as View) || "sheet";
    const which: Which = q.get("type") === "french" ? "french" : "british";
    const light = (q.get("light") as LightKey) || "dawn";
    const panel = q.get("panel") !== "off";
    const pxPerM = param(q, "pxm") ?? 7.2;
    setSetup({ view, which, light, panel, pxPerM });
    const host = hostRef.current;
    const overlay = overlayRef.current;
    if (!host || !overlay) return;
    const controller = new AbortController();
    let cancelled = false;
    let dispose = () => {};

    const start = async () => {
      const engine = await import("@/components/chart");
      if (cancelled) return;
      const canvas = document.createElement("canvas");
      canvas.className = "absolute inset-0 block h-full w-full";
      host.prepend(canvas);
      const chart = await engine.Chart.create({
        canvas,
        quality: 0,
        signal: controller.signal,
        onFatal: (reason) => console.error(`chart: ${reason}`),
      });
      if (cancelled) {
        chart.dispose();
        return;
      }
      chart.resize(host.clientWidth, host.clientHeight);
      const lightId = light === "dawn" ? "dawn" : "campaign";
      // The chart looks where the drawing's eye looks in the views of one
      // bearing (so her lit side never stands before the rising sun); the
      // sheets of eight bearings keep the chart looking east, toward the
      // allied line and the sun.
      const oneBearing = view === "fly" || view === "sizes";
      const lookAz = oneBearing
        ? lookFor(
            HEADING[which][light],
            param(q, "bearing") ?? LIT_SIDE[which][light],
          )
        : view === "against"
          ? 96
          : 84;
      const dep = view === "against" ? 1.6 : view === "fly" ? 4 : 5.5;
      const E = view === "against" ? HERO_EYE : EYE;
      const eye = new Vector3(worldX(E.lon), worldY(E.lat), E.km);
      const dist = E.km / Math.tan((dep * Math.PI) / 180);
      const target = new Vector3(
        eye.x + Math.sin((lookAz * Math.PI) / 180) * dist,
        eye.y + Math.cos((lookAz * Math.PI) / 180) * dist,
        0,
      );
      const draw = (time: number) => {
        chart.setView(eye, target, 40);
        chart.setLight(lightId, lightId, 0);
        chart.frame(time);
      };
      draw(0);
      await chart.warm();
      if (cancelled) return;
      gsap.ticker.add(draw);
      dispose = () => {
        gsap.ticker.remove(draw);
        chart.dispose();
      };
      // Let the detail tiles come in before the ships are laid.
      await new Promise((r) => setTimeout(r, 400));
      if (cancelled) return;
      chart.camera.updateMatrixWorld();
      paintOverlay(overlay, host, {
        view,
        which,
        light,
        q,
        project: (lon, lat, upM) => {
          const v = new Vector3(
            worldX(lon),
            worldY(lat),
            (upM / 1000) * (1 / Math.cos((lat * Math.PI) / 180)),
          ).project(chart.camera);
          return [
            ((v.x + 1) / 2) * host.clientWidth,
            ((1 - v.y) / 2) * host.clientHeight,
          ];
        },
        eye: view === "against" ? HERO_EYE : EYE,
        pxPerM,
      });
      window.__fleetLab = { ready: true };
    };
    start();
    return () => {
      cancelled = true;
      controller.abort();
      dispose();
      window.__fleetLab = undefined;
    };
  }, []);

  const compare = setup?.view === "compare";
  const k = setup?.pxPerM ?? 7.2;
  const victory = buildShip(VICTORY_1805).viewBox;
  return (
    <main data-lab className="fixed inset-0 overflow-hidden bg-deep-sea">
      <div ref={hostRef} className="absolute inset-0">
        <canvas ref={overlayRef} className="absolute inset-0 h-full w-full" />
      </div>
      {compare && (
        <>
          {/* Scene 1's Victory, the same component scene 1 draws, at the same scale. */}
          <div
            className="absolute"
            style={{
              left: 40,
              top: 34,
              width: (victory.width * k) / 1.5,
            }}
          >
            <ShipOfTheLine
              spec={VICTORY_1805}
              lighting="dawn"
              cutAtWaterline
              showBowWave={false}
              flying={["vice-admiral"]}
            />
          </div>
          <div className="absolute" style={{ left: 760, top: 150 }}>
            <Craft
              spec={CRAFT_SPECS.chaloupe}
              variant="hero"
              lighting="evening"
              pxPerMetre={k / 1.5}
            />
          </div>
        </>
      )}
      {setup?.panel && <Caption setup={setup} />}
    </main>
  );
}

function Caption({
  setup,
}: {
  setup: { view: View; which: Which; light: LightKey };
}) {
  const what: Record<View, string> = {
    sheet: "eight bearings at the pass size (120 px)",
    fly: "the fly-to: 40 % of the frame, on her lit side",
    sizes: "the pass: 40, 60, 90 and 120 px",
    against: "against the dawn sun: the allied line from astern of the British",
    compare:
      "one scale: scene 1's Victory, Boulogne's chaloupe, scene 3's two types",
    engraving: "the print before its colour, and as the colour comes in",
  };
  const hour: Record<LightKey, string> = {
    dawn: "dawn, the sun held 4.1° up at 102.5°",
    forenoon: "about 11.00, the sun 41° up at 160°",
    approach: "11.30–11.40, the British colours hoisted",
  };
  const name =
    setup.view === "against" || setup.view === "compare"
      ? "both types"
      : setup.which === "british"
        ? BRITISH_THREE_DECKER.label
        : FRENCH_74.label;
  return (
    <div className="pointer-events-none absolute top-3 left-4 font-serif text-[13px] text-[#f3ead8]/85 leading-snug">
      <div>{name}</div>
      <div>
        {what[setup.view]}; {hour[setup.light]}
      </div>
    </div>
  );
}

interface PaintSetup {
  view: View;
  which: Which;
  light: LightKey;
  q: URLSearchParams;
  /** CSS px of a point on the chart (metres above the sea). */
  project: (lon: number, lat: number, upM: number) => [number, number];
  eye: { lon: number; lat: number; km: number };
  pxPerM: number;
}

function placements(
  s: PaintSetup,
  w: number,
  h: number,
  dpr: number,
): Placed[] {
  const { view, which, light, q } = s;
  const type = TYPE[which];
  const moment = MOMENT[which][light];
  const lit = LIGHT[light];
  const heading = HEADING[which][light];
  const dep = param(q, "dep") ?? 9;
  const truck = truckOf(type);
  const sv = (bearing: number, depression = dep): ShipView => ({
    type,
    moment,
    light: lit,
    heading,
    look: lookFor(heading, bearing),
    depression,
  });
  const out: Placed[] = [];
  if (view === "sheet" || view === "engraving") {
    const tall = 120;
    BEARINGS.forEach(([b, name], i) => {
      const col = i % 4;
      const row = Math.floor(i / 4);
      out.push({
        view: sv(b),
        x: w * (0.125 + col * 0.25),
        y: h * (0.5 + row * 0.38),
        pxPerM: (tall * dpr) / truck,
        label: `${name} (${b}°)`,
        colour:
          view === "engraving" ? [0, 0.35, 0.7, 1, 0, 0.35, 0.7, 1][i] : 1,
      });
    });
  } else if (view === "fly") {
    const b = param(q, "bearing") ?? LIT_SIDE[which][light];
    out.push({
      view: sv(b, param(q, "dep") ?? 7),
      x: w * 0.5,
      y: h * 0.86,
      pxPerM: (0.4 * h * dpr) / truck,
    });
  } else if (view === "sizes") {
    const b = param(q, "bearing") ?? LIT_SIDE[which][light];
    [40, 60, 90, 120].forEach((tall, i) => {
      out.push({
        view: sv(b),
        x: w * (0.14 + i * 0.24),
        y: h * 0.72,
        pxPerM: (tall * dpr) / truck,
        label: `${tall} px`,
      });
    });
  } else if (view === "against") {
    // The allied line heading south against the dawn sun, seen from astern
    // of the British; a British three-decker from her port quarter nearer.
    const { eye } = s;
    const at = (bearing: number, km: number) => ({
      lon:
        eye.lon +
        (Math.sin((bearing * Math.PI) / 180) * km) /
          (111.32 * Math.cos((eye.lat * Math.PI) / 180)),
      lat: eye.lat + (Math.cos((bearing * Math.PI) / 180) * km) / 111.32,
    });
    const ships: {
      type: LookType;
      moment: Moment;
      heading: number;
      bearing: number;
      km: number;
    }[] = [
      {
        type: FRENCH_74,
        moment: FRENCH_DAWN,
        heading: 182,
        bearing: 93,
        km: 0.8,
      },
      {
        type: FRENCH_74,
        moment: FRENCH_DAWN,
        heading: 184,
        bearing: 100,
        km: 0.58,
      },
      {
        type: FRENCH_74,
        moment: FRENCH_DAWN,
        heading: 181,
        bearing: 108,
        km: 0.42,
      },
      {
        type: BRITISH_THREE_DECKER,
        moment: BRITISH_DAWN,
        heading: 47,
        bearing: 74,
        km: 0.3,
      },
    ];
    for (const sh of ships) {
      const p = at(sh.bearing, sh.km);
      const [x, y] = s.project(p.lon, p.lat, 0);
      const [, yTop] = s.project(p.lon, p.lat, 50);
      const pxPerM = ((y - yTop) / 50) * dpr;
      const look = sh.bearing;
      const depression = (Math.atan2(eye.km, sh.km) * 180) / Math.PI;
      out.push({
        view: {
          type: sh.type,
          moment: sh.moment,
          light: DAWN,
          heading: sh.heading,
          look,
          depression,
        },
        x,
        y,
        pxPerM,
      });
    }
    out.sort((a, b) => a.y - b.y);
  } else if (view === "compare") {
    const k = s.pxPerM;
    // Each on her lit side, three-quarter, as the fly-to shows her.
    for (const [t, m, x, heading, bearing] of [
      [BRITISH_THREE_DECKER, BRITISH_DAWN, 0.27, 47, 52],
      [FRENCH_74, FRENCH_DAWN, 0.74, 182, 300],
    ] as const) {
      out.push({
        view: {
          type: t,
          moment: m,
          light: DAWN,
          heading,
          look: lookFor(heading, bearing),
          depression: 4,
        },
        x: w * x,
        y: h * 0.93,
        pxPerM: k,
        label: t.label,
      });
    }
  }
  return out;
}

function paintOverlay(
  canvas: HTMLCanvasElement,
  host: HTMLElement,
  s: PaintSetup,
): void {
  const dpr = window.devicePixelRatio || 1;
  const w = host.clientWidth;
  const h = host.clientHeight;
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const placed = placements(s, w, h, dpr);
  const ms: number[] = [];
  for (const p of placed) {
    const t0 = performance.now();
    const c = p.colour ?? 1;
    drawShip(ctx, p.view, [p.x * dpr, p.y * dpr], p.pxPerM, {
      hull: c,
      sails: c,
      flags: c,
    });
    ms.push(performance.now() - t0);
    if (p.label && s.q.get("panel") !== "off") {
      ctx.font = `${12 * dpr}px Georgia, serif`;
      ctx.fillStyle = "rgba(243,234,216,0.85)";
      ctx.textAlign = "center";
      ctx.fillText(p.label, p.x * dpr, (p.y + 22) * dpr);
    }
  }
  window.__fleetTimes = ms;
}

declare global {
  interface Window {
    /** The fleet lab, for the screenshot script. */
    __fleetLab?: { ready: boolean };
    __fleetTimes?: number[];
  }
}
