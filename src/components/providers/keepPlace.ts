import type Lenis from "lenis";
import { ScrollTrigger } from "@/lib/gsap";

/**
 * The reader's place in the story, kept across a change of the window's
 * size (the owner's answer of 8 December 2026, session 105).
 *
 * Every scene is laid out in screens: its pin runs so many window heights.
 * When the window changes size, ScrollTrigger lays the pins out anew but
 * gives the page back the same number of pixels of scroll, which is another
 * place in the story (a window made 1920×1080 from 1280×720 in scene 3 set
 * the reader 11.5 screens back, in scene 2). So the place is read from the
 * pins as they were laid out at the old size (which pin, and how far
 * through it) and given back once ScrollTrigger has laid them out at the
 * new one: the same scene, the same point of it.
 *
 * After every refresh the pins' ends are noted with the window's size. A
 * refresh at another size than the last one's is a resize: the place is
 * taken from the last scroll made at the old size (a window made smaller
 * may clamp the scroll before the refresh; whatever the page scrolls at the
 * new size before it is ignored) against the pins as they were, and given
 * back. ScrollTrigger refreshes 0.2 s after the last resize, but waits
 * while the reader scrolls; here the refresh is asked for at the latest
 * 0.25 s after the last resize, so the place is never held long. Returns
 * the cleanup.
 */
export function keepPlace(lenis: Lenis): () => void {
  let laid = layout();
  /** The last scroll seen at the size of the last refresh, CSS px. */
  let last = window.scrollY;
  let timer = 0;

  const resized = () =>
    window.innerWidth !== laid.width || window.innerHeight !== laid.height;

  const onScroll = () => {
    if (!resized()) last = window.scrollY;
  };

  const onResize = () => {
    window.clearTimeout(timer);
    timer = window.setTimeout(() => {
      if (resized()) ScrollTrigger.refresh();
    }, HOLD_MS);
  };

  const onRefresh = () => {
    window.clearTimeout(timer);
    if (resized()) {
      const y = Math.round(placeAgain(laid, last));
      lenis.resize();
      lenis.scrollTo(y, { immediate: true, force: true });
      // ScrollTrigger reads the scroll from a copy kept until the next
      // scroll event, and its refresh has just left the old pixels in it:
      // set through its own scroll function, the update below reads the
      // place given back, not the old pixels, in this very frame.
      ScrollTrigger.getScrollFunc(window)(y);
      ScrollTrigger.update();
    }
    laid = layout();
    last = window.scrollY;
  };

  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onResize);
  ScrollTrigger.addEventListener("refresh", onRefresh);
  return () => {
    window.clearTimeout(timer);
    window.removeEventListener("scroll", onScroll);
    window.removeEventListener("resize", onResize);
    ScrollTrigger.removeEventListener("refresh", onRefresh);
  };
}

/** The longest a place is held after the last resize before the refresh is asked for, ms. */
const HOLD_MS = 250;

/** A pinned trigger's two ends as laid out. */
interface Mark {
  trigger: ScrollTrigger;
  start: number;
  end: number;
}

/** The pins as the last refresh laid them out, and the window they were laid out for. */
interface Layout {
  width: number;
  height: number;
  /** The page's whole scroll, CSS px. */
  max: number;
  marks: Mark[];
}

function layout(): Layout {
  return {
    width: window.innerWidth,
    height: window.innerHeight,
    max: ScrollTrigger.maxScroll(window),
    marks: ScrollTrigger.getAll()
      .filter(
        (t) => t.pin && Number.isFinite(t.start) && Number.isFinite(t.end),
      )
      .map((t) => ({ trigger: t, start: t.start, end: t.end })),
  };
}

/**
 * The scroll at the new size for a place `y` of the old layout: the pins'
 * ends, the page's top and its end, as they were and as they are, in the
 * order they were; the place found between two of them and set at the same
 * share of the way between the same two now. If the pins are no longer in
 * the same order, the place is kept as a share of the whole page.
 */
function placeAgain(old: Layout, y: number): number {
  const max = ScrollTrigger.maxScroll(window);
  const alive = new Set(ScrollTrigger.getAll());
  const pairs: [number, number][] = [
    [0, 0],
    [old.max, max],
  ];
  for (const m of old.marks) {
    if (!alive.has(m.trigger)) continue;
    pairs.push([m.start, m.trigger.start], [m.end, m.trigger.end]);
  }
  pairs.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const at = Math.min(Math.max(y, 0), old.max);
  const share = () => (old.max > 0 ? (at / old.max) * max : at);
  for (let i = 1; i < pairs.length; i++)
    if (pairs[i][1] < pairs[i - 1][1]) return share();
  for (let i = 1; i < pairs.length; i++) {
    const [a0, b0] = pairs[i - 1];
    const [a1, b1] = pairs[i];
    if (at > a1 || a1 <= a0) continue;
    return b0 + ((at - a0) / (a1 - a0)) * (b1 - b0);
  }
  return share();
}
