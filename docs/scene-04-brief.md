# Scene 4: "England expects" — brief

File: `docs/scene-04-brief.md`. Prepared on 1 December 2026 from the owner's decisions of that day: the scene's concept and his two answers on it.

`scene-01-brief.md` still holds for the painting, the Victory and everything this brief doesn't touch. `scene-03-brief.md` and the rules recorded in `decisions.md` hold for the chart, the fleets on it, the research's clock and the checks. Where any of them disagrees with this brief about scene 4, this brief wins.

## Status

Keep this section current. Change only the status line and append to the log. Never rewrite past log entries.

Status: **Stage A — the look approved by owner**

Allowed values, in order:
- Stage A — in progress
- Stage A — the look complete, awaiting owner review
- Stage A — the look approved by owner *(only after the owner says so in a message)*
- Stage A — complete, awaiting owner review
- Stage A — approved by owner *(only after the owner says so in a message)*
- Stage B — in progress
- Stage B — complete, awaiting owner review
- Stage B — approved by owner, merged to main *(only after the owner says so in a message)*

Never mark anything as approved on your own judgement. "Complete" means every done criterion of that step is met and proven by real tool output, not assumed.

Log:
- 2026-12-01 — brief written; stage A not started.
- 2026-12-01 — session 84: stage A begun with A1 part 1 (the history), on the branch `scene4-a1` from `main` (`b6d005a`); this brief committed; the owner's decisions in `decisions.md`.
- 2026-12-01 — session 84: A1 part 1 done: the research's drafts in `docs/research/scene-04/` (seven drafts by group, four evidence files on their disagreements, a README reading them together, a licences check), not yet checked; on `scene4-a1`, not merged. Status unchanged. Next: A1 part 2 (the check, the rulings, the section in `history-notes.md`, the merge).
- 2026-12-03 — session 85: A1 part 2 begun. By the owner's answer 3 of 3 December 2026 ("truth over the picture"), `<concept>`'s line on the first gun and the Royal Sovereign corrected: she is dark against the bright haze of the south, the sun's glitter path to the right of her, not dark against the glitter (at 12.10 to 12.20 the sun stands 23° to 29° right of her bearing from the Victory and 43° up, so its glitter lies on the sea on that side, not behind her: `docs/research/scene-04/positions.draft.md` P17, P19). Beat 3's "the camera turns into the sun" is read the same way: toward the south, the sun high and to the right of her. His other two answers (the ports shut to the end of the scene; both camera frames and the end frame on A2's samples) are in `decisions.md`.
- 2026-12-03 — session 85: A1 part 2 done: an independent check of every draft and evidence file (`docs/research/scene-04/*.check.md`), every disagreement ruled (`docs/research/scene-04/rulings.md`), the section "Scene 4: England expects" in `history-notes.md` with the chronology of beats 0 to 6, the liberties in `decisions.md`. By the research the Victory's bow comes under the Bucentaure's stern at about 12.55, not 12.40, as `<context>` lets the research fix the minutes: the scene runs from 11.40 to 12.55. `scene4-a1` merged into `main` by a true merge (`f0a7ff1`). Status unchanged. Next: A2 part 1 on `scene4-stage-a` from `main`.
- 2026-12-04 — session 86: A2 part 1 done on `scene4-stage-a` (not merged): the way of painting with a moving camera compared in three ways on one Victory and chosen (a mix: near ships as geometry painted on the GPU in scene 1's flat pigments and crisp tones, far ships as drawings prepared in a worker, scene 1's SVG not used); the Victory at noon in the lab `/lab/expects/` with her sails, flags, shut ports, hammocks and boats, the noon sea and sky, two depths of painting by `?depth=`, scene 1's Victory beside her, the frames at four sizes in `docs/screenshots/scene-04/look/`. The figures, the choice and its reasons in `decisions.md`. Status unchanged. Next: A2 part 2 (the other ships, the fire, the end's frame with the Redoutable).
- 2026-12-04 — session 87: A2 part 2a done on `scene4-stage-a` (not merged): the owner's three decisions on part 1 (the side view 28° before her beam, not strict abeam; depth 2, its sails warm and their shadows crisp; the sea's crest line on every band's edge, noon-white, thin, fading, steady while the camera moves) and the quarter boat's shadow that read as a hole; her state by the chronology's minutes (the twelve hoists of "England expects" one after another, No. 63, No. 269, No. 16, the second jack, the boats towed); the other ships by the chronology, near as geometry from scene 3's types (French and Spanish too), far as the worker's drawings, the allied colours by A1's minutes, every ship's marks on the water, the bright haze of the south; a near ship's own sun's map; the end frame at 12.55; the rough cost of the heaviest frame (the end, 7.5 ms at the median and 8.9 at the 95th percentile on this machine, rough, against 11); frames at the four sizes in `docs/screenshots/scene-04/look/`. Decisions and figures in `decisions.md`. Status unchanged. Next: A2 part 2b (the fire), then part 3 (the quarterdeck).
- 2026-12-04 — session 88: A2 part 2b done on `scene4-stage-a` (not merged): the owner's answers on part 2a (the end frame low at 65°, nothing simplified yet, the boat's shadow left) and three fixes of the look (the ruled crest line under a low eye, a far drawing's canvas in the geometry's tone at the threshold, the Royal Sovereign's group dark against a haze with no upper edge); the fire on samples, every piece a function of the fleet minute from one schedule: the powder smoke as painted billows (jets, banks, a short flash), the shot's splashes (short, alongside, over), the Victory's damage by the minutes (the hole in her main topgallant sail at 12.23, her sails riddled, the fore studding sails and booms shot away 12.30 to 12.40, the mizzen topmast falling at 12.42); one position one frame, checked by strips; the rough cost (the smoke about 3 ms; the end frame 10.4 ms at the median and 12.5 at the 95th percentile on this machine, rough, against 11); frames at the four sizes in `docs/screenshots/scene-04/look/`; a note for A3 in `progress.md`. Decisions and figures in `decisions.md`. Status unchanged. Next: A2 part 3 (the quarterdeck).
- 2026-12-04 — session 89: A2 part 2c done on `scene4-stage-a` (not merged): the fire's finish by the owner's remarks on part 2b. The smoke remade (it was balls in the clouds' cream): a bank is a few large unequal flat masses with a billowed top, a torn tail, a warm light top over a grey-brown foot, low and long on the water, fewer and larger beyond 500 m; the bank at the Victory's bow in the end frame low and thin, so her bow and the gap read; a gun close: a small flash, a jet, a billow larger than the port in seconds that sinks onto the water. The splashes as water (a tall narrow column, spray, foam, ricochets in rows, no ball in flight, the rings kept). The shot holes as openings with a torn lip, the sky or the next sail through them. The end frame's rough cost with the smoke 7.6 to 7.7 ms at the median and about 9 at the 95th percentile here, against 11. 34 frames at the four sizes in `docs/screenshots/scene-04/look/`. Status unchanged. Next: A2 part 3, the quarterdeck, by the owner's order.
- 2026-12-05 — session 90: A2 part 2d done on `scene4-stage-a` (not merged): the smoke once more by the owner's remark on part 2c (snowdrifts, ice floes, cream bushes), in two variants for his choice, `?smoke=a` (flat opaque masses) and `?smoke=b` (the same, the thin places half seen through in layers with crisp edges). A mass's billows of very different sizes and forms, no row of equals; its foot lifted and torn, the water and the hulls seen through its breaks; white on the heads in the sun, grey within and below, no cream or brown; the line's smoke about the hulls up to the lower yards; her guns' billows rise over her side, hang, then settle (his answer 1); the end's wall beyond the gap taller and denser, the bow and the gap as before (his answer 2); three items for B1 in `backlog.md` (his answer 3). The end frame's rough cost: a 8.6 ms at the median and about 10.1 at the 95th percentile, b 8.7 and about 10.2 here, against 11. The frames of both at the four sizes in `docs/screenshots/scene-04/look/smoke-a/` and `smoke-b/`, a sheet of the two side by side. Status unchanged. Next: his choice of a or b, then A2 part 3, the quarterdeck.
- 2026-12-05 — session 91: A2 part 3 done on `scene4-stage-a` (not merged): the owner's answers on part 2d (the smoke's variant b stays and a is out of the code; the risen billows and the end frame's cost for B1, in `backlog.md`). The quarterdeck close at 12.47, held at 12.47.03 (the shot through the larboard fore-brace bitts, Nelson and Hardy stopped, splinters over the walk, the wheel with four spokes gone, the marines dispersed, hammocks knocked from the nettings; no blood, no bodies), from outside a little above the starboard hammock nettings, in two treatments by the lab's parameters: `frame=deck&people=built` (close, the people built forms) and `frame=deck-wide&people=flat` (the whole quarterdeck, the people flat painted shapes); every piece a pure function of the minute. The men's heights checked and recorded. Rough, not counted: 9.61 ms median and 11.30 at the 95th percentile (treatment 1), 8.66 and 9.29 (treatment 2), against 11 ms. Six names at the four sizes in `docs/screenshots/scene-04/look/` and the sheet `deck-1247-treatments-sheet.png`; the 34 earlier frames unchanged to the pixel; types, linter, 154 unit tests, the public build `main`'s but for its id. Said plainly in `decisions.md`: neither treatment reaches scene 1's level in its people; the deck and its furniture stand near it. Status: the look complete, awaiting the owner's review.
- 2026-12-05 — session 92: the owner looked at the whole of A2 and approved the look (his message of 5 December 2026): status "Stage A — the look approved by owner". His decisions on part 3: **the quarterdeck leaves scene 4** (its people do not reach scene 1's level, his rule of 1 December 2026); the camera stays outside for the whole scene; the deck's and the figures' code stay in the lab as a sample and are not wired into the scene; for scene 6, people as a technique of their own, samples first with a stop for his eye (`backlog.md`). **The quarterdeck's moment is told by a caption over the outside view in beat 4** (the shot between Nelson and Hardy at 12.47, the buckle, the wheel's spokes shot away; no blood; Scott in words alone or not at all). So the brief's must 8 and beat 5 fall away, and A3 part 3 has no quarterdeck. A3 part 1 begun on `scene4-stage-a`: scene 4 in the registry, the join and the chart coming alive, the camera's rough path through beats 0 to 6, the captions' and the date line's drafts, the chapter marker (`decisions.md`, "Scene 4, stage A: A3 part 1").
- 2026-12-05 — session 92: A3 part 1 done on `scene4-stage-a` (not merged): **scene 4 on the site, roughed in.** In the registry after scene 3, its own folder and director; the join through the last 1.6 screens of scene 2's pin (scene 3's last frame held, scene 4's first frame the same to the pixel at the four sizes), the chart coming alive as the painting dissolves in over it from the chart's own view, the camera down to her starboard quarter; the camera's rough path through beats 0 to 6 (beat 1 on her quarter, beat 2 up on it, beat 3 round her bow to a narrow frame toward the Royal Sovereign with her head sails at its edge, beat 4 back on her starboard side, the end frame), with the Victory, the allied centre, the sea and the smoke by the minute; 14.6 screens in all; eight caption drafts, the date line with the hour on fleet time ("noon" at 12.00), the chapter marker "IV. England expects". The closing card follows scene 4 with part one's words (A3 part 3 moves them). Checked without timing on the production build: the join 0 px; no text on a ship at the 16:9 sizes (three box hits at 3440×1440, clear by the frame); 0 rows of text under 4.5:1 at the four sizes; no ship on another (a liberty: the lee column stops at the line); scene 3 unchanged outside its last stretch within the shots' noise; scene 2's label engine 0 differences; phones load nothing of scene 4; types, linter, 159 unit tests, end-to-end projects. Status unchanged. Next: A3 part 2 (the signals, the first gun, the colours, the Royal Sovereign's beat) by the owner's order.
- 2026-12-05 — session 93: **the owner changed the plan** to publish scenes 3 and 4 sooner (his message of 5 December 2026; `decisions.md`, "Scene 4, stage A: A3 part 2", "The plan changed"): four sessions are left before publication: A3 part 2 (the signals, the first gun and the allied colours, the captions' new words); A3 part 3 (the fire, the end, the near ships' step at 300 m, the closing card's words, scene 4's stills for reduced motion and no WebGL); a day (his remarks, only what looks broken; the night's chain with a trial run, scene 3's `index` and `contrast` steps and scene 2's budget test at Boulogne in it); a night (the chain and the merge into `main` by the merge condition in `<stage_b>`). **Stage B is not done:** all of it and all polish go to `backlog.md`, for the second version. From now on only what the viewer will notice or what looks broken; variants for his choice only where the work cannot go on without it. His answers: the larboard side in beat 3 stays; the first gun by the brief (the camera to the south-east, her bow or rig at the frame's edge, as in beat 3); the chart's coming alive as it is; the lee column's liberty stays, for the second version. He gave the words of captions 1, 2, 3 and 5 to 8 (caption 4 stays). Text on a ship is checked by the ship's silhouette, not her box: a finer check, not a lower bar. A3 part 2 begun on `scene4-stage-a`.
- 2026-12-05 — session 93: A3 part 2 done on `scene4-stage-a` (not merged): **her signals by the minute** (Popham's telegraph flag and the twelve hoists of "England expects" 11.42 to 11.48, No. 63 about 11.56, No. 269 to the Téméraire about 12.00, No. 16 from 12.07 to the end; each hoist runs up its halyard from the rail, flies and is hauled down; real designs, no words on them), her sea boats in the davits to 12.05 then towed; **beat 1 close on her quarter** so the flags read, the hoists over two screens; **beat 2 round her bow to her larboard bow, a long lens to the south-east** on the Santa Ana and the Fougueux, her head sails at the frame's edge: the first broadside at 12.05 and the allied colours going up; his words in the captions (all eight within four lines at the four sizes, none shortened); 15.0 screens. Checked without timing on the production build: the join 0 px; no text on a ship by silhouette at the four sizes; 0 rows under 4.5:1; no jerk of a ship or a flag (unit tests, and 58 ships over 8,355 steps of the scroll); scene 3 unchanged outside its last stretch within the shots' noise; types, linter, 163 unit tests, end-to-end `road`, `laptop`, `regression`, `phone`. Said plainly: No. 16 is not seen going up; the allied colours read as small dark flags at a mile and a half. Status unchanged. Next: A3 part 3 by his plan.
- 2026-12-05 — session 94: A3 part 3 done on `scene4-stage-a` (not merged), the last part of A3 by the owner's plan: **beat 4's fire** by A2's minutes (the camera back on her side by 12.21; the clock slowed about the shot alongside, her starboard studding sails shot away and cut away, the mizzen topmast's fall; captions 5 to 7 where the frame shows them); **beat 6** A2's end frame held, then the card; **a near ship's change from a drawing to geometry where she is out of the frame** (0 px at each change at the four sizes); **the closing card's draft words** ("The end of part two"; "Her bow is under the Bucentaure's stern." "Her first broadside comes next."); **scene 4's stills** (five, one a beat with its captions; stacked with reduced motion, crossfading under the scene's text without WebGL or with a lost context); scene 3's marker at the join after landing at the page's end, found and mended; 16.3 screens. Checked without timing on the production build: the join 0 px; no text on a ship by silhouette; 0 rows under 4.5:1 in the scene and over the stills at the four sizes; no jerk (1,370 steps at 1280×720, the end at the three other sizes); scene 3 unchanged within the shots' noise; scene 2's label engine 0 of 5,098 frames; types, linter, 177 unit tests; end to end `road`, `laptop`, `regression`, `phone` (one test mended for the retiming) and `stills`. Status unchanged. Next: the owner's look, then a day and a night by his plan.
- 2026-12-06 — session 95 (the night of 5 to 6 December): the owner's remarks on the flags of beats 1 and 2, on `scene4-stage-a` (not merged). One cause under the three errors: the signals were laid out in fleet minutes while the scene's clock runs unevenly over the scroll (a run up 12 to 82 px, a haul down 6 to 41, the mastheads bare by the plan from 11.50 to 11.56). **The signals are now laid out by the scroll:** each run up and haul down 0.17 screens (122 px at 1280×720), a change on the mast's two halyards (the old hoist down as the new goes up), the telegraph flag and each hoist kept up until the next (a liberty in the minutes, `decisions.md`), the Victory's pendants up with No. 269. The thin line on his screenshot is not the scene's (a row of the same picture shown again lower and aside). **A standing check of blinks by real frames** (`scripts/dev/expects-flags.mjs`, each flag's visible area at fine steps forward, back and in leaps): 0 blinks at the four sizes; for the night's chain. Checked without timing on the production build: the join 0 px; no text on a ship; 0 rows under 4.5:1; scene 3 within the shots' noise; types, linter, 178 unit tests; end to end `road`, `laptop`, `regression`, `phone` 40 of 40, and `stills`. Status unchanged. Next: the owner's look and his answers, then a day and a night by his plan.

## <context>

- **Part one is published** (18 November 2026): scenes 1 and 2 and the "To be continued" card, at https://trafalgar-1805.devbyfedor-dev.workers.dev, deployed from `33ca277`. The code is public on GitHub.
- **Scene 3, "The fleets and the plan", is finished:** stage A merged on 27 November, stage B merged into `main` and approved by the owner on 1 December 2026 (`df0ce61`); its short session "before publication" (session 83: the index's rows, the review's M5 and M6) follows it. **Scene 3 is not deployed: scenes 3 and 4 go out together** (the owner, 18 November). `main` is not deployed until scene 4's stage B is merged and the owner says so; an urgent fix to the live site starts from `33ca277`.
- **The owner's decisions for this scene** (1 December 2026, the concept and his answers):
  - **The time:** from scene 3's end, about 11.40 fleet time, the columns a mile and a half from the line, to the Victory's bow under the Bucentaure's stern, just before her first raking broadside: about 12.40 (the research fixes the minutes).
  - **The look: painting, as scene 1.** The engraved chart of scene 3 comes alive and becomes the painted sea.
  - **The camera: low by the water, outside, by the Victory's lit starboard side.** She sails left to right, the allied line ahead of her on the right, as in scene 1. His answer: outside, not on deck, is the scene's view.
  - **The Royal Sovereign going through the line astern of the Santa Ana is shown,** as Nelson saw it, from by the Victory: the camera stays with the Victory. His answer.
  - **One close-up on the Victory's quarterdeck** (Nelson and Hardy under fire, the wheel shot away), on samples first, with a stop for his eye. If it does not reach scene 1's level, it moves to scene 6 or to the second version; that is not a failure of the stage.
  - **No easy paths: the most detail and quality the laptop can carry.** The project's rule since its first day (23 October 2026), restated by him for this scene.
  - **Scene 5 now opens with the Victory's raking broadside into the Bucentaure.** The Royal Sovereign's breaking of the line, in the old plan's scene 5, belongs to scene 4.
- **How the owner works now** (his decisions of 20 November to 1 December, in `decisions.md` and `progress.md`):
  - sessions of one to two hours of work, bigger work split into equal parts in advance; each of his messages sets a timer with a large margin;
  - the start and end time of every session (`Get-Date`) at the top of every report and in `progress.md`;
  - only what matters: polish that doesn't fit one session goes to `backlog.md`; no going in circles; a merge condition stated in numbers;
  - **all timing in one night at the end of each stage**, by a chain made ready the day before (the model: `scripts/dev/b5-night.mjs`); every other session is a day session without timing, the laptop in use and perhaps another project running beside it;
  - **the smoothness target is his laptop;** speed at 2560×1440 and 3440×1440 is numbers, not a condition; the look at all four sizes is a condition;
  - no reboot before a session: the control pass on `main`'s build decides;
  - helpers by his rule of 28 November (`<process>`); one agent at a time on this repository.
- **The bar:** no worse than scenes 1 and 3, and better where the camera is closer than they ever went. Steady 60 fps on the owner's laptop (Intel Core Ultra 5 125H, Intel Arc integrated graphics, browser window about 1280×720 CSS px at 1.5 scale). He judges smoothness himself on the production preview.
- **Standing rules unchanged:** desktop only (phones and tablets get the fallback screen); zero budget; a public repository (no secrets, no copied protected content, research paraphrased with links); no external requests at runtime; the fonts as set up; the site in English; reports to the owner in Russian.
- **The research to start from:** `history-notes.md`, "Scene 3: the fleets and the plan" (fleet time, the signals and their flags, Tizard's 12.00 frame, the allied line's order and depth, the look of the three navies, the weather and the light, the sun at 12.00); `docs/research/scene-03/` (`signals.md` C16–C20 and C28, `continuity.md`, `positions-british.md`, `positions-allied.md`, `look-british.md`, `look-french.md`, `look-spanish.md`, `weather-light.md`, `memorandum.md`); `docs/research/victory-hull.md`, `victory-rig.md`, `dawn-setting.md`; `backlog.md`, "Approach scene" (studding sails, the ensign, port interiors).

## <goal>

The last hour before the Victory fires. From twenty to twelve, the columns a mile and a half from the line, to the moment her bow comes under the Bucentaure's stern. The viewer is on the water beside her. He sees Nelson's last signals go up, the first gun, the allied colours break out, the Royal Sovereign go through the line alone, and the Victory come on under the fire of the allied centre for the better part of forty minutes without answering. Scenes 2 and 3 told the road and the plan on the chart. Scene 4 leaves the chart for the painting of scene 1, close to the ships, at noon.

Reuse, don't rebuild:
- scene 1's Victory (`ShipOfTheLine`, `VICTORY_1805`, Steel's proportions), its sea, sky, haze and glitter, and its way of painting;
- the "chart comes alive" device (`src/scenes/alive/`) and scene 2's opening, where scene 1's sea became the chart, run the other way;
- scene 3's ships: the 3D armature built from the project's ship geometry and the researched hull forms (`src/scenes/03-fleets/look/`), the large drawing for close views, its handoff (`handoff.ts`, `registry.ts`), its stills and its checks;
- `fx/Hoists.ts` and `fx/Smoke.ts` where they fit the painting.

Two stages:
- **Stage A:** the history; the look on samples, with a stop for the owner; the scene on the site; one day to prepare the night; one night of checks and the merge. Ends with a stop for owner review.
- **Stage B:** the fire in full; the quarterdeck finished; the fallbacks and the closing card; the owner's look; one day and one night, the merge. Then the owner deploys scenes 3 and 4 together.

## <must_and_optional>

**Must, in the first version:**
1. The beats below, on fleet time, continuing from scene 3's last frame with no jump.
2. **The Victory painted at scene 1's level or above,** in the noon light, close, from her starboard side and at every heading the camera needs: her sails as the research gives them at noon (the studding sails on the side the research puts them), the White Ensign and the Union Jacks as flown in scene 3's last frame, the vice-admiral's flag at the fore, her ports, hammocks and boats as the research gives them.
3. **Nelson's last signals in their real flags, in their order:** "England expects" (Popham's telegraph flag, then the twelve hoists), No. 63 with the preparative and the white flag, No. 16 at the main topgallant masthead, kept flying until shot away, and No. 269 to the Téméraire if the research keeps it. The caption gives the words. The flags carry no labels.
4. **The first gun and the allied colours** going up along the line, Villeneuve's flag with them, as the research gives them.
5. **The Royal Sovereign going through the line astern of the Santa Ana,** seen from by the Victory at its true distance (about 0.8 to 1.3 nm by Tizard's frame): the Royal Sovereign, the Santa Ana and the Fougueux painted at that distance, her raking broadside, the smoke.
6. **The Victory under fire:** the allied centre's broadsides (their smoke, their flashes as far as daylight shows them), the shot falling short, then over and into her: splashes, holes in her sails, her studding sails and their booms shot away, the mizzen topmast falling, in the order and at the times the research gives. She does not answer.
7. **Every ship the camera's view holds by the research's positions is in it:** the Téméraire and the weather column astern, the allied centre ahead (the Héros, the Santísima Trinidad, the Bucentaure, the Redoutable and the Neptune where the research puts them), the lee column's head whenever the camera looks that way. No empty sea where ships were.
8. **The quarterdeck close-up,** if the owner approves its samples.
9. **The end under the Bucentaure's stern,** held before the broadside; the "To be continued" card after scene 4, with new words the owner approves.
10. **Stills for reduced motion and no WebGL,** one per beat, each with its caption.
11. Scenes 1, 2 and 3 unchanged, apart from scene 3's last stretch for the handoff and the card's move.

**Optional, not in the first version unless the owner says so:** a click on a ship opening her scene 3 card; sound; men in the rigging and on the poop in the outside views; the Spanish ships' crosses on their spanker booms (they rest on James alone; scene 3's research: not drawn unless the owner wants them); more close-ups (the Royal Sovereign's deck, Collingwood).

## <history>

Verify and record in `history-notes.md`, in a new section "Scene 4: England expects", with sources, confidence and doubts. Start from scene 3's research and don't redo what it settled: fleet time and each clock's offset, the signals' flags and the way a hoist was made up, Tizard's 12.00 frame, the allied line's order and depth, the look of the three navies. Where sources disagree, give a range or the choice and its reason; don't invent precision. Liberties go to `decisions.md`.

- **The times on fleet time, from 11.40 to the Victory's break:** "England expects" (C19: about 11.45–11.50), No. 63 and No. 16 and how long each stayed; No. 269 to the Téméraire; the allied order to open fire; the first gun (the Fougueux on the Royal Sovereign, about 12.05); the Royal Sovereign's breaking of the line and her two broadsides; the Belleisle's distance behind her; the first shot at the Victory and from which ship; the ranging shots; the Victory's first gun and from which side; her break astern of the Bucentaure. The Victory's own clock runs 25–35 minutes behind fleet time at noon (scene 3's research): every Victory time is moved by it, stated each time.
- **Positions and headings from 12.00 to the break:** the Victory's track (any move toward the van, the turn onto the Bucentaure's stern); the weather column's front of three at contact (the Téméraire to starboard, the Neptune to port); the allied centre from the Héros to the Redoutable and the gap astern of her; the Royal Sovereign and the lee column's head. Distances and bearings from the Victory for each beat, so the camera's views can be checked against them.
- **The Victory at noon:** her sails (which studding sails, on which side: `victory-rig.md` puts them on the weather, larboard, side, the far side from the camera), her ports (open or closed in the approach, guns run out or not), her hammocks in the nettings, her boats, her flags and their places, who was visible on deck from outside. Port interiors: read Goodwin first-hand before drawing an open port (`backlog.md`).
- **The Victory's damage, in order and with times where the sources give them:** her studding sails and their booms, the mizzen topmast, the wheel, her sails, anything else visible from outside; her killed and wounded before she fired a gun.
- **The quarterdeck:** its layout in 1805 (the wheel's place, the poop's edge, the carronades, the hammock nettings, the skylight, the companion); who stood there; Nelson's and Hardy's dress that day; what happened there in order (the secretary Scott killed, the marines on the poop, the splinter at Hardy's buckle, the wheel shot away and the ship steered from below). What can be shown without blood.
- **The others:** the Royal Sovereign at noon (her sails, her blue flag at the fore), the Santa Ana, the Fougueux, the Héros, the Santísima Trinidad, the Bucentaure, the Redoutable, the Neptune, the Téméraire: their look from scene 3's research, at the painting's distances; their colours and admirals' flags once firing began.
- **Smoke and fire in daylight:** black-powder smoke in a very light air: its colour in a high sun, how it hung and drifted (the wind WNW backing WSW, very light), how fast a line's smoke built up and how much of the ships it hid; the flash of a gun at noon; round shot striking the sea and the swell. From period accounts and period paintings described in words; nothing from films.
- **Weather and light at noon:** the sun about 43° up, due south at 12.00 (scene 3's table); the haze; the wind dying; the great swell from the west; the sea's colour under a high sun.
- **Words for captions:** "England expects that every man will do his duty" in its logged form; Nelson's remark on the Royal Sovereign going into action; Collingwood's on Nelson; Nelson's to Hardy on the quarterdeck. Each verified against a period source, short, public domain.

Public-repository rule: paraphrase with links; quote verbatim only short public-domain passages.

## <concept>

**The look.** Scene 1's painting: a 19th-century marine painting translated into crisp, flat-shaded illustration with atmospheric light, now at noon. The sun is high in the south, the light hard and white, the shadows short, the sea bluer and brighter than at dawn, the haze thin. Where the camera is closer than scene 1 ever went, and where smoke and damage fill the frame, the painting goes further in detail, never cheaper. On samples the owner sees two depths of painting and chooses: scene 1's flat shading as it is, and a richer one with more tonal steps and aerial perspective. Never the engraving of scenes 2 and 3 (that is the chart's), and never oil paint imitated by brush textures, filters or photo textures.

**The handoff.** Scene 3's last frame (11.40: the chart's low view east over both columns to the allied line, the caption card already gone) is scene 4's first frame: no jump, proven by frames. Then the chart comes alive: the engraved sea turns into the painted sea, the ships' engravings into paintings, and the camera comes down to the water by the Victory's starboard side. It is scene 2's opening run the other way.

**The scene's view.** Low by the water, outside, abreast of the Victory's lit starboard side: she sails left to right, the sun above and behind the camera (south, about 43° up), the allied line ahead of her on the right, the Téméraire and the column astern on the left. The camera moves with her, nearer and farther, higher and lower, forward to her bow and aft to her quarter as the beats need, but it stays outside and with her. In the main view she fills about three fifths of the frame's height, her whole rig in frame (scene 1's framing); closer views of parts of her are welcome where a beat needs them. Late in the scene the Téméraire comes up on her starboard quarter (the front of three): compose round her, never through her.

**The signals.** Painted flags of their real designs (`history-notes.md`, "What the hoists looked like"), at the masthead the research chooses, rising and breaking out by the scroll. The caption gives the words; on samples, try the caption building the sentence word by word as each hoist goes up. The owner chooses.

**The first gun and the Royal Sovereign.** The camera turns from the Victory toward the south-south-east, the noon sun high and a little to the right. The Royal Sovereign, alone ahead of her column, dark against the bright haze of the south, the sun's glitter path on the sea to the right of her, goes through the line astern of the Santa Ana; her broadside's smoke rolls over the gap. The Victory's bow or rig stays at the edge of the frame where the composition allows, so the viewer knows where he stands.

**Under fire.** The allied centre's smoke builds along the line ahead. The first shots fall short, then go over, then strike. The frames show the fire by what it does: splashes on the swell, holes opening in her sails, booms and studding sails gone, the mizzen topmast coming down. She keeps her course and does not answer.

**The quarterdeck.** One close-up from just over the starboard hammock nettings: Nelson and Hardy walking the quarterdeck under fire; the wheel shot away. The figures are the project's own drawings in scene 1's painting, seen as people in a scene, not as portraits; nothing copied from a painting. The fire is shown by what it breaks: no blood, no bodies in close view. Short: the scene goes back outside for its end.

**Captions and the date line.** As in scenes 2 and 3: the caption card and the date line, the date line with the hour on fleet time ("noon" where it falls). Captions in plain English, written as drafts from the history notes alone, at most four lines at every size (about 60 words); the owner approves them and has their English checked before a merge. The chapter marker: "IV. England expects" (the owner may rename it at stage A's review).

**Idle life and the scroll.** As in scene 1, the swell, the ships' heave and the flags streaming live on their own clock, paused off-screen, when the tab is hidden and under reduced motion. Everything the story shows is a function of the scroll position: the camera, the hoists, the colours, every shot, every hole and spar, each broadside's smoke. With the idle clock held, one scroll position always gives the same frame; every check holds every clock.

Forbidden in this scene, on top of scene 1's avoid-list and scene 3's forbidden list:
- camera shake, slow motion, "bullet time", zoom punches;
- bloom, lens flares, god rays, chromatic aberration, film grain, vignettes for drama;
- particle-system fire: sparks, glowing embers, orange fireballs; muzzle flashes bigger than the period's own descriptions;
- blood, gore, bodies in close view;
- labels on flags, ships or the sea; HUD, arrows, markers; red and blue team colours;
- ships, people, smoke or textures from anywhere else: no stock models, no photos, no generated images;
- anything that looks cheaper than scene 1 or scene 3's close-ups.

## <beats>

A rough guide; the final lengths are yours to propose, about 13 to 15 screens of scroll in all. Fleet time in brackets; where the research moves a time, follow it and record it.

0. **The chart comes alive** (11.40). Scene 3's last frame is scene 4's first; the engraving becomes the painting; the camera comes down to the Victory's starboard side.
1. **England expects** (about 11.45–11.55). The Victory under all sail, close; Popham's telegraph flag and the twelve hoists go up one after another, the caption giving the words; then No. 63 and No. 16, which stays.
2. **The first gun** (about 12.00–12.10). Far ahead to the south-east a puff of smoke from the Fougueux toward the Royal Sovereign; along the allied line the colours break out.
3. **The Royal Sovereign** (about 12.10–12.20). The camera turns into the sun: she goes through astern of the Santa Ana, alone, raking her; the smoke covers the gap.
4. **Under fire** (about 12.20–12.40). Back abreast of the Victory: the allied centre ahead fires on her; short, over, then home; the damage in the research's order; she does not answer; the Téméraire coming up.
5. **The quarterdeck** (within beat 4, at the research's minute; only if the owner approves its samples). Nelson and Hardy under fire, the wheel gone.
6. **Under the Bucentaure's stern** (about 12.40). Her bow reaches the gap astern of the Bucentaure, the Redoutable closing it; the frame holds just before the broadside, which belongs to scene 5. The "To be continued" card follows.

Scenes 1, 2 and 3 must look exactly as they do now, apart from scene 3's last stretch where the handoff begins and the card moves.

## <technology>

- **The way of painting with a moving camera** is the stage's riskiest choice, made first (A2 part 1). Choose among ways that keep scene 1's look while the camera moves round the ships: for example, scene 3's 3D armature painted in scene 1's flat shading on the GPU; drawings prepared in workers into atlases, as scene 3's; scene 1's SVG where a view allows it; or a mix. Decide by the look on samples, by what doesn't depend on the machine's state (draw calls, triangles, video memory, a worker's time per drawing) and by a rough timing on the day machine, recorded as rough and not counted. Record why in `decisions.md`. The real numbers come in the stage's night.
- **The same rules as the rest of the site:** one clock (`gsap.ticker` drives Lenis, ScrollTrigger and every render loop); WebGL, not WebGPU, where WebGL is used; motion by transform and opacity on wrappers for HTML and SVG; no allocation per frame in the new layers; preparation in idle slices of at most 4 ms, made while scene 3 is on screen, not at the join.
- **Scene 4 lives in its own folder** under `src/scenes/`, driven by its own director, after scene 3 in the registry, sharing with it what it can through `handoff.ts`.
- **The signals:** `fx/Hoists.ts` extended. Scene 3's research lists what it lacks: two-colour numerals, the substitute, the preparative, the telegraph flag, the white flag, hoists of more than four elements.
- **The smoke:** build on `fx/Smoke.ts` if it fits the painting; if not, a new layer, measured A/B like every new layer.
- **Video memory:** the page's video memory in scene 4 no higher than its peak in scene 3 (scene 3's atlas is 112 MB); record both.
- **Assets:** new files at most 8 MB in all, none over 2.5 MB; loaded lazily after scene 3 is ready; no external requests; phones load nothing of scene 4.
- No new packages unless clearly justified; if one is added, check its version with `npm view` and record why in `decisions.md`.

## <performance>

- 60 fps on the owner's laptop on a reader's scroll through the whole scene, both ways, at 300 and 800 px/s: no late frame and no long task over 50 ms, at 1280×720 at 1.5 and at 1920×1080.
- The frame at 1280×720 at 1.5: GPU p95 at most 11 ms, CPU p95 at most 5 ms, at rest at each beat's place and on the scroll; the page's main thread p95 at most 8 ms at the holds.
- 2560×1440 and 3440×1440: the speed's numbers recorded, not a condition. Their look is a condition.
- Each new layer's own cost A/B, by the GPU and by the CPU: rough by day for choices, counted in the stage's night.
- Timing only in the stage's night, by the ready chain, on a quiet machine, after the control pass on `main`'s build (a worker longer than 16 ms on a ship, or any late frame: no timing, the chain stops with exit 3).
- Before every measurement, confirm the served build with `scripts/dev/served.mjs`; before any timing, look for your own leftover processes from earlier runs (a stopped script can run on).
- Record budgets and measurements in `decisions.md`.

## <fallbacks_and_accessibility>

- **Reduced motion and no WebGL:** a still per beat by its substance (the quarterdeck's too, if it is kept), each with its caption, after scene 3's stills; rendered only with the stills project ("one still per beat"), extended to scene 4.
- **A lost WebGL context** in the middle of scene 4: the page does not break; the stills take over, as in scene 3.
- **Phones and tablets:** the fallback screen and scene 3's list as they are; nothing of scene 4 loads.
- **Keyboard and screen readers:** the scroll keys work through the scene; nothing in scene 4 takes the focus or traps it; the art is `aria-hidden`; the captions are real text.
- **Contrast:** at least 4.5:1 for every readable text, captions, the date line, the chapter marker and the closing card, measured with `contrast.mjs`, extended to scene 4.

## <integration>

- Scene 4 follows scene 3 in the registry. Its first frame is scene 3's last.
- The "To be continued" card moves to after scene 4, with new words the owner approves. Write them as a draft in A3 part 3.
- Scene 1's regression passes. Scene 2 is unchanged: if any code shared with scene 2 changes, the label engine's decisions over the whole of scene 2 against `main`, frame by frame on held clocks, 0 differences, and its frames within the measured noise. Scene 3 is unchanged frame for frame, within the measured noise, outside its last stretch.
- Scene 3's checks extended to scene 4 where they fit: no ship on another, no jerk of a ship, of the smoke or of a flag (scene 3's thresholds for place and size); text clear of ships at the four sizes; contrast; stills; `devices.mjs`. New end-to-end tests: the scene scrolled through both ways with no console or page errors; every request same-origin; the join 0 px; the end handing over to the card; reduced motion and no WebGL showing the stills with their captions; phones loading nothing of scene 4.
- Never run `npm run screenshots`: it overwrites the approved scene 1 frames. Stills only with `npx playwright test --project=stills -g "one still per beat"`.
- Merge into `main` at the end of each stage after its night's checks, by the merge condition in `<stage_b>`. No push, no deploy: the owner's.
- **Before publication** (stage B's night): scene 3's `index` and `contrast` steps run again, as `progress.md` records for session 83 (item 6). Mind the trap noted there: `b5-night.mjs` names its branch and checks out `main` by name.

## <stage_a>

Set the status to "Stage A — in progress" when you start. Sessions of one to two hours of work; each ends committed and checked, with a report, and stops. Every session but A5 is a day session without timing.

**A1, part 1, one session: the history.** It needs the internet, not a quiet machine; the site's code is not touched.
1. A branch `scene4-a1` from `main`. Commit this brief; set the status; the owner's decisions from `<context>` into `decisions.md`.
2. The research of `<history>` by three or four helpers at once, each on its group of topics: (a) the times and the signals; (b) the positions and headings from 12.00 to the break; (c) the Victory at noon, her damage and the quarterdeck; (d) the other ships, the smoke and the light, and the words for captions. Each saves its draft to `docs/research/scene-04/` as it goes.
3. Commit, `progress.md`, a short report; stop.

**A1, part 2, one session: the check.** An independent check of each draft by a helper and a ruling, as scene 3's research had (`*.check.md`, the rulings in the final notes); the new section in `history-notes.md`; liberties into `decisions.md`; `scene4-a1` merged into `main` by a true merge.

**A2, three parts: the look, on samples**, in a lab page, on a branch `scene4-stage-a` from `main`; frames at the four sizes in `docs/screenshots/scene-04/look/`, with ready preview addresses.
1. **Part 1: the way of painting and the Victory at noon.** The way chosen (`<technology>`); the Victory close, at the camera's headings for the beats (her starboard beam, bow and quarter, low and from a little height), with her noon sails, flags and a signal hoist; the sea at noon; the two depths of painting; beside scene 1's Victory at dawn at one scale. Report with the frames: the owner may stop the stage here if the way doesn't satisfy him.
2. **Part 2: the others and the fire.** The Royal Sovereign, the Santa Ana and the Fougueux at their distance against the noon sun; the allied centre at the beats' distances; the Téméraire astern; the smoke of one broadside and of a line; splashes; a shot hole, a studding-sail boom gone, the mizzen topmast falling.
3. **Part 3: the quarterdeck.** The deck by the research; Nelson and Hardy as the project's own drawn figures; the wheel shot away; at least two treatments.
Then set the status to "Stage A — the look complete, awaiting owner review". Stop.

**A3, after the owner's word on the look, three parts: the scene on the site**, on `scene4-stage-a`. Checked without timing: frames at the four sizes, looked at; text clear of ships at 3440×1440; contrast; no ship on another; the join 0 px; scene 3 unchanged outside its last stretch; types, linter, unit tests, the public build.
1. **Part 1:** scene 4 in the registry; the handoff and the chart coming alive; the camera's path through every beat, roughed in with the Victory, the allied centre and the sea; the captions' and the date line's drafts; the chapter marker.
2. **Part 2:** the signals, the first gun, the colours, the Royal Sovereign's beat.
3. **Part 3:** under fire (the damage in order, the smoke), the quarterdeck if approved, the end, the closing card's new words as a draft; frames of every beat at 1280×720 in `docs/screenshots/scene-04/stage-a/`. Report with the commands to see the branch on the preview, and stop. The owner looks at the whole scene before A4.

**A4, one day session: the night's preparation.** The owner's notes from his look; one review pass of stage A's code by one helper, finished before anything else; the important findings fixed, the rest in `backlog.md`; the night's chain (one run; the control on `main`'s build first; each step fails by itself on a bad number and writes its record; it won't start beside another run; the branch a setting, not a name in the code); one short trial run at 1280×720, its numbers not counted; the night's plan in `progress.md`.

**A5, one night on a quiet machine: the checks and the merge.** The chain, its verdict, the merge into `main` by the merge condition in `<stage_b>`. Once merged, set the status to "Stage A — complete, awaiting owner review". Stop.

Done when: the scene reads as scene 1's painting at noon, close to the ships; the signals, the first gun, the Royal Sovereign and the fire are there in the research's order; the handoff is seamless; the frame budget holds; scene 1's regression passes and scenes 2 and 3 are unchanged; stage A is merged into `main`.

## <stage_b>

Do not start until the owner approves stage A. On a branch `scene4-stage-b` from `main`; B5 merges it.
- **B1, two parts: the fire in full.** Every allied ship's fire on the Victory as the research has it (who fired, from when, the smoke's drift); her damage in full detail and in order; the Téméraire and the Neptune coming up into the front of three; the lee column's fight seen far off behind the Royal Sovereign.
- **B2: the quarterdeck finished,** if it is kept, or what the owner's notes ask instead.
- **B3: the fallbacks and the card.** Stills, reduced motion, no WebGL, a lost context; phones loading nothing; the keyboard; contrast; the end-to-end tests; the "To be continued" card's words, as the owner approved them.
- **B4: the owner's look** at the whole scene on his laptop; his notes.
- **B5, part 1, by day:** his notes; one review pass by one helper; the important fixes; the night's chain with a trial run, scene 3's `index` and `contrast` steps in it (`<integration>`, before publication).
- **B5, part 2, at night on a quiet machine:** the chain and the merge. Then the status "Stage B — complete, awaiting owner review". After his word, he deploys scenes 3 and 4 himself.

**The merge condition, at the end of each stage:**
- `npm run check` passes whole, scene 1's regression in it;
- scene 2 unchanged (the label engine's trace, 0 differences, if shared code changed; its frames within the measured noise); scene 3 unchanged outside its last stretch, within the measured noise; the join from scene 3 to scene 4, 0 px;
- at the four sizes: no ship on another, no jerk of a ship, of the smoke or of a flag, no text on a ship;
- 0 rows of readable text under 4.5:1 at the four sizes, in the scene and in its stills' modes;
- on a reader's scroll at 300 and 800 px/s both ways, at 1280×720 at 1.5 and at 1920×1080: no late frame and no long task; GPU p95 at most 11 ms, CPU p95 at most 5 ms; the main thread at the holds at most 8 ms. At 2560×1440 and 3440×1440 the speed's numbers are recorded, not judged.

If the condition is met, merge into `main` by a true merge, not squash. If not, don't merge: commit, keep frames of the problem places, report what is left, and stop. A night that fails for the code: a fix by day without timing, then another night. A night that fails for the machine (exit 3): the same night again when the laptop is free.

## <process>

- Sessions of one to two hours of work; bigger work split into equal parts in advance. Each of the owner's messages sets a timer with a margin. Record the start and end time (`Get-Date`) at the top of every report and in `progress.md`.
- If something doesn't come after a few tries, don't go in circles: commit, describe what's in the way, stop.
- Polish that doesn't fit one session goes to `backlog.md`.
- Commit after every step; keep `progress.md` current; decisions and liberties into `decisions.md`; historical doubts into `history-notes.md`.
- A new look on samples first, with a stop for the owner: variants by a URL parameter, frames at the four sizes, ready preview addresses; the variants he doesn't choose leave the code.
- In every building session check where text stands at 3440×1440, not only at 1280×720.
- Check every change of the look by eye on a screenshot of the production build.
- Helpers, by the owner's rule of 28 November: in a day building session without timing, up to three at once, on independent pieces in different files, each in its own working copy made by hand (the built-in isolation breaks on this repository: `d:` for the tool, `D:` for git), each committing a draft early; to remove a copy, first remove only its link to `node_modules`, keeping the main `node_modules`, then the copy. Research: three or four at once. A review: one pass, one helper. None during timing, checks or a merge.
- A check may be run again once, and only when its failure looks like the machine's noise; if it fails again, run the same test on `main`'s build to tell the machine from the branch.
- Every "done" proven by real tool output, not by calculation.
- Save your context: read big files, logs and screenshots through helpers and scripts. If you near compaction, update `progress.md` and commit first.

## <boundaries>

- Don't change scenes 1, 2 and 3 beyond the handoff and the card's move.
- Don't change the one clock or how the animation reads its time: the late tick is a backlog item for every scene (`backlog.md`, "Every scene: the animation's clock runs by the time a tick begins").
- No push, no deploy, no paid services, no external requests at runtime, no copied protected content: no images, models, textures or text lifted from sources. Reference images inform the drawing and stay out of the repository.
- Never `npm run screenshots`. Don't touch the `archive/*` tags.
- Add no merge condition of your own beyond this brief's.

## <how_your_turns_end>

Work autonomously through the session's part of the current stage. Don't stop to ask about things this brief already decides: make reasonable calls, record them in `decisions.md`, and go on. End your turn when the session's part is done and proven, when the owner sends a stop, or when a blocker genuinely needs him. The owner wants stops at the end of every session, after the look's samples (A2), after the scene on the site (A3 part 3), at the end of stage A and at the end of stage B.

The report: in Russian, plain short sentences, no tables (the owner listens by text-to-speech). It starts with the session's start and end time by `Get-Date` and how long it took. Then: what was done; what was proven and how, with numbers; what was not; the last commit; the status line; the exact commands to see the result (build, preview, the full address with its parameters; for a lab page, `npm run dev` and its address); at most three questions.
</content>
</invoke>
