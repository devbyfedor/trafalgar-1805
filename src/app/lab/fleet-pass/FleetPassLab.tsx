"use client";

import { useRef } from "react";
import { Vector3 } from "three";
import type { ChartStats } from "@/components/chart";
import { type BenchResult, benchFrames } from "@/components/chart/engine/bench";
import { DebugOverlay } from "@/components/experience/DebugOverlay";
import { SmoothScroll } from "@/components/providers/SmoothScroll";
import { registerChartReadout, reportProgress } from "@/lib/debug";
import { gsap, ScrollTrigger, useGSAP } from "@/lib/gsap";
import { isDebug } from "@/lib/media";
import { GLYPH_TYPES } from "@/scenes/02-road/fleets";
import { GAZETTEER } from "@/scenes/02-road/gazetteer";
import { shipLook } from "@/scenes/03-fleets/look/catalog";
import type { EngravedSea } from "@/scenes/03-fleets/sea/EngravedSea";
import type {
  ShipSprites,
  SpriteStats,
} from "@/scenes/03-fleets/sprites/ShipSprites";
import { type MorningView, morningClock, morningFlight } from "./morning";
import {
  flyView,
  PASS_FLIGHT,
  PASS_LENGTH,
  passFleet,
  passGroups,
} from "./pass";

/**
 * A3 part 1's test flight (`pass.ts`): scene 2's chart at the dawn of 21
 * October with all 73 vessels at their dawn places, scene 2's glyphs laid
 * out as the scene lays them, and scene 3's drawings coming in over them as
 * the camera comes down (`src/scenes/03-fleets/sprites/`). Scrolled as the
 * site scrolls (Lenis on the shared ticker, a pinned and scrubbed
 * timeline). `?quality=` pins a level (0 the top), `?p=` jumps, `?debug`
 * shows the readouts, `?workers=` (2), `?layers=` (the atlas's layers, 6),
 * `?upload=` (ms a frame, 3), `?nosprites` leaves the drawings out, `?rest`
 * shows the drawings and the sea at rest (each frame by its view alone,
 * for frames and checks), `?nosea` leaves the engraved sea out, `?state=
 * forenoon` shows the ships and the chart in the light of about 11.00.
 * `?morning=top` and `?morning=low` (A3 part 3): the scroll is the story's
 * clock from 6.00 to 11.40, the ships on their paths, a test camera from
 * above or low and at a slant (`morning.ts`). From above every ship also
 * has a plan mark, a small wedge at her true place on her heading (light
 * for the British, dark for the combined fleet, the six leaders larger):
 * the chart's glyphs are many times a ship's size from there, and its rule
 * "the smaller yields" hides most of a close column. `&noplan` leaves the
 * marks out.
 * `window.__pass` gives the measurement scripts their hooks.
 */

const LATITUDE = 36.15;
/** A point among the fleets (world km are reckoned from it by the sea's strokes): 6°21′ W, 36°08′ N. */
const SEA_ORIGIN: readonly [number, number] = [-6.35, 36.13];

function numberParam(query: URLSearchParams, name: string): number | null {
  const raw = query.get(name);
  if (raw === null || raw === "") return null;
  const value = Number(raw);
  return Number.isFinite(value) ? value : null;
}

/** Ease in and out (power2.inOut). */
const ease = (t: number): number =>
  t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;

/** Per ship and frame in a recording: see `record`. */
const REC_SHIP = 11;
/** A frame's own numbers in a recording: its time, the scroll's place, the layer's and the uploads' ms, the drawings asked for and not yet begun, and those with the workers. */
const REC_HEAD = 6;
/**
 * The check by pixels (`__pass.pixels`): a ship's box about her drawing's
 * middle, in her drawn truck's heights (0.36 wide, from 0.05 to 0.85 above
 * her waterline: her hull, masts and sails, whatever her bearing), and the
 * least difference of a colour's channel that counts as a pixel changed.
 */
const PIXEL_BOX = { half: 0.18, foot: 0.05, top: 0.85 };
const PIXEL_STEP = 3;

export function FleetPassLab() {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const sectionRef = useRef<HTMLElement>(null);
  const hostRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const wrapper = wrapperRef.current;
      const section = sectionRef.current;
      const host = hostRef.current;
      if (!wrapper || !section || !host) return;
      const query = new URLSearchParams(window.location.search);
      const jumpTo = numberParam(query, "p");
      const quality = numberParam(query, "quality") ?? undefined;
      const withSprites = !query.has("nosprites");
      const withSea = !query.has("nosea");
      const hour = query.get("state") === "forenoon" ? "forenoon" : "dawn";
      const morningParam = query.get("morning");
      const morning: MorningView | null =
        morningParam === "top" || morningParam === "low" ? morningParam : null;

      const state = { p: 0 };
      const tl = gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: {
          id: "fleet-pass",
          trigger: section,
          start: "top top",
          end: () => `+=${window.innerHeight * PASS_LENGTH}`,
          pin: true,
          pinSpacing: true,
          anticipatePin: 1,
          scrub: 0.6,
          invalidateOnRefresh: true,
          markers: isDebug(),
          onUpdate: (self) => reportProgress("scroll", self.progress),
        },
      });
      tl.fromTo(state, { p: 0 }, { p: 1, duration: 1 }, 0);

      let inView = false;
      ScrollTrigger.create({
        trigger: wrapper,
        start: "top bottom",
        end: "bottom top",
        onToggle: (self) => {
          inView = self.isActive;
        },
        onRefresh: (self) => {
          inView = self.isActive;
        },
      });

      const canvas = document.createElement("canvas");
      canvas.className = "absolute inset-0 block h-full w-full";
      host.append(canvas);
      // The plan marks' own canvas, over the chart (the morning from above).
      const planCanvas =
        morning === "top" && !query.has("noplan")
          ? document.createElement("canvas")
          : null;
      if (planCanvas) {
        planCanvas.className =
          "pointer-events-none absolute inset-0 block h-full w-full";
        host.append(planCanvas);
      }
      const controller = new AbortController();
      let cancelled = false;
      let dispose = () => {};

      const start = async () => {
        const engine = await import("@/components/chart");
        const { ShipSprites } = await import(
          "@/scenes/03-fleets/sprites/ShipSprites"
        );
        const { EngravedSea } = await import(
          "@/scenes/03-fleets/sea/EngravedSea"
        );
        const { worldX, worldY } = await import(
          "@/components/chart/geo/mercator"
        );
        const { Movements, morningState } = await import(
          "@/scenes/03-fleets/movements"
        );
        if (cancelled) return;
        const chart = await engine.Chart.create({
          canvas,
          quality,
          signal: controller.signal,
          onFatal: (reason) => console.error(`chart: ${reason}`),
        });
        if (cancelled) {
          chart.dispose();
          return;
        }
        const resize = () => chart.resize(host.clientWidth, host.clientHeight);
        const observer = new ResizeObserver(resize);
        let render: ((time: number) => void) | null = null;
        let unregister = () => {};
        let disposeAtlas = () => {};
        let sprites: ShipSprites | null = null;
        let sea: EngravedSea | null = null;
        const onVisibility = () => chart.pause();
        dispose = () => {
          if (render) gsap.ticker.remove(render);
          document.removeEventListener("visibilitychange", onVisibility);
          observer.disconnect();
          unregister();
          chart.dispose();
          sprites?.dispose();
          disposeAtlas();
          window.__pass = undefined;
        };

        const fleet = passFleet();
        const atlas = await engine.buildGlyphAtlas(GLYPH_TYPES);
        if (cancelled) {
          atlas.texture.dispose();
          return;
        }
        disposeAtlas = () => atlas.texture.dispose();
        const glyphs = new engine.Glyphs(atlas, fleet.marks);
        const coast = await chart.field.readBack();
        if (cancelled) return;
        chart.add(new engine.GlyphLayout(coast, passGroups(fleet, glyphs)));
        // The drawings' layer after the layout and before the glyphs: it
        // reads where each glyph is laid and fades it under her drawing.
        if (withSprites) {
          sprites = new ShipSprites(chart.renderer, {
            state: hour,
            latitude: LATITUDE,
            workers: numberParam(query, "workers") ?? 2,
            layers: numberParam(query, "layers") ?? 6,
            uploadMs: numberParam(query, "upload") ?? 3,
          });
          // `?rest`: every frame by its view alone (`ShipSprites.resting`).
          sprites.resting = query.has("rest");
          sprites.setShips(fleet.sprites);
          sprites.linkGlyphs(
            glyphs,
            Int32Array.from(fleet.ids, (_, i) => i),
            fleet.types,
          );
          chart.add(sprites, sprites.mesh);
          chart.addGpuBytes(sprites.atlas.bytes);
        }
        // The engraved sea after the drawings' layer: the water at a hull
        // shows as far as her drawing does this frame.
        if (withSea) {
          sea = new EngravedSea(chart.field, {
            origin: [worldX(SEA_ORIGIN[0]), worldY(SEA_ORIGIN[1])],
            latitude: LATITUDE,
          });
          sea.resting = query.has("rest");
          sea.setShips(
            fleet.sprites.map((sh, i) => {
              const look = shipLook(sh.id);
              return {
                x: sh.x,
                y: sh.y,
                heading: sh.heading,
                length: (look?.type.spec.hull.waterlineLength ?? 52) * sh.scale,
                beam: (look?.type.form.beam ?? 14) * sh.scale,
                // The British made two and a half to three knots all
                // morning; the allied line lay almost still (history
                // notes, "Speeds through the morning").
                way: fleet.ships[i].side === "british" ? 1 : 0,
              };
            }),
            sprites,
          );
          chart.add(sea, sea.surface, sea.hulls);
        }
        chart.add(glyphs, glyphs.wakes, glyphs.ships);
        chart.addGpuBytes(atlas.gpuBytes);
        const lettering = new engine.Lettering(chart.field, GAZETTEER);
        chart.add(lettering, lettering.batch, lettering.marks.mesh);
        await lettering.ready;
        if (cancelled) return;
        // The morning's paths, and the test camera that follows them.
        const moves = morning ? new Movements() : null;
        const places = moves?.places() ?? null;
        // Each ship's own minute for a change of sails (0 to 1, the same every load).
        const spread = fleet.ids.map((_, i) => {
          const x = Math.sin((i + 1) * 12.9898) * 43758.5453;
          return x - Math.floor(x);
        });
        let clockShown = Number.NaN;
        const rig = new engine.CameraRig(
          morning && moves ? morningFlight(morning, moves) : PASS_FLIGHT,
        );
        await chart.planDetail(rig, controller.signal);
        if (cancelled) return;

        // The fly-to: a glide of about a second to a ship and back.
        const fly = {
          active: false,
          i: -1,
          t0: 0,
          dur: 1,
          back: false,
          fromEye: new Vector3(),
          fromTarget: new Vector3(),
          toEye: new Vector3(),
          toTarget: new Vector3(),
          readyAt: -1,
          shownAt: -1,
          readyAtStart: false,
          key: -1,
          done: null as null | ((r: FlyResult) => void),
        };
        const eye = new Vector3();
        const target = new Vector3();
        // A view of the lab's own (`__pass.lookAt`), until the next jump.
        const free = { on: false, eye: new Vector3(), target: new Vector3() };
        const aheadEye = new Vector3();
        const aheadTarget = new Vector3();
        let lastP = 0;
        let primeMs = 0;
        let dir = 1;
        let frameNo = 0;
        // A recording of every ship, frame by frame (`record`).
        let rec: Float32Array | null = null;
        let recFrames = 0;
        let recMax = 0;
        const n = fleet.ids.length;
        const recStride = REC_HEAD + n * REC_SHIP;

        // A ship moved: her drawing, her glyph and her water together.
        const moveShip = (i: number, x: number, y: number, heading: number) => {
          sprites?.place(i, x, y, heading);
          if (!sprites) {
            fleet.sprites[i].x = x;
            fleet.sprites[i].y = y;
            fleet.sprites[i].heading = heading;
          }
          // (The glyphs' headings are in radians: session 56 found the lab
          // had given them degrees, so a far ship's glyph faced by chance.)
          glyphs.place(i, x, y, (heading * Math.PI) / 180);
          sea?.place(i, x, y, heading);
        };
        // The plan marks: each ship a wedge at her own place on screen
        // (the drawings' layer's, device px of the chart's buffer), turned
        // to her heading (north is up in the view from above).
        const LEADERS = new Set([
          "victory",
          "royal-sovereign",
          "bucentaure",
          "santa-ana",
          "principe-de-asturias",
          "santisima-trinidad",
        ]);
        const drawPlan = (cv: HTMLCanvasElement, layer: ShipSprites) => {
          const dpr = window.devicePixelRatio || 1;
          const w = Math.round(host.clientWidth * dpr);
          const h = Math.round(host.clientHeight * dpr);
          if (cv.width !== w || cv.height !== h) {
            cv.width = w;
            cv.height = h;
          }
          const ctx = cv.getContext("2d");
          if (!ctx) return;
          const gl = chart.renderer.getContext();
          const kx = w / gl.drawingBufferWidth;
          const ky = h / gl.drawingBufferHeight;
          ctx.setTransform(1, 0, 0, 1, 0, 0);
          ctx.clearRect(0, 0, w, h);
          ctx.lineWidth = dpr;
          ctx.lineJoin = "round";
          for (let i = 0; i < n; i++) {
            if (!layer.inFrame[i]) continue;
            const british = fleet.ships[i].side === "british";
            const line = fleet.ships[i].group !== "frigates";
            const l = (LEADERS.has(fleet.ids[i]) ? 9 : line ? 6.5 : 4.5) * dpr;
            const a = (fleet.sprites[i].heading * Math.PI) / 180;
            ctx.setTransform(
              Math.cos(a),
              Math.sin(a),
              -Math.sin(a),
              Math.cos(a),
              layer.ownX[i] * kx,
              layer.ownY[i] * ky,
            );
            ctx.beginPath();
            ctx.moveTo(0, -l);
            ctx.lineTo(l * 0.42, l * 0.7);
            ctx.lineTo(0, l * 0.4);
            ctx.lineTo(-l * 0.42, l * 0.7);
            ctx.closePath();
            ctx.fillStyle = british ? "#f1e8d2" : "#17232b";
            ctx.strokeStyle = british ? "#17232b" : "#f1e8d2";
            ctx.fill();
            ctx.stroke();
          }
        };
        // A place on the flight given by a measurement (`shimmer`), not the scroll.
        let forcedP: number | null = null;
        // Frames kept by `keep` for `differ`.
        const kept: (Uint8Array | null)[] = [null, null];
        const draw = (time: number) => {
          frameNo++;
          const p = forcedP ?? state.p;
          // The morning: the scroll is the clock, and every ship is where
          // her path has her at that hour, in the sails of that hour.
          const clock = morning ? morningClock(p) : Number.NaN;
          if (moves && places && clock !== clockShown) {
            clockShown = clock;
            moves.at(clock, places);
            for (let i = 0; i < n; i++) {
              moveShip(
                i,
                worldX(places.lon[i]),
                worldY(places.lat[i]),
                places.heading[i],
              );
              sprites?.setShipState(i, morningState(clock, spread[i]));
            }
          }
          if (fly.active) {
            const t = Math.min(
              1,
              (performance.now() / 1000 - fly.t0) / fly.dur,
            );
            const k = ease(t);
            if (fly.back) {
              rig.evaluate(p, fly.toEye, fly.toTarget);
            }
            // About her, not through her: the eye's distance (eased in its
            // logarithm), bearing (the shorter way round) and height from
            // her, each eased; the aim straight between the two.
            const sh = fleet.sprites[fly.i];
            const polar = (v: Vector3) => {
              const dx = v.x - sh.x;
              const dy = v.y - sh.y;
              return [Math.hypot(dx, dy), Math.atan2(dx, dy), v.z];
            };
            const [d0, a0, z0] = polar(fly.fromEye);
            const [d1, a1, z1] = polar(fly.toEye);
            let da = a1 - a0;
            if (da > Math.PI) da -= 2 * Math.PI;
            if (da < -Math.PI) da += 2 * Math.PI;
            const dk = Math.exp(
              Math.log(Math.max(1e-4, d0)) +
                (Math.log(Math.max(1e-4, d1)) - Math.log(Math.max(1e-4, d0))) *
                  k,
            );
            const ak = a0 + da * k;
            eye.set(
              sh.x + Math.sin(ak) * dk,
              sh.y + Math.cos(ak) * dk,
              Math.exp(
                Math.log(Math.max(1e-4, z0)) +
                  (Math.log(Math.max(1e-4, z1)) -
                    Math.log(Math.max(1e-4, z0))) *
                    k,
              ),
            );
            // The aim turns to her ahead of the eye, so she stays in view.
            target.lerpVectors(
              fly.fromTarget,
              fly.toTarget,
              ease(Math.min(1, t * 1.7)),
            );
            chart.setView(eye, target, 40);
            if (sprites && !fly.back) {
              sprites.prefetchShip(fly.i, fly.toEye, 40);
              // The large drawing by the screen's size (`sprites/large.ts`),
              // the close-ups' own: asked for only where the glide's end
              // shows her larger than the atlas's largest drawing (a screen
              // over 1920 × 1080 device px), and let go after the way back.
              sprites.wantLarge(fly.i, fly.toEye, fly.toTarget, 40);
              if (fly.readyAt < 0 && sprites.isReady(fly.key))
                fly.readyAt = performance.now();
            }
          } else if (free.on) chart.setView(free.eye, free.target, 40);
          else chart.fly(rig, p);
          // (The morning's light is a test value: dawn's, held to about
          // 6.50 as the join has the sun, then toward the forenoon's by
          // 8.30. A4 sets the light of the whole morning.)
          if (morning) {
            const k = Math.min(1, Math.max(0, (clock - 6.85) / 1.65));
            chart.setLight("dawn", "forenoon", k * k * (3 - 2 * k));
          } else chart.setLight(hour, hour, 0);
          // The swell's phase is the scroll, in screens.
          if (sea) sea.phase = p * PASS_LENGTH;
          if (sprites) {
            // The plan: what the next stretch of scroll will need, asked
            // ahead in the way the reader is going, every few frames.
            if (Math.abs(p - lastP) > 1e-5) dir = p > lastP ? 1 : -1;
            lastP = p;
            if (!fly.active && !free.on && frameNo % 3 === 0) {
              for (let k = 1; k <= 10; k++) {
                const q = p + dir * k * 0.01;
                if (q < 0 || q > 1) break;
                const fov = rig.evaluate(q, aheadEye, aheadTarget);
                sprites.prefetch(aheadEye, aheadTarget, fov, k);
              }
              const q = p - dir * 0.01;
              if (q >= 0 && q <= 1) {
                const fov = rig.evaluate(q, aheadEye, aheadTarget);
                sprites.prefetch(aheadEye, aheadTarget, fov, 11);
              }
            }
          }
          chart.frame(time);
          if (planCanvas && sprites) drawPlan(planCanvas, sprites);
          if (
            fly.active &&
            !fly.back &&
            sprites &&
            fly.shownAt < 0 &&
            sprites.shownKey(fly.i) === fly.key
          )
            fly.shownAt = performance.now();
          if (rec && sprites && recFrames < recMax) {
            const o = recFrames * recStride;
            rec[o] = performance.now();
            rec[o + 1] = p;
            rec[o + 2] = sprites.stats.frameMs;
            rec[o + 3] = sprites.stats.frameUploadMs;
            rec[o + 4] = sprites.stats.queued;
            rec[o + 5] = sprites.stats.inFlight;
            for (let i = 0; i < n; i++) {
              const r = o + REC_HEAD + i * REC_SHIP;
              // Her glyph as it shows: what the layout laid, under her drawing's veil.
              rec[r] = glyphs.drawn.alpha[i] * sprites.glyphAlpha[i];
              rec[r + 1] = sprites.drawAlpha[i];
              rec[r + 2] = sprites.dispX[i];
              rec[r + 3] = sprites.dispY[i];
              rec[r + 4] = sprites.dispTruck[i];
              rec[r + 5] = sprites.ownX[i];
              rec[r + 6] = sprites.ownY[i];
              rec[r + 7] = sprites.truckPx[i];
              rec[r + 8] = sprites.inFrame[i];
              rec[r + 9] = sprites.layoutAlpha[i];
              rec[r + 10] = sprites.drawnAlpha[i];
            }
            recFrames++;
          }
          if (fly.active) {
            const t = (performance.now() / 1000 - fly.t0) / fly.dur;
            if (t >= 1) {
              const r: FlyResult = {
                ms: (performance.now() / 1000 - fly.t0) * 1000,
                readyMs: fly.readyAt < 0 ? -1 : fly.readyAt - fly.t0 * 1000,
                shownMs: fly.shownAt < 0 ? -1 : fly.shownAt - fly.t0 * 1000,
                readyAtStart: fly.readyAtStart,
                readyAtEnd: sprites
                  ? sprites.isReady(fly.key) &&
                    sprites.shownKey(fly.i) === fly.key
                  : false,
                truckPx: sprites ? sprites.dispTruck[fly.i] : 0,
                drawAlpha: sprites ? sprites.drawAlpha[fly.i] : 0,
              };
              if (fly.back) fly.active = false;
              const done = fly.done;
              fly.done = null;
              done?.(r);
            }
          }
          reportProgress("pass", p);
        };
        observer.observe(host);
        resize();
        draw(0);
        await chart.warm();
        if (cancelled) return;
        // The drawings' atlas written once in idle slices of at most 4 ms
        // before the reader comes (in the scene: while scene 2 is read).
        // `?noprime` leaves it to the layer, as for a reader who lands in
        // the scene's middle: it writes the atlas in its own frames and the
        // drawings wait their turn.
        if (sprites && !query.has("noprime")) {
          const t0 = performance.now();
          while (!sprites.atlas.prime(4)) {
            await new Promise<void>((r) =>
              "requestIdleCallback" in window
                ? requestIdleCallback(() => r(), { timeout: 100 })
                : setTimeout(r, 0),
            );
            if (cancelled) return;
          }
          primeMs = performance.now() - t0;
        }

        const jump = (p: number) => {
          free.on = false;
          const st = tl.scrollTrigger;
          if (!st) return;
          const y =
            st.start + Math.min(1, Math.max(0, p)) * (st.end - st.start);
          if (window.__lenis)
            window.__lenis.scrollTo(y, { immediate: true, force: true });
          else window.scrollTo(0, y);
          ScrollTrigger.update();
          st.getTween()?.progress(1);
        };
        if (jumpTo !== null) jump(jumpTo);
        let held = false;
        render = (time: number) => {
          if (inView && !document.hidden && !held) draw(time);
        };
        gsap.ticker.add(render);
        document.addEventListener("visibilitychange", onVisibility);
        unregister = registerChartReadout(() => chart.stats);
        const nextFrame = () =>
          new Promise<void>((r) => requestAnimationFrame(() => r()));
        const st = tl.scrollTrigger;
        window.__pass = {
          ready: true,
          stats: chart.stats,
          sprites: sprites?.stats ?? null,
          ids: fleet.ids,
          primeMs: () => primeMs,
          pin: {
            base: st ? st.start / window.innerHeight : 0,
            length: PASS_LENGTH,
            interludes: [],
          },
          scrollFor: (p: number) =>
            st
              ? st.start + Math.min(1, Math.max(0, p)) * (st.end - st.start)
              : 0,
          progress: () => state.p,
          clock: () => (morning ? morningClock(state.p) : null),
          fleet: () =>
            fleet.ids.map((id, i) => {
              const sh = fleet.sprites[i];
              const look = shipLook(id);
              return {
                id,
                side: fleet.ships[i].side,
                x: sh.x,
                y: sh.y,
                heading: sh.heading,
                // Real metres a world km here, for the hulls' sizes.
                length: (look?.type.spec.hull.waterlineLength ?? 52) * sh.scale,
                beam: (look?.type.form.beam ?? 14) * sh.scale,
                // The coast's distance at her place, km (positive at sea).
                sea: coast.distance(sh.x, sh.y),
                glyph: glyphs.drawn.alpha[i],
                glyphHeight: glyphs.drawn.height[i],
              };
            }),
          jump,
          bench: async (frames, p, alternate, cold) => {
            if (p !== undefined) jump(p);
            if (cold) sprites?.clear();
            else {
              // Warm: everything this view wants drawn and on the GPU first.
              for (let k = 0; k < 600; k++) {
                draw(performance.now() / 1000);
                await nextFrame();
                const s = sprites?.stats;
                if (
                  !s ||
                  (s.queued === 0 &&
                    s.inFlight === 0 &&
                    sprites?.pool.done.length === 0)
                )
                  break;
              }
            }
            held = true;
            try {
              const gl = chart.renderer.getContext() as WebGL2RenderingContext;
              return await benchFrames(
                gl,
                draw,
                frames,
                alternate
                  ? (i) => {
                      // The engraved sea shows and hides itself each
                      // frame, so it is switched by its own flag.
                      if (alternate === "engraved-sea") {
                        if (sea) sea.enabled = i % 2 === 0;
                      } else chart.showNamed(alternate, i % 2 === 0);
                    }
                  : undefined,
              );
            } finally {
              held = false;
              if (alternate) chart.showNamed(alternate, true);
              if (sea) sea.enabled = true;
            }
          },
          prep: async (p: number) => {
            jump(p);
            sprites?.clear();
            const t0 = performance.now();
            const drawn0 = sprites?.stats.drawn ?? 0;
            held = true;
            let frames = 0;
            let worst = 0;
            let last = t0;
            try {
              for (; frames < 1200; frames++) {
                draw(performance.now() / 1000);
                await nextFrame();
                const now = performance.now();
                worst = Math.max(worst, now - last);
                last = now;
                const s = sprites?.stats;
                if (!s || !sprites) break;
                let all = true;
                for (let i = 0; i < n; i++)
                  if (
                    sprites.inFrame[i] &&
                    sprites.truckPx[i] >= sprites.options.handover[0] &&
                    (!sprites.complete[i] || sprites.drawAlpha[i] < 0.999)
                  )
                    all = false;
                if (all && s.queued === 0 && s.inFlight === 0) break;
              }
            } finally {
              held = false;
            }
            return {
              ms: performance.now() - t0,
              frames,
              worstFrameMs: worst,
              drawn: (sprites?.stats.drawn ?? 0) - drawn0,
              cells: sprites ? [...sprites.atlas.used] : [],
            };
          },
          record: (on: boolean, frames = 7200) => {
            if (on) {
              recMax = frames;
              rec = new Float32Array(frames * recStride);
              recFrames = 0;
              return null;
            }
            const out = rec
              ? Array.from(rec.subarray(0, recFrames * recStride))
              : [];
            const r = {
              frames: recFrames,
              stride: recStride,
              head: REC_HEAD,
              ship: REC_SHIP,
              data: out,
            };
            rec = null;
            return r;
          },
          flyTo: (id: string) =>
            new Promise<FlyResult>((resolve) => {
              if (!sprites)
                return resolve({
                  ms: 0,
                  readyMs: -1,
                  shownMs: -1,
                  readyAtStart: false,
                  readyAtEnd: false,
                  truckPx: 0,
                  drawAlpha: 0,
                });
              const i = sprites.indexOf(id);
              const ship = fleet.sprites[i];
              const side =
                fleet.ships[i].side === "british" ? "british" : "allied";
              fly.fromEye.copy(chart.eye);
              fly.fromTarget.copy(chart.target);
              flyView(ship, side, LATITUDE, 40, fly.toEye, fly.toTarget, hour);
              sprites.prefetchShip(i, fly.toEye, 40);
              fly.key = sprites.fineKeyAt(i, fly.toEye, 40);
              // Warm only if the glide's end is still on the GPU (a second
              // flight to her before her large drawing was given up).
              fly.readyAtStart = sprites.isReady(fly.key);
              window.__lenis?.stop();
              fly.i = i;
              fly.back = false;
              fly.readyAt = -1;
              fly.shownAt = -1;
              fly.t0 = performance.now() / 1000;
              fly.active = true;
              fly.done = resolve;
            }),
          flyBack: () =>
            new Promise<FlyResult>((resolve) => {
              fly.fromEye.copy(chart.eye);
              fly.fromTarget.copy(chart.target);
              fly.back = true;
              fly.t0 = performance.now() / 1000;
              fly.active = true;
              fly.done = (r) => {
                sprites?.unfocus();
                window.__lenis?.start();
                resolve(r);
              };
            }),
          clear: () => sprites?.clear(),
          rest: (on: boolean) => {
            if (sprites) sprites.resting = on;
            if (sea) sea.resting = on;
          },
          sea: () =>
            sea ? { strength: sea.strength, hulls: sea.hullCount } : null,
          seaOn: (on: boolean) => {
            if (sea) sea.enabled = on;
          },
          keep: (slot: 0 | 1) => {
            const gl = chart.renderer.getContext() as WebGL2RenderingContext;
            const w = gl.drawingBufferWidth;
            const h = gl.drawingBufferHeight;
            const was = held;
            held = true;
            try {
              // The frame the reader sees now, drawn once more at its own time.
              draw(gsap.ticker.time);
              const px = new Uint8Array(w * h * 4);
              gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px);
              kept[slot] = px;
            } finally {
              held = was;
            }
          },
          differ: () => {
            const [a, b] = kept;
            if (!a || !b || a.length !== b.length) return -1;
            let n = 0;
            for (let o = 0; o < a.length; o += 4)
              if (
                a[o] !== b[o] ||
                a[o + 1] !== b[o + 1] ||
                a[o + 2] !== b[o + 2]
              )
                n++;
            return n;
          },
          shimmer: (p0, dp, frames, still = false) => {
            const gl = chart.renderer.getContext() as WebGL2RenderingContext;
            const w = gl.drawingBufferWidth;
            const h = gl.drawingBufferHeight;
            const sw = w >> 1;
            const sh = h >> 1;
            const px = new Uint8Array(w * h * 4);
            const own = [0, 1, 2].map(() => new Float32Array(sw * sh));
            const sq = new Float32Array(sw * sh);
            const peak = new Float32Array(sw * sh);
            const was = held;
            const restWas = sea?.resting ?? false;
            held = true;
            if (sea && still) sea.resting = true;
            let time = gsap.ticker.time;
            try {
              for (let k = 0; k < frames; k++) {
                forcedP = p0 + k * dp;
                time += 1 / 60;
                const now = own[k % 3];
                // The frame with the engraved sea, then the same frame
                // without it: their difference is the sea's own light.
                for (let pass = 0; pass < 2; pass++) {
                  if (sea) sea.enabled = pass === 0;
                  draw(time);
                  gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px);
                  for (let y = 0; y < sh; y++)
                    for (let x = 0; x < sw; x++) {
                      const o = (y * 2 * w + x * 2) * 4;
                      const l =
                        0.2126 * px[o] +
                        0.7152 * px[o + 1] +
                        0.0722 * px[o + 2];
                      const i = y * sw + x;
                      now[i] = pass === 0 ? l : now[i] - l;
                    }
                }
                for (let i = 0; i < peak.length; i++) {
                  const v = Math.abs(now[i]);
                  if (v > peak[i]) peak[i] = v;
                }
                if (k >= 2) {
                  const a = own[(k - 2) % 3];
                  const b = own[(k - 1) % 3];
                  for (let i = 0; i < sq.length; i++) {
                    const d = (a[i] - 2 * b[i] + now[i]) * 0.25;
                    sq[i] += d * d;
                  }
                }
              }
            } finally {
              forcedP = null;
              held = was;
              if (sea) {
                sea.enabled = true;
                sea.resting = restWas;
              }
            }
            const m = Math.max(1, frames - 2);
            let sum = 0;
            let over = 0;
            let worst = 0;
            let n = 0;
            let strong = 0;
            // The sea's pixels: where it changed the frame at all.
            for (let i = 0; i < sq.length; i++) {
              if (peak[i] < 0.5) continue;
              n++;
              strong += peak[i];
              const r = Math.sqrt(sq[i] / m);
              sum += r;
              if (r > 5) over++;
              if (r > worst) worst = r;
            }
            const d = Math.max(1, n);
            return {
              pixels: n,
              mean: sum / d,
              share: over / d,
              worst,
              peak: strong / d,
            };
          },
          lookAt: (id, bearing, distKm, heightKm, aimKm = 0.02) => {
            const i = fleet.ids.indexOf(id);
            if (i < 0) return false;
            const sh = fleet.sprites[i];
            const a = (bearing * Math.PI) / 180;
            free.eye.set(
              sh.x + Math.sin(a) * distKm,
              sh.y + Math.cos(a) * distKm,
              heightKm,
            );
            free.target.set(sh.x, sh.y, aimKm);
            free.on = true;
            return true;
          },
          turn: (id, heading) => {
            const i = fleet.ids.indexOf(id);
            if (i < 0) return false;
            moveShip(i, fleet.sprites[i].x, fleet.sprites[i].y, heading);
            return true;
          },
          setState: (to, id) => {
            if (!sprites) return;
            if (id === undefined) sprites.setState(to);
            else sprites.setShipState(sprites.indexOf(id), to);
          },
          crossing: async (id, change, frames = 150) => {
            if (!sprites) return null;
            const i = sprites.indexOf(id);
            if (i < 0) return null;
            const gl = chart.renderer.getContext() as WebGL2RenderingContext;
            const h = gl.drawingBufferHeight;
            const w = gl.drawingBufferWidth;
            const sh = fleet.sprites[i];
            const was = held;
            held = true;
            let time = gsap.ticker.time;
            const steps: number[] = [];
            const glyph: number[] = [];
            const shown: number[] = [];
            let box: [number, number, number, number] | null = null;
            let first: Uint8Array | null = null;
            let prev: Uint8Array | null = null;
            const differ = (a: Uint8Array, b: Uint8Array) => {
              let sum = 0;
              for (let o = 0; o < a.length; o += 4)
                sum +=
                  Math.abs(a[o] - b[o]) +
                  Math.abs(a[o + 1] - b[o + 1]) +
                  Math.abs(a[o + 2] - b[o + 2]);
              return sum / ((a.length / 4) * 3);
            };
            try {
              if (change.turn) moveShip(i, sh.x, sh.y, change.turn[0]);
              // Settled first: everything her view wants on the GPU and shown.
              for (let k = 0; k < 900; k++) {
                time += 1 / 60;
                draw(time);
                await nextFrame();
                const s = sprites.stats;
                if (
                  k > 30 &&
                  s.queued === 0 &&
                  s.inFlight === 0 &&
                  sprites.pool.done.length === 0 &&
                  sprites.drawAlpha[i] >= 0.999
                )
                  break;
              }
              for (let k = 0; k < frames; k++) {
                if (k === 10 && change.state)
                  sprites.setShipState(i, change.state);
                if (k === 10 && change.clear) sprites.clear();
                if (change.turn) {
                  const u = Math.min(1, Math.max(0, (k - 10) / change.turn[2]));
                  moveShip(
                    i,
                    sh.x,
                    sh.y,
                    change.turn[0] + (change.turn[1] - change.turn[0]) * u,
                  );
                }
                time += 1 / 60;
                draw(time);
                if (!box) {
                  const truck = Math.max(8, sprites.dispTruck[i]);
                  const x0 = Math.max(
                    0,
                    Math.round(sprites.dispX[i] - 0.6 * truck),
                  );
                  const x1 = Math.min(
                    w - 1,
                    Math.round(sprites.dispX[i] + 0.6 * truck),
                  );
                  const y0 = Math.max(
                    0,
                    Math.round(sprites.dispY[i] - 1.05 * truck),
                  );
                  const y1 = Math.min(
                    h - 1,
                    Math.round(sprites.dispY[i] + 0.1 * truck),
                  );
                  box = [x0, y0, x1 - x0 + 1, y1 - y0 + 1];
                }
                const cur = new Uint8Array(box[2] * box[3] * 4);
                gl.readPixels(
                  box[0],
                  h - box[1] - box[3],
                  box[2],
                  box[3],
                  gl.RGBA,
                  gl.UNSIGNED_BYTE,
                  cur,
                );
                if (prev) steps.push(differ(prev, cur));
                glyph.push(glyphs.drawn.alpha[i] * sprites.glyphAlpha[i]);
                shown.push(sprites.drawnAlpha[i]);
                first ??= cur;
                prev = cur;
                await nextFrame();
              }
            } finally {
              held = was;
            }
            return {
              steps,
              glyph,
              shown,
              total: first && prev ? differ(first, prev) : 0,
              box: box ?? [0, 0, 0, 0],
            };
          },
          pixels: (blind = false) => {
            if (!sprites) return [];
            const gl = chart.renderer.getContext() as WebGL2RenderingContext;
            const w = gl.drawingBufferWidth;
            const h = gl.drawingBufferHeight;
            const withLayer = new Uint8Array(w * h * 4);
            const without = new Uint8Array(w * h * 4);
            const was = held;
            held = true;
            // The frame the reader last saw, drawn twice more at its own
            // time (so nothing moves): with the drawings' layer, then
            // without it.
            const time = gsap.ticker.time;
            try {
              if (blind) chart.showNamed("ship-sprites", false);
              draw(time);
              gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, withLayer);
              chart.showNamed("ship-sprites", false);
              draw(time);
              gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, without);
            } finally {
              chart.showNamed("ship-sprites", true);
              held = was;
            }
            const out: PixelRow[] = [];
            for (let i = 0; i < n; i++) {
              const truck = sprites.dispTruck[i];
              if (!sprites.inFrame[i] || truck <= 0) continue;
              const x0 = Math.round(sprites.dispX[i] - PIXEL_BOX.half * truck);
              const x1 = Math.round(sprites.dispX[i] + PIXEL_BOX.half * truck);
              const y0 = Math.round(sprites.dispY[i] - PIXEL_BOX.top * truck);
              const y1 = Math.round(sprites.dispY[i] - PIXEL_BOX.foot * truck);
              const inside = x0 >= 0 && y0 >= 0 && x1 < w && y1 < h;
              let changed = 0;
              let area = 0;
              if (inside)
                for (let y = y0; y <= y1; y++) {
                  // The read-back's rows run from the bottom.
                  const row = (h - 1 - y) * w;
                  for (let x = x0; x <= x1; x++) {
                    const o = (row + x) * 4;
                    area++;
                    if (
                      Math.abs(withLayer[o] - without[o]) >= PIXEL_STEP ||
                      Math.abs(withLayer[o + 1] - without[o + 1]) >=
                        PIXEL_STEP ||
                      Math.abs(withLayer[o + 2] - without[o + 2]) >= PIXEL_STEP
                    )
                      changed++;
                  }
                }
              out.push({
                id: fleet.ids[i],
                p: state.p,
                drawAlpha: sprites.drawAlpha[i],
                drawn: sprites.drawnAlpha[i],
                haze: sprites.hazeAlpha[i],
                truck,
                inside,
                area,
                changed,
              });
            }
            return out;
          },
          view: (id: string) => {
            if (!sprites) return null;
            const i = sprites.indexOf(id);
            return {
              ...sprites.viewInfo(i),
              drawAlpha: sprites.drawAlpha[i],
              glyphAlpha: glyphs.drawn.alpha[i] * sprites.glyphAlpha[i],
              layoutAlpha: glyphs.drawn.alpha[i],
              dispTruck: sprites.dispTruck[i],
              shownKey: sprites.shownKey(i),
              fineKey: sprites.fineKeyAt(i, chart.eye, 40),
            };
          },
        };
      };
      start().catch((error: unknown) => {
        if (!cancelled) console.error("fleet pass:", error);
      });

      return () => {
        cancelled = true;
        controller.abort();
        dispose();
        canvas.remove();
        planCanvas?.remove();
      };
    },
    { scope: sectionRef },
  );

  return (
    <SmoothScroll>
      <main data-lab="fleet-pass" className="bg-deep-sea">
        <div ref={wrapperRef}>
          <section
            ref={sectionRef}
            data-chart-stage
            className="relative h-screen w-full overflow-hidden bg-deep-sea"
          >
            <div
              ref={hostRef}
              data-layer="chart"
              aria-hidden="true"
              className="absolute inset-0"
            />
          </section>
        </div>
        <div className="flex h-screen items-center justify-center text-ink">
          <p>End of the pass.</p>
        </div>
      </main>
      <DebugOverlay progress={["scroll", "pass"]} />
    </SmoothScroll>
  );
}

/** One ship in `__pass.pixels`: what the layer says of her and what the pixels show. */
interface PixelRow {
  id: string;
  p: number;
  /** How far the layer means her drawing to show, and how far its quads really carry it. */
  drawAlpha: number;
  drawn: number;
  /** What the haze leaves of it (1 near, 0 lost in it). */
  haze: number;
  /** Her drawn truck, device px. */
  truck: number;
  /** Is her box wholly in the frame? (If not, it was not counted.) */
  inside: boolean;
  /** Her box's pixels, and those the drawings' layer changed. */
  area: number;
  changed: number;
}

interface FlyResult {
  /** The glide's length, ms. */
  ms: number;
  /** When her large drawing (the glide's end's) was on the GPU, ms from the glide's start; -1 if not by its end. */
  readyMs: number;
  /** When she first showed that drawing, ms from the glide's start; -1 if not by its end. */
  shownMs: number;
  /** Was it on the GPU already when the glide began (a warm flight)? */
  readyAtStart: boolean;
  /** At the glide's end: on the GPU, and the one she shows. */
  readyAtEnd: boolean;
  truckPx: number;
  drawAlpha: number;
}

declare global {
  interface Window {
    /** The fleet pass lab's hooks, for the measurement scripts (scripts/dev/pass-*.mjs). */
    __pass?: {
      ready: boolean;
      stats: ChartStats;
      sprites: SpriteStats | null;
      ids: string[];
      primeMs: () => number;
      pin: { base: number; length: number; interludes: never[] };
      scrollFor: (p: number) => number;
      progress: () => number;
      /** The story's clock at the scroll's place (the morning's modes), hours; null in the flight. */
      clock: () => number | null;
      /** Every ship this frame: her place (world km) and heading, her hull's length and beam (m), the coast's distance at her place (km, positive at sea), her glyph as the layout laid it. */
      fleet: () => {
        id: string;
        side: string;
        x: number;
        y: number;
        heading: number;
        length: number;
        beam: number;
        sea: number;
        glyph: number;
        glyphHeight: number;
      }[];
      jump: (p: number) => void;
      bench: (
        frames: number,
        p?: number,
        alternate?: string,
        cold?: boolean,
      ) => Promise<BenchResult>;
      prep: (p: number) => Promise<{
        ms: number;
        frames: number;
        worstFrameMs: number;
        drawn: number;
        cells: number[];
      }>;
      record: (
        on: boolean,
        frames?: number,
      ) => null | {
        frames: number;
        stride: number;
        head: number;
        ship: number;
        data: number[];
      };
      flyTo: (id: string) => Promise<FlyResult>;
      flyBack: () => Promise<FlyResult>;
      clear: () => void;
      /**
       * The drawings at rest or live (`ShipSprites.resting`; review 1.6):
       * at rest a frame is its view's alone, whatever the way there, for
       * frames and checks. Also `?rest`.
       */
      rest: (on: boolean) => void;
      /** The engraved sea this frame: how far it shows (0 above its band) and the hulls with their water drawn; null without it. */
      sea: () => { strength: number; hulls: number } | null;
      /** Measurement only: the engraved sea drawn or left out. */
      seaOn: (on: boolean) => void;
      /** The frame as it stands, read back and kept in a slot; `differ`: the pixels in which the two kept frames differ (-1 without both). */
      keep: (slot: 0 | 1) => void;
      differ: () => number;
      /**
       * The sea's shimmer over frames of a reader's scroll: `frames`
       * frames at p0, p0 + dp ... a sixtieth of a second apart, each drawn
       * with the engraved sea and without it and read back at once: the
       * difference is the sea's own light. For every second pixel the sea
       * touched: the root mean square of that light's second difference in
       * time, a quarter of it (what changes from one frame to the next and
       * back), in levels of 255: its mean, the share of pixels over 5
       * levels, the worst; `peak`: the mean of the pixels' strongest
       * light from the sea. `still`: without the strokes' smear, to see
       * the measure find a strobing sea.
       */
      shimmer: (
        p0: number,
        dp: number,
        frames: number,
        still?: boolean,
      ) => {
        pixels: number;
        mean: number;
        share: number;
        worst: number;
        peak: number;
      };
      /**
       * A view of the lab's own until the next `jump`: the eye `distKm`
       * from a ship on a bearing from her (degrees from north), `heightKm`
       * up, aimed `aimKm` above her waterline. False for an unknown ship.
       */
      lookAt: (
        id: string,
        bearing: number,
        distKm: number,
        heightKm: number,
        aimKm?: number,
      ) => boolean;
      /**
       * The frame drawn with the drawings' layer and without, and for each
       * ship in the frame the pixels of her box the layer changed (review
       * 2.1: what is on screen, not what the layer means). `blind` hides
       * the layer in both, to see the check fail.
       */
      pixels: (blind?: boolean) => PixelRow[];
      /** A ship's heading set (her drawing, her glyph and her water). False for an unknown ship. */
      turn: (id: string, heading: number) => boolean;
      /** The hour every ship is to show, or one ship (`ShipSprites.setState`, `setShipState`). */
      setState: (to: "dawn" | "forenoon" | "approach", id?: string) => void;
      /**
       * A change made to one ship with the eye still (review 1.15, and the
       * late drawing's glyph), frame by frame: the frames are drawn a
       * sixtieth of a second apart, the change begins at the tenth (her
       * hour set; her heading turned evenly from `turn[0]` to `turn[1]`
       * over `turn[2]` frames; every drawing forgotten, so hers comes
       * late), and her box is read back each frame. `steps`: the mean
       * difference of a colour's channel from the frame before, levels of
       * 255; `total`: the same between the first frame and the last;
       * `glyph`: her glyph's opacity as it shows; `shown`: how far her
       * drawing shows. A change without a step has no frame that carries
       * most of `total`.
       */
      crossing: (
        id: string,
        change: {
          state?: "dawn" | "forenoon" | "approach";
          turn?: [number, number, number];
          clear?: boolean;
        },
        frames?: number,
      ) => Promise<null | {
        steps: number[];
        glyph: number[];
        shown: number[];
        total: number;
        box: [number, number, number, number];
      }>;
      view: (id: string) => {
        dep: number;
        depression: number;
        bearing: number;
        truckPx: number;
        drawAlpha: number;
        /** Her glyph as it shows, and as the layout laid it (`drawn.alpha`, which her drawing must leave alone). */
        glyphAlpha: number;
        layoutAlpha: number;
        dispTruck: number;
        shownKey: number;
        fineKey: number;
      } | null;
    };
  }
}
