# Check: positions (the places, bearings, distances and camera frames, 11.40 to the break)

Scene 4 research, session 85 (3 December 2026), A1 part 2: independent check of positions.draft.md.

Status: complete. Verdicts: 23 confirmed, 25 corrected, 3 disputed, 0 unverifiable, 0 not reached (within P24, Prigny's and Dumanoir's plans and Desbrière's plate were not viewed); 6 missing items.

Method.
- **The computations, re-run.** From the repository root, on the tree of this session (branch scene4-a1), with nothing edited: `beats.ts`, `swing.mjs`, `drift-check.mjs` (session 84) and `.claude/s85/positions/chrono.ts` (the main session's run on its provisional rulings). Each output is identical to its saved `.out.txt`, apart from a process id in a Node warning. `frame1140.ts` writes its JSON beside itself, so I ran a copy from my scratch folder, with only its import paths made absolute. Its printout and its JSON are identical to the saved ones.
- **The key geometry, re-done by hand and by a small script of my own.** The script is outside the repository; it reads only the saved `frame1140.json`. I recomputed:
  - the 11.40 and 12.00 distances and bearings;
  - the join's track and speed;
  - the straight courses and speeds to the Bucentaure's stern for drifts of 0, 0.25 and 0.5 kn;
  - the Royal Sovereign's run;
  - the sun at 12.00 and 12.40, from scene 3's declination;
  - the camera's field-of-view conversions and the abeam camera's frame, tested against every ship in the site's frame, not only the 25 that `beats.ts` tests;
  - the glitter tilt;
  - P28's gap.
- **Tizard's noon plan, viewed on the page image** (RUSI reprint, leaf n118). I measured it by eye on a 1116-pixel-wide view, scaled by the draft's 270 px per nm at half resolution (318 px per nm in that view):
  - the Bucentaure 1.18 nm at 078° from the Victory;
  - the Royal Sovereign 0.79 nm at 173°;
  - the Santa Ana 0.88 nm at 100° from the Royal Sovereign;
  - "Probable Track of Victory": about 045° for 0.80 nm, then a curve to about 118° for 0.36 nm, ending 0.96 nm at 066° from her, on the windward side between the Héros and the Santísima Trinidad.

  These agree with scene 3's frame and with P4's measurement within an eye-reading's error of about 10 %.
- **James's diagram, viewed** [james3 p. 400, page image https://archive.org/details/navalhistoryofgr03jameuoft/page/n417].
- **Lucas's sketch, viewed and measured** [desbriere-annexes, page image https://archive.org/details/la-campagne-maritime-de-1805/page/n476]. It has its own N–S–E–O cross. I scaled it by the Bucentaure–Santa Ana spacing taken as the site's 1.21 nm (394 px in my view).
- **Period texts opened.** All are the session-84 archive.org OCR, grepped and read round each hit:
  - the RUSI reprint, pp. 1514–1515 with nn. 1–4 (the move to port, Conor's paragraph, the deployment, the front of three);
  - NRS II: the Euryalus's noon entry, the Phoebe's, the Téméraire's "within a ship's length", the Neptune's "following the Victory into action", the Conqueror's "Victory east, 1 mile", the Orion's feint entry;
  - the Codrington Memoir, vol. I (the Rivers note).
- **A helper's reading.** A helper I briefed read the cited pages of these: Desbrière and his annexes (Villeneuve, Contamine, Prigny, Maistral, Magendie, Lucas, Conor, Infernet, the Scipion, Dumanoir, Cajigal, Cisneros, Uriarte, Quevedo), James III pp. 394–401 and 419, Corbett pp. 380–383, Nicolas VII pp. 154, 178–179, 202, the Naval Chronicle XIV p. 468, Lovell pp. 45–48, and Ferrer pp. 136–139. I re-read its main corrections against its quotations.
  - The OCR's running heads are garbled in Desbrière. The page sequence fixes the numbers. Cajigal's page is headed 363 but is 362.
- **Where the finished checks cover a claim, I used them and say so:** evidence-hour.check.md (EA), evidence-victory-fire.check.md (EB), evidence-ships-flags.check.md (EC). I did not redo their items.
- **Maistral's report** [desbriere-annexes p. 194]: I read it in the OCR for D15 and P20.
- **Not reached:** Prigny's and Dumanoir's plans and Desbrière's "Aspect probable" plate (P24); Colomb.

## Verdicts

**P1. The site's 11.40 frame.** Confirmed.
- Re-run identical.
- By hand:
  - the Victory at BF (10.456, 2.106) is 36°10.11′ N 6°15.05′ W;
  - the Bucentaure 1.644 nm at 084.3°;
  - the Royal Sovereign 0.871 nm at 174.5°;
  - inside the centre, the Héros–Trinidad 0.120 nm, the Trinidad–Bucentaure 0.092 nm, the Bucentaure–Redoutable 0.167 nm.

  The frame also holds the frigates and the Africa, which matter for P19.

**P2. The join's rules to Tizard's 12.00 frame.** Confirmed.
- The track from 11.40 to 12.00 is 0.526 nm on 080.4°, 1.58 kn.
- At 12.00 the Bucentaure is 1.175 nm at 078.2°.
- The plate, viewed, gives the same relations (Method).
- Running the join's rules on is the right footing.

**P3. What the Victory's people logged.** Confirmed for the arithmetic: +25 to +35 gives 12.15–12.25, 12.29–12.39 and 12.45–12.55; +20 gives 12.10, 12.24 and 12.40. The log's text is as checked in EA4 and EA5. I did not reopen Browne.

**P4. The move to port.** Corrected.
- What stands:
  - The committee's sentence reads as quoted [rusi1913 p. 1515]. Its n. 1 cites the Victory's and the Orion's logs, App. I pp. 40 and 63.
  - The Orion's entry reads as quoted [nrs2 pp. 278–279].
  - Tizard's track reads as measured (Method).
- Fixes:
  - (1) The Africa's half-range run is in Desbrière p. 211 n. 5, not p. 209 (see P33).
  - (2) The Thunderer's log, in full in Nicolas VII p. 202n, gives no side for the Victory's alteration. It is not a "bore up to starboard" witness (P5 counts it as one).
  - (3) Missed: the committee ties the bear-up to "almost immediately after the enemy's van opened fire upon him". The van's fire on the column is about 12.15–12.20 fleet (Dumanoir 12.15, the Scipion 12.35 less about 20 minutes, the Rhin 12.15; EA16). So the committee's own words put the bear-up about 12.20–12.30.
- The dispute itself stands as the draft states it.

**P26. Codrington first-hand, and the Orion's minute.** Confirmed.
- The Orion's master: "At 35 minutes past", the Royal Sovereign broke through. The feint follows in the same entry with no minute of its own [nrs2 p. 278].
- The Memoir prints the note that Rivers later confirmed it [codrington-memoir vol. I, the note at p. 78].
- Codrington's words in Nicolas VII p. 154n are as EB25a quotes them.

**P25. Cajigal (San Agustín) and Uriarte.** Confirmed.
- Cajigal [desbriere-annexes p. 362, the page headed 363]: "recorriendo desde allí por barlovento hasta el centro".
- Uriarte: "línea casi paralela" [p. 365].
- The draft is right that the Spanish words do not decide between abreast and in line.

**P33. Desbrière's run down the van.** Corrected (page).
- p. 208 and n. 1 read as quoted.
- Infernet [p. 206], the Scipion [pp. 155–156] and Dumanoir [p. 150] are as the draft gives them.
- The Africa's "à demi-portée" run is on **p. 211, n. 5**, not p. 209, so it is not Desbrière's "next page". The conclusion stands: the van's half-range ship is the Africa.
- Infernet's aim "astern of the Bucentaure" is stated for noon. "From the first" is the draft's inference.

**P31. Ferrer de Couto.** Corrected.
- p. 136 says the course "apparently" carried the column past the Trinidad ("al parecer", dropped by the draft). "To the north of" is the draft's inference.
- The same page has the column on the starboard tack ("con el viento abierto por estribor"), unused.
- p. 139 is as quoted.
- "Built on Spanish manuscripts" overstates it. p. 139 cites none. Manuel Vicente Ferrer's notes are cited on p. 138, and p. 137 n. 1 cites the staff's diary.
- Low, as the draft says.

**P5. The turn to starboard and her heading at the break.** Corrected. Confirmed first-hand:
- Villeneuve: at half pistol-shot, grapnels ready, "a lancé tout sur tribord" [desbriere-annexes pp. 129–130];
- Prigny [p. 140; pp. 142–143];
- Lucas [pp. 199–200];
- Uriarte [p. 365];
- the committee's "Nelson entered the enemy's line astern of the Bucentaure" [rusi1913 p. 1515].

Four fixes:
- (1) Conor [desbriere-annexes p. 168, quoted at length by rusi1913 p. 1515]. His two three-deckers, which "slowly took the starboard tack", cut the line at about 1.15 on his clock: one astern of the Héros, the other astern of the Trinidad. The committee identifies the second as the Téméraire. Neither cut astern of the Bucentaure, so Conor is no witness for the Victory's own turn. He bears on her followers.
- (2) The Spartiate's "12h 59m Victory commenced firing". James keys it to his 1 P.M. raking of the Bucentaure, that is, to the break, not to her first fire [james3 p. 399n]. So the draft's note for group (a) (her first fire about 12.20–12.25, favouring +20) misreads James.
- (3) The Thunderer gives no side (P4).
- (4) James's "another ship astern of the former" is astern of the large French ship on the Bucentaure's lee quarter, not astern of the Bucentaure. The name "Neptune" in the draft's paraphrase is the draft's own [james3 p. 399].

The reading (aim at the Trinidad–Bucentaure gap, then a hard swing at the last) stands.

James's 1 P.M. diagram, viewed [james3 p. 400]. The draft's reading is right:
- the allied ships' heads point right;
- the Victory and the Téméraire point down the page, so the Victory is square to the line;
- the Bucentaure's stern is on her port bow;
- the Redoutable is on her starboard bow;
- the French Neptune is ahead and to leeward, broadside on;
- the Trinidad is ahead of the Bucentaure and to leeward of her line;
- the Téméraire is on her starboard quarter.

The draft says the plate has no north mark. It has an "S" at its left edge, a mark at its right edge (probably N) and an arrow at the top pointing down the page (probably the wind, from the west). These support the inferred orientation: north to the right, east down the page.

**P6. Aim and course.** Corrected, as the second pass says. I recomputed from Tizard's 12.00 place to the Bucentaure's stern at 12.45 (stern 0.018 nm abaft her centre on 350°, the model's bow offset):

| Drift north | Course | Speed |
| --- | --- | --- |
| 0.5 kn | 064.0° | 1.78 kn |
| 0.25 kn | 071.5° | 1.69 kn |
| 0 | 079.7° | 1.62 kn |

The first pass's 072° and 068° were wrong. James's lee-bow principle is on p. 396. Reading C's bear-up is a fit to Prigny's plan, not a measurement (D2).

**P22. The Bucentaure's officers: one late swing.** Corrected (minor).
- Confirmed:
  - Magendie: at 12.15 "à portée de canon"; then "se rangea sur tribord lorsqu'il fut à petite portée de fusil". The range word is musket, rightly translated [desbriere-annexes pp. 179–180].
  - Contamine, "laissa tout à coup arriver sur tribord" [p. 135]; the way kept, the swell and calm opening the gap, the yards over the poop [p. 136].
  - Villeneuve.
- Fixes:
  - Cisneros is all on p. 363, not pp. 363–364. At 11.30 he recognised her course for the gap; he does not say she steered for it from 11.30.
  - The Euryalus letter is all on p. 468, with the editors' caution [navchron14 p. 468].
  - Magendie calls three ships "serrés" (the Trinidad, the Bucentaure, the Redoutable), not four. Contamine names four.

**P7. Speed.** Corrected.
- The sources stand: the log's 2½ kn (EA23); James's "scarcely a knot and a half" and the dying wind [james3 pp. 397–398]; the footnote's "at least a mile and a half" [p. 399n; EA6].
- The computed speeds reproduce: 1.8–2.0 kn for a 12.40 break, 1.6–1.8 kn for 12.45, 1.5–1.7 kn for 12.50.
- The second-pass support for 12.40 fails:
  - Contamine's "twenty minutes later" is the left column's whole action, not the Victory's passage (evidence-hour 4a.1).
  - The Euryalus letter's "twenty minutes before any other Ship" is the Royal Sovereign's first fire, not her break, in a letter the editors would not vouch for.
- At chrono's 1.42 kn the 1.30 nm from Tizard's place takes 55 minutes.

**P8. Distances when the fire began.** Corrected.
- The distances on the straight track reproduce.
- But James's own clock puts the second ranging shot, at "a mile and a quarter", about 12.22–12.23. His first shot is at 12.20, about 10 minutes after the Royal Sovereign passed the Santa Ana's stern [james3 p. 397; EA14].
- So pairing his distance with 11.55–12.00 ignores his own minute. On any offset his 1¼ miles does not fit Tizard's frame (EA14).
- Magendie's 12.15 within gunshot and Cisneros's noon are right [pp. 180, 363].
- Conor times the Héros's own first fire at 12.45 ("midi 3/4"), against Magendie's "the Héros first" (EB1).
- The arc of the fire (from ahead and both bows, not abeam, until the last ten minutes) holds on chrono's run too.

**P30. "Nearly within gunshot" at noon.** Corrected (the clock aside).
- Both entries read as quoted [nrs2 pp. 150, 307].
- But the Phoebe's 12.05 for the enemy's first fire sits on fleet time (EA22; EC20). Her noon is fleet noon, so her words fit Tizard's 12.00 directly.
- The draft's guess that her clock is 10–20 minutes behind fleet time is wrong.

**P9. The close file and the late front.** Corrected.
- Confirmed:
  - The Téméraire "within a ship's length" [nrs2 p. 219].
  - The Neptune "following the Victory into action" [p. 232].
  - The Conqueror's "Victory east, 1 mile" [p. 258]: compass east is 069° true, the column's axis reversed.
  - The committee's deployment, "almost abreast ... the Téméraire to starboard and the Neptune to port", the Conqueror and the Leviathan close behind, to port [rusi1913 p. 1515].
  - "A front of three ships", which is in n. 4 (read here; the draft's citation is right).
  - Codrington's "bow and quarter" [p. 1514].
- Fix: Desbrière's Orion "filer obliquement vers le Nord" [desbriere p. 208 n. 3] is a turn to port for a ship running east, not "bearing off to starboard".
- The committee cites Desbrière's "front of four or five" as his p. 228. The draft cites pp. 208–209 for the platoon. I did not settle which pagination.

**P23. The British Neptune astern.** Corrected.
- NRS prints the Neptune's log under "Thomas Francis Fremantle, Captain" [nrs2 p. 231]. It is not the master's log, so the guess that Lovell's text is "perhaps the captain's" fails.
- Lovell's extract starts on p. 47, present in the other scan (personalnarrativ01love).
- The extract's 12.15 entry has the Victory, the Téméraire and the Neptune break the line together. "About twenty minutes after the Victory" is the draft's reading of her 12.35 entry, not the extract's words.
- Lovell p. 46 has the ships "jib-booms nearly over the others' taffrails", which supports a close file and weighs against 0.3–0.4 nm astern.
- Lean: astern and close, minutes and distance a liberty.

**P29. The Téméraire kept astern by yawing.** Confirmed [james3 p. 419; nicolas7 pp. 178–179 and 178n; nrs2 p. 219] (with EC6–EC9, EC12).

**P24. What the plans show.** Confirmed for Lucas's sketch and Prigny's no. 2; the other plans not reached.
- Prigny's diagram no. 2, viewed [desbriere-sketches, page image https://archive.org/details/la-campagne-maritime-de-1805/page/n214]:
  - it has a north arrow, up;
  - the weather column comes in on about east;
  - its head's dotted track curves to starboard and crosses the line just south of the flagged ship I take for the Bucentaure.
- The plan is not to scale. On its own spacing of ships in the allied line, the curve begins only two or three ship-spacings west of the line, not half a mile out. Low weight, but it leans toward a bear-up close in rather than early.
- Lucas's sketch, measured on the page image (north up by its own cross):
  - the Victory 0.52 nm west of the Bucentaure;
  - the Royal Sovereign 1.27 nm at 162° from the Victory, and 0.41 nm west of the Santa Ana;
  - the Téméraire 0.39 nm at 245° from the Victory.

  All of these are as the draft gives them.
- The sketch's own observations say three things:
  - he marked the ships whose names he did not know only roughly;
  - he left the frigates off, being unable to tell them apart;
  - an erratum: the Royal Sovereign wore her flag at the fore, not the mizzen.
- The committee's n. 4 confirms that Prigny's second diagram is at Desbrière p. 186 [rusi1913 p. 1515].
- Not viewed: Prigny's and Dumanoir's plans and Desbrière's plate.

**P10. The centre closing up.** Corrected.
- Prigny [desbriere-annexes pp. 142–143], Lucas [pp. 199–200], Conor [p. 168], Uriarte [p. 365] and James [pp. 398–399] are confirmed.
- The site's spacings reproduce: 0.120 nm, 0.092 nm, 0.167 nm.
- Fix: Magendie's "serrés" names three ships, not four (P22).
- "Keep the join's drift" is superseded by the draft's own P32.

**P32. The centre's motion after noon.** Confirmed.
- I recomputed the three courses and speeds (P6).
- Reading A′ with no drift is the join's own track carried on: 079.7° at 1.62 kn against the join's 080.4° at 1.58 kn. That is the most continuous reading.
- The allied officers' words were read by the helper on the same pages, except Contamine's "presque entièrement immobiles", which I did not reopen.

**P11. The Trinidad second ahead.** Corrected (the site's geometry).
- The order and the committee's account of Collingwood's "tenth ship" are confirmed [rusi1913 p. 1515 and n. 4].
- But the site's Trinidad is **0.092 nm at 011°** from the Bucentaure, not "at 349°". She lies about **0.03 nm to leeward** (east) of the Bucentaure's line on 350°, not 0.02 nm to windward.
- So the site already has her sagged a little to leeward, as Contamine's account needs (P21). Only her closing up is still missing.

**P12. The gap astern of the centre.** Confirmed: James's "at least three-quarters of a mile" [james3 p. 398]; the site's Redoutable to Santa Ana 1.05 nm by hand.

**P20. The French Neptune falls away only after the Royal Sovereign is through.** Disputed (the headline).
- Several sources have her already out of her post to leeward before or as the fire began:
  - Prigny at 12.15 [desbriere-annexes p. 142];
  - Desbrière "au moment du combat ... tout à fait sous le vent" and "peu avant le combat" [desbriere pp. 171, 209];
  - Maistral's own report [desbriere-annexes pp. 193–194];
  - Ferrer [p. 137].
- Two stages fit all of them: a sag to leeward first, then the bear-away to fire at the Royal Sovereign.
- Maistral's own sentence dates the first stage. "At the moment the admiral made the signal" to open fire (11.45 on his journal), the San Justo came down across him to windward and passed ahead, which made him "tomber un peu sous le vent" and draw away from the flagship [desbriere-annexes p. 194].
- Villeneuve says only that the Redoutable "occupait la place du Neptune derrière moi" [p. 130]. "Having fallen to leeward" is Fraser's gloss.
- Maistral came back to port against ships "qui avaient coupé la ligne à l'avant-garde", not astern of the flagship [pp. 192–193].
- The order "the Neptune off, then the Redoutable into her place" stands (high). Its start may be before 12.20.

**P21. The Trinidad at the break.** Corrected.
- Contamine [p. 135] and Magendie [p. 181] are confirmed.
- Cisneros writes "las gavias" (the topsails, plural), all on p. 363. "Backed the main topsail" narrows it.
- The site's Trinidad is to leeward already, not "a little to windward" (P11).

**P13. The Royal Sovereign's run.** Corrected.
- Confirmed:
  - "S 80 E" by compass is 079° true;
  - the line from Tizard's place to the gap runs 097°–100°;
  - 0.89–0.90 nm, so 3.6 kn for 12.15, 2.7 kn for 12.20 and 2.1 kn for 12.25 (recomputed).
- Corrected:
  - The inference that a 12.20 passage moves fleet time's first gun to 12.10–12.15 is not needed. The committee's frame is her own opening of fire, and the weak figure is Tizard's 0.89 nm for her (EA12, EA24).
  - The Fougueux's sails are as EC1–EC2 ruled. "Let fall her main topsail" is Desbrière's paraphrase; Bazin has the topsail filled.

**P14. The Royal Sovereign seen from the Victory.** Confirmed.
- The bearings and distances reproduce: 0.81 nm at 173° at 12.00; 1.21 nm at 158° at 12.20 on reading A, 1.28 nm at 154° on chrono.
- James's two miles is her distance, as EC18 found. I did not open Colomb.

**P15. The Santa Ana and the Fougueux.** Confirmed: Prigny's order [desbriere-annexes p. 143]; the model's bearings, the Fougueux about 5° to the right and beyond.

**P28. The Belleisle behind the Royal Sovereign.** Corrected (arithmetic).
- The journal is confirmed (EA24, EC19).
- But at 3 kn against 2 kn the gap grows 0.33 nm in 20 minutes, so 0.2 nm becomes **0.53 nm**, not "about 0.35".
- The provisional 0.3–0.4 nm still lies inside the range. The memoir's mile still cannot be had.

**P16. The beats.** Corrected.
- `beats.out.txt` reproduces exactly. The 12.00 rows agree with Tizard's plate.
- The sensitivity line's 072° is 080° (second pass, recomputed).
- One model defect not noted: `BOW = 0.03` nm ("half her length with the head") is 55.6 m. Half of the draft's own 69 m is 0.019 nm. So at the break the Victory's centre stands about 0.011 nm (21 m) too far astern along her track.
  - At the end frame's ranges of 0.02–0.05 nm this turns the close bearings by 10°–30°. For example, the Bucentaure would be −59°, not −49°, at a heading of 095°.
  - Beyond 0.1 nm it changes nothing.

**P17. The sun.** Confirmed. Recomputed at 36.17° N with declination −10.652°:
- 43.2° at noon;
- 42.3° at 193.3° at 12.40;
- the side factors 0.66 and 0.57;
- the shadows at 1.07 times an object's height, falling 353°–016°.

**P18. The swell.** Confirmed: the arithmetic of 160°–186° relative on 064°–070°. The swell's bearing is scene 3's.

**P19. The camera.** Corrected.
- The angles are right: 66° wide is 40.1° high at 16:9, 80° wide is 50.5° high; 140 m off gives her 62 m three fifths of a 40° frame; the glitter facet's tilt is 36.5°.
- But "from 11.40 to 12.20 no other ship of either fleet is in the frame" is wrong on the site's own frame. `beats.ts` tests only 25 ships: the weather column to the Agamemnon, the Royal Sovereign, three lee ships and 13 allied ships. I tested every ship of `frame1140.json` from the abeam camera (0.075 nm, looking 334.7°). These are inside a 66° frame:
  - at 11.40 and 12.00, **the Euryalus**, 0.29 nm from the camera and 27° to the left, beyond her stern, held by the join on the Victory's port quarter;
  - at 11.40 and 12.00, **the Africa**, 2.3–1.7 nm off and 20°–24° to the right, beyond her bow;
  - at 12.00, **the Sirius and the Pickle**, 2.3–2.8 nm off and 31° to the left.
- The Euryalus would stand about 4°–5° high in the frame: a clear second ship. Where the frigates go after 12.00 is not modelled anywhere.

**P27. The end frame after the swing.** Corrected.
- `swing.mjs` reproduces. Its bearings are correct rotations of the 12.45 places.
- But those places carry the BOW defect (P16) as well as the Redoutable overlap the draft notes. The close bearings at the end are good to only 10°–30°.

## Doubts D1–D18

**D1.** Confirmed as a doubt. Add the committee's minute for the bear-up (P4).

**D2.** Confirmed as a doubt. chrono.ts adopts it as a step at 12.00 (below).

**D3.** Confirmed.

**D4.** Confirmed.

**D5.** Corrected.
- The model moves only the Héros and the Redoutable.
- The site's Trinidad is already to leeward (P11).
- The Trinidad's closing onto the Bucentaure's bow is in no run.

**D6.** Corrected: the anchor inference is superseded (P13).

**D7.** Confirmed: the track's end lies 0.29 nm at 313° from the Bucentaure's noon stern, by my arithmetic and on the plate.

**D8.** Disputed: +20 is not an offset to fleet time (EA12), and James's distance carries his own 12.20 (P8; EA14).

**D9.** Corrected.
- The frigates and the Africa are in the abeam frame (P19).
- The owner's answer 2 settles the framing.

**D10.** Confirmed: settled by the owner's answer 3.

**D11.** Confirmed as a doubt. Conor is not a witness for it (P5). The committee dates a bear-up about 12.20–12.30 (P4).

**D12.** Corrected (P23).

**D13.** Disputed: there are two stages (P20).

**D14.** Confirmed.

**D15.** Confirmed. Maistral writes that at the signal to open fire the van and the rear were "un peu sous le vent du corps de bataille". That, he says, is why the admiral signalled them to keep the wind before the action [desbriere-annexes p. 194]. It describes the line's ends at about 11.45, before they hauled their wind. Record only.

**D16.** Corrected (BOW, P16).

**D17.** Corrected (0.53 nm, P28).

**D18.** Confirmed (recomputed).

## The chronology in history-notes (beats 0 to 6) against chrono.ts

**Its numbers follow the run.**
- I re-ran chrono.ts and its output is identical.
- Every distance, bearing and angle from her bow in "The chronology: beats 0 to 6" matches `chrono.out.txt`, at 11.40, 11.50, 12.00, 12.05, 12.10, 12.20, 12.30, 12.35, 12.45, 12.50 and 12.55.
- So do the derived figures:
  - the bearings at 095° (the 12.55 row turned);
  - the Fougueux 22°–23° left of the Royal Sovereign at 12.05;
  - the sun 22° to 33° right of the Royal Sovereign;
  - the Bucentaure 0.26 nm at 12.44, with the Victory then on her larboard beam (261° from her), which fits James's 500 yards;
  - the Téméraire 0.05 nm at +155° and 0.07 nm at +140°;
  - the speeds 1.58 and 1.42 kn;
  - the Royal Sovereign's 0.90 nm at 2.70 kn.

**What does not follow from the model or the sources:**
1. **The abeam frame "at 12.50"** is chrono's 12.55 row (the 076° hull, before the swing). At 12.50 only the Neptuno and the Formidable stand behind her. At 12.55 the San Agustín is 19° to the right, in the frame, not behind her. At 12.45 the Formidable is still 16° to the right; it passes behind her rig only by 12.50.
2. **"No other ship from 11.40 to 12.10"** (abeam): the Euryalus, the Africa, the Sirius and the Pickle are in that frame on the site's own places (P19).
3. **The Trinidad "overlapping the Bucentaure and sagging to leeward"** at 12.55 is not in the run's places. chrono holds her 0.092 nm from the Bucentaure. Seen from the Victory she bears 003° and the Bucentaure 046°: 43° apart, not overlapping. Her closing up is a liberty to be added to the places, not a result.
4. **The Redoutable "0.04 to 0.06 nm off ... (+41° at 095°)"** pairs a liberty distance with the model's bearing at 0.02 nm (overlapping hulls). With the bow offset corrected (P16) and the Redoutable moved out, her bearing changes too. The end frame's close bearings are good only to 10°–30°.
5. **"From here her track runs on her hull's 064.7°, standing toward the van."** On 064.7° her bow points at the San Agustín and the Héros (+3°, +6° at 12.00), the head of the centre. The van (Neptuno, Formidable) is 17°–26° on her port bow. "Toward the head of the centre, the van on her port bow" is what the model draws.
6. **The 12.00 step.** The run turns her ground track 15° to port at 12.00 (080.4° to 064.7°), with no change of hull. Her speed drops from 1.58 to 1.42 kn and the allied drift from 0.5 to 0.25 kn north, all in one instant.
   - No source gives any of these. They are D2's and D5's liberties, and the chronology does not state them.
   - Seen on the chart, the track's turn is itself a "move to port".
   - For A3: ease the three over a few minutes.
7. **The Téméraire's sheer-out at about 12.45** follows the ruled minute of the Victory's own first fire (4a.6), not the Téméraire's log. Her log has it 7 minutes after the enemy's first fire on them, her 12.18 to 12.25 [nrs2 p. 219]. If her clock is near fleet time, that is about 12.25–12.35.
8. **"1.42 kn fits James's 'scarcely a knot and a half'".** Right for the average. James's figure is through the water at the first shot, with the wind then dying, so the speed should fall in the last minutes, not stay level (D4).
9. **What is sound in the run:**
   - The 12.30 bear-up fits the committee's "almost immediately after the van opened fire" (P4) at its late end, and Prigny's "about 12.30 ... after his turn".
   - After the bear-up she heads at the Trinidad–Bucentaure gap: the Bucentaure dead ahead at 12.50, 0.14 nm (about 260 m, short musket-shot), as Magendie and Villeneuve saw it.
   - The swing at about 12.53 at a few tens of metres fits Villeneuve's half pistol-shot.
   - The 0.25 kn drift is at the top of P32's 0–0.25 kn.
   - The Royal Sovereign at 12.20 and 2.7 kn is the slow end of 4a.13.

## The README's items in this file's scope

**4a.1 The break.** Lean: about 12.55, range 12.45–1.05. Confidence medium that it is after 12.40, medium-low for the minute.
- Decisive for positions:
  - From Tizard's place the run is 1.2–1.33 nm (P6, P32). At James's 1.4–1.5 kn with a dying wind that takes 50–57 minutes, so 12.50–12.57.
  - Only the logged 2.5 kn gives 12.30–12.35, and EA24 shows the logs' speeds are not consistent with their own distances.
- P7's 12.40–12.45 rests on 1.8 kn and on two "twenty minutes" that do not time her break (P7).
- I agree with the hour check (evidence-hour 4a.1).

**4a.10 The Téméraire.** Lean: P29 and EC10–EC13: right astern within about a ship's length from about 12.15, yawing to keep there, then out onto the Victory's starboard quarter at the Victory's own first fire. Confidence medium-high.
- chrono's 0.045 nm right astern from 12.15 is the right shape. Its sheer-out minute rides on 4a.6 (point 7 above).
- The British Neptune: astern and close. Lovell p. 46 weighs against the 0.3 nm chrono gives her (P23). Low-medium.

**4a.12 How far off the first gun.** Lean: on the site's frame the Fougueux is 1.42 nm off at 144°, 79° on her starboard bow, at 12.05. That is right for the model given Tizard (high for the geometry).
- The true distance is low: Tizard's distance for the lee column's head is the weak figure (EA24), and it would grow if the Royal Sovereign stood nearer the line.
- James's two miles is the Royal Sovereign's (EC18).

**4a.13 The Royal Sovereign's minute.** Lean: through at 12.15–12.20 fleet. Confidence medium.
- From Tizard's 0.89–0.90 nm, 12.17 needs 3.2 kn, which fits Corbett's "about 3 at the finish" (EA23) and her late studding sails and royals (P13).
- 12.20 needs 2.7 kn. chrono's 12.20 is the slow end and is sound.
- D6's move of the first gun is not needed (P13).

**4a.16 The move to port.** Lean: her course held toward the head of the centre, the van on her port bow, until the van's fire on her; then a bear-up of about 10°–15° about 12.20–12.30, by the committee's own sentence (P4); then the hard swing at the last (P22).
- Confidence medium for the bear-up after the van's fire and the late swing. Low for any haul to port beyond the crab's dropping, with no degrees or minutes.
- Where the bear-up starts is weakly bounded. Prigny's own plan starts the curve two or three ship-spacings from the line (P24). chrono's bear-up at 12.30 starts 0.56 nm from the Bucentaure. A later or gentler bear-up, 12.35–12.40 at about 0.3–0.4 nm, would sit between the plan and the Bucentaure's officers' single late swing (P22).
- The README's "third pass" line is right that Desbrière's run must go (P33). Its Héros line (EB25) bears on the followers, not the Victory (P5).

**4b The allied line's curve (D15).** I read the sentence first-hand (D15). It is a moment's state that the admiral corrected by signal, not the line's shape through the hour. Lean: record it in the open doubts and keep scene 3's crescent. Low.

**4b The crab (D2, D18).**
- The 15° crab (hull 064.7°, track 080°) is scene 3's licence. No source asks to keep it or to drop it.
- Lean: keep the track continuous through 12.00 and let the hull and the track meet gradually. Either:
  - keep the crab with no allied drift (D18, the most continuous), or
  - ease the track to the hull over several minutes;

  not chrono's step at 12.00 (point 6). Medium.

## Missing

- **The frigates and the Africa in the frames.** The Euryalus, the Africa, the Sirius and the Pickle are on the site's frame and inside the abeam camera's view (P19). No draft says where the frigates go after 12.00. Blackwood left the Victory as the fire began (Q10). That needs a place for the Euryalus.
- **The committee's minute for the bear-up:** "almost immediately after the enemy's van opened fire" (P4). This is the only source that dates the bear-up against another event.
- **Conor's whole paragraph:** his starboard-tack ships cut astern of the Héros and the Trinidad at about 1.15 (his clock), and the committee identifies one as the Téméraire (P5).
- **The site's Trinidad is already to leeward** of the Bucentaure's line (P11, P21).
- **Lovell p. 46–47:** the start of the Neptune's extract, and the close file of jib-booms over taffrails (P23).
- **The model's bow offset** (P16) and the 25-ship view list (P19): both affect the end frame and the camera facts.

## Other problems

- Wrong page: the Africa's run is in Desbrière p. 211 n. 5, not p. 209 (P33, P4). Cisneros is p. 363, not pp. 363–364 (P21, P22). The Euryalus letter is p. 468 alone (P22). Cajigal's page is printed 362 under a running head of 363 (P25).
- A misreading of James: the Spartiate's 12.59 is keyed to the break, not to the Victory's first fire (P5's note, "For other groups").
- Wrong arithmetic: P28's 0.35 nm should be 0.53 nm. The `BOW` constant of 0.03 nm should be about 0.019 nm (P16, P27).
- A wrong bearing: P11's "Trinidad 0.09 nm at 349°, 0.02 nm to windward" should be 011°, about 0.03 nm to leeward. P21's "a little to windward" is wrong too.
- A misread side: Desbrière's Orion bore off to the north (port), not to starboard (P9).
- A misread clock: the Phoebe's clock is on fleet time, not 10–20 minutes behind it (P30).
- Translation: Magendie's "tous trois serrés" is three ships, not four (P10, P22). Ferrer's "al parecer" was dropped (P31). Villeneuve's "occupait la place du Neptune" carries no "fallen to leeward" (P20).
- Verbatim text: none found beyond short period phrases. The licences scan's verdict stands for this file.

## Sources

- rusi1913-plate = the 1913 Admiralty committee's noon plan, "Position of the ships at noon on October 21, 1805" (reproduced from The Times), in the RUSI Journal 57 (November 1913), page image leaf n118: https://archive.org/details/sim_rusi-journal_1913-11_57_429/page/n118
- lovell = William Stanhope Lovell, *Personal Narrative of Events from 1799 to 1815*, 2nd ed. 1879. The copy holding pp. 46–47: https://archive.org/details/personalnarrativ01love
- The other keys are the draft's own (`positions.draft.md`, "Sources") and those of the evidence checks.
