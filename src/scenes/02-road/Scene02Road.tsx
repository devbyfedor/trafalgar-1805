"use client";

import { type ComponentType, useRef, useState } from "react";
import { chartContext } from "@/components/chart/engine/context";
import { chartPixelRatio } from "@/components/chart/engine/quality";
import { registerChartReadout, reportProgress } from "@/lib/debug";
import { gsap, ScrollTrigger, useGSAP } from "@/lib/gsap";
import { DESKTOP_QUERY, isDebug, REDUCED_MOTION_QUERY } from "@/lib/media";
import { FleetsStills } from "../03-fleets/layers/FleetsStills";
import {
  type InterludePhase,
  InterludeScroll,
  type InterludeState,
} from "../alive/interlude";
import {
  FLEETS_JOIN,
  FLEETS_LENGTH,
  HANDOFF_LENGTH,
  roadHandoff,
} from "../handoff";
import { dateLineAt, PIN_LENGTH } from "./beats";
import type { SeaViewHandle, SeaViewProps } from "./boulogne-sea/handle";
import { buildRoadChoreography, collect, dawnElements } from "./choreography";
import {
  BOULOGNE,
  CHART_BACK,
  coveredAt,
  coveredSpan,
  flightU,
  ROAD_INTERLUDES,
  SEA_EYE,
  SEA_HOLD,
  type SeaPose,
  SHORE_AHEAD,
  seaStillAt,
  textAt,
} from "./interludes";
import { RoadStills } from "./layers/RoadStills";
import { RoadText } from "./layers/RoadText";
import type { RoadStage } from "./stage";

/**
 * The scene's scroll (scenes/alive/interlude.ts): p over PIN_LENGTH
 * screens as before, and Boulogne's interlude inserted at its p with its
 * own screens; every other moment lands on the same p as before.
 */
const SCROLL = new InterludeScroll(PIN_LENGTH, ROAD_INTERLUDES);
/** Where Boulogne's painting covers the chart, screens from the interlude's start. */
const COVERED = coveredSpan(BOULOGNE);
/**
 * The pin's whole length, screens: the scene's own scroll and, after it,
 * scene 3's (its tail), through which the pin holds this scene's last frame
 * in place for scene 3 to draw on from (scenes/handoff.ts); with this scene
 * in its stills, scene 3's stills through it (`roadHandoff.stills`). Where
 * scene 3 can't run (it failed to start) the tail is dropped and the pin
 * ends with the scene's own story, as it did before scene 3
 * (`roadHandoff.tail`).
 */
const pinLength = (tail: number) => SCROLL.length + tail;

/**
 * Scene 2, "The road to Trafalgar": the sea chart, pinned and scrubbed by
 * scroll (docs/scene-02-brief.md; docs/decisions.md, "Scene 2, Stage B").
 *
 * On desktop with motion, its pin starts where scene 1's p reaches 1 (the
 * wrapper is pulled up over scene 1's extended pin), so both stages are
 * pinned through the handoff, scene 1 on top. The chart loads as its own
 * chunk while scene 1 plays, in idle time, compiles and draws one hidden
 * frame, and renders from gsap.ticker only while scene 2 is on screen and
 * the tab is visible. With reduced motion, or where WebGL fails, the scene
 * is a sequence of stills with their captions. In the fallback (small or
 * touch screens) it creates nothing and loads nothing.
 */

type Mode = "chart" | "stills" | "stacked" | "none";

/** Waits for the browser to be idle, or `timeout` ms at most. */
function idle(timeout: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve) => {
    if (signal.aborted) return resolve();
    if ("requestIdleCallback" in window) {
      const id = window.requestIdleCallback(() => resolve(), { timeout });
      signal.addEventListener("abort", () => {
        window.cancelIdleCallback(id);
        resolve();
      });
    } else setTimeout(resolve, Math.min(timeout, 300));
  });
}

export function Scene02Road() {
  const wrapper = useRef<HTMLDivElement>(null);
  const root = useRef<HTMLElement>(null);
  const host = useRef<HTMLDivElement>(null);
  const [mode, setMode] = useState<Mode>("none");
  // The scene's progress, for the stills when the chart can't run.
  const progress = useRef(0);
  const readProgress = useRef(() => progress.current).current;
  // How much Boulogne's still from the sea covers the chart's, for the same.
  const seaShare = useRef(0);
  const readSea = useRef(() => seaShare.current).current;
  // Boulogne's painting (boulogne-sea/), loaded once the chart is ready, in
  // chart mode only: phones and reduced motion never load it.
  const [Sea, setSea] = useState<ComponentType<SeaViewProps> | null>(null);
  const sea = useRef<SeaViewHandle | null>(null);
  const onSeaReady = useRef((handle: SeaViewHandle | null) => {
    sea.current = handle;
  }).current;

  useGSAP(
    () => {
      const el = root.current;
      const outer = wrapper.current;
      const canvasHost = host.current;
      if (!el || !outer || !canvasHost) return;
      const mm = gsap.matchMedia();
      mm.add(
        { desktop: DESKTOP_QUERY, reduceMotion: REDUCED_MOTION_QUERY },
        (context) => {
          const { desktop, reduceMotion } = context.conditions ?? {};
          if (!desktop) return;
          if (reduceMotion) {
            // Stills, stacked with their captions: no pin, no chart.
            setMode("stacked");
            return () => setMode("none");
          }
          setMode("chart");

          // Pinned from where scene 1's choreography ends: the wrapper
          // overlaps scene 1's extended pin by its handoff and its own
          // viewport height.
          outer.style.marginTop = `calc(${-(1 + HANDOFF_LENGTH) * 100}vh)`;
          const els = collect(el);
          const dawn = dawnElements();
          const state = {
            get p() {
              return progress.current;
            },
            set p(value: number) {
              progress.current = value;
            },
          };
          // The story's timeline: p as its time (every tween at its p), not
          // scrolled itself but set to the p of each scroll position
          // (SCROLL.pAt), so every moment outside an interlude shows exactly
          // what it showed when the timeline was the scroll's own.
          const tl = gsap.timeline({
            paused: true,
            defaults: { ease: "none" },
          });
          tl.fromTo(state, { p: 0 }, { p: 1, duration: 1 }, 0);
          buildRoadChoreography(tl, els, dawn);
          // The scroll, scrubbed as before, drives a share of the pin; its
          // screen gives p and, inside an interlude, where that runs.
          const lude: InterludeState = {
            spec: BOULOGNE,
            phase: "dive",
            t: 0,
            u: 0,
            screens: 0,
          };
          let inLude: InterludeState | null = null;
          const drive = { q: 0 };
          // The pin's tail for scene 3, until it is dropped (endTail).
          let tail = FLEETS_LENGTH;
          roadHandoff.tail = tail;
          // The share of the pin: the scrub's, and once the scrub has
          // settled, the scroll's own exact share. The scrub's tween carries
          // its value rounded to six decimals (gsap-core, _renderPlain), and
          // over the pin's 34.8 screens that moved p by up to 6e-7, enough
          // to tip the story's p (rounded to six decimals by its own tween,
          // as it always was) onto the next step: a resting frame then
          // showed the flying camera a fraction of a pixel off where it
          // stood before the interlude (session 26, look-diff).
          const follow = () => {
            const st = driver.scrollTrigger;
            let q = driver.progress();
            if (st && Math.abs(q - st.progress) < 2e-6) q = st.progress;
            // The scene's own screens, and past its end scene 3's.
            const pinned = q * pinLength(tail);
            const screens = Math.min(pinned, SCROLL.length);
            roadHandoff.screens = Math.max(0, pinned - SCROLL.length);
            inLude = SCROLL.interludeAt(screens, lude);
            seaShare.current =
              inLude && inLude.screens > 0
                ? seaStillAt(inLude.phase, inLude.t)
                : 0;
            tl.time(SCROLL.pAt(screens));
            roadHandoff.p = state.p;
          };
          const driver = gsap.timeline({
            defaults: { ease: "none" },
            scrollTrigger: {
              id: "road",
              trigger: el,
              start: "top top",
              end: () => `+=${window.innerHeight * pinLength(tail)}`,
              pin: true,
              pinSpacing: true,
              anticipatePin: 1,
              scrub: 0.6,
              invalidateOnRefresh: true,
              refreshPriority: -1,
              markers: isDebug(),
              onUpdate: (self) =>
                reportProgress(
                  "road",
                  Math.min(
                    1,
                    (self.progress * pinLength(tail)) / SCROLL.length,
                  ),
                ),
              // A refresh renders the driver at its end and back with its
              // callbacks muted, so the story's timeline, which follows the
              // driver's onUpdate, would stay at its end: scene 1's layers,
              // which it fades for the handoff, stayed hidden from the top
              // of the page until the reader came into scene 2 (scene 1's
              // regression, session 26). Follow the driver again after it.
              onRefresh: () => follow(),
            },
          });
          driver.fromTo(
            drive,
            { q: 0 },
            { q: 1, duration: 1, onUpdate: follow },
            0,
          );
          follow();
          // The page's scroll position (CSS px) of a screen of the pin.
          const scrollAt = (screens: number) =>
            (driver.scrollTrigger?.start ?? 0) + screens * window.innerHeight;
          // The scroll's map for the tests in every mode (window.__road
          // comes only once the chart has started).
          window.__roadScroll = {
            scrollFor: (p: number) => scrollAt(SCROLL.screensFor(p)),
            scrollForInterlude: (
              id: string,
              phase: InterludePhase,
              t: number,
            ) => scrollAt(SCROLL.screensForInterlude(id, phase, t)),
          };
          // Where scene 3 can't run, the pin ends with this scene's story
          // and the closing card follows its last frame, as before scene 3
          // (stage A's review, 2.1): no screens of this scene's last frame
          // standing under scene 3's captions with nothing of scene 3 drawn.
          // A reader already past the scene's end is put back at it.
          const endTail = () => {
            if (tail === 0) return;
            const past = roadHandoff.screens > 0;
            tail = 0;
            roadHandoff.tail = 0;
            ScrollTrigger.refresh();
            if (!past) return;
            const y = scrollAt(SCROLL.length);
            if (window.__lenis)
              window.__lenis.scrollTo(y, { immediate: true, force: true });
            else window.scrollTo(0, y);
          };
          roadHandoff.endTail = endTail;

          // The date line's text runs with the story.
          const dateline = els.one("[data-el=dateline]");
          let shownDate = "";
          const writeDate = () => {
            const text = dateLineAt(state.p) || " ";
            if (text !== shownDate && dateline) {
              dateline.textContent = text;
              shownDate = text;
            }
          };

          // The text steps aside while the chart turns into the painting
          // and back (interludes.ts, textAt); over the painting the
          // chapter marker reads without its scrim (the painting's sky is
          // dark enough there), so the scrim is hidden while it covers,
          // and so is the card's deeper one (none at the interlude's p in
          // the chart's own run; at full strength over the stills, which
          // would darken the view from the sea's still). `u` is the
          // interlude rig's, or null outside an interlude (and before the
          // painting is ready).
          const textLayer = el.querySelector<HTMLElement>("[data-layer=text]");
          const coverScrims = el.querySelectorAll<HTMLElement>(
            "[data-el=scrim-chapter], [data-el=scrim-deep]",
          );
          let textShown = 1;
          let scrimHidden = false;
          const stepText = (u: number | null) => {
            const text = u === null ? 1 : textAt(u);
            if (text !== textShown && textLayer) {
              textLayer.style.opacity = text === 1 ? "" : text.toFixed(4);
              textShown = text;
            }
            const hideScrim = u !== null && coveredAt(u);
            if (hideScrim !== scrimHidden) {
              for (const scrim of coverScrims)
                scrim.style.visibility = hideScrim ? "hidden" : "";
              scrimHidden = hideScrim;
            }
          };

          // Draw from just before the pin until the wrapper leaves the screen,
          // and while the scrub is still settling after it.
          let near = false;
          ScrollTrigger.create({
            trigger: outer,
            start: "top 12%",
            end: "bottom top",
            onToggle: (self) => {
              near = self.isActive;
            },
            onRefresh: (self) => {
              near = self.isActive;
            },
          });

          const controller = new AbortController();
          // Where the chart can't run (no WebGL, or its context lost for
          // good): the stills (RoadStills, crossfade) under the scene's own
          // text, which runs with the story and steps aside through
          // Boulogne's interlude as it does over the painting (its still
          // comes in while the text is out).
          let stills = false;
          const stillsTick = () => {
            writeDate();
            const at = inLude;
            stepText(at && at.screens > 0 ? flightU(at.phase, at.t) : null);
          };
          const toStills = () => {
            if (stills) return;
            stills = true;
            gsap.ticker.add(stillsTick);
            setMode("stills");
            // Scene 3 can't draw on the chart: it lets go of the stage (the
            // chart's context is gone, so it touches nothing of it), and
            // shows as its own stills (03-fleets/layers/FleetsStills.tsx,
            // mounted below) under its own text through the pin's tail,
            // which stays for it. (Where scene 3 had failed to start, the
            // tail was ended then, and it stays ended.)
            if (roadHandoff.stage) {
              roadHandoff.stage = null;
              roadHandoff.onStage?.(null);
            }
            roadHandoff.stills = true;
            roadHandoff.onStills?.();
          };
          let stage: RoadStage | null = null;
          let render: ((time: number) => void) | null = null;
          let unregister = () => {};
          let drawn = -1;
          // Scene 3's screens last drawn through this stage (NaN: none since
          // this scene's own frame).
          let fleetsDrawn = Number.NaN;
          // A new viewport bakes the glyph layout's tables anew, once it
          // has settled (the observer's first call, on the same size, does
          // not).
          let rebake = 0;
          let size = "";
          const sizeKey = () =>
            `${canvasHost.clientWidth}x${canvasHost.clientHeight}@${window.devicePixelRatio}`;
          const observer = new ResizeObserver(() => {
            if (sizeKey() === size) return;
            size = sizeKey();
            stage?.resize(canvasHost.clientWidth, canvasHost.clientHeight);
            drawn = -1;
            window.clearTimeout(rebake);
            if (window.__road) window.__road.baked = false;
            rebake = window.setTimeout(
              () =>
                void stage?.bake().then((done) => {
                  if (done && window.__road) window.__road.baked = true;
                }),
              400,
            );
          });
          const canvas = document.createElement("canvas");
          canvas.className = "absolute inset-0 block h-full w-full";
          canvasHost.append(canvas);
          // The canvas at the size the chart will draw at, and its context
          // made now, while the page loads: making it waits on the GPU 15 to
          // 190 ms, which nothing can slice, and a context resized after it
          // was made reallocated its multisampled buffer in another long task
          // (docs/research/perf-start-of-scroll.md). The chart itself loads
          // later, in idle time.
          const query = new URLSearchParams(window.location.search);
          const quality = query.get("quality");
          const dpr = chartPixelRatio(quality === null ? 0 : Number(quality));
          canvas.width = Math.floor(canvasHost.clientWidth * dpr);
          canvas.height = Math.floor(canvasHost.clientHeight * dpr);
          const gl = chartContext(canvas) ?? undefined;

          const start = async () => {
            // Scene 1 first: the chart loads once the page is idle.
            await idle(2500, controller.signal);
            if (controller.signal.aborted) return;
            const { createRoadStage } = await import("./stage");
            // The chunk's evaluation and the stage's start in tasks of their
            // own (together, one of 47 to 128 ms).
            await idle(500, controller.signal);
            if (controller.signal.aborted) return;
            stage = await createRoadStage({
              canvas,
              context: gl,
              labels: canvasHost,
              signal: controller.signal,
              quality: quality === null ? undefined : Number(quality),
              onFatal: toStills,
            });
            if (controller.signal.aborted) {
              stage.dispose();
              stage = null;
              return;
            }
            stage.director.setPainted(dawn.victory);
            observer.observe(canvasHost);
            size = sizeKey();
            stage.resize(canvasHost.clientWidth, canvasHost.clientHeight);
            const warmed = state.p;
            stage.apply(warmed);
            await stage.chart.warm(controller.signal);
            if (controller.signal.aborted) return;
            // Nothing to draw for this p while the chart is hidden: the first
            // frame is drawn once it comes near (the scroll may have moved on
            // while it warmed in idle slices).
            drawn = warmed;
            const s = stage;
            const baking = () =>
              s.bake().then((done) => {
                if (done && window.__road) window.__road.baked = true;
              });
            void baking();
            let drawing = false;
            // Held while a bench draws its own frames (development).
            let held = false;
            // The painting's pose, written by the interlude's camera.
            const pose: SeaPose = { ...SEA_HOLD };
            // Whether the painting covers the chart, so it isn't drawn.
            let covered = false;
            render = (time: number) => {
              if (held || stills || roadHandoff.held) return;
              writeDate();
              // Past the scene's end and the join's first screens (where
              // this scene's last frame stands, drawn and left as below)
              // the frame is scene 3's, drawn through this stage from this
              // scene's last frame on (handoff.ts).
              const fleets = roadHandoff.takeover;
              if (fleets && roadHandoff.screens > FLEETS_JOIN) {
                stepText(null);
                // While the stage is on screen (the pin holds it through
                // scene 3's scroll; past the pin's end it goes up under the
                // closing card, gone a screen after it), and off screen only
                // while the scrub is still settling: at the page's end
                // nothing is drawn (stage A's review, 4.3: 60 frames a
                // second there before). By the pin's own end: `near` is
                // laid out before the pin's spacing and is off past the
                // pin's first screen (`backlog.md`, session 63).
                const pin = driver.scrollTrigger;
                const onScreen =
                  !pin || pin.scroll() < pin.end + window.innerHeight;
                drawing =
                  (onScreen || roadHandoff.screens !== fleetsDrawn) &&
                  !document.hidden;
                if (!drawing) return;
                fleets.draw(roadHandoff.screens, time);
                fleetsDrawn = roadHandoff.screens;
                // Back in this scene, its own frame is drawn again.
                drawn = -1;
                return;
              }
              fleetsDrawn = Number.NaN;
              fleets?.near(state.p);
              // Inside an interlude, its camera for the chart and the
              // painting alike (at its very first screen, the chart's own
              // frame at p).
              const at = inLude;
              const view =
                at && at.screens > 0
                  ? s.interlude(at.phase, at.t, pose)
                  : undefined;
              const painting = sea.current;
              painting?.frame(state.p, at, view ? view.u : 0, pose, time);
              const painted = view !== undefined && painting?.ready === true;
              stepText(painted ? view.u : null);
              // While the painting covers it, the chart isn't drawn: from a
              // little after it covers it on the way down to a little
              // before it shows again (interludes.ts, coveredSpan).
              const cover =
                painting?.ready === true &&
                at !== null &&
                at.screens > COVERED[0] &&
                at.screens < COVERED[1];
              if (cover !== covered) {
                covered = cover;
                if (cover) s.chart.pause();
              }
              // Draw while on screen, and off screen only while the scrub is
              // still settling (scrolled back past the start, scene 1's
              // Victory is handed back whole; past the end, the last frame
              // holds and nothing more is drawn).
              drawing =
                (near || state.p !== drawn || view !== undefined) &&
                !document.hidden &&
                !covered;
              if (!drawing) return;
              s.draw(state.p, time, view);
              drawn = state.p;
            };
            gsap.ticker.add(render);
            // Scene 3 takes the stage up from here (handoff.ts).
            roadHandoff.stage = s;
            roadHandoff.onStage?.(s);
            // Boulogne's painting, once the chart is ready and the page idle:
            // its chunk, then its layers in idle slices of their own, well
            // before the reader comes down to Boulogne.
            void (async () => {
              await idle(1500, controller.signal);
              if (controller.signal.aborted) return;
              const view = await import("./boulogne-sea/BoulogneSea");
              if (controller.signal.aborted) return;
              setSea(() => view.BoulogneSea);
            })();
            // Readouts while scene 2 is on screen (or about to be).
            unregister = registerChartReadout(() =>
              near && drawing ? s.chart.stats : null,
            );
            window.__road = {
              ready: true,
              baked: false,
              stats: s.chart.stats,
              pin: {
                base: PIN_LENGTH,
                length: SCROLL.length,
                get tail() {
                  return tail;
                },
                interludes: SCROLL.spans.map((span) => ({
                  id: span.spec.id,
                  at: span.spec.at,
                  from: span.from,
                  to: span.to,
                  dive: span.spec.dive,
                  hold: span.spec.hold,
                  rise: span.spec.rise,
                  covered: [span.from + COVERED[0], span.from + COVERED[1]],
                })),
              },
              scrollFor: (p: number) => scrollAt(SCROLL.screensFor(p)),
              scrollForInterlude: (
                id: string,
                phase: InterludePhase,
                t: number,
              ) => scrollAt(SCROLL.screensForInterlude(id, phase, t)),
              get seaReady() {
                return sea.current?.ready === true;
              },
              seaEye: {
                ...SEA_EYE,
                shoreAhead: SHORE_AHEAD,
                chartBack: CHART_BACK,
              },
              sample: (p: number, mode?: number) => s.sample(p, mode),
              bakedSizes: (layer: number, i: number, k0: number, k1: number) =>
                s.bakedSizes(layer, i, k0, k1),
              bakedVis: (layer: number, i: number, k0: number, k1: number) =>
                s.bakedVis(layer, i, k0, k1),
              labelChanges: () => s.labelChanges(),
              gates: (p: number) => {
                drawn = -1;
                return s.gates(p);
              },
              bakeTrace: (k: number) => {
                drawn = -1;
                return s.bakeTrace(k);
              },
              siteView: (p: number, lon: number, lat: number) =>
                s.siteView(p, lon, lat),
              coastAlong: (
                lon: number,
                lat: number,
                heading: number,
                maxKm?: number,
              ) => s.coastAlong(lon, lat, heading, maxKm),
              waterLift: (p: number) => {
                drawn = -1;
                return s.waterLift(p);
              },
              clash: (p: number, ink?: number) => {
                drawn = -1;
                return s.clash(p, ink);
              },
              smoke: (p: number) => {
                drawn = -1;
                return s.smoke(p);
              },
              lights: (p: number) => {
                drawn = -1;
                return s.lights(p);
              },
              signals: (p: number) => {
                drawn = -1;
                return s.signals(p);
              },
              glyphNames: () => s.glyphNames(),
              motion: (p: number) => {
                drawn = -1;
                return s.motion(p);
              },
              pathParts: (p: number, step: number) => {
                drawn = -1;
                return s.pathParts(p, step);
              },
              ashore: (p: number) => {
                drawn = -1;
                return s.ashore(p);
              },
              spreadShift: () => s.spreadShift(),
              detail: (p: number) => s.detailAt(p),
              dawnFleet: () => s.dawnFleet(),
              labels: (p: number) => {
                drawn = -1;
                return s.labels(p);
              },
              routeLabels: (explain?: boolean) => s.routeLabels(explain),
              labelClock: (step: number | null) => {
                // A check that holds the labels' clock draws its own frames
                // (labels, gates, sample): the loop is held meanwhile, so
                // no frame at the page's own scroll comes between two of
                // its frames and starts the labels afresh there.
                held = step !== null;
                drawn = -1;
                s.labelClock(step);
              },
              clearance: (on: boolean) => s.clearance(on),
              trackLabels: (explain?: boolean) => s.trackLabels(explain),
              hideRouteLabels: (hidden: boolean) => {
                s.hideRouteLabels(hidden);
                drawn = -1;
              },
              fleetAt: (p: number) => {
                drawn = -1;
                return s.fleetAt(p);
              },
              apartAt: (p: number) => {
                drawn = -1;
                return s.apartAt(p);
              },
              cameraAt: (p: number) => {
                drawn = -1;
                return s.cameraAt(p);
              },
              layoutDebug: (p: number) => {
                drawn = -1;
                return s.layoutDebug(p);
              },
              bench: async (
                frames: number,
                p: number,
                alternate?: string,
                at?: { phase: InterludePhase; t: number },
              ) => {
                held = true;
                try {
                  const view = at
                    ? s.interlude(at.phase, at.t, { ...SEA_HOLD })
                    : undefined;
                  return await s.bench(frames, p, alternate || undefined, view);
                } finally {
                  held = false;
                  drawn = -1;
                }
              },
            };
          };
          start().catch((error: unknown) => {
            if (controller.signal.aborted) return;
            console.error("scene 2:", error);
            toStills();
          });
          const onVisibility = () => stage?.chart.pause();
          document.addEventListener("visibilitychange", onVisibility);

          return () => {
            controller.abort();
            if (render) gsap.ticker.remove(render);
            gsap.ticker.remove(stillsTick);
            document.removeEventListener("visibilitychange", onVisibility);
            observer.disconnect();
            unregister();
            // Scene 3 lets go of the stage before it is disposed.
            if (roadHandoff.stage) {
              roadHandoff.stage = null;
              roadHandoff.onStage?.(null);
            }
            roadHandoff.screens = 0;
            roadHandoff.endTail = null;
            roadHandoff.tail = FLEETS_LENGTH;
            roadHandoff.stills = false;
            stage?.dispose();
            stage = null;
            canvas.remove();
            outer.style.marginTop = "";
            window.__road = undefined;
            window.__roadScroll = undefined;
            setMode("none");
          };
        },
      );
      return () => mm.revert();
    },
    { scope: root },
  );

  return (
    <div ref={wrapper} data-scene-wrapper="road" className="relative z-1">
      <section
        ref={root}
        id="road"
        data-scene="road"
        data-mode={mode}
        aria-labelledby="road-title"
        className="relative h-screen w-full overflow-hidden bg-deep-sea motion-reduce:hidden"
      >
        <div
          ref={host}
          aria-hidden="true"
          data-layer="chart"
          className="absolute inset-0 fallback:hidden"
        />
        {Sea && mode === "chart" ? <Sea onReady={onSeaReady} /> : null}
        {mode === "stills" ? (
          <RoadStills
            variant="crossfade"
            showImages
            progress={readProgress}
            sea={readSea}
          />
        ) : null}
        {/* Scene 3's stills, over this scene's and under its scrims, by
            scene 3's scroll (the pin's tail). */}
        {mode === "stills" ? <FleetsStills variant="crossfade" /> : null}
        <RoadText />
      </section>
      <RoadStills variant="stacked" showImages={mode === "stacked"} />
    </div>
  );
}

declare global {
  interface Window {
    /** Scene 2's scroll map, for the end-to-end tests, in every mode (also in window.__road). */
    __roadScroll?: {
      scrollFor: (p: number) => number;
      scrollForInterlude: (
        id: string,
        phase: InterludePhase,
        t: number,
      ) => number;
    };
    /** Scene 2's chart, for the end-to-end tests. */
    __road?: {
      ready: boolean;
      /** The glyph layout's tables are baked for the current viewport. */
      baked: boolean;
      stats: import("@/components/chart").ChartStats;
      /**
       * The pin: `base` screens for p 0..1, its whole `length` with the
       * interludes, and each interlude's place (screens from the pin's
       * start; `covered`, where its painting hides the chart).
       */
      pin: {
        base: number;
        length: number;
        /** Screens the pin runs on after the scene's own, for scene 3 (handoff.ts). */
        tail: number;
        interludes: {
          id: string;
          at: number;
          from: number;
          to: number;
          dive: number;
          hold: number;
          rise: number;
          covered: [number, number];
        }[];
      };
      /**
       * Tools and tests: the page's scroll position (CSS px) that shows the
       * scene at p (at an interlude's p, where the interlude begins).
       */
      scrollFor: (p: number) => number;
      /** Tools and tests: the scroll position of a point of an interlude. */
      scrollForInterlude: (
        id: string,
        phase: import("../alive/interlude").InterludePhase,
        t: number,
      ) => number;
      /** Boulogne's painting is mounted and its layers drawn. */
      readonly seaReady: boolean;
      /** Development: the painting's eye, its shore and the chart's camera behind it (interludes.ts). */
      seaEye: typeof import("./interludes").SEA_EYE & {
        shoreAhead: number;
        chartBack: number;
      };
      /** Draws the scene at p and reads back its glyphs (RoadStage.sample). */
      sample: (
        p: number,
        mode?: number,
      ) => { fleets: Float32Array; squadrons: Float32Array };
      /** Development: a site's place in the frame at p (RoadStage.siteView). */
      siteView: (
        p: number,
        lon: number,
        lat: number,
      ) => {
        x: number;
        y: number;
        dist: number;
        sinElev: number;
        pxPerRad: number;
      };
      /** Development: how far the chart's coast lies along a heading, ground km (RoadStage.coastAlong). */
      coastAlong: (
        lon: number,
        lat: number,
        heading: number,
        maxKm?: number,
      ) => number;
      /** Development: every water pixel's height above the sea at p (RoadStage.waterLift). */
      waterLift: (
        p: number,
      ) => import("@/components/chart/terrain/liftProbe").WaterLift;
      /**
       * Development and tests: every glyph's ink on land or on another
       * glyph's at p (RoadStage.clash).
       */
      clash: (
        p: number,
        ink?: number,
      ) => import("@/components/chart/glyphs/clash").ClashResult;
      /**
       * Development and checks: the smoke's puffs at p and what they keep
       * clear of (RoadStage.smoke).
       */
      smoke: (p: number) => import("./stage").SmokeCheck;
      /**
       * Development and checks: the lanterns at p, their ships and what
       * they keep clear of (RoadStage.lights).
       */
      lights: (p: number) => import("./stage").LightsCheck;
      /**
       * Development and checks: the relay's signals at p, its links and
       * what the signals keep clear of (RoadStage.signals).
       */
      signals: (p: number) => import("./stage").SignalsCheck;
      /** Development: each glyph layer's ships by name, in mark order. */
      glyphNames: () => string[][];
      /** Development: each glyph's drawing and intended place at p (RoadStage.motion). */
      motion: (p: number) => number[][];
      /** Development: each glyph's own motion and the camera's at p (RoadStage.pathParts). */
      pathParts: (p: number, step: number) => number[][];
      /** Development: each fleet ship against the coast at p (RoadStage.ashore). */
      ashore: (p: number) => number[];
      /** Development: each ship's shift from her place at the sources' spacing, km (RoadStage.spreadShift). */
      spreadShift: () => {
        dawn: { name: string; km: number }[];
        anchorage: { name: string; km: number }[];
      };
      /** Development: the detail tile the chart holds at p, and its weight (RoadStage.detailAt). */
      detail: (p: number) => { tile: string | null; weight: number };
      /** Development: every name's state at p (RoadStage.labels). */
      labels: (
        p: number,
      ) => import("@/components/chart/lettering/Lettering").LabelState[];
      /**
       * Development and the contrast check: the fleets' labels in the frame
       * last drawn, and hiding them (RoadStage.routeLabels).
       */
      routeLabels: (
        explain?: boolean,
      ) => ReturnType<import("./stage").RoadStage["routeLabels"]>;
      hideRouteLabels: (hidden: boolean) => void;
      /** Development and the checks: the fleets' labels' clock (RoadStage.labelClock). */
      labelClock: (step: number | null) => void;
      /** The checks: the labels' clearances recorded (RoadStage.clearance). */
      clearance: (on: boolean) => string | null;
      /** Development: the tracks' dates and legends last drawn (RoadStage.trackLabels). */
      trackLabels: (
        explain?: boolean,
      ) => ReturnType<import("./stage").RoadStage["trackLabels"]>;
      /** Development: both fleets at first light (RoadStage.dawnFleet). */
      dawnFleet: () => ReturnType<import("./stage").RoadStage["dawnFleet"]>;
      /** Development: each fleet ship's intended place at p (RoadStage.fleetAt). */
      fleetAt: (p: number) => number[];
      /** Development: how far each fleet ship stands apart from her gate at p (RoadStage.apartAt). */
      apartAt: (p: number) => number[];
      /** Development: the camera at p (RoadStage.cameraAt). */
      cameraAt: (
        p: number,
      ) => ReturnType<import("./stage").RoadStage["cameraAt"]>;
      /** Development: each squadron's layout at p (RoadStage.layoutDebug). */
      layoutDebug: (p: number) => Record<string, unknown>[];
      /** Development: a glyph's baked sizes by step (RoadStage.bakedSizes). */
      bakedSizes: (
        layer: number,
        i: number,
        k0: number,
        k1: number,
      ) => number[][];
      /** Development: a glyph's baked visibility and nominal height by step. */
      bakedVis: (
        layer: number,
        i: number,
        k0: number,
        k1: number,
      ) => number[][];
      /** Development: the bake's sizes pass replayed at step k (RoadStage.bakeTrace). */
      bakeTrace: (k: number) => Record<string, unknown>[];
      /** Development and checks: the fleet gates at p (RoadStage.gates). */
      gates: (p: number) => number[];
      /** Development: every change of a label's strength (RoadStage.labelChanges). */
      labelChanges: () => ReturnType<
        import("./stage").RoadStage["labelChanges"]
      >;
      /**
       * Development: frames at p timed on the GPU and the CPU; with
       * `alternate`, the chart's objects of that name drawn on even frames
       * only (RoadStage.bench); with `at`, the chart as an interlude has
       * it at that point (its camera, its marks).
       */
      bench: (
        frames: number,
        p: number,
        alternate?: string,
        at?: {
          phase: import("../alive/interlude").InterludePhase;
          t: number;
        },
      ) => Promise<import("@/components/chart/engine/bench").BenchResult>;
    };
  }
}
