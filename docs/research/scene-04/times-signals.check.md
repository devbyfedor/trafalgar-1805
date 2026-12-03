# Check: the times and the signals of scene 4

Scene 4 research, session 85 (3 December 2026), A1 part 2: independent check of times-signals.draft.md.

Status: complete for T1 to T39. Not opened: the Flags of the World page, the Tate's Turner key and the Greenwich records (the pendant prints were checked in EC29). Verdicts: 17 confirmed, 21 corrected, 1 disputed, 0 unverifiable, 0 not reached; 14 missing items.

Method.
- Read in session 84's archive.org OCR (index `.claude/s84/sources-INDEX.md`), round every hit. Three read-only helpers worked in parallel under my brief and quoted the raw words back: one on T1 to T4, T14, T33; one on T15 to T24, T37; one on T25 to T30, T34, T35, T39. I read their quotations against the texts where a verdict turned on them, and I did the signals myself (T5 to T13, T31, T32, T36, T38).
- Page images read (outside the repository):
  - Popham's *Telegraphic Signals* (1803), vocabulary p. 19, leaf n23: https://archive.org/details/bub_gb_qxZEAAAAYAAJ/page/n23
  - Corbett's signal table p. 462, leaf n503: https://archive.org/details/campaignoftrafal00corb/page/n503; and p. 461 (a helper's image).
  - NRS II p. 202 (Collingwood's journal, n219) and p. 213 (Barclay, n230).
  - Desbrière's annexes p. 168 (the Héros) and p. 214 (Bazin's own report). Desbrière's leaves n223 to n226 were opened to test T19's link.
  - NRS II p. 278 (the Orion's hoists), leaf n295. Perrin's Plate XIII, leaf n212.
- Opened in the OCR:
  - Popham 1803 pp. 6–9 (instructions, the table of figures and letters) and the vocabulary entries for 220, 370, 374, 471, 863, 958 and 1178. Perrin pp. 172–173, 177–178.
  - James III pp. 392–399 and notes. Nicolas VII pp. 146–150, 153n, 155–156 n. 7, 158n, 168n, 186n, 213. Beatty pp. 17, 22–29. Corbett pp. 375, 380–384 and notes.
  - NRS II pp. 149–151, 197–199, 202–203, 211–214, 219, 224–225, 228–229, 232, 235, 237–239, 241, 246, 249–250, 253–254, 258, 262, 265, 267, 272–273, 275, 278, 286, 292–293, 297–298, 300, 303, 307, 322–324.
  - Desbrière's narrative pp. 193, 198–199, 208–209, 212–213. Annexes pp. 129–130, 135–136, 140, 150, 155–156, 160, 163, 167–168, 179–180, 189, 192–193, 199–200, 206, 209–210, 214, 217, 221, 224, 233, 250. Spanish reports pp. 363–365.
  - rusi1913 pp. 1505, 1513–1515. Lovell pp. 45–48. Ferrer p. 138. The Bijou (1829) pp. 68–70. The Collingwood memoir pp. 109–113. Robinson pp. 205–206. *Naval Chronicle* XIV pp. 461–462 and XV pp. 207–208. Steel (1794), "Flags" and "Staff".
  - The code: `src/components/chart/fx/Hoists.ts`, lines 56–136 and the fragment shader.
- Not opened: the Flags of the World page; the Tate's Turner key; the Royal Museums Greenwich records. The pendant prints were checked by eye in `evidence-ships-flags.check.md` (EC29); I rely on that.
- Where a T claim rests on the same record as an item of `evidence-hour.check.md` or `evidence-victory-fire.check.md`, I read that check and say whether I agree; I did not redo it.

## Verdicts

### The clocks

**T1. The Victory's noon offset.** Confirmed, with one inference too strong.
- The times are as printed: the log 11.30, 11.40, 11.50, 12.04 and 12.20 [nrs2 p. 184]; Beatty the same minutes [beatty pp. 24, 28–29]; Browne 11.40, 11.47 and "precisely at noon" [nrs2 p. 197]. +35 and +25 are right. EA1 and EA5 agree.
- Beatty's note [beatty p. 24n] is keyed to "Collingwood is doing well". Nelson called Pasco, Ogilvie "and some other Officers" to set their watches by his own. On p. 24 this falls between 11.40 and 11.50 by her clock.
- Too strong: "the Victory's officers' times after about 11.45 ... are Nelson's watch, one clock". Beatty names neither the master nor the keeper of the log. James says the log's minutes were written up next day, after the two men who took them were killed [james3 p. 399n]. Browne and the log still differ after the setting (11.47 against 11.50; noon against 12.04).

**T2. The other British clocks.** Corrected.
- Confirmed, raw time and page: the Euryalus 12.15 [p. 150]; the Belleisle 11.55 and 0.05 [p. 238]; the Dreadnought 12.10 [p. 235]; the Defence 12.10 [p. 262]; the Ajax 12.13 [p. 286]; the Phoebe 12.05 [p. 307]; the Bellerophon 12.10 and 12.20 [pp. 272–273]; the Mars 11.45 [p. 246]; the Tonnant 11.40 [p. 237]. The Téméraire: Corbett's "clock 20 minutes ahead of Victory's" is his own inference [corbett p. 383n].
- Barclay has "½ past 12" for Collingwood commencing, not a quarter past (page image, nrs2 p. 213; EA1 agrees). So his correction is −25 to −10, not −10 to 0.
- The less certain group is not computed by the draft's own rule (the first gun = 12.05, her break = 12.15–12.20). Full ranges:
  - the Prince 12.10 and the Naiad 12.10: −5 to +10 (draft −5 to 0);
  - the Leviathan 11.55: +10 to +25 (draft +10 to +15);
  - the Britannia's master 12.30: −25 to −10 (draft −25 to −15);
  - the Neptune: 11.57 gives +8 to +23.
- The Polyphemus 11.30 and the Africa 11.32 are British fire, as EA1 says. The Polyphemus has the van of the larboard division engaging [p. 293]. The Africa has the Royal Sovereign commencing the action at that minute [p. 297]. They belong in the less certain group: the Polyphemus +35 to +50, the Africa +33 to +48.
- The Neptune's 11.57 is printed in her log itself [nicolas7 p. 186n]. Corbett only derives it [corbett p. 383n].
- The Colossus has 12.10 for the enemy opening on the Royal Sovereign and 12.30 for Collingwood commencing [nrs2 p. 265]. Read as the break, the second gives −10 to −15, against the draft's −5.
- The Bellerophon's *Naval Chronicle* sentence "at noon precisely" is on navchron15 p. 208. It is not in Walker's letter in NRS [nrs2 pp. 322–324].

**T3. The allied clocks.** Corrected.
- Confirmed:
  - Villeneuve p. 129 and Prigny p. 140: "midi un quart", the first shots, so −10.
  - Magendie p. 179 and Contamine p. 135: noon, so +5.
  - Bazin: 11.45, with the leader "à portée de fusil", so +20 [desbriere p. 198].
  - The Scipion: "10 minutes après" her 12.15, that is 12.25, so −20 [p. 155].
  - The Héros: "pour l'arrière du centre à midi 20", so −15 [p. 168, page image].
  - The Cornélie: "vers midi", so +5 [p. 160].
  - The Hortense and the Rhin: 12.05, so 0 [pp. 189, 209].
  - The Pluton: noon, so +5 [p. 221].
- Wrong:
  - The Aigle's noon is only "à portée de canon". Her first fire is "A midi 10", the Fougueux engaging a three-decker. So her correction is −5, not +5 [desbriere-annexes p. 224].
  - The Intrépide's noon [p. 206] records British fire ("le peloton de droite de l'armée ennemie commença à tirer"). So does the Trinidad's account [desbriere-esp p. 365]: "rompiendo el fuego el Royal Sovereign". By the convention these give +5 to +10 and +35 to +40. The Trinidad's account gives +45 to +50 if it means her break.

**T4. The common events converted.** Corrected.
- The Royal Sovereign's break: every raw time and page is right. Collingwood's journal is "¼ past 12" on the page image [nrs2 p. 202]. The median of 12.15–12.20 holds.
- The first fire on the Victory: the raw times are right. The median of all ten is about 12.25. It falls to about 12.20 only if the Héros's own fire and the Dreadnought's general fire are dropped.
- The Victory's first gun:
  - Browne's "precisely at noon" is on p. 197, not 198.
  - Barclay's "About ¼ before 1" [p. 214], on his corrected −25 to −10, gives 12.20–12.35, not 12.35–12.45.
  - The median is about 12.25, not 12.30.
- The break list: confirmed.
- The Euryalus's minutes 12.15 to 12.24 [nrs2 pp. 150–151]: confirmed, and her letter [navchron14 p. 462]. The letter's "about 17" and "about 21 minutes past 12" are the log's minutes for Collingwood's reply and for the fire on the Victory, relabelled as the two breaks. That supports the draft's view that the letter is no second witness.
- The log and Beatty are counted as two records in each median; EA5 shows they are one.

**T33. The 1913 committee's scale.** Corrected.
- The 11.50 quotation and its note "i.e., at 12.10 corrected time" are on p. 1514, not pp. 1513 or 1515 [rusi1913 p. 1514 n. 2]. "Twenty-five minutes after ... Nelson's division engaged" is on p. 1513.
- The reprint does state its zero, against the draft's "does not explain the committee's scale". On p. 1505 noon is taken as the time the battle began, because the Royal Sovereign opened fire then. EA12 says the same.
- The size of the shift depends on what the log's 11.40 means. As her passage under the Santa Ana's stern (12.15, T4's reading), it is 15 minutes. As her own first fire (12.05–12.10), it is 5–10 minutes. Either way the committee's 12.10 is 12.15–12.25 on fleet time, and its +20 is not a correction to fleet time. "About 15" is the upper bound.

**T34. Intervals on one clock.** Corrected.
- Every raw time and every difference checks out. List 1: median 20, so 12.25. List 2: median 50, so 12.55.
- Two labels are wrong:
  - The log's 11.40 is "the Royal Sovereign commenced firing on the enemy" [nrs2 p. 184], not her cut. Beatty's 11.40 is the cut.
  - The committee's 25 runs from "commenced the action".
- "Only Lovell's Neptune extract and the Euryalus put the break before 12.40" is false. Also early:
  - Contamine: what the right column did "fut exécuté vingt minutes plus tard" by the left [desbriere-annexes p. 135]. On T21 that is 12.35–12.40.
  - The Revenge: the Victory "breaking the enemy's van" at 12.40, 15 minutes after her Royal Sovereign entry [nrs2 p. 241].
  - The Neptune log in Nicolas: the Royal Sovereign 11.57, the Victory noon, the Neptune's broadside on the Bucentaure 12.10 [nicolas7 p. 186n].
  - With these, list 3's median is about 25, not 40.
- List 2 should add the Scipion, 50 minutes (12.25 to "à peu près 1 h. 1/4") [desbriere-annexes pp. 155–156], and Dumanoir, about 55 [p. 150]. Both support its median of 50 (EA's Missing 2 agrees).

**T35. Lovell's Neptune extract.** Corrected (one citation).
- Lovell pp. 47–48 is as the draft gives it: 11, 11.30, 12, 12.15, 12.25 (she was raked, as EA1 says), 12.35. The conversions are right.
- The master's log readings "England expects 11.40, No. 63 11.46" are not in Nicolas p. 186n or Corbett p. 383n. They are in Corbett's signal table, "Neptune M", on the page image [corbett p. 462]. Nicolas p. 186n has the Neptune's 11.50, 11.56 (signal to engage closely), 11.57 and noon. Corbett p. 383n quotes only her "11.50, Temeraire took station astern".
- Lovell gives no hour for the flags made fast. He puts them just before "Towards eleven, our two lines were better formed" [lovell p. 46], so "before about eleven" is an inference.

### "England expects"

**T5. Its time.** Corrected (one conversion).
- The logged times are confirmed against Corbett's table on the page image [corbett p. 462]: the Orion C 11.25, the Naiad M 11.35, the Neptune M 11.40, the Defence M & C 11.48, the Euryalus 11.56, the Defiance M & C 12.0, the Revenge M 12.10. Also confirmed: the Euryalus [nrs2 pp. 149–150]; the Prince "at noon", with her latitude [nrs2 p. 228]; the Revenge's entry between 12.10 and 12.25 [nrs2 p. 241]; Barclay "At ¼ before 12" [nrs2 p. 213]; the Spartiate 11.59 [nrs2 p. 249]; Nicolas's 11.35 from the Naiad [nicolas7 p. 149 n. 6].
- The Victory's people: Browne [nrs2 p. 197]; Beatty "About half an hour before the Enemy opened their fire" [beatty p. 22]; Pasco "about a quarter to noon" [nicolas7 p. 150]; James "about 11 h. 40 m." [james3 p. 392]. All confirmed.
- Barclay's 11.45, on his corrected clock (T2), is 11.20–11.35, not 11.35–11.45. The median of the converted log times is still about 11.45–11.50, so the choice stands.

**T6. The words and their hoists.** Confirmed.
- Popham 1803, on the page image of vocabulary p. 19, prints "253 England-ish", "261 Ever-y-thing-where" and "269 Expect-ed-ing-ation". So 261 is printed, not only read from the column order.
- The same page shows why the OCR's columns mislead: Popham omits 242, 252, 262 and 272. Perrin says Popham left out numbers that a single set of flags could not make without more substitutes [perrin p. 178].
- In the OCR, beside their words: 220 "Did, do, does, doing, done"; 370 "His"; 374 "Honour-ed-able-ably"; 471 "Man, men"; 863 "That"; 958 "Will-ing-ly-ness". Also 1178 "Confidence-tly-tial", in the second part.
- Popham p. 9, "Table of figures, letters and flags": 19 T, 20 V, 21 U, 24 Y. So "duty" is 4, 21, 19, 24. Perrin explains it the same way: V precedes U [perrin p. 177].
- The numbers are confirmed in James's table [james3 p. 393, from the note on p. 392], in the Orion's log [nrs2 p. 278] and in Nicolas's note with "374" [nicolas7 p. 149 n. 7].
- The Orion's log prints all twelve numbers, the 4 included, on the page image [nrs2 p. 278, https://archive.org/details/logsofgreatseaf02jack/page/n295]. The draft's "no 4 printed" is a loss in the OCR, not in the book.
- Popham's substitute "is to represent the same figure as the flag immediately above it" [popham1803 p. 7]. So 220 is 2, substitute, 0, and it is the only one of the twelve hoists with a repeated digit.
- Thirty-one flags in all, the largest hoist three: recounted, right. "Confides" in eleven flags and eight hoists: Perrin pp. 177–178, and it is right for C-O-N-F-I-D-E-S.

**T7. How it was hoisted.** Corrected.
- Popham's instructions are as the draft paraphrases them:
  - The diagonal red and white flag, marked "Preparative" in the margin, is hoisted "Preparatory to any message".
  - The end of the message: the blue and yellow diagonal flag, "or the telegraph flag hauled down".
  - Signals are kept abroad until repeated by the ships in succession [popham1803 p. 6].
- The split-hoist rule is on p. 8, not pp. 6–8. Its condition, which the draft leaves out: "In blowing weather, or when much sail is set", for "three flags and a pendant". The order of places is 1st main, 2nd fore, 3rd mizzen, 4th gaff, 5th ensign staff.
- Perrin: the flag was hoisted before the message started and hauled down when it finished [perrin p. 178]. Confirmed.
- What James's "first flag" means: at about 11.40, "up went to the Victory's mizen topgallantmast-head, the first flag of the celebrated telegraphic message" [james3 p. 392; quoted in nicolas7 p. 149].
  - James places only the first flag, the moment the message began. He says nothing of where the other hoists went.
  - By Popham's own rule the first flag of any message is the preparative, the telegraph flag. So James's words can equally be read as the telegraph flag at the mizzen, with nothing said of the numerals.
  - Either reading rests on James alone. Low.
  - Pasco and Blackwood both put Nelson on the poop when he ordered the message [nicolas7 pp. 149–150]. That fits a mizzen signal station, but it is not evidence of one.
- The four-minute bound is wrongly sourced. The Euryalus's log in NRS has "At 11.56, repeated Lord Nelson's telegraph message" and has no No. 63 at all [nrs2 pp. 149–151, read through]. Her 12.0 for No. 63 is from Corbett's table, as "Euryalus M", her master's log [corbett p. 462]. Corbett's telegraph row names only "Euryalus". Whether the 11.56 and the 12.0 are one document on one clock is therefore not shown, and the bound of about 20 seconds a hoist is weaker than the draft says.
- A bound the draft misses: Corbett's table has the Neptune's master log at 11.40 for the message and 11.46 for No. 63, six minutes apart on one log [corbett p. 462].
- The other pairs: the Defence 11.48 and 12.5, 17 minutes; the Naiad 11.35 and 12.0, 25 minutes; the Defiance 12.0 and 12.15, 15 minutes.
- So the whole message took 4 to 15 minutes, as the draft says, and the Neptune's six minutes is the best single-log figure. Medium-low.
- The modern opinions [fotw-traf] were not opened.

**T8. Pasco and James on the change of words.** Confirmed.
- Pasco's letter is as the draft gives it [nicolas7 p. 150]:
  - "about a quarter to noon", "ENGLAND CONFIDES THAT EVERY MAN WILL DO HIS DUTY";
  - "you must be quick, for I have one more to make, which is for Close Action";
  - "expects" is in the vocabulary "and confides must be spelt";
  - No. 16 went up "when it had been answered by a few Ships in the Van", "at the top-gallant mast-head", and "there it remained until shot away".
- James: "Nelson expects", an officer's "England expects", "Certainly, certainly!" [james3 p. 392]. Blackwood: "I'll now amuse the Fleet with a signal" [nicolas7 p. 149, from Clarke and M'Arthur]. Nicolas: "the real facts" [p. 150].
- Not used by the draft: Pasco says Nelson came to him "after ordering certain signals to be made". So some signals were ordered just before the message. Which ones is not said; it does not settle No. 63's place (T11).

**T9. The forms logged.** Corrected (one source).
- Confirmed with "that ... will": the Euryalus [nrs2 p. 150]; Browne [p. 197]; the Defiance, "At 12, answered general signal" [p. 253]; Walker [p. 324]; James [p. 393].
- Confirmed without "that": the Prince [p. 228]; the Revenge [p. 241]; Beatty [p. 22]. Barclay: "every man to do his duty" [p. 213].
- The Orion's form is the NRS editor's. Her log gives the numbers; the words are in the editor's square brackets [nrs2 p. 278]. The numbers do include 863 and 958, so the hoisted form had "that" and "will", as the draft says.
- Missing from the list: Blackwood's "ENGLAND EXPECTS EVERY MAN WILL DO HIS DUTY", without "that" [nicolas7 p. 149].
- The claim that the Victory's log records no signal of the approach was not re-read in full. The forenoon part I read [nrs2 p. 184] has none.
- The caption's form is right. High.

**T10. The fleet's answer and the cheering.** Confirmed.
- Barclay: "joyfully welcomed by the ship's company" [nrs2 p. 213]. Walker: "three cheers and a general shout of, 'No fear of that!'" [p. 324]. Blackwood: the shout "throughout the Fleet was truly sublime" [nicolas7 p. 149]. James: three cheers in every ship [james3 p. 393]. Beatty: "received throughout the Fleet with enthusiasm" [beatty p. 22]. Lovell's extract: "received with cheers" [lovell p. 47].
- Robinson calls "shouts of acclamation" "the historical lie": it was noted in the signal book and the logs, "and that was all about it" [robinson, in the passage the draft cites; page not re-checked].
- The memoir's Collingwood passage [p. 109] was not re-read.

### The hour's other signals

**T11. No. 63.** Corrected.
- The hoist is confirmed by the logs themselves, not only by Perrin:
  - the Ajax: "63 with preparative and a white flag" [nrs2 p. 286];
  - the Africa: "No. 63 with No. 8 and preparative" [p. 297];
  - the Dreadnought: "No. 63 with preparative No. 8" [p. 235];
  - the Naiad's signal table: "63", "preparative", "8", and "The above Signal to take place immediately after the close of day" [nicolas7 p. 146].
  - So the white flag was logged as numeral 8 on the day. Perrin's four flags in one hoist and the white flag's meaning are on p. 172 [perrin pp. 172–173].
- The times are confirmed against Corbett's table [corbett p. 462]: the Africa C 11.32, the Neptune M 11.46, the Bellerophon M, the Naiad M, the Euryalus M and the Dreadnought M 12.0, the Ajax and the Defence 12.5, the Téméraire M and the Conqueror M 12.10 (Corbett: "Log quotes '62' in error"), the Defiance M 12.15. The Belleisle has 11.53 in her journal [nrs2 p. 238].
- Three corrections:
  - The Euryalus's 12.00 is not on nrs2 p. 150 (T7). Cite Corbett p. 462.
  - The Orion M & C 12.0 is left out. Her log has "The signal was made to prepare to anchor if necessary" as the first entry of her afternoon [nrs2 p. 278].
  - The Conqueror's own entry ends "after the close of day" [nrs2 p. 258]. That is the white flag's meaning, which supports the draft's reading of her "62" as 63, a copying slip.
- James's 11.30, before the message [james3 p. 392], and Nicolas's note 3 (by the Naiad, not until 12 o'clock) [nicolas7 p. 148]: confirmed. The conversions are right. Median about 12.00.

**T12. No. 16.** Corrected.
- Confirmed:
  - James: at the main topgallant masthead "fast belayed", "consisting of two flags, quarter red and white over blue, white, and red" [james3 p. 394].
  - Pasco: "the top-gallant mast-head", which names no mast [nicolas7 p. 150].
  - The Euryalus "kept Lord Nelson's signal flying at the main royal mast head" [nrs2 p. 151].
  - The Bellerophon 12.13 [p. 272]; the Ajax 18 past 12 [p. 286]; the Conqueror 12.25 [p. 258]; the Africa 12.00 to herself, 12.15 general [p. 298].
  - The Neptune 11.56, "answered signal to engage the Enemy closely" [nicolas7 p. 186n].
  - Lucas and Magendie have "grand mât de perroquet" before the break [desbriere-annexes pp. 180, 200].
- The Orion's 12.15 is "the general signal to engage more closely" [nrs2 p. 278].
- The Agamemnon answered No. 16 in the forenoon block, after "At noon ... The action commenced" [nrs2 p. 300]. That is at noon by her clock, not before.
- The Phoebe and the Euryalus (12.20, "the British fleet to engage close") are missing. EB21 and the victory-fire check already say so.
- A reading the draft and EB20 get the other way: the Belleisle's journal at 11.55, "the Admiral made the signal for closer action" [nrs2 p. 238].
  - The draft reads this as Collingwood's own signal.
  - The same journal writes "Royal Sovereign made" for each of Collingwood's signals (one past 8, whose fraction the OCR garbles, then 9.20, 9.40 and 11.50). It writes "Admiral made general signal" for No. 63 at 11.53, which is Nelson's.
  - By the journal's own usage, "the Admiral" at 11.55 is Nelson, and this is No. 16 at about 12.05 fleet (her +10). It is then the earliest record of No. 16, at the first gun.
  - Low-medium. The clause follows "returned by the Royal Sovereign", so the other reading stays possible. Her 9.00 "Admiral made general signal" to alter course one point to port is unidentified, and Corbett thinks it an error (scene 3's `signals.md`), so the usage test is not clean.
- Turner's key [tate-d08266] was not opened.

**T13. No. 269.** Corrected (one attribution).
- Nicolas's note to "fifteen minutes after Noon" quotes the Conqueror's log, not the Téméraire's: "At 12.15 Victory 269, Temeraire, with the Victory's pendant" [nicolas7 p. 148 n. 2; nrs2 p. 258].
- The Téméraire's captain's log, "Noon, Victory to Temeraire, 269, with Victory's pennants", is quoted only in Corbett [corbett p. 383n]. His table has "Téméraire M L 12.0", "Neptune 11.50", "Conqueror M 12.15" [corbett p. 462].
- Harvey's letter is confirmed. The Téméraire "almost touched the stern of the Victory, which station she had taken about a quarter of an hour previous to the enemy's having commenced their fire upon the Victory" [nrs2 pp. 224–225].
- Corbett misreads it as "before the Victory opened fire" and so gets "about 11.45" by the Victory's clock [corbett p. 383n]. The draft reads Harvey rightly.
- On the first shots at about 12.15–12.20 (T25, 4a.3), the station was taken at about 12.00–12.05, and the signal a few minutes before. So 11.55–12.10, centre about 12.00, a little earlier than the draft's centre of 12.05.
- If the Téméraire's 12.18 were the first gun, her clock would be −13 and her noon 11.47. Her 12.18 is not said to be fire on the Victory (EA1); the ruling keeps +5 to +15, and I agree.
- Her log's studding sails and helm a-port [nrs2 p. 219] are confirmed (EC6 and EC12 agree). The hail rests on Chamier, quoted by Nicolas from James [nicolas7 p. 147n]. Blackwood has Harvey "rather out of hail" [nicolas7 p. 148]. Confirmed.

**T36. Nelson's pendant board.** Confirmed.
- The colours of the Victory's and the Téméraire's pendants on the two Greenwich prints were confirmed by eye in EC29. The prints are later facsimiles of about 1840, not of 1805. I agree with that check.
- I re-read the Naiad's table [nicolas7 p. 146]. It has "Not known, supposed Thunderer", repeated "with her pendant, red with white fly, over yellow", and a footnote: "The Pendants show that this signal was made to the Africa."
  - So the Africa reading is Nicolas's, made in 1846, probably from a pendant list. It is not new to the draft.
  - The colours themselves were written on the day by the Naiad.
- The Naiad confirms the board's design 2 (red with a white fly) and design 4 (yellow).
  - Design 4 heads the Victory's and the Téméraire's column, so their uppermost yellow has a 1805 witness.
  - The Victory's lower red (design 1) rests on the facsimile alone.
- High for the Téméraire's yellow over yellow. Medium-high for the Victory's red.

**T14. The hour's other signals.** Corrected (minor).
- The Mars No. 88 at 11.40 [nrs2 p. 246]: confirmed.
- The Belleisle's log has only "signal to keep closer order" at 11.50, with no number [nrs2 p. 238]. "No. 56" is Corbett's identification [corbett p. 461].
- The Bellerophon's "80 general" [nrs2 p. 272]: Corbett lists it under No. 88 and says she "enters it as '80' by error" [corbett p. 461 n. 3]. This supports scene 3's reading.
- The Téméraire's No. 307 at 11.55 is on the p. 461 page image. The Conqueror 12.25 and the Africa 12.00 and 12.15 are confirmed.
- The Orion's signal for the Leviathan has no minute of its own. It follows her 12.15 entry, and "[noon]" is the editor's [nrs2 p. 278].
- Collingwood's dispatch [nicolas7 p. 213]: confirmed.
- The Belleisle's 11.55 "closer action": see T12.

### The allied side

**T15. Villeneuve's signal to open fire.** Corrected (pages and one word).
- Confirmed:
  - Villeneuve [p. 129] and Prigny [p. 140]: noon, on −10, so 11.50.
  - Magendie: noon, so 12.05 [p. 179].
  - The Scipion: "A 11 h. 40", so 11.20 [p. 155].
  - The Cornélie: "à 11 h. 1/4", so about 11.20 [p. 160].
  - The Rhin and the Hortense: 11.30 [pp. 209, 189].
  - The Intrépide: 11.30, so 11.35 [p. 206].
  - Desbrière's narrative: "Depuis 11 heures du matin" [p. 198].
- Corrections:
  - The French Neptune's 11.45 is on p. 192, not p. 193 (EA1 agrees).
  - The Héros's marginal entry is timed "Midi 35"; it is not undated [p. 168, page image].
  - The Héros's own clock is −15 (T3). So her "dès midi" for the open-fire signal is about 11.45 fleet.
- Missing: Bazin's own report, "Vers les 11 heures, l'amiral fit le signal de tirer sur l'ennemi aussitôt qu'on en serait à portée" [desbriere-annexes p. 214, page image]; his second report has "A 11 heures" [p. 217]. On the Fougueux's +20 that is about 11.20. It is probably the source of Desbrière's "11 heures".

**T16. The colours.** Confirmed.
- Bazin: "le pavillon et la flamme ... salués d'une bordée entière" [desbriere p. 198]. The Scipion: "l'armée a arboré le pavillon de poupe" [p. 155]. Magendie: the command flag and the stern ensign at noon, "Vive l'Empereur", the eagle [p. 179]. Lucas: 11 h. 1/2, with "11 heures" in the minute [p. 199].
- James's exception for the French commander-in-chief [james3 p. 394]. The Euryalus at 12.16 [nrs2 p. 150]. Browne's five places [p. 197]. Beatty's jacks [beatty p. 23]. Barclay's 8 a.m. ensigns [nrs2 p. 213].
- Missing: the Héros has five cries of "Vive l'Empereur!" at her noon (about 11.45), and as many "Vive le Roi!" from the Trinidad [desbriere-annexes p. 167]. Magendie has the eagle afterwards "déployée au pied du grand mât" [p. 179].

**T17. Villeneuve's flag.** Confirmed.
- Magendie [p. 179]. James: every glass looked; "the four-decker's flag at the mizen"; no French flag at the fore [james3 p. 397]. His note reads the Spartiate's "admiral's flags at the main" as signals [p. 397n]. The Spartiate's master: "with an admiral's flag at the fore" [nrs2 p. 249]. Corbett: "at the main", from the captains' logs [p. 380n]. Beatty: the admirals "declined shewing their flags" [p. 17].
- EC21 to EC24a already weigh these; I agree.

**T18. Other allied signals.** Corrected.
- The French Neptune's noon and 12.30 entries are on p. 192; only the 12.45 entry is on p. 193.
- The rear to keep the wind: the Scipion 12.15, so 11.55 [p. 155]. The Héros "Midi 35", so 12.20 on her −15.
- The flagship has the same signal much earlier, which the draft leaves out: Villeneuve "à 11 heures" [p. 129] and Prigny "Vers 11 heures 1/2" [p. 140]. On −10 that is 10.50–11.20, before the scene.
- Desbrière's note of uncertainty [desbriere p. 213] is about the van's order to wear. He fixes signal No. 5 at 1.00–1.10, settled by many witnesses [pp. 212–213]. EA30 agrees.
- Flag 5 alone at the fore and mizzen: Prigny [p. 140]. Confirmed.

### The first gun

**T19. The Fougueux's broadside.** Confirmed (link wrong).
- Bazin in the narrative, 11.45 [desbriere p. 198]. His own report: "A 11 h. 3/4", on the page image [desbriere-annexes p. 214]. So +20 and 12.05.
- James: "opened by signal a fire"; the Royal Sovereign on her larboard bow, "considerably within gun-shot"; south-east of the Victory "about two miles", "just at noon" on his average [james3 p. 394].
- Villeneuve [p. 129], the Hortense [p. 189] and Prigny [p. 140]: confirmed.
- The link /page/n223 is a blank leaf; n224 to n226 are a plan, a blank and p. 187. Leaf n223 is not p. 198.

**T20. The general fire on the Royal Sovereign.** Confirmed.
- Villeneuve: "Le feu a été interrompu un instant" [p. 129]. The Belleisle [nrs2 p. 238] and the Mars [p. 246]. The Euryalus's 12.17 [p. 150]. Collingwood's journal "About noon" [p. 202]. Browne's fifteen minutes [p. 197]. The memoir [p. 110].
- Three notes:
  - Desbrière's "trois vaisseaux seulement" is his own inference from Bazin [desbriere p. 198]. On p. 199 he adds the Monarca and probably the Indomptable.
  - The Bellerophon's 12.10 is the Royal Sovereign opening fire; it is not logged as a reply [nrs2 p. 272].
  - P. H. Nicolas has "as many as ten ships" bringing their broadsides to bear [bijou1829 p. 69].
  - The Aigle has the leading three-decker reply at once, "de toute sa volée", and hold her course before the wind [desbriere-annexes p. 224]. Bazin has "l'ennemi riposta de suite" [p. 214, page image]. So two French witnesses have her reply at once with her broadside, against Browne's fifteen minutes.

**T21. The Royal Sovereign through the line.** Corrected.
- "Let fall her main topsail" is Desbrière's paraphrase, "largué son grand hunier" [desbriere p. 199].
  - Bazin's own report, on the page image: "nous mîmes le vent dans le grand hunier", with the foresail tacked down and the main topgallant sail set [desbriere-annexes p. 214].
  - His second report: "nous éventâmes le grand hunier" [p. 217]. She filled her main topsail; it was not furled. EC1 and EC2 agree.
- Confirmed:
  - the Rhin: "a forcé de voiles et la Santa Ana mis en panne", running onto p. 210;
  - the Hortense: "amuré sa misaine", the Santa Ana "son grand hunier et son perroquet de fougue sur le mât" [p. 189];
  - the memoir's backed main topsail [p. 110]; Contamine "en moins d'une demi-heure" [p. 135]; the Belleisle's vice-admiral's flag [nrs2 p. 238].
- Ferrer has "gavias", topsails in the plural [ferrer p. 138].
- Desbrière's "five minutes" for the Euryalus is seven in her log (12.15 to 12.22).

**T22. Her two broadsides.** Confirmed.
- James pp. 394–395, all as given. Collingwood's journal "¼ past 12", on the page image [nrs2 p. 202]. Browne [p. 197]. The memoir pp. 110–111, including "two streaks". The side geometry is right.
- Robinson's passage (the studding sails dropped, the mizen vangs, Álava's 350) is all on p. 206, not pp. 205–206.

**T23. The Belleisle.** Corrected.
- Hargood's journal is confirmed in every entry [nrs2 pp. 238–239]. On his own +10:
  - noon (three quarters of a mile from the line, two cables from the Royal Sovereign) is 12.10;
  - 0.05 is 12.15; 0.08 is 12.18;
  - 0.13, "Cut their line astern of a French 80-gun ship", is 12.23.
- So by her own journal she was through at about 12.23. The draft's 12.25–12.35 takes its later edge from James and the memoir.
- Against an interval of 8 to 20 minutes: Collingwood's journal has, at ¼ past 12, the Mars, the Tonnant and the Belleisle as having "just broke through" [nrs2 p. 202].
- James pp. 394 and 396: confirmed. The memoir's "about a mile" [p. 110] is confirmed. Its "twenty minutes" runs over pp. 112–113. Robinson's quarter of a mile is on p. 206.
- The Belleisle's 9.20 signal "to bear SW of her" [nrs2 p. 238] supports the draft's reading that James's "W by S" is the wrong way round.

**T24. Collingwood's account and Nelson's remark.** Confirmed.
- Nicolas p. 213; the memoir p. 109; James p. 395; Beatty p. 24. Corbett p. 375 has the remark "half-an-hour later".
- Missing: a third form in the memoir, to Blackwood: "See how that noble fellow, Collingwood, takes his ship into action. How I envy him!" [collingwood-memoir p. 110]. The words are group (d)'s.

**T37. Single guns before the broadsides.** Corrected.
- Ferrer's whole passage is on p. 138, not pp. 138–139. It is confirmed: "Las doce menos cuarto", "los cronómetros", the San Agustín's short first shot, the Monarca "a las doce menos diez minutos".
  - The Fougueux put "sus gavias en facha", topsails in the plural.
  - Ferrer has the Royal Sovereign's quarterdeck fire heavy because all hands were on deck, against the memoir's men lying down.
- Lovell's single shots were at "our van ships", Nelson's column [lovell p. 45]. They bear on T25, not on the lee column.
- The memoir has the Fougueux already "beginning her fire" when Collingwood ordered a gun fired now and then [p. 110]. That runs against the Royal Sovereign's guns as first.
- The Bijou [pp. 68–69], the Trinidad's account [desbriere-esp p. 365], the Argonaute [p. 250] and the Spartiate's 11.55 [nrs2 p. 249] are confirmed. The Bellerophon logs no such gun [p. 272].
- Missing: the Intrépide's noon is a third allied report with the British column firing first [desbriere-annexes p. 206].

### The Victory under fire

**T25. The first shots at her.** Confirmed.
- James p. 397 as given. His noon is the Fougueux's first fire on his average [p. 394], so +5, and 12.20 is 12.25.
- Beatty's ranging guns [p. 25]; Lucas's "trop bas" and the fore topsail yard [p. 199]; Browne's 11.47 [nrs2 p. 197]; Blackwood [nicolas7 p. 150]: confirmed.
- Harvey's letter adds "as well as from several other ships of theirs ahead of her", which the draft drops [nrs2 p. 224]. Tying Blackwood's leaving to James's mile and a quarter is the draft's inference.

**T26. Who fired on her.** Disputed.
- Magendie's 12.15 list is on p. 180. Contamine p. 135, Desbrière p. 208 and the Scipion's 12.35 [p. 155] are confirmed.
- The French Neptune: Magendie alone has her bear away to fire on the Royal Sovereign [p. 179]. Villeneuve's line is on p. 130 and says only that the Redoutable was in her place.
- Cisneros [desbriere-esp p. 363] logs no first gun. His +35 is borrowed from the Trinidad's separate, undated account [p. 365], by another writer. That account's 11.30 is the Royal Sovereign's own fire. If it means her opening, the correction is +45 to +50, and Cisneros's noon is about 12.45–12.50. "About 12.05" and "about 12.35" are only the early edge.
- "The four-decker opened late, about 12.30–12.40" is disputed by four sources:
  - Lucas has the Bucentaure "et son matelot d'avant" opening together [p. 199];
  - Magendie has the Trinidad next after the Héros [p. 180];
  - Contamine has all four firing [p. 135];
  - Harvey has the Trinidad firing on the Victory about ten minutes before she replied [nrs2 p. 224].
- Only the Trinidad's own two papers say late. T25 and T26 also contradict each other on the first ship to fire. EB1 to EB7 already lean against Magendie's Héros, and I agree.

**T27. Under fire without answering.** Confirmed.
- The intervals 14, 30, 13 and 14 minutes. James's note on the log's 12.04 and the minutes written next day [james3 p. 399n]. Desbrière's "quinze à vingt minutes, trente d'après certains témoignages" [p. 193]. The loss of 20 killed and 30 wounded [beatty p. 28; james3 p. 399].
- "Forty minutes" is computed (12.20 to 1.00). James does not write it.

**T28. Her first gun and its side.** Corrected.
- The Polyphemus entry James quotes is not lost. Nicolas prints a Polyphemus log with "about 20 before 12 observed the Victory fired upon by the Enemy's van, which was returned with a few of her foremost guns on the starboard side" [nicolas7 pp. 155–156 n. 7]. James prints "About 20 m. past 12" [james3 p. 398]. EA25 and EB2 agree. So it is not single-source, and the two printings differ in the minute.
- Beatty: "one accidentally discharged", no side [p. 28]. "From both sides" at 12.04 [p. 28]. Desbrière p. 208 and Corbett p. 381: confirmed.
- The side and the two moments of her fire are argued in the victory-fire check (4a.6). I agree with it.

**T29. The mizzen topmast and the wheel.** Corrected.
- Every raw time is right: the Revenge 12.40 "breaking the enemy's van" [p. 241]; the Dreadnought 12.55; the Conqueror 1.00 "in close action"; the Minotaur 1.5; the Spartiate 1.5 [p. 250].
- The Euryalus's 12.26 ship lost her fore yard as well [p. 151].
- The Spartiate's "no correction" is wrong. Her own noon entry for the Royal Sovereign puts the topmast at about 1.10–1.25. Her master's note of a watch 34 minutes fast puts it at 12.31 [nicolas7 p. 168n]. Neither gives 1.05.
- Lucas and Magendie write "mât d'artimon", the mizzen mast [pp. 180, 200]. "(Topmast)" is the draft's gloss; EB27 notes the same error in Lucas.
- "Only the mizzen topmast is confirmed by British witnesses" is too strong. The Royal Sovereign's record has "The Victory with her fore and mizen topmasts gone crossed us", after the break [nrs2 p. 203].
- James p. 398 and Beatty p. 28 ("by this time", before 12.04) are confirmed. Minute: see 4a.7 in the victory-fire check.

**T30. Her bow under the Bucentaure's stern.** Corrected.
- Villeneuve's "il a lancé tout sur tribord" [p. 130] means her head swung hard to starboard. In the English of 1805 that is helm a-port, as Beatty has it [beatty p. 29]. The draft's "put her helm hard over to starboard" says the opposite turn.
- Contamine's yards over the poop are on p. 136. Magendie p. 180, Lucas pp. 199–200 and Prigny p. 140 are confirmed.
- The Defiance [pp. 253–254] gives 12.40 on her first-fire reading; 12.50–12.55 needs her 12.25 to be the break. Her range should read 12.40–12.55.
- The 34-minute note is printed on nicolas7 p. 168n; p. 158n only points to it.

**T39. The van's long-range exchange.** Confirmed.
- Dumanoir: "A midi 1/4 ... une canonnade eut lieu pendant 40 minutes" [p. 150]. The Scipion's 12.35 is on p. 155; "25 à 30 minutes" and the cut "à peu près 1 h. 1/4" are on p. 156. Rigodit [p. 163] and Infernet [p. 206] agree with the committee's quotations [rusi1913 p. 1514].
- The draft drops the committee's "bore a little to port, and then bore up to starboard" [rusi1913 p. 1515].
- Desbrière's text has only "défila sous leur feu" [p. 208]. Firing on the van in passing is a reading of his note.

### What the engine lacks

**T31. `fx/Hoists.ts`.** Confirmed.
- Read: the `FlagKind` list; `HOIST_MAX = 4`; `FLAG_HOIST = 0.085`, `FLAG_FLY = 0.16`, `FLAG_GAP = 0.35`; the tints `0xb24a3c, 0xeee5d0, 0x3f5d8c, 0xd5ad4e, 0x1f1d1b` (lines 56–136).
- In the fragment shader the telegraph flag is red where `p.x / s.x > p.y / s.y`. The vertex stage draws `-local.y`, so y runs down from the flag's head. Red is therefore the triangle above the diagonal from the upper hoist corner to the lower fly corner, as the draft says.
- The list of needs follows from the hoists (T6, T11, T13): No. 269 with two pendants makes five elements, beyond `HOIST_MAX`.

**T32. Designs, proportions, size.** Confirmed.
- Popham: the preparative is "a diagonal red and white flag", the finish "a diagonal blue and yellow flag" [popham1803 p. 6]. Perrin has the same flag "divided diagonally into white and red" [p. 178]. Neither order of words tells which half was red, as the draft says.
- Perrin's Plate XIII, on the page image [https://archive.org/details/britishflagsthei00perruoft/page/n212]:
  - Measured on the screen, each flag of the 1803–1810 column is about 92–94 units along the staff by about 130 in the fly. So hoist to fly is about 1 : 1.4, as the draft says.
  - With the plate turned so that the staffs stand at the left, I read the column's designs as the draft and scene 3's C20 give them. The 0 is white in the upper hoist and blue in the lower fly. The 9 is yellow at the hoist and blue in the fly. The 5 and the 6 are horizontal stripes. The 7 is vertical stripes. The substitute is yellow with black bands top and bottom. The preparative has five horizontal stripes, blue outermost.
- The Flags of the World page was not opened. The size: not found, as the draft says.

**T38. How a flag went up.** Confirmed.
- Steel, "Flags": halyards "reeve through sheaves in the trucks at the mast-heads, or small-blocks, seized where wanted"; the two ends spliced together; one part bent to the upper part of the tabling, the lower end and several places between; pendants' halyards bent to slings round the stick [steel1794, "Flags"].
- Under "Staff", Steel adds that flag-staffs are "formed by the upper part of the topgallant masts, to hoist the flags". That supports the hoist rising to the truck of the topgallant pole.
- The page number (231) was not checked. One line on where signal flags were hoisted is garbled in the OCR and was not read on the image.

## The README's items in this file's scope

**4a.1 The break.** Lean: about 12.50–12.55 fleet time, range 12.45–1.00. Medium that it is after 12.40; low for the minute.
- What carries it: the log (one witness with Beatty, EA5); Prigny about 45 minutes; the Héros 55; Dumanoir about 55; the Scipion 50 (T34, Missing); signal No. 5, dated by Desbrière at 1.00–1.10 on the French clocks (EA30).
- The early family is larger than T34 says: Contamine's twenty minutes, the Revenge's 12.40, Nicolas's Neptune log, the Prince, the Euryalus, Lovell. It rests on compressed or one-line entries and on Contamine.
- James's 1.00 should carry no weight. The Spartiate's 12.59 is 12.25 on her master's own note, and Corbett makes it the Victory's 11.55 [corbett p. 380n].
- I agree with the evidence-hour check and with the provisional ruling's 12.55.

**4a.2 The Victory's clock offset.** Lean: +25 to +35 stands. Medium.
- The committee's zero is stated: noon is the Royal Sovereign's opening fire [rusi1913 p. 1505]. Its +20 is measured from that zero, not from fleet time.
- The shift between the two is 5 to 15 minutes, not a firm 15 (T33). The conclusion does not change.

**4a.3 When the allied fire on her began.** Lean: the first shots about 12.15–12.20, the broadsides about 12.25, the Bucentaure's own guns about 12.30 (the Hortense). Medium.
- Harvey has her under fire about ten minutes before she replied [nrs2 p. 224]. With her first fire at about 12.30 (4a.6), that fits a start at about 12.20.
- I agree with the evidence-hour check and the provisional ruling.

**4a.4 The allied clocks.** Lean: correct ship by ship, from each record's own first-gun entry. Medium for the French, low for the Spanish.
- Two French corrections: the Aigle is −5, not +5; the Intrépide's noon is British fire (T3).
- The Spanish centre is weaker than T26 makes it. Cisneros's +35 is borrowed from another writer's account, whose 11.30 may be the Royal Sovereign's opening fire. On that reading the account is +45 to +50.
- The provisional ruling's fallback "by its entry for the open-fire signal" is circular for scene 4. That signal's minute is itself being dated from these clocks, and one ship's papers put it 45 minutes apart: Bazin "vers les 11 heures" [desbriere-annexes p. 214], Magendie noon. It should not be used to set a clock.

**4a.11 The open-fire signal.** Lean: first made before noon, about 11.20–11.45 fleet on the records that can be corrected. Medium.
- Bazin about 11.20; the Scipion 11.20; the Cornélie about 11.20; the Rhin and the Hortense 11.30; the Intrépide 11.35; the Héros about 11.45.
- Even the flagship's own noon is 11.50 on Villeneuve's and Prigny's −10.
- So it most likely flies by the 11.40 frame. A first hoist within the scene's first ten minutes is still inside the evidence. The provisional ruling (hoisted in the first minutes, because scene 3's last frame shows none) is a fair liberty.

**4a.13 The Royal Sovereign's minute.** Lean: through at about 12.15–12.20 fleet. Medium.
- The Belleisle's own journal has her own cut 8 minutes later, at about 12.23 fleet (T23).
- The Cornélie's "midi 1/4" gives 12.20 [p. 160]. Philibert of the Algésiras: noon for the Fougueux's broadside, "midi 1/4" for the line cut astern of the Santa Ana, so 12.20 on his +5 [desbriere-annexes p. 233].
- I agree with EA21 and the ruling.

**4a.14 No. 16's beat.** Lean: beat 2, about 12.05–12.10, at the first allied guns. Medium, a little firmer than the draft.
- The Belleisle's 11.55 "the Admiral made the signal for closer action", read by her journal's own usage, is Nelson's No. 16 at about 12.05 fleet (T12).
- The Phoebe repeated No. 16 just after the first fire [nrs2 p. 307]. The Euryalus repeated it at 12.20, about 12.10 [p. 150].
- Pasco's "when it had been answered by a few Ships in the Van" is not against this: the message ended about 11.50.
- The provisional ruling's 12.10 is sound.

**4b The allied clocks.** As 4a.4.

**4b The open-fire signal.** As 4a.11.

**4b The pendant colours.** Lean: paint the Téméraire's yellow over yellow and the Victory's yellow over red. High for the yellow, medium-high for the Victory's red (T36).
- The Naiad's table of 21 October [nicolas7 p. 146] confirms the board's designs 2 and 4 by colour. Design 4, yellow, heads the Victory's and the Téméraire's column.
- The Victory's lower red (design 1) rests on the facsimile alone.
- Nicolas had already identified the Naiad's pendants as the Africa's in 1846.

## Missing

1. Corbett's signal table [corbett pp. 461–462, page images]. It is the source of the Neptune's 11.40 and 11.46, the Euryalus M's 12.0 for No. 63, the Orion C's 11.25, the Orion M & C's 12.0 for No. 63 and the Téméraire M L's noon for No. 269. The draft cites some of these to NRS p. 150 and Nicolas p. 186n, where they are not.
2. The Neptune master's log: the message at 11.40 and No. 63 at 11.46, six minutes apart on one log [corbett p. 462]. It is the tightest single-log bound on the message's length (T7).
3. The logs' own record of No. 63's four flags: the Ajax "with preparative and a white flag" [nrs2 p. 286]; the Africa "with No. 8 and preparative" [p. 297]; the Dreadnought "with preparative No. 8" [p. 235]; the Naiad's table, "preparative" and "8" [nicolas7 p. 146]. They are first-hand witnesses that the white flag was used as numeral 8.
4. The Belleisle's 11.55 "the Admiral made the signal for closer action" read as Nelson's No. 16, by her journal's usage [nrs2 p. 238] (T12, 4a.14).
5. Popham's condition for splitting a hoist: "In blowing weather, or when much sail is set" [popham1803 p. 8] (T7). It applies to Popham's own messages of three flags and a pendant. It does not settle where the 1799 book's signals, No. 269 with its pendants among them, were hoisted.
6. Popham's omitted numbers (242, 252, 262, 272 on p. 19) and Perrin's reason for them [perrin p. 178]. This explains why only 220 needed the substitute (T6).
7. Pasco's "after ordering certain signals to be made", and his and Blackwood's place for Nelson, the poop [nicolas7 pp. 149–150] (T7, T8).
8. Harvey: the Trinidad's fire "about 10 minutes, as well as from several other ships of theirs ahead of her" before Nelson replied [nrs2 p. 224] (T25, T26, 4a.3).
9. Bazin's own report: the open-fire signal "Vers les 11 heures", and the main topsail filled [desbriere-annexes p. 214]; "éventâmes" [p. 217] (T15, T21).
10. Villeneuve's and Prigny's 11.00 and 11.30 for the rear to keep the wind [desbriere-annexes pp. 129, 140] (T18).
11. Philibert (Algésiras): noon for the Fougueux's broadside, "midi 1/4" for the cut astern of the Santa Ana [desbriere-annexes p. 233] (T3, 4a.13).
12. Contamine p. 136, the centre engaged "à environ midi 1/4". The Bellerophon in the *Naval Chronicle*: "12 28 Victory ... opened her fire" [navchron15 p. 208], not in her NRS log (T4).
13. The Royal Sovereign's record of the Victory "with her fore and mizen topmasts gone" [nrs2 p. 203] (T29).
14. The memoir's third form of Nelson's remark, to Blackwood [collingwood-memoir p. 110] (T24).

## Other problems

- Links. T19's /page/n223 is a blank leaf. Desbrière's annexes have no single scan offset; the draft's "+ 281" gives wrong leaves (EA's Other problems agrees). Check each page image before linking.
- Pages:
  - the French Neptune p. 192 (T15, T18);
  - Browne's noon on p. 197 (T4);
  - Robinson on p. 206 (T22, T23);
  - the committee's 11.50 on p. 1514 (T33);
  - the Spartiate's 34 minutes on nicolas7 p. 168n (T29, T30);
  - Popham's split-hoist rule on p. 8 (T7);
  - Ferrer on p. 138 only (T37);
  - Villeneuve on the Redoutable in the Neptune's place on p. 130 (T26).
- Attributions:
  - the No. 269 note in Nicolas is the Conqueror's log, not the Téméraire's (T13);
  - the Euryalus's No. 63 is Corbett's "Euryalus M", not the NRS log (T7, T11);
  - the Orion's worded form is the NRS editor's (T9);
  - "No. 56" for the Belleisle is Corbett's (T14).
- Arithmetic and conversions:
  - Barclay's clock (T2, T4, T5);
  - the less-certain corrections (T2);
  - the Aigle (T3);
  - the T4 medians (12.25, not 12.20 and 12.30);
  - the Spartiate's topmast (T29);
  - the Defiance's break range (T30).
- Words: Villeneuve's "tout sur tribord" rendered as helm to starboard (T30); Desbrière's "largué" taken as Bazin's (T21); "mât d'artimon" glossed as the topmast (T29).
- Nicolas p. 158n gives the Neptune's log as 4 minutes past noon for the Victory's first fire, but his own printing of that log, p. 186n, says noon.
- Corbett misreads Harvey's quarter of an hour as before the Victory opened fire (T13). His "about 11.45" should not be used.
- The licences scan: nothing further. Every quotation above is a short phrase from a text printed before 1926. Modern sources are paraphrased.

## Sources

The draft's keys (nrs2, nicolas7, james3, beatty, corbett, desbriere, desbriere-annexes, desbriere-esp, perrin, popham1803, collingwood-memoir, robinson, navchron14, navchron15, rusi1913, lovell, ferrer, bijou1829, steel1794) as in its Sources list. Page images read in this check:
- **popham1803 p. 19**, the vocabulary's E page: https://archive.org/details/bub_gb_qxZEAAAAYAAJ/page/n23
- **corbett p. 462**, the signal table (the message, No. 63, No. 269): https://archive.org/details/campaignoftrafal00corb/page/n503
- **corbett p. 461**, the signal table (307, 88, 56): read on a helper's image; presumably the leaf before p. 462 (n502), not checked
- **nrs2 p. 202**, Collingwood's journal: https://archive.org/details/logsofgreatseaf02jack/page/n219
- **nrs2 p. 278**, the Orion's log: https://archive.org/details/logsofgreatseaf02jack/page/n295
- **perrin Plate XIII**, the numeral flags 1790–1810: https://archive.org/details/britishflagsthei00perruoft/page/n212
- **desbriere-annexes p. 168**, the Héros: https://archive.org/details/la-campagne-maritime-de-1805/page/n441
- **desbriere-annexes p. 214**, Bazin's report: https://archive.org/details/la-campagne-maritime-de-1805/page/n493
