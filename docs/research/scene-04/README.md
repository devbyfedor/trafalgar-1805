# Scene 4 research: the drafts, read together

Session 84 (1 December 2026), A1 part 1, branch `scene4-a1`. Status: **drafts, not yet checked.** Nothing in this folder is a ruling yet.

## 1. What this folder is

- Scene 4's research ("England expects", `docs/scene-04-brief.md`, `<history>`), made in A1 part 1 by four groups of helpers working at once, one group per set of topics in the brief: (a) the times and the signals; (b) the positions and headings from 12.00 to the break; (c) the Victory at noon, her damage and the quarterdeck; (d) the other ships, the smoke and the light, and the words for the captions. Each group made a first pass and then a completeness pass in the same session. Claims and notes added by the second pass say "(second pass)"; where the second pass disagrees with the first, the first-pass claim stays in place and is marked "disputed (second pass)".
- **Part 2 (A1 part 2) is still to come.** It checks each draft independently, one helper per draft (`*.check.md`, as scene 3's research did), writes the rulings into final notes beside the drafts, writes the new section "Scene 4: England expects" in `docs/history-notes.md` (sources, confidence, doubts), puts the liberties into `docs/decisions.md`, and merges `scene4-a1` into `main` by a true merge. This README does not rule anything. It joins the drafts into one timeline and lists where they disagree, for part 2 to rule.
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

  Second-pass claims took the next free numbers but sit beside the claims they extend, so the numbers in each file are not in order.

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

## 3. One timeline, on fleet time

The drafts are joined here as they stand. Where two drafts give different minutes, both are shown and the line points to section 4. The confidence on each line is the draft's own. The minutes inside a range are not yet ruled.

- **11.30–11.45:** Villeneuve's signal to open fire when in range goes up at the Bucentaure, so it already flies in the first frame (T15, medium). Other drafts and scene 3 give noon (4a.11).
- **from about 11.30 by Cisneros's clock:** the Santísima Trinidad backs her topsails and closes on the Bucentaure's bow (P21, high for the closing). T26 puts the same clock time at about 12.05 (4a.4).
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
- **12.00:** Tizard's frame. Every ship's distance and bearing from the Victory is in P16 (medium for the relative places, low for the distances):
  - the Bucentaure 1.17 nm at 078°;
  - the Héros 1.14 nm at 071°;
  - the Trinidad 1.17 nm at 074°;
  - the Royal Sovereign 0.81 nm at 173°;
  - the Santa Ana 1.36 nm at 135°;
  - the Fougueux 1.46 nm at 140°.

  Both column heads are "nearly within gunshot" (P30, medium).
- **12.00–12.15, centre 12.05:** No. 269 goes up to the Téméraire (T13, medium):
  - First her pendants, yellow over yellow, with 2-6-9.
  - Once she has answered, the Victory's pendants, yellow over red (T36, medium-high for the colours).
  - She takes station within a ship's length astern.
- **12.00–12.05:** one or two single guns are fired at or from the lee column's head before any broadside: a ranging shot falling short, or a few of the Royal Sovereign's guns (T37, S7; medium that single guns came first, low for whose they were).
- **12.00–12.15:** the Victory's quarter boats are lowered and towed astern (V9, V35, medium).
- **12.05:** the Fougueux hoists her colours and fires her broadside at the Royal Sovereign. The Santa Ana and the Monarca fire with her (T19, medium-high). From the Victory the Fougueux is about 1.4 nm off on her starboard bow (P16), or about 2 nm (S, after James) (4a.12).
- **12.05:** at the gap, the Fougueux has just set her foresail, and the Santa Ana lies with her main and mizzen topsails aback (T21, high). O9 has the Fougueux backing her main topsail instead (4a.8).
- **12.05–12.25:** the allied ensigns, pendants and admirals' flags go up along the line with the fire, the rear and the centre first (T16, medium; O12, medium-high).
  - The Bucentaure hoists her ensign and command flag at noon by her own officers (O13).
  - The Victory's people saw no French admiral's flag all day (O14, O25). So the masthead is either the fore or bare (4a.15).
  - The Trinidad's flag flies at the mizzen (O15).
- **12.05–12.15:** No. 16 (1 over 6) goes up at the main topgallant masthead and stays (T12, medium). The words draft puts it in beat 1 (4a.14). When it was shot away was not found.
- **12.05–12.20:** possibly a move to port of at most about 10° for 10–15 minutes, or none at all (P4, D1; low-medium). During it the larboard studding sails are taken in and the starboard ones kept set (V33, medium) (4a.16).
- **12.05–12.20:** as the Royal Sovereign presses on alone, Nelson says "See how that noble fellow Collingwood carries his ship into action!" and Collingwood says "What would Nelson give to be here!" (W5, W6, W11, W14; medium for the remarks, medium-low for the words). Nelson also says "Collingwood is doing well" (W7; Q17 puts it at 12.05–12.15).
- **12.07–12.10:** the Royal Sovereign returns some fire (T20, medium-low).
- **about 12.10:** the Belleisle is about two cables astern of the Royal Sovereign (T23, P28, medium).
- **12.15–12.20 (T21), or about 12.20 within 12.12–12.25 (P13):** the Royal Sovereign goes through the line (medium-high for the act, medium for the minute):
  - She drops her studding sails and passes under the Santa Ana's stern.
  - She rakes the Santa Ana with a double-shotted larboard broadside and fires her starboard broadside at the Fougueux.
  - She then ranges up on the Santa Ana's lee side (T21, T22, O3, O4).
  - From the Victory she is 1.1–1.2 nm off at about 155°–159°, abeam to starboard (P14, medium-low).
  - The smoke rolls over the gap, with the masts and Collingwood's flag above it (S8, S10, O4, medium).
- **about 12.20:** the French Neptune bears up to fire at the Royal Sovereign and drops to leeward. Only then does the Redoutable close up to the Bucentaure's taffrail (P20, high for the order, low for the minutes; T26).
- **12.15–12.25, centre 12.20:** the first ranging shot at the Victory, the Bucentaure's by James (T25, medium; V16, V17, medium-high; S14):
  - It falls short.
  - The next falls alongside, with her about 1¼ miles off.
  - The next goes over.
  - Then one goes through her main topgallant sail, the first hit.

  P has the centre opening on her earlier (4a.3).
- **with the first shots over her:** Blackwood and the frigate captains leave the poop. Nelson says "God bless you, Blackwood, I shall never speak to you again" (Q10, W8, medium).
- **12.20–12.30 by her log as NRS prints it, or as late as 12.45 by Nicolas's printing:** the Téméraire cuts away her studding sails and hauls to the wind (O6, V30) (4a.9).
- **12.25–12.35:** the Belleisle goes through the line, 8 to 20 minutes after the Royal Sovereign (T23, medium; P28 has 8 minutes by her journal).
- **about 12.25:** seven or eight ships fire broadsides at the Victory, aimed high (T26, V18, medium).
  - The frigate Hortense logs the Bucentaure's own first fire at 12.30 (T34).
  - The Trinidad holds her fire until about 12.35 (T26, medium; 4a.4).
- **12.20–12.55:** the allied van and the head of the weather column exchange fire at long range, on the Victory's larboard side (T39; medium for the exchange, low for her own part in it).
- **about 12.25:** by reading C she bears up about 15° to starboard, to about 080°. By reading A′ there is no early bear-up: she runs straight to one swing at musket-shot (P5, P6, P22, D11; low-medium; part 2 to choose).
- **12.20–12.40, minutes a liberty:** on the quarterdeck, in this order (Q12, Q14, Q17, V21, V23, W8; high for the order):
  - Scott is killed beside Hardy.
  - A double-headed shot kills eight marines on the poop, and Adair disperses the rest.
  - A shot through the hammocks strikes the fore-brace bitts, and a splinter tears off Hardy's shoe buckle.
  - Nelson: "This is too warm work, Hardy, to last long."
- **12.20–12.45:** her sails are riddled, the foremast's worst, and 80–100 yards of her foresail are stripped (V18, medium). Every foremast studding-sail boom is shot off at the yardarm, on both sides (V20, high). The order of these losses among themselves is a liberty.
- **12.25–12.40:** her first gun is a starboard bow gun going off by accident (T28, V24, S12, medium). T28 and T39 add her larboard guns firing at the van after it (medium). V6 and V24 have no other gun and her port lids shut (4a.6).
- **about 12.30:** the allied centre is about 0.4 nm off. From an abeam camera, other ships come into the frame only from now on (P16, P19).
- **12.30–12.40 (V19, Q17), or 12.45–12.55 (T29), or 12.45–1.05 (V28):** her mizzen topmast is shot away about two-thirds up, about 500 yards from the Bucentaure's larboard beam. The topsail and its yard fall onto the mizzen top, as Turner painted it (V31, low-medium). Medium for the order, low for the minute (4a.7).
- **just after the mizzen topmast, by James:** the wheel is knocked to pieces and she is steered from the gunroom (V22, Q22, T29; a licence, low-medium). Beatty and the master Atkinson have the tiller ropes cut later, after she had engaged.
- **by the break:** she has about 20 killed and 30 wounded (V25, medium, from Beatty alone).
- **the last minutes:** Hardy says they cannot pass through without running on board a ship. Nelson: "take your choice" (W8, Q17, medium).
- **the last minutes:** the Téméraire sheers out onto her starboard quarter, 0.05–0.1 nm off. The British Neptune is 0.2–0.4 nm astern (P9, P23, P29; medium for the Téméraire, low-medium for the Neptune).
- **12.40–12.45 (P7, P16), or 12.45–1.00, provisionally 12.55 (T30, T34):** the break (4a.1). Medium for the order of things, low for the degrees and the minutes (P5, P21, P22, P27, D16).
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
2. **The Victory's clock offset.**
   - T1 and T33: +25 to +35 holds. The 1913 committee's +20 is measured from a zero about 15 minutes earlier than fleet time's, so it agrees with T1.
   - P's D8 and its note on the Spartiate's entries: James's 1¼ miles at the second ranging shot, and James's reading of the Spartiate's 12.59, favour +20. That puts the first ranging shot at about 11.55–12.05 and her first fire at about 12.20–12.25.
   - T33 answers that D8 compares a committee time with positions on fleet time.
3. **When the allied fire on the Victory began.**
   - T25, T26 and T34: the first ranging shot at 12.15–12.25, the broadsides about 12.25, and the Bucentaure's own first fire at 12.30 by the Hortense.
   - P (the second-pass note to beats 2–4, and P8's note): the allied centre opened on her from about 12.00–12.15 by the allied clocks, with the Trinidad at noon and the column within gunshot at 12.15 by Magendie. D8 gives 11.55–12.05.
   - This turns on items 2 and 4.
4. **How to read the allied clocks.**
   - T3 corrects each allied clock, by −20 to +20 minutes at noon. It reads Cisneros's noon as about 12.35 and his 11.30 as about 12.05 (T26).
   - P, O and S keep the French and Spanish journals as logged, by scene 3's C1. P13's own note adds that the Spanish clocks run about half an hour earlier than the French.
   - The result: the Trinidad opens fire at about 12.35 (T26) or at noon (P), and begins to close on the Bucentaure at about 12.05 (T26) or from 11.30 (P21).
5. **Who fired first at the Victory.**
   - T25 and V16 follow James: the Bucentaure's ranging shot.
   - T26's own choice: the van's ships first, at long range, then the Bucentaure and the Redoutable, with the Trinidad last.
   - P's note to P8, and the note for group (a) in `others.draft.md`, follow Magendie: the Héros first, as the most to windward.
   - Also, by the Minotaur's log, a Spanish three-decker shot away the mizzen topmast (T26, V28).
6. **The Victory's own fire before the break, and her ports.**
   - T28 and T39: one accidental starboard bow gun first, then her larboard guns at the van, about 12.25–12.40. Medium after the second pass, from her log as Nicolas prints it, Dumanoir and Rigodit.
   - V6, V24 (and item 8 of V's beat 4) and S12: the accidental gun is the only gun she fires, and her lids stay shut until beat 6 (low-medium, from the Euryalus letter: the ports were opened after the Bucentaure's fourth broadside).
   - T's notes for group (c) also carry Robinson's memory of the great ships' ports hauled up and their guns run out. The 1913 committee read the same evidence as no reply until the turn.
   - The brief says "she does not answer".
7. **The mizzen topmast's minute, and its place in the quarterdeck's order.**
   - V19 (first pass) and Q17 (row 8): 12.30–12.40, before the marines and the buckle, in James's order.
   - V28 (second pass): 12.45–1.05, shown in the last minutes before beat 6.
   - T29: 12.45–12.55, with the wheel just after.
   - If it falls late, James's order (the mizzen topmast, then the marines, then the buckle) pushes the marines and the buckle into the last minutes too. Beatty's order (Scott, the marines, the buckle, then the damage summed up) does not. This is tied to item 1.
8. **The Fougueux at the gap.**
   - T21 (high, from Bazin, the Rhin and the Hortense): she made sail and set her foresail. T's avoid list rules out her backing her topsail.
   - O9 (medium) keeps the Collingwood memoir's account, in which she backed her main topsail to let the Royal Sovereign through, and says both can stand as different minutes.
9. **The Téméraire's studding sails.**
   - O6 (high for the sails, from the NRS text of her log): set on the larboard side only and cut away at a quarter past noon by her clock, about 12.20–12.30. O's avoid list says not to draw them to starboard.
   - V30 (medium-low, from Nicolas's printing of the same log with Codrington): the larboard ones were taken in at the Victory's feint, and the starboard ones kept until cut away at 12.15 or 12.30 by her clock, about 12.20–12.45.
10. **The Téméraire's place in beats 4–6.**
    - O (beat 4–6, medium-high): close on the Victory's starboard quarter, within a ship's length.
    - P29 (with P9's second-pass reading): right astern within a ship's length, yawing to stay there, and out onto the starboard quarter (0.05–0.1 nm) only at the line.
    - P9's first pass: up onto the starboard quarter in the last 15–20 minutes.
11. **Villeneuve's signal to open fire.**
    - T15 (medium): 11.30–11.45 in five allied records, so it flies in the first frame.
    - W10 and O13 (Magendie) give noon, as scene 3 ruled. Scene 3's C28 kept the early time as an optional licence.
12. **How far off the first gun is.**
    - S (beat 2): the Fougueux's puff is small at about 2 nm, after James's "the Royal Sovereign south-east about two miles".
    - P14 and P16: on Tizard's frame at 12.00 the Fougueux is 1.46 nm off and the Royal Sovereign 0.81 nm. James's two miles is kept as the other reading.
13. **The Royal Sovereign's minute through the line, and the first gun.**
    - T21: 12.15–12.20, the median of nine records, with the first gun at 12.05, fleet time's own anchor.
    - P13 and D6: about 12.20, within 12.12–12.25. Going through at 12.15 would need 3.6 kn, above the leaders' logged 2–3 kn. D6 also notes that Bazin's musket-shot at the first gun points to a first gun at about 12.10–12.15 if she broke at 12.20; that would move the anchor of fleet time itself.
    - The Belleisle is close to agreed: T23 has her 8 to 20 minutes behind, and P28 and D17 give 0.3–0.4 nm at the Royal Sovereign's break.
14. **No. 16's beat.**
    - W (beat 1; W3, W9, by Pasco): it went up once "England expects" had been answered by a few ships in the van, so in beat 1.
    - T12 (medium, by the logs): after No. 63, about 12.05–12.15, at about the first gun, so in beat 2. T sets aside Pasco's "directly after".
15. **The mast of Villeneuve's flag, in the Spartiate's log.**
    - P's note for group (d) follows Corbett's reading of the entry: "an Admiral's flag at the main".
    - O13 and O25, after scene 3's look-french C20, read the same log as a flag "at the fore". They keep the fore (medium-low) or leave the masthead bare.
    - T17: no French admiral's flag was made out from the Victory.
16. **The move to port, and what rests on it.**
    - P4 and D1 (low-medium): at most about 10° for 10–15 minutes after 12.00, or none. Desbrière's run down the van at half range is rejected: the Scipion's half-range ship was the Africa (P33).
    - V33 (medium) builds the studding sails on it: starboard only, from the feint until they are shot away.
    - T39 (medium) builds the Victory's larboard fire on a long-range exchange with the van.
    - James has her studding sails set on both sides at the first shot (T25).
    - If part 2 rules no move to port, V33 and the larboard reading of T28 and T39 need another look.
17. **The flags of No. 16.**
    - V32's notes for group (a): Turner twice drew the striped numeral with red at the top.
    - T12 and scene 3's C20: 1 over Perrin's 6, which is blue over white over red.
    - Low either way.

### 4b. Where a draft disputes scene 3's ruling or an earlier note

These are recorded for part 2 to weigh, not to overturn lightly.

- **The allied clocks:** T3 corrects them ship by ship, against scene 3's C1, which lets the allied journals stand as logged.
- **The open-fire signal:** T15 has it flying before noon, against scene 3's ruled noon.
- **The pendant colours:** T36 finds them, which scene 3 had not found. It also reads scene 3's "S. pendant" (C15) as the Africa's double pendant.
- **The allied line's curve:** P's D15 records Maistral: about 11.45 the van and the rear lay a little to leeward of the centre. That is against scene 3's crescent, concave to the west (positions-allied C11). It is recorded only.
- **The crab:** P's D2 asks whether to keep scene 3's licensed crab of the hull after 12.00. D18 shows that with no allied drift the join's 080° track runs on unchanged.
- **The Royal Sovereign's courses:** O2 reads her "under her courses" at 11 as a short pause before 11.40, where scene 3 (R9) read all sail.
- **The Victory's studding sails:** V2 corrects `victory-rig.md` (the starboard lower studding sail was set in the morning) and replaces the brief's larboard-only with both sides.
- **Villeneuve's flag:** O25 adds the *Gibraltar Chronicle* of 2 November 1805, which weakens scene 3's choice of the fore (C20).

## 5. What the brief asked that no draft answers

- **The signals:**
  - How long No. 63, "England expects" and each hoist stayed up. There is only a bound of about 4 to 15 minutes for the whole message (T7, T11).
  - When No. 16 was shot away (T12). Turner's key is only a lead, and it points to after the scene.
  - Which half of the telegraph flag was red.
  - The size of the flags.
  - The flags of the French signal to open fire.
- **The Victory's track:** her heading at the break in degrees, and any figure for the allied centre's speed after noon (P32). The swing's degrees and minutes are fitted, not found.
- **The Victory's first gun:** the Polyphemus entry that James quotes for the accidental gun, which is not in the log NRS prints.
- **The port interiors:** the brief says to read Goodwin first-hand before drawing an open port. He was not read first-hand: only snippets, and Jang 2022's quotations of the 1805 carpenter's accounts (V26, V34).
- **The Victory at noon:**
  - Whether her staysails and headsails were set.
  - When her ports were opened, beyond one unvouched letter.
  - A second source for studding sails on the foremast only.
- **The damage:**
  - Clock times for the main topgallant hole, the booms and the wheel.
  - Where the mizzen topmast fell, in writing.
  - Whether the towed boats survived.
- **The quarterdeck:**
  - The companion, which the brief names, and the capstan, in 1805.
  - The wheel's paint.
  - Hardy's coat.
  - Nelson's particular hat of the day.
  - The helmsmen's names.
- **The other ships' looks:** the paint of the Fougueux, the Héros and the French Neptune, and the Royal Sovereign's and the Téméraire's paint and figureheads for 1805. Scene 3's looks by analogy stand.
- **The flags of the allied admirals:** the mast of Villeneuve's flag is unsettled (4a.15). Álava's mast is low, because the Spanish rules of 1793 were not reached.
- **The smoke and the fire:**
  - A period description of a gun's flash in daylight at a distance. Only the flame's reach was found (S21).
  - The height and form of a splash.
  - The smoke's height.
  - A period word for the colour of smoke seen far off in sunlight.
- **The weather and the light:** the swell's height and period, and the sea's colour that day. The sea is drawn from optics (S6a).
- **The words:** no named witness for Nelson's remark on Collingwood or for Collingwood's on Nelson. Both rest on print from 1806 onwards. Collingwood's displeasure at the signal survives only as reported speech.
- **For every group:** the 1913 committee's Blue Book (Cd. 7120) with its appendices was not found online. Tizard's own copy is at Greenwich (TIZ/61/2) and is not digitised.

## 6. Questions for the owner

Only one question needs his word. The other open points are part 2's to rule, or are for A2's samples, where he will see frames.

1. **Goodwin for the open ports.** The brief asks for Goodwin to be read first-hand before an open port is drawn.
   - His 2013 *Mariner's Mirror* article on the Victory's paint is paywalled, and his books were seen only as snippets. A zero budget rules out buying them.
   - Can the owner supply the article or one of the books?
   - If not, the choice is between two ways:
     - let the last frame's open ports rest on Jang 2022's quotations of the 1805 carpenter's accounts: whitewashed gun decks, dull red lid faces, yellow ochre bulwarks (V34);
     - keep the lids shut to the end of scene 4 and leave the interiors to scene 5.

**Not questions now.** Group (b) raised two points of composition: the brief's abeam frame cannot hold the allied line and the Téméraire before about 12.30, and there is no glitter path behind the Royal Sovereign at noon (P19, D9, D10; S3 agrees). These are facts for A2's and A3's samples. The brief already lets the camera move round her, and the owner chooses on frames. The end hour is also not his question: his decision says the research fixes the minutes, and item 4a.1 is part 2's to rule.
