/**
 * Scene 3's words. Edit the strings here; the scene reads nothing else.
 *
 * The chapter marker is the brief's own (the owner decides on it at stage
 * A's review). The captions are **drafts for the owner's approval** (A4
 * part 2): each says only what docs/history-notes.md has, "Scene 3: the
 * fleets and the plan" (the sources are named in docs/decisions.md, "Scene
 * 3, A4 part 2", "The words"). The second says that the fleet begins to
 * form its two columns (the owner's answer of 20 November 2026: the columns
 * read as lines only from about 9.00).
 *
 * The beats' captions are **approved by the owner with his edits** (his
 * message of 20 November 2026, session 58; docs/decisions.md, "Scene 3, A4
 * part 3", "The beats' captions"): the plan's carries the memorandum's line
 * (the wording of every printing, in Nicolas's capitals: docs/history-
 * notes.md, "Caption lines") and no longer puts Nelson "at the centre" (the
 * memorandum's attack from windward leaves him the rest of the enemy's
 * ships); the columns' has the bearing up before the signal for East; the
 * approach's names no ship for the Victory and no motive of her course.
 *
 * The two close-ups' captions (`victory`, `trinidad`): her name, her guns
 * by her rate (`ships.data.ts`), whose flagship she is and her captain, and
 * one thing of her the close-up shows; the sources are named in
 * docs/decisions.md, "Scene 3, A4 part 3", "The close-ups' captions". The
 * Santísima Trinidad's is approved by the owner (session 59). The Victory's
 * is the owner's own wording, word for word (session 61, 21 November 2026;
 * docs/decisions.md, "The day session after the owner's look"): her paint
 * by its period name, "a la Nelson", a fashion most of his captains
 * followed without any order (docs/history-notes.md, "A fashion, not an
 * order", "The name"); not the modern "Nelson chequer".
 * The approach's says "the centre of the line" (his edit of session 59).
 *
 * The review's two passes' captions (`british`, `allied`) end with the one
 * hint of the ships' cards, the owner's sentence (28 November 2026, session
 * 73; docs/decisions.md, "Scene 3, stage B: B2 part 4"): "Click any ship of
 * the line to open her card." No other hint: none that pops up, none by the
 * pointer.
 */
export const fleetsContent = {
  chapter: "III. The fleets and the plan",
  /** The date line: the date, and after it the hour by fleet time (`hourText`). */
  date: "21 October 1805",
  captions: {
    dawn: "First light, 21 October. Twenty-seven British ships of the line lie in loose order; some eleven miles to the east, the thirty-three of the combined fleet stand south. Nelson signals: form two columns, bear up for the enemy, prepare for battle.",
    columns:
      "Ship by ship the British have borne up for the enemy and made more sail. About a quarter to seven Nelson gives the course: east. The fleet begins to form its two columns, his own to windward, Collingwood's to leeward. In these light airs it will take some two hours.",
    wear: "At eight Villeneuve signals the combined fleet to wear together and stand north, back toward Cádiz. In faint airs and a heavy westerly swell the turn takes nearly two hours. The line comes out of it bent into a crescent, with ships doubled in places.",
    plan: "Nelson's plan, given to his captains twelve days earlier: no single line of battle. The fleet attacks as it sails, in two columns. Collingwood is to cut off the enemy's rear and overwhelm it; Nelson is to keep the rest from coming to its help. “No Captain can do very wrong if he places his Ship alongside that of an Enemy.”",
    british:
      "Eleven o'clock. The British come down at two or three knots, under every sail they can set. Collingwood in the Royal Sovereign leads the lee column, fifteen ships; Nelson in the Victory leads the weather column, twelve. Click any ship of the line to open her card.",
    victory:
      "The Victory, 100 guns: Vice-Admiral Lord Nelson's flagship, Thomas Masterman Hardy her captain. Black, with ochre bands and black port lids: painted “a la Nelson”, as most of his captains painted theirs, without any order.",
    trinidad:
      "The Santísima Trinidad, 136 guns: Rear-Admiral Cisneros's flagship, Brigadier Uriarte her captain. A three-decker given a fourth tier of guns in 1795; at her head, a white carving of the Holy Trinity.",
    allied:
      "The combined fleet waits, almost without way: thirty-three ships of the line, eighteen French and fifteen Spanish, under Villeneuve in the Bucentaure. Not one shows her colours yet. Click any ship of the line to open her card.",
    approach:
      "The columns come on. By twenty to twelve they are a mile and a half from the line, the Royal Sovereign coming down on the Santa Ana, the Victory on the centre of the line. Within half an hour the first gun will fire.",
  },
} as const;

export type FleetsCaption = keyof typeof fleetsContent.captions;

/**
 * The hour after the date on the date line: fleet time to the nearest five
 * minutes, as the logs wrote it ("6.40"), a.m. throughout (the scene ends
 * at 11.40). The research's hours are no finer than that
 * (docs/history-notes.md, "Clocks and the date line").
 */
export function hourText(clock: number): string {
  const minutes = Math.round((clock * 60) / 5) * 5;
  const hour = Math.floor(minutes / 60);
  return `, ${hour}.${String(minutes % 60).padStart(2, "0")} a.m.`;
}
