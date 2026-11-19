# The history's licences checked across topics (A1's second check)

Scene 3 research, session 51 (19 November 2026), A3 part 1, step 2. Status: final. The edits are in `docs/decisions.md` ("Scene 3, stage A, A1 part 2", the list "The history's licences") and in `docs/history-notes.md` ("Scene 3: the fleets and the plan"); this file is their record.

What was checked: every licence of scene 3's history, and every doubt that states a choice, in the two places that hold them, against each other, against the join's final rulings and against the later decisions:

- `docs/decisions.md`, "Scene 3, stage A, A1 part 2: the history": the join's eleven rulings ("Decided here") and the 86 licences of the six checked digests ("The history's licences").
- `docs/history-notes.md`, "Scene 3: the fleets and the plan": the subsections' choices, "Where the sources changed the brief", "Assumptions and licences" (the 86 names) and "Open doubts".
- The sources behind them: the digests in `history-section/` with their checks, the topic notes in this folder, the join (`continuity.md`, read only) and its script's input (`scripts/research/scene3-join.ts`, read only); for the look as drawn, `src/scenes/03-fleets/look/` (read only).
- The later decisions in `decisions.md`: A2 parts 1–3 and A3 part 1 (the owner's answers of 19 November 2026, and the look as drawn, which the owner approved).

The rules applied (the brief's `<history>` and `<process>`; `CLAUDE.md`): where sources disagree, give a range or the choice and its reason; no invented precision; liberties in `decisions.md`, doubts in `history-notes.md`; the owner's answers and the final rulings win over earlier text; a later owner's decision supersedes an earlier licence; the brief wins over older documents. Nothing in the data, the code, the join (`continuity.md`, the script), the brief or the digests was changed.

How the place to keep a repeated licence was chosen: by its subject. The clock and the date line belong to "Clocks, signals and the plan"; the sun and the light to "Weather and light"; what scene 3 inherits in scene 2's last frame and the tracks to "Positions and the join"; the columns' shapes to "The order of battle and the losses"; the colours a ship flies to her fleet's look. The join's rulings stay as they were written: where a list entry repeats one, the ruling is the word, as the section already said.

## Ids

- **J1–J11**: the join's rulings, in their order under "Decided here" (the word; not edited here, since the join has its own check).
- **CL1–CL18** Clocks, signals and the plan; **OB1–OB10** The order of battle and the losses; **PO1–PO14** Positions and the join; **BL1–BL15** The British fleet's look; **AL1–AL16** The allied fleet's look; **WL1–WL13** Weather and light: the 86, in the order of `decisions.md`'s lists.
- **HN1–HN22**: choices stated only in `history-notes.md`, not among the 86 or the rulings.
- **D1–D16**: doubts in "Open doubts" that state a choice.
- **R1–R16**: the repeats merged (section 2); **K1–K20**: the contradictions ruled (section 3).
- Places in `history-notes.md` are named by their subsection: *brief* ("Where the sources changed the brief"), *clocks*, *oob* ("The order of battle"), *positions*, *join*, *signals*, *plan* ("Nelson's memorandum"), *hulls*, *flags*, *sails*, *French*, *Spanish*, *weather*, *wind*, *light*, *losses*, *licences* ("Assumptions and licences"), *doubts*.

## 1. Inventory

Each line: the id, the licence's name, what is chosen, where else it is stated, and what this check did with it.

### The join's rulings (`decisions.md`, "Decided here")

- **J1** The story clock is fleet time, the middle of the British logs taken as local apparent time; the Victory's noon entries 25–35 minutes earlier, left open. *Also:* CL1, PO1, WL3; *clocks*, *join*, *weather*. *Kept.*
- **J2** The first hour: the clock at 6.00, the sun and sky held at scene 2's dawn state (4.1° up at 102.5°) to about 6.50, then the computed sun, its 3½° of bearing taken up over about ten minutes; the first three hoists in beat 1. *Also:* CL2, PO1, WL1; *brief*, *clocks*, *join*, *weather*. *Kept.*
- **J3** The allied lanterns (stern lights, six flagships' top lights, 55 %) go out ship by ship in beat 1, by about 6.30. *Also:* CL3, PO2, AL14, WL2; *clocks*, *join*. *Kept.*
- **J4** The scene ends about 11.40; the tracks are tied to Tizard's frame of about 12.00 at two pairs (the Victory on the Bucentaure, 1.64 nm on 084° at 11.40; the Royal Sovereign on the Santa Ana, 1.38 nm on 097°). *Also:* CL4, OB4, PO1, PO7; *clocks*, *oob*, *positions*, *join*. *Kept.*
- **J5** The two ties reconciled by opening the allied centre to Tizard's spacing (the Santa Ana 1.21 nm at 189° from the Bucentaure; range 0.54–1.21 nm); the line's whole length, 3.3 nm (range 2.6–5.4), a second licence. *Also:* OB5, PO7; *oob*, *positions*, *doubts*. *Kept; the winner of K20.*
- **J6** The allied centre's end: the Bucentaure at 12.00 at about 36°10.4′ N 6°13.0′ W, 1.3 nm on 036° from her dawn place; range 36°09.4′–36°11.6′ N. *Also:* PO8, PO12; *positions*, *join*, *doubts*. *Kept.*
- **J7** The Victory's track: 11.2 nm on about 079°, 1.87 kn made good; the hull on the logged ENE then E by N, about 21° off it; the remedy at most a third, about 065°. *Also:* PO4; *positions*, *join*, *doubts*. *Kept; the winner of K15 and K17.*
- **J8** The columns form by easing each ship's offset from her leader to Tizard's, about two-thirds by 10.00, with named exceptions. *Also:* PO5, PO6; *positions*, *join*. *Kept.*
- **J9** Every ship keeps her own glyph; nothing in scene 2's last frame is renamed. *Also:* PO13; *join*. *Kept.*
- **J10** The allied line closes up from 7.9 to 3.3 nm at up to about 2.2 times the sources' speeds, a licence inherited from scene 2. *Also:* PO9; *brief*, *join*. *Kept.*
- **J11** Scene 2's 047° is a licence of 10–45 minutes, ship by ship (the bearing up at 6.00–6.45, not 6.50). *Also:* PO3, CL7; *join*. *Kept.*

### Clocks, signals and the plan

- **CL1** Fleet time as the sun's time: the computed sun drawn on the story clock as if fleet time were local apparent time; the only check, the logs' "daylight", is weak; low to medium. *Also:* WL3, PO1; J1; *clocks*, *weather*; three doubts. *Kept, merged (R1).*
- **CL2** The first hour's sun, held. *Also:* WL1, PO1; J2. *Cross-reference to WL1 (R2).*
- **CL3** The allied lanterns put out in beat 1. *Also:* PO2, AL14, WL2; J3. *Cross-reference to PO2 (R3).*
- **CL4** The date line's hour: fleet time, rounded, 6 a.m. to about 11.40, standing still through the plan's hold. *Also:* WL13, PO1; *clocks*. *Kept (R5).*
- **CL5** Events known only from the Victory's people: Browne's 10.40 for Collingwood's telegraph placed at about 11.05–11.15, the diary's "At 7" for the wear at 7.25–7.55, the earlier readings kept as ranges. *Also:* PO14; *clocks*, *signals*, *positions*. *Kept.*
- **CL6** The hoists' minutes and how long they fly: each at the middle of its logged spread, up until answered. *Kept.*
- **CL7** The bearing up, ship by ship: the Victory about 6.00, others 6.10–6.15, the rear and slow ships until about 6.45. *Also:* PO3, BL11 (other claims on the same minutes, which agree), J11; *signals*, *positions*. *Kept.*
- **CL8** The compass flag with No. 76: with the numerals, under them or at another masthead. *Kept.*
- **CL9** The mastheads of the morning hoists: the numerals at the mizzen or main topgallant masthead, the flag at the fore. *Kept.*
- **CL10** The flags' designs: Perrin's numerals; the 1796 compass flags. *Kept.*
- **CL11** The distinguishing pendants and the divisional flag: a convention. *Kept.*
- **CL12** The allied hoists: plain signal flags of the chart's choosing, no admiral's flag or ensign. *Also:* AL13 (the colours). *Kept; its clause on colours points to AL13 (R6).*
- **CL13** The allied order to open fire at the very end, optional, at 11.30–11.40 by three journals; the flagship's noon in scene 4. *Also:* HN17. *Kept.*
- **CL14** Single-log signals left out; the second No. 13 at 10.00 optional. *Kept.*
- **CL15** The columns' shape to 11.40: the weather column in line ahead, loose toward its tail; the lee column slanting into a ragged line of bearing from about 9.00; the bunching at the head after the scene. *Also:* OB4, PO6; *plan*, *oob*, *positions*. *Kept; the winner of K16.*
- **CL16** The Victory's aim up to 11.40: her bow at the Santísima Trinidad's bow; no feint, no motive; any move to port after 11.40. *Also:* PO4, PO14; J7; *plan*. *Edited (K17, K18).*
- **CL17** The ink plan: two columns, arrows to the Santa Ana–Fougueux gap and to the Trinidad and Bucentaure, a stroke across the van. *Also:* *brief*, *plan*. *Kept.*
- **CL18** The caption wording: Nicolas's form; Nelson's last telegraph quoted in part. *Kept.*

### The order of battle and the losses

- **OB1** The columns in full, in one order (Barclay's and Tizard's; the lee column's tail in James's order, the Prince last). *Also:* *brief*, *oob*. *Kept.*
- **OB2** Counted places drawn off the wake: the Africa twelfth, coming down from the north; the Prince fifteenth, between the columns. *Also:* PO6, PO13. *Kept.*
- **OB3** The lee column's unplotted tail: the Defence, Defiance and Thunderer astern of the group in James's order; the Revenge "drawn tenth, in that group". *Also:* PO6 (her forward place). *Edited (K19).*
- **OB4** Tizard's 12.00 frame used for the 11.30–11.40 beat: the columns' shapes from his plan, eased in; "the front of three at Nelson's head". *Also:* PO1, PO6, PO7; J4; *brief*, *oob*, *positions*. *Kept, merged (R4); edited (K16).*
- **OB5** The allied line's length: written as `oob-open.md`'s choice of Tizard's 5 nm, "ruled at the join" 3.3 nm. *Also:* J5, PO7; *oob*, *positions*, two doubts. *Edited (K20).*
- **OB6** The gap astern of the Redoutable: visible, partly filled by the leeward ships, about ¾–1 nm in the last beat. *Kept* (the join's opened centre gives about 1.06 nm at the end by its rule; section 4).
- **OB7** Uncertain allied places drawn at one spot: the Rayo, the San Justo, the Montañés; Gravina's squadron numbered 23–28. *Also:* *oob*. *Kept.*
- **OB8** Casualty figures from nominal returns (the Algésiras, the Pluton, the Argonaute). *Kept.*
- **OB9** The cards' fates, as chosen readings. *Also:* *losses*. *Kept.*
- **OB10** Scene 6's figures: 17 + 1 on the day, 19 by the end of October, 23 with Cape Ortegal. *Also:* *brief*, *losses*. *Kept.*

### Positions and the join

- **PO1** Fleet time as the story clock; the first frame at 6.00 with the sun held; the end about 11.40; Tizard's frame ties the tracks. *Also:* J1, J2, J4; CL1, CL2, CL4, WL1, OB4. *Cross-reference: each part is stated once elsewhere (R1, R2, R4, R5).*
- **PO2** The allied lanterns put out in beat 1, ship by ship, by about 6.30. *Also:* CL3, AL14, WL2; J3; *clocks*, *join*. *Kept, merged (R3).*
- **PO3** British hulls on 047° from the first frame; E by N about 6.50; the lee column about 079° by 11. *Also:* J11, CL7; *brief*, *positions*, *join*, *light*. *Kept.*
- **PO4** The Victory's track: logged headings, a track tied to Tizard's end. *Also:* J7. *Kept; the winner of K17.*
- **PO5** The Royal Sovereign by her offset from the Victory. *Also:* J8. *Kept.*
- **PO6** The columns form by one rule, with its exceptions and the licensed places. *Also:* J8, OB2, OB3, CL15. *Kept; the winner of K19.*
- **PO7** The end tied at two pairs; the allied centre opened to Tizard's spacing. *Also:* J4, J5, OB4, OB5. *Kept.*
- **PO8** The allied centre's drift. *Also:* J6. *Kept.*
- **PO9** The allied line closes up, at about twice the sources' speeds. *Also:* J10. *Kept.*
- **PO10** The allied wear drawn ship by ship. *Kept.*
- **PO11** The allied line at 11.40: offsets, heads (the van 330°, the centre 350°–005°, the rear 010°) and leeward ships. *Also:* AL12, WL9; *positions*, *light*. *Kept; the winner of K13.*
- **PO12** The chart's place against the cape. *Also:* J6. *Kept.*
- **PO13** Frigates, small craft and the Africa, on their own glyphs. *Also:* J9, OB2. *Kept.*
- **PO14** An optional turn of at most 5° to port late in the morning. *Also:* CL5, CL16. *Kept; the winner of K18.*

### The British fleet's look

- **BL1** The chequer on every British ship of the line. *Kept.*
- **BL2** One ochre and one black for the whole fleet. *Kept.*
- **BL3** The doubtful ships drawn like the rest, the four frigates among them. *Also:* BL15 (the frigates). *Kept; the frigates' clause points to BL15 (R16).*
- **BL4** Masts: pale yellow-ochre lower masts with yellow hoops; mastheads black; topmasts and yards as scene 1. *Kept.*
- **BL5** Copper: a thin, dull band, no boot-topping. *Kept.*
- **BL6** Admirals' flags from first light. *Kept* (drawn by ship since A2 part 2's M1, as it says).
- **BL7** Ensigns and jacks hoisted between 11.30 and 11.40. *Kept.*
- **BL8** Where the jacks and extra colours fly. *Kept.*
- **BL9** Flag proportions. *Kept.*
- **BL10** Pendants, optional. *Kept.*
- **BL11** The sail made ship by ship, 6.00–6.45; the Victory's studding sails on both sides by late morning, on her foremast. *Also:* CL7. *Kept.*
- **BL12** The Royal Sovereign at 11.40 under all sail with studding sails. *Kept.*
- **BL13** Canvas all alike. *Kept.*
- **BL14** Boats: the Victory's on her quarters through the scene. *Kept.*
- **BL15** Frigates and small craft: the frigates in the fleet's scheme; the Pickle's and the Entreprenante's paint "the scene's choice"; no source for any of them. *Edited (K2, K3).*

### The allied fleet's look

- **AL1** The allied paint, ship by ship: for the French, "most black with ochre bands, a few broad, a few all black". *Also:* *French*. *Edited (K5).*
- **AL2** Two French ships after their pictures: the Bucentaure's two bands; the Redoutable's black side, "red at the ports", ochre stern. *Edited (K9).*
- **AL3** The Santísima Trinidad: black ground, red-ochre bands, thin white lines. *Also:* *brief*, *Spanish*. *Edited (K4).*
- **AL4** The Santa Ana all black. *Edited (K6).*
- **AL5** The Príncipe de Asturias: red battery bands as an option. *Also:* *Spanish*. *Edited (K11).*
- **AL6** Masts: all allied masts light ochre or buff with black hoops. *Also:* *Spanish*. *Edited (K7).*
- **AL7** Clean paint. *Kept.*
- **AL8** Frigates and brigs painted like the line. *Edited (K12).*
- **AL9** Figureheads and sterns: a pale knot at the bow; the Bucentaure's centaur. *Also:* *French*. *Edited (K8).*
- **AL10** Sails by phase, not by ship; the French at dawn "under topsails". *Edited (K10).*
- **AL11** No studding sails in any allied ship. *Kept.*
- **AL12** Heading frame: Prigny's NNE to NE read as by compass, about 1.5°–24° true. *Also:* PO11, WL9; *French*, *doubts*. *Edited (K13).*
- **AL13** No colours, pendants or flags of command in scene 3. *Also:* CL12, WL4; *brief* (twice), *French*, *Spanish*, *weather*, *doubts*. *Kept, the word (R6; the winner of K1).*
- **AL14** The allied lanterns at first light. *Also:* CL3, PO2, WL2; J3. *Cross-reference to PO2 (R3).*
- **AL15** Admirals' flags from scene 4. *Kept.*
- **AL16** Flag proportions and detail at scale. *Kept.*

### Weather and light

- **WL1** The held sun of the first hour. *Also:* CL2, PO1; J2; *brief*, *clocks*, *join*, *weather*. *Kept, merged (R2).*
- **WL2** The allied lanterns. *Also:* CL3, PO2, AL14; J3. *Cross-reference to PO2 (R3).*
- **WL3** The sun on fleet time. *Also:* CL1, PO1; J1. *Cross-reference to CL1 (R1).*
- **WL4** One wind for the scene, about 280° backing to about 235°; "the allies hoist no ensigns before about 11.30". *Also:* *positions* (the allied note's wind), *wind*, *doubts*. *Edited (K1); the winner of K14.*
- **WL5** Wind strength and calm patches. *Kept.*
- **WL6** The swell's size and period. *Kept.*
- **WL7** The ships' motion. *Kept.*
- **WL8** Cloud. *Kept.*
- **WL9** Allied headings in round numbers: 180° and 000° for 170°–205° and 330°–000°. *Also:* PO11, AL12; *light*. *Edited (K13).*
- **WL10** Light on the sails, with assumed bracing. *Kept.*
- **WL11** James's noon sunshine. *Kept.*
- **WL12** The land from the British side. *Kept.*
- **WL13** Beat 4 holds the clock, and the light with it; now named "The light holds with the clock in beat 4". *Also:* CL4. *Kept; the clock's hold points to CL4 (R5).*

### Choices stated only in `history-notes.md`

None of these contradicts another statement; they are listed so the inventory is whole.

- **HN1** *brief*: the captions say Collingwood was to cut off and crush the rear while Nelson kept the rest off. A reading (`memorandum.md` C7, C11, C23).
- **HN2** *brief*, *hulls*: the paint is called "the chequer" or "a la Nelson", never "Nelson chequer" as a period term.
- **HN3** *brief*: no colour by nation on the ships; the Naval Chronicle's red, blue and yellow plate kept only as a precedent for tinting the ink plan.
- **HN4** *brief*, *light*: the hero view keeps scene 1's dawn arrangement through the held hour and beat 2, then draws the computed sun, the allied sides toward the British in shade.
- **HN5** *clocks*: the Euryalus's clock about 10 minutes fast (the lists), not "much the same" as the Victory's (Corbett); so Nelson's last telegraph about 11.30.
- **HN6** *clocks*: the mid-morning signals known only from the Téméraire's master keep her times.
- **HN7** *clocks*, *positions*: the allied journals' hours stand as logged; the allied note's "subtract about 40 minutes" is not applied.
- **HN8** *positions*: the Victory's dawn heading N by E (350°), her log preferred to the diary's NE.
- **HN9** *signals*: the repeaters, the Euryalus and the Naiad (high), the Phoebe and the Sirius (medium).
- **HN10** *plan*: the 1913 committee's verdict on the memorandum is not stated on the site.
- **HN11** *hulls*: not drawn: the older blue-and-yellow scheme, the Victory's ochre sides and lids before 1803, white bands.
- **HN12** *sails*: at first light topsails with one to three reefs, the foresail on most ships, topgallants on some, no royals (the start of BL11).
- **HN13** *Spanish*: red port lids where the sources show them (the Montañés's lower tier, the Trinidad's first two tiers, the Santa Ana's lower and middle tiers), in almazarrón; the owner's answer of 19 November 2026, its liberties in `decisions.md`, A2 part 3.
- **HN14** *Spanish*: not drawn: the Spanish wooden cross (James alone), Fraser's three ensigns on the Neptuno.
- **HN15** *wind*: the sea smooth between the swells; perhaps a few lingering crests at first light, none later.
- **HN16** *wind*: James's "flaws from off the land" at most a patchy sea surface near the allied line.
- **HN17** *signals*: the allied order to open fire placed at noon, in scene 4 (CL13's early variant the option).
- **HN18** *signals*: the second No. 76 at 6.40–7.00 by six logs, over Collingwood's journal's 7.40.
- **HN19** *signals*, *plan*: Collingwood's line-of-bearing signal at 8.45–8.47 by the logs, over the NRS editor's 10–11.
- **HN20** *signals*: the frigate captains on board from 7.40–8.05 to about 11.30–11.45 by five logs, over Blackwood's six o'clock.
- **HN21** *signals*: the line signal as article 21 (Desbrière's note) rather than 24, low; the wear article 24.
- **HN22** *sails*: the Téméraire's studding sails in at 12.15 (ruling R10), in scene 4.

### Doubts that state a choice (`history-notes.md`, "Open doubts")

- **D1** Clocks: the Euryalus's clock; the history follows the lists (HN5).
- **D2** Clocks: the weather column's last half hour, line ahead or bunched (K16 rules it for scene 3).
- **D3** Order of battle: the Revenge's two places on Tizard's plan (K19).
- **D4** Order of battle and positions, twice: the allied line's length; the tracks take 3.3 nm (R11, K20).
- **D5** Order of battle and positions, twice: the Royal Sovereign at the first gun; Tizard's place over James's (R12).
- **D6** Positions: the distance between the British groups at dawn; scene 2's 3.5 nm a licence (scene 2's).
- **D7** Positions: the Bucentaure–Santa Ana spacing; the scene takes Tizard's (J5).
- **D8** Positions: the wind; the weather subsection is the word (K14).
- **D9** British look: scene 1's lower masts a deeper gold than the note's; approved scene 1 not changed.
- **D10** British look: the Wikipedia quotation of Nelson's motive for the chequer, untraced and not used.
- **D11** Allied look: the black hoops kept at high against one note's medium-high.
- **D12** Allied look: Prigny's NNE to NE, compass or true (K13).
- **D13** Weather: "petit frais" and "bonancible" read as force 1–2, against the CLIWOC dictionary's force 4.
- **D14** Weather: the swell's true direction; chosen 230°–250°.
- **D15** Weather: the hour of each British turn; the join's E by N at about 6.50.
- **D16** Clocks: the Thémis's time for the leading ship to make more sail, 8.20 against the JSON's 08:40; not changed (section 5).

## 2. Repeats merged

Each: kept where; removed where (replaced by a short "see"); what was merged into the kept statement so that nothing was lost.

- **R1, fleet time as the sun's time.** Kept: CL1 (`decisions.md`) and *clocks*, "Fleet time as the sun's time (a licence)". Removed: WL3 and PO1's part in `decisions.md`; the last sentence of *weather*'s "Clocks." paragraph. Merged into CL1: the allied journals stand as logged and the positions notes' hours are restated on fleet time, each offset rests on observers' notes of one event (from PO1); the logs' "daylight" at 5.30–6.10 against civil dawn at 6.01, ten minutes off moving the sun 1.5°–3.3° in azimuth and up to 2° in height, high for the computation and low to medium for the tie (from WL3). Into *clocks*: the ten-minute sensitivity (`weather-light.md` C4).
- **R2, the held sun of the first hour.** Kept: WL1 and *weather*, "The held sun of the first hour" with "The hand-over". Removed: CL2 and PO1's part; the sun's part of *clocks*, "The first hour", and of *join*, "The first frame and the first hour", each keeping its own facts (the clock and the hoists; what the frame mixes). Merged into WL1: the computed sunrise not shown and the reason, the hoists the scene's substance and the published frame (from CL2); the 3½–3.6° taken up over about ten minutes without a jump, A4 setting the easing, and the rejected clock of 6.45–6.50 (from J2 and the join's subsection); medium for the hour (PO1). Into *weather*: the rejected alternative, the easing, "at civil dawn", medium for the hour.
- **R3, the allied lanterns.** Kept: PO2 and *join*, "The allied lanterns (a licence)". Removed: CL3, AL14 (which itself said "the same licence belongs with the join, keep one"), WL2; the lanterns' paragraph of *clocks*, "The first hour". Merged into PO2: the six flagships by name, `lanterns.ts`'s `FAINT`, the British admirals' lights already out, each light going out on its own ship's glyph, the owner's answer of 16 November 2026, `continuity.check.md` F3. Into *join*: the own glyph, F3.
- **R4, Tizard's 12.00 frame for the end.** Kept: OB4 (the licence of drawing an 11.40 end from a plan of about 12.00, with its reason). Removed: PO1's "Tizard's frame ties the tracks"; OB4's own clause on the two pairs now points to PO7, which states them.
- **R5, the date line, the end and the hold.** Kept: CL4 (the date line from 6 a.m. to about 11.40, standing still through the plan's hold) with J4. Removed: PO1's "the end about 11.40"; WL13's "Beat 4 holds the clock", the entry keeping its own claim, that the light holds with it.
- **R6, the allied colours.** Kept: AL13 and the allied look's bullet in *brief*. Removed: CL12's clause, now a pointer; the clocks' bullet in *brief* on the ensigns. Merged into the kept bullet: the hours by the allied clocks (11.30, Lucas's clock 45–50 minutes late, 11.00 in his draft, to 12.25) and `memorandum.md` C21.
- **R7, the brief's beat 2.** Kept: the clocks' bullet in *brief* for the four hoists. The positions' bullet keeps the bearing up and the columns forming and points to the clocks for the hoists.
- **R8, the brief's date line, "ship's time".** Kept: the clocks' bullet in *brief*. Removed: the positions' bullet. Merged: the Victory's noon entries 25–35 minutes earlier than the fleet's middle; the allied journals as logged.
- **R9, doubt: the Victory's clock** (clocks, positions, weather). Kept: clocks. Merged: her noon entries (2½ knots, NW) are on her clock (from weather).
- **R10, doubt: fleet time as apparent time** (clocks, positions, weather). Kept: clocks. Merged: the "daylight" figures and the consequence, that the sun's hour on the story clock is itself uncertain (from positions); low to medium (from weather).
- **R11, doubt: the allied line's length** (order of battle, positions). Kept: positions. Merged: "the final notes disagree", with each note's figure (from the order of battle); its dangling "see Other corrections" now names the positions digest's section.
- **R12, doubt: the Royal Sovereign at the first gun** (order of battle, positions). Kept: positions, which already held both readings.
- **R13, doubt: Tizard's other plans not found** (order of battle, positions). Kept: positions. Merged: the midnight plan, and that no plan to scale of the British at 6 a.m. exists.
- **R14, doubt: the British sightings of the wear** (positions, allied look). Kept: positions. Merged: the French 8.00–8.30, "not explained", `signals.md` C25.
- **R15, doubt: the Victory's speed made good** (positions, weather). Kept: positions. Merged: the bow waves and wakes following the logged speed through the water; the track's 1.87 kn (K15).
- **R16, the frigates in the fleet's scheme** (BL3 and BL15, within one topic). Kept: BL15. BL3 points to it.

Left as they were, by design: the join's rulings and the positions list that digests them (one topic; the ruling is the word); the bullets in *brief*, which say in a clause what each topic rules; and claims that share minutes without repeating each other (the bearing up, the hulls' 047° and the sail made, CL7, PO3, BL11, which agree).

## 3. Contradictions ruled

Each: the statements and their places; the ruling and its reason; the edit made.

- **K1, the allied colours.** WL4 had "the allies hoist no ensigns before about 11.30 (`look-french.md`)"; *weather* set Barclay's ensigns aside because "`look-french.md` has none before about 11.30"; the clocks' bullet in *brief* had the allied ships without colours "for most of the scene", the look notes to rule on beat 6; the allied look's bullet said the owner would see it at stage A's stop. Against them: AL13, *French* and *Spanish* (no colours before the opening of fire), and the owner's answer of 19 November 2026 (A2 part 2: none on an allied ship in scene 3). **Ruling:** none in scene 3. Reason: the owner's later answer, on the sources' own ruling (every record ties the colours to the first gun; Lucas's 11.00–11.30 are on a clock 45–50 minutes late). **Edits:** WL4; *weather* (Barclay); the clocks' bullet in *brief* (a pointer); the allied look's bullet (the answer); the doubt "When the allied ensigns went up" (marked ruled).
- **K2, the Entreprenante's paint.** *hulls* chose "the band for both" small craft, the all-black model the alternative; BL15 left both paints "the scene's choice"; a doubt had the small craft's paint "not found". Against: the owner's answer of 19 November 2026 (A3 part 1): all black, as her model of 1805. **Ruling:** all black, the transom too; the Pickle keeps her band. **Edits:** *hulls* (the answer, and the Pickle's rig as the owner chose it); BL15; the doubt (one source each, found in A2 part 3).
- **K3, the frigates' paint.** BL15: "no source gives the paint of any of them". Against: A2 part 3 found the Euryalus's half model of about 1803 in the fleet's scheme. **Ruling:** the later find; the other three frigates by analogy, their colours on the day still unsourced. **Edit:** BL15.
- **K4, the Santísima Trinidad.** The allied look's bullet in *brief* kept "fallback black with ochre-yellow bands"; AL3 did not say what was chosen. Against: the owner's answer of 19 November 2026 (A2 part 3): the red bands with white ribbons. **Ruling:** the owner's; the fallback set aside. **Edits:** the bullet in *brief*; AL3 (with her red lids, HN13).
- **K5, the French paint.** AL1 and *French*: "most black with ochre bands, a few broad, a few all black". Against: the owner's answer of 19 November 2026 (A2 part 2): Badcock's three kinds a third each, the Bucentaure and the Redoutable after their own pictures. **Ruling:** the owner's. **Edits:** AL1; *French*.
- **K6, the Santa Ana.** AL4: "all black". Against: the owner's answer on red lids where the sources show them (A2 part 3): her lower and middle tiers' lids red, from her two models. **Ruling:** both hold: the side all black (Badcock), the lids red (the models, whose bands are set aside); low for the lids, the models not dated to 1805. **Edit:** AL4.
- **K7, the allied masts.** AL6: "all allied masts a light ochre or buff". Against: A2 part 2 drew the five Spanish ships of the 1781 scheme (the Neptuno, Rayo, San Leandro, Monarca, Argonauta) with almazarrón lower masts, as the order has them (`look/paints.ts`, `works-red`), a look the owner approved. **Ruling:** the later decision; the sources allow it (almazarrón under the 1781 order, buff later, neither dated to 1805), and the hoops stay black on all. **Edits:** AL6; *Spanish* (a line on what is drawn).
- **K8, the figureheads.** AL9 and *French*: "a pale knot at the bow"; AL9 named "the Bucentaure's centaur". Against: the owner's note of 19 November 2026 (A2 part 3: carved figures, not lumps) and the one drawing a type (the French 80's draped figure serves the Bucentaure; `look/figure.ts` draws a figure, a group or a lion). **Ruling:** the later decisions; the centaur, on one modern blog, is not drawn. **Edits:** AL9; *French*.
- **K9, the Redoutable's red.** AL2: "black side, red at the ports". Against: A2 part 1, the ports closed at every hour; the roster draws her black with her stern and galleries ochre. **Ruling:** both hold once read right: Crépin's dull red is inside her open ports, so it does not show in scene 3. **Edit:** AL2.
- **K10, the French sail at dawn.** AL10: "the rest under topsails (French)". Against: A2 part 1's French dawn moment, topsails and topgallants on every French ship (`look/french.ts`, `FRENCH_DAWN`). **Ruling:** the drawing, which the owner approved, as a licence of the drawing: the sources say "perhaps some with topgallants", and one moment a fleet gives it to all. **Edit:** AL10.
- **K11, the Príncipe de Asturias.** AL5 and *Spanish*: red bands "may" be taken, "an option". Against: A2 part 2 drew her so. **Ruling:** the option taken. **Edits:** AL5; *Spanish*.
- **K12, the French frigates and brigs.** AL8: "painted like the line", a line now in three kinds. Against: A2 part 3, one ochre band with the lids dark. **Ruling:** the line's double kind on a single tier. **Edit:** AL8.
- **K13, the allied heads after the wear.** AL12 read Prigny's NNE to NE as about 1.5°–24° true; WL9 and *light* gave 330°–000°. Against: PO11 and *positions* (`positions-allied.md` C9): the van about 330° (315°–345°), the centre about 350° (340°–005°), the rear about 010° (000°–025°). **Ruling:** the positions' heads are drawn. Reason: the positions own the geometry (`look-french.md` C28 says so itself: it gives only the frame), the join uses them, and `positions-allied.md` weighed Prigny and kept the centre lower, since on NNE–NE Cádiz would lie on the weather bow, against James. Prigny's reading falls inside the rear's range; the spread of the readings is 315°–025°. **Edits:** AL12; WL9; *French*, *light*, *positions* (pointers); the doubt on Prigny's frame.
- **K14, the wind.** *positions*: "about 285° at dawn backing to about 255° by 11.40: medium" (`positions-allied.md` C9). Against: WL4, about 280° backing to about 235°, and the doubt that already ruled "the weather subsection is the word on the wind". **Ruling:** WL4 (the majority of the logs, as Corbett followed them). **Edits:** *positions*; WL4 names the allied note's wind as set aside.
- **K15, the Victory's speed made good.** *wind* and a weather doubt: "1.8 kn". Against: the join's final track, 11.2 nm in six hours, 1.87 kn (J7; *positions*, "Speeds"). **Ruling:** the join's final. **Edits:** *wind*; the doubt (R15).
- **K16, the weather column at 11.40.** OB4 took "the front of three at Nelson's head" from Tizard's plan; the order of battle's bullet in *brief* drew the three-deckers "almost abreast" in the last beat; *oob* described the column so. Against: CL15 and *plan* ("The columns to 11.40"): line ahead to the end of the scene, the bunching in the last half hour before the Victory broke through (`memorandum.md` C16's ruling); and the join's end offsets, Tizard's own plan, on which the column is a close file lying back along about 247°, the Téméraire about 0.12 nm and the Neptune 0.23 nm astern (`positions-british.md` C17, C20). **Ruling:** at 11.40 the weather column is Tizard's close file; the front of three is the committee's "last moment" before contact (rusi1913 p. 1515), in scene 4. Reason: the final join's offsets and the memorandum's ruling agree; `oob-open.md` C3 had carried the committee's last moment into "the last beat", though the plan itself shows a close file. **Edits:** OB4; the bullet in *brief*; *oob*; the doubt on the last half hour.
- **K17, the Victory's aim.** CL16: "her bow points at the Santísima Trinidad's bow"; *plan*: "the Victory points at the Trinidad's bow up to 11.40", "the Victory's bow on the Trinidad's". Against: the join's ruling J7 and PO4: the hull on the logged E by N, about 21° to port of the track; her log has her "still standing for the enemy's van" (*positions*). At 11.40 the Trinidad bears about 081° from her, the hull 058°. **Ruling:** the join's: the aim is drawn by the track, which runs at the Trinidad's bow just ahead of the Bucentaure; the hull keeps the logged heading, turned by at most a third if it reads wrong on screen. **Edits:** CL16; *plan* (twice). For the join's check: section 4.
- **K18, a move to port before 11.40.** CL16: "any move to port comes after 11.40"; *plan*: the feint, Desbrière's run and the committee's move to port "all of it after 11.40". Against: PO14, an optional turn of at most 5° to port after Collingwood's telegraph, about 11.05–11.15. **Ruling:** PO14 stands, as an option the positions own; the committee's move and Desbrière's run stay after 11.40. **Edits:** CL16; *plan*.
- **K19, the Revenge.** OB3: "the Revenge drawn tenth, in that group" (the group about 1.5 nm astern of the Achille). Against: PO6 and the join's input (`positions-british.md` C32; `scene3-join.ts`): her forward place, (−0.92, −1.38) from the Victory, just astern of the Achille, since she came into action ten minutes after the Royal Sovereign. **Ruling:** the join's place is drawn; the count, tenth in James's order, stays the data's (her card already says she was in action early). **Edits:** OB3; the doubt on her two places.
- **K20, the allied line's length.** OB5's "What" was `oob-open.md`'s choice of Tizard's 5 nm, with the join's 3.3 nm added after; the order of battle's bullet in *brief* called the length "a licence still to settle between the notes". Against: J5, the tracks take 3.3 nm (range 2.6–5.4). **Ruling:** J5; OB5 now leads with the 3.3 nm drawn and gives the two notes' readings either side. **Edits:** OB5; the bullet in *brief*.

Checked and found consistent (no edit): the held sun's 3½° (J2) and 3.6° (WL1), one figure rounded two ways; the Royal Sovereign from the Santa Ana at 12.00, 0.85 nm in *oob* (`oob-open.md` C18) and 0.88 nm in *positions* (the join), inside the plan's ±0.1 nm; the British ensigns at 11.30–11.40 (BL7, A2 part 1); the admirals' flags by ship (BL6, A2 part 2); the Pickle's rig (*hulls*, A3 part 1); the red lids (HN13, A2 part 3); the bearing up and the sail made (CL7, PO3, BL11); Collingwood's telegraph's hour (CL5, PO14); the Euryalus's station (PO13, *signals*); the allied wear's hours (PO10, *signals*, *French*).

## 4. For the join's check (nothing in the join was edited)

- **The Victory's hull at the end (K17).** The licences now read her aim by the track. At 11.40 her hull on E by N points about 23° to port of the Trinidad (which bears about 081°) and about 26° to port of the Bucentaure; the remedy, at most a third, would bring it to about 065°. Whether the end should take the remedy by default, so that the bow reads nearer the Trinidad as `memorandum.md` asked ("heading for the Trinidad's bow until 11.40"), is the join's question or A3's on screen.
- **The weather column's head (K16).** OB4 now agrees with the join's end offsets (Tizard's close file). The join's rule eases the offsets about two-thirds by 10.00, while its own exception lets the weather column be drawn longer and looser at 9–10; the curve between them is not set anywhere and will be A3's, in the movements.
- **The gap astern of the Redoutable (OB6).** By C13's rule (each ship between the Bucentaure and the Santa Ana moved in proportion to how far south she lies), the Redoutable ends about 0.14 nm south of the Bucentaure and the Santa Ana 1.21 nm at 189°, so the gap is about 1.06 nm: at the top of OB6's "about ¾–1 nm" and near Tizard's 1.1. Arithmetic here, from the note's figures; worth confirming with the script's own places.
- **The Royal Sovereign from the Santa Ana at 12.00:** 0.85 nm in the order of battle's measure of the plan, 0.88 nm in the join; inside the plan's precision, no edit.
- **The Revenge (K19):** OB3 now cites the join's input, her forward place; nothing to change in the join.

## 5. Open items (data or code; nothing changed)

- **The Thémis's time for the leading ship to make more sail** (D16): 8.20 in `signals.md` C26, read on the page image, against 08:40 in `order-of-battle.json` (`formation.allied.signals[6].time`); carried from the history's doubts, to look at when the JSON is next touched.
- No contradiction needed a change in the data or the code: the drawn look already follows the owner's answers (the Entreprenante's paint, the Pickle's rig, the Trinidad's bands, the red lids, the French paint), and the join's input already places the Revenge forward.

## 6. For the owner

None. Every contradiction was ruled by the brief's rules, by a later answer of his or by the join's final rulings. The two that will show on screen (the Victory's hull against her aim at the end; the weather column's head at 11.40) follow the sources and the join, and he will see them in A3's movements.

## Counts

97 licences inventoried (the join's 11 rulings and the 86), with 22 choices stated only in the history notes and 16 doubts that state a choice. 16 repeats merged (15 across topics, 1 within one), 20 contradictions ruled (6 against a later answer or note of the owner: K1, K2, K4, K5, K6, K8; 6 against a later decision or find of the look: K3, K7, K9, K10, K11, K12; 5 against the join's final rulings: K15, K16, K17, K19, K20; 3 between topics' readings: K13, K14, K18), 5 items for the join's check, 1 open data item, none for the owner.
