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
import {
  CATALOG,
  type Entry,
  entryOf,
  HEADING,
  LIT_SIDE,
  sheetType,
  shipLook,
} from "@/scenes/03-fleets/look/catalog";
import {
  anchorOf,
  drawShip,
  extentOf,
  type ShipView,
} from "@/scenes/03-fleets/look/draw";
import {
  BRITISH_DAWN,
  BRITISH_THREE_DECKER,
} from "@/scenes/03-fleets/look/fleet";
import { FRENCH_74, FRENCH_DAWN } from "@/scenes/03-fleets/look/french";
import { DAWN, FORENOON, type Light } from "@/scenes/03-fleets/look/light";
import { lookFor, projector, viewOf } from "@/scenes/03-fleets/look/math";
import {
  inPaint,
  PAINT_LABEL,
  type PaintKind,
} from "@/scenes/03-fleets/look/paints";
import { ROSTER } from "@/scenes/03-fleets/look/roster";
import type { LookType, Moment } from "@/scenes/03-fleets/look/types";
import { SHIPS } from "@/scenes/03-fleets/ships.data";

/**
 * Dev page for scene 3's ships (A2): the drawings by type, heading, light
 * and size, laid over the chart's own sea at Trafalgar (the chart engine,
 * as scene 2 draws it, with no other layer). The drawings are painted once
 * on a canvas over the chart; the chart draws on the shared ticker.
 *
 * Query: `?view=` sheet (the eight bearings at the pass size), fly (one
 * drawing at 40 % of the frame, on her lit side), sizes (40 to 120 px),
 * against (the hero view's line against the dawn sun, placed on the chart
 * in its perspective), compare (part 1's two types beside scene 1's
 * Victory and Boulogne's chaloupe at one scale), lineup (every type of
 * ship of the line at one scale beside scene 1's Victory), paints (one
 * type in the paints her ships wore, side by side), line (a column or the
 * allied line ship by ship, each in her roster's drawing and paint,
 * named; `?fleet=` allied | weather | lee, each drawn the same height,
 * or british | combined, a whole fleet with its frigates and small craft
 * at one scale), engraving (the print
 * before its colour); `?type=` a catalogue id (`look/catalog.ts`;
 * "british" and "french" name part 1's two); `?paint=` one of the paint
 * kinds (`look/paints.ts`), or for `paints` a comma list; `?light=` dawn |
 * forenoon | approach (11.30–11.40, the British colours up); `?bearing=`
 * the eye's bearing from her head (degrees); `?dep=` how far down the eye
 * looks; `?pxm=` canvas px a metre for compare and lineup; `?panel=off`
 * hides the labels.
 */

type View =
  | "sheet"
  | "fly"
  | "sizes"
  | "against"
  | "compare"
  | "lineup"
  | "paints"
  | "line"
  | "engraving"
  | "heads"
  | "ships";
type LightKey = "dawn" | "forenoon" | "approach";

const LIGHT: Record<LightKey, Light> = {
  dawn: DAWN,
  forenoon: FORENOON,
  approach: FORENOON,
};
const hourOf = (l: LightKey) => (l === "approach" ? "forenoon" : l);
const headingOf = (e: Entry, l: LightKey) => HEADING[e.side][hourOf(l)];
const litSideOf = (e: Entry, l: LightKey) => LIT_SIDE[e.side][hourOf(l)];
/** The type as the query names her, in the paint it names. */
function typeOf(e: Entry, paint: string | null): LookType {
  return paint && paint in PAINT_LABEL
    ? inPaint(e.type, paint as PaintKind)
    : sheetType(e);
}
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
  /** Clip the drawing to its cell (CSS px) and letter the label at its foot. */
  cell?: readonly [number, number, number, number];
}

export function FleetLab() {
  const hostRef = useRef<HTMLDivElement>(null);
  const overlayRef = useRef<HTMLCanvasElement>(null);
  const [setup, setSetup] = useState<{
    view: View;
    entry: Entry;
    paint: string | null;
    light: LightKey;
    panel: boolean;
    pxPerM: number;
  } | null>(null);

  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const view = (q.get("view") as View) || "sheet";
    const entry = entryOf(q.get("type"));
    const paint = view === "paints" ? null : q.get("paint");
    const light = (q.get("light") as LightKey) || "dawn";
    const panel = q.get("panel") !== "off";
    const pxPerM = param(q, "pxm") ?? (view === "lineup" ? 3.3 : 7.2);
    setSetup({ view, entry, paint, light, panel, pxPerM });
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
      const oneBearing =
        view === "fly" || view === "sizes" || view === "paints";
      const lookAz = oneBearing
        ? lookFor(
            headingOf(entry, light),
            param(q, "bearing") ?? litSideOf(entry, light),
          )
        : view === "against"
          ? 96
          : 84;
      // The sheets of many ships look down on the sea, so that none of
      // them stands against the sky.
      const dep =
        view === "against"
          ? 1.6
          : view === "fly"
            ? 4
            : view === "lineup" || view === "line"
              ? 26
              : 5.5;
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
        entry,
        paint,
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
  const lineup = setup?.view === "lineup";
  const k = setup?.pxPerM ?? 7.2;
  const victory = buildShip(VICTORY_1805).viewBox;
  const cell = lineupCell(CATALOG.length + 1, 1280, 720);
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
      {lineup && (
        // Scene 1's Victory in the lineup's first cell, at its scale.
        <div
          className="absolute"
          style={{
            // Her waterline amidships on the cell's anchor, as the
            // drawings are anchored (the viewBox is in metres, y down).
            left:
              cell.x(0) -
              ((VICTORY_1805.hull.waterlineLength / 2 - victory.x) * k) / 1.5,
            top: cell.y(0) + (victory.y * k) / 1.5,
            width: (victory.width * k) / 1.5,
            // Cut at her waterline, as the drawings are.
            height: (-victory.y * k) / 1.5,
            overflow: "hidden",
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
      )}
      {setup?.panel && <Caption setup={setup} />}
    </main>
  );
}

/** The types with no cards (the frigates and small craft). */
const NO_CARD = new Set([
  "british-frigate",
  "french-frigate",
  "british-schooner",
  "british-cutter",
  "french-brig",
]);

function Caption({
  setup,
}: {
  setup: { view: View; entry: Entry; paint: string | null; light: LightKey };
}) {
  // The frigates and small craft have no cards, so no fly-to in the scene.
  const noCard = NO_CARD.has(setup.entry.id);
  const what: Record<View, string> = {
    sheet: "eight bearings at the pass size (120 px)",
    fly: noCard
      ? "a close look at the fly-to's scale, on her lit side (no card, so no fly-to in the scene)"
      : "the fly-to: 40 % of the frame, on her lit side",
    sizes: "the pass: 40, 60, 90 and 120 px",
    against: "against the dawn sun: the allied line from astern of the British",
    compare:
      "one scale: scene 1's Victory, Boulogne's chaloupe, scene 3's two types",
    lineup:
      "one scale: scene 1's Victory (first) and every type, the ships of the line, the frigates and the small craft, each on her lit side",
    paints: "the paints her ships wore, side by side",
    line: "ship by ship in the roster's drawings and paints, in their order",
    engraving: "the print before its colour, and as the colour comes in",
    heads: "the figureheads close, each type on her lit side",
    ships:
      "the ships named, each in her own drawing and paint, on her lit side",
  };
  const hour: Record<LightKey, string> = {
    dawn: "dawn, the sun held 4.1° up at 102.5°",
    forenoon: "about 11.00, the sun 41° up at 160°",
    approach: "11.30–11.40, the British colours hoisted",
  };
  const name =
    setup.view === "against" ||
    setup.view === "compare" ||
    setup.view === "lineup" ||
    setup.view === "heads"
      ? "the types"
      : setup.view === "line"
        ? "the fleets as painted"
        : setup.view === "ships"
          ? "the ships named"
          : typeOf(setup.entry, setup.paint).label;
  return (
    <div className="pointer-events-none absolute top-3 left-4 font-serif text-[13px] text-[#f3ead8]/85 leading-snug">
      <div>{name}</div>
      <div>
        {what[setup.view]}; {hour[setup.light]}
      </div>
    </div>
  );
}

/** The lineup's grid: four columns (five past twelve cells), the waterline low in each cell (CSS px). */
function lineupCell(n: number, w: number, h: number) {
  const cols = n > 12 ? 5 : 4;
  const rows = Math.ceil(n / cols);
  const top = 70;
  const rowH = (h - top) / rows;
  return {
    x: (i: number) => (w * ((i % cols) + 0.5)) / cols,
    y: (i: number) => top + rowH * (Math.floor(i / cols) + 0.82),
  };
}

interface PaintSetup {
  view: View;
  entry: Entry;
  paint: string | null;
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
  const { view, entry, paint, light, q } = s;
  const type = typeOf(entry, paint);
  const moment = entry.moments[light];
  const lit = LIGHT[light];
  const heading = headingOf(entry, light);
  const dep = param(q, "dep") ?? 9;
  const truck = truckOf(type);
  const sv = (
    bearing: number,
    depression = dep,
    t: LookType = type,
  ): ShipView => ({
    type: t,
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
    const b = param(q, "bearing") ?? litSideOf(entry, light);
    out.push({
      view: sv(b, param(q, "dep") ?? 7),
      x: w * 0.5,
      y: h * 0.86,
      pxPerM: (0.4 * h * dpr) / truck,
    });
  } else if (view === "paints") {
    const b = param(q, "bearing") ?? litSideOf(entry, light);
    const listed = (q.get("paint") ?? "")
      .split(",")
      .filter((k) => k in PAINT_LABEL) as PaintKind[];
    const kinds = listed.length ? listed : (entry.paints ?? []);
    const n = Math.max(1, kinds.length);
    const tall = n > 2 ? 0.3 : 0.4;
    kinds.forEach((kind, i) => {
      out.push({
        view: sv(b, param(q, "dep") ?? 7, inPaint(entry.type, kind)),
        x: w * ((i + 0.5) / n),
        y: h * 0.86,
        pxPerM: (tall * h * dpr) / truck,
        label: PAINT_LABEL[kind],
      });
    });
  } else if (view === "lineup") {
    const cell = lineupCell(CATALOG.length + 1, w, h);
    CATALOG.forEach((e, i) => {
      const hd = headingOf(e, light);
      // Near broadside on her lit side: the British from the starboard
      // bow, the allies from the port bow (their bows face each other).
      const bearing = param(q, "bearing") ?? (e.side === "british" ? 72 : 288);
      out.push({
        view: {
          type: sheetType(e),
          moment: e.moments[light],
          light: lit,
          heading: hd,
          look: lookFor(hd, bearing),
          depression: 3,
        },
        x: cell.x(i + 1),
        y: cell.y(i + 1),
        pxPerM: s.pxPerM,
        // The type's name alone: the paint's would crowd the row.
        label: e.type.label.split(",")[0],
      });
    });
  } else if (
    view === "line" &&
    (q.get("fleet") === "british" || q.get("fleet") === "combined")
  ) {
    // A whole fleet at one scale, ship by ship: the line (or both columns)
    // in its order, then the frigates and small craft.
    const british = q.get("fleet") === "british";
    const inLine = (f: string) =>
      british
        ? f === "weather column" || f === "lee column"
        : f === "allied line";
    const order = (f: string) =>
      f === "weather column" || f === "allied line"
        ? 0
        : f === "lee column"
          ? 1
          : 2;
    const ships = SHIPS.filter(
      (x) =>
        inLine(x.station.formation) ||
        x.station.formation ===
          (british ? "with the British fleet" : "with the combined fleet"),
    ).sort(
      (a, b) =>
        order(a.station.formation) - order(b.station.formation) ||
        (a.station.place ?? 0) - (b.station.place ?? 0) ||
        a.name.localeCompare(b.name),
    );
    const cols = british ? 11 : 10;
    const rows = Math.ceil(ships.length / cols);
    const cellW = w / cols;
    // One scale: the longest hull with her bowsprit and boom inside a cell.
    const pxPerM = param(q, "pxm") ?? (cellW * dpr * 0.9) / 82;
    ships.forEach((ship, i) => {
      const lk = shipLook(ship.id);
      if (!lk) return;
      const hd = HEADING[lk.side][hourOf(light)];
      const bearing =
        param(q, "bearing") ??
        (LIT_SIDE[lk.side][hourOf(light)] > 180 ? 278 : 82);
      const where =
        ship.station.place !== null
          ? `${ship.station.formation === "lee column" ? "L" : ""}${ship.station.place}. `
          : "";
      const view: ShipView = {
        type: lk.type,
        moment: lk.moments[light],
        light: lit,
        heading: hd,
        look: lookFor(hd, bearing),
        depression: 3,
      };
      // Her drawing's extent (bowsprit to boom) centred in the cell.
      const ext = extentOf(view, pxPerM);
      out.push({
        view,
        x: cellW * ((i % cols) + 0.5) - (ext.left + ext.right) / 2 / dpr,
        y: 66 + ((h - 76) / rows) * (Math.floor(i / cols) + 0.8),
        pxPerM,
        label: `${where}${ship.name}`,
      });
    });
  } else if (view === "line") {
    const fleet = q.get("fleet") ?? "allied";
    const formation =
      fleet === "weather"
        ? "weather column"
        : fleet === "lee"
          ? "lee column"
          : "allied line";
    const ships = SHIPS.filter((x) => x.station.formation === formation).sort(
      (a, b) => (a.station.place ?? 0) - (b.station.place ?? 0),
    );
    const cols = ships.length > 15 ? 11 : 6;
    const rows = Math.ceil(ships.length / cols);
    const tall = param(q, "tall") ?? (rows > 2 ? 64 : 92);
    ships.forEach((ship, i) => {
      const lk = shipLook(ship.id);
      if (!lk) return;
      const hd = HEADING[lk.side][hourOf(light)];
      // Broadside on her lit side.
      const bearing =
        param(q, "bearing") ??
        (LIT_SIDE[lk.side][hourOf(light)] > 180 ? 278 : 82);
      const t = truckOf(lk.type);
      out.push({
        view: {
          type: lk.type,
          moment: lk.moments[light],
          light: lit,
          heading: hd,
          look: lookFor(hd, bearing),
          depression: 3,
        },
        x: (w * ((i % cols) + 0.5)) / cols,
        y: 60 + ((h - 70) / rows) * (Math.floor(i / cols) + 0.8),
        pxPerM: (tall * dpr) / t,
        label: `${ship.station.place}. ${ship.name}`,
      });
    });
  } else if (view === "ships") {
    // Ships of the roster by id, side by side at the fly-to's scale.
    const ids = (q.get("ids") ?? "").split(",").filter(Boolean);
    const n = Math.max(1, ids.length);
    ids.forEach((id, i) => {
      const lk = shipLook(id);
      if (!lk) return;
      const hd = HEADING[lk.side][hourOf(light)];
      const t = truckOf(lk.type);
      out.push({
        view: {
          type: lk.type,
          moment: lk.moments[light],
          light: lit,
          heading: hd,
          look: lookFor(
            hd,
            param(q, "bearing") ?? LIT_SIDE[lk.side][hourOf(light)],
          ),
          depression: param(q, "dep") ?? 7,
        },
        x: w * ((i + 0.5) / n),
        y: h * 0.86,
        pxPerM: ((n > 2 ? 0.34 : 0.4) * h * dpr) / t,
        label: SHIPS.find((x) => x.id === id)?.name ?? id,
      });
    });
  } else if (view === "heads") {
    // Each type's head close (`?pxm=`, canvas px a metre; 30 by default),
    // the figurehead on the cell's middle, on her lit side.
    const ids = (q.get("types") ?? "").split(",").filter(Boolean);
    const entries = ids.length
      ? CATALOG.filter((e) => ids.includes(e.id))
      : CATALOG.filter((e) => e.type.figure?.kind !== "none");
    // The British three-decker twice: the Victory with her own figurehead
    // (the roster's), and the type's figure that her six sisters keep.
    const victoryFigure = ROSTER.victory?.figure;
    const list = entries.flatMap((e) => {
      const t = sheetType(e);
      if (e.id !== "british-three-decker" || !victoryFigure)
        return [{ e, t, label: e.type.label.split(",")[0] }];
      return [
        {
          e,
          t: { ...t, figure: victoryFigure },
          label: "The Victory (her arms and cupids)",
        },
        { e, t, label: "British three-decker (the other six)" },
      ];
    });
    const cols = Math.min(4, list.length);
    const rows = Math.ceil(list.length / cols);
    const cw = w / cols;
    const ch = (h - 40) / rows;
    const k = param(q, "pxm") ?? 30;
    list.forEach(({ e, t, label }, i) => {
      const hd = headingOf(e, light);
      const view: ShipView = {
        type: t,
        moment: e.moments[light],
        light: lit,
        heading: hd,
        look: lookFor(hd, param(q, "bearing") ?? litSideOf(e, light)),
        depression: dep * 0.75,
      };
      const spec = t.spec;
      const head = spec.details.head;
      const P = projector(
        viewOf(view.heading, view.look, view.depression),
        anchorOf(t),
        [0, 0],
        k,
      );
      const [hx, hy] = P.p([
        spec.hull.waterlineLength + spec.hull.stemOverhang + head.length * 0.6,
        (head.figureheadBase + head.figureheadTop) / 2,
        0,
      ]);
      const col = i % cols;
      const row = Math.floor(i / cols);
      const cx = cw * (col + 0.5);
      const cy = 40 + ch * (row + 0.5);
      out.push({
        view,
        x: cx - hx / dpr,
        y: cy - hy / dpr,
        pxPerM: k,
        label,
        cell: [cw * col + 2, 40 + ch * row + 2, cw - 4, ch - 4],
      });
    });
  } else if (view === "sizes") {
    const b = param(q, "bearing") ?? litSideOf(entry, light);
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
    // The roster's ships where their drawings exist, far to near: the
    // allied line "sans ordre" heading south, a British 74 and the Victory
    // nearer, bearing up (part 1's three French 74s if none of the others
    // is drawn yet).
    const placed: [string, number, number, number][] = [
      ["santa-ana", 182, 91, 1.0],
      ["santisima-trinidad", 183, 96.5, 0.88],
      ["bucentaure", 181, 101.5, 0.76],
      ["redoutable", 182, 106, 0.64],
      ["fougueux", 184, 110, 0.54],
      ["monarca", 181, 114, 0.46],
      ["mars", 47, 80, 0.34],
      ["victory", 47, 70, 0.3],
    ];
    const ships: {
      type: LookType;
      moment: Moment;
      heading: number;
      bearing: number;
      km: number;
    }[] = [];
    for (const [id, heading, bearing, km] of placed) {
      const lk = shipLook(id);
      if (lk)
        ships.push({
          type: lk.type,
          moment: lk.moments.dawn,
          heading,
          bearing,
          km,
        });
    }
    if (ships.filter((x) => x.heading > 90).length < 3)
      for (const [bearing, km] of [
        [93, 0.8],
        [100, 0.58],
        [108, 0.42],
      ])
        ships.push({
          type: FRENCH_74,
          moment: FRENCH_DAWN,
          heading: 182,
          bearing,
          km,
        });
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
    if (p.cell) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(
        p.cell[0] * dpr,
        p.cell[1] * dpr,
        p.cell[2] * dpr,
        p.cell[3] * dpr,
      );
      ctx.clip();
    }
    drawShip(ctx, p.view, [p.x * dpr, p.y * dpr], p.pxPerM, {
      hull: c,
      sails: c,
      flags: c,
    });
    if (p.cell) ctx.restore();
    ms.push(performance.now() - t0);
    if (p.label && s.q.get("panel") !== "off") {
      ctx.font = `${12 * dpr}px Georgia, serif`;
      ctx.fillStyle = "rgba(243,234,216,0.85)";
      ctx.textAlign = "center";
      const [lx, ly] = p.cell
        ? [p.cell[0] + p.cell[2] / 2, p.cell[1] + p.cell[3] - 10]
        : [p.x, p.y + 22];
      ctx.fillText(p.label, lx * dpr, ly * dpr);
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
