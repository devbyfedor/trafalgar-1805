"use client";

import { useRef, useState } from "react";
import { type BenchResult, benchFrames } from "@/components/chart/engine/bench";
import { reportProgress } from "@/lib/debug";
import { gsap, ScrollTrigger, useGSAP } from "@/lib/gsap";
import { DESKTOP_QUERY, REDUCED_MOTION_QUERY } from "@/lib/media";
import { type Falls, softPatch } from "../02-road/ink";
import { EXPECTS_JOIN, FLEETS_HANDOFF, roadHandoff } from "../handoff";
import {
  EXPECTS_CAPTIONS,
  EXPECTS_CARD,
  EXPECTS_CARD_GAP,
  EXPECTS_CHAPTER_AWAY,
  EXPECTS_LENGTH,
  expectsClock,
  JOIN,
} from "./beats";
import { type ExpectsCaption, expectsContent, hourText } from "./content";
import { expectsContext } from "./context";
import type { ExpectsDirector } from "./director";
import { ExpectsStills } from "./layers/ExpectsStills";
import { EXPECTS_STILLS } from "./layers/stills";
import { endLog, type SliceLog, sliceLog } from "./slices";

/**
 * Scene 4, "England expects" (docs/scene-04-brief.md; docs/decisions.md,
 * "Scene 4, stage A: A3 part 1"): the last hour before the Victory fires,
 * 11.40 to 12.55, from the water by her side.
 *
 * Its wrapper is pulled up over the last EXPECTS_JOIN screens of scene 2's
 * pin (handoff.ts): its stage, a canvas and the scene's text, sticks at the
 * window's top from scene 3's last frame to the scene's end, over the chart
 * through the join and over nothing after it, when the pin has let the
 * chart go. Through the join the chart stands at scene 3's last frame
 * (scene 3's director holds it); scene 4's chapter marker takes the place
 * of scene 3's, and its painting comes in over the chart from the chart's
 * own view (`camera.ts`, `chartView`): the chart comes alive. Its scroll is
 * its own (a scrubbed trigger over its wrapper, as scene 2's pin is).
 *
 * The director and all it draws load as a chunk of their own while the
 * reader is in scene 3 (`LOAD_AT`), and the stage is made in slices of a
 * few milliseconds in the browser's idle moments (`stage.ts`, `prepare`;
 * `slices.ts`, session 103), so it is ready before the join and no frame
 * of scene 3 is lost to it. Its WebGL context alone is made as the page
 * starts (`context.ts`): the one step nothing can slice.
 *
 * Where the painting can't run, the scene is its stills (A3 part 3;
 * `layers/ExpectsStills.tsx`): its stills' mode (`data-mode` "stills" on
 * the section) keeps the wrapper's room and runs the scene's own text by
 * the scroll exactly as over the painting, over the stills crossfading by
 * the same scroll, the chapter marker's scrim at full strength
 * (globals.css). It comes on
 * - without WebGL, or wherever scene 2 has gone to its stills before this
 *   scene's stage was begun (`roadHandoff.stills`): nothing of the director
 *   is loaded;
 * - where the stage fails to start;
 * - where this scene's own context is lost, at once and for good (no
 *   frozen frame while a restore is awaited; the stage's render targets
 *   and its drawings are not made again).
 * A stage already begun keeps its own context when scene 2's chart loses
 * its own (it draws over nothing of the chart after the join). With
 * reduced motion and on the fallback the effect does nothing: the scene is
 * its stills stacked with their captions (`Scene04.tsx`). Where scene 3
 * can't start and scene 2's pin ends with its own story, the wrapper takes
 * no room.
 */

/**
 * Scene 3's screen from which this scene's chunk is loaded and its stage
 * made. Session 103: 3, not 10. Made a slice a frame, the stage takes six
 * seconds with the page at rest and more under a scroll; from screen 10 a
 * reader at 800 px/s in a window 720 px high had 5.8 s to the join.
 */
const LOAD_AT = 3;

/** The chapter marker's scrim, as scene 3's (`03-fleets/Scene03Fleets.tsx`). */
const CHAPTER_PEAK = 0.65;
const CHAPTER_PAD_X = 0.4;
const CHAPTER_PAD_Y = 0.25;
const CHAPTER_FALLS: Falls = [
  `min(3em, 4.6vh - ${CHAPTER_PAD_Y}em)`,
  "11em",
  "6em",
  `min(5em, 4.6vw - ${CHAPTER_PAD_X}em)`,
];
const CHAPTER_INSET = CHAPTER_FALLS.map(
  (fall, i) => `calc(-${i % 2 ? CHAPTER_PAD_X : CHAPTER_PAD_Y}em - ${fall})`,
).join(" ");
/**
 * Its strength over the noon sky (A3 part 1's contrast check: scene 3's
 * 0.68 left the marker at 4.49:1 over the sky of beat 2's high view), and
 * stronger, as scene 3's close-ups have it, over the brightest skies under
 * it: the hazy horizon of the chart's view as the painting comes in and on
 * the way down (4.36:1 at 0.78), and beat 3's narrow frame toward the south
 * with the ways into it and out of it (3.53:1 at 0.68; 4.36:1 at 0.78 as
 * it begins; 4.50:1 at 3440x1440 as the scrim came back at 10.0, before
 * session 96 moved every screen after beat 1 by 3.4), from A3
 * part 2 with beat 2's long lens to the south-east before it: up
 * from the first screen to the second, and back over the third to the
 * fourth. Session 98's text check: at full strength too wherever a ship
 * stood under the marker, her sails and rigging in beat 4's close view
 * (3.57:1 at 3440x1440 at 0.78) and through beat 7 to the scene's end;
 * since session 99 the marker is away over those screens
 * (`EXPECTS_CHAPTER_AWAY`, the owner's answer 1 of 7 December 2026), and
 * the scrim comes back to its strength after beat 4's close view as the
 * marker returns. A window whose way back begins at the scene's length has
 * none.
 */
const CHAPTER_SCRIM = 0.78;
const CHAPTER_SCRIM_BRIGHT = 1;
const CHAPTER_BRIGHT: readonly (readonly [number, number, number, number])[] = [
  [0.75, 1.05, 2.6, 2.95],
  [10.4, 10.7, 17.75, 18.05],
];

/** Waits for the browser to be idle, or `timeout` ms at most. */
function idle(timeout: number): Promise<void> {
  return new Promise((resolve) => {
    if ("requestIdleCallback" in window)
      window.requestIdleCallback(() => resolve(), { timeout });
    else setTimeout(resolve, Math.min(timeout, 300));
  });
}

export function Scene04Expects() {
  const wrapper = useRef<HTMLDivElement>(null);
  const root = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  // The stills' mode: the crossfade mounted (its images loaded) only then.
  const [stillsShown, setStillsShown] = useState(false);
  // The scene's screens as scrubbed, for the stills' crossfade.
  const screensNow = useRef(0);
  const readScreens = useRef(() => screensNow.current).current;

  useGSAP(
    () => {
      const el = root.current;
      const outer = wrapper.current;
      const canvas = canvasRef.current;
      if (!el || !outer || !canvas) return;
      const mm = gsap.matchMedia();
      mm.add(
        { desktop: DESKTOP_QUERY, reduceMotion: REDUCED_MOTION_QUERY },
        (context) => {
          const { desktop, reduceMotion } = context.conditions ?? {};
          if (!desktop || reduceMotion) return;

          // Over the last screens of scene 2's pin (the join), then the
          // scene's own screens, and the stage's own height.
          const lay = (on: boolean) => {
            outer.style.display = on ? "block" : "";
            outer.style.marginTop = on ? `${-(EXPECTS_JOIN + 1) * 100}vh` : "";
            outer.style.height = on ? `${(EXPECTS_LENGTH + 1) * 100}vh` : "";
          };
          lay(roadHandoff.tail > 0);

          // The scroll: a scrubbed trigger over the wrapper, as scene 2's
          // pin's (its scrub and its exact share once settled).
          let screens = 0;
          const drive = { q: 0 };
          const follow = () => {
            const st = driver.scrollTrigger;
            let q = drive.q;
            if (st && Math.abs(q - st.progress) < 2e-6) q = st.progress;
            screens = q * EXPECTS_LENGTH;
            screensNow.current = screens;
          };
          const driver = gsap.timeline({
            defaults: { ease: "none" },
            scrollTrigger: {
              id: "expects",
              trigger: outer,
              start: "top top",
              end: () => `+=${window.innerHeight * EXPECTS_LENGTH}`,
              scrub: 0.6,
              invalidateOnRefresh: true,
              // After scene 2's pin (-1), whose spacer moves this wrapper.
              refreshPriority: -2,
            },
          });
          driver.fromTo(
            drive,
            { q: 0 },
            { q: 1, duration: 1, onUpdate: follow },
            0,
          );

          // The text by the scroll: a timeline whose time is the screen.
          const tl = gsap.timeline({
            paused: true,
            defaults: { ease: "none" },
          });
          const theirs =
            document
              .querySelector<HTMLElement>(FLEETS_HANDOFF.section)
              ?.querySelector<HTMLElement>(FLEETS_HANDOFF.chapter) ?? null;
          const own = el.querySelector<HTMLElement>("[data-el=chapter-box]");
          // The markers change over the join's `chapter` screens in three
          // steps, so the scrim under a marker's words is never less than
          // it was: this scene's box (its scrim) comes in under scene 3's
          // marker, then scene 3's marker (its words and its scrim) goes
          // out, then this scene's words come in on its scrim. (Crossed
          // together, the two scrims summed to less than one at the cross:
          // scene 3's words read 4.32:1 there.)
          const [c0, c1] = JOIN.chapter;
          const third = (c1 - c0) / 3;
          if (own)
            tl.fromTo(
              own,
              { opacity: 0 },
              { opacity: 1, ease: "sine.inOut", duration: third },
              c0,
            );
          // Scene 3's marker goes out by `theirShare`, written in the tick
          // (below) while this scene's scroll has begun: a pure function of
          // the screen. (As a tween of this timeline it was wrong where the
          // timeline was first rendered past it: a reader landing at the
          // page's end, a reload there, and scrolling back to the join found
          // scene 3's marker at 0 through the join's first 0.28 screens, A3
          // part 3; scene 3's own timeline lays the same box, at its own
          // join, and the two did not hand over.)
          const [fade0, fade1] = [c0 + third, c0 + 2 * third];
          const theirShare = (s: number) => {
            if (s <= fade0) return 1;
            if (s >= fade1) return 0;
            // GSAP's "sine.inOut", from 1 down to 0.
            const u = (s - fade0) / (fade1 - fade0);
            return 1 + (Math.cos(Math.PI * u) - 1) / 2;
          };
          let theirsAt = 0;
          const words = own?.querySelector<HTMLElement>("[data-el=chapter]");
          if (words)
            tl.fromTo(
              words,
              { opacity: 0 },
              { opacity: 1, ease: "sine.out", duration: third },
              c0 + 2 * third,
            );
          // Away over the ships (`EXPECTS_CHAPTER_AWAY`): the words, then
          // the box with its scrim; back, the box, then the words.
          if (own && words)
            for (const [o0, o1, b0, b1] of EXPECTS_CHAPTER_AWAY) {
              const om = (o0 + o1) / 2;
              tl.fromTo(
                words,
                { opacity: 1 },
                {
                  opacity: 0,
                  ease: "sine.in",
                  duration: om - o0,
                  immediateRender: false,
                },
                o0,
              );
              tl.fromTo(
                own,
                { opacity: 1 },
                {
                  opacity: 0,
                  ease: "sine.inOut",
                  duration: o1 - om,
                  immediateRender: false,
                },
                om,
              );
              if (b0 >= EXPECTS_LENGTH) continue;
              const bm = (b0 + b1) / 2;
              tl.fromTo(
                own,
                { opacity: 0 },
                {
                  opacity: 1,
                  ease: "sine.inOut",
                  duration: bm - b0,
                  immediateRender: false,
                },
                b0,
              );
              tl.fromTo(
                words,
                { opacity: 0 },
                {
                  opacity: 1,
                  ease: "sine.out",
                  duration: b1 - bm,
                  immediateRender: false,
                },
                bm,
              );
            }
          const chapterScrim = own?.querySelector<HTMLElement>(
            "[data-el=scrim-chapter]",
          );
          if (chapterScrim)
            for (const [up0, up1, down0, down1] of CHAPTER_BRIGHT) {
              tl.fromTo(
                chapterScrim,
                { opacity: CHAPTER_SCRIM },
                {
                  opacity: CHAPTER_SCRIM_BRIGHT,
                  ease: "sine.inOut",
                  duration: up1 - up0,
                  immediateRender: false,
                },
                up0,
              );
              if (down0 < EXPECTS_LENGTH)
                tl.to(
                  chapterScrim,
                  {
                    opacity: CHAPTER_SCRIM,
                    ease: "sine.inOut",
                    duration: down1 - down0,
                  },
                  down0,
                );
            }
          const card = el.querySelector<HTMLElement>("[data-el=card]");
          const cardScrim = el.querySelector<HTMLElement>("[data-el=scrim]");
          const hour = el.querySelector<HTMLElement>("[data-el=hour]");
          for (const target of [card, cardScrim]) {
            if (!target) continue;
            tl.fromTo(
              target,
              { opacity: 0 },
              {
                opacity: 1,
                ease: "sine.out",
                duration: EXPECTS_CARD.in[1] - EXPECTS_CARD.in[0],
              },
              EXPECTS_CARD.in[0],
            );
            // Away round the Redoutable's quarter, and back (`EXPECTS_CARD_GAP`).
            const [g0, g1, g2, g3] = EXPECTS_CARD_GAP;
            tl.fromTo(
              target,
              { opacity: 1 },
              {
                opacity: 0,
                ease: "sine.in",
                duration: g1 - g0,
                immediateRender: false,
              },
              g0,
            );
            tl.fromTo(
              target,
              { opacity: 0 },
              {
                opacity: 1,
                ease: "sine.out",
                duration: g3 - g2,
                immediateRender: false,
              },
              g2,
            );
            tl.to(
              target,
              {
                opacity: 0,
                ease: "sine.in",
                duration: EXPECTS_CARD.out[1] - EXPECTS_CARD.out[0],
              },
              EXPECTS_CARD.out[0],
            );
          }
          for (const [id, [a, b, c, d]] of Object.entries(EXPECTS_CAPTIONS) as [
            ExpectsCaption,
            readonly [number, number, number, number],
          ][]) {
            const caption = el.querySelector<HTMLElement>(
              `[data-caption=${id}]`,
            );
            if (!caption) continue;
            tl.fromTo(
              caption,
              { opacity: 0 },
              { opacity: 1, ease: "sine.out", duration: b - a },
              a,
            );
            tl.to(caption, { opacity: 0, ease: "sine.in", duration: d - c }, c);
          }
          tl.set({}, {}, EXPECTS_LENGTH);

          // The director: loaded and made as the reader nears scene 3's end
          // (or lands past it), then drawn every frame its stage shows.
          let director: ExpectsDirector | null = null;
          let loading = false;
          let failed = false;
          let disposed = false;
          let held: number | null = null;
          let benching = false;
          let shownHour = -1;
          let reported = -1;
          let warm = false;
          // The scene's draw in a frame: the director's own. While a
          // measurement's record is on (`__expects.record`, the night's
          // chain: scripts/dev/expects-measure.mjs) it is the same draw
          // timed, each draw's start and its main-thread milliseconds put
          // in a buffer made when the record begins; off, nothing of the
          // record is in the frame (session 101, the owner's order: the
          // hook costs nothing outside a measurement).
          const plainDraw = (d: ExpectsDirector, s: number, t: number) =>
            d.draw(s, t);
          let drawFrame = plainDraw;
          let recorded: (() => number[]) | null = null;
          const size = () => {
            director?.resize(
              window.innerWidth,
              window.innerHeight,
              window.devicePixelRatio,
            );
          };
          // The record of the stage's making (`slices.ts`): its slices and
          // its slowest steps, for the checks.
          const made: SliceLog = sliceLog();
          // This scene's own WebGL context, made now, as the page starts
          // (`context.ts`). None where there is no WebGL: the scene goes to
          // its stills by scene 2's word, or as its stage fails to start.
          {
            const t0 = performance.now();
            try {
              expectsContext(
                canvas,
                window.innerWidth,
                window.innerHeight,
                window.devicePixelRatio,
              );
            } catch {
              // No context: the stage's renderer will say so.
            }
            made.slow.push(["the context", performance.now() - t0]);
          }
          // The stills' mode (see the head of this file): the stage let go,
          // the crossfade mounted under the scene's own text, which runs on.
          let stills = false;
          const toStills = () => {
            if (stills) return;
            stills = true;
            el.dataset.mode = "stills";
            canvas.style.opacity = "0";
            const d = director;
            director = null;
            try {
              d?.dispose();
            } catch {
              // A lost context's renderer may throw on the way out: let it go.
            }
            setStillsShown(true);
          };
          // This scene's own context lost (a GPU reset, the browser's
          // limit): its stills at once, for good.
          const onLost = (event: Event) => {
            event.preventDefault();
            toStills();
          };
          canvas.addEventListener("webglcontextlost", onLost);
          const load = async () => {
            loading = true;
            try {
              await idle(400);
              const { ExpectsDirector } = await import("./director");
              if (disposed || stills) return;
              await idle(400);
              if (disposed || stills) return;
              // The renderer's start and its first size, timed into the
              // making's record: on the context made as the page started
              // they wait for nothing (`context.ts`).
              const t0 = performance.now();
              const d = new ExpectsDirector(canvas);
              director = d;
              const t1 = performance.now();
              made.slow.push(["the renderer", t1 - t0]);
              size();
              made.slow.push(["the size", performance.now() - t1]);
              await d.prepare(made);
              endLog(made);
            } catch (err) {
              if (!disposed && !stills) {
                failed = true;
                console.error(err);
              }
            }
          };
          window.addEventListener("resize", size);

          const st = () => driver.scrollTrigger;
          const tick = (time: number) => {
            // Where scene 3 can't start, scene 2's pin ends with its own
            // story: this scene's wrapper takes no room then, and the closing
            // card follows scene 2 as it did.
            if (roadHandoff.tail === 0 && outer.style.display === "block") {
              lay(false);
              canvas.style.opacity = "0";
              ScrollTrigger.refresh();
              return;
            }
            if (outer.style.display !== "block") return;
            // Its stills where its stage failed, or where scene 2 went to its
            // stills before this scene's stage was begun (no WebGL).
            if (!stills && (failed || (roadHandoff.stills && !loading)))
              toStills();
            const trigger = st();
            if (!trigger) return;
            const y = window.scrollY;
            const vh = window.innerHeight;
            const near =
              roadHandoff.screens > LOAD_AT || y > trigger.start - 2 * vh;
            if (!loading && !stills && near && roadHandoff.tail > 0)
              void load();
            // The screen as the driver stands, every frame, not only from its
            // updates: a refresh renders the driver with its events held, so
            // after a window's resize that kept the reader's place (the
            // trigger's progress the same, no scrub to follow) `screens` was
            // left where the refresh had passed through, 0, and the painting
            // and its text stayed unseen until the reader scrolled again
            // (session 105).
            follow();
            tl.time(screens);
            // Scene 3's marker while this scene's scroll has begun, and once
            // more as it comes back to its start (1, as scene 3 left it);
            // before that scene 3's own timeline lays it.
            if (theirs && screens !== theirsAt) {
              theirs.style.opacity = String(theirShare(screens));
              theirsAt = screens;
            }
            const minute = expectsClock(screens);
            // (`hourText`'s own five minutes.)
            const step = Math.ceil((11 * 60 + 40 + minute) / 5 - 0.5);
            if (hour && step !== shownHour) {
              hour.textContent = hourText(minute);
              shownHour = step;
            }
            if (screens > 0 || reported > 0) {
              reportProgress("expects", screens / EXPECTS_LENGTH);
              reported = screens;
            }
            const d = director;
            if (!d?.ready || failed) {
              canvas.style.opacity = "0";
              return;
            }
            // Once made, one frame drawn unseen: the shadow maps' pass
            // compiled (every other program is, as the stage is made:
            // `ExpectsStage.compilePrograms`), the first textures sent and
            // the far ships' drawings asked for before the reader comes.
            if (!warm) {
              warm = true;
              const t0 = performance.now();
              d.warm(held ?? time);
              made.slow.push(["the first frame", performance.now() - t0]);
            }
            const [a0, a1] = JOIN.alive;
            const shown = y >= trigger.start - vh && y <= trigger.end + vh;
            const alive = Math.min(1, Math.max(0, (screens - a0) / (a1 - a0)));
            const k = alive * alive * (3 - 2 * alive);
            canvas.style.opacity = shown ? String(k) : "0";
            if (!shown || k <= 0 || benching) {
              // A far drawings' set on its way to the GPU goes on without
              // the stage drawn (`ExpectsStage.pump`).
              if (!benching) d.stage.pump();
              return;
            }
            drawFrame(d, screens, held ?? time);
          };
          gsap.ticker.add(tick);

          // The hooks for the checks (scripts/dev/expects-check.mjs).
          window.__expects = {
            get ready() {
              return !!director?.ready && !director.stage.drawing;
            },
            get failed() {
              return failed;
            },
            state: () => ({
              screens,
              minute: expectsClock(screens),
              loaded: !!director,
              drawing: director?.stage.drawing ?? false,
              opacity: Number(canvas.style.opacity || 0),
              mode: stills ? "stills" : "stage",
            }),
            // The stills and the screens they are rendered at
            // (tests/e2e/stills.spec.ts, "one still per beat of scene 4").
            stills: () =>
              EXPECTS_STILLS.map(({ id, at, captions }) => ({
                id,
                at,
                captions: captions.map((c) => ({
                  id: c,
                  whole: [EXPECTS_CAPTIONS[c][1], EXPECTS_CAPTIONS[c][2]] as [
                    number,
                    number,
                  ],
                })),
              })),
            scrollFor: (s: number) =>
              (st()?.start ?? 0) + s * window.innerHeight,
            hold: (t: number | null) => {
              held = t;
            },
            boxes: () => director?.stage.shipBoxes() ?? [],
            farBoxes: () => director?.stage.farBoxes() ?? [],
            hideShips: (on: boolean) => {
              if (director) director.stage.hideShips = on;
            },
            stats: () => director?.stage.stats() ?? null,
            made: () => made,
            view: (s: number) => director?.viewAt(s) ?? null,
            load: () => {
              if (!loading && !stills) void load();
            },
            flags: () => director?.stage.flags() ?? [],
            hideFlags: (which: "all" | readonly string[] | null) =>
              director?.stage.hideFlags(which),
            land: () => {
              driver.scrollTrigger?.getTween()?.progress(1);
            },
            rough: async (frames: number) => {
              const d = director;
              if (!d?.ready) return null;
              benching = true;
              try {
                return await benchFrames(
                  d.stage.renderer.getContext() as WebGL2RenderingContext,
                  (t) => d.draw(screens, held ?? t),
                  frames,
                );
              } finally {
                benching = false;
              }
            },
            record: (on: boolean, draws = 20000) => {
              if (on) {
                const buf = new Float64Array(2 * draws);
                let n = 0;
                drawFrame = (d, s, t) => {
                  const t0 = performance.now();
                  d.draw(s, t);
                  if (2 * n < buf.length) {
                    buf[2 * n] = t0;
                    buf[2 * n + 1] = performance.now() - t0;
                    n++;
                  }
                };
                recorded = () => Array.from(buf.subarray(0, 2 * n));
                return null;
              }
              drawFrame = plainDraw;
              const out = recorded?.() ?? [];
              recorded = null;
              return out;
            },
          };

          return () => {
            disposed = true;
            gsap.ticker.remove(tick);
            window.removeEventListener("resize", size);
            canvas.removeEventListener("webglcontextlost", onLost);
            director?.dispose();
            director = null;
            tl.kill();
            if (theirs) theirs.style.opacity = "";
            delete el.dataset.mode;
            stills = false;
            setStillsShown(false);
            lay(false);
            delete window.__expects;
          };
        },
      );
      return () => mm.revert();
    },
    { scope: root },
  );

  return (
    <div
      ref={wrapper}
      data-scene-wrapper="expects"
      // Laid over the tail of scene 2's pin by the effect above; with
      // reduced motion and on the fallback it never shows.
      className="pointer-events-none relative z-1 hidden"
    >
      <section
        ref={root}
        id="expects"
        data-scene="expects"
        aria-labelledby="expects-title"
        className="sticky top-0 h-screen w-full overflow-hidden"
      >
        <div aria-hidden="true" className="absolute inset-0">
          <canvas
            ref={canvasRef}
            className="absolute inset-0 block h-full w-full opacity-0"
          />
          {/* Its stills where the painting can't run (layers/ExpectsStills.tsx). */}
          {stillsShown ? (
            <ExpectsStills variant="crossfade" screens={readScreens} />
          ) : null}
        </div>
        <div data-layer="text" className="pointer-events-none absolute inset-0">
          {/* Under the card, as scene 2's (layers/RoadText.tsx). */}
          <div
            data-el="scrim"
            aria-hidden="true"
            className="absolute bottom-0 left-0 h-[46vh] w-[min(82vw,150vh)] opacity-0"
            style={{
              background:
                "radial-gradient(ellipse 72% 88% at 16% 100%, rgba(11,17,23,0.56) 0%, rgba(11,17,23,0.36) 44%, rgba(11,17,23,0) 80%)",
            }}
          />
          <div
            data-el="chapter-box"
            className="absolute top-[4.6vh] left-[4.6vw] text-[clamp(14px,2vh,21px)] leading-none opacity-0"
          >
            <div
              data-el="scrim-chapter"
              aria-hidden="true"
              className="absolute"
              style={{
                inset: CHAPTER_INSET,
                opacity: CHAPTER_SCRIM,
                ...softPatch(CHAPTER_PEAK, CHAPTER_FALLS),
              }}
            />
            <h2
              id="expects-title"
              data-el="chapter"
              className="relative font-normal text-ink"
            >
              {expectsContent.chapter}
            </h2>
          </div>
          {/* The card, as scene 3's: the date line with the hour, and the
              captions under it, one at a time. */}
          <div
            data-el="card"
            className="absolute bottom-[6.2vh] left-[4.6vw] w-[min(80vh,58vw)] opacity-0"
          >
            <p
              data-el="dateline"
              aria-hidden="true"
              className="mb-[1vh] text-[clamp(14px,2vh,21px)] leading-snug text-ink [font-variant-numeric:lining-nums_tabular-nums]"
            >
              {expectsContent.date}
              <span data-el="hour">{hourText(0)}</span>
            </p>
            <div className="relative h-[5.8em] text-[clamp(16px,2.35vh,27px)] leading-[1.45]">
              {(
                Object.entries(expectsContent.captions) as [
                  ExpectsCaption,
                  string,
                ][]
              ).map(([id, text]) => (
                <p
                  key={id}
                  data-caption={id}
                  className="absolute top-0 left-0 max-w-[30em] text-ink opacity-0"
                >
                  {text}
                </p>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

declare global {
  interface Window {
    /** Scene 4's hooks for the checks (scripts/dev/expects-check.mjs). */
    __expects?: {
      readonly ready: boolean;
      readonly failed: boolean;
      state: () => {
        screens: number;
        minute: number;
        loaded: boolean;
        drawing: boolean;
        opacity: number;
        /** "stills": the scene over its stills (no WebGL, its stage failed or its context lost). */
        mode: "stage" | "stills";
      };
      /** The stills, the screens they are rendered at, and their captions with the screens where each stands whole. */
      stills: () => {
        id: string;
        at: number;
        captions: { id: string; whole: [number, number] }[];
      }[];
      scrollFor: (screens: number) => number;
      hold: (time: number | null) => void;
      boxes: () => {
        id: string;
        box: [number, number, number, number];
        range: number;
      }[];
      /** Each far ship's drawing's opaque box on the screen, CSS px. */
      farBoxes: () => { id: string; box: [number, number, number, number] }[];
      /** Draw the frames without the ships (the checks find their silhouettes by difference). */
      hideShips: (on: boolean) => void;
      stats: () => ReturnType<ExpectsDirector["stage"]["stats"]> | null;
      /** The record of the stage's making in slices (`slices.ts`): when it began and ended, its slices, its slowest steps. */
      made: () => SliceLog;
      view: (screens: number) => ReturnType<ExpectsDirector["viewAt"]> | null;
      load: () => void;
      /** Each of her signal flags as last drawn: how far up its hoist stands, its part over the rail, whether it is drawn, its box in CSS px (scripts/dev/expects-flags.mjs). */
      flags: () => ReturnType<ExpectsDirector["stage"]["flags"]>;
      /** Draw the frames without her signal flags ("all"), without some (their ids), or with all (null). */
      hideFlags: (which: "all" | readonly string[] | null) => void;
      /** The scrub brought to the scroll's place at once (the checks step the scroll and need not wait for it to catch up). */
      land: () => void;
      /** The frame at the scroll's place drawn `frames` times and timed on the GPU and the main thread (rough, by day: `scripts/dev/expects-frames.mjs`; never a measurement that counts). */
      rough: (frames: number) => Promise<BenchResult | null>;
      /** The night's chain (scripts/dev/expects-measure.mjs): true begins a record of the scene's own draws (room for `draws`); false ends it and gives each draw's start (performance.now) and main-thread ms, in pairs. */
      record: (on: boolean, draws?: number) => number[] | null;
    };
  }
}
