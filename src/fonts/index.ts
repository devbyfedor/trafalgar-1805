import localFont from "next/font/local";

/**
 * The two type roles (docs/fonts.md). next/font hashes these files into
 * /_next/static/media/, preloads them from the root layout and sets the two
 * variables on <html>; globals.css maps them to --font-display and
 * --font-text. Each face's OFL licence sits next to it in this folder.
 *
 * Only the upright faces are wired for the site as a whole: nothing in
 * scene 1 is italic, and every file in a call is preloaded. Baskervville's
 * italic is wired for scene 3's cards alone (below); Bodoni Moda's is here
 * for later scenes.
 *
 * next/font needs module-scope consts with literal options, so the fallback
 * stack is written out twice. `adjustFontFallback: false` keeps that serif
 * stack instead of a metric-adjusted Arial.
 */

/** Bodoni Moda (wght 400–900, opsz 6–96): the title. */
export const displayFace = localFont({
  src: "./BodoniModa-Variable.woff2",
  weight: "400 900",
  style: "normal",
  variable: "--font-display-face",
  display: "swap",
  adjustFontFallback: false,
  fallback: [
    "'Iowan Old Style'",
    "'Palatino Linotype'",
    "'Book Antiqua'",
    "Palatino",
    "Georgia",
    "serif",
  ],
});

/**
 * Baskervville's italic (wght 400–700): the ships' cards in scene 3, the
 * heads their paragraphs run in from and the like. A family of its own, set
 * only on the card (its `variable` class on the card's own element), so no
 * other text of the site can take it up; not preloaded: the card asks for it
 * once scene 3's own code has loaded.
 */
export const textItalicFace = localFont({
  src: "./Baskervville-Italic-Variable.woff2",
  weight: "400 700",
  style: "italic",
  variable: "--font-text-italic-face",
  display: "swap",
  preload: false,
  adjustFontFallback: false,
  fallback: [
    "'Iowan Old Style'",
    "'Palatino Linotype'",
    "'Book Antiqua'",
    "Palatino",
    "Georgia",
    "serif",
  ],
});

/** Baskervville (wght 400–700): everything else. */
export const textFace = localFont({
  src: "./Baskervville-Variable.woff2",
  weight: "400 700",
  style: "normal",
  variable: "--font-text-face",
  display: "swap",
  adjustFontFallback: false,
  fallback: [
    "'Iowan Old Style'",
    "'Palatino Linotype'",
    "'Book Antiqua'",
    "Palatino",
    "Georgia",
    "serif",
  ],
});
