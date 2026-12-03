# Scene 4 research: the drafts, read together

Session 84 (1 December 2026), A1 part 1, branch `scene4-a1`. Status of this README: **written before the check; kept as it was.** **Since session 85 (3 December 2026, A1 part 2) every draft and evidence file has its independent check beside it (`<key>.check.md`), and every disagreement listed below is ruled in `rulings.md`, which with the section "Scene 4: England expects" in `docs/history-notes.md` is the word.** Where this README and `rulings.md` differ, `rulings.md` holds.

## 1. What this folder is

- Scene 4's research ("England expects", `docs/scene-04-brief.md`, `<history>`), made in A1 part 1 by four groups of helpers working at once, one group per set of topics in the brief: (a) the times and the signals; (b) the positions and headings from 12.00 to the break; (c) the Victory at noon, her damage and the quarterdeck; (d) the other ships, the smoke and the light, and the words for the captions. Each group made a first pass and then a completeness pass in the same session. Claims and notes added by the second pass say "(second pass)"; where the second pass disagrees with the first, the first-pass claim stays in place and is marked "disputed (second pass)".
- **Part 2 (A1 part 2) is still to come.** It checks each draft independently, one helper per draft (`*.check.md`, as scene 3's research did), writes the rulings into final notes beside the drafts, writes the new section "Scene 4: England expects" in `docs/history-notes.md` (sources, confidence, doubts), puts the liberties into `docs/decisions.md`, and merges `scene4-a1` into `main` by a true merge. This README does not rule anything. It joins the drafts into one timeline and lists where they disagree, for part 2 to rule.
- **A third pass came after the drafts**, still in part 1 and still unchecked. It gathered evidence on the disagreements in section 4 and the gaps in section 5, without ruling. Four helpers each took one cluster of items (A to D) and wrote one file: `evidence-hour.draft.md`, `evidence-victory-fire.draft.md`, `evidence-ships-flags.draft.md` and `evidence-sea-fire-deck.draft.md`. They re-read the drafts' sources, read new ones, and say for each item where the evidence now leans, with a confidence. Part 2 checks them with the drafts. Section 2 lists them. Lines marked "Third pass" in sections 3 to 6 carry what they found.
- **The base is scene 3's checked research**, not redone: `history-notes.md`, "Scene 3: the fleets and the plan"; the final notes in `docs/research/scene-03/` (`signals.md`, `continuity.md`, `positions-*.md`, `look-*.md`, `weather-light.md`, `memorandum.md`); `docs/research/victory-hull.md`, `victory-rig.md`, `dawn-setting.md`; `backlog.md`, "Approach scene". Where a draft disputes one of scene 3's rulings, it says so and leaves the ruling standing (gathered in section 4b).
- **The conventions all seven drafts share:**
  - **Fleet time** is scene 3's story clock, on which the first allied gun at the Royal Sovereign falls at about 12.05.
  - Every source's time is given first as logged, with its clock named, and then on fleet time. The Victory's noon entries are moved by **+25 to +35 minutes**.
  - Bearings are true unless marked "by compass" (true = compass − 21°).
  - Distances are in nautical miles, with a cable taken as 0.1 nm.
  - Confidence uses the history notes' scale: high, medium, low.
- **The sources.** The period texts were read first-hand as archive.org OCR. They were downloaded into the session's scratchpad, outside the repository, as untrusted data, and nothing was copied in. Their index, with each archive.org identifier and how to fetch a text again, is `.claude/s84/sources-INDEX.md`. That file is local and git-ignored. The scratchpad is a temporary folder and may be gone by part 2. The index says how to fetch any text again. Page numbers are printed pages, taken from the OCR's running heads. Each draft says where a page number was inferred. Some modern works were seen only as Google Books search snippets, without pages: Goodwin's books, Jang 2022, *Mariner's Mirror* 1921, Bugler 1966 and Jane's 2005. The drafts say so each time.
- **The computations.** Group (b)'s scripts and their saved outputs are in `.claude/s84/positions/`, local and git-ignored: `frame1140.ts`, `beats.ts`, `swing.mjs` and `drift-check.mjs`. They read scene 3's own code without changing it. The commands to run them are in the "Conventions" of `positions.draft.md`, and the second pass reran them and got the same output. Group (d)'s sun and pixel-size scripts lived only in the session's scratchpad. The sun can be recomputed with scene 3's method A (`weather-light.md` C2).
- **The claim numbers.** Each file has its own prefix:
  - T: times and signals.
  - P: positions. The positions file also numbers its doubts D1–D18.
  - V: the Victory.
  - Q: the quarterdeck.
  - O: the other ships.
  - S: the smoke and the light.
  - W: the words.
  - EA, EB, EC, ED: the third pass's four evidence files, clusters A to D.

  Second-pass claims took the next free numbers but sit beside the claims they extend, so the numbers in each file are not in order. The evidence files did the same with their late items (such as EA29, EA30 and EB15a).

## 2. The files

Every draft has the same sections: "For the scene" (by beat, with an avoid list), "Findings" (the numbered claims), "For other groups", "Doubts and liberties to rule", "Not found or not yet researched", and "Sources".

- **`times-signals.draft.md`**: group (a), prefix T, 39 claims (T1–T39; T33–T39 from the second pass).
  - **What it covers:** the clocks at noon. The Victory's +25 to +35 is confirmed, and T33 shows that the 1913 committee's "+20" is measured on a scale of its own. It also gives the allied clocks, corrected ship by ship, and intervals measured on one clock, so that no offset enters (T34).
  - "England expects": its time, its twelve hoists, how it was hoisted, Pasco's account and the fleet's answer.
  - No. 63, No. 16 and No. 269. Nelson's pendant board gives the colours of the Téméraire's and the Victory's pendants (T36).
  - Villeneuve's signal to open fire, and the allied colours.
  - The first gun, the Royal Sovereign's breaking of the line and her two broadsides, and the Belleisle behind her.
  - The ranging shots at the Victory, who fired on her, and her first gun and its side.
  - The Victory's break astern of the Bucentaure.
  - What `fx/Hoists.ts` lacks for these signals (T31, T32, T38).
  - **What it could not find:**
    - When No. 16 was shot away.
    - How long "England expects" and each hoist stayed up. The Euryalus's two times bound the whole message at about 4 to 15 minutes.
    - Which half of the telegraph flag was red.
    - The size of the signal flags.
    - The flags of the French signal to open fire.
    - The Polyphemus log entry that James quotes for the accidental gun.
    - The Monarca's report.
    - The original pendant board at Greenwich, and the 1913 Blue Book (Cd. 7120) with its appendices.
- **`positions.draft.md`**: group (b), prefix P, 33 claims (P1–P33; P20–P33 from the second pass) and 18 doubts (D1–D18; D11–D18 from the second pass).
  - **What it covers:** the site's own 11.40 frame, read from scene 3's code to the decimal (P1), and the join's rules from 11.40 to 12.00 (P2).
  - The Victory's track after noon. This covers the move to port, disputed (P4, P25, P26, P31, P33); the turn to starboard, either reading C (an early bear-up, P5 and P6) or reading A′ (one late swing, P22); the drift of the allied centre (P32); and her speed (P7).
  - The weather column: the Téméraire, and the British Neptune astern of the Victory (P9, P23, P29).
  - The allied centre closing up, the French Neptune and the Redoutable, and the Trinidad (P10, P11, P12, P20, P21).
  - The Royal Sovereign's run and the Belleisle (P13, P14, P15, P28, P30).
  - Each beat's distances and bearings from the Victory (P16), the sun (P17) and the swell (P18).
  - What a camera by her starboard side holds, beat by beat and in the end frame (P19, P27).
  - **What it could not find:**
    - The committee's appendices: the Victory's and the Orion's logs and Tizard's report on the track. Tizard's copy is at Greenwich, TIZ/61/2, and is not digitised.
    - Prigny's sketches 1 and 3 in Desbrière's plates.
    - Any figure for the allied centre's speed after noon.
    - Any source that gives the Victory's heading at the break in degrees.
    - The key plan to Fittler's engraving after Pocock.
    - The Royal Sovereign's own log, lost since 1805.
- **`victory.draft.md`**: group (c), prefix V, 35 claims (V1–V35; V28–V35 from the second pass).
  - **What it covers:** her sails at noon. She had studding sails on both sides, on the foremast only, and then only on the starboard side after the feint (V1–V5, V30, V33). This corrects `victory-rig.md`: the starboard lower studding sail was set in the morning, not about 11.30 (V2).
  - Her ports, hammocks, boats and anchors (V6, V8–V10, V35).
  - Her flags and the places of the signals (V11, V12).
  - Who could be seen on deck from outside (V13–V15, V32).
  - Her damage in order: the ranging shots, the hole in the main topgallant sail, the riddled sails, the studding-sail booms, the mizzen topmast, the wheel or the tiller ropes, the launch, and the accidental gun (V16–V24, V27–V29, V31).
  - Her killed and wounded before she fired (V25).
  - What an open port would show (V26, V34).
  - **What it could not find:**
    - Goodwin's 2013 paint article, which is paywalled; his books were seen only as snippets.
    - A second source for studding sails on the foremast only. Rivers's manuscripts at Greenwich are not online.
    - When her ports were opened, beyond one letter.
    - Where the mizzen topmast fell, in writing. Only Turner's painting shows it.
    - Whether the towed boats survived.
    - Clock times for the main topgallant hole, the booms and the wheel.
    - Whether staysails and headsails were set at noon.
    - Rotely's letters of 1805.
    - Pocock's pictures at a resolution that shows her rig.
- **`quarterdeck.draft.md`**: group (c), prefix Q, 23 claims (Q1–Q23; Q19–Q23 from the second pass).
  - **What it covers:** the deck's layout. There was a clear walk between the wheel and the ladderway, and the skylight had been removed (Q1). It also covers the wheel (Q2), the guns (Q3, with the poop guns disputed), the nettings, the fore-brace bitts and the poop (Q4–Q8). Turner's December 1805 drawing of the quarterdeck was seen first-hand (Q19, Q20).
  - Who was there (Q9–Q13).
  - The splinter at Hardy's buckle (Q14).
  - Nelson's and Hardy's dress (Q15, Q16, Q23).
  - How the wheel was worked (Q21), and the master's own story of the tiller ropes (Q22).
  - The order of events on the deck, with fleet-time estimates (Q17).
  - What can be shown without blood (Q18).
  - **What it could not find:**
    - The capstan and the companion on the 1805 quarterdeck.
    - The wheel's paint.
    - Hardy's coat.
    - Nelson's particular hat of the day; the type was found.
    - The names of the helmsmen.
    - When Pasco was wounded.
    - Rotely's letters.
- **`others.draft.md`**: group (d), prefix O, 25 claims (O1–O25; O19–O25 from the second pass).
  - **What it covers:** the Royal Sovereign at noon: her sails, her studding sails on both sides, her break of the line, and her blue flag at the fore (O1–O5, O19).
  - The Téméraire (O6, O7).
  - The Santa Ana, the Fougueux and the allied centre (O8–O11).
  - The allied colours, and Villeneuve's, Álava's and Cisneros's flags (O12–O15, O25).
  - The British colours (O16, O20).
  - Flags shot away, and the Bucentaure's slack ensign (O17, O21, O22).
  - What paint and flags show at the painting's distances (O18).
  - **What it could not find:**
    - The paint of the Fougueux, the Héros and the French Neptune.
    - The Royal Sovereign's and the Téméraire's paint, figurehead and stern for 1805.
    - The mast of Villeneuve's noon flag.
    - The Spanish flag rules of 1793.
    - Any allied ensign shot away in the centre before the break.
    - The size of the British ensigns.
- **`smoke-light.draft.md`**: group (d), prefix S, 23 claims (S1–S22 and S6a; S16–S22 from the second pass).
  - **What it covers:** the sun, computed for the whole hour (S1).
  - Which sides are lit (S2).
  - Where the glitter lies under a sun 43° high (S3).
  - The weather, the wind, the swell and the sea's colour (S4–S6a).
  - Black-powder smoke: single guns, how fast it built up, its colour, its height and its drift (S7–S11, S16–S18, S20, S22).
  - The Victory's one accidental gun (S12).
  - The flash and the splash (S13, S14, S21).
  - The allied flags in the light air (S19).
  - The period paintings' museum pages (S15).
  - **What it could not find:**
    - Any period description of a gun's flash in daylight at a distance.
    - The height or form of a splash.
    - The smoke's height.
    - A period word for the colour of the smoke seen far off in sunlight.
    - The swell's height and period.
    - The sea's colour that day.
    - Anything on smoke or light in the paintings' museum entries.
    - Douglas's first edition; the 1829 edition was read.
- **`words.draft.md`**: group (d), prefix W, 14 claims (W1–W14; W11–W14 from the second pass).
  - **What it covers:** "England expects" as the flags spelt it, with "that" (W1, W2, W13).
  - Nelson's first word, "confides", by Pasco (W3).
  - Collingwood's displeasure at the signal (W4).
  - Nelson's remark on the Royal Sovereign and Collingwood's on Nelson. It traces their forms from 1806 to 1809 and 1828 and proposes the captions (W5, W6, W11, W14).
  - "Collingwood is doing well" (W7).
  - Nelson's words on the quarterdeck and to Blackwood (W8).
  - The signals' words (W9).
  - Villeneuve's order (W10).
  - Cheering in the Bellerophon (W12).
  - **What it could not find:**
    - Any named witness for either remark at the breaking of the line.
    - The 1805 newspaper behind the 1806 form.
    - The Victory's own log entry for "England expects"; the table columns are unreadable in the OCR.
    - Collingwood's displeasure as a quotation; it survives only as reported speech.
    - The 1836 text of *Nautical Economy*.

The third pass's four evidence files have a shape of their own: "Summary", "Items" (by README item, not by beat), "Not found" and "Sources". Each says where its evidence leans and how firmly. None of them rules.

- **`evidence-hour.draft.md`**: cluster A, prefix EA, 30 items (EA1–EA30; EA29 and EA30 were added last, out of order).
  - **What it covers:** 4a items 1 (the break), 2 (the Victory's offset), 3 (the allied fire on her), 4 (the allied clocks, with 4b) and 13 (the Royal Sovereign's minute).
  - A table of 45 records read again, about 35 of which time two or more of the hour's events on one clock, and the intervals they give (EA1, EA2).
  - Atkinson's own rough log, as Sotheby's described it in 1919: its battle account was written the day after (EA3, EA4, EA6). Beatty's minutes are the log's own minutes (EA5).
  - The 1913 committee's scale and appendix pages, from the RUSI reprint (EA11–EA13, EA27, EA28).
  - Speed and distance as a check on the minutes (EA23, EA24), and where the brief's 12.40 comes from (EA30).
  - The Polyphemus entry that James quotes, found in Nicolas VII (EA25, EA26).
  - **What it could not find:**
    - The Blue Book (Cd. 7120) itself, with Appendix I and Tizard's report. Only catalogue records, the RUSI reprint and a 2008 facsimile for sale were found. HathiTrust refused (403), and so did Google Books (429).
    - James's source for "About 20 m. past 12". His first edition (1822–24) was not read, and the Polyphemus captain's log is not online.
    - The Royal Sovereign's own speed at the finish. Her log is lost, and Corbett's 3 kn is his inference.
    - Atkinson's rough log after its sale in 1919, and the Victory's fair-copy log (ADM 52), which is not digitised.
    - The name of a second Spanish rear ship that times her fire at noon, and the Monarca's report.
- **`evidence-victory-fire.draft.md`**: cluster B, prefix EB, 36 items (EB1–EB32, with EB15a, EB15b, EB16a and EB25a).
  - **What it covers:** 4a items 5 (who fired first at her), 6 (her own fire and her ports), 7 (the mizzen topmast), 14 (No. 16's beat), 16 (the move to port) and 17 (No. 16's flags), and the Victory's items in section 5.
  - New witnesses: the Héros's own journal (EB1, EB13, EB25), Troude of 1867 (EB5), Lieutenant Barclay of the Britannia (EB9), the Defiance's log (EB19), the Orion's own master's log (EB22) and a visitor's letter of December 1805 on her wheel (EB31).
  - The 1913 committee's readings, from the RUSI reprint (EB6, EB14, EB23).
  - **What it could not find:**
    - When No. 16 was shot away. No log records it, and Magendie's report was not re-read.
    - Her heading at the break in degrees.
    - When her ports were opened, beyond the Euryalus letter.
    - Clock times for the main topgallant hole, the booms and the wheel.
    - Where the mizzen topmast fell, in writing.
    - Her staysails and headsails at noon.
    - A second source for studding sails on the foremast only.
    - Whether the towed boats survived. Her log for 22–31 October and the boatswain's and carpenter's accounts were not searched.
    - Not reached: Marshall's *Royal Naval Biography*, Rotely's account as printed, Rivers's notes, Atkinson's own words, and Prigny and Contamine on her ports.
- **`evidence-ships-flags.draft.md`**: cluster C, prefix EC, 39 items (EC1–EC37, with EC3a, EC17a and EC24a; there is no EC36).
  - **What it covers:** 4a items 8 (the Fougueux at the gap), 9 and 10 (the Téméraire's studding sails and place), 11 (the open-fire signal), 12 (the first gun's distance) and 15 (Villeneuve's flag). Also 4b's open-fire signal, pendant colours and Villeneuve's flag.
  - From section 5: the flags of the French open-fire signal, the red half of Popham's telegraph flag, the size of signal flags, the other ships' paint and figureheads, and Álava's flag under the Spanish rules.
  - New: Bazin's own two reports (EC1), Harvey's letter of 23 October (EC10), the Thémis's signal list on the page image (EC16), the chaplain Alexander Scott's unpublished letter (EC24), and the Spanish *Real Ordenanza naval* of 1802 (EC35).
  - **What it could not find:**
    - The French numeral flags of 1805, and how article 242 was hoisted.
    - Which half of Popham's telegraph flag was red.
    - The size of a first rate's signal flags.
    - The first volume of the 1793 Ordenanzas. It is now only a cross-check, since the 1802 ordinance answers the question.
    - A Spanish witness naming the Santa Ana's flag mast, and a Bucentaure officer naming the mast of the noon flag.
    - The Victory's distance from the Fougueux at the first gun, in any log.
    - The paint of the Fougueux, the Héros and the French Neptune, and the Royal Sovereign's and the Téméraire's paint and figureheads for 1805.
    - The Téméraire's officers' letters other than Harvey's, and the FIAV paper on the Spanish flag chart, a scan with no text.
- **`evidence-sea-fire-deck.draft.md`**: cluster D, prefix ED, 40 items (ED1–ED40).
  - **What it covers:** section 5's gaps that no 4a item holds. These are a gun's flash in daylight (ED1–ED5), a shot's splash and ricochet (ED6–ED9, ED34, ED40), the smoke's height and spread (ED10–ED16, ED35–ED37), a word for the colour of distant smoke (ED17), the swell and the sea's colour (ED18–ED22), the quarterdeck (ED23–ED26, ED31, ED32, ED39), the witnesses to the two remarks (ED27–ED30, ED38) and Goodwin (ED33).
  - Some items come from other actions (Copenhagen, the Nile, Acre, the Spartan in 1807), and each is labelled so.
  - **What it could not find:**
    - A period description of a single gun's flash in daylight, seen from a mile or more.
    - A splash's height in feet, or its shape.
    - A colour word for distant smoke in sunlight.
    - The swell's height and period. Wheeler's English papers and the CLIWOC entries were not read.
    - The sea's colour that day.
    - The quarterdeck's companion, the wheel's colour in 1805, Nelson's particular hat beyond Q15, and a named helmsman.
    - Goodwin first-hand (ED33).
    - An 1805 newspaper print of either remark. The British Newspaper Archive and the Burney collection were not reachable.

## 3. One timeline, on fleet time

The drafts are joined here as they stand. Where two drafts give different minutes, both are shown and the line points to section 4. The confidence on each line is the draft's own. The minutes inside a range are not yet ruled. Where the third pass changes a line's range or confidence, the line ends with "(third pass: ...)", giving its lean and its evidence numbers; a lean is not a ruling.

- **11.30–11.45:** Villeneuve's signal to open fire when in range goes up at the Bucentaure, so it already flies in the first frame (T15, medium). Other drafts and scene 3 give noon (4a.11). (third pass: more early records; a first making about 11.05–11.45, with noon as a repeat; medium; EC14–EC17a)
- **from about 11.30 by Cisneros's clock:** the Santísima Trinidad backs her topsails and closes on the Bucentaure's bow (P21, high for the closing). T26 puts the same clock time at about 12.05 (4a.4). (third pass: Escaño's entry is a second Spanish clock running with the Victory's, which puts Cisneros's 11.30 at about 11.55–12.05; medium for the spread, low for the minute; EA19)
- **11.40:** scene 3's last frame is scene 4's first, to the decimal (P1, P2, high):
  - The Victory is at 36°10.10′ N 6°15.05′ W, with her hull on 064.7° and her track on 080° at 1.58 kn.
  - The Bucentaure is 1.64 nm off at 084°.
  - The Royal Sovereign is 0.87 nm off at 175°.
  - The Téméraire is 0.12 nm right astern, and the Neptune 0.20 nm.
  - The join's rules then run unchanged to 12.00.
- **11.40:** the Victory is under all sail (V1–V3):
  - Her studding sails are set on both sides (high), on the foremast only (medium).
  - Her ports are shut (V6, low-medium).
  - Her hammocks are at their usual height under white cloths (V8, medium-high for the height, medium for the cloths).
  - The sea boats hang in quarter davits (V9, V35).
  - Her flags are as in scene 3's last frame, plus a second jack on the fore topmast stay (V11, medium).
- **11.40:** the British colours are already up (scene 3's licence). No allied colours are up yet (T16, O16, medium).
- **11.40:** the Royal Sovereign is far off to the south-east under a crowd of sail, with royals and studding sails on both sides and Collingwood's blue flag at the fore (O2, O3, O19, O5; medium, high for the flag).
- **11.40 to the end:** the sun stands 42°–43° up and moves from azimuth 173° to 193°–195°. Shadows are short and fall to the north. The Victory's starboard side is lit, and the allied sides facing her are in shade (S1, S2, P17; high, computed).
- **11.40–11.50, centre 11.45:** "England expects". Popham's telegraph flag goes up first and stays up. Then come twelve hoists, one after another: 253, 269, 863, 261, 471, 958, 220 (the second 2 is the substitute), 370, 4, 21, 19, 24 (T5–T7; high for the numbers, medium for the minutes).
  - The caption: "England expects that every man will do his duty", with "that" (W1, high).
  - The masthead is the mizzen topgallant, on James alone (T7, V12, low).
- **about 11.45–12.00:** the whole message takes about 4 to 15 minutes (T7, medium-low). The Bucentaure closes from 1.64 to 1.41 nm (P16, medium).
- **about 11.50:** the signal is answered and repeated. The ships of the line cheer: the Victory, the Britannia, the Bellerophon and the Neptune by their own people (T10, W12, medium-high). A midshipman of the repeating frigate Euryalus denied any cheering.
- **11.55–12.05:** No. 63 goes up with the preparative and the white flag, four flags in one hoist (T11, medium; its words are in W9).
- **11.55–12.05:** Nelson sends everyone not stationed on the quarterdeck or poop to their quarters. The marines are drawn up on the poop (Q9, V13, V14; medium).
- **12.00:** Tizard's frame. Every ship's distance and bearing from the Victory is in P16 (medium for the relative places, low for the distances) (third pass: the committee's frame is the Royal Sovereign's own opening of fire, not the first allied gun, and her distance in it is the weak figure; EA12, EA24):
  - the Bucentaure 1.17 nm at 078°;
  - the Héros 1.14 nm at 071°;
  - the Trinidad 1.17 nm at 074°;
  - the Royal Sovereign 0.81 nm at 173°;
  - the Santa Ana 1.36 nm at 135°;
  - the Fougueux 1.46 nm at 140°.

  Both column heads are "nearly within gunshot" (P30, medium).
- **12.00–12.15, centre 12.05:** No. 269 goes up to the Téméraire (T13, medium) (third pass: the Conqueror logs it at about 12.00 fleet, and Harvey has the station taken about 15 minutes before the enemy opened on the Victory; EC10, EC11):
  - First her pendants, yellow over yellow, with 2-6-9.
  - Once she has answered, the Victory's pendants, yellow over red (T36, medium-high for the colours) (third pass: confirmed by eye on the museum's coloured prints of the pendant board; EC29).
  - She takes station within a ship's length astern.
- **12.00–12.05:** one or two single guns are fired at or from the lee column's head before any broadside: a ranging shot falling short, or a few of the Royal Sovereign's guns (T37, S7; medium that single guns came first, low for whose they were).
- **12.00–12.15:** the Victory's quarter boats are lowered and towed astern (V9, V35, medium).
- **12.05:** the Fougueux hoists her colours and fires her broadside at the Royal Sovereign. The Santa Ana and the Monarca fire with her (T19, medium-high). From the Victory the Fougueux is about 1.4 nm off on her starboard bow (P16), or about 2 nm (S, after James) (4a.12). (third pass: James's two miles measures the Royal Sovereign, not the Fougueux; no independent figure, low; EC18–EC20)
- **12.05:** at the gap, the Fougueux has just set her foresail, and the Santa Ana lies with her main and mizzen topsails aback (T21, high). O9 has the Fougueux backing her main topsail instead (4a.8). (third pass: Bazin's own reports say she filled it; leans to T21, high; EC1–EC5)
- **12.05–12.25:** the allied ensigns, pendants and admirals' flags go up along the line with the fire, the rear and the centre first (T16, medium; O12, medium-high).
  - The Bucentaure hoists her ensign and command flag at noon by her own officers (O13).
  - The Victory's people saw no French admiral's flag all day (O14, O25). So the masthead is either the fore or bare (4a.15). (third pass: leans to the fore if shown, medium-low; EC21–EC26)
  - The Trinidad's flag flies at the mizzen (O15). (third pass: the Spanish ordinance of 1802 puts a jefe de escuadra's flag at the mizzen, and a teniente general's, Álava's in the Santa Ana, at the fore; medium-high for the rule; EC35, EC37)
- **12.05–12.15:** No. 16 (1 over 6) goes up at the main topgallant masthead and stays (T12, medium). The words draft puts it in beat 1 (4a.14). When it was shot away was not found.
- **12.05–12.20:** possibly a move to port of at most about 10° for 10–15 minutes, or none at all (P4, D1; low-medium). During it the larboard studding sails are taken in and the starboard ones kept set (V33, medium) (4a.16). (third pass: leans to a small move to port, or a course held toward the van, rather than none; medium-low, with no degrees or minutes; EB22–EB25a)
- **12.05–12.20:** as the Royal Sovereign presses on alone, Nelson says "See how that noble fellow Collingwood carries his ship into action!" and Collingwood says "What would Nelson give to be here!" (W5, W6, W11, W14; medium for the remarks, medium-low for the words). Nelson also says "Collingwood is doing well" (W7; Q17 puts it at 12.05–12.15).
- **12.07–12.10:** the Royal Sovereign returns some fire (T20, medium-low).
- **about 12.10:** the Belleisle is about two cables astern of the Royal Sovereign (T23, P28, medium).
- **12.15–12.20 (T21), or about 12.20 within 12.12–12.25 (P13):** the Royal Sovereign goes through the line (medium-high for the act, medium for the minute) (third pass: leans to 12.15–12.20, medium; EA21–EA24):
  - She drops her studding sails and passes under the Santa Ana's stern.
  - She rakes the Santa Ana with a double-shotted larboard broadside and fires her starboard broadside at the Fougueux.
  - She then ranges up on the Santa Ana's lee side (T21, T22, O3, O4).
  - From the Victory she is 1.1–1.2 nm off at about 155°–159°, abeam to starboard (P14, medium-low).
  - The smoke rolls over the gap, with the masts and Collingwood's flag above it (S8, S10, O4, medium) (third pass: more witnesses to the masts and his flag above the smoke; medium-high for the order of height; ED10–ED13).
- **about 12.20:** the French Neptune bears up to fire at the Royal Sovereign and drops to leeward. Only then does the Redoutable close up to the Bucentaure's taffrail (P20, high for the order, low for the minutes; T26).
- **12.15–12.25, centre 12.20:** the first ranging shot at the Victory, the Bucentaure's by James (T25, medium; V16, V17, medium-high; S14):
  - It falls short.
  - The next falls alongside, with her about 1¼ miles off.
  - The next goes over.
  - Then one goes through her main topgallant sail, the first hit.

  P has the centre opening on her earlier (4a.3). (third pass: leans to the first shots about 12.15–12.20, medium, EA9, EA16–EA18; the Bucentaure as the first to fire is still James's alone, and the evidence leans to the van and the head of the centre, medium-low, EB1–EB7)
- **with the first shots over her:** Blackwood and the frigate captains leave the poop. Nelson says "God bless you, Blackwood, I shall never speak to you again" (Q10, W8, medium).
- **12.20–12.30 by her log as NRS prints it, or as late as 12.45 by Nicolas's printing:** the Téméraire cuts away her studding sails and hauls to the wind (O6, V30) (4a.9). (third pass: both printings say larboard, and the entry's order favours a quarter past noon; leans to O6, about 12.20–12.30, medium-high; EC6–EC9)
- **12.25–12.35:** the Belleisle goes through the line, 8 to 20 minutes after the Royal Sovereign (T23, medium; P28 has 8 minutes by her journal).
- **about 12.25:** seven or eight ships fire broadsides at the Victory, aimed high (T26, V18, medium).
  - The frigate Hortense logs the Bucentaure's own first fire at 12.30 (T34).
  - The Trinidad holds her fire until about 12.35 (T26, medium; 4a.4) (third pass: Escaño's clock supports T26's correction of Cisneros's noon to about 12.25–12.35; EA19).
- **12.20–12.55:** the allied van and the head of the weather column exchange fire at long range, on the Victory's larboard side (T39; medium for the exchange, low for her own part in it) (third pass: her own fire leans to a short spell between the turn to starboard and the break, rather than a long larboard exchange; low-medium; EB8–EB15b).
- **about 12.25:** by reading C she bears up about 15° to starboard, to about 080°. By reading A′ there is no early bear-up: she runs straight to one swing at musket-shot (P5, P6, P22, D11; low-medium; part 2 to choose).
- **12.20–12.40, minutes a liberty:** on the quarterdeck, in this order (Q12, Q14, Q17, V21, V23, W8; high for the order):
  - Scott is killed beside Hardy.
  - A double-headed shot kills eight marines on the poop, and Adair disperses the rest.
  - A shot through the hammocks strikes the fore-brace bitts, and a splinter tears off Hardy's shoe buckle.
  - Nelson: "This is too warm work, Hardy, to last long."
- **12.20–12.45:** her sails are riddled, the foremast's worst, and 80–100 yards of her foresail are stripped (V18, medium). Every foremast studding-sail boom is shot off at the yardarm, on both sides (V20, high). The order of these losses among themselves is a liberty.
- **12.25–12.40:** her first gun is a starboard bow gun going off by accident (T28, V24, S12, medium). T28 and T39 add her larboard guns firing at the van after it (medium). V6 and V24 have no other gun and her port lids shut (4a.6). (third pass: the Polyphemus entry is found, with a few of her foremost starboard guns, then the mizzen, then her heavy fire; "by accident" is James's and Beatty's reading, not the log's, medium; EA25, EA26, EB16a)
- **about 12.30:** the allied centre is about 0.4 nm off. From an abeam camera, other ships come into the frame only from now on (P16, P19).
- **12.30–12.40 (V19, Q17), or 12.45–12.55 (T29), or 12.45–1.05 (V28):** her mizzen topmast is shot away about two-thirds up, about 500 yards from the Bucentaure's larboard beam. The topsail and its yard fall onto the mizzen top, as Turner painted it (V31, low-medium). Medium for the order, low for the minute (4a.7). (third pass: leans to the last minutes before the break, as V28 has it; EB16–EB18)
- **just after the mizzen topmast, by James:** the wheel is knocked to pieces and she is steered from the gunroom (V22, Q22, T29; a licence, low-medium) (third pass: a visitor in December 1805 has four spokes carried away and none of the men steering hurt, against "knocked to pieces"; medium-low; EB31). Beatty and the master Atkinson have the tiller ropes cut later, after she had engaged.
- **by the break:** she has about 20 killed and 30 wounded (V25, medium, from Beatty alone).
- **the last minutes:** Hardy says they cannot pass through without running on board a ship. Nelson: "take your choice" (W8, Q17, medium).
- **the last minutes:** the Téméraire sheers out onto her starboard quarter, 0.05–0.1 nm off. The British Neptune is 0.2–0.4 nm astern (P9, P23, P29; medium for the Téméraire, low-medium for the Neptune) (third pass: Harvey's letter and her log lean to P29, right astern until the end; medium-high; EC10–EC13).
- **12.40–12.45 (P7, P16), or 12.45–1.00, provisionally 12.55 (T30, T34):** the break (4a.1). Medium for the order of things, low for the degrees and the minutes (P5, P21, P22, P27, D16). (third pass: the intervals still lean to 12.45–1.00, but Beatty's minutes are the log's own, and the speed evidence is split; medium-low; EA1–EA10, EA23, EA24, EA30)
  - At half pistol-shot she swings hard to starboard, by 25°–45° to about 090°–110°, and her bow comes under the Bucentaure's stern.
  - The Redoutable's bowsprit is at the Bucentaure's taffrail, 0.04–0.06 nm off the Victory's starboard bow.
  - The Trinidad lies just ahead of the Bucentaure, overlapping her and sagging to leeward.
- **at the break** (the last held frame):
  - She still has her way on (V29, medium-high).
  - The Bucentaure's ensign hangs slack at her peak (O21, S19, medium).
  - No. 16 still flies (T12; when it was shot away was not found).
  - Her port lids go up and her guns run out (V6, V34; low-medium, a licence).

## 4. Where the drafts disagree

### 4a. Between the drafts (for part 2 to rule)

1. **The Victory's break, the end of the scene.**
   - T30 and T34 give 12.45–1.00, provisionally 12.55. They are medium-high that it is later than 12.40. The intervals are measured on one clock each: from the first allied gun, her log and Beatty give 50 minutes, Prigny about 45, the Héros and Dumanoir about 55, and James 60.
   - P7, P16 and P's second-pass note give about 12.40–12.45, within 12.40–12.55. Contamine and the Euryalus letter put her about 20 minutes after the Royal Sovereign's 12.20, and the geometry fits 12.40–12.50 at 1.5–2.0 kn.
   - V (beat 6) and Q17 work to the brief's 12.40.
   - The ruling sets the date line's last hour, the minutes of beat 4, and items 7 and 3. The owner's decision for the scene says "about 12.40 (the research fixes the minutes)".
   - **Third pass:** EA1–EA10, EA23, EA24, EA30. The detailed records' intervals lean to a break 40–55 minutes after the first gun, as T34 has it (medium). But Beatty copies the log's minutes, so "the log and Beatty" are one witness (EA5). The speed evidence is split: 1.3–1.8 kn over Tizard's 1.17 nm fits 40–55 minutes, while the logs' 2½–3 kn give 25–35 (EA23, EA24). The brief's 12.40 goes back to Fraser's unsourced timetable of 1906 (EA30). Where it leans: still 12.45–1.00 by the intervals, medium-low.
2. **The Victory's clock offset.**
   - T1 and T33: +25 to +35 holds. The 1913 committee's +20 is measured from a zero about 15 minutes earlier than fleet time's, so it agrees with T1.
   - P's D8 and its note on the Spartiate's entries: James's 1¼ miles at the second ranging shot, and James's reading of the Spartiate's 12.59, favour +20. That puts the first ranging shot at about 11.55–12.05 and her first fire at about 12.20–12.25.
   - T33 answers that D8 compares a committee time with positions on fleet time.
   - **Third pass:** EA3–EA8, EA11–EA15, EA29. The committee's noon is the Royal Sovereign's own opening of fire, the Victory's 11.40 plus 20 (EA12). That states what T33 only inferred. Her battle minutes were written up the day after (EA3, EA6), so her noon offset is most likely an error in those minutes, not a slow clock. James's 1¼ miles cannot be fitted to Tizard's frame by any offset (EA14). Two ships that tie their noon to a latitude sight put the first fire at or just after it (EA29, medium-low). Where it leans: +25 to +35 stands; D8's +20 is not supported. Medium.
3. **When the allied fire on the Victory began.**
   - T25, T26 and T34: the first ranging shot at 12.15–12.25, the broadsides about 12.25, and the Bucentaure's own first fire at 12.30 by the Hortense.
   - P (the second-pass note to beats 2–4, and P8's note): the allied centre opened on her from about 12.00–12.15 by the allied clocks, with the Trinidad at noon and the column within gunshot at 12.15 by Magendie. D8 gives 11.55–12.05.
   - This turns on items 2 and 4.
   - **Third pass:** EA9, EA16–EA18. Intervals on one clock run from 7 to 25 minutes after the first gun. The frigate Rhin, whose clock agrees with fleet time, has the fight begun at 12.15; the OCR had dropped her "1/4" (EA9). Where it leans: the first shots about 12.15–12.20, the broadsides about 12.25, and the Bucentaure's own guns about 12.30 by the Hortense. The early reading of 12.00–12.15 needs the allied clocks taken as logged, and only its late end has a frigate's clock behind it. Medium.
4. **How to read the allied clocks.**
   - T3 corrects each allied clock, by −20 to +20 minutes at noon. It reads Cisneros's noon as about 12.35 and his 11.30 as about 12.05 (T26).
   - P, O and S keep the French and Spanish journals as logged, by scene 3's C1. P13's own note adds that the Spanish clocks run about half an hour earlier than the French.
   - The result: the Trinidad opens fire at about 12.35 (T26) or at noon (P), and begins to close on the Bucentaure at about 12.05 (T26) or from 11.30 (P21).
   - **Third pass:** EA15, EA19, EA20. The clocks fall into three groups at noon, with a spread of 55 minutes: an early group with the Victory's, a middle group within 5–15 minutes of fleet time, and a late group. The Spanish centre and staff run with the early group; Escaño's entry is a second Spanish clock beside Cisneros's, and puts Cisneros's 11.30 at about 11.55–12.05 (EA19). The Spanish rear ships run near fleet time. Scene 3's C1 holds for the middle group and fails for the outliers (EA20). Where it leans: correct ship by ship, as T3 does. Medium for the spread, low for each minute.
5. **Who fired first at the Victory.**
   - T25 and V16 follow James: the Bucentaure's ranging shot.
   - T26's own choice: the van's ships first, at long range, then the Bucentaure and the Redoutable, with the Trinidad last.
   - P's note to P8, and the note for group (a) in `others.draft.md`, follow Magendie: the Héros first, as the most to windward.
   - Also, by the Minotaur's log, a Spanish three-decker shot away the mizzen topmast (T26, V28).
   - **Third pass:** EB1–EB7. The Héros's own journal has her replying to two three-deckers, so she was not first (EB1). Several British logs and the 1913 committee name the van, or the van and the centre together, as the first to fire on her (EB2–EB4, EB6). Troude has the Bucentaure and her neighbours open 20 minutes after the rear opened on the Royal Sovereign (EB5). Where it leans: against Magendie's "the Héros first"; otherwise to the van and the head of the centre, with no single ship firmly named. The Bucentaure's first shot is still James's alone. Medium-low.
6. **The Victory's own fire before the break, and her ports.**
   - T28 and T39: one accidental starboard bow gun first, then her larboard guns at the van, about 12.25–12.40. Medium after the second pass, from her log as Nicolas prints it, Dumanoir and Rigodit.
   - V6, V24 (and item 8 of V's beat 4) and S12: the accidental gun is the only gun she fires, and her lids stay shut until beat 6 (low-medium, from the Euryalus letter: the ports were opened after the Bucentaure's fourth broadside).
   - T's notes for group (c) also carry Robinson's memory of the great ships' ports hauled up and their guns run out. The 1913 committee read the same evidence as no reply until the turn.
   - The brief says "she does not answer".
   - **Third pass:** EB8–EB15b, EB16a, with EA25 and EA26. There is new evidence on both sides. Barclay of the Britannia has her open both sides only at the break (EB9), and the Prince and the Defiance log her first fire and the break as one moment (EB10). The Téméraire and the Conqueror log her fire 7 and 15 minutes before the break or the topmast (EB11, EB12). Her log and Beatty give 16 minutes from her first fire to falling on board (EB15b). The Polyphemus copy has a few forward starboard guns early, then the topmast, then her heavy fire (EB16a). Nothing new on the ports. Where it leans: a short spell of her own fire between the turn to starboard and the break, as the committee read it, rather than a long larboard exchange or silence to the last. Low-medium.
7. **The mizzen topmast's minute, and its place in the quarterdeck's order.**
   - V19 (first pass) and Q17 (row 8): 12.30–12.40, before the marines and the buckle, in James's order.
   - V28 (second pass): 12.45–1.05, shown in the last minutes before beat 6.
   - T29: 12.45–12.55, with the wheel just after.
   - If it falls late, James's order (the mizzen topmast, then the marines, then the buckle) pushes the marines and the buckle into the last minutes too. Beatty's order (Scott, the marines, the buckle, then the damage summed up) does not. This is tied to item 1.
   - **Third pass:** EB16–EB18, with EB16a. The five logs' words were checked. The Revenge ties the topmast to her breaking the van, the Conqueror has it "in close action", the Minotaur has it before she fired, and the Polyphemus copy puts it between a few forward guns and her heavy fire. James's order has Scott before the topmast, so a late topmast takes only the marines and the buckle with it (EB17). Fraser and Troude add nothing usable (EB18). Where it leans: the last minutes before the break, as V28 has it, with the wheel after the topmast. Medium for the order, low for the minute. Nothing new on the marines and the buckle.
8. **The Fougueux at the gap.**
   - T21 (high, from Bazin, the Rhin and the Hortense): she made sail and set her foresail. T's avoid list rules out her backing her topsail.
   - O9 (medium) keeps the Collingwood memoir's account, in which she backed her main topsail to let the Royal Sovereign through, and says both can stand as different minutes.
   - **Third pass:** EC1–EC5, EC3a. Bazin's own two reports say she filled her main topsail, set her foresail and hoisted her topgallants; Desbrière's "largué" is his word, not Bazin's (EC1, EC2). Filling means the sail had been aback before, which may be what the Royal Sovereign's people saw (EC3). The two frigates have the allied centre hove to when the fight began (EC3a). The memoir's account rests, by inference, on Lieutenant Clavell's memory (EC4). Where it leans: to T21, with the Santa Ana's topsails aback. High.
9. **The Téméraire's studding sails.**
   - O6 (high for the sails, from the NRS text of her log): set on the larboard side only and cut away at a quarter past noon by her clock, about 12.20–12.30. O's avoid list says not to draw them to starboard.
   - V30 (medium-low, from Nicolas's printing of the same log with Codrington): the larboard ones were taken in at the Victory's feint, and the starboard ones kept until cut away at 12.15 or 12.30 by her clock, about 12.20–12.45.
   - **Third pass:** EC6–EC9. Both printings of her log say "set on the larboard side", and the entry's own order favours "a quarter past noon" (EC6, EC7). V30's starboard reading rests only on a sentence in the Codrington memoir of 1873, which paraphrases the log wrongly and is not in Nicolas's volume VII (EC8). Where it leans: to O6, larboard only, cut away about 12.20–12.30. Medium-high.
10. **The Téméraire's place in beats 4–6.**
    - O (beat 4–6, medium-high): close on the Victory's starboard quarter, within a ship's length.
    - P29 (with P9's second-pass reading): right astern within a ship's length, yawing to stay there, and out onto the starboard quarter (0.05–0.1 nm) only at the line.
    - P9's first pass: up onto the starboard quarter in the last 15–20 minutes.
    - **Third pass:** EC10–EC13. Harvey's own letter of 23 October: she "almost touched the stern of the Victory" when the enemy opened on her, a station taken about 15 minutes before, by signal (EC10). The Conqueror logs No. 269 at 12.15 by her clock, about 12.00 fleet (EC11). Her own log has her put her helm a-port "to steer clear of the Victory" at the Victory's first fire (EC12). Where it leans: to P29, right astern within a ship's length, out onto the starboard quarter only at the end. Medium-high.
11. **Villeneuve's signal to open fire.**
    - T15 (medium): 11.30–11.45 in five allied records, so it flies in the first frame.
    - W10 and O13 (Magendie) give noon, as scene 3 ruled. Scene 3's C28 kept the early time as an optional licence.
    - **Third pass:** EC14–EC17a, EC27. More early records: the Fougueux at about 11, the brig Furet at 11.15, and Gravina's flagship repeating it at 11.45, about 11.42 fleet (EC14). Two flagship records keep noon (EC15). The Thémis's signal list, read on the page image, logs it at noon as article 242 (EC16, EC27). Where it leans: a first making before noon, about 11.05–11.45 fleet, so it flies in the 11.40 frame; the flagship's and the Thémis's noon would be a repeat or its enforcement. Medium.
12. **How far off the first gun is.**
    - S (beat 2): the Fougueux's puff is small at about 2 nm, after James's "the Royal Sovereign south-east about two miles".
    - P14 and P16: on Tizard's frame at 12.00 the Fougueux is 1.46 nm off and the Royal Sovereign 0.81 nm. James's two miles is kept as the other reading.
    - **Third pass:** EC18–EC20. James's two miles is the Royal Sovereign's distance from the Victory, not the Fougueux's, and has no source (EC18). The Royal Sovereign was at musket shot of the Fougueux (EC19). The Conqueror's noon entry is nearer P16's 1.46 nm. No log gives the Victory's distance from the Fougueux at the first gun (EC20). No independent figure was found. Low.
13. **The Royal Sovereign's minute through the line, and the first gun.**
    - T21: 12.15–12.20, the median of nine records, with the first gun at 12.05, fleet time's own anchor.
    - P13 and D6: about 12.20, within 12.12–12.25. Going through at 12.15 would need 3.6 kn, above the leaders' logged 2–3 kn. D6 also notes that Bazin's musket-shot at the first gun points to a first gun at about 12.10–12.15 if she broke at 12.20; that would move the anchor of fleet time itself.
    - The Belleisle is close to agreed: T23 has her 8 to 20 minutes behind, and P28 and D17 give 0.3–0.4 nm at the Royal Sovereign's break.
    - **Third pass:** EA12, EA21–EA24. Ten records time both the first gun and her passage on one clock: median 10 minutes, so about 12.15 (EA21). Corbett read the leaders as doing about 3 kn at the finish; at 3 kn P13's 0.89 nm takes 18 minutes, so about 12.18 (EA23). The committee's frame is her own opening of fire, not the first allied gun (EA12). If that moment is 12.05–12.10, the 0.89 nm must be run in 5–15 minutes, too fast at any logged speed (EA24). Where it leans: through at 12.15–12.20. The weak figure is Tizard's distance for her, not fleet time's 12.05. Medium.
14. **No. 16's beat.**
    - W (beat 1; W3, W9, by Pasco): it went up once "England expects" had been answered by a few ships in the van, so in beat 1.
    - T12 (medium, by the logs): after No. 63, about 12.05–12.15, at about the first gun, so in beat 2. T sets aside Pasco's "directly after".
    - **Third pass:** EB19–EB21. The Defiance's log, new to T12, answers No. 63 at 12.15 and the signal to engage closer at 12.33, after the Royal Sovereign broke at 12.25 by her clock (EB19). The Prince's forenoon "close action" signal is probably Collingwood's own (EB20). Fraser (1913), reading Pasco with the logs, has No. 16 "a little after twelve ... after the enemy had begun firing" (EB21). Where it leans: beat 2, after No. 63 and about the first allied fire, as T12 has it. Medium.
15. **The mast of Villeneuve's flag, in the Spartiate's log.**
    - P's note for group (d) follows Corbett's reading of the entry: "an Admiral's flag at the main".
    - O13 and O25, after scene 3's look-french C20, read the same log as a flag "at the fore". They keep the fore (medium-low) or leave the masthead bare.
    - T17: no French admiral's flag was made out from the Victory.
    - **Third pass:** EC21–EC26, EC24a. "At the fore" and "at the main" come from two different Spartiate logs, the master's in NRS and the captain's quoted by Corbett, not from two copies of one (EC21). The master's watch was 34 minutes fast, so his 12.59 is about 12.20–12.30 fleet. Philibert of the Algésiras saw Dumanoir's rear-admiral's flag at the mizzen that day, which confirms the French rule of the fore for a vice-admiral (EC22). The chaplain Scott wrote that "the Frenchman never hoisted his flag", though he was below (EC24). No Bucentaure officer names the noon flag's mast (EC23). "Pavillon de commandement" is an admiral's word, which weakens O25's reading of Magendie (EC24a). Where it leans: the fore, if a flag is shown. Medium-low. Whether it could be seen from the Victory is still in doubt.
16. **The move to port, and what rests on it.**
    - P4 and D1 (low-medium): at most about 10° for 10–15 minutes after 12.00, or none. Desbrière's run down the van at half range is rejected: the Scipion's half-range ship was the Africa (P33).
    - V33 (medium) builds the studding sails on it: starboard only, from the feint until they are shot away.
    - T39 (medium) builds the Victory's larboard fire on a long-range exchange with the van.
    - James has her studding sails set on both sides at the first shot (T25).
    - If part 2 rules no move to port, V33 and the larboard reading of T28 and T39 need another look.
    - **Third pass:** EB22–EB25a, EB32. The Orion's own master's log of 1805 records the feint, apart from Codrington's later note (EB22). The 1913 committee, citing the Victory's and the Orion's logs, says Nelson "bore a little to port, and then bore up to starboard" (EB23). Her log ends the forenoon "standing towards the Enemy's van with all sails set" (EB23), and Beatty has her "close to the Enemy's van" when she lost her studding sails (EB24). The Héros saw the two leading three-deckers slowly take the starboard tack, which bears on the swing, not the move to port (EB25). Where it leans: a small move to port, or a course held toward the van, before the bear-up, as P4 and D1 have it. Medium-low, with no degrees or minutes. That gives V33 and T39 a footing. If part 2 reads it as the 080° course held, V33's taking in of the larboard studding sails loses its trigger (EB25a).
17. **The flags of No. 16.**
    - V32's notes for group (a): Turner twice drew the striped numeral with red at the top.
    - T12 and scene 3's C20: 1 over Perrin's 6, which is blue over white over red.
    - Low either way.
    - **Third pass:** EB26. Fraser (1913), with no source, describes No. 16 as red, yellow and red over a diagonal white and blue. That is not Perrin's 1 over 6, but like Turner's sketch it puts red at the top. Where it leans: nowhere new; Perrin and scene 3's C20 stay the reasoned reading. Low.

### 4b. Where a draft disputes scene 3's ruling or an earlier note

These are recorded for part 2 to weigh, not to overturn lightly.

- **The allied clocks:** T3 corrects them ship by ship, against scene 3's C1, which lets the allied journals stand as logged.
  - **Third pass:** EA15, EA19, EA20 (see 4a.4). The clocks fall into three groups, 55 minutes apart at the extremes. C1's rule holds for the middle group, within 5 minutes of fleet time, and fails for the outliers. Where it leans: correct ship by ship, as T3 does. Medium.
- **The open-fire signal:** T15 has it flying before noon, against scene 3's ruled noon.
  - **Third pass:** EC14–EC17a, EC27 (see 4a.11). Where it leans: a first making before noon, flying in the 11.40 frame, with noon as a repeat or its enforcement. Medium.
- **The pendant colours:** T36 finds them, which scene 3 had not found. It also reads scene 3's "S. pendant" (C15) as the Africa's double pendant.
  - **Third pass:** EC29. The National Maritime Museum's hand-coloured prints of Nelson's pendant board (PAI5425, PAI7950) confirm T36's colours by eye: the Victory yellow over red, the Téméraire yellow over yellow. The "S. pendant" reading was not taken up.
- **The allied line's curve:** P's D15 records Maistral: about 11.45 the van and the rear lay a little to leeward of the centre. That is against scene 3's crescent, concave to the west (positions-allied C11). It is recorded only.
  - **Third pass:** not taken up.
- **The crab:** P's D2 asks whether to keep scene 3's licensed crab of the hull after 12.00. D18 shows that with no allied drift the join's 080° track runs on unchanged.
  - **Third pass:** not taken up. EB28 gives the committee's mean course from 6.46 to noon as E by N, 079°, which bears on the track, not the crab.
- **The Royal Sovereign's courses:** O2 reads her "under her courses" at 11 as a short pause before 11.40, where scene 3 (R9) read all sail.
  - **Third pass:** not taken up.
- **The Victory's studding sails:** V2 corrects `victory-rig.md` (the starboard lower studding sail was set in the morning) and replaces the brief's larboard-only with both sides.
  - **Third pass:** EB25a, EB32. James has her "with studding-sails set on both sides" at the first shot, and alone says she had no main booms rigged out. Beatty's "on both sides" names no mast and needs booms on both sides, not sails. Nothing found against V2's both sides; no second source for the foremast only.
- **Villeneuve's flag:** O25 adds the *Gibraltar Chronicle* of 2 November 1805, which weakens scene 3's choice of the fore (C20).
  - **Third pass:** EC21–EC26, EC24a (see 4a.15). The fore and the main come from two Spartiate logs, and the French rule puts a vice-admiral's flag at the fore. Where it leans: the fore, if a flag is shown, which is scene 3's choice. Medium-low.

## 5. What the brief asked that no draft answers

The drafts' list stands as it was. Under each item, a "Third pass" line says what the evidence files found: "answered" or "answered in part" with their numbers, or "still not found" with what they searched. Their leans are not rulings.

- **The signals:**
  - How long No. 63, "England expects" and each hoist stayed up. There is only a bound of about 4 to 15 minutes for the whole message (T7, T11).
    - **Third pass, answered in part (EC28):** Popham's own text of 1803 gives the rule, not the minutes: signals are kept up until the ships have repeated them in turn and they reach the commander-in-chief.
  - When No. 16 was shot away (T12). Turner's key is only a lead, and it points to after the scene.
    - **Third pass, still not found (EB21, EB27, EB31):** no log records it. Lucas has her main topgallant mast down within ten minutes of the Redoutable's first gun. But her own log has her strike her topgallant masts that evening, so the mast probably stood and the flags or halyards went. Wharton (1884) has No. 16 flying "until the mast was shot away", with no time. Magendie's report was not re-read.
  - Which half of the telegraph flag was red.
    - **Third pass, still not settled (EC28, EC29):** Popham's text of 1803 says only "a diagonal red and white flag". Modern drawings disagree, though red over white is the commoner. No coloured original of 1805 was seen. Low. Leads: a coloured copy of Popham's 1812 or 1816 edition, and the flag charts of Laurie and Whittle or Steel, 1794–1815.
  - The size of the flags.
    - **Third pass, still not found (EC30):** not in the 1808 Regulations, Steel 1794, Falconer, Smyth or Perrin. Leads: the Navy Board's establishments of flags (ADM 106 or ADM 49), Steel's other books, and Lever.
  - The flags of the French signal to open fire.
    - **Third pass, answered in part (EC16, EC27):** its number is now firm, article 242 of the "signaux généraux à la voile". The flags that made it were not found. Leads: the French signal book of the year XIII, at the Archives nationales or at Vincennes, and Gallica.
- **The Victory's track:** her heading at the break in degrees, and any figure for the allied centre's speed after noon (P32). The swing's degrees and minutes are fitted, not found.
  - **Third pass, still not found (EB25, EB28, EB32):** the only words for her course after noon are James's "steering about east" at the first shot. The committee gives her mean course from 6.46 to noon as E by N, 079°. The Héros's "starboard tack" for the two leading three-deckers gives a lower bound for the swing, by inference. For the allied centre, the two frigates have it hove to ("en panne") when the fight began (EC3a): a word, not a figure.
- **The Victory's first gun:** the Polyphemus entry that James quotes for the accidental gun, which is not in the log NRS prints.
  - **Third pass, answered (EA25, EA26, EB16a):** Nicolas VII prints a Polyphemus log at pp. 155–156 n. 7, not the master's log in NRS. It reads "about 20 before 12", where James reads "About 20 m. past 12". The Victory was fired on by the van and answered with a few of her foremost starboard guns; then her mizzen went; then she opened a heavy fire. High for the entry. Medium for the "accident" reading, which is James's and Beatty's, not the log's. Still not found: James's source for "past". His first edition was not read, and the Polyphemus captain's log is not online.
- **The port interiors:** the brief says to read Goodwin first-hand before drawing an open port. He was not read first-hand: only snippets, and Jang 2022's quotations of the 1805 carpenter's accounts (V26, V34).
  - **Third pass, still not read first-hand (ED33):** see section 6. New from the museum's pages: the conservation log has unpainted lower-deck planking, white beams and lids worked from inside by lanyards (ED31), and the launch model of 1765 has red port linings and lid faces (ED32). With V34, the evidence leans to a red lid face and lining, a whitewashed side and beams, and a black muzzle inside an open port.
- **The Victory at noon:**
  - Whether her staysails and headsails were set.
    - **Third pass, still not found:** searched Beatty, James, her log in NRS and Hardy's journal.
  - When her ports were opened, beyond one unvouched letter.
    - **Third pass, nothing new on the lids (EB15a):** the Héros and the committee imply fire, and so open lids, after the bear-up (EB13, EB14).
  - A second source for studding sails on the foremast only.
    - **Third pass, still not found (EB32):** James alone says she had no main booms rigged out. Beatty's "on both sides" names no mast.
- **The damage:**
  - Clock times for the main topgallant hole, the booms and the wheel.
    - **Third pass, still not found (EB29):** the sources tie them only to other events.
  - Where the mizzen topmast fell, in writing.
    - **Third pass, still not found:** Turner's painting stays the only source.
  - Whether the towed boats survived.
    - **Third pass, still not found (EB30):** the launch stayed on the booms and was hit there. Not searched: her log for 22–31 October, and the boatswain's and carpenter's accounts, which are not online.
  - **Third pass, new and not asked (EB31):** a visitor aboard in December 1805 wrote that a shot "carried away four spokes" from the wheel and hurt none of the men steering, and that tackles were put on the slack tiller ropes at Nelson's order. This is against James's "knocked to pieces" (V22, Q22). Medium-low.
- **The quarterdeck:**
  - The companion, which the brief names, and the capstan, in 1805.
    - **Third pass, answered in part for the capstan (ED31):** the museum's conservation log puts the drumheads of both capstans on the middle gun deck, which leans to no capstan on the quarterdeck. The companion is still not found (ED26). The "fore-bits" on the quarterdeck are named in print in 1845 (ED23).
  - The wheel's paint.
    - **Third pass, still not found for 1805 (ED32):** the launch model of 1765 has the double wheel painted red, which is her launch state only.
  - Hardy's coat.
    - **Third pass, answered (ED24):** two National Maritime Museum portraits, of 1801 and 1809, show him in a captain's undress coat of the 1795–1812 pattern: dark blue, with gold epaulettes and white breeches.
  - Nelson's particular hat of the day.
    - **Third pass, still not found beyond Q15:** Robinson remembers Collingwood that day in a "little triangular gold-laced cocked hat" (ED39), a flag officer's dress by analogy only.
  - The helmsmen's names.
    - **Third pass, still not found (ED25):** the Victory's return of killed lists one quartermaster, Thomas Johnson. The OCR's pairing of name and rating is to be checked on the page, and the return does not say where he fell.
- **The other ships' looks:** the paint of the Fougueux, the Héros and the French Neptune, and the Royal Sovereign's and the Téméraire's paint and figureheads for 1805. Scene 3's looks by analogy stand.
  - **Third pass, still not found (EC31, EC32):** nothing for the French ships. For the Royal Sovereign and the Téméraire there are only William Haines's diorama models, made before 1858: black with white bands, the Royal Sovereign's figurehead missing. That is weak evidence, and scene 3's licences stand. Leads: the museum's Admiralty draughts showing the head, and, for the Fougueux, the Musée national de la Marine's models of the French Téméraire class of 74s.
- **The flags of the allied admirals:** the mast of Villeneuve's flag is unsettled (4a.15). Álava's mast is low, because the Spanish rules of 1793 were not reached.
  - **Third pass, Álava's mast answered (EC33–EC35, EC37):** the rule in force was the *Real Ordenanza naval* of 1802, title 29. A teniente general's square flag flew at the fore, a jefe de escuadra's at the mizzen and a captain general's at the main. Álava was a teniente general and Cisneros a jefe de escuadra. It leans to the fore for Álava; medium-high for the rule. Villeneuve's mast leans to the fore if shown, medium-low (4a.15). Still not found: a Spanish witness naming the Santa Ana's flag mast, a Bucentaure officer naming the noon flag's mast, and the first volume of the 1793 Ordenanzas, now only a cross-check.
- **The smoke and the fire:**
  - A period description of a gun's flash in daylight at a distance. Only the flame's reach was found (S21).
    - **Third pass, answered in part (ED1–ED5):** Douglas (1829) has a hull in smoke seen, if at all, "by the flashes of his guns". An Intrépide officer has broadsides that "flashed incessantly", in the afternoon. The other texts are doubtful or from other actions. It leans to a short point or tongue of orange light at the muzzle, seen through or under its own smoke, with the hull behind it dim. Medium for the look as a type. Still not found: a Trafalgar witness before about 1.10, or any description from a mile or more.
  - The height and form of a splash.
    - **Third pass, answered in part (ED6–ED9, ED34, ED40):** the period words are "graze" for a shot's first strike on the water and "ricochet" for its bound. Firing to windward on a swell, as the allies did, ricochets badly, so a shot could skip now and then but never as a tactic. Splashes could be high enough to wet a deck. The only splashes placed in the scene are the Bucentaure's ranging shots (ED40). Medium for the rule, low for any size. Still not found: a height in feet, or a form.
  - The smoke's height.
    - **Third pass, answered in part (ED10–ED16, ED35–ED37):** Collingwood fired single guns on the way in "to cover his ship with smoke", and the ships behind saw his flag "above the smoke". Several witnesses have masts and flags clear above it. It leans to smoke about the hulls and up to the lower yards or the gaffs where ships are engaged at 12.00–12.30, local and not yet one bank. Medium-high for the order of height, low for the spread.
  - A period word for the colour of smoke seen far off in sunlight.
    - **Third pass, still not found (ED17):** the texts say thick, dense, cloud, wreaths and masses. The only colour word is "lurid", for a flash in smoke, in 1840.
- **The weather and the light:** the swell's height and period, and the sea's colour that day. The sea is drawn from optics (S6a).
  - **Third pass, answered in part (ED18–ED22):** every log's weather words at and after noon are set out. The British have a "great" or "heavy swell from the westward"; the French have "mer houleuse" and "grosse houle" from the west or south-west. Contamine says the swell on the beam made the allied ships roll and their shot uncertain. Wheeler (1995) has a growing westerly swell ahead of the gale of the 22nd. High for the words and the direction; no numbers. Still not found: the swell's height and period, and the sea's colour. Wheeler's English papers and the CLIWOC entries were not read.
- **The words:** no named witness for Nelson's remark on Collingwood or for Collingwood's on Nelson. Both rest on print from 1806 onwards. Collingwood's displeasure at the signal survives only as reported speech.
  - **Third pass, still no named witness (ED27–ED30, ED38):** the Collingwood memoir of 1828 names Blackwood as the hearer of Nelson's remark, and Fraser (1913) names Hardy. A remark of the same form that morning, on Sir Robert Calder, has a named chain from Hardy to Durham to Nicolas (ED28). Nicolas VII found no witness of his own. Neither remark is in the *Gentleman's Magazine* or the *European Magazine* for July to December 1805. It leans to no named witness for either, with the 1806 prints still the earliest. Collingwood's displeasure was not taken up. Not reached: the British Newspaper Archive and the Burney collection.
- **For every group:** the 1913 committee's Blue Book (Cd. 7120) with its appendices was not found online. Tizard's own copy is at Greenwich (TIZ/61/2) and is not digitised.
  - **Third pass, still not found (EA27, EA28):** the RUSI reprint's notes state the committee's scale and name the appendices' pages. Sotheby's catalogue of 1919 gives pp. 62–63 for the Victory's rough log (EA3). A facsimile reprint of 2008 is for sale, not free. HathiTrust refused (403), and so did Google Books (429). Not tried: Google Books by ISBN, the UK Parliamentary Papers (a subscription) and Wikisource.
- **Still not found, added by the third pass:**
  - The Monarca's report, and the name of a second Spanish rear ship that times her fire at noon (EA).
  - The Royal Sovereign's own speed at the finish; her log is lost (EA).
  - Atkinson's rough log after its sale in 1919, and the Victory's fair-copy log, which is not digitised (EA).
  - Marshall's *Royal Naval Biography* on Quilliam and Pasco, Rotely's account as printed, Rivers's notes, Atkinson's own words, Uriarte and Cisneros on her fire, and Prigny and Contamine on her ports (EB).
  - The Téméraire's officers' letters other than Harvey's, and the FIAV paper on the Spanish Navy's flag chart of 1854, a scan with no text (EC).

## 6. Questions for the owner

Only one question needs his word. The other open points are part 2's to rule, or are for A2's samples, where he will see frames.

1. **Goodwin for the open ports.** The brief asks for Goodwin to be read first-hand before an open port is drawn.
   - His 2013 *Mariner's Mirror* article on the Victory's paint is paywalled, and his books were seen only as snippets. A zero budget rules out buying them.
   - The third pass tried again and still could not read him (ED33):
     - Two copies of his 2004 book, *Nelson's Victory: 101 Questions and Answers*, are on archive.org, but only for lending. With a free archive.org account the book can be borrowed for an hour, at no cost, and its pages on paint, ports and the quarterdeck read. That needs a log-in, which helpers may not use. ED33 says borrowing it would answer much of the question.
     - The 2013 article's page refused the request (403), and Google Books refused too.
     - The museum's pages add red port linings and lid faces on the launch model of 1765, and unpainted lower-deck planking and white beams today (ED31, ED32). With V34 the evidence leans to a red lid face and lining, a whitewashed side and beams, and a black muzzle inside an open port. Part 2 rules it.
   - Can the owner supply the article or one of the books?
   - If not, the choice is between two ways:
     - let the last frame's open ports rest on Jang 2022's quotations of the 1805 carpenter's accounts: whitewashed gun decks, dull red lid faces, yellow ochre bulwarks (V34);
     - keep the lids shut to the end of scene 4 and leave the interiors to scene 5.

**Not questions now.** Group (b) raised two points of composition: the brief's abeam frame cannot hold the allied line and the Téméraire before about 12.30, and there is no glitter path behind the Royal Sovereign at noon (P19, D9, D10; S3 agrees). These are facts for A2's and A3's samples. The brief already lets the camera move round her, and the owner chooses on frames. The end hour is also not his question: his decision says the research fixes the minutes, and item 4a.1 is part 2's to rule.
