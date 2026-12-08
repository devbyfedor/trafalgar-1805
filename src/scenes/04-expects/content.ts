/**
 * Scene 4's words. Edit the strings here; the scene reads nothing else.
 *
 * The chapter marker is the brief's own ("IV. England expects"; the owner
 * may rename it at stage A's review). The captions were drafted in A3
 * part 1 from docs/history-notes.md, "Scene 4: England expects", alone (the
 * claim numbers in brackets point there); **the owner checked their English
 * and facts and gave the words of all but `sovereign`** (A3 part 2, 5
 * December 2026; `sovereign` is the draft he kept). Each at most four lines
 * at every size.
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
 * - `broadside` (beat 7; the owner's words of 6 December 2026, session
 *   98, shortened by him on 7 December 2026, session 100, to stand in four
 *   lines): the pass close under the stern (7.1), the forecastle's
 *   carronade into the cabin windows first (7.2), then her guns one after
 *   another, some fifty in barely two minutes (7.3) (docs/history-notes.md,
 *   "Beat 7: the first broadside"). The smoke over both ships (7.9) is
 *   left to the picture.
 *
 * Apostrophes are straight ('), as in scenes 1 to 3 (the owner's answer 3
 * of session 100); quotation marks are typographic (“ ”).
 */
export const expectsContent = {
  chapter: "IV. England expects",
  /** The date line: the date, and after it the hour by fleet time (`hourText`). */
  date: "21 October 1805",
  captions: {
    expects:
      "Nelson sends a message to the fleet. His signal officer, Lieutenant John Pasco, makes it in Popham's code, a word or a letter to each hoist, twelve hoists one after another: “England expects that every man will do his duty.”",
    confides:
      "Nelson had asked for “confides”; Pasco suggested “expects”, which was in the code book, while “confides” would have had to be spelt. The fleet answers; in some ships the men cheer. Then No. 63: prepare to anchor after the close of day.",
    firstGun:
      "Five past twelve. Far off to the south-east, the Fougueux opens fire on the Royal Sovereign: the first shots of the battle. Along the allied line the colours go up. In the Victory, No. 16: “Engage the enemy more closely.”",
    sovereign:
      "Collingwood's Royal Sovereign, far ahead of her column, goes through the allied line alone, under the stern of the Santa Ana, and rakes her with a double-shotted broadside. The Belleisle, next astern of her, is still half a mile behind.",
    underFire:
      "The centre of the allied line opens on the Victory. The first shots fall short, then go over; one passes through her main topgallant sail. For more than half an hour she comes on under the fire of seven or eight ships without firing a broadside.",
    rigging:
      "The fire is aimed high, at her masts and sails. One after another her studding sails come down, their booms shot away close to the yardarms. At about twenty to one a shot brings down her mizzen topmast.",
    quarterdeck:
      "Four spokes are shot from her wheel; she still answers the helm. A shot passes between Nelson and Hardy on the quarterdeck, and a splinter tears the buckle from Hardy's shoe. Nelson smiles: “This is too warm work, Hardy, to last long.”",
    stern:
      "Hardy warns that they cannot break through without running on board one of the enemy; Nelson tells him to take his choice. Five to one: her bow swings under the stern of the Bucentaure, Villeneuve's flagship, as the Redoutable presses up to close the gap.",
    broadside:
      "The Victory passes so close under the Bucentaure's stern that her yards cross above the French flagship's poop. Her forecastle carronade fires first, into the cabin windows; then her guns, one after another: some fifty in barely two minutes.",
  },
} as const;

export type ExpectsCaption = keyof typeof expectsContent.captions;

/**
 * The hour after the date on the date line (`clock`: minutes after 11.40),
 * fleet time to the nearest five minutes, as the logs wrote it: "11.40
 * a.m.", "noon", "12.05 p.m." (docs/history-notes.md, "Clocks and the
 * hour": 11.40 at the join, "noon" at 12.00, 12.55 at the end frame).
 * Through the first broadside (12.55 to 12.57.30, session 98) the line
 * stays at 12.55 p.m.: the nearest five minutes, the half between two
 * going to the earlier (the scene's last instant, 12.57.30, is not "1.00
 * p.m."), and an hour after twelve is written by the twelve-hour clock.
 */
export function hourText(minute: number): string {
  const m = Math.ceil((11 * 60 + 40 + minute) / 5 - 0.5) * 5;
  if (m === 12 * 60) return ", noon";
  const hour = Math.floor(m / 60);
  const mm = String(m % 60).padStart(2, "0");
  return hour < 12
    ? `, ${hour}.${mm} a.m.`
    : `, ${hour > 12 ? hour - 12 : hour}.${mm} p.m.`;
}
