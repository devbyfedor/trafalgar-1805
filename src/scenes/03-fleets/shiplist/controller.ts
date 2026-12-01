import { gsap } from "@/lib/gsap";
import { CARD_CLICKS } from "../beats";
import type { IndexGroup } from "./entries";
import { focusIndex } from "./keys";

/**
 * The index of the ships' opening and closing (stage B, B3 part 1; the
 * owner's order of 30 November 2026), made by the scene's effect
 * (`Scene03Fleets.tsx`), which gives it the card's own ways: the scroll held
 * as a card holds it (`hold`, `letGo`), and a ship's card opened by her id
 * through the same path as a click on her (`openById`).
 *
 * Opening holds the scroll; the leaf comes in by a short fade and takes the
 * keyboard's focus, on the name last picked from it, else on its first
 * (`keys.ts`, the keyboard's one model; its keys are the scene's `onKey`).
 * "Close", Escape, a click elsewhere or a turn of the wheel closes it and
 * scrolls nothing (the scroll is let go once the leaf is out and the wheel
 * has been still for RELEASE_S), and the focus goes back where it was; the
 * keys that scroll a page move within it and close nothing (B3 part 2, the
 * owner's point 2). A click on a name: the leaf goes out and the
 * camera flies to her and opens her card, the scroll held throughout (let go
 * as her card closes and the camera is back, as for a click on her). A click
 * on a ship on the chart while it is open: the same, for her.
 *
 * Where the open leaf would lie on the beat's caption (at 1280×720, its rows
 * opened to 24 px), the caption and the date line go while it is open and
 * come back as it closes (`aside`; before publication, the owner's order of
 * 1 December 2026). Where a chunk of its code does not load, nothing stays
 * open and the scroll is let go: everything as it was (stage B's review, M5).
 *
 * The word that opens it (its running head) is shown only where it can be:
 * through the review (CARD_CLICKS), and not while a card is open or the
 * camera glides (the scene's `ground` share); hidden, it takes no pointer
 * and no focus. Their visibility is set here, from numbers the scene has, only
 * when it changes: nothing is asked of the page each frame.
 */

/** The leaf's fade in and out, s. */
const FADE_IN = 0.25;
const FADE_OUT = 0.2;
/** How long the wheel must be still after the leaf has closed before the scroll is let go, s. */
const RELEASE_S = 0.4;
/**
 * The running head's word takes the pointer and the keyboard's focus only
 * where it is mostly in, screens within the review's ends (CARD_CLICKS): the
 * scene's timeline brings it in from 0.12 after the review's start over
 * 0.15, and out from 0.3 before its end over 0.15; at these two it reads at
 * about two thirds. (From the review's very ends, a Tab focused a word not
 * yet drawn: the review of B3 part 2.) Its look is the timeline's, as
 * before: out of that stretch it only takes no pointer and no focus (hidden
 * by its visibility, it came in at two thirds at once, a step the frames
 * against the base found at screen 9.6).
 */
const WORD_IN = 0.2;
const WORD_OUT = 0.22;

export interface IndexHost {
  root: HTMLElement;
  /** The leaf's element, once rendered. */
  leaf: () => HTMLElement | null;
  /** The leaf's groups to render; null closes it. */
  setListed: (groups: IndexGroup[] | null) => void;
  /** May it open now: the scene drawing, in the review, nothing held but the wait for the wheel after a close. */
  canOpen: () => boolean;
  /** Was the last input a key (not the pointer)? Its focus as it opens: on a name for the keyboard, on the leaf itself for the pointer (`keys.ts`, `focusIndex`). */
  keyed: () => boolean;
  hold: () => void;
  letGo: () => void;
  /** Is a ship's card open or the camera gliding (the scroll held by a card)? */
  carding: () => boolean;
  /** Her card, as a click on her opens it; false if it could not open. */
  openById: (id: string) => Promise<boolean>;
  /** The open leaf's box (left, top, right, bottom, CSS px of the frame) for the chart's lettering to keep clear of; null: none. */
  keepClear: (box: readonly number[] | null) => void;
  /**
   * The beat's caption and the date line out from under the open leaf where
   * it would lie on them (its box), back as it closes (null): `back` as it
   * goes, `now` at once, `ship` left out for her card, whose own share takes
   * them and gives them back as it closes.
   */
  aside: (box: readonly number[] | null, how?: "back" | "ship" | "now") => void;
}

export function shipIndex(host: IndexHost) {
  let groups: IndexGroup[] | null = null;
  let open = false;
  let shown = false;
  let release: gsap.core.Tween | null = null;
  /** The leaf's box as it was laid (left, top, right, bottom, CSS px of the frame). */
  const box = [0, 0, 0, 0];
  let margin: HTMLElement | null = null;
  /** The running head's word, which takes the pointer and the focus only where it is mostly in (`wordIn`). */
  let word: HTMLElement | null = null;
  let wordIn = false;
  const takes = (el: HTMLElement, yes: boolean) => {
    el.tabIndex = yes ? 0 : -1;
    el.style.pointerEvents = yes ? "" : "none";
  };
  /** The running head's own box, out under the open leaf. */
  let fade: HTMLElement | null = null;
  const on = new Map<HTMLElement, boolean>();

  const measure = () => {
    const el = host.leaf();
    if (!el || !shown) return;
    const r = el.getBoundingClientRect();
    box[0] = r.left;
    box[1] = r.top;
    box[2] = r.right;
    box[3] = r.bottom;
    // The ships' names and the plan's lettering keep clear of it (a name
    // half under its edge read 2.58:1 at 1280×720).
    host.keepClear(box);
    // And the caption goes from under it where it would lie on it (at
    // 1280×720, its rows opened to 24 px: `ShipIndexLeaf.tsx`).
    host.aside(box);
  };

  const letGoLater = () => {
    release?.kill();
    release = gsap.delayedCall(RELEASE_S, () => {
      release = null;
      if (!open && !host.carding()) host.letGo();
    });
  };

  const openIt = async (): Promise<boolean> => {
    if (open) return true;
    if (!host.canOpen()) return false;
    release?.kill();
    release = null;
    host.hold();
    open = true;
    shown = false;
    if (!groups) {
      try {
        const { indexGroups } = await import("./entries");
        groups = indexGroups();
      } catch {
        // Its chunk did not load (offline, or a tab kept open across a
        // deploy): nothing is open and the scroll is let go at once, the
        // running head and the focus as they were; the next opening asks
        // for it again. (It stood "open" with nothing shown, the scroll held
        // until a turn of the wheel: stage B's review, M5.) Closed by the
        // wheel meanwhile, its own wait lets the scroll go.
        if (open) {
          open = false;
          host.letGo();
        }
        return false;
      }
    }
    if (!open) return false;
    host.setListed(groups);
    return true;
  };

  /**
   * `back`: closed, the focus back where it was and the scroll let go once
   * the wheel is still; `ship`: for a ship's card (the scroll stays held);
   * `now`: at once (the scene goes, or no longer draws).
   */
  const close = (how: "back" | "ship" | "now" = "back") => {
    if (!open) {
      if (how === "now") {
        release?.kill();
        release = null;
      }
      return;
    }
    open = false;
    shown = false;
    host.keepClear(null);
    host.aside(null, how);
    const el = host.leaf();
    if (how !== "ship" && el?.contains(document.activeElement)) {
      // (The scroll's hold has kept where the focus was: the opening word.
      // Closed by the pointer, the focus goes to the page: given back unseen
      // to the running head, the space bar that scrolls the story pressed
      // it and opened the index again; the review of B3 part 2.)
      const was = focusWas;
      if (
        host.keyed() &&
        was instanceof HTMLElement &&
        was.isConnected &&
        was !== document.body
      )
        was.focus({ preventScroll: true });
      else (document.activeElement as HTMLElement | null)?.blur?.();
    }
    focusWas = null;
    // The running head back as the leaf goes.
    if (fade)
      gsap.to(fade, {
        opacity: 1,
        duration: how === "now" ? 0 : FADE_OUT,
        ease: "sine.inOut",
        overwrite: true,
      });
    if (el)
      gsap.to(el, {
        opacity: 0,
        duration: how === "now" ? 0 : FADE_OUT,
        ease: "sine.in",
        overwrite: true,
        onComplete: () => {
          if (!open) host.setListed(null);
        },
      });
    else host.setListed(null);
    if (how === "back") letGoLater();
    else if (how === "now") {
      release?.kill();
      release = null;
    }
  };
  let focusWas: Element | null = null;
  /** The id of the ship last picked from the leaf: its focus is on her name as it opens again. */
  let last: string | null = null;

  /** A name in the leaf, or a ship on the chart while it is open: her card. */
  const pick = async (id: string) => {
    last = id;
    const was = focusWas;
    close("ship");
    let ok = false;
    try {
      ok = await host.openById(id);
    } catch {
      ok = false;
    }
    if (ok) return;
    // Her card could not open (its chunk did not load): everything as it
    // was before the index, the caption back, the keyboard's focus on the
    // word that opened it, the scroll let go. (A throw held the scroll for
    // good: stage B's review, M5.)
    host.aside(null, "back");
    const at = document.activeElement;
    if (
      host.keyed() &&
      was instanceof HTMLElement &&
      was.isConnected &&
      was !== document.body &&
      (!at || at === document.body || host.leaf()?.contains(at))
    )
      was.focus({ preventScroll: true });
    if (!host.carding()) host.letGo();
  };

  /** Each frame, from the scene's tick: the leaf in as it is rendered; the opening words shown where they can be. */
  const frame = (screens: number, ground: number) => {
    if (open && !shown) {
      const el = host.leaf();
      if (el) {
        shown = true;
        focusWas = document.activeElement;
        gsap.to(el, {
          opacity: 1,
          duration: FADE_IN,
          ease: "sine.out",
          overwrite: true,
        });
        // The focus on the name last picked from it, else on its first;
        // opened by the pointer, on the leaf itself, with no mark
        // (`keys.ts`).
        focusIndex(el, last, !host.keyed());
        measure();
        // (Its running head, which it covers, out under it: its scrim
        // would stand out round the leaf's corner.)
        if (fade)
          gsap.to(fade, {
            opacity: 0,
            duration: FADE_IN,
            ease: "sine.inOut",
            overwrite: true,
          });
      }
    }
    const clear = ground > 0.5;
    if (margin) {
      const show =
        clear && screens >= CARD_CLICKS[0] && screens <= CARD_CLICKS[1];
      set(margin, show);
      const inner =
        show &&
        screens >= CARD_CLICKS[0] + WORD_IN &&
        screens <= CARD_CLICKS[1] - WORD_OUT;
      if (word && inner !== wordIn) {
        wordIn = inner;
        takes(word, inner);
      }
    }
  };

  // (Shown, a word takes its ancestors' visibility, never "visible" of its
  // own: that would stand through a text layer hidden for a still's shot,
  // and the review's still came out with the running head in it.)
  const set = (el: HTMLElement, show: boolean) => {
    if (on.get(el) === show) return;
    on.set(el, show);
    el.style.visibility = show ? "" : "hidden";
  };

  /** The opening word, found in the page. */
  const refresh = () => {
    on.clear();
    margin = host.root.querySelector<HTMLElement>("[data-el=index-inner]");
    word = margin?.querySelector<HTMLElement>("[data-el=index-word]") ?? null;
    wordIn = false;
    if (word) takes(word, false);
    fade = margin?.querySelector<HTMLElement>("[data-el=index-fade]") ?? null;
  };

  /** Is a point of the frame on the open leaf? */
  const covers = (x: number, y: number) =>
    shown && x >= box[0] && x <= box[2] && y >= box[1] && y <= box[3];

  /** The running head, where it shows and so can take the keyboard's focus; else null. */
  const head = (): HTMLElement | null =>
    margin && word && on.get(margin) === true && wordIn ? word : null;

  /** A turn of the wheel with the scroll held by the index: closes it; the scroll waits for the wheel to be still. */
  const wheel = () => {
    if (open) close("back");
    else if (release) letGoLater();
  };

  return {
    open: openIt,
    close,
    toggle: () => (open ? close("back") : void openIt()),
    pick,
    frame,
    refresh,
    measure,
    covers,
    head,
    wheel,
    isOpen: () => open,
    /** Is the scroll held only by the wait for the wheel to be still after the leaf closed? (It may open again then.) */
    waiting: () => release !== null,
    /** Is the open leaf in (rendered, and the focus given to it)? */
    isShown: () => shown,
    state: () => ({ open, shown, box: [...box] }),
    contains: (target: Element) => host.leaf()?.contains(target) ?? false,
  };
}

export type ShipIndex = ReturnType<typeof shipIndex>;
