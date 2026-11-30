import { gsap } from "@/lib/gsap";
import { CARD_CLICKS, FLEETS_CAPTIONS } from "../beats";
import type { IndexGroup } from "./entries";
import type { IndexVariant } from "./words";

/**
 * The index of the ships' opening and closing (stage B, B3 part 1; the
 * owner's order of 30 November 2026), made by the scene's effect
 * (`Scene03Fleets.tsx`), which gives it the card's own ways: the scroll held
 * as a card holds it (`hold`, `letGo`), and a ship's card opened by her id
 * through the same path as a click on her (`openById`).
 *
 * Opening holds the scroll; the leaf comes in by a short fade and takes the
 * keyboard's focus. "Close", Escape, a click elsewhere, a turn of the wheel
 * or a key that scrolls closes it and scrolls nothing (the scroll is let go
 * once the leaf is out and the wheel has been still for RELEASE_S), and the
 * focus goes back where it was. A click on a name: the leaf goes out and the
 * camera flies to her and opens her card, the scroll held throughout (let go
 * as her card closes and the camera is back, as for a click on her). A click
 * on a ship on the chart while it is open: the same, for her.
 *
 * The words that open it are shown only where they can: through the review
 * (CARD_CLICKS) in the `margin` variant, while a pass caption stands in the
 * `caption` variant, and in neither while a card is open or the camera
 * glides (the scene's `ground` share); hidden, they take no pointer and no
 * focus. Their visibility is set here, from numbers the scene has, only
 * when it changes: nothing is asked of the page each frame.
 */

/** The leaf's fade in and out, s. */
const FADE_IN = 0.25;
const FADE_OUT = 0.2;
/** How long the wheel must be still after the leaf has closed before the scroll is let go, s. */
const RELEASE_S = 0.4;
/** The captions that carry the opening words in the `caption` variant. */
const PASSES = ["british", "allied"] as const;

export interface IndexHost {
  root: HTMLElement;
  variant: IndexVariant;
  /** The leaf's element, once rendered. */
  leaf: () => HTMLElement | null;
  /** The leaf's groups to render; null closes it. */
  setListed: (groups: IndexGroup[] | null) => void;
  /** May it open now: the scene drawing, in the review, nothing held. */
  canOpen: () => boolean;
  hold: () => void;
  letGo: () => void;
  /** Is a ship's card open or the camera gliding (the scroll held by a card)? */
  carding: () => boolean;
  /** Her card, as a click on her opens it; false if it could not open. */
  openById: (id: string) => Promise<boolean>;
  /** The open leaf's box (left, top, right, bottom, CSS px of the frame) for the chart's lettering to keep clear of; null: none. */
  keepClear: (box: readonly number[] | null) => void;
}

export function shipIndex(host: IndexHost) {
  let groups: IndexGroup[] | null = null;
  let open = false;
  let shown = false;
  let release: gsap.core.Tween | null = null;
  /** The leaf's box as it was laid (left, top, right, bottom, CSS px of the frame). */
  const box = [0, 0, 0, 0];
  /** The `caption` variant's words, each with its caption. */
  let words: { caption: (typeof PASSES)[number]; el: HTMLElement }[] = [];
  let margin: HTMLElement | null = null;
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
      const { indexGroups } = await import("./entries");
      groups = indexGroups();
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
    const el = host.leaf();
    if (how !== "ship" && el?.contains(document.activeElement)) {
      // (The scroll's hold has kept where the focus was: the opening word.)
      const was = focusWas;
      if (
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

  /** A name in the leaf, or a ship on the chart while it is open: her card. */
  const pick = async (id: string) => {
    close("ship");
    const ok = await host.openById(id);
    if (!ok && !host.carding()) host.letGo();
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
        el.focus({ preventScroll: true });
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
    }
    // (An indexed loop: nothing made a frame.)
    for (let i = 0; i < words.length; i++) {
      const word = words[i];
      if (!word) continue;
      const [a, , , d] = FLEETS_CAPTIONS[word.caption];
      set(word.el, clear && screens > a && screens < d);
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

  /** The opening words, found again once the page has them (the variant is set after the first render). */
  const refresh = () => {
    on.clear();
    margin =
      host.variant === "margin"
        ? host.root.querySelector<HTMLElement>("[data-el=index-inner]")
        : null;
    fade = margin?.querySelector<HTMLElement>("[data-el=index-fade]") ?? null;
    words = [];
    if (host.variant !== "caption") return;
    for (const caption of PASSES) {
      const el = host.root.querySelector<HTMLElement>(
        `[data-caption=${caption}] [data-el=index-word]`,
      );
      if (el) words.push({ caption, el });
    }
  };

  /** Is a point of the frame on the open leaf? */
  const covers = (x: number, y: number) =>
    shown && x >= box[0] && x <= box[2] && y >= box[1] && y <= box[3];

  /** Tab within the leaf: its names and "Close", round and round. */
  const tab = (back: boolean) => {
    const el = host.leaf();
    if (!el) return;
    const all = Array.from(el.querySelectorAll<HTMLElement>("button"));
    if (!all.length) return;
    const at = all.indexOf(document.activeElement as HTMLElement);
    const next =
      at < 0
        ? back
          ? all.length - 1
          : 0
        : (at + (back ? all.length - 1 : 1)) % all.length;
    all[next]?.focus({ preventScroll: true });
  };

  /** A key that scrolls the page, with the leaf open: the arrows go from name to name; the others close it. */
  const key = (name: string) => {
    if (name === "ArrowDown" || name === "ArrowUp") {
      tab(name === "ArrowUp");
      return;
    }
    if (name === "ArrowLeft" || name === "ArrowRight") return;
    close("back");
  };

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
    tab,
    key,
    wheel,
    isOpen: () => open,
    state: () => ({ open, shown, variant: host.variant, box: [...box] }),
    contains: (target: Element) => host.leaf()?.contains(target) ?? false,
  };
}

export type ShipIndex = ReturnType<typeof shipIndex>;
