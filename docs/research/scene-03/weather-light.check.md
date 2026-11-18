# Weather and light, 21 October 1805: independent check

Scene 3 research, session 47: independent check of weather-light.draft.md.

Checker's key: weather-light. Status: done (18 November 2026).

How the check was made. Every page the draft cites in NRS II, Nicolas VII, James III, Corbett, Fraser, Beatty, the Naval Chronicle and Desbrière was found again in the local OCR texts, with the printed page taken from the running heads (NRS II and Desbrière's annexes were mapped page by page; the Corbett and NRS II pages that matter were also read from the page images). The Victory's hourly table (NRS II pp. 183–184) was read again from the page images, rotated and enlarged. The sun was recomputed from scratch by two methods (Meeus ch. 25 with the equation of time of ch. 28, and the day-of-year Fourier series of the NOAA note [noaa-fourier]), and JPL Horizons was queried again by the checker. Scripts and outputs: `C:/Users/User/AppData/Local/Temp/claude/1fecec330312171d/65ccec13-3c7f-41d1-bce7-f143755f36c1/scratchpad/s47/weather-light-check/` (`sunchk.js`, `hz_AIRLESS.txt`, `hz_REFRACTED.txt`), outside the repository.

Totals: 22 claims. Confirmed 12, corrected 8, disputed 2, unverifiable 0. Missing: 9 items.

## Verdicts by claim

**C1. Ship's time, apparent time, UT. Confirmed.**
- Hinks: the page says the log was kept in ship's time, the local apparent time, adjusted at noon when the latitude sight was taken; the draft's paraphrase is fair [hinks1935].
- Arithmetic re-run: at 6°20′ W, LMT = UT − 25.33 min. The equation of time is +15.21 min by Meeus and +15.19 min as implied by Horizons (its local apparent solar time of 5.99930 h at 06:10:06 UT, against LMT 5.74611 h). So LAT = UT − 10.1 min, and 6.00 LAT is 6.10 UT and 5.45 LMT. Confirmed.
- The NRS editor's "great difference in the times" is on p. 141 as cited [nrs2 p. 141]. The Euryalus clock running about three-quarters of an hour ahead of the Victory's refers to the afternoon of the 20th [corbett p. 339n]. Both confirmed.
- Caveat, see C14: Nicolas says no observation was taken at noon on the 21st [nicolas7 p. 151n]. The Prince's "Latitude observed" [nrs2 p. 228] is the only log that records one. So the claim that noon was fixed by a sight that day holds for the Prince, not for the fleet or for the Victory.

**C2. Sun table. Confirmed.**
Checker's own Meeus code gives the same UT, declination, equation of time, altitude and azimuth as the draft's method A to the last decimal shown: for example, 9.00 LAT is 9.10.1 UT, declination −10.611°, altitude 26.90°, azimuth 128.80°.

The checker's own Horizons query (DE441, the same site, the draft's UT times) returned values identical to the draft's Horizons column:

| UT | Airless altitude | Refracted altitude | Azimuth |
|---|---|---|---|
| 06:10:06 | −6.22° | — | 98.56° |
| 06:50:06 | 1.68° | 1.99° | 104.41° |
| 08:10:06 | 16.75° | 16.80° | 117.25° |
| 11:50:06 | 42.95° | 42.96° | 173.28° |

The angular diameter is 1928.85″, so 32.15′ is right.

The second method, the NOAA note's Fourier series [noaa-fourier], is cruder and does not depend on the year. Against Meeus it gives:
- declination 0.24° higher;
- equation of time 0.26 min larger;
- altitudes 0.14°–0.24° higher;
- azimuths up to 0.19° smaller;
- sunrise at 6.26.4 LAT, azimuth 102.2°.

That agreement is within the accuracy to be expected of such a series. The table stands.

**C3. Sunrise against scene 1. Confirmed.**
- Recomputed: upper limb at 6.27.1 LAT (6.37.3 UT), azimuth 102.51°; civil dawn 6.01.1 LAT; nautical dawn 5.31.1 LAT.
- `docs/history-notes.md`, "The setting", line 35, has 06:27 LAT, 06:36 UT and 102.5°.
- The one-minute UT difference is the 14′ difference in longitude (0.93 min). Confirmed.

**C4. The sun's path. Confirmed.**
- At rising the path climbs at 53.2° to the horizon, and the altitude gains 11.7° an hour.
- Azimuth rates, re-run: 9.0° an hour at 6.30–7.00, 9.8° at 7–8, 11.6° at 8–9, 14.2° at 9–10, 17.3° at 10–11, 19.7° at 11–12.
- The sun is at 135° at 9.27.9 LAT and at 150° at 10.25.7. All as stated.

**C5. Wind in the British logs. Corrected (details).**
- *Victory.* Re-read from the page images [nrs2 pp. 183–184], the wind column runs: 1 a.m. NW; 2 WNW; 3 and 4 "—"; 5 "NW by W" (printed over two lines); 6 "—"; 7 NW; 8 to 10 "—" (p. 183); 11 and 12 "—" (p. 184); 1 p.m. WNW. The draft's correction is right: the change to NW is entered against 7 a.m., not 8.
- *Wrong reference.* The "08:00 NW" reading is in dawn-setting §3.1's table (line 378), not in its fact-check item F-19, which lists the directions without hours.
- *Corbett's footnote, wording.* Corbett does not himself call the wind "steady at north-west". He says Thursfield's study assumed it was steady at NW, as the Victory's log gives it to noon, and that this is contradicted by Collingwood, the French reports and most British logs [corbett p. 361n]. The draft should say that it was Thursfield's assumption.
- *Thunderer.* Corbett gives her wind at noon on p. 361n and at 12.15 on p. 377n (both SW by S). The draft gives only 12.15.
- *Bellerophon.* Corbett's "north-east by north", in her sequence W by N, NE by N, NNW, westerly [corbett p. 361n], is almost certainly a misprint or a misreading, since the whole fleet was running east before the wind. The draft repeats it without comment. Probably NW by N (unverified; the log in ADM 51 was not read).
- *Prince.* Her p.m. entry, "Light airs and westerly swell", is on p. 229, not p. 228; the 4 a.m. entry and the observed latitude are on p. 228.
- *Confirmed as cited:*
  - Moorsom's letter: light from the NW all morning, sometimes calm; about noon a light breeze about WSW [nrs2 p. 242].
  - Collingwood's dispatch [nicolas7 p. 212; navchron14 p. 422].
  - Beatty [beatty p. 13, page image checked].
  - James's light breeze from WNW at daylight [james3 p. 389].
  - Nicolas on a very light wind from the NW [nicolas7 p. 151].
  - Corbett's readings of the Prince, Neptune, Dreadnought and Revenge logs [corbett p. 361n].

**C6. Wind in the French and Spanish journals. Corrected (details).**
All the cited passages were found on the pages given:

| Source | Page |
|---|---|
| Villeneuve | 129 |
| Prigny | 142 |
| Dumanoir | 149 |
| Scipion | 155 |
| Cornélie | 159 |
| Héros | 167–168 |
| Magendie | 178 |
| Lucas | 198 |
| Infernet | 205 |
| Rhin | 209 |
| Le Tourneur | 227 |
| Algésiras | 232 |
| Villemadrin | 247 |
| Achille (Quiot) | 266 |
| Argus | 269 |
| Thémis | 275 |
| Montañés | 375 [desbriere-esp] |
| Gravina's staff | 379 [desbriere-esp] |
| Príncipe de Asturias | 384 [desbriere-esp] |

Pages without a key are [desbriere-annexes]. The Thémis's dawn wind reads N.-O., variable to W, consistent with the draft's reading of the image.

Corrections:
- The Aigle's "WSW very faint, the sea swelling from that quarter, fairly fine" comes right after her sighting of the British at daybreak, and before her "À midi" paragraph [desbriere-annexes p. 224; the report opens on p. 223]. It is a dawn-to-morning statement, not a noon one, as the draft has it.
- Lucas's British "before a light breeze from WSW" at 9 is on Fraser p. 113, not p. 112 (p. 112 has his daybreak). The French original is on p. 198 [desbriere-annexes p. 198].
- Not all the witnesses are independent:
  - Le Tourneur commanded the Algésiras, so his report and her journal are one ship.
  - Villeneuve, Prigny, Magendie and Contamine were all in the Bucentaure.
  - Gravina's staff journal and the Príncipe's diary share their wording (the draft notes this one).
  - The Algésiras journal and the Achille report of Lachasse and Clamart (see Missing M2) share whole phrases.

  "More than a dozen independent journals" still holds if counted by ship, about 15 ships, but the count should be made by ship.

**C7. Synthesis and flags. Confirmed.**
- Corbett's summary is on p. 361 as cited [corbett p. 361].
- The re-forming with the wind settling at about W is on pp. 376–377 [corbett pp. 376–377].
- The compass-to-true conversions are right with 21° W: NW = 294°; NW by W = 282.75°; WNW = 271.5°; W = 249°; W by S = 237.75°; WSW = 226.5°; SW = 204°; SW by S = 192.75°; ENE = 46.5°; E by N = 57.75°; E = 69°; E by S = 80.25°.
- Leeward directions follow from them.

**C8. Wind strength. Corrected (pages and one unmarked single source).**
Checked against the texts and confirmed:
- At 4 a.m.: Bellerophon, Defence, Sirius ("light airs and inclinable to calm"), Pickle, Prince, Swiftsure, Phoebe, Naiad.
- At 8: Victory, Barclay (Britannia), Dreadnought, Belleisle, Swiftsure, Africa, Ajax, Naiad, Euryalus.
- Later: Revenge at 9, Africa at 10, Defiance at noon, the Victory p.m., Collingwood's journal [nrs2 p. 202], Ajax at noon, Euryalus at noon.
- James's "mere breath" [james3 p. 397], Magendie's words quoted by the court of enquiry [desbriere-annexes p. 296], the Thémis [p. 275], the Algésiras at 10.30 [p. 233] and the Montañés at 11 [desbriere-esp p. 376].
- The CLIWOC equivalents are as stated [cliwoc]: "light airs" force 1; "inclinable to calm" force 1; "light breeze" force 2; "moderate breeze" force 4; "faible", "faible brise" and "presque calme" force 1; "petit frais" force 4; "bonancible" force 4; "flojo" force 3.
- Beaufort's 1807 key gives "light airs" as the wind that just lets a ship steer, and "light breeze" as 3 or 4 knots "by the wind" (close-hauled) [cliwoc, Appendix I].

Corrections:
- *Polyphemus.* At 4 her log has only "inclinable to calm", without "light airs" [nrs2 p. 292].
- *Mars.* Her "moderate" summary for the a.m. watch ("Moderate breezes and cloudy") is on p. 245, not p. 246.
- *Agamemnon.* Her 21 October entry ("Moderate and cloudy … Light airs and fair … At noon, moderate breezes and fair") is on p. 300, not p. 299.
- *Mars at noon.* "Moderate and rather hazy" [nrs2 p. 246] belongs beside the Revenge's and the Agamemnon's "moderate" noon entries; the draft leaves it out.
- *Unmarked single source.* That the allied line could steer again only when "a small breeze from the W" came "about 8", in time to wear, rests on the Thémis alone [desbriere-annexes p. 275]. It is not marked single source, here, in C10 or in "For the scene". The wear signal itself at about 8 to 8.30 is well attested; the moment the breeze returned is not. At most medium.

**C9. British speeds. Confirmed.**
- *Victory.* The K and F columns, re-read from the images: 1 a.m. 2k 6f; 2, 2k 6f; 3, 3; 4, 2k 4f; then 3 knots every hour from 5 to 11 [nrs2 p. 183, and p. 184 for 11]; noon 2k 4f [nrs2 p. 184].
- The NRS editor's "two and a half knots" [nrs2 p. 142] matches.
- James: "three knots" [james3 p. 391] and "scarcely a knot and a half" at 12.20 [james3 p. 397].
- Nicolas: a mile and a half an hour [nicolas7 p. 151].
- Corbett's footnote on the ships' speeds [corbett p. 378n].
- Villemadrin's "2 nœuds 1/2" [desbriere-annexes p. 247].

All verified.

**C10. Allied speed. Corrected (one page).**
Pickle's "lying to" at noon is on p. 318, not p. 317 (p. 318 begins just before the noon entry). Everything else verified:
- Spartiate at 6.10 [nrs2 p. 249];
- James p. 391;
- Defence [nrs2 p. 262] and Entreprenante [nrs2 p. 320];
- Villemadrin's "mettre en panne" [desbriere-annexes p. 247];
- the Scipion's centre "toujours en panne" [desbriere-annexes p. 155];
- the Thémis [desbriere-annexes p. 275];
- the Conqueror officer on main topsails to the mast [fraser pp. 103–104n].

As in C8, the 8 a.m. breeze is a single source.

**C11. The swell. Corrected (pages).**
Corrections:
- The Prince's "Light airs and westerly swell" is on p. 229, not p. 228.
- Fraser's English Lucas has the swell from the south-west on p. 91, not p. 90 [fraser p. 91].
- The Rhin's afternoon "grosse houle du S.-O." is on p. 210; her a.m. entries are on p. 209.

The rest checks:
- Euryalus [nrs2 pp. 149–150]; Bellerophon [nrs2 p. 272]; Swiftsure [nrs2 p. 282]; Spartiate [nrs2 p. 249]; Belleisle [nrs2 p. 238]; Beatty p. 13.
- James [james3 p. 394], quoted in Nicolas [nicolas7 p. 151], so not a second witness.
- The court of enquiry: by all the journals the wind was very weak and the swell from the west very strong [desbriere-annexes p. 296].
- Magendie [desbriere-annexes p. 178]; Lucas for the evening of the 20th [desbriere-annexes p. 197]; the Aigle [desbriere-annexes p. 224]; Contamine [desbriere-annexes p. 134]; the Scipion [desbriere-annexes p. 155]; Villemadrin [desbriere-annexes p. 247].
- The NRS editor's "forerunner of a gale" [nrs2 p. 142]. The editor writes it of the time after the action, not of the morning.

The conflict between W, WSW and SW is recorded correctly, and the choice is argued. Extra witnesses the draft did not use are in Missing M9.

**C12. What the swell did. Confirmed.**
- Magendie's own text, before the enquiry quoted it: the ships close-hauled lacked air to steer and the sea, taking them on the beam, threw them to leeward [desbriere-annexes p. 179]. The draft cites only the enquiry's quotation [desbriere-annexes p. 296]; add p. 179.
- Dumanoir [desbriere-annexes p. 150]; James's causes [james3 p. 390]; Contamine on the rolling [desbriere-annexes p. 135]; Gicquel des Touches [fraser p. 192]; James on the Victory carried on by the swell [james3 p. 397]. All verified.

**C13. Sea surface. Confirmed.**
- James's "the sea smooth" [james3 p. 394].
- The Montañés at nightfall on the 20th: fresh westerly, "mar picada", and the lower-deck port shut against the seas at 12 [desbriere-esp p. 375].
- The reading (glassy at force 1–2) is an inference and labelled as such.

**C14. Cloud, haze, sun at noon. Disputed.**
The noon sun is in dispute:
- The draft infers from the Prince's "Latitude observed, 36° 05′ N" [nrs2 p. 228] that the sun was clear at noon, and "For the scene" says "the sun out at noon (a noon sight was taken)".
- Nicolas, footnoting the Victory's noon bearing of Cape Trafalgar (E by S, eighteen or twenty miles), writes: "Scarcely any two Ships' Logs agree in the Bearings and Distance at Noon on the 21st, and no Observation was taken" [nicolas7 p. 151n].

Both readings: the Prince records an observed latitude; Nicolas, reading the logs in 1846, says no observation was taken (most likely meaning the Victory, possibly the fleet in general). The noon sun is therefore attested by one log, and denied in general terms by one careful editor. Keep "sun out at noon" as single source, medium at most, and quote both.

Page corrections:
- Mars at 4 ("light winds and cloudy") is on p. 245, not p. 246.
- Agamemnon ("fair") is on p. 300, not p. 299.
- Pickle p.m. ("clear") is on p. 318, not p. 317.
- Sirius at noon ("Light breezes and hazy") is on p. 314, not p. 313.

The rest checks:
- Barclay (Britannia) [nrs2 p. 213]; the Britannia's master [nrs2 p. 211].
- Royal Sovereign [nrs2 p. 199]; Defiance [nrs2 p. 253]; Colossus [nrs2 p. 265]; Leviathan [nrs2 p. 267]; Achille [nrs2 p. 270]; Minotaur [nrs2 p. 275]; Conqueror [nrs2 p. 258]; Entreprenante [nrs2 p. 320].
- The Héros [desbriere-annexes p. 167] and the Rhin [desbriere-annexes p. 209].
- The Montañés [desbriere-esp p. 375]; Gravina's staff [desbriere-esp p. 379]; the Príncipe [desbriere-esp p. 384].
- Corbett's "soft serenity" is on **p. 360**, not p. 359. The page image shows that chapter XXIV opens on p. 360, with the number at the foot [corbett p. 360].

**C15. Rain, squalls, fog. Corrected (citation).**
- The Tonnant's "Fresh breezes with rain" is on p. 237, which is missing from the draft's page list [nrs2 p. 237]. Thunderer's is on p. 291.
- Barclay [nrs2 p. 213], Dreadnought [nrs2 p. 235], Bellerophon [nrs2 p. 272], Minotaur [nrs2 p. 274] and Collingwood's journal [nrs2 p. 202] all verified.
- A search of the French annexes for "pluie", "grain" and "brume" found no rain, squall or fog after daybreak on the 21st. The hits are for the 18th–20th, or for the Héros on the 23rd [desbriere-annexes p. 171]. The absence stands.

**C16. Visibility and the land. Disputed.**
The distance at which the fleets saw each other at daybreak is reported more widely than the draft's "about 9–12 nautical miles":
- Collingwood's dispatch: the enemy was "discovered six or seven miles to the eastward" at daylight [nicolas7 p. 212; navchron14 p. 422; one document].
- Moorsom (Revenge): at daylight the enemy bore E by S "about six or seven leagues" [nrs2 p. 242]. That is about 18–21 miles, probably too far, and written ten days later.
- The Victory's log: 10 or 12 miles at 6 [nrs2 p. 183]; 10 or 11 in Nicolas's copy [nicolas7 p. 153n]; 9 miles at 8.
- Corbett reads the Victory's log as "some nine miles" at daybreak [corbett p. 360].
- James: not more than 10 or 12 miles [james3 p. 389].

Readings: 6–7 miles (Collingwood), 9 (Belleisle; Corbett), 10–12 (Victory, Browne, James), 12 (4 leagues: Neptune, Britannia), 18–21 (Moorsom). On the allied side: 4–5 miles (Gravina's staff) to 3½ leagues (Dumanoir).

Choice: for the Victory, 9–12 miles, because her own log, Browne and James agree and Collingwood was further south in the lee column. The scene's "9–12" should be given as the Victory's distance, not as the fleets' general distance, and Collingwood's 6–7 should be recorded. Visibility was at least 12 miles, since the Pickle had the enemy at 4–5 leagues at 8 (Missing M4). Confidence: medium for the distance, high for "the fleets in plain sight".

The land:
- Nicolas gives the Victory's noon bearing of Cape Trafalgar as E by S, eighteen or twenty miles, with the warning above [nicolas7 p. 151]. Add it.
- All the other bearings cited are verified, among them Africa SE 8–9 leagues at 6 [nrs2 p. 297], Euryalus at 11.40 [nrs2 p. 149], Neptune [nrs2 p. 232], Prince [nrs2 p. 228], Defence [nrs2 p. 262], Polyphemus [nrs2 p. 293], Leviathan [nrs2 p. 267] and Defiance [nrs2 p. 253]. The Swiftsure's ESE 4–5 leagues runs over the foot of p. 282.

**C17. Lit side by heading. Confirmed.**
Re-computed independently with the cosine factor cos(alt)·cos(az − normal):
- heading 000°: starboard 0.97, 0.85, 0.49, 0.25, 0.09 at 6.40, 8, 10, 11 and 11.40; stern 0.25 to 0.73;
- heading 180°: port 0.97 to 0.70 at 9;
- heading 047°: bow lit until 9.36;
- heading 058°: bow lit until 10.19;
- heading 069°: bow lit until 10.56;
- heading 340°: astern at 11.00, port side 0.13–0.17 at 11.30–11.40;
- heading 195°: port 1.00 to 0.43 at 11.00.

One wording: on 047° the starboard factor is 0.84–0.90 only until about 9.00. It is 0.81 at 10.00 and 0.69 at 11.00, so "all morning" overstates it.

**C18. View axis and shadows. Corrected (one number).**
- Offsets, the 30° time (8.15) and the 45° time (9.28) are confirmed, and so are the shadow azimuths.
- The shadow length at 6.40 is given as 34 from the geometric altitude (1.69°). For light on the sea the refracted altitude, 1.99° (the draft's own table), is the one that counts, giving about 29. At 7.00 it is about 10.0, not 10.3. From 7.30 the values are unchanged.

**C19. Allied headings. Corrected (one range).**
- *Larboard tack.* Wind W to WNW magnetic, close-hauled at six points and a point off, gives N by W to N by E magnetic, 328°–350° true. Confirmed. James's "a point, or rather more, off the wind" is on [james3 p. 391]; Corbett's six points are in his diagram key [corbett p. 377].
- *Starboard tack.* The draft writes "S by W to SSW magnetic, about 181°–204° true". These do not match:
  - 181°–204° true is SSW to SW magnetic, close-hauled at six points;
  - S by W to SW by S magnetic, a point off the wind, is about 170°–193° true.

  Use one or the other. The 195° check heading in C17 is inside both.

**C20. Sun against the allied line at dawn. Confirmed (with a sensitivity note).**
- Recomputed: at 11 miles on 080.25° true, with a north–south line 5 miles long, the ends bear 68.1° and 93.4°, and the sun at 102.5° is 9° right of the south end.
- The result depends on the distance: at 12 miles 10°; at 9 miles 6°; at Collingwood's 6–7 miles about 0°.
- Medium is right. Say "a few degrees to about 10° right of the southern end".

**C21. James on the sun on the allied sides. Confirmed.**
- The words are on [james3 p. 394].
- Nicolas reprints them [nicolas7 p. 151], which is not an independent witness.
- Low confidence for the detail is right.

**C22. Sails and light. Confirmed.**
- Re-derived: on the larboard tack, the normal of the windward face points to heading − yard angle − 90°. With headings 330°–000° and yards at 35°–45° from the keel this gives 195°–235°, lit once the sun passes 105°–145° (6.44 to 10.08 LAT).
- For the British forward faces, a normal between 058° and about 080°–090° gives a lit forward face until the sun passes 148°–170°, about 10.19–11.30.
- James supports studding sails "on both sides" in the Victory at 12.20 [james3 p. 397]. The Téméraire had hers on the larboard side only [nrs2 p. 219], so not every ship did the same.
- Medium is right.

## Missing

- **M1. A period eye on the eastern horizon at 8 a.m.** Barclay (Britannia) wrote at 8: "Eastern horizon beautifully adorned with French and Spanish ensigns" [nrs2 p. 213].
  - It is a primary visual remark on the hero view, missed by the draft's "Not found", which says no eyewitness remark on the light was found.
  - It also conflicts with James, who has the allied ships hoist their ensigns only when the firing began at noon [james3 p. 394, as quoted in nicolas7 p. 152].
  - The flags note should record both: an eyewitness at 8 a.m. against the historian at noon.
- **M2. A second French witness to the breeze reaching the rear first.** The Achille's report by enseignes Lachasse and Clamart [desbriere-annexes pp. 262–263] says:
  - at daybreak the wind was WSW "petit frais", the weather fine, and the British were sighted to the SW at four leagues;
  - at 10 the van was becalmed and could hardly steer, while the rear already had the breeze rising from the SW.

  This adds a direction (SW) and a time (10) to the Algésiras's 10.30 [desbriere-annexes p. 233]. The two texts share phrases, so they are not fully independent.
- **M3. The Formidable's log table, from the van.** As quoted by the court of enquiry, the winds were variable and very weak and the sea swelling [desbriere-annexes p. 296].
- **M4. More data on visibility.**
  - The Pickle at 8 had the enemy east at 4 or 5 leagues, 12–15 miles [nrs2 p. 317].
  - The Thémis says she sighted the British "à une grande distance" at daybreak [desbriere-annexes p. 275].
  - Moorsom's six or seven leagues (C16).

  Ships' rigs were visible beyond 12 miles in the morning haze.
- **M5. The reverse view, for the scene.** The allied journals give where the British lay at daybreak:
  - WSW to SW (Lucas [desbriere-annexes p. 198]);
  - SW (the Aigle [desbriere-annexes p. 223]; the Achille [desbriere-annexes p. 263]);
  - NW (the Cornélie [desbriere-annexes p. 159]);
  - W to WNW, or W to NNW (Gravina's staff [desbriere-esp p. 379]; the Príncipe [desbriere-esp p. 384]).

  From the allied line the British were down-sun, with the low sun behind the viewer. Their bows and starboard sides (C17) faced the light, so the allies saw a fully lit fleet coming down, the opposite of the British view of the allies. The draft gives the geometry but not this plain statement.
- **M6. Land flaws.** James lists "the partial flaws from off the land" among the causes of the crescent [james3 p. 390]. It is the only source read that speaks of puffs off the coast. James is secondary and gives no source; record it as such.
- **M7. The nautical day.** The Hinks page quotes the 1913 Admiralty committee: in 1805 the log day ran from noon to noon, twelve hours ahead of the civil day [hinks1935]. NRS II prints "a.m." before "p.m." under the civil date (the Victory's table runs A.M. 1–12, then P.M. 1–12, with the battle in the p.m.). So all the "a.m." entries the draft uses are the morning of the civil 21st. C1 should say so, so that no reader shifts an entry by twelve hours.
- **M8. The Spanish "cuadrantes".** No period manual was found here either. 19th-century Spanish naval usage in *Naufragios de la Armada española* (1867) fits the draft's reading, first quadrant = NE and second = SE:
  - the trade-wind "brisa" ceasing "por el segundo cuadrante" [naufragios p. 120];
  - a ship lying to with her head SE in a fresh wind "del primer cuadrante" [naufragios p. 140].

  This is weak support (usage, not a definition), but better than none.
- **M9. Extra witnesses for the westerly swell, not cited in C11.**
  - Collingwood's journal, the latter part of the afternoon: "with a heavy swell from the westward" [nrs2 p. 202];
  - the Bellerophon p.m. [nrs2 p. 272];
  - James at daylight, a "heavy westerly swell" [james3 p. 389];
  - Nicolas, a "heavy ground swell from the Westward" [nicolas7 p. 151] (secondary).

## Other problems

- **Page errors**, collected from above. None changes a fact.

  | Item | Draft has | Correct | Claim |
  |---|---|---|---|
  | Prince, p.m. | nrs2 p. 228 | p. 229 | C5, C11 |
  | Mars, a.m. | nrs2 p. 246 | p. 245 | C8, C14 |
  | Agamemnon | nrs2 p. 299 | p. 300 | C8, C14 |
  | Pickle, noon and p.m. | nrs2 p. 317 | p. 318 | C10, C14 |
  | Sirius, noon | nrs2 p. 313 | p. 314 | C14 |
  | Tonnant | missing | p. 237 | C15 |
  | Corbett, "soft serenity" | p. 359 | p. 360 | C14 |
  | Fraser, Lucas on the swell | p. 90 | p. 91 | C11 |
  | Fraser, Lucas at 9 | p. 112 | p. 113 | C6 |
  | Rhin, afternoon | p. 209 | p. 210 | C11 |
  | Magendie's own words | p. 296 only | add p. 179 | C12 |
- **Confidence too high.**
  - "Visibility (high)" in "For the scene" with "about 9–12 nautical miles" should be medium for the distance (C16).
  - "Sky (medium) … the sun out at noon (a noon sight was taken)" should carry Nicolas's contrary note (C14).
  - The bullet on the allied line becalmed until "a small westerly breeze came about 8 (just in time to wear)" is marked medium–high, but the breeze at 8 is one journal, the Thémis: single source, medium.
- **Attribution.** "Steady at north-west" is Corbett's description of Thursfield's assumption, not Corbett's own reading of the log (C5).
- **Uncritical repetition.** Corbett's Bellerophon "NE by N" should be flagged as a probable misprint (C5).
- **Inconsistent magnetic and true values** in C19's starboard-tack range.
- **Quotations.**
  - Every quotation was checked against its source. All are period or pre-1925 (Corbett 1910, Fraser 1906, NRS 1900, James 1902 edition, Nicolas 1846, Desbrière 1907, Beatty 1807) and under 25 words.
  - "celajería" is the draft's normalisation of the OCR's "celagería". "Horizontes fostos" is the OCR reading (the draft says the image was not checked).
  - No wording too close to a modern text was found. CLIWOC's modern Beaufort descriptions ("scaly ripples", "glassy wavelets") are paraphrased in a few words, and Hinks (1935; died 1945) is paraphrased.
- **Computations.** All were re-run, as above. Only the shadow length at 6.40 needs changing (C18).

## Sources

New keys used in this check (all others as in the draft or in `docs/research/trafalgar-order-of-battle.md`):
- **noaa-fourier**: NOAA Global Monitoring Laboratory, "General Solar Position Calculations" (PDF note), the Fourier series for solar declination and the equation of time from the day of the year (the series is usually credited to J. W. Spencer, 1971; that attribution was not checked here). Used only as a crude second method, independent of the Meeus code. <https://gml.noaa.gov/grad/solcalc/solareqns.PDF>
- **horizons-check**: JPL Horizons, DE441, observer table for the Sun from the geodetic site 6.333333° W, 36.166667° N, 0 m, at JD 2380615.757014 to 2380616.007014 (UT), quantities 2, 4, 13, 34, airless and refracted. Queried again by the checker on 18 November 2026 through <https://ssd.jpl.nasa.gov/api/horizons.api>. Outputs in the scratch folder named at the top.
- **naufragios** (existing key, new to this note): *Naufragios de la Armada española*, Madrid 1867, pp. 120, 140. <https://archive.org/details/bub_gb_0NFSAAAAcAAJ>
