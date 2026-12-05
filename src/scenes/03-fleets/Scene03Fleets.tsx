"use client";

import { useRef, useState } from "react";
import { textItalicFace } from "@/fonts";
import { reportProgress } from "@/lib/debug";
import { gsap, useGSAP } from "@/lib/gsap";
import { DESKTOP_QUERY, REDUCED_MOTION_QUERY } from "@/lib/media";
import { type Falls, softPatch } from "../02-road/ink";
import type { RoadStage } from "../02-road/stage";
import {
  FLEETS_LENGTH,
  FLEETS_STORY,
  ROAD_HANDOFF,
  roadHandoff,
} from "../handoff";
import {
  CARD_CLICKS,
  FLEETS_BEATS,
  FLEETS_CAPTIONS,
  FLEETS_CARD_OUT,
  fleetsClock,
} from "./beats";
import type { ShipCard } from "./cards/model";
import {
  LEAF_WIDTH_EM,
  layLeaf,
  leafEm,
  ShipCardLeaf,
} from "./cards/ShipCardLeaf";
import { CARD_SHARE } from "./cards/view";
import { type FleetsCaption, fleetsContent, hourText } from "./content";
import type { FleetsDirector } from "./director";
import type { FleetsHooks } from "./hooks";
import { type ShipIndex, shipIndex } from "./shiplist/controller";
import type { IndexGroup } from "./shiplist/entries";
import {
  focusCard,
  indexKey,
  leafTab,
  MODIFIER_KEYS,
  onWord,
  SCROLL_KEYS,
  unkey,
} from "./shiplist/keys";
import { CaptionText, IndexMarginWord } from "./shiplist/openers";
import { ShipIndexLeaf } from "./shiplist/ShipIndexLeaf";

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
 * Its wrapper is hidden until its director draws on scene 2's chart. Where
 * the chart can't run (no WebGL, its context lost for good) scene 2 goes to
 * its stills and keeps its pin's tail, and this scene's text runs by the
 * scroll as with the chart, over this scene's own stills in scene 2's stage
 * (stage B, B3 part 1; `layers/FleetsStills.tsx`; `toStills` below): its
 * `data-mode` is then "stills", the cards' hint is hidden (globals.css) and
 * nothing of the director loads; the index's running head and its leaf
 * stand there as with the chart, and a name opens her card at once in the
 * frame's middle, without the camera (B3 part 2). With reduced motion this
 * effect does nothing: the scene is its stills stacked with their captions
 * (`Scene03.tsx`), the index and the cards opened from the review's stills
 * (`shiplist/StillsIndex.tsx`). On the fallback screen there is nothing of
 * the scene; the ships' list stands there (`components/experience/
 * ShipList.tsx`). Only where this scene's own code fails to load does scene
 * 2's pin end with its own story, the closing card following scene 2's last
 * frame (stage A's review, 2.1; handoff.ts, `tail`).
 *
 * The index of the ships (stage B, B3 part 1; `shiplist/`): a leaf of the 60
 * ships of the line, opened by a word, through the review; a click on a name
 * flies to her and opens her card as a click on her does. The keyboard
 * (B3 part 2; `shiplist/keys.ts`, `onKey` below): Tab from the scene to that
 * word, the arrows through the names, Enter for her card and the flight,
 * Escape back, the focus where it was and shown.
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
 * A ship's card beside her (stage B, B2 parts 3 and 4; docs/decisions.md,
 * "Scene 3, stage B: B2 part 3, the card" and "B2 part 4"): the clear water
 * between her drawing's box and her leaf, in the leaf's ems; where the
 * leaf's middle stands in the frame's height; how long her drawing is waited
 * for, once the camera is there, before the leaf is laid by her place and
 * size alone, frames; and the most turns the camera makes after it has come
 * to rest to bring her and her leaf into the frame's middle, each only where
 * they stand over LEAF_OFF px (CSS) from it (her card's room is set by her
 * drawing's own box while she is flown to, so there is seldom one).
 */
const LEAF_GAP_EM = 1.7;
const LEAF_MIDDLE = 0.5;
const LEAF_WAIT = 180;
const LEAF_TURNS = 3;
const LEAF_OFF = 2;
/** Her drawing's box is at rest once it has stood within LEAF_STILL_PX (CSS px, each side) for this many frames. */
const LEAF_STEADY = 6;
const LEAF_STILL_PX = 0.25;
/**
 * As a card closes the caption, the date line and the chapter marker come
 * back from this share of the camera's glide back, over this share of it
 * (0.4 s and 0.35 s of a glide of 0.9 s; the glide's time is by how far the
 * ship is: `cards/view.ts`, `flySeconds`): as the camera comes back to them.
 */
const GROUND_BACK = 0.4 / 0.9;
const GROUND_IN = 0.35 / 0.9;
/**
 * Over the stills (no WebGL, or the chart's context lost for good; B3 part
 * 2): a card's leaf in and out, s (as the chart's: `placeLeaf`, `closeLeaf`);
 * the scene's text back as it goes, s; and how long the wheel must be still
 * after it has closed before the scroll is let go, s (as the index's).
 */
const STILL_LEAF_IN = 0.35;
const STILL_LEAF_OUT = 0.2;
const STILL_GROUND_IN = 0.35;
const STILL_RELEASE_S = 0.4;
/**
 * Under the open index, where its leaf would lie on the beat's caption: the
 * caption and the date line out as the leaf comes in, s, and back as it goes
 * (as the leaf's own fades, `shiplist/controller.ts`).
 */
const INDEX_ASIDE_OUT = 0.25;
const INDEX_ASIDE_BACK = 0.2;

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
  // A ship's card: the one shown, its leaf's element, and the scene's own
  // way of closing it (set by the effect below).
  const [carded, setCarded] = useState<ShipCard | null>(null);
  const leaf = useRef<HTMLDivElement>(null);
  const closer = useRef<() => void>(() => {});
  // The index of the ships (stage B, B3 part 1; `shiplist/`): its groups
  // while it is open, its leaf's element, its opening and closing (made by
  // the effect below).
  const [listed, setListed] = useState<IndexGroup[] | null>(null);
  const indexLeaf = useRef<HTMLDivElement>(null);
  const indexer = useRef<ShipIndex | null>(null);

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

          // Over the tail of scene 2's pin: this scene's screens, scene 4's
          // join after them (its marker stands there until scene 4 takes
          // it over, handoff.ts, EXPECTS_JOIN) and the stage's own height.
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
          // (The index's running head, opposite, has its scrim by the same
          // strengths: `shiplist/openers.tsx`.)
          const scrim = el.querySelectorAll<HTMLElement>(
            "[data-el=scrim-chapter], [data-el=scrim-index]",
          );
          if (scrim.length) {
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
          // The index's running head: in and out with
          // the review, where a click on a ship opens her card. Its scrim
          // in before its words and out after them, as the chapter
          // marker's (its words at half strength on half its scrim read
          // 4.03:1 at 1280×720).
          const indexBox = el.querySelector<HTMLElement>("[data-el=index-box]");
          const indexWord = indexBox?.querySelector<HTMLElement>(
            "[data-el=index-word]",
          );
          if (indexBox && indexWord) {
            const [from, to] = CARD_CLICKS;
            tl.fromTo(
              indexBox,
              { opacity: 0 },
              { opacity: 1, ease: "sine.in", duration: 0.15 },
              from,
            );
            tl.fromTo(
              indexWord,
              { opacity: 0 },
              { opacity: 1, ease: "sine.out", duration: 0.15 },
              from + 0.12,
            );
            tl.to(
              indexWord,
              { opacity: 0, ease: "sine.in", duration: 0.15 },
              to - 0.3,
            );
            tl.to(
              indexBox,
              { opacity: 0, ease: "sine.out", duration: 0.15 },
              to - 0.15,
            );
          }
          tl.set({}, {}, FLEETS_STORY);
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
          // A ship's card (stage B, B2 parts 3 and 4; `cards/ShipCardLeaf.tsx`;
          // docs/decisions.md, "Scene 3, stage B: B2 part 4"). A click on a
          // ship of the line in the review flies the camera to her card's
          // view (`director.openCard`) and opens her card; while it is open
          // the scroll is held, and the beat's caption, the date line and the
          // chapter marker go out, with scene 2's scrims under them, to come
          // back as it closes (the owner's decisions of 28 November 2026): by
          // a share of their own, over the timeline's, which is not touched.
          // The leaf is laid once the camera rests there and her drawing made
          // for that view shows: beside her to the right, clear of her
          // drawing's box by LEAF_GAP_EM, the two together in the frame's
          // middle, never beyond the frame; then it comes in and takes the
          // focus, on the card itself. Escape, "Close", a click
          // elsewhere or a turn of the wheel closes it: the camera glides
          // back to the scroll's view, and then the scroll goes on from where
          // it was. The keys that scroll a page scroll nothing while it is
          // open and close nothing (`onKey`). A click on another ship flies
          // on to her.
          const inner = el.querySelector<HTMLElement>("[data-el=card-inner]");
          const marker = el.querySelector<HTMLElement>(
            "[data-el=chapter-inner]",
          );
          const theirScrims = Array.from(
            document
              .querySelector<HTMLElement>(ROAD_HANDOFF.section)
              ?.querySelectorAll<HTMLElement>(
                "[data-el=scrim], [data-el=scrim-deep]",
              ) ?? [],
          );
          const indexInner = el.querySelector<HTMLElement>(
            "[data-el=index-inner]",
          );
          const ground = { shown: 1 };
          // The caption and the date line, with scene 2's scrims under
          // them, go also from under the open index where its leaf would lie
          // on them (at 1280×720, its rows opened to 24 px; before
          // publication, the owner's order of 1 December 2026): by a share
          // of their own, the lesser of the two counting.
          const aside = { shown: 1 };
          const setGround = () => {
            const whole = ground.shown >= 0.999;
            const share = whole ? "" : `${ground.shown}`;
            const text = Math.min(ground.shown, aside.shown);
            const textWhole = text >= 0.999;
            if (inner) inner.style.opacity = textWhole ? "" : `${text}`;
            if (marker) marker.style.opacity = share;
            if (indexInner) indexInner.style.opacity = share;
            for (const scrim of theirScrims)
              scrim.style.filter = textWhole ? "" : `opacity(${text})`;
          };
          const toAside = (to: number, duration: number) => {
            if (duration <= 0) {
              gsap.killTweensOf(aside);
              aside.shown = to;
              setGround();
              return;
            }
            if (aside.shown === to && !gsap.isTweening(aside)) return;
            gsap.to(aside, {
              shown: to,
              duration,
              ease: "sine.inOut",
              overwrite: true,
              onUpdate: setGround,
            });
          };
          // (A card's own share takes them as it opens; as it closes they
          // come back with the rest, whatever the index left.)
          const asideBack = () => {
            gsap.killTweensOf(aside);
            aside.shown = 1;
          };
          let opened: {
            id: string;
            index: number;
            panPx: number;
            /** Her card's room has been set by her drawing's own box, ahead of the camera. */
            aimed: boolean;
            placed: boolean;
            /** Her leaf has taken the focus: not again where it is laid again after a resize (stage B's review, M4). */
            focused: boolean;
            waited: number;
            turns: number;
            /** Her drawing's box as last read, and for how many frames it has stood so. */
            box: number[];
            steady: number;
            /** Her leaf's own box as it was laid (left, top, right, bottom, CSS px of the frame). */
            leaf: number[];
          } | null = null;
          // The scroll held, from the click that opens a card until the
          // camera is back in the scroll's view: where the page stood, and
          // where the keyboard's focus was (given back as the card closes).
          let held: { y: number; focus: Element | null } | null = null;
          // The focus to give back as a card closes, where its word cannot
          // take it yet: the running head, hidden while the camera glides
          // back (`controller.ts`, by the `ground` share); given as it shows.
          let giveBack: HTMLElement | null = null;
          // Was the last input the keyboard's (a key, not a modifier) and
          // not the pointer's? (`onKey`, `onPointerDown`; for `focusCard`.)
          let keyed = false;
          // Over the stills (`toStills`): the index and the cards open as
          // with the chart, without the camera (small functions of their
          // own below, entered at the top of the chart's).
          let stills = false;
          let stillRelease: gsap.core.Tween | null = null;
          const shipBox = [0, 0, 0, 0];
          // (Declared below: the scene's own text measured for the plan's lettering.)
          let remeasure = () => {};
          const leafRoom = () => {
            const leafEl = leaf.current;
            const em =
              (leafEl &&
                Number.parseFloat(getComputedStyle(leafEl).fontSize)) ||
              leafEm(window.innerHeight);
            return (LEAF_GAP_EM + LEAF_WIDTH_EM) * em;
          };
          // A turn of the wheel with a card open closes it and scrolls
          // nothing (taken before the page's smooth scroll hears of it); so
          // does a turn while the camera glides back.
          const onWheel = (event: WheelEvent) => {
            if (!held) return;
            if (event.cancelable) event.preventDefault();
            event.stopPropagation();
            // (The wheel is the pointer's: a leaf it closes gives the focus
            // to the page.)
            keyed = false;
            if (opened) closeLeaf();
            else if (stillRelease) letGoStill();
            else index.wheel();
          };
          // The page moved all the same (its scroll bar dragged): the reader's
          // own scroll, so the card closes and the camera glides back to the
          // scroll's view where it now is.
          const onScroll = () => {
            if (!held || Math.abs(window.scrollY - held.y) <= 1) return;
            held.y = window.scrollY;
            if (opened) closeLeaf();
            else index.wheel();
          };
          const hold = () => {
            if (held) return;
            // (The wheel's inertia dropped, as the page's own keys drop it:
            // `SmoothScroll`. Not stopped for good: stopped, Lenis clips the
            // page's overflow, the scroll bar goes and the frame is laid out
            // again a scroll bar wider.)
            const lenis = window.__lenis;
            if (lenis) {
              lenis.stop();
              lenis.start();
            }
            held = { y: window.scrollY, focus: document.activeElement };
            window.addEventListener("wheel", onWheel, {
              capture: true,
              passive: false,
            });
            window.addEventListener("scroll", onScroll, { passive: true });
          };
          const letGo = () => {
            if (!held) return;
            held = null;
            window.removeEventListener("wheel", onWheel, { capture: true });
            window.removeEventListener("scroll", onScroll);
          };
          // The index of the ships (`shiplist/controller.ts`): the scroll
          // held as for a card, and a ship's card by the same path as a
          // click on her.
          const index = shipIndex({
            root: el,
            leaf: () => indexLeaf.current,
            setListed,
            canOpen: () => {
              if (stills) return stillsCanOpen();
              if (!director?.active || opened || director.cardPhase !== 0)
                return false;
              // (Held only by the wait for the wheel after the index closed:
              // Enter on its running head opens it again at once.)
              if (held && !index.waiting()) return false;
              const s = roadHandoff.screens;
              return s >= CARD_CLICKS[0] && s <= CARD_CLICKS[1];
            },
            keyed: () => keyed,
            hold,
            letGo,
            carding: () => opened !== null || (director?.cardPhase ?? 0) !== 0,
            openById: (id) => openById(id),
            keepClear: (box) =>
              box
                ? director?.setText(2, box[0], box[1], box[2], box[3])
                : director?.setText(2, Number.NaN, 0, Number.NaN, 0),
            // The leaf on the caption's card or within its own em of it:
            // the caption and the date line out as the leaf comes in, back
            // as it goes (read as it opens and at a resize, not a frame).
            aside: (box, how = "back") => {
              if (!box) {
                if (how !== "ship")
                  toAside(1, how === "now" ? 0 : INDEX_ASIDE_BACK);
                return;
              }
              const card = el
                .querySelector<HTMLElement>("[data-el=card]")
                ?.getBoundingClientRect();
              const leafEl = indexLeaf.current;
              const em =
                (leafEl &&
                  Number.parseFloat(getComputedStyle(leafEl).fontSize)) ||
                14;
              const on =
                card !== undefined &&
                box[0] < card.right + em &&
                card.left - em < box[2] &&
                box[1] < card.bottom + em &&
                card.top - em < box[3];
              toAside(on ? 0 : 1, INDEX_ASIDE_OUT);
            },
          });
          indexer.current = index;
          index.refresh();
          // Over the stills: may the index open (the review's screens,
          // nothing held), and the scroll let go once the wheel has been
          // still after a card has closed (as the index's `letGoLater`).
          const stillsCanOpen = () => {
            if (opened) return false;
            // (Held only by the wait for the wheel after a card or the index
            // closed: Enter on the running head opens it again at once.)
            if (held && !stillRelease && !index.waiting()) return false;
            const s = roadHandoff.screens;
            return s >= CARD_CLICKS[0] && s <= CARD_CLICKS[1];
          };
          // Is the keyboard's focus in a card's leaf as it closes, or on
          // nothing, or on a name of the index's (gone or going)? Then it's
          // given back where it was before.
          const focusLeft = (leafEl: HTMLElement | null) => {
            const at = document.activeElement;
            return (
              !at ||
              at === document.body ||
              at === document.documentElement ||
              (leafEl?.contains(at) ?? false) ||
              index.contains(at)
            );
          };
          const letGoStill = () => {
            stillRelease?.kill();
            stillRelease = gsap.delayedCall(STILL_RELEASE_S, () => {
              stillRelease = null;
              if (!opened && !index.isOpen()) letGo();
            });
          };
          // Her card over the stills: at once, no camera (there is none); her
          // leaf laid in the frame's middle (`placeStillLeaf`), the scene's
          // text out under it by the `ground` share, as with the chart.
          const openStillLeaf = (which: ShipCard) => {
            if (opened?.id === which.id) return true;
            stillRelease?.kill();
            stillRelease = null;
            hold();
            opened = {
              id: which.id,
              index: -1,
              panPx: 0,
              aimed: true,
              placed: false,
              focused: false,
              waited: 0,
              turns: 0,
              box: [Number.NaN, Number.NaN, Number.NaN, Number.NaN],
              steady: 0,
              leaf: [0, 0, 0, 0],
            };
            const leafEl = leaf.current;
            if (leafEl) {
              gsap.killTweensOf(leafEl);
              leafEl.style.opacity = "0";
              layLeaf(leafEl, false);
            }
            setCarded(which);
            gsap.to(ground, {
              shown: 0,
              duration: 0.3,
              ease: "sine.inOut",
              overwrite: true,
              onUpdate: setGround,
            });
            return true;
          };
          const closeStillLeaf = (atOnce: boolean) => {
            if (!opened) return;
            opened = null;
            const leafEl = leaf.current;
            // (The running head can take the focus again at once: it is
            // hidden while a card is open, and comes back in with the text.)
            index.frame(roadHandoff.screens, 1);
            // The keyboard's focus back where it was before the card (for
            // one opened from the index, the word that opened the index).
            // (Closed by the pointer, the focus goes to the page, as with the
            // chart: `closeLeaf`.)
            if (focusLeft(leafEl)) {
              const was = held?.focus;
              if (
                keyed &&
                was instanceof HTMLElement &&
                was.isConnected &&
                was !== document.body
              )
                was.focus({ preventScroll: true });
              else (document.activeElement as HTMLElement | null)?.blur?.();
            }
            if (leafEl)
              gsap.to(leafEl, {
                opacity: 0,
                duration: atOnce ? 0 : STILL_LEAF_OUT,
                ease: "sine.in",
                overwrite: true,
                onComplete: () => {
                  if (!opened) setCarded(null);
                },
              });
            else setCarded(null);
            asideBack();
            gsap.to(ground, {
              shown: 1,
              duration: STILL_GROUND_IN,
              delay: atOnce ? 0 : STILL_LEAF_OUT / 2,
              ease: "sine.inOut",
              overwrite: true,
              onUpdate: setGround,
            });
            if (atOnce) {
              stillRelease?.kill();
              stillRelease = null;
            } else letGoStill();
          };
          // Her leaf laid once it is rendered: in the frame's middle, centred
          // both ways within the frame's margins; then in, and the focus.
          const placeStillLeaf = () => {
            const o = opened;
            const leafEl = leaf.current;
            if (!o || o.placed || !leafEl) return;
            if (leafEl.getAttribute("data-ship") !== o.id) return;
            const W = el.clientWidth;
            const H = el.clientHeight;
            const cw = leafEl.offsetWidth;
            const ch = leafEl.offsetHeight;
            if (!(cw > 0 && ch > 0)) return;
            const margin = Math.max(16, 0.046 * H);
            const dpr = window.devicePixelRatio || 1;
            const snap = (v: number) => Math.round(v * dpr) / dpr;
            const left = snap(
              Math.max(margin, Math.min(W - margin - cw, (W - cw) / 2)),
            );
            const top = snap(
              Math.max(margin, Math.min(H - margin - ch, (H - ch) / 2)),
            );
            leafEl.style.left = `${left}px`;
            leafEl.style.top = `${top}px`;
            o.leaf[0] = left;
            o.leaf[1] = top;
            o.leaf[2] = left + cw;
            o.leaf[3] = top + ch;
            o.placed = true;
            // (Laid: seen, and able to take the pointer and the focus.)
            layLeaf(leafEl, true);
            gsap.to(leafEl, {
              opacity: 1,
              duration: STILL_LEAF_IN,
              ease: "sine.out",
              overwrite: true,
            });
            // (Not again where it is laid again after a resize. On the leaf
            // itself, its mark shown for the keyboard alone, as with the
            // chart: `placeLeaf`.)
            if (!leafEl.contains(document.activeElement))
              focusCard(leafEl, !keyed);
          };
          // Her card by her id over the stills: from the cards' own list.
          const openStillById = async (id: string) => {
            const waited = !cards;
            const loaded = cards ?? (await loadCards());
            if (!loaded || cancelled || !stills) return false;
            const which = loaded.get(id);
            if (!which || (waited && !inReview())) return false;
            return openStillLeaf(which);
          };
          // A click over the stills: on nothing of the leaves' own, it
          // closes the one open.
          const onStillsClick = (event: MouseEvent) => {
            if (event.button !== 0 || event.defaultPrevented) return;
            const target =
              event.target instanceof Element ? event.target : null;
            if (target && leaf.current?.contains(target)) return;
            if (target && index.contains(target)) return;
            if (target?.closest("a, button, input, select, textarea")) return;
            if (opened) closeLeaf();
            else if (index.isOpen()) index.close();
          };
          const openLeaf = (which: ShipCard, index: number) => {
            if (stills) return openStillLeaf(which);
            if (!director) return false;
            if (opened?.id === which.id) return true;
            const panPx = leafRoom() / 2;
            if (!director.openCard(index, panPx)) return false;
            giveBack = null;
            hold();
            opened = {
              id: which.id,
              index,
              panPx,
              aimed: false,
              placed: false,
              focused: false,
              waited: 0,
              turns: 0,
              box: [Number.NaN, Number.NaN, Number.NaN, Number.NaN],
              steady: 0,
              leaf: [0, 0, 0, 0],
            };
            // (Another ship's leaf, if one is open, goes first, quickly: the
            // new one comes in once it is laid.)
            const leafEl = leaf.current;
            if (leafEl && Number.parseFloat(leafEl.style.opacity || "0") > 0)
              gsap.to(leafEl, {
                opacity: 0,
                duration: 0.15,
                ease: "sine.in",
                overwrite: true,
                onComplete: () => {
                  if (opened?.id !== which.id) return;
                  // (Her leaf is not laid yet: hidden until it is,
                  // `layLeaf`; the last ship's has gone out.)
                  layLeaf(leafEl, false);
                  setCarded(which);
                },
              });
            else {
              if (leafEl) {
                gsap.killTweensOf(leafEl);
                leafEl.style.opacity = "0";
                layLeaf(leafEl, false);
              }
              setCarded(which);
            }
            gsap.to(ground, {
              shown: 0,
              duration: 0.3,
              ease: "sine.inOut",
              overwrite: true,
              onUpdate: setGround,
            });
            return true;
          };
          /** `atOnce`: without the camera's glide back (the scene goes, or no longer draws its own frames). */
          const closeLeaf = (atOnce = false) => {
            if (stills) return closeStillLeaf(atOnce);
            if (!opened) {
              if (atOnce) director?.closeCard(true);
              return;
            }
            opened = null;
            // (Where the focus was before the card, read before the camera is
            // told: closed at once, its `onCardGone` lets the scroll go and
            // the hold forgets it; the chart's context lost, the review of
            // B3 part 2.)
            const was = held?.focus;
            director?.closeCard(atOnce);
            const leafEl = leaf.current;
            // The keyboard's focus back where it was before the card (for a
            // card opened from the index, the running head that opened it,
            // which the hold kept): at once, or as soon as it shows again.
            // Also where it is on nothing, or on the index's name it was
            // opened from (closed in the camera's flight, before her leaf
            // took it: the review of B3 part 2).
            // Closed by the pointer ("Close", a click elsewhere, the wheel),
            // it goes to the page, as before B3 part 2: given back unseen to
            // the running head, the space bar that scrolls the story pressed
            // it and opened the index (the review of B3 part 2).
            if (focusLeft(leafEl)) {
              if (
                keyed &&
                was instanceof HTMLElement &&
                was.isConnected &&
                was !== document.body
              ) {
                was.focus({ preventScroll: true });
                if (document.activeElement !== was) giveBack = was;
              } else (document.activeElement as HTMLElement | null)?.blur?.();
            }
            if (leafEl)
              gsap.to(leafEl, {
                opacity: 0,
                duration: atOnce ? 0 : 0.2,
                ease: "sine.in",
                overwrite: true,
                onComplete: () => {
                  if (!opened) setCarded(null);
                },
              });
            else setCarded(null);
            // (The glide back's time, known as it is asked for.)
            const glideS = director?.cardSeconds ?? Number.NaN;
            const backS = Number.isFinite(glideS) ? glideS : 0.9;
            asideBack();
            gsap.to(ground, {
              shown: 1,
              duration: atOnce ? 0.35 : GROUND_IN * backS,
              delay: atOnce ? 0 : GROUND_BACK * backS,
              ease: "sine.inOut",
              overwrite: true,
              onUpdate: setGround,
            });
            remeasure();
          };
          closer.current = closeLeaf;
          const placeLeaf = () => {
            if (stills) return placeStillLeaf();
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
            const gap = LEAF_GAP_EM * em;
            // Her card's room by her drawing's own box, as soon as the
            // painters have the drawing made for the card's view, while the
            // camera is still on its way: she and her leaf together in the
            // frame's middle when it gets there, with no turn after it. (The
            // room changes her depth along the view a little, so twice.)
            if (!o.aimed) {
              let pan = o.panPx;
              let known = true;
              for (let pass = 0; pass < 2 && known; pass++) {
                known = director.cardBoxAhead(pan, shipBox);
                if (known)
                  pan += (shipBox[0] + shipBox[2] + gap + cw) / 2 - W / 2;
              }
              if (known) {
                o.aimed = true;
                o.panPx = pan;
                director.openCard(o.index, pan);
              }
            }
            // The camera at rest in the card's view, then her box at rest.
            if (!director.cardAt) return;
            const known = director.cardBox(shipBox);
            if (known && o.waited < LEAF_WAIT) {
              // Her box at rest: where it has stood for LEAF_STEADY frames.
              // A drawing eases from her glyph's size and place to her own,
              // and from one view to the next. (Read too soon, a card opened
              // a second time lay half its gap from her: the Victory's at
              // 2560×1440, session 72's check of all 60.)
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
            // She and her leaf together in the frame's middle: where they
            // are not (her drawing came only after the camera), the camera
            // turns by what is wanting, a glide, and her box is read again.
            const off = (shipBox[0] + shipBox[2] + gap + cw) / 2 - W / 2;
            if (known && Math.abs(off) > LEAF_OFF && o.turns < LEAF_TURNS) {
              o.panPx += off;
              o.turns++;
              o.steady = 0;
              o.aimed = true;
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
            // Its own box, kept for the pointer's test (`shipUnder`): read
            // once here, as it is laid, its size to the part of a px.
            const laid = leafEl.getBoundingClientRect();
            o.leaf[0] = left;
            o.leaf[1] = top;
            o.leaf[2] = left + laid.width;
            o.leaf[3] = top + laid.height;
            o.placed = true;
            // (Laid: seen, and able to take the pointer and the focus.)
            layLeaf(leafEl, true);
            gsap.to(leafEl, {
              opacity: 1,
              duration: 0.35,
              ease: "sine.out",
              overwrite: true,
            });
            // A labelled dialog: the focus on the card itself as it opens,
            // her text its description, its mark shown for the keyboard
            // alone (`keys.ts`, `focusCard`; the owner's edit of 30 November
            // 2026); and again for another ship's, so her name is read.
            // (Not where it is laid again after a resize or a change of
            // zoom: the focus stays where the reader has it, on "Close"
            // perhaps, and a mouse reader's card takes no mark from the
            // key that zoomed: stage B's review, M4.)
            if (o.focused) return;
            o.focused = true;
            if (leafEl.contains(document.activeElement))
              (document.activeElement as HTMLElement).blur();
            focusCard(leafEl, !keyed);
          };
          // The ship of the line under a point of the page (her index, or
          // -1): in the review's own stretch of the scroll, or while a card
          // is open or closing; never under the leaf. Asked once a frame for
          // the hand, so nothing is asked of the page for it (B2 part 4 read
          // the stage's box and the leaf's from the page each time: a style
          // recalculation brought forward and two small objects a frame;
          // docs/backlog.md, "B2 part 4"). Both are known: through the
          // review, and while the scroll is held, the stage is stuck to the
          // frame's top left, so the page's point is the frame's; and the
          // leaf lies where the scene laid it (`placeLeaf`).
          const shipUnder = (clientX: number, clientY: number) => {
            if (!director?.active) return -1;
            const s = roadHandoff.screens;
            if (!held && (s < CARD_CLICKS[0] || s > CARD_CLICKS[1])) return -1;
            const o = opened;
            if (
              o?.placed &&
              clientX >= o.leaf[0] &&
              clientX <= o.leaf[2] &&
              clientY >= o.leaf[1] &&
              clientY <= o.leaf[3]
            )
              return -1;
            // (Nor under the index's leaf.)
            if (index.covers(clientX, clientY)) return -1;
            return director.shipAt(clientX, clientY);
          };
          const onClick = (event: MouseEvent) => {
            if (stills) return onStillsClick(event);
            if (event.button !== 0 || event.defaultPrevented || !director)
              return;
            // (A double click's second click: by then the camera has turned
            // toward her and a far ship is no longer under the pointer, so
            // it fell on the sea and closed her card, or on another ship and
            // flew on: stage B's review, M3.)
            if (event.detail > 1) return;
            const target =
              event.target instanceof Element ? event.target : null;
            // (The leaf's own clicks are its own; so are a link's or a button's.)
            if (target && leaf.current?.contains(target)) return;
            if (target && index.contains(target)) return;
            if (target?.closest("a, button, input, select, textarea")) return;
            const under = shipUnder(event.clientX, event.clientY);
            // (With the index open: it goes, and the camera flies to her.)
            if (under >= 0 && index.isOpen()) {
              const id = director.moves.ids[under];
              if (id !== undefined) void index.pick(id);
            } else if (under >= 0) void openByIndex(under);
            else if (opened) closeLeaf();
            else if (index.isOpen()) index.close();
          };
          window.addEventListener("click", onClick);
          // The keyboard (`shiplist/keys.ts`, its one model; B3 part 2, the
          // owner's point 2), taken before the page's smooth scroll hears of
          // it. With nothing held, in the review: Tab or Shift+Tab where
          // no focus shows (the reader in the scene: after a click on the
          // chart, a card or the index closed by the mouse) to the running
          // head, its focus shown, the page unmoved. (Let to the browser,
          // Shift+Tab went to the page's last link, the credits', and
          // scrolled there.) From the running head on, and wherever it
          // cannot take the focus, the Tab order is the browser's: no Tab
          // is kept in the story (the owner's answer 1 of 30 November 2026).
          // With a card open or the camera gliding (the scroll held): Escape
          // closes it; Tab goes round its words, and none while it is not
          // laid (the focus stays where it is); the keys that scroll a page
          // scroll nothing and close nothing, a reader reads an open card
          // with them (the owner's words), the space bar too while the focus
          // is on the card itself; on its "Close" the space bar presses it,
          // as any button (his edit of 30 November 2026). With the index
          // open: Escape closes it; Tab goes round its words; the arrows,
          // Home and End from name to name; the other keys that scroll
          // scroll nothing; Enter or the space bar on a name presses it (her
          // card, the camera's flight to her).
          const onKey = (event: KeyboardEvent) => {
            const wasKeyed = keyed;
            if (!MODIFIER_KEYS.has(event.key)) keyed = true;
            if (event.altKey || event.metaKey) return;
            if (!held) {
              if (event.key !== "Tab" || event.ctrlKey) return;
              const head = index.head();
              const at = document.activeElement;
              // (Or on the running head itself where its focus did not
              // show, the last input the pointer's: given back to it after
              // the mouse closed the index or a card. Let to the browser,
              // Tab went on to the credits and the page to its end. Focused
              // again after a key, it shows. Not by `:focus-visible`: the
              // browser has turned it on for this very key already.)
              const hidden = at === head && !wasKeyed;
              const nowhere =
                !at || at === document.body || at === document.documentElement;
              // (At the review's very ends its word is not yet in and takes
              // no focus: there, as outside the review, Tab is the browser's.
              // B3 part 2 swallowed it there, since the browser takes it to
              // the credits and the story to its end; a Tab that does
              // nothing is a locked one, the owner's answer 1.)
              if (!head) return;
              if (!hidden && !nowhere) return;
              event.preventDefault();
              giveBack = null;
              if (hidden) head.blur();
              head.focus({ preventScroll: true });
              return;
            }
            const cardEl = leaf.current;
            const listEl =
              !opened && index.isShown() ? indexLeaf.current : null;
            if (event.key === "Escape") {
              if (opened) closeLeaf();
              else if (index.isOpen()) index.close();
              return;
            }
            if (event.key === "Tab") {
              // (Let out, the browser would scroll the page to whatever
              // took the focus.)
              event.preventDefault();
              if (opened?.placed && cardEl) leafTab(cardEl, event.shiftKey);
              else if (listEl) leafTab(listEl, event.shiftKey);
              return;
            }
            if (listEl && indexKey(listEl, event.key)) {
              event.preventDefault();
              return;
            }
            if (!SCROLL_KEYS.has(event.key)) return;
            // (The space bar on a word of the open leaf, a name of the
            // index's or a card's "Close", presses it as the key goes up.)
            if (
              event.key === " " &&
              onWord(event.target, opened ? cardEl : listEl)
            )
              return;
            event.preventDefault();
          };
          const onPointerDown = () => {
            keyed = false;
            unkey(leaf.current);
          };
          window.addEventListener("keydown", onKey, { capture: true });
          window.addEventListener("pointerdown", onPointerDown, {
            capture: true,
            passive: true,
          });
          // The pointer over a ship of the line that can be clicked: the
          // hand, by the frame as last drawn (the ships move under a pointer
          // at rest as the camera does).
          const pointer = { x: -1, y: -1, over: false };
          const onPointer = (event: PointerEvent) => {
            pointer.x = event.clientX;
            pointer.y = event.clientY;
          };
          const onPointerOut = () => {
            pointer.x = -1;
            pointer.y = -1;
          };
          window.addEventListener("pointermove", onPointer, { passive: true });
          document.documentElement.addEventListener(
            "pointerleave",
            onPointerOut,
          );
          const setHand = (over: boolean) => {
            if (over === pointer.over) return;
            pointer.over = over;
            document.documentElement.style.cursor = over ? "pointer" : "";
          };
          let shownHour = Number.NaN;
          // The scene's progress for the debug overlay once the reader has
          // come into it, and its 0 once on the way back, as scene 2 reports
          // from its pin: its line does not show before (stage A's review,
          // 2.5: "fleets p 0.000" stood in scene 1's overlay).
          let reported = 0;
          // Over the stills: a card's leaf laid as it is rendered; the index's
          // leaf in, and its running head shown through the review, out
          // while a card is open (the `ground` share), as with the chart.
          const stillsFrame = (screens: number) => {
            if (opened && !opened.placed) placeLeaf();
            index.frame(screens, opened ? ground.shown : 1);
            // (A card closed by the chart's context lost: its focus to give
            // back, as with the chart.)
            giveFocusBack();
          };
          // The focus given back to the running head as it shows again
          // after a card, once the scroll is let go (so Enter on it opens the
          // index; given while the camera still glided back, an Enter was
          // lost: the review of B3 part 2); not where the reader has put it
          // elsewhere.
          const giveFocusBack = () => {
            if (!giveBack) return;
            const at = document.activeElement;
            if (
              !giveBack.isConnected ||
              (at && at !== document.body && !leaf.current?.contains(at)) ||
              giveBack.getAttribute("data-el") !== "index-word"
            )
              giveBack = null;
            else if (!held && giveBack === index.head()) {
              giveBack.focus({ preventScroll: true });
              giveBack = null;
            }
          };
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
              reportProgress("fleets", Math.min(1, screens / FLEETS_STORY));
              reported = screens;
            }
            if (stills) {
              stillsFrame(screens);
              return;
            }
            // A card stands only over the scene's own frames: where the page
            // was moved out of them with one open (a check's jump; the scroll
            // is held from the wheel and the keys) it goes at once.
            if (opened && director && !director.active) closeLeaf(true);
            if (opened && !opened.placed) placeLeaf();
            // The index: so too; its leaf in as it is rendered, and its
            // opening words shown where they can be.
            if (index.isOpen() && !director?.active) index.close("now");
            index.frame(screens, director?.active ? ground.shown : 0);
            giveFocusBack();
            // The hand over a ship of the line that can be clicked.
            setHand(pointer.x >= 0 && shipUnder(pointer.x, pointer.y) >= 0);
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
            closeLeaf(true);
            index.close("now");
            letGo();
            setHand(false);
            show(false);
            if (roadHandoff.takeover === director) roadHandoff.takeover = null;
            director?.dispose(alive);
            director = null;
            window.__fleets = undefined;
            window.__fleetsIndex = undefined;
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
            // The camera is back in the scroll's view: the scroll goes on.
            director.onCardGone = letGo;
            const hooks = fleetsHooks(director, stage);
            // The checks open and close a ship's card as the page does (a
            // click on her; "Close").
            hooks.openCard = (id) => openById(id);
            hooks.closeCard = () => closeLeaf();
            hooks.card = () => ({
              id: opened?.id ?? null,
              placed: opened?.placed ?? false,
              held: held !== null,
              phase: director?.cardPhase ?? 0,
              share: director?.cardShare ?? 0,
              seconds: director?.cardSeconds ?? Number.NaN,
            });
            window.__fleets = hooks;
            // The index's, for its checks (scripts/dev/index-check.mjs).
            window.__fleetsIndex = {
              open: () => index.open(),
              close: () => index.close(),
              state: index.state,
            };
            // The pass script's name for them (the fleet pass lab's).
            (window as { __pass?: unknown }).__pass = hooks;
            show(true);
            measureText();
            // The cards' italic, asked for now: a leaf's first opening does
            // not show its heads in another face first.
            void document.fonts
              .load(`italic 16px ${textItalicFace.style.fontFamily}`)
              .catch(() => {});
            // And the cards' texts, in idle time (M6).
            loadCardsWhenIdle();
          };
          // A ship of the line's card: by her place among the scene's ships
          // (a click on her) or by her id (the index's names; the checks'
          // `__fleets.openCard`). The cards' texts are a chunk of this
          // scene's code of their own, asked for in idle time once the scene
          // runs (`attach`, `toStills`), so a first click finds them; else at
          // that click, and again after a failure (stage B's review, M6).
          let cards: Map<string, ShipCard> | null = null;
          let cardsLoading: Promise<Map<string, ShipCard> | null> | null = null;
          const loadCards = () => {
            if (cards) return Promise.resolve(cards);
            cardsLoading ??= import("./cards/card").then(
              ({ shipCards }) => {
                cards = new Map(shipCards().map((card) => [card.id, card]));
                return cards;
              },
              () => {
                cardsLoading = null;
                return null;
              },
            );
            return cardsLoading;
          };
          const loadCardsWhenIdle = () =>
            void idle(4000).then(() => {
              if (!cancelled) void loadCards();
            });
          // Is the reader still where a card can open: in the review, the
          // index not opened meanwhile? (A card whose chunk came seconds
          // after the click opened wherever the reader had scrolled to, in
          // the approach: M6.)
          const inReview = () => {
            const s = roadHandoff.screens;
            return (
              !index.isOpen() && s >= CARD_CLICKS[0] && s <= CARD_CLICKS[1]
            );
          };
          const openByIndex = async (index: number) => {
            const id = director?.moves.ids[index];
            if (id === undefined) return false;
            const waited = !cards;
            const loaded = cards ?? (await loadCards());
            if (!loaded || cancelled || !director) return false;
            const which = loaded.get(id);
            if (!which || (waited && !inReview())) return false;
            return openLeaf(which, index);
          };
          const openById = (id: string) => {
            if (stills) return openStillById(id);
            return openByIndex(director?.moves.ids.indexOf(id) ?? -1);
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
            index.measure();
            const o = opened;
            // (Over the stills: laid again in the new frame's middle.)
            if (stills && o) {
              o.placed = false;
              return;
            }
            if (!o || !director) return;
            o.panPx = leafRoom() / 2;
            o.aimed = false;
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
          // Scene 2 in its stills (no WebGL, or its context lost for good):
          // this scene's own text runs by the scroll as with the chart, over
          // its stills (layers/FleetsStills.tsx, in scene 2's stage), with
          // nothing of the director; its chapter marker's scrim at full
          // strength and the cards' hint hidden there (globals.css). Not
          // where this scene had failed to start (the pin's tail is gone).
          // The index's running head and its leaf, and the cards, as with
          // the chart, without the camera (B3 part 2; the stills' branches
          // above). Where the chart's context is lost for good, scene 2 has
          // called `release` first (`onStage(null)`): an open card or index
          // closed at once, the focus given back, the scroll let go.
          const toStills = () => {
            if (roadHandoff.tail === 0) return;
            el.dataset.mode = "stills";
            stills = true;
            show(true);
            // For the checks (scripts/dev/stills-dialogs.mjs): as over the
            // chart, and the card's state.
            window.__fleetsIndex = {
              open: () => index.open(),
              close: () => index.close(),
              state: index.state,
            };
            window.__fleetsStills = {
              card: () => ({
                id: opened?.id ?? null,
                placed: opened?.placed ?? false,
                held: held !== null,
              }),
            };
            // The cards' texts in idle time, as with the chart (M6).
            loadCardsWhenIdle();
          };
          roadHandoff.onStills = toStills;
          if (roadHandoff.stills) toStills();

          return () => {
            cancelled = true;
            window.removeEventListener("resize", onResize);
            window.removeEventListener("keydown", onKey, { capture: true });
            window.removeEventListener("pointerdown", onPointerDown, {
              capture: true,
            });
            window.removeEventListener("click", onClick);
            window.removeEventListener("pointermove", onPointer);
            document.documentElement.removeEventListener(
              "pointerleave",
              onPointerOut,
            );
            gsap.killTweensOf(ground);
            ground.shown = 1;
            asideBack();
            setGround();
            gsap.ticker.remove(tick);
            roadHandoff.onStage = null;
            roadHandoff.onStills = null;
            delete el.dataset.mode;
            release(roadHandoff.stage !== null);
            stills = false;
            stillRelease?.kill();
            stillRelease = null;
            window.__fleetsStills = undefined;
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
            {/* (A box of its own for the marker and its scrim: they go out
                together while a ship's card is open, by a share over the
                timeline's, as the card's below. Not positioned: the scrim
                is laid by the chapter's box, as before.) */}
            <div data-el="chapter-inner">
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
                    <CaptionText text={text} />
                  </p>
                ))}
              </div>
            </div>
          </div>
          {/* A ship's card, beside her (laid and shown by the effect above). */}
          <ShipCardLeaf
            ref={leaf}
            card={carded}
            onClose={() => closer.current()}
          />
          {/* The index of the ships: its running head and its leaf
              (shown by the effect above). */}
          <IndexMarginWord onOpen={() => indexer.current?.toggle()} />
          <ShipIndexLeaf
            ref={indexLeaf}
            groups={listed}
            onPick={(id) => void indexer.current?.pick(id)}
            onClose={() => indexer.current?.close()}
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
    /** The index of the ships' hooks for its checks (`shiplist/controller.ts`). */
    __fleetsIndex?: {
      open: () => Promise<boolean>;
      close: () => void;
      state: ShipIndex["state"];
    };
    /** Scene 3 over its stills: a ship's card's state, for its checks (scripts/dev/stills-dialogs.mjs). */
    __fleetsStills?: {
      card: () => { id: string | null; placed: boolean; held: boolean };
    };
  }
}
