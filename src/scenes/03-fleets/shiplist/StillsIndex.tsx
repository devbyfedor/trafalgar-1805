"use client";

import {
  type CSSProperties,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { type Falls, softPatch } from "../../02-road/ink";
import type { ShipCard } from "../cards/model";
import { layLeaf, ShipCardLeaf } from "../cards/ShipCardLeaf";
import type { IndexGroup } from "./entries";
import {
  focusCard,
  focusIndex,
  indexKey,
  leafTab,
  MODIFIER_KEYS,
  onWord,
  SCROLL_KEYS,
  unkey,
} from "./keys";
import { LINK } from "./openers";
import { ShipIndexLeaf } from "./ShipIndexLeaf";
import { INDEX_WORDS } from "./words";

/**
 * The index of the ships and the ships' cards on the page for reduced
 * motion (stage B, B3 part 2; the owner's order of 30 November 2026, point
 * 1): the scene is its stills stacked with their captions
 * (`layers/FleetsStills.tsx`, "stacked"), native scroll, no chart, no
 * camera. On each still of the review its running head, "Index of the
 * ships", stands in the still's upper right as it stands in the scene's
 * frame (`openers.tsx`, `IndexMarginWord`): the scene's face and size, by
 * the still's own box as the scene's by the frame, on the same soft scrim
 * at full strength, as over the stills of the pinned stage.
 *
 * A click or Enter on it opens the index's leaf (`ShipIndexLeaf`, as it is)
 * as a modal dialog fixed in the viewport where the leaf stands in the
 * scene (top 4.6vh, right 4.6vw), at once: no fade with reduced motion. A
 * name opens her card (`ShipCardLeaf`, as it is) at once in its place,
 * centred in the viewport within the frame's margins. "Close", Escape, a
 * click elsewhere or a turn of the wheel closes the one open; while one is
 * open the page does not scroll (the wheel closes it, and the page's own
 * use of it waits until the wheel has been still; the keys that scroll a
 * page are swallowed). The keyboard by `keys.ts`, the one model: the focus
 * on the name last picked (else the first), on a card itself (the owner's
 * edit of 30 November 2026), from which Tab goes to its "Close"; Tab round
 * the leaf's words; the arrows, Home and End from name to name; and as the
 * leaf closes the focus goes back to the very word it was opened from.
 *
 * The index's groups and the cards' texts load by a dynamic import on the
 * first opening, as the scene's do. Rendered only where the stacked stills
 * show (desktop, reduced motion).
 */

/** The running head's scrim: the scene's (`openers.tsx`), its falls by the still's box (cqh, cqw) as the scene's by the frame (vh, vw). */
const PEAK = 0.65;
const PAD_X = 0.4;
const PAD_Y = 0.25;
const FALLS: Falls = [
  `min(3em, 4.6cqh - ${PAD_Y}em)`,
  `min(5em, 4.6cqw - ${PAD_X}em)`,
  "6em",
  "11em",
];
const INSET = FALLS.map(
  (fall, i) => `calc(-${i % 2 ? PAD_X : PAD_Y}em - ${fall})`,
).join(" ");

const italic: CSSProperties = {
  fontFamily: "var(--font-text-italic-face), var(--font-text)",
};

/** How long the wheel must be still after a leaf has closed before the page scrolls by it again, ms (as the scene's). */
const WHEEL_STILL_MS = 400;

// Loaded on the first opening, kept for the page's life.
let groupsLoaded: IndexGroup[] | null = null;
let cardsLoaded: Map<string, ShipCard> | null = null;

/** The wheel kept from the page until it has been still (a turn that closed a leaf goes on in its inertia). */
function holdWheelTillStill(): () => void {
  let timer = 0;
  const done = () => {
    window.clearTimeout(timer);
    window.removeEventListener("wheel", onWheel, { capture: true });
  };
  const onWheel = (event: WheelEvent) => {
    if (event.cancelable) event.preventDefault();
    window.clearTimeout(timer);
    timer = window.setTimeout(done, WHEEL_STILL_MS);
  };
  timer = window.setTimeout(done, WHEEL_STILL_MS);
  window.addEventListener("wheel", onWheel, { capture: true, passive: false });
  return done;
}

export function StillsIndex() {
  const word = useRef<HTMLButtonElement>(null);
  const layer = useRef<HTMLDivElement>(null);
  const indexLeaf = useRef<HTMLDivElement>(null);
  const cardLeaf = useRef<HTMLDivElement>(null);
  const [listed, setListed] = useState<IndexGroup[] | null>(null);
  const [carded, setCarded] = useState<ShipCard | null>(null);
  /** The name last picked from the index (its focus as it opens again). */
  const picked = useRef<string | null>(null);
  const quiet = useRef<(() => void) | null>(null);
  /** Was the last input a key (not the pointer)? A leaf opened by the pointer takes the focus on itself, with no mark, as with the chart (`keys.ts`). */
  const keyed = useRef(false);
  /** Each pick and each close a new number: a card whose chunk comes after the reader closed the index is not opened (the review of B3 part 2). */
  const picking = useRef(0);
  const open = listed !== null || carded !== null;

  // (Where a chunk does not load, nothing opens and nothing is held: the
  // index stays closed, or open on its names; the next try asks again. As
  // the scene's, stage B's review, M5.)
  const openIndex = useCallback(async () => {
    if (!groupsLoaded) {
      try {
        const { indexGroups } = await import("./entries");
        groupsLoaded = indexGroups();
      } catch {
        return;
      }
    }
    setListed(groupsLoaded);
  }, []);

  const pick = useCallback(async (id: string) => {
    picked.current = id;
    const n = ++picking.current;
    if (!cardsLoaded) {
      try {
        const { shipCards } = await import("../cards/card");
        cardsLoaded = new Map(shipCards().map((card) => [card.id, card]));
      } catch {
        return;
      }
    }
    const which = cardsLoaded.get(id);
    if (!which || n !== picking.current) return;
    // (The index goes once her card has the focus, below: the focus moved
    // from the name, not from nothing, so no focus mark shows after a
    // click.)
    setCarded(which);
  }, []);

  /** Closes the one open; the focus back to the word it was opened from (closed by the pointer, to the page, as with the chart). */
  const close = useCallback(() => {
    picking.current++;
    setListed(null);
    setCarded(null);
    if (keyed.current) word.current?.focus({ preventScroll: true });
    else (document.activeElement as HTMLElement | null)?.blur?.();
    quiet.current?.();
    quiet.current = holdWheelTillStill();
  }, []);

  useEffect(() => () => quiet.current?.(), []);

  // The last input's kind, kept always (the opening click or key is what
  // counts), as the scene keeps it.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (!MODIFIER_KEYS.has(event.key)) keyed.current = true;
    };
    const onPointerDown = () => {
      keyed.current = false;
      unkey(cardLeaf.current);
    };
    window.addEventListener("keydown", onKeyDown, { capture: true });
    window.addEventListener("pointerdown", onPointerDown, {
      capture: true,
      passive: true,
    });
    return () => {
      window.removeEventListener("keydown", onKeyDown, { capture: true });
      window.removeEventListener("pointerdown", onPointerDown, {
        capture: true,
      });
    };
  }, []);

  // The index's leaf in at once, the focus on a name.
  useLayoutEffect(() => {
    const el = indexLeaf.current;
    if (!listed || !el) return;
    el.style.opacity = "1";
    focusIndex(el, picked.current, !keyed.current);
  }, [listed]);

  // Her card in at once, centred in the viewport within the frame's
  // margins (and again as its size or the viewport's changes), the focus on
  // the card itself, its mark shown for the keyboard alone (`focusCard`).
  useLayoutEffect(() => {
    const el = cardLeaf.current;
    const host = layer.current;
    if (!carded || !el || !host) return;
    const place = () => {
      const W = host.clientWidth;
      const H = host.clientHeight;
      const cw = el.offsetWidth;
      const ch = el.offsetHeight;
      const margin = Math.max(16, 0.046 * H);
      const dpr = window.devicePixelRatio || 1;
      const snap = (v: number) => Math.round(v * dpr) / dpr;
      el.style.left = `${snap(Math.max(margin, Math.min(W - margin - cw, (W - cw) / 2)))}px`;
      el.style.top = `${snap(Math.max(margin, Math.min(H - margin - ch, (H - ch) / 2)))}px`;
    };
    place();
    // (Laid at once here, no camera to wait for: `layLeaf`.)
    layLeaf(el, true);
    el.style.opacity = "1";
    focusCard(el, !keyed.current);
    setListed(null);
    const watch = new ResizeObserver(place);
    watch.observe(el);
    watch.observe(host);
    return () => watch.disconnect();
  }, [carded]);

  // While one is open: the wheel closes it, the page's scroll closes it,
  // the keys by keys.ts, a click elsewhere closes it.
  useEffect(() => {
    if (!open) return;
    const y = window.scrollY;
    const leafOpen = () => (carded ? cardLeaf.current : indexLeaf.current);
    const onWheel = (event: WheelEvent) => {
      if (event.cancelable) event.preventDefault();
      event.stopPropagation();
      // (The wheel is the pointer's: the focus to the page.)
      keyed.current = false;
      close();
    };
    const onScroll = () => {
      if (Math.abs(window.scrollY - y) > 1) close();
    };
    const onKey = (event: KeyboardEvent) => {
      const el = leafOpen();
      if (event.key === "Escape") {
        event.preventDefault();
        close();
        return;
      }
      if (event.key === "Tab") {
        event.preventDefault();
        if (el) leafTab(el, event.shiftKey);
        return;
      }
      if (!SCROLL_KEYS.has(event.key)) return;
      if (!carded && el && indexKey(el, event.key)) {
        event.preventDefault();
        return;
      }
      // (The space bar on a word of the open leaf, a name of the index's or
      // a card's "Close", presses it as the key goes up, as any button; on
      // the card itself, where its focus stands as it opens, it is one of
      // the keys a reader reads it with, as with the chart:
      // `Scene03Fleets.tsx`, `onKey`; the owner's edit of 30 November 2026.)
      if (event.key === " " && onWord(event.target, el)) return;
      event.preventDefault();
    };
    const onClick = (event: MouseEvent) => {
      if (event.button !== 0) return;
      const target = event.target instanceof Element ? event.target : null;
      // (A word's own click, the leaf's, or one whose word has gone with
      // the leaf it opened another from: theirs.)
      if (target && (!target.isConnected || target.closest("button"))) return;
      if (target && leafOpen()?.contains(target)) return;
      close();
    };
    window.addEventListener("wheel", onWheel, {
      capture: true,
      passive: false,
    });
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("keydown", onKey, { capture: true });
    window.addEventListener("click", onClick);
    return () => {
      window.removeEventListener("wheel", onWheel, { capture: true });
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("keydown", onKey, { capture: true });
      window.removeEventListener("click", onClick);
    };
  }, [open, carded, close]);

  return (
    <>
      {/* The running head over the still: its box the still's (16:9, the
          figure's width), so it stands to the still as the scene's to the
          frame. */}
      <div
        data-el="stills-index-box"
        className="pointer-events-none absolute inset-x-0 top-0 aspect-video @container-size"
      >
        {/* (Out while a leaf is open, as the scene's under its index: its
            scrim would stand out round the leaf's corner. Not hidden: the
            focus comes back to it as the leaf closes.) */}
        <div
          className="absolute leading-none"
          style={{
            top: "4.6cqh",
            right: "4.6cqw",
            fontSize: "clamp(14px, 2cqh, 21px)",
            opacity: open ? 0 : undefined,
          }}
        >
          <div
            data-el="stills-index-scrim"
            aria-hidden="true"
            className="absolute"
            style={{ inset: INSET, ...softPatch(PEAK, FALLS) }}
          />
          <button
            ref={word}
            type="button"
            data-el="stills-index-word"
            aria-haspopup="dialog"
            onClick={() => void (open ? close() : openIndex())}
            className={`${LINK} pointer-events-auto relative block leading-none text-ink`}
            style={italic}
          >
            {INDEX_WORDS.opener}
          </button>
        </div>
      </div>
      {open ? (
        // The leaves over the page, fixed in the viewport; a click on
        // nothing of theirs closes the one open (above).
        <div
          ref={layer}
          data-el="stills-dialogs"
          className="fixed inset-0 z-50"
        >
          <ShipIndexLeaf
            ref={indexLeaf}
            groups={listed}
            onPick={(id) => void pick(id)}
            onClose={close}
          />
          <ShipCardLeaf ref={cardLeaf} card={carded} onClose={close} />
        </div>
      ) : null}
    </>
  );
}
