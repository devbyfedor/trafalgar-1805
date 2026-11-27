# Scene 3, A2 part 2: independent review of the ships' look

Reviewer: one independent critic who did not make the drawings. I judged the 64 screenshots in `docs/screenshots/scene-03/ships/` (commit `736e2fb`, from the labs build of `f57833f`; 1920×1080 px = 1280×720 CSS at 1.5): for each new type the dawn and 11.00 sheets, the dawn and 11.00 fly-to and the sizes; `british-74-approach-fly`; the paint frames; `lineup-one-scale`; the three line frames; `against-the-sun`; and part 1's fourteen as retaken. The bar is `docs/screenshots/scene-02/boulogne-sea/craft-vs-victory.png` and part 1's look as fixed (`a2-part1-look.md`). The rules are `docs/scene-03-brief.md` `<concept>` and the avoid list in `docs/scene-01-brief.md`. The history is `docs/history-notes.md` ("How the British fleet looked", "How the French ships looked", "How the Spanish ships looked", "The light on the ships and the views"). The research is `docs/research/scene-03/forms/` and its checks, and `docs/decisions.md`, "Scene 3, stage A, A2 part 2". Three checks landed after the shots (`four-decker.check.md`, `eighty.check.md`, `spanish-three-decker.check.md`); I used them only where they touch the look. I zoomed with `scripts/dev/sheet.mjs --crop` at 2–8× (the crops are outside the repository). I read `src/scenes/03-fleets/look/` only to name causes. For M3 I evaluated `HullModel.visible` once, from a script outside the repository. Boxes are `x0–x1, y0–y1` in px of the 1920×1080 frame.

The code changed after `f57833f` (`0d8c325`, `e49d003`, `63d7bcd`), but only in the types' measurements and rigs (`british.ts`, `spanish.ts`, `spanish3.ts`, `trinidad.ts`). The painter (`hull.ts`, `rig.ts`), the paints, the roster and the moments did not change, so every finding below still holds on the current tree.

## Verdict

The new types are faithful to their research, and they hold part 1's level as fixed:
- The Trinidad reads as longer and more crowded with ports, not taller, as her research says.
- The Santa Ana class shows three tiers under a quarterdeck rail that rises aft. The Rayo is flush-sided, short and high.
- The 80s are a port longer than the 74s. The 64s are about 0.9 of the 74s at one scale.
- The rigs from the tables show where it matters: the French 74's equal fore and main topsails; the Spanish masts upright with a steep bowsprit.
- The sails follow the history by hour and by fleet.
- The paints vary across the allied line without team colours.
- The Trinidad's two paints are drawn fairly side by side.

Four things stop it from going to the owner:
- **Seven Nelsons.** Every British three-decker flies Nelson's flag at the fore. Collingwood's blue flag and Northesk's flag at the mizzen are missing.
- **The dark paints erase the lower tiers.** In the broad, all-black and 1781 paints, 21 of the 33 allied ships lose their lower tier or tiers. The two-deckers read as one-deckers, and the Santa Ana as a frigate. The Swiftsure and the Berwick show no gun ports at all.
- **A stray line through every stern** in the quarter views. This affects every 11.00 fly-to, part 1's types included. The cause is a sliver of the far side painted over the stern face.
- **The figureheads read as pins.** The Trinidad's colossal white Holy Trinity is three white rods with ball heads, hanging off her head.

Beyond these:
- The Spanish types' sheets are drawn in a paint none of their ships wore (S1).
- The chequer reads tan at 40–60 px (S2).
- The lit sails are still flat beside scene 1's (S3).
- The Spanish sterns lack the horseshoe arch their research gives them (S4).

## MUST (fix before the owner sees it)

**M1. Every British three-decker flies Nelson's flag.**
- Where:
  - `line-weather-forenoon.png`: the Victory (208–224, 355–372), and also the Téméraire (528–545, 355–372), the Neptune (848–865, 355–372) and the Britannia (1808–1825, 355–372).
  - `line-lee-forenoon.png`: the Royal Sovereign (192–206, 262–276), the Dreadnought (513–526, 588–600) and the Prince (833–846, 913–925).
  - Each flies a white flag with the red cross at the fore masthead. These frames are at 11.00; by the code, the same flag flies at dawn and at 11.40.
- What is wrong:
  - Cause: the flag belongs to the type's moments. It is set in `BRITISH_DAWN.flags` in `fleet.ts`, and `BRITISH_FORENOON` and `BRITISH_APPROACH` inherit it. The roster gives that drawing to all seven three-deckers.
  - The history (history-notes, "How the British fleet looked: flags"):
    - Nelson, vice-admiral of the White: at the Victory's fore only.
    - Collingwood, vice-admiral of the Blue: a plain blue flag at the Royal Sovereign's fore.
    - Northesk, rear-admiral of the White: a white flag with the red cross at the Britannia's mizzen.
    - The Téméraire, Neptune, Dreadnought and Prince: no admiral's flag.
  - On the review's pass along the columns, seven Nelson flags would read as a mistake at once. Collingwood's flag is one of the two marks of his column.
- Fix:
  - Take the admiral's flag out of the type's moments. Give it to the ship in the roster: a `flag` per ship, merged into her moments.
  - The Victory: `vice-admiral-white` at the fore.
  - The Royal Sovereign: a new `vice-admiral-blue` (plain blue) at the fore.
  - The Britannia: a new `rear-admiral-white` at the mizzen.
  - The other four: none.

**M2. In the broad, all-black and 1781 paints the lower tiers vanish.**
- Where:
  - `french-paints.png`, three of the four ships: "a broad yellow streak" (585–850, 875–945), "a broad red streak" (1065–1330, 875–945) and "all black" (1545–1810, 875–945). Each shows one row of ports. The lower tier is gone: its lids are black on black.
  - `spanish-three-decker-paints.png`:
    - "all black" (115–360, 865–945): the Santa Ana shows one faint row of ports, under her rail.
    - "almazarrón ... (1781)" (1075–1320, 865–945): two of her three tiers.
  - `spanish-paints.png`, "all black" (1470–1720, 880–945): one row.
  - `line-allied-forenoon.png`, at the pass size:
    - the Santa Ana (1084–1188, 656–675): a black hull with one row of dots, no bigger to the eye than the 74s around her;
    - the Swiftsure (562–668, 985–1000) and the Berwick (1608–1713, 985–1000): a blank black hull with no ports at all;
    - the Neptuno (35–140, 335–350), the Intrépide (383–490, 335–350) and the Formidable (557–667, 335–350): one row each.
  - `against-the-sun.png`: the Santa Ana (780–890, 540–570) and the Monarca (1345–1520, 630–665), the Monarca's lower tier lost in her black.
  - In all, 21 of the 33 allied ships: the six broad and six black French, and the four black and five 1781 Spanish.
- What is wrong:
  - The research makes these ships 64s, 74s, 80s and three-deckers, with two or three tiers of lidded ports.
  - On a black ground the lids and wales are drawn in black ink over a black wash, so nothing of them shows.
  - The two British-built 74s in French hands keep the Mars's lids on both decks (`british.ts`). In black they lose every port.
  - Badcock's "all black" is a paint, not a blank side. A closed lid's edges and the wales still catch the light, and an engraver cuts them.
  - The Santa Ana is Collingwood's target at the scene's end. Here she reads as a frigate.
  - The type sheets are drawn in double paint, so none of them shows this (S1).
- Fix:
  - On every dark ground, engrave the closed lids and the wales as a print would:
    - a hairline of light (the paper, or the lit ground) along each lid's upper edge and along each wale's top;
    - the lid's shaded lower edge darker.
    - Each tier then reads as a row of squares over its wale.
  - Below about 70 px, where S9's streaks replace the lids, draw a faint grey streak along each wale.
  - For the broad kinds there is an option, still within Badcock's "broad single streak": carry the streak over both tiers, from the main wale up to the upper band's top. That keeps the lower tier in colour. It is a licence either way.
  - Check the Santa Ana, the Swiftsure and a broad-red 74 at 40, 60 and 120 px and at the fly-to.

**M3. A dark line through every stern in the quarter views.**
- Where:
  - The 11.00 fly-to views:
    - `four-decker-forenoon-fly.png` (795–825, 865–950);
    - `french-80-forenoon-fly.png` (803–830, 880–950);
    - `spanish-three-decker-forenoon-fly.png` (804–834, 865–950);
    - `british-74-forenoon-fly.png` (773–797, 880–945).
  - Part 1's types, retaken: `french-forenoon-fly.png` (790–820, 880–950) and `british-approach-fly.png` (775–795, 855–945).
  - The quarter views of the sheets, for example `four-decker-forenoon-sheet.png`, port quarter (780–795, 925–960).
- What is wrong:
  - Seen from abaft the beam, a thin dark wedge runs from the far quarter's taffrail corner, down across the stern lights, to the sternpost. Below the counter it goes on into the sea. The stern's tiers left and right of it do not line up.
  - It is not the rudder, which is drawn only up to the counter.
  - Cause, confirmed by evaluating `HullModel.visible` for the French 74 from the starboard quarter:
    - Below the counter, the far side's visible stretch is zero-wide at the sternpost (x from −0.00 to −0.28 m at both ends, 0–2.6 m up).
    - `sideItems` in `hull.ts` still collects three or more rows from it.
    - The region is then closed along `h.rail(x)`. That jumps from about 2.6 m up to the taffrail, about 8.5 m.
    - The sliver is washed and inked after the stern face (`Layer.Outside` at −1e5 + near, against the face's −1e6), so its outline crosses the stern.
  - Every 11.00 fly-to looks from the starboard quarter, so the beat-5 hold shows this on every ship clicked.
- Fix:
  - In `sideItems`, drop rows whose stretch is narrower than about 0.2 m, or skip the side when its widest stretch is under 0.3 m.
  - Where the rows stop below the rail, close the region at the last row's height, not at the rail.
  - Look again at every quarter view, part 1's types included.

**M4. The figureheads read as pins; the Trinidad's colossal group is three white pins off her head.**
- Where:
  - `four-decker-dawn-fly.png` (713–738, 879–918): three thin white rods with ball heads. They hang forward of the knee, with sea between them and the head.
  - The same in `four-decker-forenoon-fly.png` (1120–1145, 835–880), at the bows of both four-decker-paints frames, and in every bow view of her sheets.
  - `spanish-three-decker-dawn-fly.png` (736–752, 880–915): the crowned lion is a gilded stick with a ball.
  - `spanish-74-dawn-fly.png` (735–745, 888–912) and `spanish-74-forenoon-fly.png` (1115–1130, 848–870): the same.
  - `british-74-dawn-fly.png` (1150–1163, 897–925), `french-80-dawn-fly.png` (728–738, 891–917) and `french-dawn-fly.png` (724–735, 887–908): a pale pin.
- What is wrong:
  - Cause: `figure()` in `hull.ts` draws a spindle about 0.9 m wide whatever its height, with a disc for a head, leaning out from the knee's end. It stands at the knee's front as measured at the beakhead's height (`figX`), but it is centred on `figY`, so half of it lies lower down. Down there the knee falls back, and the figure's lower half hangs in the air ahead of it. At the fly-to it reads as a pin or a matchstick. At the pass it is a pale dot: part 1's S1, now on a stick.
  - The Trinidad's figure, by her research, is the 1796 plan's St Michael (four-decker.md item 10 and ruling R3; four-decker.check.md item 21):
    - about 6.5 m along its axis, leaning about 25°;
    - winged, with a helmet, a sword and a shield, standing on a wolf;
    - drawn white, as Badcock's "colossal group of figures, painted white".
  - The Spanish 112's lion is 5.8 m tall.
  - Pins are on the brief's forbidden list. The Trinidad's bow is the first thing a viewer looks at when the camera flies to her.
- Fix:
  - Draw each figure as a mass on the knee, not a stick: about a third to half as wide as it is tall, continuous with the knee and the trail-boards (no sea between), with a head and a line of shoulders, toned by the sun.
  - The Trinidad: a broad white group in St Michael's outline, the wings a pale fan behind, about 6.5 m along the knee.
  - The Spanish types: a lion's mass in gilt ochre.
  - At the pass: a small pale knot at the stem.

## SHOULD

**S1. The Spanish types' sheets show a paint none of their ships wore.**
- Where: every `spanish-80-*`, `spanish-64-*` and `spanish-three-decker-*` sheet, fly-to and size frame. In `lineup-one-scale.png`: the Spanish three-decker (1495–1815, 485–700), the Rayo (55–365, 820–1010), the Spanish 80 (540–860, 830–1010) and the Spanish 64 (1525–1780, 840–1010). All are drawn in ochre bands.
- What is wrong:
  - The roster (`roster.ts`) gives the 1781 almazarrón to:
    - the only two Spanish 80s, the Neptuno and the Argonauta;
    - the only Spanish 64, the San Leandro;
    - the Rayo.
  - It gives the Santa Ana all black and the Príncipe de Asturias red bands.
  - Most of the frames the owner will judge the Spanish look by show it as the scene will never show it. They also hide M2.
- Fix: draw each type's sheets and fly-to in the paint of her own ships (the first in the line), and keep the paints frame for the others. Or caption the type's paint as worn by none of her ships.

**S2. At 40–60 px the British chequer reads tan-brown, not black with yellow streaks.**
- Where: `british-74-sizes.png` at 40 px (240–300, 760–782) and 60 px (690–790, 750–785); `british-64-sizes.png` at the same places.
- What is wrong:
  - The streaks are drawn wider than the bands' share of the side.
  - The 74's hull has a mean colour of about RGB 149,126,101 at 40 px. At 90 px, where the chequer is drawn, it is about 121,100,79. The 64's is about 142,122,97 at 40 px, against 122,99,78 at 90 px.
  - At 60 px the 74 reads as a varnished wooden hull. Part 1's S9 is only half met.
- Fix: draw each streak at its true share of the side, with sub-pixel alpha, so the black stays dominant. Check against the 120 px drawing scaled down.

**S3. The lit sails are still flat beside scene 1's.**
- Where: `lineup-one-scale.png`, scene 1's Victory (110–425, 175–380) against every scene 3 type; `four-decker-dawn-fly.png` (735–1140, 625–795); `spanish-74-dawn-fly.png` (725–1150, 620–780).
- What is wrong:
  - On a face the low sun lights squarely, every facet takes nearly the same tone (`paintSheet` shades by the facets' normals).
  - So a lit sail is one cream (a main topsail spans about 185–215 in luminance, 10th to 90th percentile), under a ruled grid of seams and reef bands.
  - Scene 1's canvas carries a broad gradient across the belly, darker toward the luff and warm at the leech.
  - Part 1's M4 was met in warmth and on the shaded faces, not on the lit ones. Sails are two thirds of every ship, so the whole ship looks drier than scene 1's.
- Fix: model the belly even in full light, as an engraver does. Lay a graded wash across each sail from the luff to the bunt, and light hatching down the cloths on the side of the belly turned from the light. Keep the seams and reef bands fine.

**S4. The Spanish sterns lack their horseshoe arch.**
- Where: `spanish-three-decker-forenoon-sheet.png`, astern (225–258, 928–956), and `spanish-three-decker-forenoon-fly.png` (790–840, 862–925); `spanish-74-forenoon-sheet.png`, astern (225–255, 930–955), and `spanish-74-forenoon-fly.png` (790–840, 865–925); `four-decker-forenoon-fly.png` (780–835, 860–925).
- What is wrong:
  - The research gives the Spanish 74 (spanish-74.md item 10), the Santa Ana class and the Rayo (spanish-three-decker.md items 9, 14) a flat stern framed by a great horseshoe-shaped taffrail arch, with the arms in an oval cartouche at its crown. The arch's sides come down past the lowest tier and end in volutes.
  - The Trinidad takes the same form by Spanish practice (four-decker.md item 9). The comments in `spanish3.ts` and `decisions.md` record the arch.
  - The painter's stern face (`sternItems` in `hull.ts`) has only a straight taffrail. So the Spanish sterns read like the French.
  - From the quarter, at the fly-to, this is the Spanish ship's most national feature.
- Fix: give the stern design an arch (the face's top as a round arch, its sides carried down as two curved pilasters ending in scrolls, the cartouche at the crown) and use it for the Spanish types.

## COULD (polish for later)

- **C1. The quarter galleries and stern faces are still flat boxes of panes.** This is part 1's C2, still open. It now shows most on the Trinidad, whose galleries are three tiers with balconies (`four-decker-dawn-fly.png`, 1150–1190, 830–900; `four-decker-forenoon-fly.png`, 780–835, 860–925).
- **C2. At one scale the Trinidad's rig is no higher than the Santa Ana's** (`lineup-one-scale.png`, 1005–1335, 490–700, against 1495–1815, 485–700). Badcock saw "her lofty, towering sails". Since `63d7bcd` both ships take the Santa Ana's table. Look again: at least do not let her stand lower than the 112s.
- **C3. At dawn the Spanish crossed topgallant yards read as crosses** at 40–120 px (`lineup-one-scale.png`, the Spanish masts; `against-the-sun.png`, 920–1030, 480–520). Draw the furled topgallants as a visible pale roll on the yard.
- **C4. The lab's frames:**
  - `lineup-one-scale.png` stands scene 1's Victory on a flat brown block, her copper below the waterline (143–333, 368–382). Clip her at the waterline.
  - `line-allied-forenoon.png` cuts the 11th and 33rd ships and their names at the right edge (1770–1920, 250–390 and 900–1040).
- **C5. The drawings make a national difference at dawn that the history does not.** Every French ship carries topgallants and every Spanish ship topsails alone. The history has the French "under topsails, perhaps some with topgallants" and the Spanish under three topsails. In A3, give some French ships topsails alone.

## What is right

- **Each type reads as her research.**
  - The Trinidad: four tiers, the second and fourth staggered against the first and third. Red lids on the lower two tiers, open squares above. A long hull, crowded with ports, not taller than the others.
  - The Santa Ana class: three bands under a quarterdeck rail that rises aft.
  - The Rayo: flush from the poop to the forecastle.
  - The Spanish 74 and 64: open upper ports, balustraded stern galleries, upright masts and a steep bowsprit.
  - The British 74: the chequer on both tiers.
  - The British 64: open upper ports and a short poop.
  - At one scale the sizes hold: the 64s are about 0.9 of the 74s, the four-decker's hull is the longest, and the 80s are a little longer than the 74s.
- **The masts tell the fleets apart** without colour coding: yellow British lower masts with yellow hoops; buff allied masts with black hoops; the 1781 ships' red lower masts.
- **The sails follow the history by hour and by fleet.**
  - The British: at dawn, all sail with royals and weather studding sails; at 11.00, squared away before the wind.
  - The French: at dawn, topsails and topgallants; at 11.00, lying to, the main mast aback as one (part 1's M2 holds).
  - The Spanish: at dawn, three topsails, the spanker and the fore-topmast staysail; at 11.00, topsails, often aback. Topgallants on the 80 and the three-deckers; royals only on the Trinidad.
  - No allied flag at any hour. No British colours before 11.30.
  - The white ensign and the jack read well at 11.40 (`british-74-approach-fly.png`, 800–860, 735–775 and 1138–1162, 612–635).
- **The paints read as a varied fleet, not as two teams.** Badcock's three kinds over the French and the Spanish mix give no red-against-blue coding. Red appears in both allied fleets; black and ochre bands in all three.
- **The Trinidad's two paints are fair to both readings** (`four-decker-paints-dawn.png`, `-forenoon.png`). They are drawn with equal care from the same views, each with its own lids: red under the red bands, dark under the ochre.
  - Four red bands edged in white reads as Badcock's "four distinct lines of red".
  - The ochre version reads as a British-looking chequer of four tiers.
  - That is a fair choice to put to the owner.
- **The light is right.** The lit sides follow the sun: at dawn the British are seen from the starboard bow and the allies from the port bow; at 11.00 both are seen from the starboard quarter. Seen against the sun, the allied hulls are dark against the glow, and the red ships stay a dull red in their shade.
- **Part 1's fixes hold on the new types:** the shrouds laid behind or before their sails, the camber that keeps a braced sail from vanishing, the lower studding sail at the channel, the jack hung plumb, the furled rolls.
- **Nothing forbidden** apart from M4's pins: no modern map interface, glow, bloom, team colours, photo texture or particles.
