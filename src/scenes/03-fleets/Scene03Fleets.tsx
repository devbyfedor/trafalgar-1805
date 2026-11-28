"use client";

import { useRef, useState } from "react";
import { textItalicFace } from "@/fonts";
import { reportProgress } from "@/lib/debug";
import { gsap, useGSAP } from "@/lib/gsap";
import { DESKTOP_QUERY, REDUCED_MOTION_QUERY } from "@/lib/media";
import { type Falls, softPatch } from "../02-road/ink";
import type { RoadStage } from "../02-road/stage";
import { FLEETS_LENGTH, ROAD_HANDOFF, roadHandoff } from "../handoff";
import {
  FLEETS_BEATS,
  FLEETS_CAPTIONS,
  FLEETS_CARD_OUT,
  fleetsClock,
} from "./beats";
import type { LeafDress, ShipCard } from "./cards/model";
import { LEAF_WIDTH_EM, leafEm, ShipCardLeaf } from "./cards/ShipCardLeaf";
import { CARD_SHARE } from "./cards/view";
import { type FleetsCaption, fleetsContent, hourText } from "./content";
import type { FleetsDirector } from "./director";
import type { FleetsHooks } from "./hooks";

/**
 * Scene 3, "The fleets and the plan" (docs/scene-03-brief.md; docs/
 * decisions.md, "Scene 3, A4 part 1"): the morning of 21 October from
 * scene 2's last frame to the minutes before the first gun.
 *
 * It has no canvas and no pin of its own. Scene 2's pin runs on through
 * this scene's scroll with its chart held in place (scenes/handoff.ts), and
 * this scene's stage, an empty box with the scene's own text (its chapter
 * marker, and its card: the date line with the hour and the captions,
 * which takes the place of scene 2's early in the join), sticks over
 * it for as long: its wrapper is pulled up over the tail of scene 2's pin,
 * as scene 2's is over scene 1's. The chart is drawn on from scene 2's last
 * frame by this scene's director (`director.ts`), which scene 2's frame
 * loop calls once the scroll is past scene 2's own story. The director and
 * all it needs load as a chunk of their own once scene 2's chart runs, and
 * the drawings' atlas is made only as the reader nears scene 2's end.
 *
 * With reduced motion, on the fallback screen and where the chart can't
 * run there is nothing of the scene yet: its stills and its list of ships
 * are stage B's. Its wrapper is hidden until its director draws on scene
 * 2's chart; where the chart can't run (no WebGL, its context lost for
 * good) or this scene's code fails to load, it stays hidden and scene 2's
 * pin ends with its own story, so the closing card follows scene 2's last
 * frame as before (stage A's review, 2.1; handoff.ts, `tail`).
 */

/** The chapter marker's scrim, as scene 2's hugs its marker (layers/RoadText.tsx). */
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
/** Its strength under this scene's marker: scene 2's in its last frame, which this one takes up (not yet measured over this scene's views: stage B's contrast). */
const CHAPTER_SCRIM = 0.68;
const CHAPTER_SCRIM_LAND = 0.88;
/** On the way down from the chart, the dawn's horizon under the marker. */
const CHAPTER_SCRIM_DOWN = 0.82;
/** Through the close-ups (A4 part 3): the screens at which it comes up to this strength and from which it goes back. */
const CHAPTER_SCRIM_CLOSE = 1;
const CHAPTER_CLOSE: readonly (readonly [number, number])[] = [
  [11.85, 13.45],
  [14.7, 16.95],
];

/**
 * A ship's card beside her (stage B, B2 part 3; docs/decisions.md, "Scene
 * 3, stage B: B2 part 3, the card"): the clear water between her drawing's
 * box and her leaf, in the leaf's ems; where the leaf's middle stands in the
 * frame's height; how long her drawing is waited for before the leaf is laid
 * by her place and size alone, frames; and the most turns the camera makes
 * to bring her and her leaf into the frame's middle.
 */
const LEAF_GAP_EM = 1.7;
const LEAF_MIDDLE = 0.5;
const LEAF_WAIT = 180;
const LEAF_TURNS = 6;
/** Her drawing's box is at rest once it has stood within LEAF_STILL_PX (CSS px, each side) for this many frames. */
const LEAF_STEADY = 6;
const LEAF_STILL_PX = 0.25;
/**
 * The samples (B2 part 3 only; they go in part 4, with the click and the
 * fly-to): `?card=<a ship of the line's id>` in the page's address opens
 * that ship's card at once, the scroll set at this screen of the review
 * (the clock at 11.00) and the camera in the fly-to's last view of her;
 * `&leaf=cartouche` dresses the leaf as a cartouche (`cards/model.ts`,
 * `LeafDress`).
 */
const SAMPLE_SCREEN = 11;

/** Waits for the browser to be idle, or `timeout` ms at most. */
function idle(timeout: number): Promise<void> {
  return new Promise((resolve) => {
    if ("requestIdleCallback" in window)
      window.requestIdleCallback(() => resolve(), { timeout });
    else setTimeout(resolve, Math.min(timeout, 300));
  });
}

export function Scene03Fleets() {
  const wrapper = useRef<HTMLDivElement>(null);
  const root = useRef<HTMLElement>(null);
  // A ship's card: the one shown and its dress, its leaf's element, and the
  // scene's own way of closing it (set by the effect below).
  const [carded, setCarded] = useState<{
    card: ShipCard;
    dress: LeafDress;
  } | null>(null);
  const leaf = useRef<HTMLDivElement>(null);
  const closer = useRef<() => void>(() => {});

  useGSAP(
    () => {
      const el = root.current;
      const outer = wrapper.current;
      if (!el || !outer) return;
      const mm = gsap.matchMedia();
      mm.add(
        { desktop: DESKTOP_QUERY, reduceMotion: REDUCED_MOTION_QUERY },
        (context) => {
          const { desktop, reduceMotion } = context.conditions ?? {};
          if (!desktop || reduceMotion) return;

          // Over the tail of scene 2's pin: this scene's screens and the
          // stage's own height.
          outer.style.marginTop = `${-(FLEETS_LENGTH + 1) * 100}vh`;
          outer.style.height = `${(FLEETS_LENGTH + 1) * 100}vh`;

          // The scene's text by its scroll: a timeline whose time is the
          // scroll's screen, set each frame from scene 2's scrubbed scroll.
          const own = el.querySelector<HTMLElement>("[data-el=chapter-box]");
          const theirs =
            document
              .querySelector<HTMLElement>(ROAD_HANDOFF.section)
              ?.querySelector<HTMLElement>(ROAD_HANDOFF.chapter)
              ?.parentElement ?? null;
          const tl = gsap.timeline({
            paused: true,
            defaults: { ease: "none" },
          });
          // The chapter marker changes while scene 2's last frame is held:
          // scene 2's out, then this scene's in, in its place. The scrim
          // under it does not change with it: this scene's box (its scrim)
          // comes in as scene 2's goes out, the two shares summing to one
          // (a cosine and its complement), and this scene's words come in
          // on it after. (With the box and its words as one, the words at a
          // third of their strength stood on a third of the scrim: 2.60:1
          // at screen 0.35.)
          const [, joinEnd] = FLEETS_BEATS.join;
          if (theirs)
            tl.fromTo(
              theirs,
              { opacity: 1 },
              { opacity: 0, ease: "sine.in", duration: joinEnd * 0.4 },
              joinEnd * 0.12,
            );
          if (own) {
            tl.fromTo(
              own,
              { opacity: 0 },
              { opacity: 1, ease: "sine.in", duration: joinEnd * 0.4 },
              joinEnd * 0.12,
            );
            const words = own.querySelector<HTMLElement>("[data-el=chapter]");
            if (words)
              tl.fromTo(
                words,
                { opacity: 0 },
                { opacity: 1, ease: "sine.out", duration: joinEnd * 0.4 },
                joinEnd * 0.5,
              );
          }
          // Its scrim: under the low views' sky as in scene 2's last frame;
          // stronger over the views from above, where the pale land of Cape
          // Trafalgar lies under the marker (scene 2's strength over land).
          const scrim = el.querySelector<HTMLElement>(
            "[data-el=scrim-chapter]",
          );
          if (scrim) {
            const [wearFrom] = FLEETS_BEATS.wear;
            const [reviewFrom] = FLEETS_BEATS.review;
            // On the way down the dawn's bright horizon passes under the
            // marker (4.40:1 at screen 1.6 with the join's strength).
            tl.fromTo(
              scrim,
              { opacity: CHAPTER_SCRIM },
              {
                opacity: CHAPTER_SCRIM_DOWN,
                ease: "sine.inOut",
                duration: 0.5,
                immediateRender: false,
              },
              0.9,
            );
            tl.to(
              scrim,
              { opacity: CHAPTER_SCRIM, ease: "sine.inOut", duration: 0.6 },
              2.3,
            );
            // (From before the camera rises: the morning's horizon was
            // under it at the wear's first screen, 4.46:1.)
            tl.fromTo(
              scrim,
              { opacity: CHAPTER_SCRIM },
              {
                opacity: CHAPTER_SCRIM_LAND,
                ease: "sine.inOut",
                duration: 0.9,
                immediateRender: false,
              },
              wearFrom - 0.7,
            );
            // (Held over the review's way down, from the plan's view from
            // the south-south-west: the coast lay under the marker at screen
            // 9.7, 4.46:1, while the scrim came back from reviewFrom.)
            tl.to(
              scrim,
              { opacity: CHAPTER_SCRIM, ease: "sine.inOut", duration: 0.6 },
              reviewFrom + 0.5,
            );
            // Through the two close-ups, and the way from the Santísima
            // Trinidad's bow into the approach: pale sails and the forenoon's
            // sky lie under the marker (3.16:1 at screen 12.2 and 3.40:1
            // through the Trinidad's closest view with the pass's strength).
            for (const [up, down] of CHAPTER_CLOSE) {
              tl.fromTo(
                scrim,
                { opacity: CHAPTER_SCRIM },
                {
                  opacity: CHAPTER_SCRIM_CLOSE,
                  ease: "sine.inOut",
                  duration: 0.25,
                  immediateRender: false,
                },
                up,
              );
              tl.to(
                scrim,
                { opacity: CHAPTER_SCRIM, ease: "sine.inOut", duration: 0.3 },
                down,
              );
            }
          }
          // The card: scene 2's stands through the join with its date line
          // ("21 October 1805", no caption at its end); this scene's takes
          // its place in one step, the same words in the same place, once
          // the join's first frames are past and before the chapter marker
          // begins to change; then the hour comes in after the date.
          const theirCard =
            document
              .querySelector<HTMLElement>(ROAD_HANDOFF.section)
              ?.querySelector<HTMLElement>(ROAD_HANDOFF.card) ?? null;
          const card = el.querySelector<HTMLElement>("[data-el=card]");
          const hour = el.querySelector<HTMLElement>("[data-el=hour]");
          const swap = joinEnd * 0.11;
          if (card) {
            if (theirCard)
              tl.fromTo(
                theirCard,
                { opacity: 1 },
                { opacity: 0, duration: 1e-4, immediateRender: false },
                swap,
              );
            tl.fromTo(
              card,
              { opacity: 0 },
              { opacity: 1, duration: 1e-4, immediateRender: false },
              swap,
            );
            // Out, the date line with the approach's caption, before the
            // camera's last turn brings a British ship under it on a wide
            // screen (beats.ts, FLEETS_CARD_OUT).
            const [outFrom, outTo] = FLEETS_CARD_OUT;
            tl.fromTo(
              card,
              { opacity: 1 },
              {
                opacity: 0,
                ease: "sine.in",
                duration: outTo - outFrom,
                immediateRender: false,
              },
              outFrom,
            );
          }
          if (hour)
            tl.fromTo(
              hour,
              { opacity: 0 },
              { opacity: 1, ease: "sine.out", duration: joinEnd * 0.4 },
              joinEnd * 0.5,
            );
          // The captions: in as each beat's camera comes to rest, out
          // before the next.
          for (const [id, [a, b, c, d]] of Object.entries(FLEETS_CAPTIONS) as [
            FleetsCaption,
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
            if (d > c)
              tl.to(
                caption,
                { opacity: 0, ease: "sine.in", duration: d - c },
                c,
              );
          }
          tl.set({}, {}, FLEETS_LENGTH);
          // The scene on the page only while its director draws: hidden, it
          // leaves scene 2's own text as scene 2 has it.
          let shown = false;
          const show = (on: boolean) => {
            if (on === shown) return;
            shown = on;
            outer.style.display = on ? "block" : "";
            if (on) return;
            tl.time(0);
            if (theirs) theirs.style.opacity = "";
            if (theirCard) theirCard.style.opacity = "";
          };
          // A ship's card (stage B, B2 part 3; `cards/ShipCardLeaf.tsx`).
          // While one is open the camera stands in the card's view of her
          // (`director.openCard`), and the beat's caption and the date line
          // go out, with scene 2's scrims under them, to come back as it
          // closes (the owner's decision 2 of 28 November 2026): by a share
          // of their own, over the timeline's, which is not touched. The
          // leaf is laid once her drawing made for that view shows: beside
          // her to the right, clear of her drawing's box by LEAF_GAP_EM, the
          // two together in the frame's middle (the camera turned by what is
          // wanting), never beyond the frame; then it comes in.
          const inner = el.querySelector<HTMLElement>("[data-el=card-inner]");
          const theirScrims = Array.from(
            document
              .querySelector<HTMLElement>(ROAD_HANDOFF.section)
              ?.querySelectorAll<HTMLElement>(
                "[data-el=scrim], [data-el=scrim-deep]",
              ) ?? [],
          );
          const ground = { shown: 1 };
          const setGround = () => {
            const whole = ground.shown >= 0.999;
            if (inner) inner.style.opacity = whole ? "" : `${ground.shown}`;
            for (const scrim of theirScrims)
              scrim.style.filter = whole ? "" : `opacity(${ground.shown})`;
          };
          let opened: {
            id: string;
            index: number;
            panPx: number;
            placed: boolean;
            waited: number;
            turns: number;
            /** Her drawing's box as last read, and for how many frames it has stood so. */
            box: number[];
            steady: number;
          } | null = null;
          const shipBox = [0, 0, 0, 0];
          // (Declared below: the scene's own text measured for the plan's lettering.)
          let remeasure = () => {};
          const firstPan = () => {
            const em = leafEm(window.innerHeight);
            return ((LEAF_GAP_EM + LEAF_WIDTH_EM) * em) / 2;
          };
          const openLeaf = (
            which: ShipCard,
            index: number,
            dress: LeafDress,
          ) => {
            if (!director) return false;
            const panPx = firstPan();
            if (!director.openCard(index, panPx)) return false;
            // (Another ship's leaf, if one is open, goes at once: the new
            // one comes in once it is laid.)
            const leafEl = leaf.current;
            if (leafEl) {
              gsap.killTweensOf(leafEl);
              leafEl.style.opacity = "0";
            }
            opened = {
              id: which.id,
              index,
              panPx,
              placed: false,
              waited: 0,
              turns: 0,
              box: [Number.NaN, Number.NaN, Number.NaN, Number.NaN],
              steady: 0,
            };
            setCarded({ card: which, dress });
            gsap.to(ground, {
              shown: 0,
              duration: 0.3,
              ease: "sine.inOut",
              overwrite: true,
              onUpdate: setGround,
            });
            return true;
          };
          const closeLeaf = () => {
            if (!opened) return;
            opened = null;
            director?.closeCard();
            const leafEl = leaf.current;
            if (leafEl)
              gsap.to(leafEl, {
                opacity: 0,
                duration: 0.2,
                ease: "sine.in",
                overwrite: true,
                onComplete: () => {
                  if (!opened) setCarded(null);
                },
              });
            else setCarded(null);
            gsap.to(ground, {
              shown: 1,
              duration: 0.35,
              ease: "sine.inOut",
              overwrite: true,
              onUpdate: setGround,
            });
            remeasure();
          };
          closer.current = closeLeaf;
          const placeLeaf = () => {
            const o = opened;
            const leafEl = leaf.current;
            if (!o || o.placed || !leafEl || !director) return;
            // (Her own leaf, not the last ship's still on the page.)
            if (leafEl.getAttribute("data-ship") !== o.id) return;
            const W = el.clientWidth;
            const H = el.clientHeight;
            const cw = leafEl.offsetWidth;
            const ch = leafEl.offsetHeight;
            if (!(cw > 0 && ch > 0)) return;
            const em =
              Number.parseFloat(getComputedStyle(leafEl).fontSize) || leafEm(H);
            const known = director.cardBox(shipBox);
            if (known && o.waited < LEAF_WAIT) {
              // Her box at rest: where it has stood for LEAF_STEADY frames.
              // A drawing eases from her glyph's size and place to her own,
              // and from one view to the next; and the frame just read may
              // be the one drawn before the camera's last turn. (Read too
              // soon, a card opened a second time lay half its gap from her:
              // the Victory's at 2560×1440, session 72's check of all 60.)
              let moved = false;
              for (let k = 0; k < 4; k++) {
                if (!(Math.abs(shipBox[k] - o.box[k]) <= LEAF_STILL_PX))
                  moved = true;
                o.box[k] = shipBox[k];
              }
              o.steady = moved ? 0 : o.steady + 1;
              if (o.steady < LEAF_STEADY) {
                o.waited++;
                return;
              }
            }
            if (!known) {
              if (++o.waited < LEAF_WAIT) return;
              // Her drawing has not come (no painter, no cell for it): by
              // her place and her size as the card's view sets them.
              const ax = W / 2 - o.panPx;
              const truck = CARD_SHARE * H;
              shipBox[0] = ax - 0.8 * truck;
              shipBox[1] = 0.27 * H;
              shipBox[2] = ax + 0.8 * truck;
              shipBox[3] = 0.7 * H;
            }
            const gap = LEAF_GAP_EM * em;
            // She and her leaf together in the frame's middle: the camera
            // turns by what is wanting, and the next frame is read again.
            const off = (shipBox[0] + shipBox[2] + gap + cw) / 2 - W / 2;
            if (known && Math.abs(off) > 0.75 && o.turns < LEAF_TURNS) {
              o.panPx += off;
              o.turns++;
              o.steady = 0;
              director.openCard(o.index, o.panPx);
              return;
            }
            const margin = Math.max(16, 0.046 * H);
            const dpr = window.devicePixelRatio || 1;
            const snap = (v: number) => Math.round(v * dpr) / dpr;
            const left = snap(Math.min(W - margin - cw, shipBox[2] + gap));
            const top = snap(
              Math.min(
                H - margin - ch,
                Math.max(margin, LEAF_MIDDLE * H - ch / 2),
              ),
            );
            leafEl.style.left = `${left}px`;
            leafEl.style.top = `${top}px`;
            // The ships' names keep clear of the leaf, as of the scene's card.
            director.setText(0, left, top, left + cw, top + ch);
            o.placed = true;
            gsap.to(leafEl, {
              opacity: 1,
              duration: 0.35,
              ease: "sine.out",
              overwrite: true,
            });
          };
          // (Until part 4's Escape, with the glide back: the card closes.)
          const onKey = (event: KeyboardEvent) => {
            if (event.key === "Escape" && opened) closeLeaf();
          };
          window.addEventListener("keydown", onKey);
          let shownHour = Number.NaN;
          // The scene's progress for the debug overlay once the reader has
          // come into it, and its 0 once on the way back, as scene 2 reports
          // from its pin: its line does not show before (stage A's review,
          // 2.5: "fleets p 0.000" stood in scene 1's overlay).
          let reported = 0;
          const tick = () => {
            if (!shown) return;
            const screens = roadHandoff.screens;
            tl.time(screens);
            // The date line's hour runs with the story's clock, by five
            // minutes (as `hourText` rounds it); its text made only when that
            // changes (no string a frame: stage A's review, 4.1).
            const clock = fleetsClock(screens);
            const step = Math.round((clock * 60) / 5);
            if (hour && step !== shownHour) {
              hour.textContent = hourText(clock);
              shownHour = step;
            }
            if (screens > 0 || reported > 0) {
              reportProgress("fleets", screens / FLEETS_LENGTH);
              reported = screens;
            }
            // A card stands only over the scene's own frames: a reader who
            // has scrolled back into scene 2 with one open (the samples; from
            // part 4 the scroll is held) finds it closed.
            if (opened && director && !director.active) closeLeaf();
            if (opened && !opened.placed) placeLeaf();
          };
          gsap.ticker.add(tick);

          // The measurements' own settings in the page's address, held to what
          // a page can bear: a link from anyone reaches every reader, and
          // `?layers=60` asked the GPU for 960 MB, `?layers=10000000` hung
          // the tab making cells (stage A's review, 3.4). Integers where they
          // count things.
          const query = new URLSearchParams(window.location.search);
          const number = (
            name: string,
            least: number,
            most: number,
            whole = false,
          ): number | undefined => {
            const raw = query.get(name);
            if (raw === null || raw === "") return undefined;
            const value = Number(raw);
            if (!Number.isFinite(value)) return undefined;
            const held = Math.min(most, Math.max(least, value));
            return whole ? Math.round(held) : held;
          };
          let cancelled = false;
          let director: FleetsDirector | null = null;
          const release = (alive: boolean) => {
            closeLeaf();
            show(false);
            if (roadHandoff.takeover === director) roadHandoff.takeover = null;
            director?.dispose(alive);
            director = null;
            window.__fleets = undefined;
            (window as { __pass?: unknown }).__pass = undefined;
          };
          const attach = async (stage: RoadStage | null) => {
            release(false);
            if (!stage) return;
            // Scene 2's chart runs: this scene's chunk in idle time, its
            // evaluation and the director's making in tasks of their own.
            await idle(2500);
            if (cancelled || roadHandoff.stage !== stage) return;
            const [{ FleetsDirector }, { fleetsHooks }] = await Promise.all([
              import("./director"),
              import("./hooks"),
            ]);
            await idle(600);
            if (cancelled || roadHandoff.stage !== stage) return;
            director = new FleetsDirector(stage, {
              workers: number("workers", 1, 4, true),
              layers: number("layers", 1, 8, true),
              uploadMs: number("upload", 0.5, 8),
              noSea: query.has("nosea"),
              noPlan: query.has("noplan"),
              skip: number("skip", 0, 15, true),
              approach: number("approach", 0, 2),
            });
            roadHandoff.takeover = director;
            const hooks = fleetsHooks(director, stage);
            // The checks open and close a ship's card as the page does.
            hooks.openCard = (id, dress = "plate") => openById(id, dress);
            hooks.closeCard = closeLeaf;
            window.__fleets = hooks;
            // The pass script's name for them (the fleet pass lab's).
            (window as { __pass?: unknown }).__pass = hooks;
            show(true);
            measureText();
            // The cards' italic, asked for now: a leaf's first opening does
            // not show its heads in another face first.
            void document.fonts
              .load(`italic 16px ${textItalicFace.style.fontFamily}`)
              .catch(() => {});
            // A sample's card from the page's address (B2 part 3 only).
            const sample = query.get("card");
            if (sample)
              void openSample(
                sample,
                query.get("leaf") === "cartouche" ? "cartouche" : "plate",
                hooks,
              );
          };
          const openSample = async (
            id: string,
            dress: LeafDress,
            hooks: FleetsHooks,
          ) => {
            hooks.jump(SAMPLE_SCREEN / FLEETS_LENGTH);
            // Once the scene draws its own frames there, its layers made.
            await new Promise<void>((resolve) => {
              const wait = () => {
                if (cancelled || (director?.active && director.ready))
                  resolve();
                else requestAnimationFrame(wait);
              };
              wait();
            });
            if (cancelled) return;
            await openById(id, dress);
          };
          // A ship of the line's card by her id (the samples; the checks'
          // `__fleets.openCard`; part 4's click and the index will come here).
          const openById = async (id: string, dress: LeafDress) => {
            const { shipCards } = await import("./cards/card");
            const which = shipCards().find((c) => c.id === id);
            const index = director?.moves.ids.indexOf(id) ?? -1;
            if (!which || index < 0 || cancelled) return false;
            return openLeaf(which, index, dress);
          };
          // The scene's own text on the canvas (its card, its chapter
          // marker), which the plan's lettering keeps clear of: measured
          // once the scene shows and at each resize.
          const measureText = () => {
            if (!director || !shown) return;
            const host = el.getBoundingClientRect();
            ["[data-el=card]", "[data-el=chapter]"].forEach((selector, i) => {
              const box = el
                .querySelector<HTMLElement>(selector)
                ?.getBoundingClientRect();
              if (box)
                director?.setText(
                  i === 0 ? 0 : 1,
                  box.left - host.left,
                  box.top - host.top,
                  box.right - host.left,
                  box.bottom - host.top,
                );
            });
          };
          remeasure = measureText;
          // (A resize lays an open leaf again, by the new frame.)
          const onResize = () => {
            measureText();
            const o = opened;
            if (!o || !director) return;
            o.panPx = firstPan();
            o.placed = false;
            o.waited = 0;
            o.turns = 0;
            o.steady = 0;
            director.openCard(o.index, o.panPx);
          };
          window.addEventListener("resize", onResize);
          // This scene's chunk failed to load (or its director to start):
          // nothing of it, and scene 2's pin ends with its own story.
          const start = (stage: RoadStage | null) =>
            attach(stage).catch((error: unknown) => {
              if (cancelled) return;
              console.error("scene 3:", error);
              release(stage !== null && roadHandoff.stage === stage);
              roadHandoff.endTail?.();
            });
          roadHandoff.onStage = (stage) => void start(stage);
          if (roadHandoff.stage) void start(roadHandoff.stage);

          return () => {
            cancelled = true;
            window.removeEventListener("resize", onResize);
            window.removeEventListener("keydown", onKey);
            gsap.killTweensOf(ground);
            ground.shown = 1;
            setGround();
            gsap.ticker.remove(tick);
            roadHandoff.onStage = null;
            release(roadHandoff.stage !== null);
            tl.kill();
            if (theirs) theirs.style.opacity = "";
            if (theirCard) theirCard.style.opacity = "";
            outer.style.marginTop = "";
            outer.style.height = "";
            outer.style.display = "";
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
      data-scene-wrapper="fleets"
      // Hidden until its director draws (above); with reduced motion and on
      // the fallback it never shows.
      className="pointer-events-none relative z-1 hidden"
    >
      <section
        ref={root}
        id="fleets"
        data-scene="fleets"
        aria-labelledby="fleets-title"
        className="sticky top-0 h-screen w-full overflow-hidden"
      >
        <div data-layer="text" className="pointer-events-none absolute inset-0">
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
              id="fleets-title"
              data-el="chapter"
              className="relative font-normal text-ink"
            >
              {fleetsContent.chapter}
            </h2>
          </div>
          {/* The card, set as scene 2's (layers/RoadText.tsx): the date
              line at a fixed place (hidden from assistive technology, as
              scene 2's: the captions say the hours) and the captions under
              it, one at a time. Scene 2's scrim lies under it still. */}
          <div
            data-el="card"
            className="absolute bottom-[6.2vh] left-[4.6vw] w-[min(80vh,58vw)] opacity-0"
          >
            {/* (A box of its own for the date line and the captions: they
                go out together while a ship's card is open, by a share over
                the timeline's.) */}
            <div data-el="card-inner">
              <p
                data-el="dateline"
                aria-hidden="true"
                className="mb-[1vh] text-[clamp(14px,2vh,21px)] leading-snug text-ink [font-variant-numeric:lining-nums_tabular-nums]"
              >
                {fleetsContent.date}
                <span data-el="hour" className="opacity-0" />
              </p>
              <div className="relative h-[5.8em] text-[clamp(16px,2.35vh,27px)] leading-[1.45]">
                {(
                  Object.entries(fleetsContent.captions) as [
                    FleetsCaption,
                    string,
                  ][]
                ).map(([id, text]) => (
                  <p
                    key={id}
                    data-caption={id}
                    // (The plan's, with the memorandum's line, runs the card's
                    // whole width, so it is five lines and not six.)
                    className={`absolute top-0 left-0 text-ink opacity-0 ${id === "plan" ? "w-full" : "max-w-[30em]"}`}
                  >
                    {text}
                  </p>
                ))}
              </div>
            </div>
          </div>
          {/* A ship's card, beside her (laid and shown by the effect above). */}
          <ShipCardLeaf
            ref={leaf}
            card={carded?.card ?? null}
            dress={carded?.dress ?? "plate"}
            onClose={() => closer.current()}
          />
        </div>
      </section>
    </div>
  );
}

declare global {
  interface Window {
    /** Scene 3's hooks for the measurement scripts (hooks.ts); also as `__pass` on the site. */
    __fleets?: FleetsHooks;
  }
}
