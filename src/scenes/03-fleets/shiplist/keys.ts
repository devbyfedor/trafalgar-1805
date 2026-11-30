/**
 * The keyboard in the index's leaf and in a ship's card (stage B, B3 part 2;
 * the owner's order of 30 November 2026; docs/decisions.md, "B3 part 2"):
 * one model wherever they open, over the chart and over the stills (both of
 * the stills' modes).
 *
 * - Tab and Shift+Tab go round the open leaf's own words (its buttons) and
 *   never out of it while it is open.
 * - In the index: the up and down arrows go from name to name in the order
 *   of its lists (a column's last name, then the next column's first); the
 *   left and right arrows to the name nearest in height in the column beside;
 *   Home and End to its first name and its last.
 * - The keys that scroll a page (SCROLL_KEYS) never close a leaf, and while
 *   one is open they scroll nothing: a reader reads an open card with them
 *   (B2 part 5's item in docs/backlog.md). Escape closes it; Enter on a word
 *   presses it; the space bar presses a name in the index, as on any button,
 *   but nothing in a card: there its one word is "Close", where its focus
 *   is, and the space bar is one of the keys a reader reads it with (the
 *   owner's point 2; B3 part 2, the keys helper).
 * - The focus as a leaf opens: the index's on the name last picked from it,
 *   else on its first; a card's on its "Close" (her text is the dialog's
 *   description, read with it); and on the leaf itself, the labelled dialog,
 *   where the pointer opened it (`focusIndex`, `focusCard`: after a click
 *   on a word the keyboard had focused, a script's focus on a name showed
 *   its mark, the review of B3 part 2). So the keyboard's focus is on a word that
 *   shows it, and the mouse's shows nothing new.
 *   As a leaf closes, the focus goes back where it was before it opened (for
 *   a card opened from the index, the word that opened the index).
 */

/** The keys that scroll a page. */
export const SCROLL_KEYS: ReadonlySet<string> = new Set([
  "ArrowUp",
  "ArrowDown",
  "ArrowLeft",
  "ArrowRight",
  "PageUp",
  "PageDown",
  "Home",
  "End",
  " ",
]);

/** The index's names (`ShipIndexLeaf.tsx`). */
const NAMES = "[data-el=ship-index-name]";

const focus = (el: HTMLElement | null | undefined): boolean => {
  if (!el) return false;
  el.focus({ preventScroll: true });
  return true;
};

/** Tab (or Shift+Tab, `back`) within an open leaf: round its words. */
export function leafTab(leaf: HTMLElement, back: boolean): void {
  const all = Array.from(leaf.querySelectorAll<HTMLElement>("button"));
  if (!all.length) return;
  const at = all.indexOf(document.activeElement as HTMLElement);
  const next =
    at < 0
      ? back
        ? all.length - 1
        : 0
      : (at + (back ? all.length - 1 : 1)) % all.length;
  focus(all[next]);
}

/**
 * The name in the column beside the `at`th, to the right or the left: of
 * the column nearest that way (a column's names share their left edge), the
 * one nearest in height; `at` itself where there is none.
 */
function beside(names: HTMLElement[], at: number, right: boolean): number {
  const here = names[at]?.getBoundingClientRect();
  if (!here) return at;
  const middle = (here.top + here.bottom) / 2;
  let best = at;
  let bestX = Number.POSITIVE_INFINITY;
  let bestY = Number.POSITIVE_INFINITY;
  for (let i = 0; i < names.length; i++) {
    const r = names[i]?.getBoundingClientRect();
    if (!r) continue;
    const dx = right ? r.left - here.left : here.left - r.left;
    // (Its own column, or the other way.)
    if (dx <= here.height / 2) continue;
    const dy = Math.abs((r.top + r.bottom) / 2 - middle);
    if (dx < bestX - 1 || (Math.abs(dx - bestX) <= 1 && dy < bestY)) {
      best = i;
      bestX = Math.min(bestX, dx);
      bestY = dy;
    }
  }
  return best;
}

/**
 * An arrow, Home or End with the index's leaf open: the focus to the name
 * it asks for. True when the key is the index's (the caller then prevents
 * the page's own use of it); false for any other key.
 */
export function indexKey(leaf: HTMLElement, key: string): boolean {
  const names = Array.from(leaf.querySelectorAll<HTMLElement>(NAMES));
  if (!names.length) return false;
  const at = names.indexOf(document.activeElement as HTMLElement);
  const last = names.length - 1;
  switch (key) {
    case "ArrowDown":
      focus(names[at < 0 ? 0 : Math.min(last, at + 1)]);
      return true;
    case "ArrowUp":
      focus(names[at < 0 ? last : Math.max(0, at - 1)]);
      return true;
    case "Home":
      focus(names[0]);
      return true;
    case "End":
      focus(names[last]);
      return true;
    case "ArrowLeft":
    case "ArrowRight":
      focus(names[at < 0 ? 0 : beside(names, at, key === "ArrowRight")]);
      return true;
    default:
      return false;
  }
}

/**
 * As the index opens: the focus on the name last picked from it (her id),
 * else on its first name; opened by the pointer (`byPointer`), on the leaf
 * itself, with no mark (Tab and the arrows then go to its first name).
 */
export function focusIndex(
  leaf: HTMLElement,
  last: string | null,
  byPointer = false,
): void {
  if (byPointer && focus(leaf)) return;
  const picked = last
    ? leaf.querySelector<HTMLElement>(`${NAMES}[data-ship="${last}"]`)
    : null;
  if (!focus(picked) && !focus(leaf.querySelector<HTMLElement>(NAMES)))
    focus(leaf);
}

/**
 * As a ship's card opens: the focus on its "Close"; opened by the pointer
 * (`byPointer`: a click on her, or on her name), on the leaf itself, a
 * labelled dialog read with its description, from which Tab goes on to
 * "Close". (A script's focus on "Close" after a click on the chart, where
 * nothing had the focus, matched `:focus-visible` in Chromium and underlined
 * it: a mouse reader must see nothing he did not see before.)
 */
export function focusCard(leaf: HTMLElement, byPointer = false): void {
  if (
    byPointer ||
    !focus(leaf.querySelector<HTMLElement>("[data-el=ship-card-close]"))
  )
    focus(leaf);
}

/** The keys that are only modifiers: they do not make the last input the keyboard's. */
export const MODIFIER_KEYS: ReadonlySet<string> = new Set([
  "Shift",
  "Control",
  "Alt",
  "Meta",
  "AltGraph",
  "CapsLock",
]);
