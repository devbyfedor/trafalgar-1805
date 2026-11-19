# Scene 3: preparing the ships' drawings ahead, an estimate

Session 50 (19 November 2026), A2 part 3, the owner's step 4: how many images scene 3 needs (types, bearings, light by the scene's hours, sizes, levels of detail), how many megabytes and milliseconds, and whether that fits the brief (new files at most 8 MB in all and 2.5 MB each; preparation in slices of at most 4 ms). An estimate and a proposal only: building it is A3's. **Not a frame-budget measurement**: measured on the development machine, in headless Chromium, with other work running; the owner's laptop is the judge in A3.

How it was measured: the bench `src/scenes/03-fleets/look/budget.ts`, run by `scripts/dev/fleet-budget.mjs` (the bench as of `608e2be`, run on the drawings of `25429d8`, the screenshots' build). It draws every distinct look of the roster at the sprite sizes, at 16 bearings, in each fleet's three moments (dawn, about 11.00, 11.40), times each drawing (building its parts, then laying them, each part timed), encodes each sprite and shelf-packs them into 2048 × 2048 atlas pages, which it encodes as WebP (quality 0.85) and PNG. The raw output (4,608 drawings) is local, `.claude/s50/bench-all.json`; the arithmetic below is `.claude/s50/estimate.mjs` (local, both git-ignored), repeated here in words.

## What the scene needs

**Looks: 32.** A look is one drawing in one paint with one set of flags; ships that share a look share its images. 27 among the ships of the line (8 British: the Victory with Nelson's flag, the Royal Sovereign with Collingwood's, the Britannia with Northesk's, the other three-deckers, the 74s, the 64s, the two Sané 74s and the Tonnant in British paint; 19 allied: the drawings in their paints, the three ships with red lids among them) and 5 among the frigates and small craft (the British frigate, schooner and cutter; the French frigate and brig). The Thémis is the French frigate drawn smaller, not a look of her own.

**States: 4 British, 3 allied.** A state is a moment of sail in its light, both of which change through the morning (`docs/history-notes.md`, "How the British fleet looked: sails", "How the French ships looked", "The light on the ships and the views"):
- British: reefed topsails at 6.00 in the held dawn light; all sail with weather studding sails from about 6.45 in the early light; the wind astern about 11.00; the colours at 11.30–11.40.
- Allied: the starboard tack at dawn; the line after the wear (port tack, about 9 to 10); lying to about 11.00 to 11.40.
Between two states the scene crossfades. A fifth British state (a second light key in the long middle of the morning) would add a quarter to the British count.

**Bearings: 16**, every 22.5°, the two nearest crossfaded. Eight would ghost the masts in the crossfade (a ship's masts move far between 45° views); thirty-two would double the count for less than half a step's change.

**Depression: one per stretch of scroll.** The drawings are orthographic, and how far the eye looks down changes how much deck shows. The camera's depression changes slowly along the scroll (low in the hero view and the review, higher over the wear), so each stretch takes the one it needs; it multiplies a precomputed set, but not a streamed one.

**Sizes (levels of detail): 48, 96 and 192 device px** for the main truck's height. The pass is 40–120 CSS px, 60–180 device px at 1.5; the GPU's mipmaps cover the sizes between. Below about 40 CSS px scene 2's glyph carries the ship. The fly-to (about 290 CSS px, 432 device px) is one ship at a time.

**The descent's colour.** In beat 1 the colour comes into the engraving: the dawn state is needed twice at 48 and 96 px, as the engraving alone and coloured, crossfaded.

## What one image costs (measured on the development machine)

| Size (device px) | Drawing, mean / p95 | Building its parts, mean / p95 | Its longest part, p95 / max | Sprite, px | In atlas pages: WebP q 0.85 / PNG |
|---|---|---|---|---|---|
| 48 | 11.2 / 18.6 ms | 5.5 / 10.5 ms | 2.9 / 5.4 ms | 90 × 71 | 1.6 / 4.1 KB |
| 96 | 12.5 / 20.0 ms | 5.2 / 10.0 ms | 4.3 / 6.9 ms | 175 × 137 | 5.0 / 15.3 KB |
| 192 | 17.7 / 31.2 ms | 5.2 / 9.7 ms | 6.0 / 11.4 ms | 346 × 270 | 16.3 / 59.4 KB |
| 432 (the fly-to) | 10.7 / 16.1 ms (a quieter run); the first drawing of a type about 50 ms | 2.5 / 4.2 ms | 2.5 / 3.3 ms | 613 × 567 | — |

- The cost is mostly fixed, not in the pixels: a drawing builds its 3D parts (5 ms) and lays 50–90 of them, whatever its size. On a quieter run the 96 px drawing took 7.5 ms on average. So these numbers are good to about a factor of 1.5 on this machine, and the owner's laptop (Core Ultra 5 125H) is of the same class.
- The atlas pages fill to 0.78–0.88; lossy WebP on these hairlines softens them a little at q 0.85 (PNG is lossless and three to four times larger).
- The upload of a sprite into a GPU texture could not be measured here (headless Chromium draws WebGL in software). Typical figures for `texSubImage2D` from an `ImageBitmap` are 0.1–0.5 ms for a 256 × 256 image on integrated graphics; A3 measures it on the owner's laptop.

## Three ways, against the brief

**A. Everything drawn ahead by a build script into `public/`.** 32 looks × their states × 16 bearings = 1,712 images a size; × 3 sizes, plus 1,024 for the descent = **6,160 images**. As files: **42.6 MB in WebP** (q 0.85), **145 MB in PNG**: five to eighteen times the brief's 8 MB. Even the 96 px set alone is 11.1 MB. On the GPU, all of it resident would take about **1 GB of textures**, far beyond an integrated GPU's share. **Does not fit.**

**B. Everything drawn at load on the main thread, in idle slices.** 83 s of drawing on this machine; at one 4 ms slice a frame (60 fps), **about 6 minutes** before the last image is ready. And the slices do not fit: building one drawing's parts takes 5–10 ms and its longest part up to 11 ms, so the painter would have to be cut much finer to keep each slice under 4 ms. The memory is A's. **Does not fit.**

**C. Drawn at load in workers, by a plan, ahead of the reader (proposed).** The scene's script (A3's movements, A4's camera) says for each stretch of scroll which ships are in view, at what size, from what bearing, in which state. Ships that share a look and a bearing bin share an image. Estimated from that:
- **about 144 images a beat** (32 looks × about 3 bearing bins in view × 1.5 for a second size or a second state at a change), **about 400 more through the wear** (every allied look turns through all 16 bearings), **about 1,270 for the whole scene**;
- at 12.8 ms an image (the mix of sizes), **about 1.8 s of worker time a beat, 0.9 s with two workers**, and about 16 s for the whole scene, spread over its 12 to 15 screens of scroll;
- **about 290 images resident** (the beat in view and the next), **about 38 MB of textures**, the rest evicted by their distance along the scroll;
- **the first beat**, the descent at dawn (about 256 images: two bearings, two sizes, the engraving and the colour), **about 3 s of worker time, drawn while scene 2 is read** (the brief: scene 3's assets load after scene 2 is ready);
- **no new files: 0 MB.**
The main thread's part is to take each finished image (an `ImageBitmap`, transferred, not copied) and put it into an atlas page with `texSubImage2D`, **at most 4 ms a frame**: at 0.1–0.5 ms an image, 8 to 40 images a frame, so a beat's images go up in about 4 to 18 frames. **Fits**: the main thread's slices stay under 4 ms, no file is added, and the memory stays small.

## The proposal

1. **A plan from the scene's script.** For each stretch of scroll: the vessels in view, each one's look, state, bearing bin (from her heading and the camera), size class and the camera's depression. Computed once when scene 3 loads (or at build time, as a small JSON), ordered by scroll position.
2. **Two Web Workers draw ahead of the reader** with `OffscreenCanvas` 2D. The painter (`src/scenes/03-fleets/look/`) is plain canvas code with no DOM, so it runs in a worker unchanged. The workers draw the plan in the order the scroll will need it, from a little behind the reader to a beat ahead, and in either direction.
3. **The main thread uploads in slices of at most 4 ms**, one `texSubImage2D` per image into 2048 × 2048 atlas pages (about four pages for the resident set), and closes each bitmap. Nothing is allocated per frame once a stretch is ready.
4. **A bounded cache** of about 300 images, evicted by distance along the scroll. A scroll faster than the workers falls back, ship by ship, to the next smaller size already drawn, then to scene 2's glyph, never to a hole; the crossfades hide the switch.
5. **The fly-to drawn on demand**, one drawing at the fly-to's size in a worker (about 11–16 ms, the first of a type about 50 ms), started with the click; during the glide of about a second the 192 px image, scaled, stands in, and the full drawing fades in when it arrives.
6. **Optional insurance, if A3 finds the workers late for the very first frames:** the 48 px set built ahead into WebP pages: about 3.5 MB in five pages of about 0.7–1.0 MB each, inside the brief's 8 MB and 2.5 MB a file.
7. **Without workers' `OffscreenCanvas`** (every current desktop browser has it: Chrome and Edge since 69, Firefox since 105, Safari since 16.4), the drawings would have to come from the main thread, which needs the painter cut into parts of under 4 ms (B's numbers say it is not yet); until then such a browser shows scene 2's glyphs. Phones load nothing of the chart, by the brief.
8. **What A3 must measure on the owner's laptop** before building it: the upload's cost per image on Intel Arc; the workers' speed (this machine's numbers × the laptop's factor); the plan's real counts beat by beat; the frame budget with the workers running (the brief's GPU and CPU p95), and no long task over 50 ms.

## Not done here

The plan itself (it needs A3's movements and A4's camera); any worker code; the upload's cost on a real GPU; the depressions by beat; a second light key in the British middle morning (it would add about a quarter to the British images).
