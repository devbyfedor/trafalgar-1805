# Independent check: losses-oob.draft.md against oob-open.md and losses.md

Checked in session 47 by a checker who did not write the draft, against the final notes `oob-open.md` and `losses.md` (read in full), `trafalgar-order-of-battle.md` ("At a glance", "Positions and the order of the columns at dawn and about noon", "Open points"), `decisions.md` ("Scene 3: the owner's decisions and answers"; "Scene 3, stage A, A1 part 2: the history"), `continuity.md`, the brief's `<history>`, `scripts/data/ship-notes.ts`, `tests/unit/ships.test.ts` and `docs/research/order-of-battle.json`. Every "Current" value in the corrections was compared by script with the JSON (`JSON.stringify` of the value at its path): all 29 match. The checked version is `losses-oob.md`.

## Verdict

Sound and faithful to both notes, with two missed data corrections, one misquotation, a few overstatements and the settled James citation fixed; the doubt line about the columns is present and right, and the 17 + 1 and 19 figures are reconciled, each saying what it counts.

## Changes

1. Order-of-battle corrections: added `swiftsure-fr` `variants[0]` (station.place, chosen 25 → 26) and `argonaute` `variants[0]` (chosen 26 → 27); the draft moved `station.place` but left these variants choosing the old counts. Corrections renumbered 1–29.
2. Correction 6 (swiftsure-fr station.note): "who count the Montañés after the Argonaute" was wrong for Troude, who has her after the Argonauta and before the Argonaute (C9); now "further aft".
3. Correction 3 (montanes variants[2]): readings follow C9's kept readings (23rd her journal; 24th Ferrer and abreast the Bahama by her report; 27th the French lists, with Troude's place); the 27 reading no longer says "near the Argonauta", which C9 rejects; James's hedge noted.
4. Correction 27 (formation ships[24..26]): the Montañés keeps her old sources for "to leeward" (desbriere p. 207, desbriere-annexes p. 124, fraser p. 100) beside the new ones.
5. Correction 28: Tizard's plan added as its own reading rather than appended to the reading of Desbrière's plate, whose wording (Argonauta to leeward of the San Ildefonso) differs from Tizard's (to leeward of the Argonaute) in C9.
6. Correction 29: the current `why` copied and an updated `why` proposed, since the new `chosen` ("abreast the Bahama and the Aigle") needs her report, Tizard, the plate and James behind it.
7. Correction 2 (montanes station.note): James's account marked as hedged ("we believe" in C9).
8. Correction 25 (Tonnant): the reading says "compiled after the returns" (C1, C24) and the caveat now quotes the note's own word ("rates") instead of the draft's guess about the table's columns.
9. Other corrections: the facts-file item now recommends the Swiftsure's place fact at medium (her count follows the Montañés's, low) and gives her a place line; added a rewritten Argonaute place line (31 words); the Aigle left as the main session's choice.
10. Other corrections: `rusi1913` goes into the group files' `sources` (the assembler builds the JSON's sources from them), not into the JSON by hand.
11. Doubts: dropped "the citation of james3 ... settle it once"; it is settled (commit 9a20a2c, decisions.md: Bentley 1886). Sources: james3 now R. Bentley, 1886; james4 named Macmillan, 1902 explicitly; an Other correction records that the two notes still say Macmillan 1902 for james3.
12. Losses, "The other nineteens": the draft quoted the Gazette as "left to His Majesty's Squadron"; the Gazette reads "leaving to His Majesty's Squadron" (losses.md C1 and its ruling, which corrected exactly this misquotation). Now paraphrased without quotation marks.
13. Losses, "On the day": "every list made ship by ship names these" overstated James's p. 452, Clowes and Desbrière p. 219 (counts, not ship lists); now James, Clowes and Desbrière agree, and Collingwood's list of 4 November is the ship-by-ship check (C3). "The prizes counted afterwards ... agree" now "give 17 or 18" (C3).
14. Losses, "French and Spanish counts": "both rest on wrong data" fitted Rosily only; Thiers's summary "cannot be matched ship by ship" (C12). Ferrer added as the independent Spanish ten.
15. Losses, "Did the Achille strike?": added that the French reports are the more direct (C4) and her saved, 150–300 by the witness, Collingwood's two hundred (C21).
16. Losses, "Collingwood's own figures": the evening counts' pages completed (nrs2 pp. 320, 325, the Entreprenante and Walker), and "evening logs" made "logs and letters of that evening and the next morning" (the Swiftsure's 22 is the morning of the 22nd; Walker's is a letter).
17. Losses, "Two figures": added that three of the 19 were never taken, so strictly it counts ships lost (C7).
18. Order of battle, Nelson's column: "every list puts them last" overstated; C1 says at or next to the tail (Collingwood 9–10, James 11–12). Same fix in the first brief change.
19. Order of battle, the spot-check: the French Swiftsure's misattributed figures were missing from the list of discrepancies (C15).
20. Order of battle, the doubt line: reworded for sense ("whose slow ships" read as the Achille's); content unchanged; checked against C1–C5 and the owner's answer 1 (one line, the weather column's middle and the lee column's tail).
21. Order of battle, "The columns in the last beat": added the owner's decision of 18 November 2026 (Nelson's column onto the Bucentaure, Collingwood's onto the Santa Ana; scene 2's glyphs not renamed; the end frame's numbers in the positions section). Tizard's frame now described as the committee does (the Royal Sovereign opening fire), with continuity.md C5's 12.00 fleet time. The licence "Tizard's 12.00 frame" carries the same.
22. Times on fleet time: the Belleisle's 9.20 marked as about fleet time; Collingwood's line of bearing about 8.45 fleet time (signals.md), 8.50 by the Victory's log; the Montañés's 10.30 by her clock; the stragglers' signals about 7.05–7.20 (rusi1913 p. 1512).
23. Order of battle, the Prince: Tizard's query on her place mentioned, so "medium" is not read as firmer than the plan.
24. Order of battle, "Corrections to session 45's data": shortened; "probably" restored for the Montañés's sortie (the "1er novembre" slip, C15) in correction 4; the Argonaute's total compared with her captain's 190.
25. Length trimmed in both subsections (the draft ran about 1,900 and 1,300 words): repeated detail moved to the corrections; nothing of substance dropped.
26. Confidence labels checked against the notes: unchanged except the spot-check (high for the agreement only) and the Prince (medium, with the query); C22's "medium-high" mapped to medium as the draft did.

## Confirmed without change

The strengths, rates and flag officers (At a glance); both columns' orders, readings and confidences (C1–C5, C21); the last beat's shapes and numbers (C3, C4, C18, C22); the allied line, depth, Rayo, San Justo, Montañés, gap and length (C6–C10, C19, C20); every figure, date and page of the losses (C1–C25 as used); the cards' fates and scene 6's code notes (C9, C15); the brief changes and licences; corrections 1, 4, 5, 8, 9, 11–24 and 26 (new numbering) as the draft had them; the reconcile-events, test and document corrections. No correction was already applied (decisions.md's "Changed in the data" and ship-notes.ts checked).
