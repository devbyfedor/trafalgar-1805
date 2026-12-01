# Smoke, fire and the light at noon

Scene 4 research, session 84 (1 December 2026), A1 part 1, group (d). Status: draft, not yet checked (the independent check and the rulings are A1 part 2).

Conventions. Times are each source's own clock, with fleet time beside them by scene 3's offsets (history-notes, "Clocks and the date line"; `research/scene-03/signals.md` C1): the Victory's clock 25–35 minutes slow at noon, the Euryalus about 10 minutes fast, the French and Spanish journals within about 10 minutes of fleet time and standing as logged, Lucas's (Redoutable) 45–50 minutes slow. The sun is computed for 36°10′ N 6°20′ W with scene 3's method A (`research/scene-03/weather-light.md` C2), which reproduces scene 3's table to 0.01° at 11.30, 11.40 and 12.00; fleet time is taken as local apparent time (scene 3's licence, low to medium). Bearings and azimuths are true; logged winds are magnetic, true = magnetic − 21°. Distances in nautical miles (nm). Scene 3's weather research (history-notes, "Weather and light through the morning", "Wind, swell and sea", "The light on the ships and the views"; `weather-light.md` C1–C29) is the base; this note adds the hour from 11.40 to about 12.45, the smoke and the fire. Quotations are short phrases from public-domain period texts where the wording is the evidence. Nothing here comes from films; paintings are used only as their museums' pages describe them.

## For the scene

- **The sun, all scene (high, computed).** About 43° up through the whole hour, 42.2°–43.2°, highest at 12.00; its azimuth swings from 173° at 11.40 through due south at 12.00 to 193° at 12.40, about 1.7° every five minutes. Shadows are short, about 1.07–1.10 times an object's height, falling to the north (353° at 11.40, 000° at 12.00, 013° at 12.40) (S1).
- **The Victory's lit side (high, geometry).** On a heading between 058° and 090° her starboard side takes 0.52–0.73 of full light all hour (the sun on her starboard beam to quarter), her stern little to half, her bow none: the camera on her starboard side has the sun above and behind it, as the brief has it. Her sails' after faces, the ones the camera sees, take the sun too from noon (S2).
- **The allied line's sides (high, geometry).** Ships heading 350°–010° turn their west (port) sides to the Victory, in shade or a raking light (0.00–0.29) all hour, while their sterns face the sun (0.68–0.74). So the allied centre reads dark on the side toward the camera, its sterns and the sunward edges of its sails bright (S2).
- **The Royal Sovereign beat, looking SE (medium-high, geometry).** On a view axis of 135° the sun stands 38°–52° to the right and 43° up, outside a frame ±30° wide; on 150°, 23°–37° right. The sea's bright glitter under a sun 43° high lies far below the horizon, close to a low camera (S3), not at the horizon behind the ships: the Royal Sovereign at about 1 nm stands against a bright, hazy, low sky and a pale sea that reflects it, her near (port) side in shade and her sails lit from behind, not against a glitter path. If the brief's "dark against the glitter" is wanted, it needs a view nearer the sun's azimuth or a higher camera; part 2 and A2 to choose.
- **Weather (medium).** A "misty sun-shiny" noon (Robinson, a Euryalus midshipman): broken cloud, the sun out much of the time, a hazy horizon all round; light airs dying toward calm after the firing began; the sea smooth, "like a mill-pond", over a heavy swell from the west (S4–S6).
- **Beat 2, the first gun (medium-high).** One puff of white smoke from the Fougueux, small at 1.5–2 nm, then others along the rear; the allied colours breaking out with it (others.draft.md O12). A single gun's smoke is a small, quickly spreading cloud at the muzzle; it hangs (S7, S9).
- **Beat 3, the Royal Sovereign (medium).** Her raking broadside into the Santa Ana's stern and her starboard broadside at the Fougueux: two banks of white smoke along her sides, rolling over the gap between the two ships in the near calm; within minutes the lee column's fight is wrapped in smoke so thick that Collingwood could not tell what other ships were doing; the masts stand above it (S8, S10).
- **Beat 4, under fire (medium-high).** First single guns from the ships ahead of the Victory, one at a time to find the range, the shot falling short into the sea, then alongside, then over, until one went through her main topgallant sail; then seven or eight ships fire broadsides. Their smoke comes out of their ports on the side toward her and drifts back over and beyond their own hulls to leeward (east), away from the Victory, and hangs; the frigates to leeward of the line were blinded by it. So from the Victory the allied ships stand in front of their own smoke, which thickens behind and among them; the hulls drop into it, the masts and colours stay above it (S8, S10, S11). The Victory does not fire, except one starboard bow gun that went off by accident, a single puff on the camera's side (S12).
- **Flashes (low; licence).** No period text read describes a gun's flash in daylight at a distance. Witnesses describe flashes seen through smoke at close range (S13). Keep flashes small and brief, at the muzzle, inside the first billow of smoke; at 1 nm and beyond, mostly invisible in noon light (the brief's own limit).
- **Splashes (medium for the fact, low for the look).** Shot falling short into the sea is in Lucas, Beatty and James; no period text gives the height or form of the splash (S14).
- Avoid:
  - grey-black or brown smoke like a modern fire; black-powder smoke is white to pale grey (S9);
  - smoke drifting west toward the camera from the allied line: it went east, to leeward (S11);
  - a strong breeze tearing the smoke away: the wind died after the firing began (S5);
  - a bright glitter path at the horizon under the noon sun behind the ships (S3);
  - long shadows or a low golden light: the sun is 43° up (S1);
  - lightning-like or orange fireball flashes; sparks (the brief's forbidden list);
  - breaking whitecaps: the sea was smooth between the swells (S6).

## Findings

### The sun and the light

**S1. The sun from 11.30 to 12.50 (computed).** Method A of scene 3 (the NOAA/Meeus low-precision Sun; hour angle from apparent time), refracted altitude, true azimuth; script outside the repository (`scratchpad/work/d-others/sun.mjs`). It gives 42.67°/169.96° at 11.30, 42.96°/173.28° at 11.40 and 43.20°/180.00° at 12.00, scene 3's table to the hundredth.

| Fleet time (LAT) | Altitude (refracted) | Azimuth (true) | Shadow length per unit height, toward |
|---|---|---|---|
| 11.40 | 42.96° | 173.3° | 1.07, 353° |
| 11.45 | 43.07° | 175.0° | 1.07, 355° |
| 11.50 | 43.14° | 176.6° | 1.07, 357° |
| 11.55 | 43.18° | 178.3° | 1.07, 358° |
| 12.00 | 43.20° | 180.0° | 1.07, 000° |
| 12.05 | 43.18° | 181.7° | 1.07, 002° |
| 12.10 | 43.13° | 183.4° | 1.07, 003° |
| 12.15 | 43.06° | 185.1° | 1.07, 005° |
| 12.20 | 42.95° | 186.7° | 1.07, 007° |
| 12.25 | 42.82° | 188.4° | 1.08, 008° |
| 12.30 | 42.66° | 190.0° | 1.09, 010° |
| 12.35 | 42.47° | 191.7° | 1.09, 012° |
| 12.40 | 42.25° | 193.3° | 1.10, 013° |
| 12.45 | 42.00° | 194.9° | 1.11, 015° |

Apparent noon at 12.10 UT; equation of time +15.25 min; declination −10.66°. If fleet time ran 10 minutes off apparent time (scene 3's licence), the azimuth moves about 3.4° and the altitude less than 0.3°. Confidence: high for the computation; low to medium for fleet time = apparent time.

**S2. Which sides are lit (plain geometry).** Light on a vertical face = cos(altitude) × cos(sun's azimuth − the face's outward normal), 0 when negative.
- The Victory on 058°, 075° or 090° (her heading is group (b)'s; James has her "steering about east" at 12.20 [james3 p. 397]): starboard side 0.66/0.72/0.73 at 11.40, 0.62/0.70/0.73 at 12.00, 0.57/0.68/0.73 at 12.20, 0.52/0.65/0.72 at 12.40; stern 0.31/0.11/0.00 at 11.40 rising to 0.53/0.35/0.17 at 12.40; bow 0 (0.09 on 090° at 11.40). Her port side is in shade all hour.
- Allied ships heading 350°, 000° or 010° (scene 3's drawn heads for the centre about 350°): west (port) side 0.04/0.00/0.00 at 11.40, 0.13/0.00/0.00 at 12.00, 0.21/0.09/0.00 at 12.20, 0.29/0.17/0.04 at 12.40; sterns 0.68–0.74 all hour.
- Sails: the British ran with the wind on the larboard quarter, the after faces of their square sails turned about W to SW; with the sun at 173°–193° those faces are lit from noon (scene 3's C22 had them taking the sun between 10.20 and 11.30). The allied close-hauled sails' faces toward the British (SW to SSW, scene 3) are lit.
- Confidence: high for the geometry; medium for the headings.

**S3. Where the glitter lies under a noon sun (geometry with a modern sea-surface statistic).** On a flat sea the sun's reflection lies at the sun's azimuth and as far below the horizon as the sun is above it: 43° down, a few metres in front of a camera near the water. Waves spread it: a glint at the horizon needs facets tilted about 21.5°. In light airs (force 1–2, a wind of 1–3 m/s) the mean-square slope of the sea surface is about 0.008–0.018 by Cox and Munk's measurements (σ ≈ 5°–8°), so facets of 21.5° are rare (about three to four standard deviations): the glitter is a bright patch spread over roughly 25°–60° below the horizon, under the sun and close to a low camera, with only scattered glints toward the horizon [cox-munk-1954]. A long swell tilts large areas by a few degrees only and does not change this. So at noon the horizon under the sun is bright with haze and sky, not with glitter. Confidence: medium-high (the geometry is exact; the slope statistic is modern and for open-ocean winds, applied here as an estimate).

### Weather at noon

**S4. The weather columns at noon and in the first part of the afternoon.** British logs: the Victory p.m., light airs and cloudy [nrs2 p. 184]; the Euryalus at noon, light winds and a great swell from the westward [nrs2 p. 150]; Collingwood's journal, the first and middle parts of the afternoon light winds inclinable to calm, a heavy swell from the westward [nrs2 p. 202]; the Téméraire p.m., variable light winds [nrs2 p. 219]; the Defiance at noon, light airs inclinable to calm, then light breezes and hazy [nrs2 p. 253]; the Revenge at noon moderate breezes and clear, p.m. light breezes and clear [nrs2 p. 241]; the Prince at noon took a latitude [nrs2 p. 228]; the Mars "rather hazy", the Belleisle light airs and hazy with a heavy swell, the Sirius hazy, the Conqueror cloudy with no observation (scene 3, C8 and C14). The Royal Sovereign's journal: at noon "do. weather", fine [nrs2 p. 199]. New eyewitness, from memory in 1858: Hercules Robinson of the Euryalus remembered "the beautiful misty sun-shiny morning", "the sea like a mill-pond, but with an ominous ground-swell rolling in from the Atlantic" [robinson p. 205]. Reading: broken cloud, the sun out much of the time (the Prince's sight, Robinson), haze on the horizon all round, no rain. Confidence: medium (as scene 3), Robinson adding a witness for sun and haze together.

**S5. The wind at noon: light, westerly, backing toward WSW, dying toward calm once the firing began.** Scene 3's synthesis stands: weight of the morning W to WNW by compass, backing toward WSW by compass (about 227° true) by noon; British force 1–2 by noon (C5–C8). For this hour: Moorsom's light WSW breeze about noon [nrs2 p. 242]; the Thunderer's SW by S at noon or 12.15 [corbett pp. 361n, 377n], single source; James: since the firing began the wind had gradually died away to a mere breath, and the Victory was carried on by the swell and the remains of her way [james3 p. 397]; Contamine: the calm kept the thick smoke from clearing [desbriere-annexes p. 135]; Magendie: the winds very light ("très petit frais") [desbriere-annexes p. 180]; the Victory's p.m. wind column (WNW, WSW, West and southerly points are legible in the OCR of the table, not their hours) [nrs2 pp. 184–185]. The Encyclopaedia Britannica of 1778 records the seamen's belief that a continued cannonade brings on a calm [eb1778]; the belief, not the physics, may lie behind some witnesses' timing. Flags: streaming toward about NE to ENE (047°–058° true) with the wind at W by S to WSW by compass, slack much of the time (scene 3 C7). Confidence: high for "light and dying"; medium for the direction.

**S6. The swell and the sea's surface.** Scene 3 settles it: a long, heavy swell from about WSW true (230°–250°), height and period never recorded, the British running nearly before it and the allied ships rolling heavily on the beam; the sea smooth between the swells, no whitecaps (C11–C13). New for this hour: Robinson's "ominous ground-swell rolling in from the Atlantic" with the sea "like a mill-pond" [robinson p. 205]; Contamine: the swell that made the allied ships roll lessened the accuracy of their fire [desbriere-annexes p. 135]; Magendie: the ships rolling much from the sea on the beam [desbriere-annexes p. 180]. Confidence: high for heavy, westerly, long; size a licence.

**S6a. The sea's colour under a high sun (physics; no period description found).** No witness read describes the sea's colour that day. By physics: looking down near the camera, the water reflects only a few percent of the sky and its own deep colour shows, the clear blue of open Atlantic water; toward the horizon the reflection rises steeply at grazing angles and the sea takes the colour and brightness of the hazy sky near the horizon, pale and greyish; under broken cloud the sea shows darker and lighter patches as the cloud's reflections and shadows pass. This is general optics, not evidence of the day; a licence for the painting, in keeping with scene 1's sea. Confidence: medium for the physics; not found for the day.

### Black-powder smoke

**S7. The first gun and single guns: separate puffs, fired to find the range.** The Fougueux opened "by signal" a fire on the Royal Sovereign [james3 p. 394]; the San Agustín hoisted her colours and fired one gun just before the firing began [ferrer p. 158] (scene 3). On the Victory, the ships ahead fired "only one gun at a time, to ascertain whether she was yet within their range", repeated by eight or nine of them, until a shot passed through her main topgallant sail and they opened their broadsides [beatty p. 25]; James: the Bucentaure fired a shot that fell short; two or three minutes later a second fell alongside, a third went over, others the same, until one went through the main topgallant sail; a minute or two of silence; then seven or eight ships opened fire together [james3 p. 397]. Lucas: at 11.45 by his clock (about 12.30–12.35 fleet) the Bucentaure and her second ahead began firing on the Victory, and he saw that their shots carried too low and fell into the water [desbriere-annexes p. 199]. So beat 4 opens with single puffs at intervals of minutes, from different ships, before the line's smoke builds. Confidence: high for the sequence (Beatty, James, Lucas agree in substance); the minutes are group (a)'s.

**S8. How fast the smoke built up and how much it hid.**
- Collingwood's journal: after he raked the Santa Ana and as the Mars, Tonnant and Belleisle broke through, "the smoke soon became so thick" that the handling of other ships could not be made out [nrs2 pp. 202–203].
- James, of the lee column's fight: the smoke, for want of a breeze to carry it off, spread its "murky mantle" over the combatants [james3 p. 396]. A historian's phrase, not a witness's.
- The Royal Sovereign's starboard broadside at the Fougueux had little effect "owing to the distance and the smoke" [james3 p. 395]; the memoir: Collingwood had a gun fired at the Fougueux now and then "to cover his ship with smoke" [collingwood-corr p. 110]. So in the first minutes of her fight the smoke was already enough to screen a ship.
- Contamine (Villeneuve's staff, in the Bucentaure): a thick smoke that the calm kept from clearing often let them see nothing around them [desbriere-annexes p. 135]; Prigny: the Bucentaure constantly wrapped in smoke [desbriere-annexes p. 140]; Maistral (Neptune): a whirl of smoke that the continual fire kept over them and every ship, clearing only at intervals [desbriere-annexes p. 195]; Demay (the brig Furet): the smoke hid Gravina's squadron until it cleared at a quarter past one [desbriere-annexes p. 174].
- Harvey (Téméraire): he stopped firing for a minute or two for fear of hitting the Victory through the thick smoke [nrs2 p. 225]; the Colossus: all view to starboard hidden by the smoke until she found herself alongside a French ship [nrs2 p. 265].
- Robinson: Nelson's late order to paint the masts' hoops so ships could be told "in the smoke, where the hulls could not be seen" [robinson pp. 208–209]: the hulls vanished, the masts did not.
- The doubtful memoir of "Sergeant Guillemard" of the Redoutable, quoted by Fraser, has from the top a thick cloud of smoke more than a league long with masts, rigging, flags and fire above it and flashes piercing it [fraser pp. 179–180]. Fraser himself says its authenticity is doubted and it may be a fiction of the 1820s; not evidence, though it agrees with Robinson on masts above the smoke. Fraser's quotation of a sailor in the Santísima Trinidad seeing ships "magnified" in a dead calm is from Pérez Galdós's novel [fraser p. 270]: fiction, set aside.
- Reading: a ship's first broadside puts a bank of smoke along her side at once; with the wind dying, a line in action is wrapped within minutes; the smoke lies low, about the hulls, so that hulls disappear and masts, yards and colours stand above it; it clears only at intervals. Before 12.40 this is true of the lee column's fight to the SE (from about 12.10) and, from about 12.25–12.30, of the centre's fire at the Victory. Confidence: high for the thickness and persistence; medium for the timing in the scene's hour (most witnesses write of the general action after 12.40).

**S9. Its colour: white to pale grey (chemistry; no period colour word found in the texts read).** No witness read names the smoke's colour; they call it thick ("épaisse") and dense. By its chemistry: black powder leaves about half its mass as solid products, chiefly potassium carbonate, sulfate and sulfide, and its smoke is a dense cloud of their fine particles, white or whitish [koshi-2017; aafs-2010]. A white cloud in a sun 43° high is brilliant where lit and blue-grey in its own shade; seen against the light it is darker in its dense core, bright at its thin edges. James's "murky" describes its effect, not its colour. Confidence: high for white to pale grey (chemistry); not found in period words.

**S10. How high it rose and how it hung.** No measurement or estimate of the smoke's height was found. The witnesses' hulls hidden and masts visible (S8) put the dense smoke at about hull height to the lower yards of a ship of the line, roughly 10–30 m, with thinner smoke above. In a near calm, smoke from a muzzle at the waterline to the upper deck rolls out sideways in a thick bank, rises a little and spreads, and moves only as the air moves. Confidence: low for any number (an inference from what witnesses could and could not see).

**S11. Where it drifted: east, to leeward, onto the allied line and beyond it.** The wind was westerly (S5), so smoke went east. Evidence that it did: the Rhin, a frigate to leeward of the allied line, had the smoke carried onto her and could not make out the movements [desbriere-annexes p. 210]; Fraser, summing the French frigates' reports: all the smoke from the firing line rolled down on the frigates to leeward and blotted out the battle, Captain Jugan of the Hermione losing everything in it from one o'clock [fraser p. 138]. The Encyclopaedia Britannica of 1778 gives the rule of the day: a fleet to windward is cleared of its own smoke and the enemy's sooner, the one to leeward has it carried down upon it [eb1778]. So the allied centre's smoke, fired from its west sides toward the Victory, rolled back over and through its own hulls and rigging and gathered to leeward of it, while the British, coming down from windward, saw the allied ships in front of their own smoke. In a near calm the drift was slow and the smoke stayed about the ships (S8). Confidence: high for the direction; medium for how it looked from the Victory (no British witness of the approach describes it).

**S12. The Victory's one gun.** A few minutes after the enemy opened on her, one of the foremost guns on her starboard side went off by accident; the Polyphemus logged it as the Victory returning fire with a few of her foremost starboard guns about 12.20 by her clock [james3 p. 398]; Beatty: she suffered severely without firing a gun, except one discharged by accident going down [beatty p. 28]. For the camera on the starboard side: one puff from a forward port, early in beat 4. Confidence: high (two sources).

### The fire in daylight

**S13. A gun's flash at noon: no period description found.** Searched for "flash" in NRS II, Nicolas VII, James III, Beatty, Fraser, Collingwood's memoir and Robinson: the hits are night actions, lightning, or close action. At close quarters after 1 p.m. the Bellerophon's fallen main topsail and topgallant sail caught fire "with the flash of the guns", helped by the Aigle's grenades [james3 p. 413]; the 1778 Encyclopaedia warns of sparks and burning matter in the smoke setting sails and rigging on fire [eb1778]; Infernet's men (Intrépide) saw broadside after broadside flash from the ports of the British ships round the Bucentaure later in the day [fraser p. 194]. No witness says flashes could be seen at a mile in daylight. Reading: flashes are a close-range sight; at the painting's distances in a noon sun they are at most a brief spark at the port inside the first billow of smoke. A licence, kept within the brief's forbidden list. Confidence: low (absence of evidence).

**S14. Shot striking the sea and passing through sails.** Lucas: the Bucentaure's and her second's shots at the Victory fell into the water short of her [desbriere-annexes p. 199]; James: the first shot short, the second alongside, the third over [james3 p. 397]; Beatty and James: a shot through the main topgallant sail, the hole seen by the enemy at about a mile and a quarter [beatty p. 25; james3 p. 397]. So the enemy could see a hole in a sail at more than a mile (a topgallant sail of a first-rate is some 15–20 m across; a hole of a ball's size would not be visible: presumably a tear or a larger rent, or the sail flapping). No period text found gives a splash's height, form or a ricochet on the 21st. Confidence: high for the sequence short, alongside, over, through the sail; not found for the splash's look (a licence).

### Paintings, as their museums describe them

**S15. The period paintings' museum pages say little about smoke and light.**
- Turner, *The Battle of Trafalgar* (1822–24, National Maritime Museum, BHC0565): the museum's pages mention billowing smoke, the Téméraire lost in smoke but for her white ensign, a dark heaving sea; the painting runs different hours of the battle together and was attacked for inaccuracy in 1824, James among the critics [rmg-bhc0565; rmg-turner-details]. Not evidence of the noon hour.
- Turner, *The Battle of Trafalgar, as Seen from the Mizen Starboard Shrouds of the Victory* (1806–08, Tate N00480): Tate's page says nothing of smoke or light [tate-n00480]; a secondary page describes gunsmoke filling the upper space [victorianweb-turner].
- Pocock, *The Battle of Trafalgar: Beginning of the Action* (about 1808, BHC0548), one of six made for Clarke and M'Arthur's *Life* (1809): a bird's-eye view from the north-east; the page gives no account of smoke or light; Pocock worked from his annotated drawings and sketch plans and was valued for accuracy [rmg-bhc0548]. His pencil sketch "Victory & San Trinidada", inscribed "at 1 o Clock" (PAD8774), has no description [rmg-pad8774].
- Stanfield, *The Battle of Trafalgar* (1836, United Service Club): it shows about 2.30 p.m.; the 1836 critic praised its truth, nothing on smoke [victorianweb-stanfield].
- Whitcombe, Luny, Dighton, Chambers: no museum page found that describes their smoke or light.
- Reading: the paintings can be looked at by A2 as references (kept outside the repository), but their museum texts give no verbal evidence for this note. Confidence: high that the pages are silent.

## For other groups

- (a) Lucas: the Bucentaure and her second ahead opened on the Victory at 11.45 by his clock, the Redoutable's first gun at 11.45 too [desbriere-annexes p. 199]. The Polyphemus: the Victory fired on by the van about 20 past 12 by her clock [james3 p. 398].
- (a), (c) The hole in the main topgallant sail as the signal for the broadsides [beatty p. 25; james3 p. 397]; the Redoutable's first shot cut the Victory's fore topsail yard (Lucas [desbriere-annexes p. 199]).
- (b) James: when the Bucentaure fired her second shot the Victory was about a mile and a quarter off [james3 p. 397]; she steered about east at 12.20 [james3 p. 397].
- (d, others) The Royal Sovereign seen through smoke: the memoir's gun fired to cover her with smoke [collingwood-corr p. 110].

## Doubts and liberties to rule

- The brief's "the Royal Sovereign dark against the glitter" (beat 3) does not fit a sun 43° high and a low camera (S3). Part 2 and A2 to choose: a view nearer the sun's azimuth (190°), a higher camera, or the Royal Sovereign against the bright hazy horizon instead of the glitter.
- Fleet time as apparent time (scene 3's licence) carries into the sun's azimuth: ±10 minutes moves it ±3.4°.
- The smoke's colour, height and the flash are licences from chemistry and inference (S9, S10, S13); part 2 to record them in decisions.md.
- The splash's look (S14) is a licence.
- Whether the wind's dying "since the commencement of the firing" (James) is a real fall of the wind or the period's belief that cannonades bring calm (S5): the logs' "light airs inclinable to calm" for the first part of the afternoon support a real fall.
- The Victory's p.m. wind column: its hours could not be read from the OCR; the page images of NRS II p. 184 should be read (part 2).

## Not found or not yet researched

- Any period word for the smoke's colour.
- Any period description of a gun's flash in daylight at a distance, or of a splash's height on the 21st.
- Paul Harris Nicolas's eyewitness account of the Belleisle's approach under fire (his letter of December 1805 at Royal Museums Greenwich, and the version in *The Bijou*, 1829): not reached; the 1845 *Historical Record* text read follows James.
- Jack Nastyface (William Robinson, *Nautical Economy*, 1836) on the Revenge's approach: not downloaded.
- The height and period of the swell (scene 3: never recorded).
- The Victory's log's p.m. wind column by the hour (OCR).
- Howard Douglas's *Treatise on Naval Gunnery* (1820) on smoke in light winds: not reached.

## Sources

- nrs2 = T. Sturges Jackson (ed.), *Logs of the Great Sea Fights 1794–1805*, vol. II, NRS XVIII, 1900: the Euryalus p. 150; the Victory pp. 184–185; the Royal Sovereign p. 199; Collingwood's journal pp. 202–203; the Téméraire p. 219; Harvey p. 225; the Prince p. 228; the Revenge pp. 241–242; the Defiance p. 253; the Colossus p. 265. https://archive.org/details/logsofgreatseaf02jack (e.g. /page/202)
- james3 = William James, *The Naval History of Great Britain*, 1902 edition, vol. III: pp. 394–399, 413. https://archive.org/details/navalhistoryofgr03jameuoft
- beatty = William Beatty, *Authentic Narrative of the Death of Lord Nelson*, 1807 text, 1825 printing: pp. 25, 28. https://archive.org/details/authenticnarrati00beat
- robinson = Hercules Robinson, *Sea Drift*, 1858: pp. 205–209. https://archive.org/details/seadrift00robigoog
- collingwood-corr = G. L. Newnham Collingwood (ed.), *Correspondence and Memoir of Lord Collingwood*, 1828: p. 110. https://archive.org/details/cu31924027917339
- desbriere-annexes = Édouard Desbrière, *La campagne maritime de 1805: Trafalgar*, 1907, annexes: Contamine p. 135; Prigny p. 140; Demay (Furet) p. 174; Magendie p. 180; Maistral p. 195; Lucas p. 199; the Rhin p. 210. Desbrière's own narrative p. 474 (signals at the centre visible at the ends until the smoke hid them). https://archive.org/details/la-campagne-maritime-de-1805
- ferrer = J. Ferrer de Couto, *Historia del combate naval de Trafalgar*, 1851, p. 158 (as scene 3 cites it). https://archive.org/details/historiadelcomba00ferr
- fraser = Edward Fraser, *The Enemy at Trafalgar*, 1906: pp. 138, 179–180, 194, 270. https://archive.org/details/enemyattrafalgar00frasuoft
- corbett = Julian S. Corbett, *The Campaign of Trafalgar*, 1910: pp. 361n, 377n. https://archive.org/details/campaignoftrafal00corb
- eb1778 = *Encyclopaedia Britannica*, 2nd edition, 1778, "Naval Tactics", chapter III (advantages of the windward position) and chapter VII. Transcription: https://jimclifford.ca/early_encyclopedia_britannica/articles/1778/eb_2nd_1778_010129.html
- cox-munk-1954 = C. Cox and W. Munk, "Measurement of the roughness of the sea surface from photographs of the sun's glitter", *Journal of the Optical Society of America* 44 (1954), pp. 838–850 (the mean-square slope against wind speed; cited from memory of the published relation, to be checked in part 2). https://doi.org/10.1364/JOSA.44.000838
- koshi-2017 = M. Koshi, invited lecture on black-powder combustion, International Symposium on Energetic Materials, 2017 (the white smoke as nanoparticles of potassium salts). https://www.jes.or.jp/isem/2017/invitedspeakers/documents/Mitsuo_Koshi.pdf
- aafs-2010 = American Academy of Forensic Sciences, 2010 proceedings, A202 (black-powder residue). https://www.aafs.org/sites/default/files/media/documents/AAFS-2010-A202.pdf
- rmg-bhc0565 = Royal Museums Greenwich, Turner, *The Battle of Trafalgar, 21 October 1805*, BHC0565. https://www.rmg.co.uk/collections/objects/rmgc-object-12057
- rmg-turner-details = Royal Museums Greenwich, "Hidden details in Turner's Battle of Trafalgar". https://www.rmg.co.uk/stories/art-culture/hidden-details-turners-battle-trafalgar
- tate-n00480 = Tate, Turner, *The Battle of Trafalgar, as Seen from the Mizen Starboard Shrouds of the Victory*, N00480. https://www.tate.org.uk/art/artworks/turner-the-battle-of-trafalgar-as-seen-from-the-mizen-starboard-shrouds-of-the-victory-n00480
- victorianweb-turner = Victorian Web, Turner's painting N00480. https://www.victorianweb.org/painting/turner/paintings/37.html
- rmg-bhc0548 = Royal Museums Greenwich, Pocock, *The Battle of Trafalgar, 21 October 1805: Beginning of the Action*, BHC0548. https://rmg.co.uk/collections/objects/rmgc-object-12040
- rmg-pad8774 = Royal Museums Greenwich, Pocock, *Trafalgar, 21 Oct 1805. Victory & San Trinidada*, PAD8774. https://www.rmg.co.uk/collections/objects/rmgc-object-112925
- victorianweb-stanfield = Victorian Web, Stanfield, *The Battle of Trafalgar* (1836), with the Art-Journal's notice of 1836. https://victorianweb.org/painting/stanfield/paintings/5.html
- Scene 3's notes: `docs/history-notes.md`, "Weather and light through the morning", "Wind, swell and sea", "The light on the ships and the views"; `docs/research/scene-03/weather-light.md`.
