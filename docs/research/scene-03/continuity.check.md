# Check: the join with scene 2 (`continuity.md`)

Scene 3 research, session 47 (18 November 2026). Independent check of `continuity.md` and `scripts/research/scene3-join.ts` as committed in 159b435 (both unchanged since; the tree checked was HEAD 03296a3). The note itself is left as it is; the rulings on these findings are the main session's.

## What was checked

- **The computation.** `scripts/research/scene3-join.ts` was run as the note says (exit 0) and read line by line for its method: the frames, the longitude scale, the rotation's sign, the clock, the drift, the renaming rule.
- **Every number** in `continuity.md` against the script's output: the waypoints, the three readings, scene 2's last frame, the renaming, the British offsets, the frigates. About 140 numbers in all.
- **Every claim** against the notes it cites (`positions-british.md`, `positions-allied.md`, `signals.md`, with `weather-light.md` for the sun and `positions-allied.check.md` for one cited suggestion) and against scene 2's code. Read only: `fleets.ts` (`DAWN`, `DAWN_EASE`, `dawnBerths`, the ship lists and rigs), `beats.ts` (`LAST_HOLD`, the clock, `dateLineAt`), `lanterns.ts`, `director.ts` (`LIGHT`, the fleets' labels), `camera.ts` (the last frame), `components/chart/light/states.ts` (the "dawn" light), `components/chart/fx/Lights.ts` (how lanterns stand apart) and the glyph layer under `components/chart/glyphs/`. The brief, `docs/scene-03-brief.md`, for what scene 3 must show.
- **Three computations of the checker's own**, in scratch scripts outside the repository that read the same `fleets.ts`:
  - the sun's height and bearing on 21 October 1805 at 36°08′ N by local apparent time;
  - the Royal Sovereign's place against the allied line in the join's end frame;
  - the allied closing-up with the ships' headings taken into account, and other renamings of the allied glyphs (least squares, least largest move, the Algésiras kept on her own glyph).

## Findings

### F1. The first frame "about 6.00" does not match the sun in that frame. Severity: high.

- **The claim** ("For the scene", second bullet): scene 3's first frame is at first light, about 6.00. Nothing in scene 2's last frame depends on its hour, because the light follows the scroll. The hour is "licence-free".
- **The problem.**
  - The light does follow the scroll (`director.ts`, `LIGHT`), and the date line shows no hour (`dateLineAt`, `formatDay`). Both points are right.
  - But the light the scroll lands on is the chart's "dawn" state (`LIGHT` from p 0.995). That state puts the sun 4.1° up at 102.5°, with its disc drawn (`states.ts`: `sun: { azimuth: 102.5, elevation: 4.1 }`, `sunDisc: 1`, "where scene 1 leaves it").
  - The last frame's camera looks along 77.5°, pitched 13° down, through a 40° lens (`camera.ts`; its comment says the sun is rising on the right). The sun stands 25° right of the view's axis and about 17° above its centre, so it is inside the frame.
  - The computed sun is 4.1° up at about 6.50 local apparent time. `weather-light.md` gives 2.0° at 6.40 and 5.7° at 7.00. The checker's own run gives 3.9° (refracted) at 6.50 and 4.7° at 6.54. At 6.00 the sun is about 6.1° below the horizon, at civil dawn, with no disc.
  - Scene 1, which is approved, shows the sunrise and ends with the whole disc clear. Scene 2 then returns to that same morning.
  - The brief asks for the sun "computed" at each beat and for scene 3's date line to show the hour (`<history>`; A4). It also asks for "no jump, proven by frames" (beat 0).
  - So at 6.00 scene 3's first frame would show a dated hour of about 6 a.m. under a sun that scene 2 draws as risen about 25 minutes earlier, while the computed sun puts it 6° below the horizon. Either the sun jumps at the handoff, or it is held about 50 minutes ahead of the clock. Neither is free of licence.
  - Scene 2's own comment on the 047° hulls also gives about 6.50, as the course after bearing up (`fleets.ts`). The last frame therefore mixes hours: places of first light, a clock of 6.36, and a sun and hulls of about 6.50.
- **Fix.** Say plainly that the first frame's hour is a licence, and choose one of two readings in `decisions.md`:
  - **(a)** The clock starts at 6.00, as the brief's beat 1 has it. Places, signals and the first three hoists then stand at their hours. The sun and sky are held at scene 2's "dawn" state (4.1° up, 102.5°) until the computed sun reaches them at about 6.50, then follow the computed sun. This is a licence of up to about 50 minutes on the sun.
  - **(b)** The clock starts at about 6.45–6.50. The sun and the 047° hulls are then exact. Scene 2's places stand about 1.5 nm behind (the fleet's run in 50 minutes, within the places' own error), and Nos. 72, 76 (ENE) and 13 fall before the first frame, against the brief's beat 1.
  - The checker leans to (a), because the brief's beats and the research's tracks all start at 6.00. Since it changes what the owner sees in an approved handoff, it may be worth one question to him.
  - Correct the words "licence-free" and "nothing in the frame depends on it".

### F2. The end frame ties the two fleets at one pair of ships only, so the lee column ends opposite the wrong ships. Severity: high.

- **The claim** (C5, C6, C8): the tracks are tied to Tizard's plan through the Victory's place against the Bucentaure. The Royal Sovereign takes Tizard's offset from the Victory, (0.10, −0.80). The allied ships take `positions-allied.md` C19's offsets from the Bucentaure.
- **The problem.**
  - The two frames come from different plans. The British offsets are Tizard's. The allied shape is the allied note's, fitted to the French plans, and it is much more compact than Tizard's allied line, which is Desbrière's amended.
    - In the allied note the Santa Ana lies 0.54 nm at 158° from the Bucentaure.
    - On Tizard's plan she lies 1.21 nm at 189°, measured from `positions-british.md` C20: the Santa Ana (+0.97, −0.96) and the Bucentaure (+1.15, +0.24) from the Victory.
  - The join fixes only the Victory–Bucentaure pair. With it, at 12.00 the Royal Sovereign stands at BF (10.80, 1.39) and the Santa Ana at (12.05, 1.93).
  - The Santa Ana is then 1.36 nm from her at 067°, two and a half points on her port bow. The ship due east of her is the Algésiras, 1.05 nm at 091°, with the Pluton (1.15 at 081°) and the Fougueux (1.27 at 073°) close by.
  - On Tizard's own plan the Santa Ana is 0.88 nm at 100° from her. The narratives put her 0.25–0.6 nm off at the first gun and breaking through astern of the Santa Ana 7–15 minutes later (`positions-british.md` C12, C22). On the join's geometry that would take 5–8 knots.
  - At the scene's end, 11.40, the Santa Ana bears 073° from the Royal Sovereign at 1.83 nm. The lee column therefore approaches the head of Gravina's squadron, not the gap astern of the Santa Ana where every source puts the break (`positions-allied.md` C14).
  - The allied note left this spacing to the British side ("Not found": the break-in points that would fix the Bucentaure–Santa Ana spacing). The British note placed the Santa Ana from Tizard (`positions-british.md` C32). So the join is where the two had to be reconciled, and it does not do so.
- **Fix.** Add a second tie, the Royal Sovereign against the Santa Ana, and rule between the two shapes. Either:
  - **(i)** keep the allied note's shape and move the lee column's end so that the Royal Sovereign lies about 0.9 nm west of the Santa Ana. Her offset from the Victory becomes about (+0.5, −0.1), against Tizard's 0.82 nm at 172° for the leaders; or
  - **(ii)** keep Tizard's leaders and open the allied centre, the Santa Ana about 1.2 nm south of the Bucentaure as on Tizard's plan, against the allied note's plans (0.45–0.6 nm); or
  - **(iii)** split the difference and record it.
  - The Victory's tie is unaffected: in the join she ends 1.14–1.17 nm from the Héros, the Santísima Trinidad and the Bucentaure, as Tizard has her.

### F3. The lanterns in the last frame are not out, and one of them marks a renamed glyph. Severity: medium.

- **The claim** ("For the scene", second and seventh bullets):
  - the lanterns are gated by the night's share, which is zero in the last frame;
  - the last frame names no ship;
  - glyphs of one type and size look alike, so the renaming is invisible.
- **The problem.**
  - Only the British admirals' lights are gated so. They go out by the clock (5.45–6.20, `OUT_BY`) and by the night's share (`DARK`).
  - The combined fleet's lights burn at 55 % of full when the night's share is zero (`lanternsLit`, `FAINT = 0.55`). That is by the owner's answer of 16 November 2026, so that scene 2 ends as scene 1 opens, with that fleet's lights still burning at dawn (`lanterns.ts`).
  - Every allied ship of the line shows a stern light, and six flagships show a top light as well: the Bucentaure, the Santísima Trinidad, the Santa Ana, the Formidable, the Príncipe de Asturias and the Algésiras (Magon).
  - Under the chosen renaming the Algésiras's name goes to the Swiftsure's glyph, and the Algésiras's glyph, with its top light, goes to the Berwick.
  - In the last frame the glyphs are 10 CSS px tall or more (`DAWN_EASE`). A ship's top light stands apart from her stern light as her glyph grows from 5 to 16 px (`Lights.ts`, `APART_PX`). So the top light plausibly shows as its own faint point on that glyph. This was not verified on a frame.
  - The rest of the invisibility claim holds:
    - the fleets' labels stand at the centroid of all their ships (`director.ts`, `applyHeads`), so renaming within a fleet does not move them;
    - heading and size stay with the glyph;
    - type, size and lead are part of the renaming's class;
    - no other allied ship is singled out in scene 2's code.
  - The hour does not matter to the combined fleet's lights; F1 stands on the sun alone.
- **Fix.**
  - Correct the lantern sentence. Add to "For the scene" that scene 3 inherits faint allied lanterns, stern and top lights, and must put them out in beat 1. No record says when they were put out, so that is a licence for `decisions.md`.
  - Keep the flag officers' ships on their own glyphs, which here means the Algésiras. The checker's rerun of the join's rule with the Algésiras kept gives 19 renamed (not 17). The mean move stays 2.31 nm and the largest 4.43 nm, 9 ships move 3 nm or more (not 10), and 179 pairs change order (not 174). It costs nothing.

### F4. The speed check of the allied closing-up leaves out the ships' headings. Severity: medium.

- **The claim** (C9, "For the scene" seventh bullet): the closing-up asks at most 1.1 kn by 10.00 and 0.8 kn by 11.40, "up to about 1 kn" at the far ends of scene 2's line.
- **The problem.**
  - The figure divides each ship's straight-line move over the ground by the time from 6.00. But before the wear the line heads about south and can hardly steer. After it, the line heads about north, with the centre hove-to (`positions-allied.md` C9, C10).
  - A ship can close on the Bucentaure from the north only before the wear, by sailing south faster than she drifts. She can close from the south mainly after it.
  - The allied note's own estimates are 0.2–0.5 kn before the wear, 0–0.3 kn for the centre and 0.3–0.8 kn for the van after it. With the Bucentaure drifting as in reading C, those speeds allow at most about 1.5 nm of relative movement north and about 2.0 nm south by 11.40.
  - With the chosen renaming, 13 of the 33 need more (15 with no renaming).
  - The worst case is the French Neptune. She must come 3.7 nm south relative to the Bucentaure, and almost all of it before the wear: about 1.6 kn relative, three times the note's upper figure.
  - In ground terms, the Formidable, Neptune and Indomptable must lose 2.3–2.7 nm southward while the van after the wear opens out northward.
- **Fix.** Say what the closing-up really costs, about twice the allied note's speeds for 13 ships. Record it as the licence it is: an inherited one, since scene 2's 7.9 nm line is a convention that scene 2 may not change. Do not describe it as "up to about 1 kn". If the closing has to look possible on screen, let the north end come down before the wear and the south end come up after it, and say so.

### F5. The renaming gains little, and the note's own standard rejects the same gain for the British. Severity: medium.

- **The claim** (C9, C10): the allied glyphs are renamed within group and look; the British keep theirs, because renaming would save little.
- **The problem.**
  - The allied renaming lowers the mean move from 2.46 to 2.31 nm, 6 %. The largest move is unchanged (4.44 nm). Ships moving 3 nm or more rise from 9 to 10. Pairs that change order fall from 218 to 174.
  - The British renaming was rejected for the same 6 % (1.76 to 1.66 nm). The British case is different, since the British order is a record while the allied order is a convention, but the note gives the gain, not the order, as the reason.
  - Nothing better is to be had within the rule. The checker's least-squares assignment within group and look is the note's own, and a least-largest-move assignment gives the same mean and maximum.
  - The gain is capped by the classes themselves. All three French 80s stand at scene 2's north end, and the Spanish 74s at its south end.
  - Two wordings mislead:
    - "Gravina's squadron keeps its own glyphs" ("For the scene") reads as "no renaming there", but 7 of its 12 ships are renamed (C9's list). The meaning is that the squadron keeps its own set of glyphs.
    - "The Bucentaure, the Santísima Trinidad, the Príncipe de Asturias, the Santa Ana and the Rayo keep their own" names 5 of the 16 that do.
- **Fix.** Either give the one real gain, 44 fewer pairs crossing over, as the reason, or drop the renaming as not worth its cost: 17 changes of identity at the handoff for scene 3 to carry, and F3's light. Mend the two wordings in either case.

### F6. The remedy for the crab puts the weather column on East. Severity: medium-low.

- **The claim** ("For the scene", fifth bullet; C7): if the 21° between hull and track reads wrong, the weather column's hulls may be turned by up to half of it, to about 068°, "but no further (the signals note's avoid-list: no column on East)".
- **The problem.** East is 069° true. At its limit, 068°, the remedy is the very thing the avoid-list forbids. `signals.md` C6 is high that neither column steered 069° as a whole. The British note's version of the remedy said 067° and gave no such limit.
- **Fix.** Cap the turn at about a third of the difference (about 065°), or say plainly that the cap is East and conflicts with `signals.md` C6.

### F7. Two of reading C's reasons do not hold. Severity: low-medium.

- **The claim** (C6, "Why C"): C gives James's "scarcely seven leagues" to Cádiz, and it lies inside the allied check's suggestion for the noon centre, 36°10.5′–36°11′ N. It also "keeps scene 2's dawn".
- **The problem.**
  - C gives Cádiz light at 21.8 nm, about 7.3 leagues, which is more than "scarcely seven". B (20.6 nm) fits James. A (22.8) does not.
  - C's Bucentaure at 12.00 is at 36°10.4′ N. The line's chord centre (the Bucentaure − 0.44 nm) is about 36°10.0′. Both lie outside 36°10.5′–36°11′.
  - The allied check made that suggestion as one of two remedies (`positions-allied.check.md`, C17), and the allied ruling chose the other one, the licence. The British note read the suggestion as putting the Bucentaure about 1 nm north of the centre, which is its reading B.
  - All three readings start from scene 2's dawn, so keeping it does not tell them apart.
  - C also runs the centre north at 0.5 kn for 3¼ hours after the wear, above the allied note's 0–0.3 kn for a centre lying to (C10, C19). The note half-admits this under "Against it".
- **Fix.** Rest C on what holds: the cape bearing within half a point, and a hybrid of the two notes' drifts. State the three points above. Keep the confidence low to medium.

### F8. Smaller points of method. Severity: low.

- **The leeward set.** It runs only after the wear in the script (`bucAt`: `setKn * post`). `positions-allied.md` C10 gives about 0.1 kn "throughout", so 0.22 nm east is left out before the wear. (The allied note's own table is no more consistent: 0.05 nm east to 8.15.) Say so, or apply it from 6.00.
- **The Royal Sovereign's 10.00.** C8 moves her "10.00 V" waypoint to 10.30 fleet time. Yet C2 keeps the Victory's morning times on fleet time and leaves open whether only her noon entries are off. Apply one reading. The effect is 0.2 nm at most.
- **The Defence.** "0.72 kn against the Victory" should read against her column's leader, the Royal Sovereign (the script's `lead`). And "the kept names agree with the logs" is partly circular. The Spartiate's, Minotaur's, Thunderer's and Defence's end places are the British note's licences, set astern for their slowness (`positions-british.md` C32). The Spartiate logged 2 kn, like the Conqueror, which keeps her station.
- **The frigates' reason.** The frigates keep their glyphs "since scene 2's places for them come from their logs". But `fleets.ts` says no log fixes any of them at first light: each place is an estimate from where the night left her, from the reports. The decision stands; the reason should be the frigates' sourced stations.
- **The British hulls.** "Every British hull 044°–051°" holds for the ships of the line and the frigates. The Pickle is drawn on 075°.
- **Gravina's squadron.** "Scene 2 draws it to windward, as the research does": the research calls scene 2's 1.7–2 nm windward offset more than the sources support, a licence (`positions-allied.md` C3, ruling 5). The note's own C4 says the same.

### F9. Smaller points of record. Severity: low.

- **Missing corrections in C12.** `weather-light.md` says the scene's clock is the Victory's, and keys its sun table to her clock taken as apparent time. The clocks section of `positions-british.md` ("For the scene", "Clocks") says to run the date line on the Victory's clock. The morning numbers stand, since her clock and fleet time agree in the morning (C2), but the convention has changed and C12 should say so.
- **Reproducibility.** The note says every number comes from the script. A few are not printed by it: the British means 1.76 and 1.66 nm, which the checker re-derived from the printed rows (they match), and the count of British renamings. The script also labels its 26-ship British set "British 27" ("26 of 26").
- **Source keys.** "Keys as in `docs/research/trafalgar-order-of-battle.md`": rusi1913 is defined in `positions-british.md`, and desbriere-esp and desbriere-sketches in `positions-allied.md`.
- **Scale.** 1′ of longitude is 0.8076 nm at the script's 36.14°: "0.808" here and "0.807" in the notes are both rounding, without effect.

## What checks out

- **The script runs and reproduces the note.**
  - Every waypoint (6.00–12.00).
  - The three readings: places, cape and Cádiz bearings and distances, tracks, θ and s.
  - Scene 2's last frame: 73 ships; 27 + 33 of the line; the groups' centres and spans; the Royal Sovereign at 168° 3.57 nm; the Bucentaure at AF (0.07, 0.39); the order north to south; 218 of 528 pairs.
  - The renaming list and its figures, the British offsets, and the frigates, Africa and Euryalus. All agree within the rounding the note states.
- **The method is right.**
  - The frames: BF on `VICTORY_AT_DAWN`, which is exactly the Victory's berth, since she is her body's lead and unmoved by `DAWN_EASE`; AF's O at BF (11.31, 1.00).
  - The production ease is used: `trialEase` is null under Node.
  - The rotation is clockwise for positive θ, as a bearing turns, and the transform lands exactly on Tizard's place at 12.00.
  - The base track's legs are the logged headings on fleet time.
  - The renaming rule does what it says, ranking glyphs by scene 2's north–south order against ships by their end order within each class.
- **Scene 2's code** is read correctly: `LAST_HOLD` at `day(10, 21, 6.6)`, 6.36; no hour on the date line; the light keyed to p; the Bucentaure's place from `DAWN_EASE` (39 m west, 272 m south); the code's ordering of the main body only to put the two flagships near its middle.
- **The clock offsets and the signal hours** quoted from `signals.md`, and the corrections in C4 and C12 (the Bucentaure's dawn place in `positions-allied.md`; the 6.50 bear-up as the Naiad's time for the second No. 76).

## The rulings, judged

- **Fleet time as the story clock: sound.** It follows `signals.md` C1, the final note on the clocks. It agrees with the allied journals within about 10 minutes and puts the brief's last beat before "England expects". In the morning it coincides with the Victory's clock (C2), so the positions notes' morning hours stand. Add the conventions F9 lists.
- **First frame at first light, about 6.00: not as stated.** The places and the brief's beats support 6.00. But scene 2's last frame shows a sun about 25 minutes risen, which makes the hour a licence of about 50 minutes on the sun (F1). Rule (a) or (b), and record it.
- **The Bucentaure's end between the two notes (reading C): defensible** as a low-confidence licence that brings the allied officers' cape bearing within half a point. Two of its reasons fail (F7). The end frame it anchors needs a second tie, the Royal Sovereign against the Santa Ana (F2), before the tracks can be called tied.
- **British and frigates' glyphs kept: sound.** Some of the reasons need mending (F8).
- **Allied glyphs renamed within group and look: weak.** The gain is 6 % on the mean and nothing on the largest move, by the note's own standard for the British (F5). If it is kept, keep the Algésiras on her own glyph (F3).
- **"The renaming is invisible": true but for one mark.** No names show, the labels stand at the fleets' centroids, and heading and size stay with the glyph. Magon's top light on the Algésiras plausibly shows on a glyph that the renaming gives to another ship (F3).
- **"Nothing visible in scene 2's last frame depends on its hour": false.** The sun stands about 4° up, which is about 6.50 (F1). The combined fleet's lanterns burn faintly into the frame, though not by the hour (F3).

## Verdict

The numbers reproduce, and the method of the computation is sound. The note is not final as it stands. Two findings are high: the hour of the first frame against the sun scene 2 shows (F1), and the end frame tied at one pair of ships, which leaves the lee column opposite the wrong part of the allied line (F2). The lantern premise is wrong, and the renaming should keep the Algésiras or be dropped (F3, F5). The closing-up's cost is understated (F4). F6–F9 are corrections of wording, reasons and record. Once F1 and F2 are ruled and recorded in `decisions.md`, and F3–F5 are mended, the join can carry the history section's continuity points.
