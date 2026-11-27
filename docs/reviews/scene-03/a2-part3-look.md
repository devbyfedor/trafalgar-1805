# Scene 3, A2 part 3: review of the ships' look

**Who wrote this.** The review was given to one independent helper, as the owner's order asks. It dropped on the connection twice (ECONNRESET, then ECONNREFUSED), the second time after it had judged the figureheads and written its first finding into this file. By the owner's rule (a helper dropped twice: the piece is done here), the author finished the review. So only M1 is an independent finding; the rest is the author's own look, made as severe as he could, and the owner should weigh it so.

**What was judged.** The 98 screenshots in `docs/screenshots/scene-03/ships/` (commit `36cc0e4`, from the labs build of `25429d8`; 1920×1080 px = 1280×720 CSS at 1.5). First the new ones: for the British frigate, the French frigate, the schooner, the cutter and the brig, the dawn and 11.00 sheets, the sizes and the close views at the fly-to's scale; `british-frigate-approach-fly` and `british-schooner-approach-fly`; `lineup-one-scale`; the five fleet sheets; `heads-dawn` and `heads-forenoon`; `spanish-red-lids-dawn` and `-forenoon`. Then the older frames by sampling, for part 2's fixes and the new figureheads. The bar is `docs/screenshots/scene-02/boulogne-sea/craft-vs-victory.png` and parts 1 and 2 as fixed; the rules are `docs/scene-03-brief.md` `<concept>` and the avoid list in `docs/scene-01-brief.md`; the research is `docs/research/scene-03/forms/british-frigate.md`, `french-frigate.md`, `british-small-craft.md`, `french-brig.md` and `docs/decisions.md`, "Scene 3, stage A, A2 part 3". Boxes are `x0–x1, y0–y1` in px of the 1920×1080 frame. Two lab captions, already corrected in the source before this review (the small craft's close view called "the fly-to"; the heads' labels cut by their cells), are not counted.

## Verdict

The five new types read as what they are, at the pass and close up, and the lineup and the two fleet sheets do the job the owner asked for: every type at one scale beside scene 1's Victory, each fleet ship by ship. The owner's answers 1 and 2 are applied as he gave them. His answer 3 was **not met** on the screenshots judged: the figureheads read as turned pegs and pawns at the fly-to (M1). That is fixed after the review (`2aa8a3b`) and has to be judged again on the retaken frames. The rest is polish, most of it already in the backlog.

## MUST (fix before the owner sees it)

**M1. The figureheads read as turned pegs and pawns, not as carving. The owner's note 3 is not yet met.** (Found by the independent helper.)
- Where: `heads-dawn.png` and `heads-forenoon.png`, every cell; most of all the Trinidad (dawn 630–800, 335–540; 11.00 680–800, 330–540) and the Spanish lion (dawn 1120–1260, 375–525; the Rayo 1600–1740, 375–525). At the fly-to's scale: `four-decker-dawn-fly.png` (728–772, 872–922), `four-decker-forenoon-fly.png` (1100–1135, 835–890), `spanish-three-decker-dawn-fly.png` (745–770, 882–915), `british-74-dawn-fly.png` (1135–1150, 900–925), `french-80-dawn-fly.png` (825–840, 895–920).
- What is wrong: the shading and graver of `figure.ts` are there, but the silhouette defeats them. Every figure is a symmetric tapered body standing straight on the axis, with a perfect ball for a head on a narrow neck: at 20–45 px that is a turned peg (the British and French figures) or a pawn (the gilt lion: a ball with a crown on a cone). The Trinidad's group is three such pegs side by side under two fans: three posts, not a carved group. The white figures are lit almost to the paper, so the light half of each is a flat white shape with an outline.
- Fix: break the turned silhouette: an arm reaching forward over the knee (a figurehead's gesture), the head an oval joined to the shoulders, no ball on a neck below about 14 px; engrave the lit faces too, lightly, and tone a white carving as one, so it keeps its form in the sun; set the Trinidad's three in one carved mass (a cloud of drapery under them) so the group reads as one carving; give the lion a maned head in lobes with locks falling aft and the muzzle forward, not a ball. **Done after the review in `2aa8a3b`** (third pass on the figures; checked by eye in the studio's `heads` sheet at 34 px a metre and at the fly-to's scale: the figures reach forward, the Trinidad's group stands in its cloud under the wings, the lion reads as a crowned maned head); to be judged again on the retaken frames.

## SHOULD

**S1. The sterns' arches are straight.** The French frigate's stern board has an arched, carved taffrail with garlands (`french-frigate.md` item 8); the brig's taffrail is arched to +3.45 m over her four lights (`french-brig.md` item 8); the Spanish types' horseshoe arch is part 2's S4, still open. The painter's stern face has only a straight taffrail (`hull.ts`, `sternItems`). Seen from the quarter at the close view (`french-frigate-forenoon-fly.png`, the stern at the left of the hull; `french-brig-dawn-fly.png`), the French sterns read as the British. Fix: one arched taffrail in the stern design, used by the French frigate, the brig and the Spanish types (backlog, with part 2's S4).

**S2. The Spanish crossed topgallant yards read as bare crosses over the whole allied line at dawn.** Part 2's C3, still open, and now seen at its worst on `fleet-combined-dawn.png` (every Spanish ship: the Neptuno 40–180, 175–290; the Rayo, the San Francisco de Asís, the Santa Ana, the San Leandro, the Montañés, the Argonauta, the Príncipe de Asturias, the San Juan Nepomuceno): a row of "+" marks above the topsails, where the French ships carry topgallants set. Fix: draw a furled topgallant as a pale roll on its yard, as the spritsail's is (backlog C3).

**S3. Scene 2's small-craft glyphs stand lower than these drawings.** The researched rigs give the Pickle about 29.6 m, the cutter about 28 m and the brig about 34.4 m to the main truck, against the approved glyphs' 21.6, 25 and 24.5 m. Not a fault of this part's look, but the handover from glyph to drawing in A3/A4 will show it unless it happens where the difference is under a pixel or two (already in `backlog.md`, "found in A2 part 3").

## COULD (polish for later)

- **C1.** The boats the notes give and the drawings leave out: the Pickle's jolly boat on stern davits, the British frigate's quarter boat a side in davits (the Phoebe's model), the cutter's second boat on stern davits. A few pixels at the close view.
- **C2.** The brig's small sweep ports between the gun ports (`french-brig.md` item 4, low): not drawn.
- **C3.** On `heads-forenoon.png` the figures are seen from the quarter, from behind; the dawn sheet is the one that shows them. A third heads sheet from the bow at 11.00 would help the owner judge.
- **C4.** The Trinidad's carved cloud under her three figures is the drawing's, not the source's (Badcock: "a colossal group of figures, painted white"); it is what makes them read as one group at the fly-to. Record it as a licence.

## What is right

- **The frigates read as frigates beside the line.** One row of ports in a pale band (the British, lids black in it, by the Euryalus's own model), the quarterdeck and forecastle with the waist open between, a shallower hull than a 74 and lighter spars; the French one with more tumblehome, the full-length figure and the French line's sails. On `lineup-one-scale.png` the British frigate stands at about 0.8 of a 74's height, as the tables give.
- **The small craft read by their rigs at a glance**: the schooner's two raked masts with gaff sails and the square fore topsail and topgallant (by her log, not the 1804 drawing), the cutter's one mast with its great mainsail, the square topsail and the running bowsprit, the brig's two square-rigged masts and the boom mainsail on the main. Their sizes against the line are right on the lineup and on both fleet sheets.
- **The fleet sheets** show each fleet ship by ship at one scale, in its order, nothing cut at the frame's edge; each reads as itself by its paint (the British chequer; Badcock's three kinds over the French; the Spanish mix), with no modern colour coding.
- **The owner's answers 1 and 2**: the Trinidad only in red bands with white ribbons; red lids on the Montañés's lower tier (in her ochre band), on the Santa Ana's lower and middle tiers (on her black side) and on the Trinidad's first two (in her red bands), and nowhere else (`spanish-red-lids-forenoon.png`).
- **Scene 1's Victory** on the lineup no longer stands on a copper block (part 2's C4).
- Nothing forbidden: no pins, glow, team colours, 3D tells or flat vector fills; the rigging does not run through the sails in the frames looked at.

## Part 2's fixes (M1–M4, S1, S2)

- **M1, the admirals' flags by ship: held.** On `fleet-british-dawn.png` and `-forenoon.png`: Nelson's at the Victory's fore, Collingwood's plain blue at the Royal Sovereign's fore, Northesk's at the Britannia's mizzen, none on the other three-deckers.
- **M2, the tiers on a dark ground: held.** On `french-paints.png` the all-black 74 shows both tiers by the hairlines of light along her lids; the same on the black and broad-streaked ships of the fleet sheets at the close sizes.
- **M3, no sliver of the far side across the sterns: held** (`spanish-74-forenoon-sheet.png`, port quarter: the stern face clean).
- **M4, the figureheads: superseded** by this part's carving, and failed again on these frames (M1 above), fixed in `2aa8a3b`.
- **S1, each Spanish type's sheets in her own ships' paint: held** (the Santa Ana class black, now with her red lids; the 80s, the 64 and the Rayo in the 1781 almazarrón).
- **S2, narrower streaks below about 70 px: held** on the sizes sheets.
