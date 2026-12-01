/**
 * Is a font set's `loadingdone` the cards' italic face alone?
 *
 * The site's one italic face (Baskervville's italic, `@/fonts`,
 * `textItalicFace`) is not preloaded: scene 3 asks for it once its own code
 * has loaded, some seconds after the first paint, and the font set then
 * fires `loadingdone` a second time. The face is set only on the ships'
 * cards, the index of the ships and its running head, leaves laid over the
 * frame that take no part in the page's layout, and on the phones' list,
 * where there is no pin and no split text. So the listeners that follow a
 * face's coming with the page's layout (the page-wide
 * `ScrollTrigger.refresh()`, scene 1's title and the closing card split
 * again) pass over that event: with it they ran in one task wherever the
 * reader was, in scene 1 or 2 if he had begun to scroll at once (stage B's
 * review, I1; docs/reviews/stage-b-review.md). Every other face's coming is
 * followed as before.
 */
export function cardsItalicOnly(event: Event): boolean {
  const faces = (event as Partial<FontFaceSetLoadEvent>).fontfaces;
  return (
    Array.isArray(faces) &&
    faces.length > 0 &&
    faces.every((face) => face.style === "italic")
  );
}
