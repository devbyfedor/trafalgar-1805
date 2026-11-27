# Ship forms for scene 3: the French 74, the Victory in three dimensions, a British 74

Scene 3 research, session 48 (19 November 2026). Status: final for A2 part 1, independently checked in `ship-forms.check.md`; lines changed by that check are marked "(corrected by the check)". About 45 minutes of work. What was not found in that time is written as not found.

Purpose: the numbers and shapes that a 3D armature needs beyond the 2D starboard profiles in `src/components/ship/specs/victory-1805.ts`. That means breadths, plan shape, tumblehome, the stern and bow faces, the deck seen from above, and a real French 74 (the project's `french-74` is a scaled Victory). What `docs/research/victory-hull.md` and `docs/research/victory-rig.md` already hold is not repeated here; this note points to their sections.

Units: 1 pied du roi = 0.3248 m (12 pouces). 1 English foot = 0.3048 m. L = length on the gun deck unless said otherwise. Confidence: high, medium, low, as in the other notes.

Measurements marked **(measured)** are mine, taken from the museum's web images of plans and models. The images are Crown copyright or museum property. They stay outside the repository; only the numbers are here. Each measurement says its method and its error.

## For the drawing

French 74 (Sané's Téméraire class), the type for eleven of the fourteen French 74s; nine of the eleven were of the standard design, the Pluton of the smaller "petit modèle" (about 54.9 × 14.3 m) and the Algésiras of a variant 0.65 m shorter (A1) (corrected by the check):

1. **Length on the deck 55.9 m** (172 pieds; 183 ft 4 in English). Waterline 55.05 m. That is 98.5% of Victory's 56.7 m gun deck. The code's `french-74` at scale 0.93 (52.7 m) is too short: use about **0.985 of Victory's length**. High (A2).
2. **Breadth: 14.45 m moulded, 14.9 m extreme** (44 pieds 6 pouces moulded). That is 0.94 of Victory's 15.8 m extreme. High (A2).
3. **Draught 6.7 m mean, 7.1 m at most.** Not 7.26 m: that figure is a wrong conversion (22 pieds is 7.15 m) of the 22 pieds that the French Wikipedia gives as the depth in hold (creux) and in the same sentence calls the draught. Medium (A2, ruling R1) (corrected by the check).
4. **Midship section (tumblehome), (measured):** the greatest breadth lies from about 1 m above the load waterline to about 0.5 m below it. Above that the side falls in steadily. Half-breadth as a fraction of the greatest half-breadth: 0.99 at +1.4 m; 0.94 at +2.45 m; 0.86 at +3.45 m; 0.80 at +4.35 m; **0.78 at the waist rail, about +5.2 m**. Below the waterline: 0.96 at −1.7 m, 0.84 at −3.5 m, 0.71 at −4.8 m, 0.60 at −5.5 m, the bottom of the hull at the keel rabbet at about −6.05 m, the keel's bottom at about −6.7 m. So the breadth at the rail is about **11.2 m**, and each side falls in about **1.6 m** over about 5.2 m of height. Heights ±0.2 m. Medium-low (A6) (corrected by the check: the heights were measured from the rabbet, not the keel's bottom; all moved up about 0.7 m).
5. **Plan shape at the greatest breadth (measured)**, half-breadth as a fraction of the greatest, at stations from the transom (0) to the stem (1): 0.65 at 0; 0.80 at 0.10; 0.87 at 0.17; 0.93 at 0.24; 0.98 at 0.38; **1.00 from 0.45 to 0.75**; 0.95 at 0.83; 0.87 at 0.87; 0.72 at 0.92; 0.58 at 0.94; 0.37 at 0.96; 0 at 1.0. The greatest breadth lies forward of amidships. The bow holds its breadth far forward and then rounds off fast: a full, bluff bow. Medium-low (A7).
6. **Stern, (measured):** a closed, flat stern with **two tiers of windows**, about 8 to 9 lights a tier, and a carved band between the tiers. The taffrail is an arch with carved trophies. The ship's name is on a carved band below the lower tier. Two stern chase ports are in the counter, either side of the rudder head. Width about 0.71 of the moulded breadth at the lower tier (about 10.3 m), about 0.68 at the counter, and 0.56 to 0.62 at the taffrail's shoulders (corrected by the check). Height from the bottom of the counter to the top of the taffrail about 7.4 m. Quarter galleries: **two tiers**, 3 lights a tier in the side view. Medium for the form; low for the widths (A9, ruling R3).
7. **Ports:** lower deck **15 a side** (14 guns, 36-pdrs); upper deck **15 a side** (15 guns, 18-pdrs). The contemporary model shows lids on the lower ports and plain open squares on the upper ports. Quarterdeck and forecastle: about 4 openings a side each (8-pdrs and carronades). High for the guns; medium for the port counts; low for the lids and the quarterdeck and forecastle ports (A4, ruling R2).
8. **Decks from above (contemporary model, 1789):** a short poop (dunette) over the after quarter of the ship, about 0.25 L. A quarterdeck from the stern to about 0.53 L from the stern. An open waist from about 0.53 to 0.76 L, crossed along each side by a narrow gangway with a light rail. A forecastle over the forward quarter, about 0.24 L, ending in a bulkhead above the head. Medium-low (A8).
9. **Head:** three curved headrails on each side sweep up to a full-length figurehead. The forecastle ends in a bulkhead with doors above the head platform. The catheads are at the forward end of the forecastle. The hawse holes are low on the bow. Medium (A10).
10. **Channels above the upper-deck ports**, at the level of the gangways and the quarterdeck rail, as on the Victory after 1803. The model and the 1810 British plan agree. Medium (A11).
11. **Mast positions (measured, low):** fore about 0.12 L from the fore end of the gun deck, main about 0.44 L from the after end, mizzen about 0.18 L from the after end. That is close to the British rule already used for the Victory, except the mizzen, which stands about 0.03 L further forward. **Mast and yard lengths: not found as usable figures** (A12): Roberts gives three mast figures with diameters and a sail area, but does not say what the lengths measure (corrected by the check). Until found, scale the Victory's two-deck rig by breadth (0.94) and mark it as a licence.

Victory, beyond `victory-hull.md`:

12. **Breadth at the upper deck (the third deck), outside, about 11.9 m (measured)**: 0.75 of the 15.8 m extreme breadth. Medium-low (B1).
13. **Plan of the upper deck (measured)**, half-breadth as a fraction of the deck's greatest, from the transom (0) to the beakhead bulkhead (1): 0.73 at 0; 0.84 at 0.09; 0.89 at 0.15; 0.93 at 0.20; 0.96 at 0.25; 0.98 at 0.33; **1.00 from 0.42 to 0.76**; 0.97 at 0.87; 0.94 at 0.91; 0.89 at 0.95; 0.79 at 0.98; **0.69 at the beakhead bulkhead** (about 8.2 m across, catheads at its ends). The transom at upper-deck level is about 8.7 m across. Medium-low (B2).
14. The top of the side, from the 1759 body plan: about 0.7 of the greatest breadth. Low (B3).

British 74 for comparison: the Arrogant class (the Bellerophon) is 168 ft on the gun deck and 46 ft 10½ in broad (51.2 × 14.3 m). The Mars class is 176 ft and 49 ft (53.6 × 14.9 m). Tumblehome not measured (C1).

## Findings

### A. The French 74 of 1805 (Sané's design)

**A1. Eleven of the fourteen French 74s at Trafalgar were of Sané's Téméraire class; three were not.**
Sané's class (designed 1782), with yard and launch: Scipion (Lorient, 1801), Duguay-Trouin (Rochefort, 1800), Mont-Blanc (ex-Pyrrhus, Rochefort, 1791), Héros (Rochefort, 1801), Redoutable (ex-Suffren, Brest, 1791), Fougueux (Lorient, 1785), Pluton (Toulon, 1805), Algésiras (Lorient, 1804), Aigle (Rochefort, 1800), Argonaute (Lorient, 1798), Achille (Rochefort, 1804) [wp-temeraire; navypedia-temeraire]. Navypedia's list leaves out Pluton and Algésiras; the English Wikipedia class list includes them, citing Winfield & Roberts as its general source. The Duguay-Trouin was begun in 1794 to a plan by Rolland and finished to Sané's [wp-duguay]. The French Wikipedia also lists the class's later sub-groups. One of them, the Borée group of 1803, was slightly smaller: 169 pieds by 44 [wp-fr-temeraire], that is 54.9 × 14.3 m (the page's own 53.5 m and 14.50 m are wrong conversions). **The Pluton of Trafalgar was in it** (corrected by the check): the English page names Pluton and Borée (Toulon, launched 1805) as the prototypes of this "petit modèle", 180 ft 1 in on the deck and 46 ft 11 in moulded, with 9 in less depth [wp-temeraire], and the French page names Cosmao-Kerjulien's Pluton in the group [wp-fr-temeraire]. The English page also places the **Algésiras** in a short variant begun at Lorient in 1801, 65 cm shorter than the standard design [wp-temeraire] (corrected by the check). Both differences are too small to show at the scene's sizes.
Not Sané's:
- **Intrépide**: built at Ferrol for Spain as the Intrépido by Romero Landa, launched 1790, transferred to France in 1801 [wp-intrepide, citing Roche vol. 1 p. 258]. Her class is given as "San Ildefonso" without a source; her dimensions were not found.
- **Swiftsure**: ex-HMS, Elizabeth class, launched at Deptford in 1787, taken in 1801; 168 ft 6 in on the gun deck, 46 ft broad [wp-swiftsure].
- **Berwick**: ex-HMS, Elizabeth class (Slade), launched at Portsmouth in 1775, taken in 1795; 168 ft 6 in, 47 ft broad [wp-berwick]. (The page's depth in hold, 12 ft 10 in, is clearly an error.)

What shows at sea: both ex-British ships are about 15 ft (4.5 m) shorter than a Sané 74, with British head and stern work. Their look in French hands in 1805 was not found. For the Intrépide, nothing visible was found.
Confidence: high for the class membership (several lists agree); medium for the outsiders' details (Wikipedia only).

**A2. Principal dimensions of the Téméraire class.**
- Roberts, co-author of Winfield & Roberts, gives the type in English measure [roberts-marvap]. His page is for the ships of the type launched in 1818–31, and says that earlier ships modelled on Sané's ship of 1782 were already afloat; using its figures for the 1805 ships is an inference, supported by the French measure and the Implacable's below (corrected by the check):
  - length 180 ft 7 in on the waterline and 183 ft 4 in on the deck (55.05 and 55.87 m);
  - breadth 47 ft 5 in moulded and 48 ft 9 in extreme (14.45 and 14.87 m);
  - draught 22 ft 1 in mean and 23 ft 3 in at most (6.73 and 7.08 m);
  - depth 20 ft 11 in (6.38 m).
- In French measure: 172 pieds long, 44 pieds 6 pouces broad, 22 pieds deep (creux) [wp-fr-temeraire, which marks the figures "réf. souhaitée"; llinares, a thesis table, found in search results and not read in full]. 172 pieds is 55.87 m, and 44 pieds 6 pouces is 14.45 m: these match Roberts's deck length and moulded breadth exactly.
- The British measured the captured Duguay-Trouin (HMS Implacable): 181 ft 6 in on the gun deck, 48 ft 11 in broad, 20 ft 7 in depth in hold [wp-duguay, citing Winfield 2008]. The 1810 Plymouth draught carries the same figures in its title box. At the image's resolution I read 181 6 and 48 11 for the extreme breadth; the moulded breadth and the depth are not legible [rmg-zaz1180].
- The English Wikipedia's infobox gives 14.90 m beam and 7.26 m draught [wp-temeraire]. 14.90 m is the extreme breadth. 7.26 m is not the draught, and not even 22 pieds, which is 7.15 m: see R1 (corrected by the check). Navypedia gives the class 55.9 m, 14.5 m and a "draught" of 7.15 m, the 22 pieds converted correctly [navypedia-temeraire] (added by the check).
Confidence: high for length and breadth (three independent statements agree); medium for the draught (one source).

**A3. Compared with the Victory.** The Sané 74 is 55.9 m on the deck against the Victory's 56.7 m (0.985). Its extreme breadth is 14.9 m against 15.8 m (0.94). It has two gun decks against three. So in side view it is about as long as the Victory but much lower. From ahead or astern it is a little narrower. This is arithmetic on A2 and `victory-hull.md` §1.
Confidence: high.

**A4. Guns and ports.**
- Guns: 28 × 36-pdr on the lower deck (14 a side), 30 × 18-pdr on the upper deck (15 a side), 16 × 8-pdr on the quarterdeck and forecastle, later with 36-pdr carronades [wp-temeraire; navypedia-temeraire; wp-fr-temeraire].
- **Ports, my count on the Éole model** (1789, a Téméraire-class ship; port broadside photograph) [rmg-slr0556]: lower deck 15 lidded ports; upper deck 15 or 16 open squares (±1: the foremost and aftmost are hard to separate from the head and gallery work). So the lower deck has one more port than guns a side.
- **My count on the 1810 British draught of the Implacable** [rmg-zaz1180]: 15 lower and 15 upper ports a side. This draught shows the ship as fitted by the British, who armed her lower deck with 30 guns (15 a side) [wp-duguay]. So it confirms the 15 ports but not the French use of them.
- Port lids: the model shows lids on every lower port and none on the upper ports. Whether the real ships had lids on the upper deck was not found. Draw the upper ports as open squares with dark interiors, and mark it as low.
- Quarterdeck and forecastle: the draught shows about 4 openings a side on each; the model about 3 to 5 on the quarterdeck. Low.
Confidence: high for guns; medium for ports (model and plan agree on 15 + 15); low for lids.

**A5. Port sill heights, sheer, freeboard.** Not found as numbers, with one lead: Roberts gives "the height of the lower battery" as 5 ft 10 in (1.78 m) without defining it; in French usage this is usually the lower ports' sills above the load waterline amidships, which is the checker's reading, not verified [roberts-marvap] (corrected by the check). Only one height was measured: the top of the side in the waist is about 5.2 m above the load waterline (A6) (corrected by the check). In the model's broadside (A4) the sheer is gentle and the lower ports sit close above the main wale.

**A6. The midship section and the tumblehome (measured).**
Method: the body plan on the 1810 Implacable draught [rmg-zaz1180], at 1:48, measured on the museum's 1280-pixel image by scanning rows of pixels. The largest section is the same in the fore and after halves of the body plan, so it is the midship section. I set the scale from its greatest breadth, taken as the moulded breadth of 14.45 m. That gives 15.6 pixels to the metre, which agrees with the sheet size (1708 mm wide at 1:48) to within 1%. The highest green waterline lies 6.75 m above the bottom of the keel. That is the documented mean draught, so I take it as the load waterline. Error about ±0.07 m a pixel, ±0.15 m overall.

Corrected by the check: the 6.75 m above was measured to the bottom of the section's outline, where the planking meets the keel (the rabbet), from the after-body half's highest green line. The keel is drawn below the outline and reaches about 0.65 m lower. Measured from the keel's bottom, the fore-body half's highest line lies about 6.8 m up, and in the sheer elevation the highest waterline amidships (at the lower edge of the main wale) lies about 6.7 m up; both agree with the mean draught. So the load waterline lies about 0.7 m lower on the section than first measured, and every height below is about 0.7 m higher than first given. The fractions do not change. Error about ±0.2 m.

Midship half-breadths, in metres, by height above (+) or below (−) the load waterline, with the fraction of the greatest half-breadth (7.22 m) (heights corrected by the check):

- +5.25 (top of the side in the waist): 5.62, 0.78
- +4.35: 5.81, 0.80
- +3.45: 6.20, 0.86
- +2.45: 6.78, 0.94
- +1.40: 7.16, 0.99
- about +1.0 to −0.5: 7.22, 1.00
- −1.7: 6.94, 0.96
- −3.5: 6.07, 0.84
- −4.8: 5.14, 0.71
- −5.5: 4.30, 0.60
- −5.8: 3.0, 0.42
- about −6.05: the keel rabbet; about −6.7: the keel's bottom

The section is full and flat-floored, with a hard bilge. The side falls in about 1.6 m over the 5.2 m from the waterline to the rail, more steeply toward the top (corrected by the check). The draught is British (1810), but it records the hull the French built; the British fitting did not change the frames. The upper works above the waist rail may have been altered.
Confidence: medium-low (one low-resolution plan; my own measurement).

**A7. The plan shape at the greatest breadth (measured).**
Method: the half-breadth plan on the same draught [rmg-zaz1180]. Its outermost line runs from the transom to the stem; I take it as the line of greatest breadth. I measured it against the centreline every 20 pixels (1.3 m), and give the fractions of its greatest half-breadth. Stations run from the line's after end at the transom (0) to the stem (1); the line is about 54.8 m long. The table is in "For the drawing", item 5.
A scale check failed by 3%: this line's greatest breadth comes to 14.0 m against the body plan's 14.45 m. So use the fractions, not the metres.
Shape: the breadth stays within 5% of its greatest from 0.38 to 0.83, with the greatest between 0.45 and 0.75, forward of amidships. Forward of 0.87 the bow rounds off fast. Aft, the run narrows more gradually to the transom, which is 0.65 of the greatest breadth at this height.
Confidence: medium-low.

**A8. The decks seen from above.**
From the Éole model's three-quarter photographs [rmg-slr0556], read by me as fractions of the length between the stem head and the taffrail on the broadside photograph (±0.03):
- a short poop (dunette), from the taffrail to about 0.25 L, with an open rail and a skylight;
- the quarterdeck, from the stern to about 0.53 L from the stern, ending in a breast-rail; a ladder leads down to the waist;
- the waist, open from about 0.53 to 0.76 L, showing the upper deck below, with the main hatch, ladders and two capstans or pumps;
- gangways along each side, narrow, with stanchions and a rope rail, linking the quarterdeck to the forecastle;
- the forecastle, from about 0.76 L to the bow, with the belfry and the galley chimneys, ending in a bulkhead with a rail on top;
- on the upper deck, a large grating and two pump or capstan drums amidships.
The model shows no boats. A prisoner-of-war model of a French 74 of about 1800 at Greenwich has two longboats amidships [rmg-pow1800], over the waist, where the Victory's sit too (`victory-hull.md` §4.6). No hammock nettings are fitted on the model; their 1805 French form was not found.
Confidence: medium-low (a model, but contemporary and of the class).

**A9. The stern.**
- The Éole model (1789) [rmg-slr0556, stern photograph]:
  - a closed, flat stern with two tiers of windows, nine lights in each;
  - the lower tier is divided by carved standing figures (terms);
  - the upper tier sits under a broad arched taffrail carved with trophies;
  - a carved band below the lower tier carries the name, ÉOLE;
  - below it, the counter is plain and dark, with two lidded stern ports either side of the rudder head;
  - no open balcony.
  The stern is wide and its sides curve in toward the top: a horseshoe outline.
- The Implacable draught (1810) [rmg-zaz1180] shows the stern board of the Duguay-Trouin (1800):
  - two tiers of eight windows;
  - a balustraded band between the tiers;
  - an arched taffrail with a carved head and garlands;
  - a plain counter with the rudder head.
  In the side view, the quarter gallery has two tiers of three lights, with the balustraded band between them and a carved drop below.
- My measurements of that stern board, with the body-plan scale (A6):
  - width about 10.3 m at the lower tier;
  - about 9.9 m at the counter's lower edge;
  - about 8.1 to 8.9 m at the taffrail's shoulders;
  - 7.4 m high from the counter's lower edge to the top of the taffrail.

  As fractions of the 14.45 m moulded breadth, that is 0.71, 0.68 and 0.56 to 0.62 (corrected by the check). The stern board on the sheet is drawn above its true height, so only its own dimensions are usable.
- The original carved stern of the Duguay-Trouin survives at Greenwich: 56 pieces, dated about 1800, reassembled on a replica transom in 1996–99 [rmg-zba0552]. Its catalogue entry identifies the pieces as the ship's stern decoration, sent to the museum in 1947 with the figurehead, but does not describe the carving, and no photograph was examined (corrected by the check).
- General rule (from `look-french.md` C31): after 1782 decoration was cut back to friezes at the stern and a small carving at the bow. The Éole's stern is richer than that, but it dates from 1789, before the Revolution's further cuts.
Confidence: medium for two tiers and a closed stern (model and plan agree); low for the widths.

**A10. The head.**
- The Éole model [rmg-slr0556, bow photographs]:
  - the forecastle ends in a bulkhead with doors and windows, with a rail above;
  - forward of it, the head platform with gratings;
  - three curved headrails on each side, rising to a full-length carved figure on the knee of the head;
  - catheads at the forecastle's forward corners;
  - two hawse holes a side, low on the bow, below the headrails.
- The Implacable draught [rmg-zaz1180] draws the head only faintly: the cathead, the hawse holes and a separate sketch of a bust figurehead.
- The figurehead's size was not found. On the model the figure reaches from about the upper-deck port line to the forecastle rail.
Confidence: medium (one contemporary model, consistent with the plan).

**A11. Channels.**
On the Éole model and on the Implacable draught, the fore and main channels sit above the upper-deck ports, at the level of the gangway and the quarterdeck rail. On the draught the chain plates run down across the upper-deck strake, between the ports. The mizzen channel sits higher still, along the quarterdeck side. [rmg-slr0556; rmg-zaz1180]
Confidence: medium.

**A12. Masting.**
Not found. No French table of mast and yard lengths for a 74 of the 1780s–1800s was reached in the time:
- Romme, *L'Art de la mâture*, was not consulted;
- the 1780s–1800s règlements were not consulted;
- Boudriot's tables are known to exist but were not seen;
- the Llinares thesis marks which ships have documented masting, but its masting figures were not read.

The 1810 British draught carries a "Dimensions of Masts and Yards" table, but it is illegible at the web image's resolution, and it would be the British re-rig anyway.
- **Mast positions (measured, low)**, from the mast stumps on the draught, as fractions of the gun-deck length:
  - fore about 0.12 L from the fore end;
  - main about 0.44 L from the after end;
  - mizzen about 0.18 L from the after end.

  The ends of the gun deck were placed by eye (±0.6 m). The British rule used for the Victory puts them at 0.11, 0.44 and 0.15 (`victory-rig.md` §1.4).
- **French against British masting:** not found as a sourced statement. The French Wikipedia gives the class a total sail area of 2,485 m², without a source [wp-fr-temeraire].
- **Roberts's mast figures** (corrected by the check): for the ships of the type launched in 1818–31, Roberts gives main 60 ft 4 in by 3 ft 1 in, fore 55 ft 3 in by 2 ft 11 in, mizzen 53 ft 9 in by 1 ft 11 in, and a sail area of 2,893 square yards (about 2,420 m²) [roberts-marvap]. He does not say what the lengths measure; 18.4 m is far too short for a whole lower mast of a 74. A lead, not usable for the drawing until its meaning is found.

### B. The Victory in 1805: what the 3D drawing needs

`victory-hull.md` already gives the extreme breadth (§1, 51 ft 10 in, 15.8 m). It also gives the side heights and the drifts (§1.1), the closed stern of 1803 with three tiers and about 10, 9 and 9 lights (§4.4), the beakhead bulkhead with three headrails (§4.1), the gangways, skids and boats over the waist (§4.5, §4.6) and the hammock nettings (§4.5). That is not repeated here.

**B1. The breadth at the upper deck (measured).**
Method: the upper-deck plan ZAZ0126 [rmg-zaz0126], about 1788, before the 1800–03 repair, at 1:48. The museum's 1280-pixel image covers the whole 1373 mm sheet (the aspect ratios agree), which gives 19.4 pixels to the metre. I scanned the outline column by column. Its greatest width is 231 pixels, about 11.9 m. A check on length: from the transom at this deck to the beakhead bulkhead is 1100 pixels, 56.6 m; from the taffrail to the bulkhead the side elevation gives about 59 m (`victory-hull.md` §1.3). The two agree, because the transom at upper-deck level lies a little forward of the taffrail.
So the upper deck, the third deck at about 5.3 m above the waterline, is about 0.75 of the extreme breadth. The plan predates the 1800–03 repair; that the repair left the hull's form at this deck unchanged is an assumption, not verified.
Confidence: medium-low (one plan; the outline is taken as the outside of the side).

**B2. The plan of the upper deck (measured).** Same plan, same method. Half-breadths as fractions of the deck's greatest, from the transom (0) to the beakhead bulkhead (1), are in "For the drawing", item 13. The quarter galleries project beyond the transom corners. Forward, the deck ends at the flat beakhead bulkhead, with the catheads at its ends. The bulkhead is about 8.2 m across, 0.69 of the deck's greatest breadth. Forward of it, the outline of the bow below rounds to the stem about 0.04 L further on. The transom at this deck is about 8.7 m across.
Confidence: medium-low.

**B3. The top of the side (rough).** The 1759 design draught ZAZ0128 [rmg-zaz0128] has a body plan, but the sheet is badly damaged and the lines are faint. Only the forward half of the midship section can be followed. Measured from the sheet size (1905 mm at 1:48), its greatest half-breadth is about 7.7 m, which fits the moulded breadth. The top of the side at the quarterdeck is about 0.7 of that.
Confidence: low.

**B4. Not found for the Victory:**
- the breadth at the quarterdeck and poop rails as measured numbers;
- the stern's width at the counter and the taffrail;
- the positions of the wheel and the capstans on the deck plans: the image is too small to identify them;
- the plan shape of the bow below the upper deck.

### C. A British 74 for comparison

**C1.** Two British 74s at Trafalgar give the range. The Bellerophon (Arrogant class, 1786) measured 168 ft on the gun deck, 46 ft 10½ in broad and 19 ft 9 in depth in hold (51.2 × 14.3 × 6.0 m) [wp-bellerophon, citing Winfield, *British Warships in the Age of Sail 1714–1792*, p. 51] (corrected by the check). The later Mars class (the Mars, 1794) measured 176 ft by 49 ft by 20 ft (53.6 × 14.9 × 6.1 m) [wp-mars, citing Lavery vol. 1 p. 184]. So a Sané 74 was about 15 ft longer than an Arrogant and 7 ft longer than a Mars, and about as broad as a Mars. Tumblehome and plan shape were not measured in the time. The same method as A6, A7 and B1 applies: the Greenwich collection holds body plans and deck plans of these classes, as it does for the Victory and the Implacable. Until they are measured, the French fractions (rail at about 0.78 of the greatest breadth) can stand in for the hull, marked as a licence. The British 74's head and stern were not researched here.
Confidence: medium for the dimensions; tumblehome not found.

## Not found

- French mast and yard lengths and the French proportion rules (A12). Romme, Vial du Clairbois and the règlements were not consulted. Roberts's three mast figures need their definition (A12) (corrected by the check).
- Port sill heights above the waterline, sheer rises and freeboard of the Sané 74 as numbers (A5), apart from Roberts's undefined "height of the lower battery", 5 ft 10 in (corrected by the check).
- Whether the upper-deck ports of the French 74s had lids in 1805 (A4).
- The figurehead's size (A10). The French form of the hammock nettings (A8).
- Intrépide's dimensions and form (A1). How Swiftsure and Berwick looked in French hands (A1).
- Boudriot (*The Seventy-Four Gun Ship*) and Winfield & Roberts (*French Warships in the Age of Sail 1786–1861*): no pages seen. Their facts here come second-hand, through Roberts's own site and Wikipedia.
- Steel's *Elements and Practice of Naval Architecture* (1805) dimension tables: not consulted.
- Ozanne's engravings: not examined.
- The Victory's breadths at the quarterdeck and poop rails, her stern widths, and the positions of her wheel and capstans (B4).
- A British 74's tumblehome (C1).
- A photograph or description of the Duguay-Trouin's surviving stern carvings (A9).
- A source that compares French and British masting.

## Sources

- **roberts-marvap**: Stephen S. Roberts, "Sail ships of the line (4th class, 74 guns)", shipscribe.com (2004–2015). Gives the type's dimensions in English measure, for the ships launched in 1818–31, with three mast figures, a sail area and the height of the lower battery (corrected by the check). <https://shipscribe.com/marvap/114a.html>
- **wp-temeraire**: English Wikipedia, "Téméraire-class ship of the line" (a pointer; cites Winfield & Roberts 2015 p. 87 and Roche). <https://en.wikipedia.org/wiki/T%C3%A9m%C3%A9raire-class_ship_of_the_line>
- **wp-fr-temeraire**: French Wikipedia, "Classe Téméraire" (a pointer; its hull dimensions carry "réf. souhaitée"). <https://fr.wikipedia.org/wiki/Classe_T%C3%A9m%C3%A9raire>
- **navypedia-temeraire**: Navypedia, Téméraire class, ship list; class length 55.9 m, breadth 14.5 m, "draught" 7.15 m. <https://navypedia.org/ships/france/fr_bb_temeraire.htm>
- **navypedia-implacable** (added by the check): Navypedia, the British Implacable class (the captured Implacable, Mont Blanc, Scipion and others); its "draught" of 6.27 m for the Implacable equals her British depth in hold. <https://www.navypedia.org/ships/uk/brit_bb_implacable.html>
- **llinares**: Sylviane Llinares, *Marine, propulsion et technique* (thesis, 1994), vol. 2, tables (seen through search results only). <https://halshs.archives-ouvertes.fr/halshs-00699191v1/file/Volume%202%20Marine%20Propulsion%20et%20technique%20Th%C3%A8se%20Sylviane%20Llinares%20publi%C3%A9e%201994.pdf>
- **wp-duguay**: English Wikipedia, "French ship Duguay-Trouin (1800)" (cites Winfield 2008; Winfield & Roberts 2015). <https://en.wikipedia.org/wiki/French_ship_Duguay-Trouin_(1800)>
- **wp-intrepide**: English Wikipedia, "French ship Intrépide (1800)" (cites Roche vol. 1 p. 258). <https://en.wikipedia.org/wiki/French_ship_Intr%C3%A9pide_(1800)>
- **wp-swiftsure**: English Wikipedia, "HMS Swiftsure (1787)". <https://en.wikipedia.org/wiki/HMS_Swiftsure_(1787)>
- **wp-berwick**: English Wikipedia, "HMS Berwick (1775)". <https://en.wikipedia.org/wiki/HMS_Berwick_(1775)>
- **wp-bellerophon**: English Wikipedia, "HMS Bellerophon (1786)" (cites Winfield, *British Warships in the Age of Sail 1714–1792*, p. 51) (corrected by the check). <https://en.wikipedia.org/wiki/HMS_Bellerophon_(1786)>
- **wp-mars**: English Wikipedia, "HMS Mars (1794)" (cites Lavery vol. 1 p. 184). <https://en.wikipedia.org/wiki/HMS_Mars_(1794)>
- **rmg-zaz1180**: Royal Museums Greenwich, ZAZ1180, "'Implacable' (1805)". The captured Duguay-Trouin as fitted at Plymouth, signed by Joseph Tucker, 6 June 1810, 1:48, sheet 631 × 1708 mm. Body plan, stern board, sheer with inboard detail, figurehead and half-breadth. <https://www.rmg.co.uk/collections/objects/rmgc-object-80971> (image used: <https://collections.rmg.co.uk/media/504/47/j3275.jpg>)
- **rmg-zaz1181**: Royal Museums Greenwich, ZAZ1181, the same ship's deck plans, 1810, 1:96 (found, not measured). <https://www.rmg.co.uk/collections/objects/rmgc-object-80972>
- **rmg-zba0552**: Royal Museums Greenwich, ZBA0552, the stern carvings of the Duguay-Trouin (about 1800), 56 parts. <https://rmg.co.uk/collections/objects/rmgc-object-201426>
- **rmg-slr0556**: Royal Museums Greenwich, SLR0556, contemporary full hull model of the Éole (1789), a French 74, 1:60, about 1789. Photographs used: broadside, bow three-quarter, stern three-quarter, stern. <https://www.rmg.co.uk/collections/objects/rmgc-object-66517> (images <https://collections.rmg.co.uk/media/542/921/f9323_001.jpg>, <https://collections.rmg.co.uk/media/542/924/f9323_002.jpg>, <https://collections.rmg.co.uk/media/542/927/f9323_003.jpg>, <https://collections.rmg.co.uk/media/542/930/f9323_004.jpg>)
- **rmg-pow1800**: Royal Museums Greenwich, a prisoner-of-war bone model of a French 74, about 1800 (name thought fictitious; not to scale). <https://www.rmg.co.uk/collections/objects/rmgc-object-66594>
- **rmg-zaz0126**: Royal Museums Greenwich, ZAZ0126, Victory (1765), upper-deck plan, about 1788, 1:48, sheet 376 × 1373 mm. <https://www.rmg.co.uk/collections/objects/rmgc-object-79917> (image <https://collections.rmg.co.uk/media/558/539/j1845.jpg>)
- **rmg-zaz0128**: Royal Museums Greenwich, ZAZ0128, Victory (1765), design draught with body plan, 6 June 1759, 1:48, sheet 703 × 1905 mm, badly damaged. <https://www.rmg.co.uk/collections/objects/rmgc-object-79919> (image <https://collections.rmg.co.uk/media/558/551/j1849.jpg>)

## Rulings

- **R1. Draught: 6.73 m mean, 7.08 m at most, not 7.26 m.** The French Wikipedia's text calls the 22 pieds a creux and in the same sentence converts it to 7.26 m of draught; its infobox gives 7.25 m, and the English infobox copies 7.26 m. 22 pieds is in fact 7.15 m, which Navypedia gives, also as the draught (corrected by the check). That the class's depth in hold is 22 pieds rests on the French Wikipedia (marked "réf. souhaitée") and the unread Llinares; Roberts's own depth is 20 ft 11 in (6.38 m) (corrected by the check). Roberts lists the draught separately, at 22 ft 1 in mean and 23 ft 3 in at most [roberts-marvap], and the plan's highest waterline lies about 6.7 m above the keel's bottom in both the sheer elevation and the body plan's fore-body half (A6, as corrected by the check). Roberts and the plan agree, so they are used.
- **R2. Ports: 15 a side on the lower deck, though only 14 guns.** The class carried 28 lower-deck guns (several sources). The Éole model and the 1810 British draught both show 15 lower ports a side. The model is French and earlier than any British refit, so 15 ports it is, with one a side left without a gun.
- **R3. Stern: closed and flat, two tiers, a carved band between.** The Éole model shows a flat closed stern with two tiers and no balcony. The 1810 draught shows a balustraded band between two tiers. In a flat elevation that band could be an open walk or a carved false gallery, and the draught cannot tell. The model is French and contemporary with the class, so it decides. Draw the balustrade as a carved band, flat on the stern, as on the Victory's closed stern of 1805.
- **R4. Scale of the body plan.** The draught's scale bar is unreadable at web resolution. I scaled it by the moulded breadth, 14.45 m. The sheet size gives the same scale within 1%, and the highest waterline then falls at the documented mean draught when measured from the keel's bottom, not from the rabbet (corrected by the check). Three checks agree. The half-breadth plan disagrees by 3% (A7), so the plan shape is given as fractions only.
- **R5. Length of the French 74 against the Victory.** The code's `french-74` scales the Victory by 0.93. The sources give 0.985 on length and 0.94 on breadth (A3). The French 74 is about as long as the Victory, not shorter.
