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
const REC_HEAD = 4;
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
        const rig = new engine.CameraRig(PASS_FLIGHT);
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

        const draw = (time: number) => {
          frameNo++;
          const p = state.p;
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
              if (fly.readyAt < 0 && sprites.isReady(fly.key))
                fly.readyAt = performance.now();
            }
          } else if (free.on) chart.setView(free.eye, free.target, 40);
          else chart.fly(rig, p);
          chart.setLight(hour, hour, 0);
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
                  ? (i) => chart.showNamed(alternate, i % 2 === 0)
                  : undefined,
              );
            } finally {
              held = false;
              if (alternate) chart.showNamed(alternate, true);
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
