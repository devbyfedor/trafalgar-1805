# The eight unchecked card lines: an independent check

Scene 3 research, session 47 (18 November 2026). Status: draft.

This note checks eight one-line notes for the ships' cards in `scripts/data/ship-notes.ts`, written in session 46 and checked by nobody since: the "guns" lines of the Scipion, Formidable, Bucentaure, Indomptable, Monarca, Argonauta and San Ildefonso, and the "casualties" line of the Pickle. Each section gives the line, the research's reading, the period sources with pages, the verdict and, where needed, a proposed line.

## For the scene

These are card lines, not drawing: none of them changes what the chart shows. Verdicts: 2 confirmed, 4 reworded, 2 corrected.

- Scipion (C1), **corrected**: James gives 82 or 84 for the captured French 74s, not 80 to 84; Troude's 86 is one bracket for the Scipion, the Intrépide and the three-decker Rayo, so it is not her own count. New line proposed. Confidence high.
- Formidable (C2), **reworded**: James says 86 was found to be her armament; the figures he gives at her capture add up to 80 long guns, with the six poop carronades unexplained, so "imply about 80" says more than James does. Confidence high for the figures.
- Bucentaure (C3), **confirmed**; the card's sources should include a modern reference (threedecks, which follows Winfield and Roberts), because the line cites "modern references". Confidence high.
- Indomptable (C4), **reworded**: facts right (Collingwood's list 84, Troude 94), but 14 words; a fuller line of 29 words is proposed. Confidence high.
- Monarca (C5), **reworded**: facts right, but 13 words; the proposed line adds that every list rates her a 74 and James's period view that Spanish ships carried at least four carronades beyond their rating. Rating high; any carried figure low.
- Argonauta (C6), **reworded**: facts right, but 15 words; Troude also gives 84 (from the same French papers), while Collingwood, James and Ferrer give 80. Confidence high.
- San Ildefonso (C7), **corrected**: James counts her guns as captured, 78 (58 long 24-pounders, 4 long 8-pounders, 16 carronades), a period figure the research missed; it also supports the upper-deck 24-pounders the research doubted. The data's guns.carried (84, modern, low) may want to become 78 (medium). Confidence medium.
- Pickle (C8), **confirmed**: Marshall says none of her crew was hurt; Collingwood's returns list only the ships of the line. Confidence medium (Marshall is the single positive source).
- Wider: the research's general note that James gives "80–84 for 74s" has the same slip as C1; and `docs/decisions.md` (the 59 lines) calls "obusiers" James's word, but James writes "brass carronades" for these pieces (C3).

## Findings

### C1. Scipion, guns

- **The line** (20 words): "Rated a 74; Troude counts 86 pieces, apparently with carronades, while James says captured French 74s mounted 80 to 84." Extra sources in the file: `troude3`, `james3` (no pages).
- **The research's reading** (`trafalgar-order-of-battle.md`, Scipion, "Rate and guns"; `order-of-battle.json` guns.note; her "Not found" line): rated 74, carried left blank; Troude 86, "an actual-gun figure that seems to include carronades"; James, captured French 74s "mounted 80 to 84 with quarterdeck eights and poop carronades"; the pages named as Troude p. 374 and James III p. 460. The facts file gives guns.rated 74 from desbriere-annexes p. 124, desbriere p. 222, james3 p. 386.
- **The period sources:**
  - Rated 74: the French line of battle as sent to every ship on 6 October, both columns [desbriere-annexes p. 124]; Collingwood's list of the combined fleet, no. 32 [navchron14 p. 435; nicolas7 p. 221]; James's list [james3 p. 386]; Ferrer [ferrer p. 127]; Fraser's version of the line [fraser p. 58, page image].
  - Troude's 86: true, but read on the page image, the 86 stands against a brace that holds three ships: the Scipion, the Intrépide and the Rayo, a Spanish three-decker that Collingwood's list, James and Ferrer rate at 100 [troude3 p. 374; navchron14 p. 434; james3 p. 386; ferrer p. 127]. So Troude's 86 is a figure set against a group, not shown to be a count of the Scipion's own guns (it cannot be right for the Rayo). His column is headed "Canons"; "apparently with carronades" is an inference (his 78 for six of the French 74s matches James's establishment of 74 long guns and four brass poop carronades [james1 p. 59]).
  - James: all the French 74s captured out of this fleet carried the 58 guns of the two decks; many had filled the cabin ports to carry 20 long 8-pounders instead of 16 on the quarterdeck; with four, or in some ships six, brass carronades on the poop their total came to 82, or 84 in the latter case [james3 p. 460]. He gives no 80. The class establishment (74 long guns and four brass 36-pounder carronades on the poop) is 78 [james1 p. 59]. James himself ties the Scipion to that page: the force of Dumanoir's four ships "has already appeared (see vol. iii, p. 460)" [james4 p. 9], and in 1806 he uses the Scipion as the type of a French 74 [james4 p. 100]. He gives no figure for her alone.
- **Differences:** Troude 86 (a bracket shared with two other ships) against James 82 or 84 (a statement about the captured French 74s as a group). The line's "80 to 84" is not James's range; the research's guns.note has the same slip, and so does its note "About the group" ("80–84 for 74s").
- **Checks:** (a) the line follows the research, but the research misreads James; (b) James's range is wrong, and Troude's 86 is a shared bracket; (c) 20 words, one under the floor of 21; no keys or pages; (d) the right works; pages should be added.
- **Verdict: corrected.** Proposed line (30 words): "Rated a 74; Troude puts her, the Intrépide and the three-decker Rayo together at 86, while James says many French 74s taken from the combined fleet mounted 82 or 84."
- Proposed sources: `troude3 p. 374`, `james3 p. 460`, `james4 p. 9`.
- Confidence: high (both readings checked on the page; James's figures in his own words).

### C2. Formidable, guns

- **The line** (27 words): "Rated an 80; Troude counts 94 pieces and James 86 for the French 80s, while James's prize-court figures from her capture on 4 November imply about 80." Extra sources: `troude3`, `james3`, `james4` (no pages).
- **The research's reading** (Formidable, "Rate and guns"; guns.note in the JSON): rated 80, carried blank; Troude 94; James III 86 for the French 80s, "as was established for the Formidable"; James IV's prize-court figures (65 mounted on 4 November, 3 dismounted at Trafalgar, 12 quarterdeck 12-pounders thrown overboard in the chase; 68 found aboard) "imply about 80"; Dumanoir, 60 guns on 4 November after throwing the quarterdeck battery and two 24-pounders overboard in the gale.
- **The period sources:**
  - Rated 80: desbriere-annexes p. 124; Collingwood's list, no. 30 [navchron14 p. 435; nicolas7 p. 221]; james3 p. 386; ferrer p. 127; fraser p. 58.
  - Troude: 94, on a line of its own [troude3 p. 374, page image].
  - James III: if the French 80s in the fleet carried no brass long guns, their guns would be 86, the establishment of the class, which he says was afterwards found to be the Formidable's own armament [james3 p. 460]. The establishment: 30 long 36-pounders, 32 long 24-pounders, 12 long 12-pounders on the quarterdeck and 6 on the forecastle, and 6 brass 36-pounder carronades on the poop; 80 long guns and 6 carronades, 86 [james1 p. 59].
  - James IV: on 4 November she mounted 65 guns only, three having been dismounted at Trafalgar and 12 quarterdeck 12-pounders thrown overboard in the chase; her officers swore to this in the prize court, and the prize-broker found 68 guns aboard [james4 p. 9; the three dismounted guns also james4 p. 1]. 65 + 3 + 12 = 80, and 68 + 12 = 80. The sum equals the long guns of the establishment and leaves the six poop carronades unaccounted for; James does not reconcile it with his 86.
  - Dumanoir: her quarterdeck and forecastle guns and two damaged 24-pounders went overboard in the gale after the battle [desbriere-annexes p. 153]. Not in the line; it bears on when the guns were lost, not on her total at Trafalgar.
- **Differences:** Troude 94; James 86, stated for her; James's own capture figures add up to 80 long guns. The line's "James 86 for the French 80s" undersells James, who says 86 was found in her; "imply about 80" presents our sum as if it settled her total, when it only accounts for the long guns.
- **Checks:** (a) faithful to the research; (b) every figure right; (c) 27 words, one sentence, no keys, but the wording slightly misleads (above); (d) the right works; pages should be added.
- **Verdict: reworded.** Proposed line (32 words): "Rated an 80; Troude counts 94 pieces and James 86 for her, though the guns he accounts for at her capture on 4 November, with those lost since Trafalgar, come to 80."
- Proposed sources: `troude3 p. 374`, `james3 p. 460`, `james4 p. 9`.
- Confidence: high for each figure; how they reconcile is open.

### C3. Bucentaure, guns

- **The line** (21 words): "Rated an 80; Troude counts 94 pieces, while James gives the French 80s 86, with six obusiers, as modern references do." Extra sources: `troude3`, `james3` (no pages).
- **The research's reading** (Bucentaure, "Rate and guns"; guns.note): rated 80; Troude 94 for her and the Neptune; James 86 for the French 80s (80 long guns and six obusiers); modern references 80 long guns and 6 obusiers; no carried figure chosen.
- **The period sources:**
  - Rated 80: desbriere-annexes p. 124; Collingwood's list, no. 8 [navchron14 p. 434; nicolas7 p. 221]; james3 p. 386; fraser p. 57.
  - Troude: 94, one brace for the Bucentaure and the Neptune [troude3 p. 374, page image].
  - James: 86 for the French 80s of the fleet if they had no brass long guns [james3 p. 460]; the class establishment is 80 long guns and six brass 36-pounder carronades on the poop [james1 p. 59]. James's word is "brass carronades"; "obusier" is the French name for the same piece. In vols I, III and IV of the 1902 edition James never uses "obusier" for a ship's gun (the one hit, in vol. III, is about field howitzers on the Channel coast).
  - Modern references: threedecks gives her 30 French 36-pounders, 32 24-pounders, 18 12-pounders and 6 36-pounder carronades, 86, citing Winfield and Roberts, French Warships in the Age of Sail [threedecks:Le Bucentaure (1803)]; English Wikipedia's infobox gives the same 80 long guns and six 36-pounder howitzers, without a citation [wp-en:French ship Bucentaure (1803)], and its class article the same, listing Winfield and Roberts and Demerliac among its references [wp-en:Bucentaure-class ship of the line]. Not independent of each other.
- **Checks:** (a) faithful; (b) right: Troude 94, James 86 with six poop carronades, the modern references agree with James; (c) 21 words, one sentence, no keys; "obusiers" is a fair gloss of James's brass carronades; (d) the card names no modern reference although the line cites them.
- **Verdict: confirmed** (its sources need completing).
- Proposed sources: `troude3 p. 374`, `james3 p. 460`, `threedecks:Le Bucentaure (1803)` (a key the research already defines). James I p. 59, where the six carronades are, has no key in the research; see `james1` under "Sources".
- Confidence: high.

### C4. Indomptable, guns

- **The line** (14 words): "Rated an 80; Collingwood's list calls her an 84, and Troude counts 94 pieces." Extra sources: `navchron14`, `troude3` (no pages).
- **The research's reading** (Indomptable, "Rate and guns"; guns.note): rated 80; Collingwood's list 84; Troude 94; no agreed carried figure.
- **The period sources:**
  - Rated 80: desbriere-annexes p. 124; james3 p. 386 (and p. 455); ferrer p. 126 ("francés de ochenta cañones"); fraser p. 57.
  - Collingwood's list of the combined fleet, no. 7, calls her a French ship "of 84 guns" [navchron14 p. 434; nicolas7 p. 220, the same list reprinted, so one witness]. The same list gives the Neptune 84 but the Bucentaure and the Formidable 80.
  - Troude: 94 [troude3 p. 374, page image].
- **Checks:** (a) faithful; (b) right; (c) 14 words, well under the floor of 21; (d) the right works; pages should be added.
- **Verdict: reworded** (facts right, the line too short). Proposed line (29 words): "Rated an 80 in the French line of battle, by James and by Ferrer; Collingwood's list of the allied ships calls her an 84, and Troude counts 94 pieces."
- Proposed sources: `navchron14 p. 434`, `nicolas7 p. 220`, `troude3 p. 374`, `ferrer p. 126`.
- Confidence: high.

### C5. Monarca, guns

- **The line** (13 words): "Rated a 74; modern compilations count 80 or 86 pieces with her obusiers." No extra sources (the card takes the facts' guns.rated and guns.carried sources).
- **The research's reading** (Monarca, "Rate and guns"; guns.carried 80, low; facts): threedecks for 1805, 64 guns (28 24-pounders, 30 18-pounders, 6 8-pounders) and 16 obuses (10 30-pounders, 6 24-pounders), 80; Spanish Wikipedia adds six 4-pounder obuses, 86; "modern compilations only".
- **The period sources:** every list read rates her a 74: the French line of battle [desbriere-annexes p. 124]; Collingwood's list, no. 5 [navchron14 p. 434; nicolas7 p. 220]; James [james3 p. 386]; Troude, who gives her 74 as he does every Spanish 74 and the Mont-Blanc [troude3 p. 374, page image]; Ferrer, "of the same rate" as the Pluton, a 74 [ferrer p. 126]; Fraser [fraser p. 57]. No period count of her actual guns was found; she was wrecked after the battle. James, from the San Ildefonso's guns, thought it probable that most if not all the other Spanish ships carried carronades too, adding at least four to their rated number [james3 p. 460]: a period inference, not a count.
- **Modern sources checked:** threedecks, 1805 entry: 28 24-pounders, 30 18-pounders, 6 8-pounders, 10 30-pound obuses and 6 24-pound obuses, 80 in all, citing an unpublished paper by Rif Winfield, "The Spanish at Trafalgar" [threedecks:Monarca (1794)]; Spanish Wikipedia: the same plus six 4-pound obuses, 86; its armament has no footnote, and the article's sources are threedecks and todoavante, so it is not independent [wp-es:Monarca (1794)].
- **Checks:** (a) faithful; (b) right (80 and 86, both modern, one probably taken from the other); (c) 13 words, under the floor; (d) the facts' sources serve; add `james3 p. 460` if the proposed line is taken.
- **Verdict: reworded.** Proposed line (32 words): "Rated a 74 in every list; James thought it probable that most Spanish ships carried at least four carronades beyond their rating, and modern compilations count 80 or 86 pieces with obusiers."
- Proposed sources: `james3 p. 460`, `troude3 p. 374` (beside the facts' own).
- Confidence: high for the rating; low for any carried figure (modern only, not independent).

### C6. Argonauta, guns

- **The line** (15 words): "Rated an 80; the French line of battle of 6 October calls her an 84." Extra source: `desbriere-annexes p. 124`.
- **The research's reading** (Argonauta, "Rate and guns"; guns.note): rated 80; the French line of battle of 6 October 84; a modern reference about 90 with obusiers; "neither reading has a second witness".
- **The period sources:**
  - Rated 80: Collingwood's list, no. 20 [navchron14 p. 434; nicolas7 p. 221]; James [james3 p. 386]; Ferrer, "español de ochenta cañones" [ferrer p. 127]; Fraser's version of the line (80 on the page image) and his noon list [fraser pp. 58, 102-103].
  - 84: the line of battle as sent to every ship on 15 vendémiaire (6 October), and its second column with Prigny's changes, both "84 Argonauta" [desbriere-annexes p. 124, two separate OCR readings]; Troude, whose order is Prigny's by his own note, also 84 [troude3 p. 374, page image]. Troude rests on the same French papers, so he is a second printing rather than an independent witness, but the research's "no second witness" is not quite right.
  - Fraser's English version of the line, which he dates 16 October, gives 80 [fraser p. 58]: it does not copy the French document's figures (it also gives the Neptuno 80 where the French line has 84).
- **Checks:** (a) faithful; (b) right; (c) 15 words, under the floor; (d) the cited page is right; Troude can be added.
- **Verdict: reworded.** Proposed line (28 words): "Rated an 80 by Ferrer, Collingwood's list and James; the French line of battle of 6 October calls her an 84, as does Troude's list of the line."
- Proposed sources: `desbriere-annexes p. 124`, `troude3 p. 374` (the 80s are already in the facts' guns.rated sources: ferrer p. 127, nicolas7 p. 221, james3 p. 386, fraser p. 58).
- Confidence: high for both readings.

### C7. San Ildefonso, guns

- **The line** (13 words): "Rated a 74; modern compilations count 80 or 84 pieces with her obusiers." No extra sources.
- **The research's reading** (San Ildefonso, "Rate and guns"; guns.carried 84, low; facts): threedecks for 1805, 64 guns (28 24-pounders below, 30 24-pounders on the upper deck, 6 8-pounders) and 20 obuses (10 30-pounders, 6 24-pounders, 4 4-pounders), 84; Spanish Wikipedia leaves out the four small obuses, 80; the upper-deck 24-pounders "doubtful" against the 18-pounders of threedecks's lists for 1785 and 1799; "modern compilations only".
- **The period sources:**
  - Rated 74: desbriere-annexes p. 124; Collingwood's list, no. 1 [navchron14 p. 434; nicolas7 p. 220]; james3 p. 386; troude3 p. 374; ferrer p. 127; fraser p. 58.
  - **James gives her actual guns.** Taking her as his example of a Spanish 74, "captured on the present occasion", he lists 58 long 24-pounders on the two gun decks, four long 8-pounders and ten iron 36-pounder carronades on the quarterdeck and forecastle, and six iron 24-pounder carronades on the poop: 78 in all [james3 p. 460]. She was the one Spanish 74 of the fleet taken to Gibraltar and kept [navchron14 p. 434, no. 1], so her guns could be counted. The research did not use this page for her.
  - Modern: threedecks's 1805 entry (citing Winfield's unpublished "The Spanish at Trafalgar") has the same heavy pieces as James, 58 24-pounders on the two decks, ten heavy obuses forward and six 24-pound obuses aft, and differs only in 6 long 8-pounders (James 4) and four small 4-pound obuses (not in James): 84 [threedecks:San Ildefonso (1785)]. Spanish Wikipedia: 58 24-pounders, 6 8-pounders, 10 30-pound and 6 24-pound obuses, 80, without a source for it [wp-es:San Ildefonso (1785)]. That James's ten 36-pounder carronades are the Spanish ten 30-pound obuses, named in British terms, is our inference.
  - So James supports the upper-deck 24-pounders that the research doubted.
- **Checks:** (a) faithful to the research, but the research lacks the best source; (b) the modern figures are right, but the line implies that only modern compilations count her pieces; (c) 13 words, under the floor; (d) `james3 p. 460` is missing.
- **Verdict: corrected.** Proposed line (25 words): "Rated a 74; James gives the captured ship 78 guns, sixteen of them carronades, while modern compilations count 80 or 84 pieces with her obusiers."
- Proposed sources: `james3 p. 460`.
- For the data: her guns.carried could become 78 (James, a period count of the captured ship), with threedecks's 84 and Spanish Wikipedia's 80 as modern variants, and the doubt about the upper-deck 24-pounders dropped. Confidence medium: one period source, matched in its heavy pieces by a modern compilation that rests on a different source.

### C8. Pickle, casualties

- **The line** (23 words): "None of her small crew was hurt, by Marshall's account; Collingwood's returns of killed and wounded list only the ships of the line." Sources: `RETURNS` (navchron14 pp. 436-438, nicolas7 pp. 222-224); the card adds `marshall-rnb`, which the generator picks up from the research's "not found" line.
- **The research's reading** (Pickle, "Battle" and "Not found"; casualtyNote in the JSON): no figure in the returns; Marshall says none of her small crew was hurt at the Achille, though two or three British seamen lost their lives there; killed and wounded "not in Collingwood's returns; only Marshall's statement".
- **The period sources:**
  - Marshall's life of Lapenotière: taking up the Achille's people was dangerous because her guns went off as they grew hot, so that two or three British sailors were killed, "but fortunately none of the Pickle's little crew sustained any injury" [marshall-rnb p. 388, read in Wikisource's proofread transcription of the scan; the entry starts on p. 384].
  - Collingwood's abstract of the killed and wounded, ship by ship: the 27 ships of the line from the Victory to the Defiance (the Tonnant "not received" in the Naval Chronicle's printing); no frigate, schooner or cutter appears [navchron14 pp. 436-437; nicolas7 pp. 222-223]. The first, partial return in the Gazette of 6 November is the same, ships of the line only [navchron14 p. 430]. The returns of officers' names that follow are also of ships of the line only [navchron14 pp. 437-438; nicolas7 pp. 223-224].
  - Her own log for 21 to 26 October records the rescue (120 or 130 men saved) and no killed or wounded of her own [nrs2 pp. 317-319]: silent, which agrees with Marshall without proving him.
  - James tells the same scene: the Pickle and the Entreprenante joined the Prince's and the Swiftsure's boats, the service was dangerous because the Achille's heated guns went off, and the Swiftsure's boats had two or three men killed and wounded [james3 p. 441]. He says nothing of the Pickle's own people. Marshall's sentence on the danger follows James's closely, so Marshall probably drew on James for the scene; the statement that the Pickle's crew was unhurt is his own addition, with no source given.
- **Checks:** (a) faithful; (b) right; (c) 23 words, one sentence, no keys; "by Marshall's account" marks the single source; (d) the right sources, with the right pages (the abstract on navchron14 pp. 436-437 and nicolas7 pp. 222-223, the names running on to pp. 438 and 224). Her log could be added as `nrs2 pp. 317-319`.
- **Verdict: confirmed.**
- Confidence: medium (one positive statement, Marshall's, printed in the late 1820s; consistent with the silence of her log and of the returns).

## Not found

- A ship-specific count of the guns actually carried at Trafalgar by the Scipion, Bucentaure, Indomptable, Monarca or Argonauta: none in Troude III, James I, III and IV, the Naval Chronicle XIV, Nicolas VII, Desbrière's narrative and annexes (OCR) or Ferrer. James's figures for the Scipion and the Formidable are general (III p. 460) or after her capture (IV p. 9); only the San Ildefonso has a count of her own (III p. 460).
- Why the Formidable's capture figures leave out the six poop carronades of James's 86: James does not say, and Dumanoir's report (annexes p. 153) speaks only of the quarterdeck and forecastle guns and two 24-pounders.
- Desbrière's folding tables (main pp. 222-226), which the research cites for the ratings: not legible in the OCR text and not re-read on the page images here. Nothing in these eight lines rests on them alone.
- Fraser p. 57 (the van and centre of his version of the line) was read in the OCR only, where its figures are scattered; p. 58 was read on the page image.
- The part of Marshall's Supplement: Wikisource's scan index names it Supplement Part II, with the entry on printed pp. 384 onward (running head "Post-captains of 1811"); the research's source line says Wikipedia cites Part III, pp. 384-388. Not settled here; the page numbers agree.
- A second positive statement that no one in the Pickle was hurt: not in her log (nrs2 pp. 317-319, silent), the returns (ships of the line only) or James III p. 441 (who gives only the Swiftsure's boats' losses at the Achille). The Trafalgar Roll was not read.

## Sources

Keys as in `docs/research/trafalgar-order-of-battle.md` "Sources" where they exist; new keys are marked "new".

- **desbriere-annexes**: Édouard Desbrière, La campagne maritime de 1805: Trafalgar, Paris, 1907, the separately paged documents; p. 124 the line of battle of 6 October, p. 153 Dumanoir's report. <https://archive.org/details/la-campagne-maritime-de-1805>
- **ferrer**: José Ferrer de Couto, Historia del combate naval de Trafalgar, Madrid, 1851; pp. 126-127 the order of the combined fleet with each ship's guns. <https://archive.org/details/historiadelcomba00ferr/page/126>
- **fraser**: Edward Fraser, The Enemy at Trafalgar, 1906; pp. 57-58 his version of the line of battle, pp. 102-103 the noon list. <https://archive.org/details/enemyattrafalgar00frasuoft/page/58>
- **james1** (new): William James, The Naval History of Great Britain, new edition (Macmillan, 1902), vol. I; p. 59 the table of the established armament of each class of French ship. <https://archive.org/details/navalhistoryofgr01jameuoft/page/59>
- **james3**: the same, vol. III; p. 386 the combined fleet's ratings, pp. 459-460 the guns of both fleets. <https://archive.org/details/navalhistoryofgr03jameuoft/page/460>
- **james4**: the same, vol. IV; p. 1 the Formidable's three dismounted guns, p. 9 her guns at her capture, p. 100 the Scipion as the type of a French 74. <https://archive.org/details/navalhistoryofgr04jameuoft/page/9>
- **marshall-rnb**: John Marshall, Royal Naval Biography, Supplement (Wikisource's scan index: Part II), entry "Lapenotière, John Richards", printed pp. 384 onward, the statement on p. 388; read in the proofread Wikisource transcription. <https://en.wikisource.org/wiki/Royal_Naval_Biography/Lapenoti%C3%A8re,_John_Richards>
- **navchron14**: The Naval Chronicle, vol. XIV (July-December 1805); p. 430 the first return of killed and wounded, pp. 434-435 Collingwood's list of the combined fleet, pp. 436-438 his abstract and the names of officers killed and wounded. <https://archive.org/details/navalchronicleco14londiala/page/434>
- **nicolas7**: Sir N. Harris Nicolas (ed.), The Dispatches and Letters of Vice Admiral Lord Viscount Nelson, vol. VII, 1846; pp. 220-221 Collingwood's list of the combined fleet, pp. 222-224 the abstract and the names. <https://archive.org/details/dispatchesletter07nelsuoft/page/220>
- **nrs2**: T. Sturges Jackson (ed.), Logs of the Great Sea Fights, 1794-1805, vol. II, Navy Records Society, 1900; pp. 317-319 the Pickle's log. <https://archive.org/details/logsofgreatseaf02jack/page/317>
- **troude3**: O. Troude, Batailles navales de la France, vol. III, 1867; p. 374 the allied line with a column of guns ("Canons"), read on the page image. <https://archive.org/details/bataillesnavale03trougoog/page/374>
- **threedecks:Le Bucentaure (1803)**: threedecks.org, read 18 Nov 2026; armament from Winfield and Roberts. <https://threedecks.org/index.php?display_type=show_ship&id=1940>
- **threedecks:Monarca (1794)**: threedecks.org, read 18 Nov 2026; the 1805 armament from Winfield's unpublished paper "The Spanish at Trafalgar". <https://threedecks.org/index.php?display_type=show_ship&id=2711>
- **threedecks:San Ildefonso (1785)**: threedecks.org, read 18 Nov 2026; armament for 1785, 1799 and 1805, the last from the same unpublished paper. <https://threedecks.org/index.php?display_type=show_ship&id=2682>
- **wp-en:French ship Bucentaure (1803)**: English Wikipedia, read 18 Nov 2026. <https://en.wikipedia.org/wiki/French_ship_Bucentaure_(1803)>
- **wp-en:Bucentaure-class ship of the line** (new): English Wikipedia, read 18 Nov 2026. <https://en.wikipedia.org/wiki/Bucentaure-class_ship_of_the_line>
- **wp-es:Monarca (1794)**: Spanish Wikipedia, read 18 Nov 2026. <https://es.wikipedia.org/wiki/Monarca_(1794)>
- **wp-es:San Ildefonso (1785)**: Spanish Wikipedia, read 18 Nov 2026. <https://es.wikipedia.org/wiki/San_Ildefonso_(1785)>
