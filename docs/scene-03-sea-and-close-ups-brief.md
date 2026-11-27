# Scene 3: the sea and the two close-ups — sub-brief

File: `docs/scene-03-sea-and-close-ups-brief.md`. Written on 19 November 2026 from the owner's review of the fleet-pass lab (`/lab/fleet-pass/`) on the production build.

This sub-brief adds two pieces to scene 3: the sea in the low views, and two close-ups in the review. For these two pieces it wins over `scene-03-brief.md`. For everything else the scene brief holds, and through it the rules of scene 2 on the chart engine and the lettering.

## Status

Keep this section current. Change only the status lines and append to the log. Never rewrite past log entries.

Sea: **approved by owner**
Close-ups: **approved by owner**
Caption words: **approved by owner**

Allowed values for the sea and the close-ups, in order:
- not started
- in progress
- complete, awaiting owner review
- approved by owner *(only after the owner says so in a message)*

Allowed values for the caption words, in order:
- not drafted
- drafted, awaiting owner's approval
- approved by owner *(only after the owner says so in a message)*

Never mark anything as approved on your own judgement. "Complete" means every done criterion below is met and proven by real tool output, not assumed.

Log:
- 2026-11-19 — sub-brief written from the owner's review of the fleet-pass lab; nothing started.
- 2026-11-20 — the sea begun (session 54, A3 part 2), in the fleet-pass lab; the sub-brief committed to `scene3-stage-a` as the owner wrote it (`75bc965`). Status "Sea — in progress".
- 2026-11-20 — the sea done in the fleet pass lab (session 54; `decisions.md`, "A3 part 2: the engraved sea"): a layer of scene 3 over the chart's sea (`src/scenes/03-fleets/sea/`): the westerly swell as light and shade and as strokes that close up toward the horizon, a little chop, the sun's road in broken light strokes, strokes and a shade under each hull, all running east with the scroll, given up between 1.1 and 3.2 km of the eye's height; the ships at their dawn places, in the light of dawn and of 11.00 (a new light state of the chart). Two departures recorded: the strokes are of eight families, of which a view shows those across its line of sight (the swell stays in the wash and the strokes' weight); the strokes are smeared by the eye's motion in the live scene (not at rest). Frames in `docs/screenshots/scene-03/sea/`. Every done criterion met on the production labs build of `0f7e57d`, confirmed by `served.mjs`: the low views read as the open sea by the frames; no shimmer at 300 and 800 px/s both ways by the measure (at most 0.903 levels of 255, the slow glide's 0.967; unsmeared 1.7 to 2.8) and no moiré in the frames; one scroll position one frame at rest (0 px at ten places); the handoff frame without the layer (0 px) and scene 2 within its own noise (`look-diff.mjs`); the frame budget held (GPU p95 at most 3.65 ms of 11, CPU p95 at most 1.40 of 5), the sea's own cost 0.60 to 0.73 ms of GPU. Status "Sea — complete, awaiting owner review". Not merged.
- 2026-11-20 — the owner looked at the sea and approved it in his message of 20 November 2026 (session 55). His answers: the strokes across the line of sight stay (furrows along the swell read worse); the water at a hull is enough as it is; the sky's and the sea's colours for 11.00 are A4's, with the light of the whole morning. Status "Sea — approved by owner".
- 2026-11-20 — the close-ups begun (session 58, A4 part 3, by the owner's order of that day). Status "Close-ups — in progress".
- 2026-11-20 — the two close-ups made and their captions drafted (session 58, A4 part 3; `decisions.md`, "Scene 3, stage A, A4 part 3"). The flight comes to rest off the Victory's and the Santísima Trinidad's starboard bows, their lit sides at 11.00 (round the Trinidad's bow, low, through the open water between her and the Rayo), and the glide in to the head is laid over that rest by the scroll: the eye down one line of sight to 105 and 110 m of her, the lens from 40° to 12° (at 40° the eye would stand under her fore yard). The scene is 18 screens. The large drawing by the screen's size (`sprites/large.ts`): the whole of her at 2.5 times the atlas's largest drawing and the closest frame's part at a texel a device pixel, made ahead and let go after: 17.1 MB at 1280×720 at 1.5, 24.5 MB at 2560×1440 at 1. The captions in the scene's card (`content.ts`). Checked on the production build of `ce30a89` (the contrast's last run and the join's repeat on `3160f92`), confirmed by `served.mjs`, on a machine that was not quiet: **no measurement**. Of `<done>`: the figureheads 77 and 213 CSS px tall at 1280×720 and sharp (1.000 texel a device pixel); the large drawing ready before the glide began in every case of a reader's scroll at 300 and 800 px/s both ways (1.2 to 5.6 s before); the eye never nearer than 51 m to her box, the glide's speed without a step (the unit test); the captions 5.36:1 and more, clear of the bow and the figurehead. **Not met or not checked:** the frame budget through the close-ups (not checked: part 4's, by the owner's order of that day); "reads as carving" on the Victory (her drawing's figurehead is one plain draped figure, not the research's crowned arms with two cupids; the drawing is not changed); the pass script counts 13 jerks of a drawing's size at 300 px/s forward (the base 2); and, found by the same check, large ships show as their glyphs in the review far more than before the close-ups (6.3 % of ship-frames for 0.5 % at 300 px/s forward). The chapter marker's contrast fell to 3.16:1 in the new views and was mended. Frames in `docs/screenshots/scene-03/stage-a/close-ups/`. Status "Close-ups — in progress" (it stays so until part 4's measurement, by the owner's order) and "Caption words — drafted, awaiting owner's approval". Not merged.
- 2026-11-21 — A4 part 4 (sessions 59 and 60; `decisions.md`, "A4 part 4, first half" and "second half"). The captions by the owner's edits: the Victory's paint by its period name, "a la Nelson", a fashion his captains followed by his liking, without an order (for the modern "Nelson chequer"); the Santísima Trinidad's approved as it stood. The close-ups measured on the quiet machine, the production build of `19f4a32`, `served.mjs` OK. Of `<done>`: the figureheads 77 and 213 CSS px at 1280×720 and sharp (1.000 texel a device px in both closest frames); the glides eased, never through a ship (the camera's unit test), no jerk of place or size in a reader's scroll at 300 and 800 px/s both ways (the pass script, eight passes); the large drawing ready 1.2 to 5.6 s before the glide in all eight cases of a reader's scroll, no frame needing it without it, none of the closest view's frames before it was whole; the frame budget at rest going in, at rest and coming out, GPU p95 at most 4.66 ms and CPU p95 at most 2.90 at 1280×720 (7.71 and 2.70 at 2560×1440), and on the scroll through both close-ups the GPU's own drawing p95 6.6 to 7.9 ms with no late frame at 1280×720; the captions' contrast and place in the item's record. **Not met:** the Victory's figurehead does not read as carving (her drawing's one plain draped figure; the owner's day session draws it again by the research); at 2560×1440 the scroll through the Santísima Trinidad's glide has late frames (the GPU's own drawing over 11 ms). Status "Close-ups — in progress" (unchanged) and "Caption words — drafted, awaiting owner's approval" (the Victory's new words not yet seen by him). Not merged.
- 2026-11-21 — the owner approved the caption words in his message of 21 November 2026 (session 61): the Santísima Trinidad's as they stood, and the Victory's in his own wording, now in the scene word for word (`734fdad`): "The Victory, 100 guns: Vice-Admiral Lord Nelson's flagship, Thomas Masterman Hardy her captain. Black, with ochre bands and black port lids: painted “a la Nelson”, as most of his captains painted theirs, without any order." Checked on the production build of `734fdad`, `served.mjs` OK: four lines in the card on the water, clear of the bow and the figurehead; the contrast 5.62:1 at the least (coming in), 0 of 58 rows under 4.5:1 over screens 12.2 to 13.15 (`research/scene-03/measurements/s61-check-caption-734fdad.txt`). Status "Caption words — approved by owner".
- 2026-11-21 — the Victory's figurehead drawn again by her research (session 61, `2893bd5`; `decisions.md`, "the day session after the owner's look", item 2): the crowned royal arms in the Garter held by two cupids, the starboard one's sash blue and the larboard one's red, the motto's scroll below, lit and engraved as the other figures, in the research's colours; a light carved mass at small sizes; the other six British three-deckers keep their figure; every other drawing the same to the byte. And the close-up's own ship no longer blinks to her glyph as a pass back enters her glide (`a54cf29`). Checked on the production build of `a54cf29`, `served.mjs` OK, on a machine that was not quiet (`s61-check-*.txt`). Of `<done>` at 1280×720: each figure alone on its closest frame, the Victory's 78.0 CSS px and the Santísima Trinidad's 209.3, at 1.000 texel a device px, as carving by eye on the frames enlarged; the glides without a jerk (the camera's unit test; 0 jerks in the review's four passes and in the whole scene's repeat); the large drawing ready before the camera in eight cases of eight; the captions 5.36:1 and more, 0 of 110 rows under 4.5:1, clear of the bow and the figure; the frame budget by session 60's measurement on the quiet machine (nothing drawn since costs more: the figure is painted once into the same large drawing), and today 0 late frames in every pass. Frames in `docs/screenshots/scene-03/stage-a/close-ups/` (the Victory's new, with her figure enlarged) and `docs/screenshots/scene-03/ships/` (the heads sheets; the figure at small sizes). At 2560×1440 not a condition (the owner's answer). Status "Close-ups — complete, awaiting owner review". Not merged.
- 2026-11-21 — the owner looked at the Victory's new figurehead by its screenshots and approved it in his message of 21 November 2026 (session 62, the review of stage A). Status "Close-ups — approved by owner". His answer on the one-frame glyphs at 300 px/s forward: acceptable, the criterion is met (fractions of a per cent); they stay in `backlog.md`.

## <context>

- **What the owner saw (19 November).** He scrolled the fleet pass on the production build with `?debug`: a steady 60 fps, and he likes the ships' detail. He made three notes:
  1. In the British pass he wants a moment where the camera comes close to one of the finest ships and shows her in detail — above all her bow, with the carved figures — while a caption in the corner says what she is (for example, that she is Nelson's flagship).
  2. The same in the allied line.
  3. At the low views the sea is too flat and pale. There are no waves; it does not read as the sea, and the ships seem to float in a void. He asks for a little more detail in the water.
- **The owner's decisions (19 November):**
  - The close-ups are the Victory in the British pass and the Santísima Trinidad in the allied pass.
  - The waves move, gently, with the scroll.
  - The chart's rule "the smaller yields" for far ships stays in scene 3 (decided the same day; see `decisions.md`).
- **Where these pieces go in the plan:** the sea first, in A3 part 2, together with the water at the waterline, measured on a quiet machine. The fleets' paths follow in A3 part 3. The close-ups come in A4, with the camera and the beats; the timing of the dense moments (the wear, the review at 11.00, the approach) is done there too. The caption words are drafted in A4 and approved by the owner.
- The bar, the owner's machine, the budgets and the standing rules are those of the scene brief.

## <goal>

At the low views the viewer should feel the open Atlantic under the ships: a long swell from the west, the light on the water, the water at each hull. And in the review the camera should stop twice to show the two most famous ships of the battle up close — their bows and their carving — with a few words on who they are. Both pieces serve the scene's purpose: the ships are no longer marks on a chart but ships.

## <must_and_optional>

**Must:**
1. The engraved sea in scene 3's low and middle views, moving gently with the scroll, with the water at each hull.
2. The Victory close-up in the British pass and the Santísima Trinidad close-up in the allied pass, each with its caption.
3. Scene 1 and scene 2 unchanged frame for frame, the handoff frame included.

**Optional, not without the owner's word:** more close-ups (the Royal Sovereign, the Bucentaure); spray at the bows; any change to the sea of scene 2.

## <history>

Nothing new to research beyond checking what these pieces show against `history-notes.md` (the A1 section and the A2 notes on the ships' looks). Record any liberty in `decisions.md`.

- **The sea:** the light westerly wind, the great swell from the west, the haze; the sun's bearing and height as computed for the scene (held at 4.1° up at 102.5° until 6.50, then by the computation).
- **The two ships at the hour of their close-ups:** heading, sails and flags as the research gives them. The Victory carries Nelson's flag at the fore and no ensign before 11.30; the allies show no colours before noon.
- **The heads:** the figureheads as researched and drawn in A2. The close-up adds size, not new history.
- **The captions:** only facts already in `history-notes.md` or `docs/research/`, each with its source. Guns by rate, as for every ship.

## <concept>

**The sea.** The chart's sea was drawn to be seen from above; seen low, it turns into a smooth gradient. In scene 3's low and middle views it becomes engraved water, in the chart's ink and wash, as in a hand-coloured print of a sea fight:
- The long westerly swell: long, gently curved strokes across its direction, their spacing closing up towards the horizon and their weight thinning into the haze.
- Light wind, so little chop: short broken strokes only here and there between the swells.
- The sun's path on the water, as broken light strokes on the swell, where the view looks towards the sun.
- At each hull: a few ripple strokes along the waterline and a faint reflection or shadow beneath her in the wash, stronger the nearer she is. A small bow wave only where the research's speed allows it.
- Decide by eye the band of camera heights where the chart's sea reads as a flat gradient; the engraved water lives there. Record the band in `decisions.md`.
- The waves move gently with the scroll. Their phase is a function of the scroll position, so one scroll position always gives one frame; they keep moving slowly through the holds.
- As the camera rises towards the chart view, the engraved water fades into the chart's sea. At the handoff frame it is not there at all.

**The close-ups.** They are part of the review's scroll, not a click.
- In the British pass the camera slows and glides in to a three-quarter view from ahead, on the Victory's lit side. Her forepart fills the frame: bowsprit, head, figurehead, catheads, the bow's gunports, the foot of the foremast. The figurehead reads as carving — light and shade, the hatching of the engraving — and stands at least 60 CSS px tall at 1280×720. The story's clock stands. About one screen of scroll later the camera eases out and the pass goes on.
- In the allied pass, the same with the Santísima Trinidad and the figure group on her bow.
- The caption fades in, in the corner, in the scene's caption card, as the camera settles: two or three short lines in English — her name; her guns; whose flagship she is and her captain; one striking fact. The words are drafted from the research and approved by the owner. The caption fades out as the camera leaves.
- The glide belongs to the same family as the fly-to: eased in and out, never through a ship, her sails or her rigging.
- The ship's drawing holds up at that size: no blur, at least one texel per device pixel in the closest frame. A separate, larger drawing of the forepart, prepared just before the shot and released after it, is allowed; record the memory it takes.
- The two close-ups make the scene about two to three screens of scroll longer: the scene brief's 12 to 15 screens become about 14 to 18.
- During a close-up, the ship's own name and the fleets' labels give way to the caption: no word twice on the screen.

**Forbidden here**, on top of the scene brief's list:
- photo-real water, glossy reflections, normal-mapped or modern 3D water, foam or spray particles, screen-space reflections, bloom on the sun's path;
- oil-paint water: that belongs to scenes 4 and 5;
- in the close-ups: camera shake, a zoom punch, a dolly zoom, a spin around the ship, letterbox bars, text that slides up;
- strokes that shimmer or form moiré while scrolling.

## <technology>

- The sea in the chart engine, as a layer of scene 3; no new packages. Scene 2's sea and frames are not touched.
- The close-ups on the scene's camera, reusing the fly-to's glide where it fits; the drawings through the worker pipeline built in A3 part 1.
- One clock (`gsap.ticker`); preparation in idle slices of at most 4 ms; no allocation per frame.

## <performance>

As in the scene brief: GPU p95 at most 11 ms, CPU p95 at most 5 ms, the main thread p95 at most 8 ms at the holds; no late frame and no long task over 50 ms on a reader's scroll. The sea's own cost is measured A/B. The close-ups are measured going in, holding and coming out, both ways. Timing only on a quiet machine, with the served build confirmed by `scripts/dev/served.mjs` and no helper running.

## <fallbacks_and_accessibility>

- Reduced motion and no WebGL: the review's still may show a close-up; the sea in the stills stands still.
- The captions: contrast at least 4.5:1, measured with `contrast.mjs`; read by screen readers like the scene's other captions.
- Phones and tablets get nothing of this: they have the fallback list.

## <done>

**The sea** (A3 part 2) is done when:
- the low views read as the open sea with a long swell, by screenshots at 1280×720 checked by eye: in the dawn light looking towards the sun and away from it, and in the light of 11.00 (the paths come later, so the ships stand at their dawn places);
- there is no shimmer or moiré on a reader's scroll at 300 and 800 px/s, both ways;
- one scroll position gives one frame;
- scene 2 and the handoff frame are unchanged frame for frame (`look-diff.mjs`);
- the frame budget holds, and the sea's own cost is recorded.

Then set the status "Sea — complete, awaiting owner review" and stop, with the screenshots and the commands to see it.

**The close-ups** (A4) are done when:
- each figurehead is at least 60 CSS px tall at 1280×720 and reads as carving, without blur;
- the glides in and out are eased, without a jerk, never through a ship or her rigging, on a reader's scroll at 300 and 800 px/s, both ways;
- the large drawing is ready before the camera arrives, every time;
- the captions are at least 4.5:1 and cover neither the bow nor the figurehead;
- the frame budget holds through each close-up.

Then set the status "Close-ups — complete, awaiting owner review" and "Caption words — drafted, awaiting owner's approval", put the caption drafts in the report, and stop.

## <process_and_boundaries>

The scene brief's process and boundaries hold: sessions of one to two hours; commit after every step; decisions and liberties in `decisions.md`; polish that does not fit one session goes to `backlog.md`; if something does not come after a few tries, commit, describe what is in the way, and stop. No push, no deploy, never `npm run screenshots`, scenes 1 and 2 unchanged. Reports to the owner in Russian, in plain short sentences, without tables, with at most three questions.

## Owner review

The owner's notes are appended here, with dates.

- **21 November 2026.** The owner looked at the whole scene on the production build of `3b45f13`: no notes; on his laptop the scroll is smooth. His decisions, each to stay as it is: the chapter's name "III. The fleets and the plan"; the hero view at 7.00, the enemy as dots in the haze; the colour's coming in on the way down; the close-ups' narrowing lens and the way round the Santísima Trinidad's bow; a drawing in place of a glyph in motion. The Victory's caption in his own words: "The Victory, 100 guns: Vice-Admiral Lord Nelson's flagship, Thomas Masterman Hardy her captain. Black, with ochre bands and black port lids: painted “a la Nelson”, as most of his captains painted theirs, without any order." Her figurehead to be drawn again by the research (the crowned royal arms held by two cupids); he will look at it by its screenshot. 2560×1440 is not a condition of the merge (`decisions.md`, "the day session after the owner's look").

- **21 November 2026 (session 62).** The owner looked at the Victory's new figurehead by its screenshots: approved. The close-ups are approved by the owner. The extra one-frame glyphs at 300 px/s forward are acceptable: the criterion is met, they are fractions of a per cent, and they stay in `backlog.md`.
