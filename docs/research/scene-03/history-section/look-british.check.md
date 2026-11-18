# Check of look-british.draft.md (history-section digest)

Checked against `docs/research/scene-03/look-british.md` (final, C1–C42, R1–R27), `signals.md` C1, C2, C6, C17, C32, the decisions in force (fleet time; the first hour; the end at 11.40), `docs/research/order-of-battle.json`, `decisions.md` ("Scene 3, stage A, A1 part 2"), `history-notes.md` and scene 1's ship code (`victory-1805.ts`, `ShipOfTheLine.tsx`, `geometry/rig.ts`). Every page, key and number was compared with the note; the counts of decks with the JSON.

**Verdict:** faithful and well cited, but needed fixing. One statement was wrong (the Victory's lids). The colours' hour and No. 88 were not on fleet time. Some points were overstated or left out. Two corrections to other files were missing. No order-of-battle correction.

## Changes

- Header: notes that the note read the colours' hour on the Victory's clock and that it is restated here on fleet time.
- Hulls: "the paint survey of 2015" became "the survey behind her repaint of 2015" (the note does not date the survey 2015).
- Hulls: "the lids were black from 1803" was wrong against C7. Now: the chequer dates from 1803; her lids were still ochre when she left her repair that year.
- Hulls: added Nelson's wish for a paler ochre, refused after his death (C4).
- Hulls: added that Lovell saw allied ships with double yellow sides, so paint alone does not tell the fleets apart (C2). Carried into brief change 4.
- The name: "High" now covers the period words only. "Nelson chequer" has no period use "in the texts searched" (C3 gives the negative no confidence).
- Revenge: marked as an inference that she wore the chequer in the battle (C3).
- Clowes's "all, or very nearly all": the draft could be read as if the phrase gave no basis. Now Clowes gives no basis.
- Removed the quoted "Lately joined". The note gives Nicolas's addition only in paraphrase, so there is no wording to check (C6, R4).
- Orion: added "medium that he planned it" (C30).
- What not to draw: added the Victory's plain ochre sides of the 1790s (C7). C3 cited for the white bands.
- Copper: each point now has its own confidence.
- Boats: the Victory's lowering restated on fleet time (11.30 or 11.40 by her clocks, about 12.05 fleet time, `signals.md` C1). So the note's "at its very end or just after" now falls after the scene. Added medium for "boats of several colours" (C33).
- Frigates: added that no log says what colours they wore. The order and the Euryalus's log cover the whole fleet; low (C28). The Pickle's 5 a.m. marked as her log's.
- Not found: Pulvertaft is no longer "to be read before the scene is final" (the note says that of Goodwin and Vale only). Added the carpenters' expense reports. The list was shortened to one bullet.
- Admirals' flags: "mizzen topgallant masthead" (C14). Collingwood's 5.55 p.m. marked as the Euryalus's log. Britannia: "high for the rank" added (C14).
- Flags from first light: the Euryalus's 12.16 restated as about 12.05 fleet time. Added Perrin p. 121 (Collingwood's flag at the first fire) and Beatty p. 17 (C15).
- Regulations: "Perrin traces the rule back to 1731" overstated C34. Now Perrin has captains told to husband their colours since 1731, and the text of 1805 was not read. Added medium for the 1805 wording.
- Order of 10 October: added perrin p. 121. "Blue" became "blue ensigns". Added Clarke and M'Arthur's "own colours" and the jacks "as a distinction" (C36). The 1803 order is called "a like rule", not "the same rule" (C35).
- When the colours went up: Lovell marked as memory, with no clock. Browne's 11 marked as the Victory's slow clock. Beatty's "and the signal to prepare to anchor" added. James's noon restated as about 12.05 fleet time. The summary is now on fleet time: from before 11.00 (Lovell) to the first gun, about 12.05. The draft kept the note's "the hour or so before the first gun", which holds only on the Victory's clock.
- White Ensign: Perrin's undated change from 5:4 to 2:1 added. Collingwood's white ensign sourced [perrin p. 121; nicolas7 p. 104n].
- Jacks: James's sentence corrected. "No source" became "no source read" (C18). The funeral jacks follow C37 (two jacks and the ensign, shot through), with medium. The surviving jacks: medium, and neither says where it flew (C38).
- Pendants: "a ship under an admiral's flag flew none" was stated as fact for 1805. Now it is Perrin, quoting Basil Hall and the practice of his own day (C20). Added the striped fly and "never hauled down".
- Sails at first light: the Thunderer got her topgallant yards up again; the draft left them down (C21). Added the Spartiate's mainsail and foresail hauled up, and the Polyphemus's third reef out at 6, then royals (C21). "Easy sail" added (James).
- Bearing up: the Victory's 6 by her log restated as about 6.00 fleet time (`signals.md` C2). `signals.md` C6 added for the second No. 76 at 6.40–7.00 (C32 does not give it).
- Through the morning: "scarcely" 3 knots (James). Added Corbett's reading of Collingwood setting all his studding sails at about 10 (C23).
- Which side: both versions of the Yule episode (James, Beatty). 12.20 marked as James's average. Beatty p. 28 added. The confidence follows C24: high for larboard first and for the Victory's both sides.
- At 11.40: No. 88 is 11.40 by the Mars's clock, five minutes before she saw the first fire, so on fleet time it falls at the scene's end or just after (`signals.md` C1, C17). The draft gave it as 11.40 on the story clock. The Belleisle's noon and the Royal Sovereign's times marked as their own clocks. The Téméraire's 12.15 marked as chosen (R10).
- Brief change 3: added Clarke and M'Arthur's "as a distinction" and C36.
- Brief change 4: "did not fly ensigns until the enemy was close" became the rule as written. The witnesses' span is now on fleet time. Added the allied ships with yellow bands: the masts and hoops carry the distinction more surely than the paint.
- Brief change 5: a few ships set more sail later (the Prince at 8, the Belleisle at 9.20, by their clocks).
- Licences, masts: "tops" added to the dark spars. Checked in scene 1's code: yards, tops, lower mastheads and topmast heads use `sparDark`; topmasts and topgallants use `spar`; lower masts and hoops use `lowerMast` `#c9a456`.
- Licences, ensigns: restated on fleet time; the 5 to 35 minutes are measured against the three later witnesses.
- Licences, sail: the Victory's studding sails are "all on her foremast". The draft said only her lee sails were. Others' lee studding sails: low, not medium (the note's "probably", no ship named).
- Licences, boats: confidences split. Licences, frigates: hoisting ensigns with the fleet added, low.
- Doubts: "direct evidence for four ships" became three directly and the Revenge weakly (C5). Added the No. 88's minute on fleet time. Pulvertaft no longer listed as "before final".
- Order-of-battle: still none. "Who put the colours a little earlier" corrected: Beatty, the Euryalus and James are not earlier. The admirals' ranks in the `flag` fields checked against C12–C14 (Victory, Royal Sovereign, Britannia, Euryalus): they agree. No relevant entry in `ship-notes.ts` or in the "Changed in the data" list.
- Other corrections: added the scene 1 entries in `history-notes.md` (the "Rig at dawn" row and licence 4). They still time the bearing-up at 6.40–7.00 and after sunrise; on fleet time it was about 6.00, before sunrise (C21, C22; `signals.md` C2, C32). Added the `james3` edition in `look-british.md`'s Sources (Bentley 1886, per `decisions.md`).
- Sources: `james3` became the Bentley edition of 1886, the copy read. `signals.md` and `continuity.md` are listed as project notes cited by name.

Not in this note's scope and so not added: the lanterns at the join (the British admirals' lights already out in scene 2's last frame; the allied lanterns are look-allied's and continuity's).
