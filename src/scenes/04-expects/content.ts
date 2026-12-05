/**
 * Scene 4's words. Edit the strings here; the scene reads nothing else.
 *
 * The chapter marker is the brief's own ("IV. England expects"; the owner
 * may rename it at stage A's review). The captions are **drafts for the
 * owner's approval** (A3 part 1), written from docs/history-notes.md,
 * "Scene 4: England expects", alone (the claim numbers in brackets point
 * there): each at most four lines at every size; the owner has their
 * English checked before a merge.
 *
 * - `expects` (beat 1): the signal by its logged form, with "that" (W1, W2),
 *   Pasco, who made it (W3), Popham's code, twelve hoists (T5, T6).
 * - `confides` (beat 1): "confides" changed to "expects" for the code
 *   book's sake (W3, T8); answered and repeated (T10); No. 63, to prepare
 *   to anchor at the close of day (T11, W9).
 * - `firstGun` (beat 2): the Fougueux's colours and broadside at the Royal
 *   Sovereign, about 12.05 (T19); the allied colours along the line with the
 *   fire (T16, O12); No. 16 at 12.07 (4a.14, W9).
 * - `sovereign` (beat 3): through the line under the Santa Ana's stern,
 *   raking her with a double-shotted broadside (T21, T22, O3, O4); the
 *   Belleisle half a mile astern as she breaks through (T23, P28). Neither
 *   remark on the Royal Sovereign is quoted: no named witness (the owner's
 *   rule of 3 December 2026: as hearsay or not at all).
 * - `underFire` (beat 4): the ranging shots short, alongside, over, then
 *   through her main topgallant sail (4a.3, 4a.5; V16, V17); the
 *   broadsides of seven or eight ships (T26, V17, V18); no broadside of her
 *   own before the break (4a.6; the owner's reading).
 * - `rigging` (beat 4): aimed high (T26, V17, V18); the studding sails and
 *   their booms shot away (V18, V20); the mizzen topmast about 12.42 (4a.7).
 * - `quarterdeck` (beat 4; the owner's decision 3 of 5 December 2026, in
 *   place of the close-up): the wheel's four spokes, still steering (EB31);
 *   the shot between Nelson and Hardy about 12.47, the buckle torn from
 *   Hardy's shoe, "This is too warm work, Hardy, to last long" (V23, Q14,
 *   W8). No blood; Scott is not named.
 * - `stern` (beat 6): Hardy's warning and Nelson's "take your choice", in
 *   reported speech (W8, Q17); the bow under the Bucentaure's stern, the
 *   Redoutable closing up astern of her (P27, P20).
 */
export const expectsContent = {
  chapter: "IV. England expects",
  /** The date line: the date, and after it the hour by fleet time (`hourText`). */
  date: "21 October 1805",
  captions: {
    expects:
      "Nelson has one more signal for the fleet. His signal officer, Lieutenant John Pasco, sends it up in Popham's code, a word or a letter to a hoist, twelve hoists one after another: “England expects that every man will do his duty.”",
    confides:
      "Nelson had asked for “confides”. Pasco offered “expects”, a word in the code book, where “confides” would have had to be spelt out. The fleet answers and repeats it. Then No. 63 goes up: prepare to anchor at the close of day.",
    firstGun:
      "Five past twelve. Far off to the south-east, the Fougueux hoists her colours and fires the first broadside of the day, at the Royal Sovereign. Along the allied line the colours go up. In the Victory, No. 16: “Engage the enemy more closely.”",
    sovereign:
      "Collingwood's Royal Sovereign, far ahead of her column, goes through the allied line alone, under the stern of the Santa Ana, and rakes her with a double-shotted broadside. The Belleisle, next astern of her, is still half a mile behind.",
    underFire:
      "Now the centre of the allied line opens on the Victory. The first shots fall short, then over; one goes through her main topgallant sail. For half an hour she comes on under the fire of seven or eight ships without firing a broadside.",
    rigging:
      "The fire is aimed high, at her masts and sails. One after another her studding sails come down, their booms shot away at the yardarms. At about twenty to one her mizzen topmast is shot away.",
    quarterdeck:
      "Her wheel has lost four spokes and still steers. A shot passes between Nelson and Hardy as they walk the quarterdeck; a splinter tears the buckle from Hardy's shoe. Nelson: “This is too warm work, Hardy, to last long.”",
    stern:
      "Five to one. Hardy warns that they cannot break through without running on board one of the enemy; Nelson tells him to take his choice. Her bow swings under the stern of the Bucentaure, Villeneuve's flagship, the Redoutable closing up astern of her.",
  },
} as const;

export type ExpectsCaption = keyof typeof expectsContent.captions;

/**
 * The hour after the date on the date line (`clock`: minutes after 11.40),
 * fleet time to the nearest five minutes, as the logs wrote it: "11.40
 * a.m.", "noon", "12.05 p.m." (docs/history-notes.md, "Clocks and the
 * hour": 11.40 at the join, "noon" at 12.00, 12.55 at the end).
 */
export function hourText(minute: number): string {
  const m = Math.round((11 * 60 + 40 + minute) / 5) * 5;
  if (m === 12 * 60) return ", noon";
  const hour = Math.floor(m / 60);
  const mm = String(m % 60).padStart(2, "0");
  return hour < 12 ? `, ${hour}.${mm} a.m.` : `, ${hour}.${mm} p.m.`;
}
