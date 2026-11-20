/**
 * Scene 3's words. Edit the strings here; the scene reads nothing else.
 *
 * The chapter marker is the brief's own (the owner decides on it at stage
 * A's review). The captions are **drafts for the owner's approval** (A4
 * part 2): each says only what docs/history-notes.md has, "Scene 3: the
 * fleets and the plan" (the sources are named in docs/decisions.md, "Scene
 * 3, A4 part 2", "The words"). The second says that the fleet begins to
 * form its two columns (the owner's answer of 20 November 2026: the columns
 * read as lines only from about 9.00). The two close-ups' captions are A4
 * part 3's.
 */
export const fleetsContent = {
  chapter: "III. The fleets and the plan",
  /** The date line: the date, and after it the hour by fleet time (`hourText`). */
  date: "21 October 1805",
  captions: {
    dawn: "First light, 21 October. Twenty-seven British ships of the line lie in loose order; some eleven miles to the east, the thirty-three of the combined fleet stand south. Nelson signals: form two columns, bear up for the enemy, prepare for battle.",
    columns:
      "About a quarter to seven Nelson gives the course: east. Ship by ship the British bear up and make more sail, and the fleet begins to form its two columns, his own to windward, Collingwood's to leeward. In these light airs it will take some two hours.",
    wear: "At eight Villeneuve signals the combined fleet to wear together and stand north, back toward Cádiz. In faint airs and a heavy westerly swell the turn takes nearly two hours. The line comes out of it bent into a crescent, with ships doubled in places.",
    plan: "Nelson's plan, given to his captains twelve days earlier: no single line of battle. The fleet attacks as it sails, in two columns. Collingwood is to cut off the enemy's rear and overwhelm it; Nelson, at the centre, is to keep the rest from coming to its help.",
    british:
      "Eleven o'clock. The British come down at two or three knots, under every sail they can set. Collingwood in the Royal Sovereign leads the lee column, fifteen ships; Nelson in the Victory leads the weather column, twelve.",
    allied:
      "The combined fleet waits, almost without way: thirty-three ships of the line, eighteen French and fifteen Spanish, under Villeneuve in the Bucentaure. Not one shows her colours yet.",
    approach:
      "The columns come on. By twenty to twelve they are a mile and a half from the line, the Royal Sovereign steering for the Santa Ana, the Victory for the Bucentaure. Within half an hour the first gun will fire.",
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
