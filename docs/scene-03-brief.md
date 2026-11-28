# Scene 3: "The fleets and the plan" — brief

File: `docs/scene-03-brief.md`. Prepared on 18 November 2026 from the owner's decisions of 17 and 18 November.

`scene-01-brief.md` still holds for everything this brief doesn't touch. `scene-02-brief.md` and the rules of scene 2 recorded in `decisions.md` hold for the chart engine, the lettering and the fleets on the chart. Where any of them disagrees with this brief about scene 3, this brief wins.

## Status

Keep this section current. Change only the status line and append to the log. Never rewrite past log entries.

Status: **Stage B — in progress**

Allowed values, in order:
- Stage A — in progress
- Stage A — ships' look complete, awaiting owner review
- Stage A — ships' look approved by owner *(only after the owner says so in a message)*
- Stage A — complete, awaiting owner review
- Stage A — approved by owner *(only after the owner says so in a message)*
- Stage B — in progress
- Stage B — complete, awaiting owner review
- Stage B — approved by owner, merged to main *(only after the owner says so in a message)*

Never mark anything as approved on your own judgement. "Complete" means every done criterion of that step is met and proven by real tool output, not assumed.

Log:
- 2026-11-18 — brief written; stage A not started.
- 2026-11-18 — stage A begun (session 46, A1 part 1: the data): `s45-order-of-battle` merged into `main` by a true merge (`5d57ded`); this brief committed to `main`.
- 2026-11-18 — A1 part 1 (the data) done on `main`: the owner's decisions in `decisions.md`; the ships' data module generated from the research (`src/scenes/03-fleets/ships.data.ts`, `npm run data:ships`) with its test (`npm run test:unit`, 15 of 15), not wired into the site; type check, lint and the public build clean. Next: A1 part 2, the history.
- 2026-11-19 — A1 part 2 (the history) done (session 47): ten topics researched, each with an independent check and a ruling (`docs/research/scene-03/`); the join with scene 2 computed and made final by the owner's answers of 18 November (the clock from 6.00 with the sun held to about 6.50; Nelson's column onto the Bucentaure, Collingwood's onto the Santa Ana; nothing in scene 2's last frame renamed); the new section "Scene 3: the fleets and the plan" in `history-notes.md`, the liberties in `decisions.md`; the order of battle corrected and the ships' data rebuilt (`npm run test:unit` 15 of 15); type check, lint and the public build clean; merged into `main` by a true merge. Next: A2, the ships' look.
- 2026-11-19 — A2 part 1 (the ships' look on two types) done on the branch `scene3-stage-a` (session 48): the way of drawing (a 3D armature from the project's ship geometry and the researched hull forms, drawn as a hand-coloured engraving) on the British three-decker and the French 74, every bearing, dawn, about 11.00 and 11.40, against the sun, at the pass and fly-to sizes, beside scene 1's Victory and Boulogne's chaloupe; the lab `/lab/fleet/`; screenshots in `docs/screenshots/scene-03/ships/`; one independent review, its MUST findings fixed. The status stays: "ships' look complete" comes after part 2 (the other types). Not merged.
- 2026-11-19 — A2 split into three parts by the owner. A2 part 2 (the other ships of the line) done on `scene3-stage-a` (session 49): each type's form and rig researched and independently checked (`docs/research/scene-03/forms/`); drawn by the method of part 1: the Santísima Trinidad from her own plan of 1796, in both readings of her paint for the owner; the Spanish three-decker (the Santa Ana class) and the Rayo; the French 80, the Spanish 80; the British and Spanish 74s; the British and Spanish 64s; the French paint spread by Badcock's three kinds (the owner's answer); no allied colours to 11.40 (A1's sources); every bearing at dawn and 11.00, the pass and fly-to sizes, against the sun, every type at one scale beside scene 1's Victory; screenshots in `docs/screenshots/scene-03/ships/`; one independent review, its MUST findings fixed. The status stays: "ships' look complete" comes after part 3 (the frigates, the small craft, the sheet of every type). Not merged.
- 2026-11-19 — A2 part 3 (the frigates, the small craft, the sheet of every type) done on `scene3-stage-a` (session 50): the owner's answers applied (the Santísima Trinidad in red bands with white ribbons; red port lids on the Spanish ships where the sources show them; the figureheads carved and engraved); the British and French frigates, the schooner Pickle, the cutter Entreprenante and the French brig researched (one reliable source per figure, by the owner's rule) and drawn by the same method; every type at one scale beside scene 1's Victory and each fleet ship by ship; an estimate of preparing the drawings ahead with a proposal (two workers drawing by a plan from the scene's script, no new files); one review (its helper dropped twice on the connection, so the author finished it by the owner's rule), its MUST fixed (the figureheads); screenshots in `docs/screenshots/scene-03/ships/`. Status set to "Stage A — ships' look complete, awaiting owner review". Not merged.
- 2026-11-19 — the owner approved the ships' look in his message of 19 November 2026 (session 51). Status set to "Stage A — ships' look approved by owner". A3 is split into parts by the owner: part 1 (session 51) takes his answers on the Pickle and the Entreprenante, A1's two remaining checks and the way the drawings are prepared, measured on a quiet machine; the fleets' movements come in the later parts.
- 2026-11-19 — A3 part 1 done on `scene3-stage-a` (session 51): the owner's answers (the Entreprenante all black as her 1805 model; the Pickle's square sails on the foremast only, as drawn), her frames retaken; A1's two checks by two helpers (the final join: its numbers hold, eleven findings about the paths, ruled and left for the movements; the history's licences across topics: 16 repeats stated once, 20 contradictions ruled); the way of preparing the drawings compared on paper with a GPU-lit variant (92–128 MB of files against the 8 MB) and chosen by the numbers: drawn in workers by a plan; built on scene 2's chart with all 73 vessels at their dawn places, a test flight and the fly-to (`/lab/fleet-pass/`); measured on a quiet machine on the production labs build of `b6d31d4`: the chart's GPU p95 2.1–2.6 ms and CPU p95 1.0–1.6 ms, ready or preparing; a reader's scroll at 300 and 795 px/s both ways with no late frame, no long task, no ship vanished or jerked; the fly-to's large drawing ready in about 60 ms; a frame's drawings ready from nothing in 0.25–0.36 s; the atlas 96 MB (+192 MB in the GPU process). The status stays. Not merged.
- 2026-11-20 — the fixes after an independent code review of scene 3's code (sessions 52 and 53; `decisions.md`, the two sections "the fixes after the code review"): the review's two critical findings and its important ones mended, each with its proof (a drawing in its own box, so none is thrown away and drawn again without end; the atlas's layers by size; a lost WebGL context; a drawing on screen never given up; the measurement by what is drawn and by the screen's pixels; a mode at rest for frames; the jerks of size, which the script's own threshold had counted in A3 part 1's passes though its entry above says none: 6 to 22 a pass, now none). The ships' approved look unchanged (the painter's drawings the same to the bit); one visible correction allowed by the owner: the Thémis at her own scale, 0.90 of the size she was drawn at. Measured again at night on a quiet machine on the production labs build of `cdd9711`: at 1280×720 at 1.5 a reader's scroll at 300 and 784 px/s both ways and the fly-to and back fifteen times with no late frame, no long task, no ship vanished by what is drawn, no jerk of size by 0.05; the chart's GPU p95 at most 4.9 ms and CPU p95 at most 1.7 ms at 15 points; at 2560×1440 the same flight without a late frame, no drawing refused for want of a cell, the fly-to's drawing stretched to 1.34 of its size (for A4). The status stays. Not merged.
- 2026-11-20 — A3 part 2 done on `scene3-stage-a` (session 54): the owner's sub-brief `docs/scene-03-sea-and-close-ups-brief.md` committed (the sea in the low views, and two close-ups for A4); the engraved sea built in the fleet pass lab and measured on the production labs build of `0f7e57d` (its status and numbers in the sub-brief's log); the ships' approved look unchanged (the pass's frames without the sea the same to the pixel as the base's). The status stays. Not merged. Next: A3 part 3, the fleets' paths.
- 2026-11-20 — the owner approved the sea (the sub-brief's status "Sea — approved by owner"). A3 part 3 done on `scene3-stage-a` (session 55): the join's eleven findings applied before any path (`continuity.md`, "Rulings on the final check"); a ship's heading step and hour change by a crossing, without a step (the review's finding 1.15), and a late drawing's glyph fades instead of going out in a frame; **the paths of both fleets from 6.00 to 11.40** generated from the join's rules (`npm run data:movements`, `src/scenes/03-fleets/movements.ts`): the British draw out into two columns that read as lines from about 9.00 and stand for the enemy, the combined fleet wears together through east between 8.15 and 8.45 and closes up into a crescent with ships doubled, Gravina's squadron into its wake, the Victory 1.64 nm from the Bucentaure and the Royal Sovereign 1.38 nm from the Santa Ana at 11.40; what is interpolated is recorded as eight licences (`decisions.md`, "A3 part 3"). In the fleet pass lab the whole morning by the scroll, from above and low (`?morning=top`, `?morning=low`). Checked on the production labs build, confirmed by `served.mjs`: no ship on the land, no two ships within 139 m (hulls 82 m apart at the least), no jerk of place, heading or size on a reader's scroll at 300 and 800 px/s both ways (the pass script whole, exit 0); frames in `docs/screenshots/scene-03/stage-a/movements/`. Measured on a quiet machine by the lab's test camera at the wear and at 11.00: the chart's GPU p95 at most 4.0 ms and CPU p95 1.5 ms, no late frame, no long task; at 800 px/s through a low view of the wear the workers do not keep up (28 % of the large ships' frames as glyphs, none vanished): for A4, whose camera repeats the measurement. The ships' and the sea's look unchanged (the old flight's frames the same to the pixel as the base's). The status stays. Not merged. Next: A4, the camera and the beats.
- 2026-11-20 — A4 split into three parts by the owner (session 56). His answers on the paths: the columns by the research (two bodies at 7.30, lines by 9.00 to 9.30: beat 2 ends at about 7.45 on two bodies, replacing this brief's "about 7.30"); the weather column's hulls stay turned to their track, a licence; the wear from a height. A4 part 1 done on `scene3-stage-a` (session 56): scene 3 on the site, in the registry after scene 2, drawing on scene 2's own chart through the tail of scene 2's pin (`scenes/handoff.ts`), its first 0.6 screen scene 2's last frame (0 pixels of the page differ, by frames on the production build); seven beats over 17 screens (`src/scenes/03-fleets/beats.ts`); the camera through every beat, by the ships at each key's hour, never within 161 m of a ship (a unit test); the drawings asked for ahead by the camera's way and the clock; the atlas made only from scene 2's last three and a half screens, its programs waited for and its storage written a strip a frame; the "To be continued" card after scene 3, its words unchanged. Measured on a quiet machine on the production build of `7dd3f67`: the chart's GPU p95 at most 7.2 ms and CPU p95 at most 3.4 at eight places; a reader's scroll through the whole scene at 300 and 790 px/s both ways with no late frame and no long task. Not met: a large ship as a glyph in 6.4 and 14.5 % of the frames at 800 px/s (5 asked; 0.6 and 2.4 % at 300); one frame late by 33 ms in scene 2's last stretch where the atlas's storage is asked for; 6 and 1 jerks of a drawing's size in the allied line's pass (`decisions.md`, "A4 part 1"; `backlog.md`). The colour, the light, the signals, the captions and the close-ups are part 2's. The status stays. Not merged. Next: A4 part 2.
- 2026-11-20 — the rest of A4 split into three parts by the owner (session 57): part 2 the colour, the light, the signals, the words and the fleets' labels; part 3 the two close-ups; part 4 part 1's unmet criteria, the quality level, the workers' number, the budget at two sizes and the frames of every beat. His answers on part 1: the chapter marker and the hero view at 7.00 stay until stage A's review. A4 part 2 done on `scene3-stage-a` (session 57; `decisions.md`, "A4 part 2"): the colour comes in on the way down in the brief's three groups (the sea's wash by the scroll; the ships' paint and then their flags as stages of a drawing, crossed as a change of the hour is), the finished print unchanged to the pixel; the light of the whole morning by the clock (the sun held to 6.50 and then by the computed table, a new state of the chart's light for about 8.00, the colours of 11.00 chosen in the scene); the combined fleet's far ships as dark silhouettes against the dawn in the low views until the wear (the glyph layout laid none of them in the hero view); Nelson's four opening hoists on the Victory by their designs, repeated by the Euryalus and the Naiad, and the signal to wear on the Bucentaure, on a ship's drawing or her glyph (the clock reads 8.00 at screen 6.0 now); the date line with the hour to five minutes and seven captions, drafts for the owner; scene 2's labels of the fleets in the plan's view. Checked on the production builds confirmed by `served.mjs`: 0 of 198 rows of text under 4.5:1, the labels without a jerk, a blink or a flick, the join 0 pixels. Measured on a quiet machine on the build of `8002b6c`: the chart's GPU p95 at most 6.2 ms and CPU p95 at most 3.0 at fourteen places; a reader's scroll through the whole scene at 300 and 790 px/s both ways with no late frame and no long task (one run repeated for the machine's noise). Part 1's three unmet criteria stand for part 4 (a large ship as a glyph in 7.5 and 14.0 % of the frames at 800 px/s, forward for up to 0.53 s). The status stays. Not merged. Next: A4 part 3, the close-ups.
- 2026-11-20 — A4 part 3 done on `scene3-stage-a` (session 58): the owner's answers on part 2 (the beats' captions approved with his edits; the fleets' labels in the plan's view only; the hour on the date line stays; the drawings' dawn light kept until the rise over the wear; the frigates' repeats accepted) and his changed plan (no measurement in part 3; part 4 at night on a quiet machine, with no stop before its measurements). The two close-ups of the sub-brief with the large drawing by the screen's size and their captions' drafts; the scene is 18 screens. Checked, not measured; the sub-brief's log has what is met and what is not. The status stays "Stage A — ships' look approved by owner"; the sub-brief's "Close-ups — in progress" and "Caption words — drafted, awaiting owner's approval". Next: A4 part 4.
- 2026-11-21 — A4 part 4 done on `scene3-stage-a` in two sessions (59, the hardest items; 60, at night on a quiet machine; `decisions.md`, "A4 part 4, first half" and "second half"): the captions by the owner's edits; the drawings' dawn light kept until the rise over the wear and changed to 11.00's at screen 5.84 while every ship is her glyph; the plan's view from the south-south-west, the card on open sea; the large ships' glyphs in the review under the goal at 300 and 800 px/s both ways (two painters; three and four cost the GPU on the owner's laptop); a step of the quality ladder no longer changes the drawings; the join's wandering pixel named and traced to session 58's code, its cause not found. Measured on the production build of `19f4a32`: at 1280×720 at 1.5 every budget met (at rest GPU p95 at most 6.88 ms, CPU 3.60; on a reader's scroll through the whole scene at 300 and 800 px/s both ways no late frame and no long task); at 2560×1440 at 1 met at rest and not on the scroll (late frames about the Santísima Trinidad's glide, the GPU's own drawing p95 14.7 to 17.4 ms). The frames of every beat in `docs/screenshots/scene-03/stage-a/beats/`. The status stays; the sub-brief's close-ups stay "in progress" (the Victory's figurehead does not read as carving). Not merged. Next: the owner looks at the whole scene; a day session (the Victory's figurehead, his edits); stage A's review; A5.
- 2026-11-21 — the owner looked at the whole scene on the production build of `3b45f13` (session 61): no notes, the scroll smooth on his laptop. His decisions, each to stay: the chapter's name "III. The fleets and the plan"; the hero view at 7.00 with the enemy as dots in the haze; the colour's coming in on the way down; the close-ups' narrowing lens and the way round the Santísima Trinidad's bow; a drawing in place of a glyph in motion; the plan's view from the south-south-west. The smoothness target is his laptop; 2560×1440 is not a condition of the merge (A5: one pass at that size with the quality ladder on, numbers only). The status is unchanged (A5 sets it after the merge). `decisions.md`, "the day session after the owner's look".
- 2026-11-21 — the day session after the owner's look (session 61, on `scene3-stage-a`): the Victory's caption in his words; her figurehead drawn again by her research, the crowned royal arms held by two cupids (her own; the other British three-deckers keep theirs); the close-up's own ship no longer blinks to her glyph on a pass back; the fleets' labels in the plan's new view without a jerk, a blink or a flick. Checked on the production build of `a54cf29`: the whole scene at 300 and 800 px/s both ways with 0 late frames, 0 jerks and 0 vanished ships (one repeat by his rule); large ships as glyphs fewer than in session 60 in three passes of four, at 300 px/s forward 17 for 11 (one-frame handovers at 40 to 55 px; `backlog.md`). The sub-brief's caption words approved by owner, its close-ups complete, awaiting his review. The status stays. Not merged. Next: stage A's review, its edits, A5.
- 2026-11-21 — stage A's review (session 62, on Fable; `docs/owner-feedback/fable-review-2026-11-21.md`, outside git: 1 critical finding, 8 important, 10 minor) and its fixes (session 63; `decisions.md`, "the fixes after stage A's review", with the owner's three answers). Where the chart can't run (no WebGL, its context lost for good) or scene 3's code fails to load, scene 2's pin ends with its own story and the closing card follows it, scene 3 hidden (critical 2.1, with tests in `no-webgl.spec.ts` and `road.spec.ts`); a lost context's return reaches the drawings; at the page's end scene 3 draws nothing; a ship whose glyph is not laid out is drawn at her own size, so one place has one frame (by the owner's answer); the join judged by the page's frames, its wandering pixel found on `main`'s own build too (the buffer read's noise); the measurement scripts cannot pass having checked nothing; look-diff ready for A5; and the minor 3.4, 3.6, 1.2, 1.3, 3.3, 4.1. Checked on the production build of `8631f25`: the type check, the lint, 52 unit tests, the end-to-end projects road, laptop, phone, desktop-1080 and regression (28 of 28), the join's check. The card's words wait for scene 4 (the owner). The status stays. Not merged. Next: A5.
- 2026-11-27 — A5 (session 64, at night on a quiet machine, on `scene3-stage-a`; `decisions.md`, "A5, the full checks and the merge"): the full checks by the merge condition, no review helper (the review was done and mended). Met: `npm run check` whole (39 of 39 end-to-end, scene 1's regression in it); scene 2 against `main` by look-diff, with a control of four takes of `main`, unchanged outside its last stretch; the join 0 px; at the four sizes scene 2's glyphs (no clash, no jerk) and scene 3's paths (no ship on land or on another); scene 2's contrast (no readable row under 4.5:1); the fleets' labels at 300 and 800 px/s both ways (0 jerks; scene 2's blinks `main`'s own, line for line); at 1280×720 at 1.5 the frame budget (GPU p95 at most 7.02 ms, CPU 3.50, the main thread at the pauses 4.20), a reader's pass through scenes 2 and 3 whole with 0 late frames, 0 long tasks, 0 ships vanished, 0 jerks and the glyphs at most 2.0 % and 0.07 s, scene 2's last stretch 0 late frames. At 2560×1440 and 3440×1440 a few late frames and small size jerks where the GPU is past its budget: numbers, by the owner's decision; one pass at 2560×1440 with the quality ladder on: 0 late frames. **Not met: at 3440×1440 the date line lies over a British ship at the scene's end** (3.26:1 at screen 18.00; the camera's last turn brings her into the lower left on the wide screen only; frames in `docs/screenshots/scene-03/stage-a/a5/`). Mending it changes the look, so by the owner's order stage A is **not merged**; the status stays. Next: the owner's choice of the way to mend it, then the checks it touches and the merge.
- 2026-11-27 — A6 (session 65, on `scene3-stage-a`; `decisions.md`, "A6, the date line at the scene's end and the merge"): by the owner's answer (way (a)) the approach's card, the date line with its caption, goes out between screens 17.45 and 17.75 on every screen alike, before the camera's last turn brings a British ship into the lower left on a wide screen; the camera, the ships and the frame unchanged. Checked on the production build of `e157972`: the end's frames at the four sizes looked at (the card gone at 17.75, no ship under its text; on a reader's scroll its going smooth); scene 3's contrast over the approach 0 rows under 4.5:1 at every size (at 3440×1440 its end every 0.01); a reader's pass through scene 3 whole at 1280×720 at 1.5, 300 and 800 px/s both ways, 0 late frames, 0 long tasks, 0 ships vanished, 0 jerks, the glyphs at most 1.86 % and 0.07 s; `npm run check` whole (39 of 39 end-to-end, scene 1's regression among them). With A5's results the merge condition met: `scene3-stage-a` merged into `main` by a true merge (`c290294`); on `main` the type check and the public build clean. Status set to "Stage A — complete, awaiting owner review". The branch kept; nothing deployed (the site goes out with scene 4).
- 2026-11-27 — the owner approved stage A in his message of 27 November 2026 (session 65), given for a merge in this session: he looked at the whole scene on 21 November and at the review fixes' frames, and chose the date line's mending himself. Status set to "Stage A — approved by owner". Next: stage B, by his order.
- 2026-11-27 — stage B begun by the owner's order (session 66, B1 part 1: the plan in ink in the plan's beat, and samples for his eye, as A2 was): the branch `scene3-stage-b` from `main`. Status set to "Stage B — in progress". B1 is split in two by him: this part builds the plan and shows it in two variants of the arrows' line; his notes, the measurements and the other checks are part 2's.
- 2026-11-27 — B1 part 1 done on `scene3-stage-b` (session 66; `decisions.md`, "Scene 3, stage B: B1 part 1, the plan in ink"): the plan in ink in the plan's beat, drawn by the scroll while the clock stands at 10.30 (a line along the allied crescent, its spine; Collingwood's arrow to the line where the Santa Ana lies and Nelson's to its centre, each from clear ahead of its column's head, each head two pen strokes; the two admirals' names, each under its arrow, by scene 2's label engine; scene 2's track ink, no wash), gone as the review begins; the arrows' shafts solid or dashed (`?ink=dashed`) for the owner's eye. The British fleet's label gives way before Nelson's name comes in; the combined fleet's stands under its rear, off the ink. Checked on the production build of `80349cd`, confirmed by `served.mjs`: the frames of four moments in both variants at the four sizes, looked at (`docs/screenshots/scene-03/stage-b/plan/`); nothing of the plan on a ship, a fleet's label or the scene's text at the four sizes (0 of 34 frames a size); 0 of 188 rows of text under 4.5:1 at each size, the names 4.80 at the least; the type check, the lint, 56 unit tests and the public build. Not measured and not checked in motion: part 2's, by his order. The status stays "Stage B — in progress". Not merged. Next: the owner's look and his choice of the arrows' line; B1 part 2.
- 2026-11-27 — B1 part 2 on `scene3-stage-b` (session 67, at night on a quiet machine; `decisions.md`, "Scene 3, stage B: B1 part 2"): by the owner's answers the arrows' shafts dashed (the solid variant and `?ink=` out of the code); the arrows to the Santa Ana's and the centre's places at 10.30 and the crescent's spine kept. Checked: the frames at the four sizes (replacing part 1's), nothing of the plan on a ship or on text, the contrast, the labels and names on a reader's scroll (0 jerks; 3 flashes at 800 px/s, explained), the ink on the wheel (no jumps), scene 2 against `main` (the chart met; the text met by A5's reading). **The frame budget not met**: the CPU p95 in the plan's beat 4.60 to 6.30 ms against 5, the plan's layer's own 1.5 to 3.0 ms (the label engine's clearance test against the plan's many stroke pieces); by the order no mending this session; the pass through scene 3 not readable tonight (`main`'s own build did worse at the same hour). `npm run check` not run. Status unchanged.
- 2026-11-28 — B1 part 3 on `scene3-stage-b` (session 68, at night on a quiet machine; `decisions.md`, "Scene 3, stage B: B1 part 3"): by the owner's answer 1, an exact cheap test before the label engine's polygon distance (the other quad's box against the place's own sides; two boxes alone are not exact for tilted quads), the engine's decisions unchanged to the bit, proven by a unit test on 267,112 readings recorded in scene 2 and the plan and by a held-clock trace of every label decision (`main` against the branch over scene 2, 0 of 5,098 frames differ). The control pass on `main` in A5's state. The frame budget in the plan's beat met: the CPU p95 at most 4.50 ms (before, tonight, 6.60), the plan's layer's own 0.1 to 1.0 ms (before 1.1 to 3.5), the GPU p95 at most 4.43, the main thread at rest at most 5.40. The pass through scene 3 clean (0 late frames, 0 jerks); the labels with only the three accepted flashes; plan-clear and the contrast as part 2's; scene 2 against `main` met; `npm run check` whole, 39 of 39 end-to-end. The look unchanged. Status unchanged.
- 2026-11-28 — the owner's word: B1 is finished (he looks at the plan on his laptop in B4). B2 split into parts by him; **B2 part 1 on `scene3-stage-b`** (session 69, at night on a quiet machine; `decisions.md`, "Scene 3, stage B: B2 part 1, the ships' names"): the names of the 60 ships of the line on the chart in the review's beat, by his four decisions, as samples and for their cost: a layer by scene 2's label engine (the engine given a label's lie on the chart, a label for a low view and the dark ink on the sea, each off for scene 2: its decisions over scene 2 against `main` on a held clock, 0 of 5,098 frames differ), the names from the ships' data module with a test (60, each the module's string). **Lying on the chart as ordered they cannot be read in the low pass** (their letters lean 81° at the median; 0 of 60 named readably at 300 px/s) and **half their rows read under 4.5:1** (the review's sea is a middle tone); two variants are in the build for his eye (`?names=square`, lying square to the eye: 6 of 60; `?names=upright`, a sample standing over the mastheads: 20 of 60, no row under 4.5:1). No name lies on a ship, a name or text at rest at the four sizes. The frame budget met at 1280×720 at 1.5 (CPU p95 at most 4.10 ms; the names' own cost 0.8 to 1.3 ms). The style not changed (his decision 2): his choice next. Status unchanged.

## <context>

- **Part one is published** (18 November 2026): scene 1 "Dawn" and scene 2 "The road to Trafalgar", closed with the "To be continued" card, at https://trafalgar-1805.devbyfedor-dev.workers.dev. The code is public on GitHub.
- **The owner's decisions for this scene:**
  - Scenes 3 and 4 of the old plan are one scene (17 November): the fleets on the chart with a card for each ship, and Nelson's plan, where the British line flows into two columns. The later scenes are renumbered: 4 the close approach and "England expects", 5 the breaking of the line, 6 the end.
  - The camera is low and oblique, not straight down, so that each ship is seen in detail (18 November). Clicking a ship flies the camera to her and opens her card.
  - The ships are **hand-coloured engravings** (18 November): colour comes into the chart's engraving as the camera comes down, as it did in Boulogne's view from the sea. Hulls in their paint, flags in their colours.
  - **No full 3D models** of the 60 ships: the drawings are our own, from the project's ship geometry, in the chart's style.
  - **The site is not deployed with scene 3 alone** (18 November): scenes 3 and 4 go out together. Merging into `main` after the checks still applies; pushing and deploying are the owner's.
- **The research is done** (session 45, branch `s45-order-of-battle`): `docs/research/trafalgar-order-of-battle.md` (73 ships at the dawn of 21 October, the fleets' order at dawn and at noon, open points) and `docs/research/order-of-battle.json` (draft data for the cards). Merge it into `main` first.
- **The owner's answers to session 45's questions:**
  1. The columns are drawn in the full order chosen from the sources. A blurred tail would read as a bug. The doubt about the tails' order goes into the cards and the history notes, one line each.
  2. Guns by rate for every ship (the Victory 100), with a note only where the sources disagree (the Victory: 102 by James, the popular 104).
- **The bar:** no worse than scenes 1 and 2. Steady 60 fps on the owner's laptop (Intel Core Ultra 5 125H, Intel Arc integrated graphics, browser window about 1280×720 CSS px at 1.5 scale). The owner judges smoothness himself on the production preview.
- **How the owner works now:** sessions of one to two hours, bigger work split into equal parts in advance; only what matters (polish that doesn't fit one session goes to `backlog.md`); no going in circles; a merge condition stated in numbers; timing only on a quiet machine.
- **Standing rules unchanged:** desktop only (phones and tablets get the fallback screen), zero budget, public repository (no secrets, no copied protected content, research paraphrased with links), no external requests at runtime, the fonts as set up, the site in English, reports to the owner in Russian.

## <goal>

The morning of 21 October 1805, from first light to the minutes before the first gun. The viewer meets both fleets ship by ship and sees how Nelson meant to beat them. Scene 2 told the road to this morning on the chart; scene 3 brings the camera down to the fleets, so that the ships are no longer marks on a chart but ships, each with her name, her guns, her captain and her fate.

Reuse, don't rebuild: the chart engine, the CPU glyph layout, the lettering and the fleets' labels, the signal hoists (`fx/Hoists.ts`), the camera and the story's clock of scene 2, the hand-colouring of Boulogne's interlude, and the ship geometry behind scene 1's Victory (`components/ship/`).

Two stages:
- **Stage A:** the data and the research, the ships' look (with a stop for the owner after it), the fleets' movements, the camera and the beats, then the full checks and the merge. Ends with a stop for owner review.
- **Stage B:** the plan in ink, the ships' names, the cards and the fly-to, the index, the fallbacks, the full checks and the merge.

## <must_and_optional>

**Must, in the first version:**
1. The six beats below, on the story's clock, continuing from scene 2's last frame.
2. The 60 ships of the line drawn in detail by type and hand-coloured: hull paint and national ensigns by the research. The Santísima Trinidad gets her own drawing as the one four-decker. Frigates and small craft are drawn by type too (they are in the scene) but get no cards.
3. The morning's signals as hoists on the flagships at their hours (Nelson's to form two columns and to prepare for battle; Villeneuve's to wear together), with the relay's hoists.
4. Nelson's plan in ink over the chart: lines and arrows drawn by the scroll.
5. Each ship of the line named as the camera passes; a card for each of the 60; a click flies the camera to her and opens her card; Escape or Close returns.
6. An index of the ships: every card reachable by keyboard; the same list, with the cards, on phones.
7. Stills for reduced motion and no WebGL, one per beat, by each beat's substance.
8. Scene 2's checks extended to scene 3; scenes 1 and 2 unchanged.

**Optional, not in the first version unless the owner says so:** cards for frigates and small craft; marking across the fleet who was taken, sunk or got away; the memorandum's full text; the swell's motion; sound.

## <history>

Verify and record in `history-notes.md`, in a new section "Scene 3: the fleets and the plan", with sources, confidence and doubts. Start from session 45's research; check what it left open. Where sources disagree, give a range or the choice and its reason; don't invent precision. Liberties go to `decisions.md`.

- **The order of battle** (session 45): names, nations, rates and guns (by rate, the owner's answer), commanders, flagships, each ship's place in Nelson's or Collingwood's column or in the allied line, her fate in the battle (killed and wounded), in the storm and after. The tails of both British columns are uncertain (Corbett 1910): the chosen order, the doubt stated.
- **Positions and headings by the hour:** at first light; after the British formed their columns and bore up; through the allied fleet's wear (from about 8 a.m. to about 10); at about 11.30. From the research's dawn and noon sections and the logs. Where positions between them are interpolated, record it as a licence.
- **The morning's signals:** their hours and numbers in the logs (Nelson's to form the order of sailing in two columns, to prepare for battle, to bear up; Villeneuve's to wear together; any others the scene should show). Ship's clocks disagreed: say whose time is used.
- **Nelson's memorandum of 9 October 1805:** what it planned (the lines, the advanced squadron, the second in command cutting off the enemy's rear, the commander-in-chief taking the centre and keeping off the van) and what was done on the day (two columns, no advanced squadron). A short verbatim line from it may be used as a caption (public domain; verify the wording against a period source).
- **How each fleet looked:** the British paint (the yellow bands along the ports known as the "Nelson chequer", and the ships that differed), the French and Spanish schemes, the Santísima Trinidad's colours (doubtful: give the evidence for each version), the sails that morning (were studding sails set after bearing up, as the scene 1 research says), the ensigns, the admirals' flags, and any marks Nelson ordered so his ships could be told from the enemy's. Verify each against sources; nothing from memory or from modern paintings.
- **Weather and light through the morning:** the wind (light, from the west), the great swell from the west, the haze, cloud, the sun's height and bearing at each beat (sunrise about 6.27; computed, as scene 2 did).
- **The losses:** reconcile the old plan's "17 taken and one blew up" with the research's "19 taken or destroyed": say what each figure counts. For scene 6, recorded now.
- **Continuity:** scene 2's dawn positions carry licences (the British course at dawn 047° instead of about 350° for the join with scene 1; the fleets eased apart, `DAWN_EASE`). Scene 3 starts from them and eases into the research's positions; record how.

Public-repository rule: paraphrase with links; quote verbatim only short public-domain passages.

## <concept>

**The view.** The engraved chart of scene 2, seen low and at a slant: a painter's bird's-eye view, not a map seen from above. Close enough that a ship of the line stands about 40 to 120 CSS px tall on the owner's screen as the camera passes her. The coast near Cape Trafalgar lies where the research's positions put it.

**The hero view.** From astern of the British columns, looking east: the two columns running down toward the allied crescent, the morning sun beyond it, the allied ships dark against the light. Keep the sun, the enemy and the British where scene 1 shows them at dawn.

**Colour.** As the camera comes down at first light, colour comes into the engraving, as in a print coloured by hand, in groups: first the sea's wash, then the hulls' paint, then the flags. The ink stays on top; colour lies under it as flat, restrained washes in the palette of period hand-coloured prints. Not an oil painting: that is for scenes 4 and 5.

**The ships.** Drawn from the project's own ship geometry (`ShipOfTheLine`, `VICTORY_1805`, Steel's proportions), so they belong to the same family as scene 1's Victory and Boulogne's craft (`docs/screenshots/scene-02/boulogne-sea/craft-vs-victory.png` is the level to meet). One drawing per type: the four-decker, the three-deckers (British and Spanish), the 80-gun two-deckers, the 74s (British, French, Spanish), the 64s, the frigates, and the small craft. Each in the headings the scene needs (both broadsides, the quarters, end-on), lit from the sun's bearing at that hour, with her sails as the research gives them and her ensign. A ship reads as her nation by her paint and her flag, as in 1805: no modern colour coding of the sides.

**The names.** Each ship of the line's name lettered by her as the camera passes, in the chart's lettering, under scene 2's label rules (room, contrast by the ground model, tall enough to read, a least time in place, hysteresis, no flicker). The fleets' labels ("Nelson, 27 sail", "Villeneuve, 33 sail") as in scene 2 wherever the fleets are seen far off.

**The plan in ink.** Thin lines in the chart's ink, as a staff officer would sketch on a chart: the allied crescent traced, the two columns' courses as two arrows to where each was to cut the line (Collingwood the rear, Nelson the centre by Villeneuve's flagship), lettered with the admirals' names; the strokes drawn by the scroll like a pen, then fading as the review begins. The captions say in plain words what Nelson meant to do.

**The card.** A printed plate of 1805, not an app panel: ink on the chart's paper, the name in Bodoni Moda, the lines in Baskervville. It gives: the name, the nation, the rate and guns, the commander (and admiral, if a flagship), her place in the column or the line, her fate in the battle (with her killed and wounded), in the storm and after; a line where the sources doubt. "Close" is a word, not an icon. The card stands beside her ship, clear of her and of the captions.

**The fly-to.** A click on a ship of the line glides the camera from the story's view to a close three-quarter view of her, on her lit side, the ship about 40 % of the frame's height, in about a second, eased; her card opens. While a card is open the scroll is held. Escape, Close, a click elsewhere or a wheel turn closes it and glides the camera back to the story's view; then the scroll goes on from where it was. Clicking another ship while a card is open flies on to her. No jump, no lost scroll position.

**Captions and the date line.** As in scene 2: the caption card and the date line, the date line now with the hour (ship's time, as the research gives it). The chapter marker: "III. The fleets and the plan" (the owner may rename it at stage A's review).

Forbidden in this scene, on top of the project-wide list:
- modern map UI: pins, markers, tooltips, icons, badges, rounded pill buttons, drop shadows, glass panels, glow;
- arrows that look like a slide deck: the plan is ink on a chart;
- red and blue team colours for the sides;
- ship images or 3D models from anywhere else; photo textures;
- bloom, lens flares, stock "god rays", particle effects, camera shake;
- spaced capitals, a slide-up for every element;
- anything that looks cheaper than scene 1 or Boulogne's view from the sea.

## <beats>

A rough guide; the final lengths are yours to propose, about 12 to 15 screens of scroll in all. The story's clock in brackets.

0. **The handoff.** Scene 2's last frame is scene 3's first frame: no jump, proven by frames. The "To be continued" card moves to the end of scene 3.
1. **Dawn** (about 6.00 to 6.40). The camera comes down from the chart to the low view; colour comes into the engraving; both fleets as ships; the allied fleet heading south.
2. **Two columns** (about 6.40 to 7.30). Nelson's signals as hoists on the Victory. The British fleet forms its two columns and bears up toward the enemy.
3. **The wear** (about 8.00 to 10.00). Villeneuve's signal on the Bucentaure. The allied fleet wears together onto a northerly heading; the line bends into an uneven crescent, ships doubled in places. The camera rises enough for the shape to read.
4. **The plan** (a hold on the clock). The ink lines and arrows; the captions.
5. **The fleets in review** (about 11.00). The camera passes along the British columns and along the allied line, every ship of the line named as she passes; then a hold over both fleets, where a click on any ship of the line flies to her and opens her card (a short hint in the caption).
6. **The approach** (about 11.30 to 11.40). The columns close the allied line. The scene ends just before "England expects", which belongs to scene 4.

Scene 1 and every beat of scene 2 must look exactly as they do now.

## <technology>

- **The same chart engine** (three.js, WebGL), no new engine. Scene 3 lives in its own folder under `src/scenes/`, driven by its own director, sharing what it can with scene 2 (`handoff.ts`, `registry.ts`).
- **The ships' drawings:** rendered from the project's ship geometry into engraved and coloured sprites (atlases), placed by the CPU glyph layout; levels of detail from scene 2's glyph to the detailed drawing, crossfaded without a jump. Build them ahead, either by a build-time script into `public/` or in idle slices at load: choose by measurement and record why.
- **The colour coming in:** reuse the interlude's technique where it fits.
- **Signals:** `fx/Hoists.ts`.
- **Names:** the lettering engine with the fleets' label rules.
- **Cards and the index:** HTML over the canvas. Their data: session 45's JSON turned into a typed module, checked by a test (60 ships of the line, 27 British and 33 allied; every field present or explicitly unknown; every source named).
- **The fly-to:** a camera override with an eased return; the scroll held through Lenis; one clock (`gsap.ticker`).
- No new packages unless clearly justified; if one is added, check its version with `npm view` and record why in `decisions.md`.
- Scene 3's assets load after scene 2 is ready, lazily, with no external requests. New files at most 8 MB in all, none over 2.5 MB. Phones load nothing of the chart.

## <performance>

- 60 fps on the owner's laptop on a reader's scroll, while flying to a ship and back, and while a card opens and closes: no late frame, no long task over 50 ms.
- The chart's frame at 1280×720 at 1.5: GPU p95 at most 11 ms, CPU p95 at most 5 ms. The page's main thread p95 at most 8 ms at the holds.
- Preparation in idle slices of at most 4 ms. No allocation per frame in the new layers.
- Each new layer's own cost measured A/B, as the smoke and the lanterns were.
- Before every measurement, confirm the served build with `scripts/dev/served.mjs`. No background helper during timing. Timing only on a quiet machine.
- Record budgets and measurements in `decisions.md`.

## <fallbacks_and_accessibility>

- **Reduced motion and no WebGL:** a still per beat, by its substance, rendered only with the stills project ("one still per beat"), extended to scene 3; and the index with every card.
- **Phones and tablets** (the fallback screen): a plain list of the 60 ships of the line with their cards, grouped by fleet and column, readable. Nothing of the chart loads.
- **Keyboard:** the index reachable by Tab from the scene; each entry opens its card and, on the desktop, flies to the ship; Escape closes; focus returns where it was; focus visible.
- **Screen readers:** the card is a labelled dialog; the index is a real list.
- **Contrast:** at least 4.5:1 for every readable text, captions, names and cards, measured with `contrast.mjs` (extended).

## <integration>

- Scene 3 follows scene 2 in the registry. Its first frame is scene 2's last.
- The "To be continued" card moves to after scene 3, its words adapted (the owner approves them). It is not deployed until scene 4 is done.
- Scene 1's regression passes; scene 2 is unchanged frame for frame (`look-diff.mjs`) apart from its last stretch where the card moved.
- Scene 2's checks extended to scene 3: no ship on land or on another, no jerk (`glyph-clash`, `glyph-motion`, `glyph-paths`); the names by the label rules (`label-flicker`, `label-ships`, contrast); new tests for the cards and the fly-to (every card opens, its data matches the module, Escape returns to the same scroll position, the index works by keyboard); stills; `devices.mjs`.
- Never run `npm run screenshots`: it overwrites the approved scene 1 frames. Stills only with `npx playwright test --project=stills -g "one still per beat"`.
- Merge into `main` at the end of each stage after the full checks, by the merge condition below. No push, no deploy: the owner's.

## <stage_a>

Set the status to "Stage A — in progress" when you start. Sessions of one to two hours; each ends committed and checked, with a report, and stops.

A1 changes data and documents only, nothing on the site: each of its parts ends merged into `main`. A2 to A4 build on a branch from `main`; A5 merges it.

**A1, part 1, one session: the data.** No timing, so the owner may use the laptop meanwhile.
1. Merge `s45-order-of-battle` into `main` by a true merge; commit this brief to `main`.
2. Record in `decisions.md` the owner's decisions and answers from `<context>`.
3. The ships' data module from session 45's JSON, with its test. Not wired into the site yet.
4. Check without timing: the type check, the linter, the public build and the new test. The whole `npm run check` waits for A5.

**A1, part 2, one session, best run at night: the history.** It needs the internet, not a quiet machine. The site's code is not touched.
1. A history helper on `<history>`, saving its findings to the repository as it goes.
2. The new section in `history-notes.md`; liberties into `decisions.md`.

**A2, one or two sessions: the ships' look** (the riskiest part, first).
1. In a lab page, the detailed, hand-coloured, engraved drawings by type, as listed in `<concept>`, at the scene's sizes and headings, in the morning light; beside scene 1's Victory and Boulogne's craft.
2. Screenshots in `docs/screenshots/scene-03/ships/`.
3. Set the status to "Stage A — ships' look complete, awaiting owner review". Stop.

**A3, after the owner's word, one or two sessions: the fleets' movements.** From dawn to 11.40 on the story's clock, from the research's positions: the columns forming, the wear, the crescent; the drawings on the chart with their levels of detail. No ship on another or on land, no jerk.

**A4, one or two sessions: the camera and the beats.** The handoff from scene 2, the descent and the colour coming in, the hero view, the review's pass, the approach and the scene's end; captions and the date line with the hour; the signals' hoists; the "To be continued" card moved. Check what changed; measure the frame budget on a quiet machine. Screenshots of every beat at 1280×720 in `docs/screenshots/scene-03/stage-a/`. Report with the commands to see the branch on the preview, and stop. Don't merge: that is A5.

**A5, one session, best run at night on a quiet machine: the checks and the merge.** No new features. One review pass by one helper, finished before any timing; then the full checks; then the merge into `main` by the merge condition at the end of `<stage_b>`. Once merged, set the status to "Stage A — complete, awaiting owner review". Stop.

Done when: the ships read as real ships of their types and nations, at the level of scene 1 and Boulogne's view from the sea; the fleets move without jumps or clashes; the handoff is seamless; the frame budget holds; scene 1's regression passes and scene 2 is unchanged; stage A is merged into `main`.

## <stage_b>

Do not start until the owner approves stage A. Sessions of one to two hours; B1 to B4 build on a branch from `main`, B5 merges it:
- **B1:** the plan in ink: lines, arrows, lettering, captions.
- **B2:** the ships' names; the cards; the click and the fly-to; Escape and the return.
- **B3:** the index by keyboard, the phones' list, the stills, reduced motion, contrast.
- **B4:** the owner's notes after his look on the preview.
- **B5** (best run at night, on a quiet machine): one review pass by one helper, the full checks, the merge into `main`. Then the status "Stage B — complete, awaiting owner review".

**The merge condition, at the end of each stage:**
- `npm run check` passes whole, scene 1's regression in it;
- scene 2 unchanged frame for frame outside its last stretch;
- no ship on land or on another, no ship's jerk, at the four sizes;
- the names and the fleets' labels on a reader's scroll at 300 and 800 px/s both ways: 0 jerks; any blink recorded and explained;
- 0 rows of readable text under 4.5:1 at the four sizes;
- the frame budget within `<performance>`, no late frame and no long task on a reader's scroll.

If the condition is met, merge into `main` by a true merge, not squash. If not, don't merge: commit, keep screenshots of the problem places, report what is left, and stop.

## <process>

- Sessions of one to two hours; split bigger work into equal parts in advance.
- If something doesn't come after a few tries, don't go in circles: commit, describe what's in the way, stop.
- Polish that doesn't fit one session goes to `backlog.md`.
- Commit after every step; keep `progress.md` current; decisions and liberties into `decisions.md`; historical doubts into `history-notes.md`.
- Helpers: at most three or four at a time while building, each committing a draft early; one for a review; none during timing.
- A check may be run again once, and only when its failure looks like the machine's noise; if it fails again, run the same test on `main`'s build to tell the machine from the branch.
- Check every change of the look by eye on a screenshot of the production build.
- Save your context: read big files, logs and screenshots through helpers and scripts. If you near compaction, update `progress.md` and commit first.

## <boundaries>

- Don't change scenes 1 and 2 beyond the handoff and the card's move.
- No push, no deploy, no paid services, no external requests at runtime, no copied protected content: no ship images or models from the web, no text lifted from sources.
- Never `npm run screenshots`.
- Don't touch the `archive/*` tags.

## <how_your_turns_end>

Work autonomously through the session's part of the current stage. Don't stop to ask about things this brief already decides: make reasonable calls, record them in `decisions.md`, and go on. End your turn when the session's part is done and proven, when the owner sends a stop, or when a blocker genuinely needs him. The owner wants stops at the end of every session, after the ships' look (A2), at the end of stage A and at the end of stage B.

The report: in Russian, plain short sentences, no tables (the owner listens by text-to-speech). It covers what was done; what was proven and how; what was not; the last commit; the status line; the exact commands to see the result (build, preview, the address; for a lab page, `npm run dev` and its address); at most three questions.
