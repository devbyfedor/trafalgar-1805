# Check of weather-light.draft.md

Checked against `docs/research/scene-03/weather-light.md` (final, C1–C29), the decisions in force of 18 November 2026, `continuity.md` C1–C3 and C7, `continuity.check.md` F1 and F9, `signals.md` C1, `look-french.md`, `dawn-setting.md` (§0, §3.1, §6, F-19, F-45), `history-notes.md` scene 1, `src/components/chart/light/states.ts` and `src/scenes/02-road/lanterns.ts`. Every sun value in the table was recomputed with the note's method A (NOAA/Meeus, hour angle from apparent time), and the computation reproduces the note to 0.01°. Every side factor, offset, bow-lit time and shadow bearing was checked against C17–C20 and C26. Every source page was checked against the claim it rests on.

**Verdict:** the numbers and pages are sound, but the draft missed the decision in force on the held sun of the first hour (its 6.00 row implied the computed sun from the first frame); corrected, with smaller fixes; no order-of-battle correction.

## Changes

1. The held sun of the first hour was added: a "Drawn" column in the table, a bullet, a brief change and a licence. The draft drew the computed sun from 6.00 (−6.2°, "no direct sun") and never stated the hold. The decision in force is the owner's of 18 November 2026: held at 4.1°, 102.5°, disc drawn, from 6.00 to about 6.50 (`continuity.check.md` F1; `states.ts`).
2. Added the hand-over figures, computed here with the note's method: 3.8° at 105.9° at 6.50; 4.1° at about 6.51–6.52, at about 106.1°; a step of about 3.6° to the right from the held 102.5°; shadows while held toward 282.5°, about 14 times an object's height. The 6.50 row is marked as computed here, and the step is also listed under Doubts.
3. Added scene 2's last-frame camera from `continuity.check.md` F1: it looks along 077.5°, with the held sun 25° right of the axis and about 17° up. Also added: scene 3 never shows the 6.27 sunrise.
4. Clocks: the note's convention (the Victory's clock taken as apparent time) is now restated as fleet time, with the reason the numbers stand (`continuity.md` C2; `continuity.check.md` F9). "Morning entries" became "morning signal times", as the decision has it. The confidence is split: high for the conventions, low to medium for fleet time equalling apparent time.
5. The computation's checks are stated as in C2. A and B agree within 0.001° and Horizons within 0.01°; the third, cruder method [noaa-fourier] was added, with its key.
6. Added the allied lanterns licence (a decision in force): 55 % in scene 2's last frame, put out in beat 1, the hour a licence. It is marked as not from this note.
7. The squalls "over by about 4.30" were lowered from high to medium for the hour, which rests on the Britannia alone. High is kept for the squally night (C15).
8. Visibility: "11.5 nm at 6.00" is now said to be the Bucentaure's distance in scene 2's frame, on 083°. The track's 7.8 nm at 8.00 is marked as liable to change while the join's end is recomputed.
9. Barclay: added "low for ensigns at 8" and the blank time of the wear, the sign that the entry was written up afterwards (C23).
10. The Thunderer: added Corbett's second hour, "at 12.15", with p. 377n (C5).
11. "Moderate": the ships are now named in page order, and the a.m. summaries are added (Royal Sovereign, Mars, Agamemnon [nrs2 pp. 199, 245, 300]). The fall to almost nothing after 12.20 is now cited [james3 p. 397] (C8).
12. The Montañés: "to keep station" became "to get into station", as C8 has it [desbriere-esp p. 376].
13. The CLIWOC pages for the force mapping are now as C8 cites them, pp. 13–15, 19–20, 26–29, 32–36, here and in the F-45 item.
14. The swell: the enquiry's summary is now dated to the early afternoon, in terms that cover the day, and the note's reason for choosing WSW true is given. The quotation marks round "forerunner of a gale" were removed: the note paraphrases it, so the wording is not verified.
15. The British motion now cites `dawn-setting.md` §3.3, as C12 does.
16. Added "drifting slowly to leeward" for the allied line (C10).
17. Headings: the note dated 047° and 058° by the Victory's logged courses (ENE at 7, E by N from 8). The join turns at about 6.50. The tables are by heading, so they are unaffected; this is said in the text and added to Doubts.
18. Hero view: the offset while the sun is held is 12.5°. The draft's rough check of scene 2's drawn line (its southern end "095°–105°") was recomputed from `continuity.md` C3's spans as about 100° (main body) to 105° (Gravina's). It was moved from Doubts into the subsection and labelled as derived here.
19. The digest's own proposals (one wind backing 280° → 235°, the swell from 240°, the land faint in the haze) are now labelled as proposals, not the note's.
20. Under Other corrections, added the note's own clock convention (the Victory's clock → fleet time; record it in the section, do not rework the ruled note).
21. The james3 key is now the copy read, the Bentley edition of 1886, as `decisions.md` ("Changed in the data") and `trafalgar-order-of-battle.md` now cite it. The draft had Macmillan 1902.
22. The quotation of the brief's hero view was shortened to under 20 words.
23. Small source points: Corbett "pp. 360–361" became "pp. 360, 361", as the note cites them; the Héros's and the Rhin's cloud were added [desbriere-annexes pp. 167, 209]; the 6.00 altitude is marked geometric.
24. Wording was tightened throughout to bring the three subsections nearer the length asked; no fact was dropped.

Confirmed unchanged: the four other corrections to `dawn-setting.md` and `history-notes.md` (each passage found at §3.1, F-45, §0 item 3, §6 item 1 and scene 1's table row); "None" for the order of battle (the note says nothing about ships' data, and `decisions.md`'s "Changed in the data" has nothing from it); no question for the owner.
