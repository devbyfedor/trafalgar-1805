# Scene 3, stage B: independent code review

- **Date:** 30 November 2026.
- **Reviewer:** Claude Fable 5.2 (`claude-fable-5-2`), one pass, no helpers.
- **Range:** `main...scene3-stage-b`. `src/` and `tests/` read at `bb6c72c`; they are unchanged up to `a4f6130`, the branch's tip when this was written (the three later commits touch `scripts/` and `docs/` only and are not reviewed).
- **Method:** read-only. Every changed file of `src/` read (the new files whole, the changed ones by their diff and the code around it), with `CLAUDE.md`, the brief, the backlog and the decisions' headings as the yardstick. `tests/` and `scripts/` skimmed and searched, a few read. Nothing was run: no build, server, browser or test. Every finding is proven by its path through the code; where the effect on screen cannot be known without running, the confidence says so.

**Counts:** Critical 0, Important 2, Minor 10, Taste 6.

**Mended since:** I1, I2, M3, M4 and M7 in session 78 (`docs/decisions.md`, "The review's fixes"); M5, M6 and M9 before publication, in session 83 (`docs/decisions.md`, "Scene 3 before publication"). The rest are in `docs/backlog.md`, "Scene 3, stage B, B5 part 1".

---

## Critical

None found. Nothing read breaks the page, a merge condition, or scene 1 or 2 by itself. I1 is the one finding that may touch scenes 1 and 2 at run time; its cost there is not known without a measurement.

---

## Important

### I1. The cards' italic face ends in `loadingdone` a few seconds after the page is up: every ScrollTrigger is refreshed and scene 1's title is split again, wherever the reader is

- **Where:** `src/scenes/03-fleets/Scene03Fleets.tsx:1293` (the face asked for as scene 3 attaches); `src/fonts/index.ts:44` (`preload: false`); the three listeners it sets off, all older than stage B: `src/components/experience/Experience.tsx:24-28` (`ScrollTrigger.refresh()`), `src/scenes/01-dawn/Scene01Dawn.tsx:202-212` (`split.split(...)`, the title's letters and its tween rebuilt), `src/scenes/ToBeContinued.tsx:121-131` (the closing card split again, a new timeline with its ScrollTrigger).
- **What happens:** on `main` every face is preloaded, so `document.fonts` fires `loadingdone` once, about the first paint. On this branch `attach()` calls `document.fonts.load("italic 16px …")` after scene 2's chart is ready, an idle wait of up to 2.5 s, the director's chunk and another idle wait. When the 49 KB file lands the font set fires `loadingdone` again. At that moment, in one task: the page-wide `ScrollTrigger.refresh()` (both pins reverted, measured and laid again, scene 2's `onRefresh` → `follow()`), scene 1's title split again with `restoreKerning` (layout reads) and its tween rebuilt, and the closing card split again. A reader who began to scroll in the first seconds is in scene 1 then, or in scene 2 on a slow line.
- **Why it matters:** scene 1 is approved and the 60 fps bar holds there; a whole-page refresh plus two re-splits in one frame of a reader's scroll is a likely late frame, and a refresh in the middle of a scrubbed scroll is the event session 26 had to mend around (`Scene02Road.tsx:213-219`). None of the stage's checks can see it: the passes and the frame comparisons start after `__fleets.ready`, when the face is long loaded. The backlog knows the late face only as a possible swap of the card's heads (B2 part 3), not this.
- **Smallest fix:** let the three `loadingdone` listeners pass over an event whose faces are all the cards' italic (it is the site's only italic face, it touches no pinned layout and no split text): `(event: FontFaceSetLoadEvent) => { if (event.fontfaces.length && event.fontfaces.every((f) => f.style === "italic")) return; … }`, or a helper in `@/fonts` that knows the face by its family. (Preloading it instead costs every reader 49 KB before the first paint.)
- **How to verify:** on the production preview, a script that delays the italic's `.woff2` by some six seconds (`page.route`), starts a 300 px/s scroll at once, and records the frames' intervals, the long tasks and the time of `document.fonts`' `loadingdone`; read the frame at that time, and compare with `main`'s build, which has no such event. By hand: DevTools, the network slowed, `document.fonts.addEventListener("loadingdone", (e) => console.log(performance.now(), e.fontfaces.map((f) => f.family + " " + f.style)))`, then scroll scene 1.
- **Confidence:** certain by reading that the event fires then and that the three handlers run; the frame's cost and whether anything shows: suspicion, to verify.

### I2. While the camera flies to a ship her leaf is already in the page: invisible, but it takes the pointer over about a fifth of the frame

- **Where:** `src/scenes/03-fleets/cards/ShipCardLeaf.tsx:158` (`pointer-events-auto absolute top-0 left-0 opacity-0`); `src/scenes/03-fleets/Scene03Fleets.tsx:787-793` (`setCarded` at the click), `:1012` (a click inside the leaf is the leaf's own), `:993-1000` (the pointer's test skips the leaf only once it is placed).
- **What happens:** `openLeaf` renders the leaf at the click; it is laid and faded in only when the camera rests and her drawing's box stands (`placeLeaf`): 0.9 to 1.4 s later, more while a drawing is waited for. Until then it is a whole leaf at `opacity: 0` with `pointer-events: auto`. A leaf opened afresh has no `left`/`top` yet, so it lies at the frame's top left, 26 em wide and its own height (some 374 × 500 px at 1280×720); on a flight on to another ship it lies where the last ship's leaf stood. Through the flight: a click there on the sea does not close the card and a click there on another ship does not fly on (`onClick` returns at `:1012`); the hand may show over a ship there (`shipUnder` knows no unplaced leaf) and the click still does nothing; the invisible "Close" can be pressed; over its unseen lines the cursor turns to the text cursor. The leaf is also a `role="dialog" aria-modal="true"` in the accessibility tree for that second, before anything of it shows.
- **Why it matters:** "a click elsewhere closes it" and "a click on another ship flies on" are the brief's, and they fail silently over a fifth of the frame for the whole glide. No check meets it: the tests' `pointOn` avoids the leaf's box and waits for `laid` before the next click.
- **Smallest fix:** the leaf takes nothing and is out of the tree until it is laid: hidden by default in `ShipCardLeaf` (for one, `visibility: hidden` under a rule such as `[data-el=ship-card]:not([data-laid])`), `data-laid` set where it is laid (`placeLeaf`, `placeStillLeaf`, `StillsIndex`'s layout effect) and taken off in `openLeaf` for a flight on. (Not `visibility: visible` on it: a child's would stand through a hidden layer in a still.)
- **How to verify:** click a ship and, each frame until `__fleets.card().placed`, read `document.elementFromPoint(60, 300)?.closest("[data-el=ship-card]")` and that leaf's computed opacity: it is there with opacity 0. Then the same with a click on a second ship that lies in the top left of the frame during the glide: no flight on.
- **Confidence:** certain by reading.

---

## Minor

### M1. `placeLeaf` asks the page for layout and style every frame of the flight

- **Where:** `src/scenes/03-fleets/Scene03Fleets.tsx:871-877`, called from the tick at `:1197` while a card is open and not placed.
- **What happens:** every frame of the glide (and of the wait for her drawing, up to `LEAF_WAIT` 180 frames) reads `el.clientWidth`, `el.clientHeight`, `leafEl.offsetWidth`, `leafEl.offsetHeight` and `getComputedStyle(leafEl).fontSize`, before it returns at `!director.cardAt`. For the glide's first 0.3 s the `ground` tween has just written `opacity` on three boxes and `filter` on scene 2's scrims, so each read forces the style and layout pass forward; `getComputedStyle` makes an object a frame throughout.
- **Why it matters:** it is the backlog's B2 part 4 item again (mended for the hand in `feaab34`), on the one path the brief holds to "no late frame": the flight. Session 75 measured the flights clean, so it is small; it is the last read of the page left on a per-frame path.
- **Smallest fix:** read the five numbers once, when `data-ship` first matches (keep them in `opened`), and again after a resize; `placeLeaf`'s per-frame part then asks only the director.
- **How to verify:** a counter in `placeLeaf` logged a flight; or a Performance trace of one flight: "Recalculate style (forced)" under the ticker's task in its first frames.
- **Confidence:** certain by reading.

### M2. A click on "Index of the ships" in the last third of the glide back is lost

- **Where:** `src/scenes/03-fleets/Scene03Fleets.tsx:558-567` (`canOpen`), `:851-860` (the text back from 0.44 of the glide over 0.39 of it); `src/scenes/03-fleets/shiplist/controller.ts:227-239`.
- **What happens:** as a card closes, the `ground` share passes 0.5 at 0.64 of the glide back; from then the running head shows and takes the pointer (`frame`, `clear = ground > 0.5`). The scroll is let go only as the glide ends, and until then `canOpen` is false (`director.cardPhase !== 0`). For 0.32 to 0.5 s the head is on screen with the hand over it and a click on it does nothing. (The keyboard is safe: the focus is given back only once the hold is gone.)
- **Smallest fix:** let the index open on the glide back (`canOpen` true in phase 3 with no card open) and keep the hold when the glide ends: `director.onCardGone = () => { if (!index.isOpen()) letGo(); }`. Or keep the word's pointer off (`takes`) while `host.carding()`.
- **How to verify:** `index-check.mjs`: close a card, wait for `card().share > 0.7` in phase 3, click the word, expect `__fleetsIndex.state().open`.
- **Confidence:** certain by reading.

### M3. A double click on a ship opens her card and at once closes it or flies on

- **Where:** `src/scenes/03-fleets/Scene03Fleets.tsx:1005-1023` (`onClick`: no heed of `event.detail`).
- **What happens:** the first click starts the glide. By the second (a tenth to a third of a second later) the aim has turned toward her (`FLY_AIM`), so a far ship, some 18 × 20 px to the pointer, is no longer under it: the second click falls on the sea (`closeLeaf()`, the camera turns back) or on another ship (a flight on to her). A near, large ship is still under the pointer and nothing happens. (Not on the very first card, whose chunk is still loading at the second click.)
- **Smallest fix:** `if (event.detail > 1) return;` before the branch that closes or flies on.
- **How to verify:** `page.mouse.dblclick` on `shipSpot` of a far ship at screen 9.5; expect her card laid.
- **Confidence:** likely (the path is certain; how far she has moved by the second click is reckoned, not measured).

### M4. With the chart, a resize or a change of zoom takes an open card's focus back to the card

- **Where:** `src/scenes/03-fleets/Scene03Fleets.tsx:974-976` against `:729-730` (the stills' path, which guards it) and `onResize` at `:1339-1356`.
- **What happens:** a resize sets `placed = false`; when the leaf is laid again `placeLeaf` blurs whatever of the leaf has the focus and calls `focusCard` again. A reader who had tabbed to "Close", or a screen reader in the card, is put back on the dialog and hears its name and its hundred words again; Ctrl and + is a resize too, and its key sets `keyed`, so a mouse reader's card then shows the keyboard's mark.
- **Smallest fix:** as `placeStillLeaf`: focus only where the leaf does not hold the focus already, or only for a new ship (a flag in `opened`).
- **How to verify:** open a card by the keyboard, Tab to "Close", `page.setViewportSize`, read `document.activeElement`.
- **Confidence:** certain by reading.

### M5. A chunk that fails to load leaves the index "open" with nothing on screen and the scroll held

- **Status: mended** before publication (session 83, 1 December 2026, the owner's order; `docs/decisions.md`, "Scene 3 before publication", (2)). Reproduced on `main`'s build first, worse than read here: the build loads the cards' chunk apart from the index's, so a name picked with the cards' chunk failing held the scroll for good. `openIt` and `pick` now catch the failure: nothing open, the caption and the focus back, the scroll let go; the next opening asks again. Checked after by `scripts/dev/index-chunks.mjs` (`docs/research/scene-03/measurements/prepublish-m5m6-before.txt`, `-after.txt`).
- **Where:** `src/scenes/03-fleets/shiplist/controller.ts:111-126` (`openIt`), `:191-196` (`pick`); the callers `void` the promises.
- **What happens:** `openIt` holds the scroll and sets `open` before `await import("./entries")`. If that rejects (offline; a tab kept open across a deploy, the old chunk gone), `open` stays true, no leaf comes, the running head still stands, and the first turn of the wheel is swallowed (it "closes" the index; the scroll goes on 0.4 s later). `pick` has no error path either: were `openById` to reject, the hold would never be let go; today it cannot by the network (the `entries` chunk has brought `cards/card` already), only by a throw.
- **Smallest fix:** `try`/`catch` in `openIt` (`open = false; host.letGo()`), `try`/`finally` in `pick`.
- **How to verify:** `page.route` that aborts the entries chunk, click the word, turn the wheel once.
- **Confidence:** certain by reading; rare.

### M6. The first click's card opens wherever the reader has got to while its chunk loads

- **Status: mended** before publication (session 83, 1 December 2026, the owner's order; `docs/decisions.md`, "Scene 3 before publication", (3)). Reproduced on `main`'s build first (a card opened at screen 16.66, out of the review). The cards' chunk is now asked for in idle time once the scene runs, and a card whose chunk had to be waited for opens only where the reader is still in the review. Checked after by `scripts/dev/index-chunks.mjs`.
- **Where:** `src/scenes/03-fleets/Scene03Fleets.tsx:1302-1312`.
- **What happens:** the first click on a ship awaits `import("./cards/card")` with nothing held. `openLeaf` then runs at whatever screen the scroll has reached and does not ask again whether it is in `CARD_CLICKS`: a click at the review's end followed by a scroll opens a card in the approach. Until the chunk comes the click shows nothing at all.
- **Smallest fix:** ask for the chunk in idle time once the director is made; or check the review's bounds again after the `await`.
- **Confidence:** certain by reading; a slow line only.

### M7. `pass-judge.mjs` counts a number that is not there as a condition met

- **Where:** `scripts/dev/pass-judge.mjs:47-48, 56, 62-75`.
- **What happens:** `x.late > 0`, `x.longTasks > 0`, `s.vanished > 0`, `s.jerks > 0`, `s.sizeJerks > 0` are all false for `undefined` (`s` is `x.ships ?? {}`), `x.frames` is printed and never held above zero, and the gate's worker time is 0 ms, so within its 16, when `x.pass` is absent or drew nothing. A pass JSON with its four ways but without the ships' block, or with no frames, is "every condition met"; a control pass in which no worker drew is "A5's state".
- **Why it matters:** this script is the night chain's judge; stage A's review asked that no measurement can pass having checked nothing.
- **Smallest fix:** `broken` unless, for every way, `frames > 0` and each judged number is finite (and, for the gate, `pass.drawn > 0`).
- **Confidence:** certain by reading; whether `pass-measure.mjs` can ever write such a file was not traced.

### M8. Scripts that still exercise the removed caption opener

- **Where:** `scripts/dev/index-shots.mjs:27, 63` (the default `VARIANTS` is `margin,caption`, and `caption` adds `&index=caption`, which the site no longer reads: the second set of frames is the running head again under the other name); `scripts/dev/captions-fit.mjs:26-32` (a hint for `index=caption`, by `HINT_SAMPLE`, which is gone from `words.ts`); `scripts/dev/contrast.mjs:83` (a comment).
- **Smallest fix:** take the variant out of the three.
- **Confidence:** certain by reading.

### M9. The index's names stand 18.3 px apart at 1280×720: under WCAG 2.2's target size (2.5.8) by one reading

- **Status: mended** before publication by the owner's answer (session 83, 1 December 2026; `docs/decisions.md`, "Scene 3 before publication", (1)): each name's row is at least 24 px (`max(1.27em, 24px)`, so at 1280×720 alone), the four columns kept; at 1280×720 the caption and the date line go while the index is open, its leaf no longer fitting above them.
- **Where:** `src/scenes/03-fleets/shiplist/ShipIndexLeaf.tsx:225-240` (`leading-[1.27]` at `clamp(14px, 2vh, 23px)`).
- **What happens:** each name is a button one line tall, 18.3 px at the owner's viewport, with the next name directly under it; 2.5.8 asks 24 × 24 CSS px or that much spacing. Its "inline" exception covers targets whose size is set by the line-height of non-target text; each row does carry her guns beside her name, so the exception can be argued. At 1920×1080 the rows are 27 px and pass outright.
- **Why it matters:** the brief holds the stage to WCAG 2.2 AA; this is the one criterion the index does not plainly meet, and the four columns in that height are the owner's, so the call is his.
- **Confidence:** suspicion, to verify (the measure is certain; the criterion's reading is not).

### M10. Small work every frame of scene 3 while nothing of the layer shows

- **Where:** `src/scenes/03-fleets/plan/PlanInk.ts:390-403`; `src/scenes/03-fleets/names/ShipNames.ts:430-447`.
- **What happens:** through all of scene 3's own frames `PlanInk.update` sets both names and runs their `HeadLabels.update` (the inks, `shipQuads` over every glyph, two heads), though they show for a screen and a half; outside the review `ShipNames.update` scans 60 values and fills nine arrays again each frame. Tens of microseconds, no allocation.
- **Smallest fix:** a flag each: skip the names' update while `hold`, `shown` and every copy's strength are nothing; return at once from `ShipNames` when it was idle the frame before.
- **Confidence:** certain by reading; not worth a measurement by itself.

---

## Taste

- **T1.** `src/scenes/03-fleets/names/ShipNames.ts:428`: `const window = ShipNames.shown(s)` hides the page's `window` for the whole of `update`. Nothing uses it there today; another name (`beat`) costs nothing. In the same method `lastScreens` is set after the early return (`:463`), so the first frame after an idle stretch shorter than half a screen reckons "the screen 0.4 s ahead" from a stale step; one frame's lateness of the names at most.
- **T2.** Stale comments: `Scene03Fleets.tsx:1299` ("B3's index will come here": it has); `Scene03Fleets.tsx:93` ("not yet measured over this scene's views: stage B's contrast"); `cards/view.ts:4-6` ("B2 part 3 sets the camera in it at once, for the samples; the glide … is part 4's"); `tests/e2e/fleets-index.spec.ts:99` and `scripts/dev/index-check.mjs:128` still look through several `index-word`s for "the opening word that shows", a leftover of the two variants.
- **T3.** Exports nobody imports: `INDEX_SCRIM` (`shiplist/openers.tsx:49`), `KEYED` (`shiplist/keys.ts:153`). Hooks no script or test calls: `planWhy`, `hidePlanInk` (`hooks.ts`).
- **T4.** The marker's scrim (its peak, pads and falls) is written three times: `Scene03Fleets.tsx:81-92`, `shiplist/openers.tsx:36-47`, `shiplist/StillsIndex.tsx:60-71`. One edit of the look needs three.
- **T5.** `Scene03Fleets.tsx:1416-1423`: the cleanup kills the `ground` tween and then calls `release()`, whose `closeLeaf(true)` starts one again when a card is open (0.35 s, from 1 to 1: harmless). `release()` first would be tidy. `layers/FleetsStills.tsx:69` makes a closure a frame in the no-WebGL mode (`images.forEach`).
- **T6.** `src/scenes/02-road/stage.ts:1241-1249`: `__road.clearance(true)` records 18 numbers a reading into a plain array with no cap until it is turned off (the flight's recorder stops at 3,600 frames). A check's hook, reachable only from the console.

---

## Checked and found sound

- **"Every new option is off for scene 2 and the engine's decisions over scene 2 are unchanged to the bit."** Held, by reading:
  - `clearance.ts`: `quadsApart` moved word for word. `apartAtLeast` is true only where `quadsApart` as computed is at least the yield's far edge: the other quad's box holds its corners, products and sums keep their order under rounding, `quadSides` computes each normal and shadow by the very expressions `quadsApart` uses, and a side it skips is a side `quadsApart` skips. At that edge `smooth` gives exactly 1 and the result `1 - weight * 0` is the old one; NaN and infinite corners go to the full test; the old early return on `other[0]` is kept.
  - `HeadLabels.ts`: with no `rise`, `top * 1`, `/ 1` and `scale.set(em, em * 1, em)` are the old values to the bit; the place's sides are a scratch array read within one call.
  - `Scene02Road.tsx`, `stage.ts`, `handoff.ts`: on the chart's path only a hook and two fields of the handoff are added; `FleetsStills` mounts in the stills' mode alone and its images stand at opacity 0 through scene 2's own screens.
  - Scene 3's hand-back: the join's frames are scene 2's own (`near`, `Scene02Road.tsx:446-470`), so on a reader's way back `handBack()` runs on the first of them and gives the fleets' labels `[names]` again (I first read `before()` as clearing `labelsOut` without it; it is never called there).
  - What may still move scenes 1 and 2 is I1 alone.
- **No allocation per frame** in `PlanInk.update`, `ShipNames.update`, the director's `before`, `cardFrame`, `shipAt`, `flyView`, the controller's `frame`, the scene's `tick` and `shipUnder`, and `ShipSprites`' additions (`boxOf`, `extentOf`, `largeWanted`, `gliding`). `cardStand`, `flyLift` and `flySeconds` allocate or loop once a flight, not a frame. With `gliding` false the drawings' layer takes its old branches. The exception is M1, in the page, not in a layer.
- **Leaks:** every listener, ticker callback, timeline, delayed call and observer the scene's effect, the controller, `StillsIndex`, `FleetsStills` and the two leaves make is taken off in its cleanup; `release()` lets the scroll go and puts the cursor back; the director disposes the ink (geometry, material, its labels) and the names (texts, material, batch) where the stage lives on, and the chart disposes every layer where it does not. (A making cut off between its steps leaves layers in a living chart; that shape is stage A's.)
- **The hold, the card, the index:** every way out of a hold lets it go but M5's: Escape, "Close", a click elsewhere, the wheel, the scroll bar, a flight on, a glide cut short, a close at once, the scene leaving its own frames, the chart's context lost into the stills, the stills' own card and index, a second opening during the wait for the wheel. The focus is read before the camera is told (`closeLeaf`), and given back to the running head only once it can take it.
- **The fly-to:** the way back ends in the scroll's view by a copy, not by the curve; a glide cut short takes its time by its own ends; the units of `cardBox`, `cardBoxAhead` and `shipAt` (device px over the pixel ratio, metres by the view's depth) agree.
- **Samples' leftovers in `src/`:** none of `?ink=`, `?names=`, `?card=`, `&leaf=`, `?index=` is read; the address is read only for the measurements' own bounded settings. The leftovers are in scripts (M8) and comments (T2).
- **`public/`:** nine new stills, 484,778 bytes in all, the largest 117,088: within 8 MB and 2.5 MB. No new package.
- **Phones:** `Fallback.tsx` changes by the one line and the lazy list; the list's module graph is `cards/list`, `cards/model`, `cards/texts` and the font, nothing of the chart or the ships' data module.
- **Tests:** the cards' and the index's end-to-end tests and the clearance's unit test hold their counts (60 cards opened, no ship left, over a thousand readings, both branches taken), so none of those read can pass having opened or compared nothing.

---

## Not covered

- **Nothing was run.** No finding was reproduced in a browser; I1's cost and M3's geometry in particular want a measurement.
- **`scripts/`** (some 9,000 new lines): searched for the removed variants and for exits and counts; only `pass-judge.mjs`, `stills-same.mjs` and the heads of `index-shots.mjs`, `captions-fit.mjs` and `contrast.mjs` were read. The scripts added after `bb6c72c` (`b5-night.mjs` and others) not at all.
- **`tests/`:** `fleets-cards.spec.ts` read to its third test, `fleets-index.spec.ts` its helpers, the rest by search (skips, guarded expectations, removed lines against `main`). `tests/unit/` by its assertions only.
- **`cards/texts.ts`** (the prose) and **`cards/list.data.ts`** (generated) were not read against the data module; the unit tests are trusted for that.
- **`ShipSprites.ts`** beyond its diff; `ribbon.ts`, `ground.ts` and troika's own behaviour on a restored context (the new layers have no `restore()`, as scene 2's lettering has none).
- **Other browsers, a real screen reader, a real phone:** as the backlog already says.
- **`docs/`** and the stills' pixels, by the order.
