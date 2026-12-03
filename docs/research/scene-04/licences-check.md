# Scene 4 research: licences check (session 84)

A scan of scene 4's research drafts against the public repository's rule (CLAUDE.md; `docs/research/README.md`): notes paraphrase their sources and link to them; verbatim text only as a short public-domain quotation (a phrase or one sentence) where the exact wording is the evidence; modern works (after about 1930, museum and archive catalogue pages, Wikipedia, websites, modern translations) never quoted beyond a few words of a term or a title.

## Method

- Every span in quotation marks (straight or curly) and every block quote was listed by script, with its length in words and the source cited next to it. There are no block quotes in the scene 4 drafts.
- Each span over about 12 words was read with its source. So was every French or Spanish span over 13 words, and every quotation in a line that cites a modern source (RMG/NMM catalogue entries, Tate entries, Goodwin, Jang, Wheeler, Hinks, Todo a Babor, Flags of the World, Cox and Munk).
- Thresholds used: a period source quoted beyond about 40 words, or three or more sentences strung together, was shortened. Two or three short timed log entries under 40 words in all were kept, because the minutes and their order are the evidence. French and Spanish sentences were cut to the phrase whose wording is the evidence, with an English paraphrase, when they ran beyond about 20 words or were sail orders where only the verb matters. Signal wordings and flag descriptions of 13 to 20 words, where the exact words are the point, were kept.
- Titles of works, catalogue titles, and the project's own brief and earlier notes, when quoted, are not quotations of a source. They were left as they are.
- Claims, numbers, confidence and source lists were not changed. Every replacement keeps the page reference.

## Branch check

`git diff --stat main...HEAD` lists only docs files: `docs/scene-04-brief.md`, `docs/decisions.md`, `docs/progress.md` and `docs/research/scene-04/` (README and the drafts). Nothing else on the branch. The working tree has one untracked file, `desktop.ini` (a Windows folder file). It is not on the branch and was not added.

## Changes, by file

### evidence-victory-fire.draft.md (commits e522192, 8501d06)

All sources here are period works and public domain. The rule broken was length.

- EB5. Was: Troude's whole French sentence, 29 words (Troude 1867, III p. 377). Why: a long French passage. Now: an English paraphrase, keeping "ouvrirent leur feu sur le Victory".
- EB9. Was: Barclay's Britannia journal, two sentences, about 55 words (NRS II pp. 213–214). Why: over one sentence. Now: a paraphrase that keeps "About ¼ before 1" and "opened both sides of the Victory", the words EB9 rests on.
- EB11. Was: the Téméraire master's log, five sentences, about 80 words (NRS II p. 219). Why: a passage. Now: a paraphrase in the log's order, keeping "within a ship's length of the Victory" and "At 25 minutes past noon the Victory opened her fire", which EB14 quotes.
- EB14. Was: the 1913 committee's sentence, 43 words (RUSI 1913, p. 1515). Why: just over the length. Now: its first 30 words quoted, the last clause (no reply until after the turn to starboard) paraphrased.
- EB15a. Was: two Naval Chronicle sentences strung together, about 47 words (NC XIV p. 468). Why: several sentences. Now: the "four broadsides" sentence up to "opened" kept; the double-shotted broadside paraphrased.
- EB15b. Was: the Victory log's two entries, 43 words (NRS II p. 184). Why: two sentences over 40 words. Now: the two phrases that matter, "opened our fire on the enemy's van in passing down their line" and "fell on board of the 10th and 11th ships of the enemy's line", with the minutes in plain words.
- EB16. Was: the Spartiate log, 41 words over two entries (NRS II pp. 249–250). Now: "12.59. H.M.S. Victory ... commenced firing at a ship ahead of her" and "with an admiral's flag at the fore" kept; the rest paraphrased.
- EB17. Was: James's passage, about 59 words over three sentences with ellipses (James III p. 398). Why: a passage. Now: the order of events paraphrased, keeping "about two-thirds up" and "knocked to pieces the wheel".
- EB19. Was: the Defiance log, four entries, about 52 words (NRS II pp. 253–254). Now: the entries paraphrased in order, keeping the signal's wording and "2.33. Answered general signal to engage closer" (the editor's footnote refers to that minute).
- EB20. Was: the Prince's forenoon block, five sentences, about 52 words (NRS II pp. 228–229). Now: paraphrased in order, keeping "Answered signal for close action" and the signal's wording as she logged it (without "that").
- EB21. Was: Pasco's two sentences as Fraser prints them, 44 words (Fraser p. 222; Nicolas VII p. 150). Now: the order paraphrased, keeping "at the top-gallant masthead, and there it remained until shot away".
- EB22. Was: the Orion master's log, two sentences, about 58 words (NRS II pp. 278–279). Now: the feint sentence kept (31 words, the evidence), the studding-sail sentence paraphrased.
- EB23. Was: the end of the Victory's forenoon block in Nicolas, three sentences, 42 words (Nicolas VII p. 153n). Now: the order paraphrased, keeping the two "12.4" entries, which are the evidence.
- EB25. Was: the Héros's French sentence, 25 words (Desbrière annexes p. 168). Now: "prirent lentement tribord amures" (slowly took the starboard tack) kept; the rest paraphrased.
- EB27. Was: Lucas's French list of losses, 33 words, and Troude's following French sentence, 27 words (Desbrière annexes p. 204). Now: the lists paraphrased, keeping "ainsi que la barre et la roue de son gouvernail" (the tiller and the wheel) and "en moins de dix minutes".

### evidence-ships-flags.draft.md (commits b4f9fc4, 4212c04)

- EC1. Was: Bazin's second report, the whole French sail order, 13 words (Desbrière annexes p. 217). Why: only the verb is the evidence. Now: "nous éventâmes le grand hunier", the rest in English. The first report's "nous mîmes le vent dans le grand hunier" was already in this form and stays.
- EC2. Was: Desbrière's French paraphrase of Bazin, 14 words (Desbrière pp. 198–199). Now: "avait largué son grand hunier" (the word EC2 is about), the rest in English.
- EC3a. Was: three French spans from the Hortense's journal strung together, 36 words (Desbrière annexes p. 189). Now: "le centre était en panne au moment où le combat s'engagea" kept; the Fougueux's foresail and the Santa Ana's topsails paraphrased, keeping "amuré sa misaine" and "sur le mât".
- EC5. Was: two French spans from Bazin, 15 and 19 words (Desbrière p. 198; annexes p. 214). Now: "11 h. 45", "à portée de fusil" and "mîmes le vent dans le grand hunier" kept; the rest paraphrased.
- EC6. Was: the Téméraire's log in two printings, about 54 and 52 words (NRS II p. 219; Nicolas VII p. 178n). Why: several sentences from each. Now: the words that differ between the printings kept ("Running down with ..." against "down with ...", "Quarter past noon" against "Half-past noon"); the shared minutes paraphrased.
- EC10. Was: Harvey's letter, 43 words (NRS II pp. 224–225). Now: "The Temeraire at this time almost touched the stern of the Victory" kept; the rest paraphrased.
- EC14. Was: four French and Spanish signal sentences of 17 to 21 words (Desbrière annexes pp. 214, 217, 178, 380, 385). Now: the times and the signal's operative words kept ("aussitôt qu'on en serait à portée", "dès que l'on serait à portée", "de commencer le feu ou ordre de tirer sur l'ennemi", "romper el fuego en el momento de estar a tiro"), the rest in English.
- EC15. Was: Villeneuve's French sentence, 42 words, and Prigny's two French sentences, 32 words (Desbrière annexes pp. 129, 140). Now: the signal's wording and "à midi un quart", "aussitôt qu'on serait à portée" and "le chef de file" kept, the rest paraphrased.
- EC32. Was: an 8-word phrase from the RMG catalogue entry for the diorama Téméraire (rmg-slr2745-9, modern). Why: modern catalogue text. Now: a paraphrase, marked as the catalogue's description.
- EC35. Was: the 1802 Spanish ordinance's clause, 30 words (ordenanza1802 pp. 364–365). Now: "en el tope de trinquete" and "al de mesana" kept with English; "una bandera quadra al tope mayor" stays.
- EC37. Was: Escaño's Spanish sentence, 27 words (Desbrière annexes p. 147). Now: "A las doce menos ocho" and "con su insignia al tope del trinquete" kept with English, the rest paraphrased.

### evidence-sea-fire-deck.draft.md (commit b4ab7bb)

- ED32. Was: two phrases from the RMG catalogue entry for the launch model SLR0512, 6 and 8 words (rmg-slr0512, modern), one of them also in the claim's heading. Why: modern catalogue text beyond a term. Now: paraphrased in both places, marked as the catalogue's description.

### Files scanned with no change needed

positions.draft.md, times-signals.draft.md, victory.draft.md, quarterdeck.draft.md, others.draft.md, smoke-light.draft.md, words.draft.md, evidence-hour.draft.md. README.md was read only (as it stood in the working tree during the scan): no quotation over 20 words and none from a modern source.

## Quotations kept

Approximate counts of quoted spans of four words or more above each file's Sources list (the count includes some log times, signal texts and captions). All are period, public-domain sources, apart from titles and the few modern terms noted below.

- positions.draft.md: about 146. Longest: P5, James's description of his own diagram, 37 words, one sentence (James III pp. 400–401). Borderline, kept: P7, four short James fragments in one line, about 39 words, on the Victory's speed (James III pp. 397–399).
- times-signals.draft.md: about 79. Longest: T13, the meaning of signal No. 269 as the draft gives it, 17 words.
- victory.draft.md: about 136. Longest: V22, James on the wheel and steering from the gun-room, 35 words, one sentence (James III p. 398). Also kept: Codrington's memoir (1873), 31 words; Turner's own note as the Tate transcribes it, 16 words (Turner's words, not the Tate's); the carpenter's 1805 entry as Jang quotes it, 12 words (the period entry, not Jang's text).
- quarterdeck.draft.md: about 58. Longest: Q15, Beatty on Nelson's coat and stars, 25 words (Beatty p. 12). Turner's sketchbook notes (13 and 14 words) are Turner's words, read from the images.
- others.draft.md: about 61. Longest: O2, Simmonds's journal, three short timed entries, 16 words (NRS II p. 199).
- smoke-light.draft.md: about 43. Longest: S4, Hercules Robinson (1858), 15 words.
- words.draft.md: about 127. Longest: W1, the Naiad's signal-log row, 24 words (Nicolas VII p. 146). Nelson's and Collingwood's remarks (up to 23 words) are kept whole because their wording is the subject. The modern popular form of Collingwood's "stop signalling" remark (16 words) is quoted only as a form that the period source does not give.
- evidence-hour.draft.md: about 97. Longest: EA25, the Polyphemus log in Nicolas, 27 words; EA12, the 1913 committee, 27 words. Sotheby's 1919 catalogue (pre-1930) quoted at up to 22 words.
- evidence-victory-fire.draft.md: about 158 after the changes. Longest: EB24, Beatty, two sentences joined by an ellipsis, 37 words (Beatty p. 28). Several two- or three-entry log quotations of 27 to 32 words (Revenge, Dreadnought, Belleisle, Orion) kept, because the minutes are the evidence. Newbolt (1905) quoted at 17 words.
- evidence-ships-flags.draft.md: about 128 after the changes. Longest: EC8, the Codrington memoir (1873), 37 words. Jugan's French signal entry (EC16, 20 words) kept as the signal's wording.
- evidence-sea-fire-deck.draft.md: about 88 after the change. Longest: ED19, an English rendering of Contamine's French report (Desbrière pp. 134–135), 19 words. Wheeler (1995, modern) is quoted only for his title and for an 11-word line rendering the 19th-century pilot's description that he quotes (the pilot's words, not Wheeler's).

## Not scanned

None. All eleven drafts were scanned; README.md was read only.

## Session 85 (3 December 2026): the second scan, after the checks

By the owner's order of A1 part 2 ("verbatim only short passages of old sources, the rest in our own words"), every file in this folder was scanned again, the eleven new checks and `rulings.md` included, with the history section "Scene 4: England expects" in `docs/history-notes.md`: each quoted passage measured in words, the long ones read in their place.

- **The rule applied:** a verbatim quotation of 30 words or more is cut to the phrase that is the evidence, the rest paraphrased; shorter ones stay only where the exact wording is the evidence and the source was printed before 1926; modern texts (books, articles, museum and catalogue pages) are paraphrased with a link, never quoted beyond a title or a word or two.
- **Cut:** three quotations in `evidence-sea-fire-deck.check.md` (Robinson's *Sea Drift* of 1858, 44 words; Contamine's report, 35; Dumanoir's report, 36) and thirteen in four drafts (`evidence-victory-fire.draft.md` seven: Beatty, James three times, the Victory's log, the Orion's log, the 1913 committee, a log; `victory.draft.md` two: James, the Codrington memoir of 1873; `evidence-ships-flags.draft.md` two: the Spartiate's log, the Codrington memoir; `positions.draft.md` two: the Orion's log, the committee), each to its key phrase with the rest in our words.
- **Kept:** about thirty quotations of 24 to 29 words, all from texts printed before 1926 (the logs of 1805, Harvey's letter of 23 October 1805, Beatty 1807, James, the Polyphemus log as Nicolas prints it in 1846, the 1913 committee, the Héros's and Villeneuve's reports), each where the wording itself is what is weighed (the side of a gun, the minute of an entry, the words of a signal); and the 1913 report's title.
- **Not found:** any verbatim modern text beyond titles and two- or three-word phrases; any image, PDF or saved page in the repository (the checks' downloads stayed in the session's scratchpad).
