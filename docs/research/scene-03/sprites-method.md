# Scene 3: the way the ships' drawings are prepared, compared on paper

Session 51 (19 November 2026), A3 part 1, the owner's step 3. Before building the workers' proposal (`sprites-estimate.md`, session 50), compare it with a variant where **the light of the hours is computed on the GPU from a few layers** instead of being baked into each image, and **the sizes come from mipmaps**: how many images and megabytes, and does it fit the brief's 8 MB of new files without losing the look. Choose by the numbers.

How it was measured: the bench `src/scenes/03-fleets/look/method.ts`, run by `scripts/dev/fleet-method.mjs` (development only; headless Chromium on this machine, which is the owner's laptop's class). Six looks (the Victory, a French 74 in the double bands, a Spanish 74, the Santísima Trinidad, the British frigate, the cutter), at dawn and about 11.00, from four bearings (45°, 90°, 225°, 300° from the head), 48 views in all, at the painter's sizes of 48, 96 and 192 px for the main truck's height. Raw numbers local (`.claude/s51/method/method.json`); one comparison sheet kept, `docs/screenshots/scene-03/method/mip-vs-drawn-three-decker-dawn-beam.png` (left to right: the painter's 48 px drawing, the 192 px drawing reduced to 48 by mipmaps, the painter's 96 px, the mipmap's 96; enlarged with hard pixels, on the chart's sea).

## What the light does in the drawing

The painter (`look/light.ts`, `gfx.ts`, `hull.ts`, `rig.ts`) does not just brighten and darken: each face's colour is its pigment under the sun, the sky's dome and the sea's bounce, held toward the paper by a wash that depends on its own brightness, its fill withdrawn as it turns from the sun; canvas seen from the shade glows with the sun coming through it, and the hour's warmth lies on canvas that faces the sun. **The graver's hatching is drawn only where a face turns from the sun, denser as it turns further, crossed where it turns furthest; a figure's contour is heavier on its shaded side.** And the line weight follows the size (`gfx.ts`, `pen`: an engraver cuts finer on a smaller plate), with details that change by size (the chequer from about 70 CSS px, streaks and a faint grey line along the wales below it, the figurehead toned as a mass below 8 px).

So "light on the GPU from layers" means a G-buffer of each image: the colour without light (albedo), the surface's facing (two normal channels), the ink, and the hatching drawn everywhere as masks for the shader to show where the light turns away. The fills could be recomputed exactly per pixel from the normal; the hatching could not: pre-drawn strokes can only be faded or cut by a threshold, not respaced or crossed as the painter does. The approved engraving would become a shader's approximation of it.

## The counts

The scene's need is session 50's (`sprites-estimate.md`): 32 looks (a drawing in one paint with one set of flags), 4 British and 3 allied states, 16 bearings. **The states differ in their sails, not only their light** (reefed topsails at dawn; all sail with studding sails; before the wind about 11.00 with the colours at 11.40; the allied starboard tack, the line after the wear on the port tack, lying to): computing the light on the GPU does not remove them. What it removes is the sizes (one drawing at 192 px, the smaller sizes as mipmaps), the descent's second image (the engraving alone, now a blend on the GPU) and any extra light key.

- **The GPU variant as files:** 32 looks × their states × 16 bearings = **1,712 image sets**, each of 4 layers (albedo, ink, two normal channels). With the paint as a palette on the GPU (one drawing for a type and its flags, its colours looked up), 22 drawings and **1,232 sets**.
- **The workers' proposal:** no files; about **1,270 images drawn over the whole scene**, about 144 a beat and 400 more through the wear, **about 290 resident** (session 50's plan-based estimate, to be confirmed by the plan in step 4).

## The megabytes

Measured on the 48 views at 192 px (sprites of about 389 × 281 px), the stand-ins for the layers: the albedo drawn under a flat, even light; the ink, the engraving alone; each normal channel, the drawing lit by one light along an axis with no fill.

- **One set of four layers: 76 KB in lossy WebP** (q 0.85; albedo 20.4, ink 20.8, normals 17.7 and 17.4 KB), **248 KB lossless WebP, 298 KB PNG.** The finished drawing alone, for comparison: 19.8 KB, 63 KB and 76 KB.
- **The GPU variant's files: 128 MB in lossy WebP for the 1,712 sets, 92 MB with the palette (1,232 sets); 414 and 298 MB lossless.** The brief allows 8 MB in all: **12 to 16 times over** in the lossy encoding, and lossy WebP on normals and hairline masks blurs exactly what the light and the graver need. 8 MB holds 107 lossy sets, 6 % of the need (or about 380 at a 96 px base, 22–31 %, which the pass would then enlarge to 180 device px: soft).
- **Its video memory if streamed instead:** 0.42 MB a layer at 192 px, the four packed into two RGBA textures, a third more for their mipmaps: **1.1 MB a set**; with about 200 sets resident (no sizes to keep, so fewer than the proposal's 290), **about 220 MB**, against **about 38 MB** for the proposal's 290 images. On an integrated GPU sharing the laptop's memory, six times more.
- **The workers' proposal: 0 MB of files**, about 38 MB of textures.

## What mipmaps lose

The painter's own small drawing against its 192 px drawing reduced as a GPU's mipmaps would at best (a box filter on premultiplied linear light), both laid on the chart's sea, over every pixel either covers:
- **96 px from 192: a mean colour difference of ΔE 4.4** (max 5.3; about 2.3 is just noticeable side by side), **22 % of the dark ink gone** (its share of the covered pixels 0.147 against 0.188).
- **48 px from 192: ΔE 7.8** (max 10.6), **47 % of the dark ink gone** (0.106 against 0.202); the contrast lower (the lightness's spread 16.8 against 18.4).
- By eye (the sheet): the painter's 48 px drawing keeps the yards, the wales and the stays dark and firm; the mipmap's yards fade to almost nothing, the rigging to a haze, and the chequer of the tiers to a busy dotted grey. It reads as a shrunken picture, not as an engraving at that size. The pass's ships are 40–120 CSS px (60–180 device px), so most of the scene would be seen at the sizes that lose the most.

## The choice: the workers' proposal, with what the GPU does well

**Chosen: the images drawn in workers by a plan, each in its hour's light and at its own size, as session 50 proposed** (`sprites-estimate.md`). By the numbers: the GPU variant does not fit the 8 MB of files (92–128 MB, 12–16 times over), would cost about six times the video memory if streamed instead, loses half the dark ink at 48 px and a fifth at 96 px through its mipmaps, and would turn the approved hatching into a shader's approximation. Its one gain, a light that changes without steps, the proposal gets by crossfading two images of the same sails in two lights, which cannot ghost (the geometry is the same).

What is taken from the GPU variant where it is free:
- **The crossfades on the GPU:** between two light keys of one state, between the engraving alone and the coloured image in the descent, between two bearings, and between two sizes.
- **The painter's sizes as hand-made mip levels:** each ship samples the two drawn sizes around her size on screen and blends them by the octave, so her size changes without a step and each level is the painter's own drawing, never a filtered one. Within an octave the GPU's bilinear filter does the rest (the drawn size is never more than twice the size shown).

## Built and measured (steps 4 and 5)

Built on the chart in the lab `/lab/fleet-pass/` and measured on a quiet machine (`decisions.md`, "The drawings on the chart: built and measured"; the records in `measurements/`). Against session 50's estimate and this note's choice: **32 bearings, not 16**, for the plan's mix, and **one drawing at her own bearing** for every drawn ship seen steadily (two drawings 22.5° apart showed two ships at 100 px); the drawings travel to the page as **premultiplied pixels, not ImageBitmaps** (16 ms an upload against 0.04 ms); the atlas is **96 MB, written once at load** (117 ms of idle slices), and costs the GPU process about 192 MB once written whole. The chart's frame stays at GPU p95 2.1–2.6 ms and CPU p95 1.0–1.6 ms with the drawings ready and while they are prepared; a reader's scroll at 300 and 795 px/s has no late frame; a frame's drawings are ready from nothing in 0.25–0.36 s; the fly-to's large drawing is ready about 60 ms into its glide of a second.
