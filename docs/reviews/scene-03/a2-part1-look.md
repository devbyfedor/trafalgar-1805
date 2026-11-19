# Scene 3, A2 part 1: independent review of the ships' look

Reviewer: one independent critic who did not make the drawings. I judged the 14 committed screenshots in `docs/screenshots/scene-03/ships/` (commit 91a0631, from the labs build of 61662d9; 1920×1080 px = 1280×720 CSS at 1.5). I compared them with the bar, `docs/screenshots/scene-02/boulogne-sea/craft-vs-victory.png`. The rules are `docs/scene-03-brief.md` `<concept>` (Colour, The ships, the hero view, the fly-to, "Forbidden in this scene") and the avoid list in `docs/scene-01-brief.md`. The history is `docs/history-notes.md`, the four "How the … looked" subsections and "The light on the ships and the views". I zoomed with `scripts/dev/sheet.mjs --crop` at 2–8× (the crops are outside the repository). I read `src/scenes/03-fleets/look/` only to name the cause of what I saw. Boxes are `x0–x1, y0–y1` in px of the 1920×1080 frame.

## Verdict

The hulls are close to the bar. The three-decker's sheer, decks, chequer, stern tiers and tumblehome read as the Victory. The 74 reads as a lower, longer two-decker. The sail plans by hour follow the history. The light comes from the stated sun on the hulls and on the sails' faces.

The ships do not yet reach the bar, for five reasons:
- **The sails are cheaper than scene 1's.** They are one flat cream under an even ruled grid, with no belly and no warm dawn light.
- **The hulls are not engraved.** When the colour comes in, the engraving goes away. The finished hull is a flat vector fill. The brief says the ink stays on top.
- **Rigging shows through sails** that should hide it, in every view from forward of the beam.
- **The French 74 at 11.00 looks broken.** Her backed main topsail is twisted into a kite. Her other sails vanish edge-on. Her furled courses are white capsules.
- **The approach flags fail.** The Union jack collapses to a scrap. The ensign's canton is a coarse checker.

At 40–60 px the chequer muddies to brown. The French and British 74s cannot be told apart by paint (S11).

## MUST (fix before the owner sees it)

**M1. Rigging painted over the sails that hide it.**
- Where:
  - `british-dawn-fly.png`: the main lower shrouds and ratlines are a dark fan over the main course (870–930, 757–847). The fore ones lie over the fore course (1033–1077, 780–857). Narrow V-shaped topmast and topgallant shrouds cross the main and fore topsails and topgallants (911–961, 550–762; 1064–1092, 644–781).
  - The same in `french-dawn-fly.png` (main topsail and topgallant, 980–992, 552–759).
  - Both new types in `compare-one-scale.png`, and the bow and beam views of all four sheets.
- What is wrong: seen from forward of the beam, the square sails hang forward of the shrouds and topmast shrouds, so they must hide them. The sails read as see-through, with a wireframe behind them. That is the 3D-render tell the brief forbids. Cause: each mast's sails are sorted by the mast's centre, but the near side's shroud item sorts nearer. So it is painted after its own sails (`rig.ts`: `mastGroup` and `shrouds` are separate items).
- Fix: lay each mast's shrouds inside its mast group. Draw them before the sails when the sails' fore faces show, and after them when their after faces show. Or clip the shrouds by the sail outlines.

**M2. The French backed main topsail is a twisted kite.**
- Where:
  - `french-forenoon-fly.png`, main topsail and topgallant (880–1016, 552–780): a diamond that narrows to a point on the main yard.
  - `french-forenoon-sheet.png`: port beam (1180–1240, 838–888), port bow (1660–1715, 792–878) and starboard quarter (1647–1700, 383–467).
  - `french-forenoon-sizes.png` at every size.
- What is wrong: `braceOf` swings the backed topsail and topgallant yards to −0.35 × 42°. The main yard, which holds the topsail's sheets, stays at +42°. So the sail twists 57° between head and foot. When a ship heaves to, all the main mast's yards are braced aback together.
- Fix: brace the main yard with the backed sails above it. Every yard on a mast is aback when its topsail is.

**M3. Sails have almost no camber across their width, so a braced sail vanishes edge-on.**
- Where:
  - `french-dawn-sheet.png`: the starboard bow (620–860, 350–560) and port quarter (580–820, 760–970) views show the 74 under what look like bare poles.
  - `french-forenoon-sheet.png`: port bow and starboard quarter.
  - `french-forenoon-fly.png`: fore and mizzen, as slivers.
- What is wrong: after the wear the British see the allied line from its port side. Views near the port bow will be common, and there the line will look unrigged. The history has topsails and topgallants set. Cause: in `sheetOf` the belly at the leeches is still 62 % of its centre value. The sail is a plate pushed forward, flat across the yard.
- Fix: let the belly fall to about zero at the head's yardarms and the leeches, a full sin(πu) across. Make it deeper for close-hauled sails, so an edge-on sail shows a crescent of canvas.

**M4. The sails are flat and ruled: cheaper than scene 1.**
- Where:
  - `compare-one-scale.png`: scene 1's Victory (top left) beside scene 3's (bottom left), at one scale.
  - `british-dawn-fly.png`, all sails.
- What is wrong:
  - Scene 1's canvas carries the dawn's warmth and its belly in tone. Scene 3's sails are one flat cream (about RGB 232,220,190), with an even grid of seams and evenly spaced horizontal rules on top.
  - Luminance in the main topsail spans 190–225 (10th–90th percentile). Scene 1's crop of the same size spans 98–216, though that figure includes its shrouds.
  - The sunlit dawn faces carry no warm light, although the brief says "lit from the sun's bearing at that hour".
  - Sails are about two thirds of each ship, so this sets the whole ship below the bar.
- Fix: model the belly, either by a graded wash or by hatching that follows the form, denser toward the shade; now it has neither. Tint the sunlit faces with the hour's sun. Let the seams curve with the belly, varying in weight and spacing. Drop the regular horizontal rules except the reef bands.

**M5. The engraving disappears when the colour comes in.**
- Where:
  - `engraving-british-dawn.png`: at 0 % the black side is hatched. By 70–100 % the hatching has faded out (`hull.ts`: `bare = 1 - colour.hull`).
  - `british-dawn-fly.png` at 8× (900–1020, 840–920): the lit side is flat fills with clean polygon edges. It has no ink but the outlines and two hairlines under the rail.
- What is wrong: the brief says "the ink stays on top; colour lies under it". The finished ship reads as a flat vector illustration with outlines, not as a hand-coloured print.
- Fix: keep the plate's strokes at full strength in the finished print, with the black side's hatching and the bands left as paper and washed ochre. Only the washes should come in.

**M6. The Union jack on the fore topgallant stay is an unreadable scrap.**
- Where: `british-approach-fly.png`, 1138–1170, 604–618.
- What is wrong: the jack's hoist is laid along the stay, which slopes forward and down. Its fly streams forward in the following wind. So hoist and fly nearly coincide, and the flag collapses into a twisted sliver of red and blue. At 11.30–11.40 this is one of the two British marks.
- Fix: hang the jack from a point on the stay with a vertical hoist on a halyard, streaming downwind like the other flags.

**M7. The white ensign's canton is a coarse checker.**
- Where: `british-approach-fly.png`, 795–837, 737–758.
- What is wrong: the design is sampled once per cell of a 22×10 cloth mesh. The canton gets 11×5 flat cells, so its saltires and white borders become random red and blue blocks. This is the nation's ensign in the fly-to at the scene's end.
- Fix: draw the flag designs as vector shapes, or a pre-drawn texture, mapped onto the cloth mesh. This also serves the jack (M6).

## SHOULD

**S1. Figureheads drawn as a pale disc.**
- Where: `british-dawn-fly.png` near (1155, 885); `french-dawn-fly.png` near (727, 897); a white dot at the bow in every bow and beam view of the sheets.
- What is wrong: it reads as a plate or a lamp, not a carved figure.
- Fix: a small toned silhouette. For the Victory, two cupids holding the arms, coloured as scene 1 (victory-hull §3.2). For the French, a pale figure.

**S2. Furled courses drawn as a stroked line with round caps, toned as if lit from straight above.**
- Where:
  - `french-forenoon-fly.png`: white capsules (926–962, 748–780; 1056–1086, 748–776).
  - `french-dawn-fly.png`: flat grey bars along the fore and main yards (742–896, 784–796; 886–1080, 752–768).
  - `against-the-sun.png`: the brightest marks on the backlit French ships (1237–1307, 593–602; 1313–1387, 597–605).
- Fix: a lumpy roll on top of the yard, fuller at the bunt, with gaskets. Tone it by its side to the sun, and keep it darker than the set canvas against the light. No round caps.

**S3. Against the dawn sun the allied ships do not read dark against the light.**
- Where: `against-the-sun.png`, the three 74s (815–1465, 480–680).
- What is wrong: their faces toward the eye are in the sun's shade. Yet their ochre bands keep about 70 % of the lit value (about RGB 146,117,74, against 213,160,92 lit in `french-dawn-fly.png`). The sails are a flat mid grey-beige with no glow at the edges. With S2 they read as evenly lit, against the brief's hero view and the history's "dark against the light".
- Fix: let the print's hatching carry the dark (cross-hatch the hull and the after faces). Dull the bands toward the black. Give the backlit canvas its translucent warmth at the leeches and the foot, not a flat grey.

**S4. The lower studding sail hangs in front of the gun tiers.**
- Where: `british-forenoon-fly.png` and `british-approach-fly.png` (1110–1180, 775–910); `british-dawn-sheet.png`, port bow (1633–1660, 893–953).
- What is wrong: its foot is set 3.2 m above the water (`rig.ts`, `studding`), below the Victory's middle-deck sills (3.75 m). A lower studding sail's foot is spread by the swinging boom from the fore channel, which is 7.0 m up in her spec.
- Fix: put the foot at the fore channel's height and draw the swinging boom.

**S5. Flags go edge-on and vanish.**
- Where:
  - `british-dawn-fly.png`: Nelson's flag in the fly-to is a sliver (1084–1091, 559–597).
  - `british-forenoon-sheet.png`: it is gone in the astern view, which is the hero view's bearing at 11.00 with the wind nearly astern.
- What is wrong: the wave is 10 % of the fly. In a light air at 3 knots a flag droops and folds. It never shows as a line.
- Fix: deepen the wave and the droop, more so in light airs, and add a twist, so some face and the cross always show.

**S6. The ensign at the peak is hidden behind the spanker.**
- Where: `british-approach-fly.png`, 790–860, 738–790.
- What is wrong: the flag streams to leeward, on the eye's side of the sail, yet the spanker covers its lower hoist. Cause: the spanker is put in the near layer whenever the eye is abaft (`c[0] < -0.25`), and the flag sorts behind it.
- Fix: lay the peak's flag in the spanker's layer, and order it by which side of the sail it streams.

**S7. No contact with the water.**
- Where: every fly view and `against-the-sun.png`.
- What is wrong: the hull's lower edge is a hard line on a smooth sea. There is no waterline wash, no bow wave at 3 knots, no reflection and no shadow. The bar's chaloupe sits in its reflection, and scene 1's Victory sits in her sea. At the fly-to the ship looks pasted on.
- Fix: draw with the sprite a broken waterline in the sea's wash, a little white at the stem, and a short, broken, faded reflection. Against the light, make it a dark reflection across the glitter path.

**S8. The lab's fly views put the lit side in front of the sun.**
- Where: `british-dawn-fly.png` and `french-dawn-fly.png`.
- What is wrong: the chart behind is always looking about 84°. So a drawing of her lit side stands before the rising sun, which cannot happen. At dawn the fly-to of a British ship looks west, away from the sun. The owner will judge the fly-to from these frames.
- Fix: turn the chart's camera to the look azimuth the drawing uses, or caption these views as sheets, not scene views.

**S9. At 40–60 px the chequer averages to brown bronze.**
- Where: `british-dawn-sizes.png`, 40 px (235–315, 740–785) and 60 px (685–795, 740–780).
- What is wrong: lids and bands about a pixel each make a mottled brown hull, not a black side with three pale streaks. A ship's paint is meant to read at the pass sizes.
- Fix: below about 70 px, draw each band as a continuous pale streak, as a small engraving would. Add the lids only from about 2 device px.

**S10. The uncoloured print is a pale cut-out, and the colour comes in as a cross-fade.**
- Where: `engraving-british-dawn.png`, ahead and astern at 0 % (195–310, 360–555; 165–285, 775–965), and the 35 % and 70 % stages.
- What is wrong: at 0 % the hull and sails are opaque paper-coloured fills with faint, open hatching. A black hull should already read dark on the plate. The middle stages read as a ghost fading into a coloured ship, not washes laid on a finished plate.
- Fix: give the 0 % plate its full tonal drawing (dense strokes on the black side, shade hatching on the sails), and bring in only the washes under it (with M5).

**S11. The French 74 is painted exactly like the British.**
- Where: `compare-one-scale.png`, both new types; the sheets at 90–120 px.
- What is wrong: she is black with ochre bands and black lids, and her ochre is only slightly yellower (`#c6a066` against `#c29a77`). From 40 to 120 px the two cannot be told apart by paint, and in scene 3 no French flag flies. That is defensible history: Badcock saw "double yellow sides" like the British, and Nelson's hoop order existed for this. But the brief says a ship reads as her nation by her paint and her flag.
- Fix: this needs the owner's decision. One option within the history notes: the French majority with plain ochre bands, lids in the band colour (`bandStyle: "plain"`, already in the code). That is still "double yellow sides", but reads as continuous streaks, not a chequer. Otherwise accept the likeness and let the names and cards carry the nation.

## COULD (polish for later)

- **C1. The beakhead bulkhead is a flat slate-blue box with four black openings** (`british-dawn-fly.png`, 1100–1140, 865–895; the only blue on the ship in the bow views). Fix: add its ochre pilasters, mouldings and doors (victory-hull §3.2) so it reads as carved work. The blue is rated low-medium.
- **C2. The quarter galleries are flat boxes of blue panes** with no upper or lower finishing (`british-dawn-fly.png`, 755–790, 840–880; `british-approach-fly.png`, 755–800, 870–910). The Victory's quarter boats are not drawn, though the history has them hanging on her quarters all through scene 3. Fix: add the finishings and the two boats on their davits.
- **C3. The ensign's canton covers half the width of the cross's arms.** Fix: bound the canton by the arms.
- **C4. The rig is heavy at 40 px** (`french-forenoon-sizes.png`, 240–310, 715–780): the masts are thick ochre bars and the shrouds solid dark wedges. Fix: let the line weights thin with the drawing's size down to hairlines, and lighten the shroud fans.
- **C5. The French forenoon wind contradicts her trim.** `windTo: 70` (wind from about 250°) on heading 000 puts the wind 110° off her head, abaft the beam. Yet she is braced sharp and lying to. The history has a WNW to W wind with heads NNE to NE. The visible effect now is small, but it will drive her flags and sails in scene 4. Fix: a wind from about 285°, or head her about 340°.
- **C6. In quarter views the tumblehome makes the lids lean about 28°.** In `against-the-sun.png` the near Victory's lids read as slashes (270–460, 690–770). This is consistent with the section in `fleet.ts`, which falls 1.9 m between 2.3 and 5.5 m and is then nearly vertical. Fix: check that fall against the 1788 plan before part 2's types copy it; a smoother curve would spread the lean.
- **C7. Two optional items from the notes are missing:** a second jack on the fore or main topmast stay (medium), and the lower studding sail's swinging boom (with S4).

## Answers to the five questions

1. **Real ships of their types and nations, at the bar?**
   - The hulls and sail plans: yes, at 90–120 px and at the fly-to.
   - At the fly-to the ships fall below the bar: in the sails (M4), the engraving (M5), the layer order (M1), and the French at 11.00 (M2, M3, S2).
   - At 40–60 px the British paint muddies (S9).
   - British and French 74s cannot be told apart by paint (S11). The figureheads are discs (S1). The ships have no contact with the water (S7).
2. **The forbidden lists.**
   - The drawings have no modern UI, team colours, glow or bloom, drop shadows, photo textures or particles. The sun's halo is the chart's, from the approved scenes.
   - Two forbidden items do occur. The 3D-render look: rigging seen through sails (M1), and dead-flat planes under a ruled grid (M4). "Cheaper than scene 1": M4 and M5, plain in `compare-one-scale.png`.
3. **Drawing and geometry.**
   - Parts in the wrong order: M1, S6.
   - A twisted sail: M2. Sails that vanish edge-on: M3.
   - A broken flag: M6, M7.
   - A sail in an impossible place: the lower studding sail in front of the gun tiers (S4).
   - Wrong light: the furled rolls lit from above in contre-jour (S2).
   - The views' perspective holds: the orthographic drawings sit right at these distances, and lit and shaded sides follow the stated sun.
4. **The history.**
   - These follow the notes: the paint, three bands on the three-decker and two on the 74, black lids, yellow hoops on yellow lower masts and black on buff, Nelson's flag at the fore from first light, no colours before 11.30, the white ensign at the peak at the approach, no French flag, the British sails and studding sails by hour, and the French sails at dawn.
   - Departures:
     - The French at 11.00: lying to is intended, but the drawing is twisted (M2), and the wind contradicts the trim (C5).
     - The jack's hang (M6).
     - The quarter boats are not drawn (C2).
     - The hero view's "dark against the light" is not met (S3).
5. **The engraving.**
   - It does not yet read as a hand-coloured print.
   - The finished hull is flat vector with outlines (M5). The sails are ruled, not drawn (M4).
   - The uncoloured plate is pale and open (S10), and the colour arrives as a cross-fade.
   - What is engraved works: the shade hatching on the shaded sides and the dark seams in backlit canvas.
