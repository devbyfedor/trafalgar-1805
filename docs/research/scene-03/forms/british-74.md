# Ship forms for scene 3: the British 74s, drawn on the Mars

Scene 3 research, session 49 (19 November 2026), A2 part 2. Status: final, independently checked in `british-74.check.md`; lines changed by that check are marked "(corrected by the check)". About two hours of work. What was not found in that time is written as not found.

What is here: which hull stands for the British 74s at Trafalgar and why; her length, breadth and draught; heights above the load waterline; ports; the decks seen from above; the midship section and the plan; the stern, the head and the channels; the masts' places and lengths and the yards. It follows `../ship-forms.md` (part 1: the French 74 and the Victory) and uses the same units and the same kind of measurement.

How far to trust it. The figures for the type rest on one ship, the Mars (1794), and on four sources that agree well with each other: her building draught of 1788, her inboard profile and deck plans of 1789, a contemporary rigged model, and David Steel's printed tables of masts and yards (1794 and 1797). For the older ships, Slade's design of 1758 (the Defence's class, the family of five of the eighteen hulls) was checked on its own draught and its famous model of the Bellona, made in 1759: it differs from the Mars in the tumblehome and the stern (corrected by the check). The size and class of every ship come from Wikipedia pages that cite Winfield and Lavery; those books were not seen directly. The check compared them with threedecks.org, which prints Winfield's figures, and corrected four breadths and four tonnages (corrected by the check). The measurements are mine, on the museum's 1280-pixel web images; each says its method and its error. What the 1805 ships had changed since they were built (sterns closed in, gangways widened, carronades added) is the weakest part.

Units: 1 English foot = 0.3048 m. L = length on the gun deck (the lower deck), 176 ft = 53.65 m for the Mars. Places along the length are metres from the **aft perpendicular (AP)**, the aft end of the gun deck at the sternpost's rabbet, as in `src/scenes/03-fleets/look/french.ts`. Heights are metres above the **load waterline (LWL)** amidships. Confidence: high, medium, low.

Measurements marked **(measured)** are mine. The images are Crown copyright or museum property; they stay outside the repository and only the numbers are here.

## For the drawing

1. **The type ship is the Mars (1794)**, John Henslow's design of 1788, a "large class" 74 (24-pounders on the upper deck), the first since the Valiant of 1759: **176 ft on the gun deck, 49 ft extreme breadth (53.65 × 14.94 m)**, 144 ft 3 in on the keel, 1,842 tons. She sits in the middle of the fleet's British-built 74s (168 to 182 ft 5 in; median 172 ft 7 in × 47 ft 9 in) and has their common proportion, length about 3.6 breadths. Of all the Trafalgar 74s she is the best documented: a full set of Admiralty plans and a rigged model of her own. High for the dimensions (B1, B2, ruling R1).
2. **Draught about 6.45 m at the load waterline, measured on her draught** (the highest, heavy green waterline lies 6.4 to 6.5 m above the keel's bottom, level along the keel). At the draught's own scale bar it lies 6.48 m (21 ft 3 in) above, and the Defence's page gives a Slade 74 a draught of 21 ft 6 in (6.55 m) (corrected by the check). A 74 of the fleet in service trimmed by the stern: the Defiance in 1796 drew 20 ft 5 in forward and 22 ft 5 in aft (6.22 and 6.83 m). So use **6.45 m mean, about 0.3 m deeper aft and 0.3 m less forward** if the drawing trims her. Medium (B4).
3. **Heights above the LWL amidships (measured):**
   - the main wale from about the LWL up to just under the lower ports' sills (about +1.5 m): a broad black band;
   - **lower-deck port sills +1.55 m, port tops +2.47 m** (the Defiance's master gave 5 ft 8 in, 1.73 m, for her midship port in 1796);
   - **upper-deck port sills +3.63 m, tops +4.49 m**;
   - **top of the side in the waist +5.0 m**; the channels at the same height;
   - quarterdeck bulwark at its fore end about +5.8 to +6.3 m; poop side about +7.5 to +8.0 m aft; forecastle rail about +6.0 m;
   - decks at the side: lower deck +0.96 m, upper deck +3.2 m, quarterdeck about +5.2 m; so the waist's bulwark stands about **1.8 m** above the upper deck;
   - **sheer:** the decks and the port tiers rise about **0.6 m aft** (at the AP) and **0.4 to 0.5 m forward** (at the stem) from a low point between about 27 and 36 m from the AP, and the yellow bands follow them. Only the main wale and the heavy strake above the lower ports sweep up more at the ends: the wale's lower edge to about +1.5 m at 2 m from the AP, into the counter, and to +0.86 m at the stem (corrected by the check: the note's 1.5 m aft and 0.85 m forward were read on the wale and the strake, not on the ports).

   Heights ±0.15 m. Medium (B5, B7).
4. **Ports (measured): lower deck 14 a side, upper deck 15 a side**, staggered by half a space. Lower ports' centres from **4.6 m to 48.7 m** from the AP, every 3.37 m (11 ft), with one wider space (3.67 m) between the seventh and eighth from aft; upper ports' centres from **3.1 m to 50.3 m**, the same spacing. Lower ports about 1.03 m wide and 0.92 m high; upper ports about 0.96 × 0.86 m. The 15 upper ports suit the Mars's 30 upper-deck guns; the eight 74s of the fleet that carried 28 there probably had 14 a side (not counted: on Slade's 1758 draught the upper tier is crossed by the chains and too faint at this resolution; its lower tier has 14). **Lids on both gun decks** (the Bellona model has them on both, and on the quarterdeck; the 1805 chequer needs them). Quarterdeck: the 1788 draught shows 5 ports a side in its after part (2 to 14 m from the AP) and open rails forward; by 1805 the ships carried 12 to 14 quarterdeck guns or a mix of guns and carronades, so **6 or 7 ports a side on the quarterdeck, 2 a side on the forecastle, 3 small ones on the poop** is the closest faithful choice. Winfield's 1805 armaments, through threedecks, support it: the Mars carried 12 carronades and 2 long 24-pdrs on the quarterdeck and 2 of each on the forecastle, so 7 and 2 ports a side, and nothing on the poop; the Conqueror, Achille and Revenge, like the Colossus and the Swiftsure of 1804, carried six 18-pdr carronades on the poop, so the 3 poop ports a side belong to those five (corrected by the check). High for the gun decks; low for the upper works (B6).
5. **Decks from above (measured on the 1789 plans):** a **poop** from the taffrail to about **12.3 m** from the AP (0.23 L; the block model suggests up to 14 m), with an open rail on stanchions; the **quarterdeck to about 25.2 m** (0.47 L); the **open waist from 25.2 to 38.5 m** (0.47 to 0.72 L, 13.3 m long), crossed along each side by a narrow gangway, about 1.4 m wide on the 1789 plan; the **forecastle from 38.5 m** to its straight fore edge at about 52.5 m (0.26 L). Boats sit on the beams over the waist (the rigged model). Medium (B7).
6. **Midship section (measured):** half-breadth as a share of the greatest, by height: **0.85 at the top of the side (+5.0 m)**; 0.87 at +4.5; 0.88 at +4.0; 0.90 at +3.5; 0.93 at +3.0; 0.955 at +2.5; 0.98 at +2.0; 0.99 at +1.5; **1.00 from about +1.3 m down to −0.5 m**; 0.97 at −1.0; 0.95 at −1.5; 0.93 at −2.0; 0.89 at −2.5; 0.85 at −3.0; 0.80 at −3.5; 0.74 at −4.0; 0.68 at −4.5; 0.59 at −5.0; 0.46 at −5.5; the keel's rabbet at about −5.8 m, its bottom at −6.45 m. The after body's section at the quarterdeck bulwark (+6.3 m) is 0.84. So the side falls in **about 1.1 m over 5 m of height**: less tumblehome than the French 74 (0.78 at +5.2 m). The 1789 quarterdeck plan agrees: 12.5 m across at that deck, 0.84 of the extreme breadth. **The older ships fall in more.** Measured down from the top of the side in the waist, the Mars has 0.85 at the rail, 0.89 a metre below, 0.93 two metres below, 0.98 three metres below and 1.00 four metres below. Slade's Bellona class of 1758 (the Defence's; the Bellerophon's and Defiance's classes kept its dimensions) has **0.76 at the rail**, 0.81, 0.91, 0.98 and 1.00; above the rail its top timbers fall in to 0.70 a metre up and 0.61 at their heads, 1.4 m up. That is close to the French 74's tumblehome. Use it for the older ships if the drawing can carry two sections (ruling R6). The check measured the other classes on their own draughts: at the top of the side the Elizabeth 0.77 and the Arrogant 0.78 (with the Bellona, the five Slade ships), the Thunderer's class 0.80 and the Canada's (the Orion) 0.79, all turning in hard above; the Courageux's lines (the Leviathan, Minotaur) and the Ajax 0.82; the Revenge 0.90 (corrected by the check; table in `british-74.check.md`). Medium-low (B8, B8a).
7. **Plan at the greatest breadth (measured)**, half-breadth as a share of the greatest, at stations from the transom (0) to the stem (1): 0.67 at 0; 0.73 at 0.03; 0.79 at 0.07; 0.83 at 0.09; 0.875 at 0.13; 0.90 at 0.18; 0.94 at 0.22; 0.97 at 0.27; 0.99 at 0.32; **1.00 from 0.385 to 0.73**; 0.98 at 0.78; 0.95 at 0.83; 0.90 at 0.87; 0.84 at 0.89; 0.80 at 0.91; 0.74 at 0.92; 0.68 at 0.93; 0.55 at 0.95; 0.38 at 0.97; 0.22 at 0.985; 0 at 1. A long parallel middle body, a full bow that rounds off fast, and a run that narrows steadily to a transom 0.67 of the breadth at this height. Medium-low (B9).
8. **Stern:** square, with **two tiers of lights, about 7 to 8 lights a tier**, carved friezes between and above them, a name board under the lower tier and an arched taffrail. Lower tier about +4.5 to +5.45 m; upper tier about +6.6 to +7.45 m; the counter below the lower tier from about +2.6 to +4.4 m, with two stern-chase ports beside the rudder head. The taffrail stands about 3.1 m abaft the AP, about +8.9 m high and about 7.4 m across (0.51 of the moulded breadth). **Quarter galleries of two tiers, 3 lights a tier** in side view, from about −1.8 m to +2.3 m along the length, with a carved drop below. **Open gallery: draw the Mars closed**, as her model. Slade's 74 as built had **an open balcony with a lattice balustrade across the stern in front of the upper tier**, the lower tier closed (the Bellona model, made in 1759), and a print of 1794 shows the same on a 74; so the balcony is the licence for the older ships (ruling R3) (corrected by the check). Medium for the form; low for the balcony in 1805 (B10).
9. **Head:** **no beakhead bulkhead**: the bow is round, the side carried round to the stem, with a light partition across at about 52.5 m under the forecastle's straight fore edge. The head below: two or three curved headrails on each side, head timbers and gratings, a small round-house at each after corner. A **full-length figure** (the Mars's is the god in helmet, sword and shield) **about 3.5 to 4 m tall, from about +2.5 m to +6.5 m**; the head reaches about 5.3 m forward of the stem's rabbet. Catheads at about 52.4 m, +6.6 m; two hawse holes a side at about 53.1 and 53.8 m, +2.3 m. The building draughts of the Conqueror, Revenge and Ajax draw scroll heads, not figures; whether those ships carried figures in 1805 was not found (corrected by the check). Medium (B11).
10. **Channels above the upper-deck ports**, at the top of the side (main and fore at about +4.9 to +5.2 m), with the chain plates running down between the upper-deck ports. The mizzen channel above the quarterdeck ports, at about +6.1 m. Along the length: **fore 41.9 to 48.2 m, main 16.9 to 24.4 m, mizzen 3.5 to 8.6 m** from the AP (corrected by the check: the fore channel's seven deadeyes start at about 42.3 m). Slade's draught of 1758 and the Bellona model of 1759 have them above the upper-deck ports too, and so do the class draughts of all the older ships, so this holds for every British 74 of the battle as built (corrected by the check). High (B12).
11. **Masts' places (measured): fore 47.7 m, main 23.8 m, mizzen 8.6 m** from the AP (0.111 L from the stem, 0.443 L and 0.161 L from the AP). This is Steel's Royal Navy rule within 0.6 m. Read from the sternpost's rabbet at the draught's own scale, the distances from the AP come out 0.2 to 0.6 m shorter; ruling R7 keeps these (corrected by the check). Heels: main −4.3 m, fore −4.0 m, mizzen −3.45 m (stepped in the hold). Rake: the fore nearly upright, the main and mizzen raked aft (the Defiance's master, 1796). Medium (B13).
12. **Spars: Steel's table for a 74 of 1,799 tons (1794)**, the masts the same in his table for a 74 of 1,800 tons (1797). Main mast 111 ft, topmast 66 ft, topgallant 33 ft; fore 98 ft 6 in, 58 ft 8 in, 29 ft 4 in; mizzen 95 ft, 49 ft, 24 ft 6 in; bowsprit 67 ft 6 in; jib-boom 50 ft 4 in. Yards (1794): main 97 ft, main topsail 70 ft, main topgallant 46 ft 6 in, main royal 35 ft; fore 85 ft, 62 ft, 40 ft 6 in, 31 ft; crossjack 62 ft, mizzen topsail 47 ft, mizzen topgallant 31 ft 6 in, mizzen royal 23 ft; spritsail yard 62 ft. Steel's own worked example of the masting rule is a 74 of 176 ft by 48 ft 8 in: the Mars's size. The metres and the 1797 variants are in B14. High for the 1790s establishment; medium as the 1805 rig (B14, ruling R4).
13. **Spanker boom and gaff** by Steel's rule of 1797: the boom as long as the main topsail yard (**70 ft, 21.3 m**), the gaff five-eighths of it (**about 44 ft, 13.3 m**). The tables still give a long mizzen yard (84 ft); by 1805 the gaff and boom had replaced it (`../../victory-rig.md` §4.3). Medium-low (B14).
14. **Heights of the rig (reconstruction, as `victory-rig.md` §1.3 did for the Victory),** main / fore / mizzen above the LWL: tops (trestle-trees) **24.9 / 21.9 / 22.3 m**; lower caps 29.6 / 26.1 / 25.5; lower yards slung about 23.3 / 20.4 / 20.8 (crossjack); topmast crosstrees 42.0 / 37.0 / 35.8; topmast caps 44.2 / 39.0 / 37.2; topgallant stops about 51.1 / 45.1 / 42.5; **trucks about 57.4 / 50.8 / 47.3 m**. That is 0.95 of the Victory's main truck. The fore and mizzen tops stand at about the same height. ±0.5 m low down, ±1 m at the trucks. Low-medium (B15).
15. **Bowsprit steeve: about 27° on the 1788 draught, about 30° on the model**, against Steel's general "nearly 36 degrees". Use **30°**. Its bed at the stem head, about +6.1 m. Low-medium (B11, B14).
16. **Which hull for which ship:** the British 74 for the fourteen British-built 74s of Nelson's fleet and for the two British-built 74s in French hands (the Swiftsure and the Berwick), each scaled to her own length if the drawing allows (table under "Which ships this drawing serves"). **The Spartiate and the Belleisle were Sané 74s**: draw them on the French 74's hull in British paint. **The Achille was built to the lines of a Sané 74** (the captured Pompée): the French hull fits her too (1 ft shorter, the same breadth), with British upper works a licence. The Leviathan, Minotaur and Ajax were built to older French lines (1747 and 1753): draw them on the British 74. The five Slade ships (Defence, Bellerophon, Defiance and the two in French hands) and the Thunderer and Orion are the ones that may take Slade's section and the open balcony (R3, R6); their own class draughts confirm the section for all seven (corrected by the check). Medium (B16).

## Which ships this drawing serves

Sixteen British 74s in Nelson's fleet and two former British 74s in the combined fleet. Dimensions from the English Wikipedia's ship and class pages, which cite Winfield (2007, 2008) and Lavery (vol. 1); metres mine. Six rows are corrected from threedecks.org, which prints Winfield's figures and fits the tonnage rule (corrected by the check). "Factor" is the length against the Mars's 176 ft.

| Ship | Launched, builder | Class, design | Gun deck × breadth | Metres | Tons | Factor |
|---|---|---|---|---|---|---|
| Defence | 1763, Plymouth Dockyard | Bellona (Slade, 1758) | 168 ft × 46 ft 9 in | 51.2 × 14.2 | 1,603 | 0.955 |
| Bellerophon | 1786, Greaves, Frindsbury | Arrogant (Slade, revised 1774) | 168 ft × 46 ft 10½ in | 51.2 × 14.3 | 1,613 | 0.955 |
| Defiance | 1783, Randall, Rotherhithe | Elizabeth (Slade) | 169 ft × 47 ft 4 in (corrected by the check) | 51.5 × 14.4 | 1,645 | 0.960 |
| Orion | 1787, Barnard, Deptford | Canada (Bately) | 170 ft × 46 ft 9 in | 51.8 × 14.2 | 1,646 | 0.966 |
| Thunderer | 1783, Wells, Rotherhithe | Culloden (Slade) | 170 ft 8 in × 47 ft 7 in | 52.0 × 14.5 | 1,679 | 0.970 |
| Leviathan | 1790, Chatham Dockyard | Courageux (copy of a French 74 of 1753) | 172 ft 3 in × 47 ft 9 in | 52.5 × 14.6 | 1,708 | 0.979 |
| Minotaur | 1793, Woolwich Dockyard | Courageux | 172 ft 3 in × 47 ft 9 in | 52.5 × 14.6 | 1,723 | 0.979 |
| Swiftsure | 1804, Adams, Bucklers Hard | Swiftsure (Henslow) | 173 ft × 47 ft 10 in (corrected by the check) | 52.7 × 14.6 | 1,725 | 0.983 |
| **Mars** | 1794, Deptford Dockyard | Mars (Henslow, 1788), large class | 176 ft × 49 ft | 53.6 × 14.9 | 1,842 | 1.000 |
| Conqueror | 1801, Graham, Harwich | Henslow's middling class, her own draught | 176 ft × 49 ft | 53.6 × 14.9 | 1,854 | 1.000 |
| Colossus | 1803, Deptford Dockyard | Colossus (Henslow), large class | 181 ft 1 in × 48 ft 11 in | 55.2 × 14.9 | 1,888 | 1.029 |
| Revenge | 1805, Chatham Dockyard | Henslow's large class, her own draught | 181 ft 11 in × 49 ft 2 in | 55.4 × 15.0 | 1,954 | 1.034 |
| Achille | 1798, Cleverley, Gravesend | Pompée (lines of a Sané 74) | 182 ft 2 in × 49 ft 3 in (corrected by the check) | 55.5 × 15.0 | 1,930 | 1.035 |
| Ajax | 1798, Randall, Rotherhithe | Ajax (Valiant lengthened 11 ft; French lines of 1747) | 182 ft 5 in × 49 ft 6 in | 55.6 × 15.1 | 1,953 (corrected by the check) | 1.037 |
| Spartiate | 1797, Toulon | Téméraire (Sané); taken at the Nile, 1798 | 172 pieds × 14.9 m | 55.9 × 14.9 | — | French hull |
| Belleisle | 1794, Rochefort (launched as the Marat; the Formidable from May 1795) (corrected by the check) | Téméraire (Sané); taken 1795 | 172 pieds × 14.9 m | 55.9 × 14.9 | — | French hull |
| Swiftsure (French) | 1787, Wells, Deptford | Elizabeth (Slade); taken by France 1801 | 168 ft 9½ in × 47 ft (corrected by the check) | 51.4 × 14.3 | 1,621 | 0.959 |
| Berwick (French) | 1775, Portsmouth Dockyard | Elizabeth (Slade); taken by France 1795 | 168 ft 6 in × 47 ft | 51.4 × 14.3 | 1,622 | 0.957 |

How they differ, as far as it shows:
- **Size.** Five of Slade's and Bately's "common class" (168 to 170 ft 8 in), plus the two in French hands, are about 4% shorter and 3 to 5% narrower than the Mars. Four of the newest (Colossus, Revenge, Achille, Ajax) are about 3.5% longer. The rest are within 2%. The proportions hardly vary: every one is 3.57 to 3.70 breadths long (corrected by the check).
- **Guns and ports.** The Mars, Colossus, Revenge and Ajax carried 30 × 24-pdr on the upper deck; the Conqueror and Achille 30 × 18-pdr; all the others 28 × 18-pdr. So the upper deck had 15 ports a side on six ships and probably 14 on the rest. The quarterdeck carried 12 to 14 nine-pounders as built, or, on the Colossus and the Swiftsure of 1804, 4 long guns and 10 carronades, with 6 carronades on the Swiftsure's poop. Threedecks gives the Ajax 28 × 24-pdr instead of 30 (ruling R8). By 1805 the Mars carried 12 carronades and 2 long guns on the quarterdeck, and the Conqueror, Achille and Revenge, like the Colossus and Swiftsure, 10 carronades and 4 to 6 long guns there and 6 carronades on the poop (corrected by the check).
- **Design generation.** Slade's ships (1758 to 1771) are the "common class"; Henslow's of 1788 to 1800 are larger. Both have the channels above the upper-deck ports. Slade's design has much more tumblehome above the upper-deck ports (B8a) and was built with an open balcony before the upper tier of the stern (B10); whether the older ships kept their balconies to 1805 was not found.
- **Ships best served:** the Mars and the Conqueror (the same dimensions) exactly; the Leviathan, Minotaur, Swiftsure, Thunderer and Orion within 3.5% of length.

## Findings

### B1. The ships, their classes and dimensions

Method: I read the raw text of the English Wikipedia page of each ship and of the classes [wp-ships, wp-classes]. Their dimensions cite Winfield's two volumes of *British Warships in the Age of Sail* (1714–1792 and 1793–1817) and Lavery's *The Ship of the Line*, vol. 1. The table above is the result. Points worth noting:
- The Colossus and Revenge pages call them "large class" 74s with 24-pounders on the upper deck; the Conqueror page calls her a "middling class" 74 with 30 eighteen-pounders on the upper deck against the common class's 28 [wp-colossus, wp-revenge, wp-conqueror]. The Mars class page says the Mars and her sister Centaur were the first large 74s since the Valiant of 1759 [wp-mars-class].
- The Achille's design was based on the lines of the captured Pompée [wp-achille, citing Lavery p. 185]; the Pompée class page says the Pompée was a Téméraire-class ship, captured in 1793 [wp-pompee-class, citing Winfield p. 66].
- The Ajax class was the Valiant class lengthened by 11 ft; the Valiant's lines came from the French Invincible, taken in 1747 [wp-ajax-class, citing Winfield p. 39].
- The Courageux class was a direct copy of the French Courageux (1753), taken in 1761 [wp-courageux-class, citing Winfield p. 68].
- Slade's Bellona class (1758) was the first British 74 of 168 ft on the gun deck; his Arrogant and Elizabeth classes kept its dimensions and changed mainly the underwater body [wp-bellona-class].
- One page disagrees with itself: the Swiftsure (1804) is 47 ft 6 in broad in the text and 47 ft 10 in in the infobox; her class page gives 47 ft 6 in and 1,704 tons against the ship page's 1,725 tons [wp-swiftsure1804, wp-swiftsure-class]. Threedecks gives 47 ft 10 in with her keel and 1,725 tons, and the three fit the tonnage rule; so 47 ft 10 in is the ship as built and 47 ft 6 in the class's design. I use 47 ft 10 in (corrected by the check).
- The Mars model's catalogue entry says she was built at Chatham; the Wikipedia page and the 1789 inboard profile (its title names "His Majesty's Yard at Deptford") say Deptford [rmg-slr0577, wp-mars, rmg-zaz1103]. Deptford it is.
- Breadth in these lists is the extreme breadth, the greatest breadth used in the tonnage rule [wp-bom].
Confidence: high for the figures as Winfield's and Lavery's (not seen directly); medium for the class attributions.

### B2. The type ship

Method: arithmetic on B1. The fourteen British-built 74s of Nelson's fleet run from 168 ft to 182 ft 5 in on the gun deck; the median is 172 ft 7 in, and the median breadth 47 ft 9 in (52.6 × 14.55 m); with the breadths corrected by the check it is 47 ft 11 in, which changes nothing below (corrected by the check). The commonest design family is Slade's 168-ft 74 (the Defence, Bellerophon and Defiance, and the two in French hands). The Mars, at 176 × 49 ft, is 2% longer and 2.6% broader than the median, with the same proportion (3.59 breadths). The Courageux class sits exactly on the median but is a copy of a French hull. The Mars was chosen because:
- she is British-designed and sits in the middle of the range;
- she was at Trafalgar (Duff's ship) and so was the Conqueror, of the same dimensions;
- Royal Museums Greenwich holds her complete set of plans of 1788–89 (sheer and body, inboard profile, every deck) [rmg-zaz1101 to rmg-zaz1108], a contemporary rigged model [rmg-slr0577] and a block model [rmg-slr0571];
- Steel's worked example of the Royal Navy's masting rule is a 74 of 176 ft by 48 ft 8 in [steel-1797, p. 81], and his tables' 74 (1,799 or 1,800 tons) is her size.
Confidence: high that she is a fair type; the older, smaller ships differ by 4 to 5% in size.

### B3. The Mars's plans

- **ZAZ1102** [rmg-zaz1102]: "Plan showing the body plan, sheer lines, and longitudinal half-breadth for building" the Mars and Centaur, 27 September 1788, 1:48, sheet 615 × 1827 mm. The museum's image is 1280 × 431 px; 431/1280 = 0.337 and 615/1827 = 0.337, so it shows the whole sheet: **14.60 px to the metre**, 0.069 m a pixel. I placed the AP and the stem's rabbet at the gun deck 783 px apart (176 ft); both fall on drawn lines (x 369 and x 1152), and the drawn masts then stand where Steel's rule puts them (B13), which checks the scale and the ends. The body plan's greatest breadth is 213 px, 14.6 m: the moulded breadth, the extreme 49 ft less the planking, within 1%. The sheet's edges show in the image at x 3.5 and 1276.5, so the sheet spans 1273 px (14.52 px/m), and the draught's own scale bar, 22.0 px for each 5 ft, gives 14.44 px/m. So the metres read here at 14.60 are about 1.1% short; heights change by 0.06 m at most, and ruling R7 keeps them (corrected by the check).
- **ZAZ1101** [rmg-zaz1101]: the proposed draught of 6 March 1788 (Henslow), the same design; not measured.
- **ZAZ1103** [rmg-zaz1103]: inboard profile, 27 January 1789, sheet 438 × 1365 mm, **19.5 px to the metre**; AP at x 111 from the masts' places.
- **ZAZ1106** and **ZAZ1107** [rmg-zaz1106, rmg-zaz1107]: upper deck (sheet 368 × 1269 mm, 21.0 px/m) and quarterdeck with forecastle (369 × 1305 mm, **20.4 px/m**), about January 1789; AP at x 61 and x 141 from the masts.
- **ZAZ1108** [rmg-zaz1108]: her ballast as stowed in March 1803 during a "Middling Repair" at Plymouth, September 1802 to April 1803. So she was refitted two years before Trafalgar; what the repair changed above water is not recorded there.

### B4. The draught

Method: on ZAZ1102, columns of pixels across the sheer elevation. The waterlines are green; the highest is drawn heavier and runs level, parallel to the keel, at y 179.5 from the stern to the bow; the keel's bottom is at y 273.5 (the top of the scale bar below it), the rabbet at y 265.5. In the body plan the highest green line is at y 181.5 and the keel's bottom at y 275. Both give **6.41 to 6.47 m** from the keel's bottom to the highest waterline, which I take as the load waterline (21 ft 2 in). Error ±0.1 m. At the bar's scale (B3) both give 6.48 m, 21 ft 3 in; the sheer's five lower waterlines divide the depth from the rabbet up to it into six equal parts, which marks it as the top of the series (corrected by the check).

Check: the Defiance's master reported in 1796 a draught of 20 ft 5 in forward and 22 ft 5 in aft, mean 21 ft 5 in (6.53 m), with her midship port 5 ft 8 in above the water and her foremast nearly upright, the main and mizzen raking aft [wp-defiance, quoting *The United Service Magazine*, 1844, p. 98]. A smaller 74 in service, deeper than the Mars's design line by 0.1 m: consistent.
Confidence: medium.

### B5. Heights above the load waterline (measured)

Method: ZAZ1102, columns of pixels through and between the ports amidships (x 786 to 810), and rows of pixels along the port lines. Ports are drawn as squares with a heavy top and fore edge.

- lower ports: top edge y 143.5, sill y 157: **+2.47 and +1.54 m**; 15 × 13.5 px, **1.03 × 0.92 m**;
- upper ports: y 114 and 126.5: **+4.49 and +3.63 m**; 14 × 12.5 px, **0.96 × 0.86 m**;
- a moulding line between the upper ports at y 120 (+4.1 m), and another along the lower ports' tops at y 143 (+2.5 m), the lower edge of the strakes between the tiers;
- the main wale: its lower edge runs at the waterline amidships and rises with the sheer to +1.5 m at 2 m from the AP and +0.86 m at the stem; faint strake lines between it and the lower sills at +1.2 and +0.85 m. So the wale fills the band from the water to the lower sills, about 1.5 m;
- top of the side in the waist: y 106, **+5.04 m**;
- quarterdeck bulwark top near its fore end: y 86 to 88, +6.3 to +6.4 m on the sheer; the inboard profile gives +5.8 m. The sheer's figure may include the rail above the bulwark;
- poop: its side's top at y 63 to 72 aft, +7.4 to +8.0 m; the taffrail's crown about y 50, +8.9 m;
- forecastle rail (timberheads' tops): y 87 to 92, about +6.0 m; its planksheer about +5.85 m;
- sheer: the heavy strake above the lower ports runs from y 143.5 amidships to y 125.5 at 4.9 m from the AP (+1.23 m) and y 132 at 52.5 m (+0.79 m), but it meets the ports' tops only amidships. The ports rise much less: the aftmost lower port's top to y 136.5 (+0.46 m above the midship tops), the foremost's to y 136 (+0.51 m), the aftmost upper port's +0.65 m and the foremost's +0.45 m. On the inboard profile the lower deck rises 0.65 m at 1 m from the AP and 0.47 m at the stem, the upper deck 0.58 and 0.39 m. The low point lies between x 760 and 900, 27 to 36 m from the AP (corrected by the check).

Decks (ZAZ1103, rows and columns): lower deck y 196.5, upper deck 153.5, quarterdeck 114 at the main mast; the lower ports' sills 0.59 m above the lower deck and the upper sills 0.44 m above the upper deck. Tied to the sheer by the lower sill (+1.55 m), that puts the **lower deck at +0.96 m, the upper deck at +3.2 m and the quarterdeck at +5.2 m**; the waist's top of the side on this sheet comes out at +4.97 m against +5.04 m on the sheer, a check. The poop deck lies about 2 to 2.3 m above the quarterdeck.
Error ±0.15 m. Confidence: medium.

### B6. Ports (measured)

Method: ZAZ1102, rows of pixels at the ports' top edges and along their heavy fore edges, from the stern to the bow.
- **Lower deck: 14 ports a side.** Fore edges at x 444, 493, 542, 591.5, 641, 690, 739.5, 793, 842, 891, 940, 989, 1038, 1087.5. Centres from the AP: 4.62, 7.98, 11.34, 14.73, 18.12, 21.48, 24.87, 28.54, 31.89, 35.25, 38.60, 41.96, 45.32, 48.70 m.
- **Upper deck: 15 ports a side**, one in each space of the lower tier and one beyond each end. Fore edges at x 421, 470, 517, 566, 615, 664, 714, 768, 817, 866, 915, 964, 1013, 1063, 1110. Centres: 3.08, 6.44, 9.66, 13.02, 16.38, 19.73, 23.16, 26.86, 30.22, 33.57, 36.93, 40.29, 43.64, 47.07, 50.29 m.
- **Quarterdeck:** five squares a side in the bulwark from 2.1 to 13.9 m (centres), under and just forward of the poop; forward of them the side is an open rail with timberheads to the break. **Forecastle:** an open rail with timberheads, no ports drawn. The rigged model [rmg-slr0577] has a solid black barricade on the quarterdeck with about six gun ports a side, and a barricade on the forecastle.
- **Lids:** the Mars's rigged model has lids, painted red inside, on the lower ports only; its upper ports are open squares. The Bellona model [rmg-slr0338], made in 1759, a finished presentation model, has red-lined lids on the lower and upper gun decks and on the quarterdeck ports (photograph of the port quarter) (corrected by the check). The British paint already researched for 1805 (yellow bands chequered by black lids on both tiers, `docs/history-notes.md`) needs lids on both. So lids on both gun decks; the Mars model, a design-stage model made before 1794, is not evidence against it.
- **Entry:** steps up the side at 25.4 to 26.4 m, just forward of the quarterdeck's break.
Confidence: high for the counts and places on the gun decks; low for the upper works in 1805.

### B7. The decks seen from above (measured)

Method: ZAZ1107 (quarterdeck and forecastle) and ZAZ1103 (inboard profile), the ends of the decks read along the centreline and the deck edges, converted with each sheet's AP (B3). Then a check on the block model's broadside photograph [rmg-slr0571], scaled by its 14 lower ports.
- **Poop:** on the inboard profile its beams run from the stern to about x 347, **12.1 to 12.3 m** from the AP, where the deck steps down in a curve to the quarterdeck. On the quarterdeck plan the cabins under it end at a screen bulkhead at **8.3 m**, with the mizzen mast just forward (8.6 m) and the wheel at about 10.2 m. So the poop's fore end overhangs the wheel. The block model's photograph puts the step at about 14 m (an oblique view, less exact). Its rail is an open rail on stanchions (the rigged model).
- **Quarterdeck:** to its breast beam at about **25.1 m** (plan) or **25.3 m** (profile).
- **Waist:** open from there to the forecastle's breastwork at **38.2 m** (plan) or **38.7 m** (profile); the block model gives 24.9 and 37.1 m. The plan draws the gangways only as short stubs at each end, about 1.4 m wide. The stubs end in break marks, so the plan leaves the gangways out rather than drawing them narrow (corrected by the check).
- **Forecastle:** to a straight fore edge at about **52.5 m**, 9.6 m across; catheads at its corners.
- **Breadth at the quarterdeck:** the plan's outline is 255 px, **12.5 m**, at its widest (23 to 27 m from the AP); 0.84 of the extreme breadth. At the forecastle it is 12.3 m at 38 m and narrows to 9.6 m at the fore edge.
- **Boats:** the rigged model carries a large boat on the beams over the waist; the plans do not show boats.
Confidence: medium for the plans; whether the gangways had been widened by 1805 was not found.

### B8. The midship section (measured)

Method: the body plan on ZAZ1102 (B3), rows of pixels every pixel from y 86 to 276, the outermost dark line on each side of the centreline (x 164). The after body's and the fore body's outermost curves agree within 1 to 2 px at every height, so both are the midship section. Greatest half-breadth 106.5 px. Heights from the body plan's own load waterline, y 181.5. Two lines were left out: the frame of the drawing (a box line at y 109 to 111 and its sides at x 57 and 271, where they touch the section's widest part).

Half-breadth (px, share) by height above (+) or below (−) the load waterline:
- +6.3 (after body, the quarterdeck bulwark): 89, 0.84
- +5.0 (top of the side in the waist): 91, 0.85
- +4.5: 92.5, 0.87
- +4.0: 94, 0.88
- +3.5: 96, 0.90
- +3.0: 99, 0.93
- +2.5: 102, 0.955
- +2.0: 104, 0.98
- +1.5: 105.5, 0.99
- +1.3 to −0.5: 106.5, 1.00
- −1.0: 103.5, 0.97
- −1.5: 101.5, 0.95
- −2.0: 99, 0.93
- −2.5: 94.5, 0.89
- −3.0: 90.5, 0.85
- −3.5: 85, 0.80
- −4.0: 78.5, 0.74
- −4.5: 72.5, 0.68
- −5.0: 63, 0.59
- −5.5: 48.5, 0.46
- about −5.8: the rabbet; −6.4: the keel's bottom

The section is round-bilged and full, with a short flat of greatest breadth around the waterline and a straight, gently falling topside. Against the French 74 measured in part 1 (`../ship-forms.md` item 4): at +2.45 m 0.955 against 0.94; at +3.45 m 0.90 against 0.86; at +4.35 m 0.87 against 0.80; at the waist rail 0.85 against 0.78. The British side stands straighter.
Error ±1 px (±0.07 m) in breadth, ±0.15 m in height. Confidence: medium-low (one plan at web resolution, my own measurement; a design draught, not the ship as built).

### B8a. Slade's 74 of 1758 for comparison (measured)

Method: ZAZ1357 [rmg-zaz1357], "the body plan, sheer lines and longitudinal half-breadth" for the Dragon, Superb and Bellona (all 1760), the Bellona class, about February 1758, 1:48, sheet 538 × 1660 mm. The image is 1280 × 415 px and shows the whole sheet (415/1280 = 0.324 = 538/1660): **16.06 px to the metre**. Its scale bar gives 15.90 px/m (the sheet spans 1272 px), so the distances from the rail below are 1% short; the shares do not change (corrected by the check). Check: the sheer's gun deck spans about 822 px, 51.2 m, the class's 168 ft. The body plan's after half is crossed by a dark stain at the sheet's edge, so I measured the fore half, row by row, against the centreline at x 142.5; where the after half could be read (y 90 to 152) it agrees within 1 px, except one row crossed by another line. Greatest half-breadth 111 px, so 13.8 m moulded, 3% under the extreme 46 ft 9 in; use the shares.

This sheet's waterlines are too faint to place the load line: the keel is not drawn in the body plan, and the sheer's only heavy line is a curve (the wale or the line of the greatest breadth), lowest at y 178 amidships. So I measured from the top of the side in the waist, which the sheer puts at y 97 to 99 (y 96 on the body plan; the sheet's rabbet lies 2 px higher in the body plan than in the sheer). Half-breadth (px, share) by distance below (−) or above (+) that rail:
- +1.4 m (the top timbers' heads): 68, 0.61
- +1.0: 78, 0.70
- +0.5: 82, 0.74
- 0 (top of the side in the waist): 84, 0.76
- −0.5: 87, 0.78
- −1.0: 90, 0.81
- −1.5: 96, 0.86
- −2.0: 101, 0.91
- −2.5: 106, 0.955
- −3.0: 109, 0.98
- −4.0 to about −5.5: 111, 1.00
- below the greatest breadth: 0.96 at −6.5 m, 0.90 at −7.5, 0.85 at −8.0, 0.79 at −8.5, 0.72 at −9.0, 0.52 at −10.0; the rabbet about 10.6 m below the rail (y 266)

The Mars by the same measure (her rail at y 108 on her body plan): 0.85 at the rail, 0.89 at −1 m, 0.93 at −2 m, 0.98 at −3 m, 1.00 at −4 m, then 0.85 at −8.0 m and 0.75 at −9.0 m; her rabbet about 10.75 m below the rail. So the two hulls are alike below the upper-deck ports and differ above them: Slade's side turns in hard over its top two metres, the Mars's hardly at all. Slade's breadth at the waist rail is about 10.5 m, the Mars's 12.4 m.

The Bellona model of 1759 [rmg-slr0338] (corrected by the check) shows the same pear-shaped section from astern (the stern photograph): broad at the lower wale, the quarterdeck bulwarks leaning well in.
Confidence: medium-low for the shares; the class is the Defence's directly, and the Arrogant (Bellerophon) and Elizabeth (Defiance, and the two in French hands) kept its dimensions and changed mainly the underwater body [wp-bellona-class]. The check measured their own draughts and those of the Thunderer's and the Canada's (the Orion's) classes: at the top of the side 0.77 (Elizabeth), 0.78 (Arrogant), 0.80 (Thunderer) and 0.79 (Canada), with the same hard turn above; so they kept its topsides (corrected by the check; table in `british-74.check.md`).

### B9. The plan at the greatest breadth (measured)

Method: the half-breadth plan on ZAZ1102: for each column from x 380 to 1160, the first dark pixel below the scale bar (which sits on the plan's outer edge amidships), measured from the faint centreline at y 391.5. The outermost line runs from the transom corner (x 381) to the stem (x 1162), within a few pixels of the gun deck's ends, so stations are (x − 378)/784. Its greatest half-breadth reads 104.5 px, 2% under the body plan's; the outer edge may lie under the bar's bottom line. So the shares are of this line's own greatest, and the metres are not used. The table is "For the drawing", item 7. The parallel middle body (within 1%) runs **from 0.385 to 0.73**, about 18.5 m; the French 74's ran from 0.45 to 0.75.
Confidence: medium-low.

### B10. The stern

- **The 1788 draught** [rmg-zaz1102], side view (6× enlargement): quarter galleries of **two tiers, three lights each**; lower tier at +4.5 to +5.45 m, upper at +6.6 to +7.45 m (measured; they include the sheer's rise aft); the gallery from about −1.8 to +2.3 m along the length with a carved drop below to about +2.7 m; the taffrail's crown about 3.1 m abaft the AP. Small ledges project aft of the stern at the tiers' floors; at this resolution I cannot tell an open walk from a moulding.
- **The rigged model of the Mars** (before 1794) [rmg-slr0577], stern-quarter photograph: a **closed square stern** with two tiers of lights, about **seven lights a tier** across the stern face, the windows flush between pilasters; a broad carved frieze between the tiers and an arched carved band above the upper tier, topped by the poop's rail; a black name board under the lower tier with "MARS"; below it the counter with two lidded stern ports. The port quarter gallery shows two tiers of three or four lights. No open gallery.
- **"The Stern & Quarter of a Seventy four Gun Ship"**, an aquatint published by Laurie & Whittle in 1794 [rmg-pad7475]: a lower tier of about eight lights across the stern, closed; above it **an open balcony with a balustrade running across the stern and round the quarter galleries**, in front of a set-back upper tier of five lights with arched corner lights; an arched taffrail with carved figures and **three lanterns**; the counter with two stern ports and the rudder head. The side's ports show the balcony is at the quarterdeck's level.
- **The Bellona model** [rmg-slr0338], made in 1759 by Thomas Burkett and William Thompson (corrected by the check), the Defence's class as built (stern photograph): the lower tier closed, nine lights across; above it **an open balcony with a lattice balustrade across the stern**, before a set-back upper tier of about seven lights with arched lights at the corners; a taffrail crowded with carved figures and **three lanterns**; "BELLONA" on a carved band under the lower tier; the counter with two lidded stern ports either side of the rudder. Quarter galleries of two tiers, three lights each, with a lattice band between them. The museum's entry also lists the three stern lanterns and a skylight on the poop.
- **The museum's catalogue** of an undated stern-board drawing for a 74 or a large two-decker says that if it shows the stern galleries closed it would date to the 1790s, "when the process of enclosing the sterns started" [rmg-zaz6873]. The Victory's were closed in at her repair of 1800–03 (`../../victory-hull.md` §4.4).
- **The Bellerophon in 1815** (Chalon, *Scene in Plymouth Sound*, painted 1816) [rmg-bhc3227]: in broadside, her quarter gallery shows two tiers of lights; the stern itself is not seen.
- **Widths (measured, low):** the transom at the height of the greatest-breadth line is 0.67 of the greatest half-breadth (B9), about 9.9 m across; the body plan's aftermost section tops out at about +8.3 m with a half-breadth of 54 px, about **7.4 m across** (0.51 of the moulded breadth).
Confidence: medium for two tiers, the lights and the quarter galleries; low for the balcony in 1805 (ruling R3).

### B11. The head

- **The 1788 draught** [rmg-zaz1102]: two main headrails and a top rail sweep from the bow, below the cathead, forward and up to the stem head; head timbers between them; the figure is not drawn. The head's knee reaches x 1230, **5.3 m forward of the stem's rabbet**, at about +6 m; the stem head about +6.1 m. Catheads at x 1130 to 1136 (**52.4 m**, **+6.6 m**). Two hawse holes a side at x 1144 to 1155 (about **53.1 and 53.8 m**, **+2.3 m**). The bowsprit stub rises at **27°** (traced over 70 px; ±1°).
- **The upper deck plan** [rmg-zaz1106]: the deck is closed by a **round bow** carried to the stem; across it at about 52.4 m a row of stanchions (a light partition), with a half-round projection at each side, the round-houses. **The inboard profile** [rmg-zaz1103]: a vertical partition from the upper deck to the forecastle at about 52.6 m. **The quarterdeck and forecastle plan** [rmg-zaz1107]: the forecastle ends in a straight edge across at about 52.5 m. So the forecastle's fore end stands about a metre inside the stem, over the round bow; there is no full-height flat bulkhead like the Victory's.
- **The rigged model** [rmg-slr0577], bow photographs: headrails sweeping up to a **full-length standing figure of Mars** with a plumed helmet, sword and round shield; the head gratings; the two round-houses at the head's after corners; the catheads at the forecastle's corners. Scaled by the model's lower ports (14.2 px to the metre on the broadside photograph), the figure stands about **4 m** from the knee to the helmet, from about +2.5 to +6.5 m. The model's bowsprit rises at about 30–32° in the broadside view.
Confidence: medium (draught, plans and model agree on the form; the figure's size from one photograph).

### B12. The channels

- **The 1788 draught** [rmg-zaz1102]: the main and fore channels' deadeyes stand at y 101 to 107, **at the top of the side, above the upper-deck ports**; the chain plates run down across the upper-deck strake, between the ports, to the line of the lower ports' tops. Deadeyes: main from x 623 to 717 (17.4 to 23.8 m, ten deadeyes, the last abreast the main mast), fore from x 987 to 1066 (42.3 to 47.8 m, seven deadeyes), mizzen from x 428 to 491 (4.0 to 8.4 m). The channels' boards run about half a metre beyond the end deadeyes: **main 16.9 to 24.4 m, fore 41.9 to 48.2 m, mizzen 3.5 to 8.6 m** (corrected by the check: the aftmost fore deadeyes, rings centred at about x 987 and 995, were missed). The mizzen channel lies at y 88 to 95, **about +6.1 m**, above the quarterdeck ports.
- **The rigged model** [rmg-slr0577] and **the block model** [rmg-slr0571]: the same, the main channel a dark ledge just above the upper-deck ports with the chain plates between them, the mizzen channel above the quarterdeck ports.
- **Slade's design of 1758** [rmg-zaz1357]: the deadeyes stand at y 86 to 94, above the upper-deck ports (y 101 to 117), with the chains running down between them to the lower ports' tops: the same arrangement. **The Bellona model of 1759** [rmg-slr0338] (corrected by the check): the museum's entry says the three channels are shown above the two principal gun decks, and the photographs show it. A contemporary model of another 74 of about 1760 (the Hercules or the Thunderer of 1760) has them raised above the upper gun deck too, which its entry calls a noticeable feature [rmg-slr0310].
- So British 74s had their channels above the upper-deck ports from about 1758. The Victory, a three-decker, had hers moved up only in 1800–03 (`../../victory-rig.md` §3); that change does not apply to the 74s.
Confidence: high.

### B13. The masts' places and heels (measured)

- **ZAZ1102** [rmg-zaz1102]: the mast stubs drawn above the rail stand at x 495 (mizzen), 716 (main) and 1065.5 (fore): **8.63, 23.78 and 47.72 m** from the AP. The distances between them on the inboard profile (x 278, 574, 1043) and on the quarterdeck plan (x 322.5, 627.5, 1115) agree within 0.25 m.
- **Steel's rule** (1794, p. 1, as `../../victory-rig.md` §1.4 gives it): fore 1/9, main 5/9 and mizzen 17/20 of the gun deck abaft the stem. For 176 ft that is 47.69, 23.84 and 8.05 m from the AP. The Mars follows it, the mizzen 0.6 m further forward.
- **Heels** (ZAZ1103 [rmg-zaz1103], with its load waterline placed as in B5): main mast on its step at y 298, **−4.27 m**; fore at y 292, **−3.96 m**; mizzen at y 282, **−3.45 m**, down in the hold. Steel's 1797 rule makes a 74's mizzen six-sevenths of the main mast, and his table's 95 ft is that full length, a mizzen stepped in the hold; but his text adds that stepping it on the lower deck, with the depth in the hold taken off, was then the general practice of the Royal Navy [steel-1797, p. 81]. So the Mars's profile, not Steel, is the evidence for her heel in the hold; a mizzen on the lower deck would put her mizzen top about 0.6 m lower (corrected by the check).
- **Rake:** the Defiance's master in 1796: the foremast nearly upright, the main and mizzen raked aft [wp-defiance]. Numbers not found; `victory-rig.md` §1.5 suggests main about 2° and mizzen about 3.5°.
Confidence: medium.

### B14. Steel's tables of masts and yards

- **Steel, *The Elements and Practice of Rigging and Seamanship* (1794), vol. 1, p. 49**, "Names of the Masts and Yards" for the Royal Navy, column "74 Guns. 1799 Tons" [steel-1794]. I read it on the scan of the page kept by the Maritime Park Association. It has only one 74, of 1,799 tons, not one of about 1,700.
- **Steel, *The Art of Making Masts, Yards, Gaffs, Booms, Blocks and Oars* (1797), p. 90**, the same kind of table, column "74 Guns. 1800 Tons" [steel-1797]. I read it on the archive.org scan.

Lengths (ft-in and metres) and diameters (inches); where 1797 differs it is given after a slash:

| Spar | 1794 | Metres | Diameter |
|---|---|---|---|
| Main mast | 111 ft | 33.83 | 37 |
| Main topmast | 66 ft | 20.12 | 19¾ |
| Main topgallant mast | 33 ft | 10.06 | 11¼ |
| Fore mast | 98 ft 6 in | 30.02 | 32¾ |
| Fore topmast | 58 ft 8 in | 17.88 | 19¾ |
| Fore topgallant mast | 29 ft 4 in | 8.94 | 9½ or 9¾ |
| Mizzen mast | 95 ft | 28.96 | 22¼ |
| Mizzen topmast | 49 ft | 14.94 | 13½ |
| Mizzen topgallant mast | 24 ft 6 in | 7.47 | 8⅛ |
| Bowsprit | 67 ft 6 in | 20.57 | 35 |
| Jib-boom | 50 ft 4 in | 15.34 | 14½ |
| Main yard | 97 ft / 99 ft | 29.57 / 30.18 | 23 |
| Main topsail yard | 70 ft / 72 ft | 21.34 / 21.95 | 15 |
| Main topgallant yard | 46 ft 6 in | 14.17 | 9½ |
| Main royal yard | 35 ft / 28 ft | 10.67 / 8.53 | 7½ |
| Fore yard | 85 ft | 25.91 | 20 |
| Fore topsail yard | 62 ft / 63 ft | 18.90 / 19.20 | 13 |
| Fore topgallant yard | 40 ft 6 in | 12.34 | 8¼ |
| Fore royal yard | 31 ft / 25 ft | 9.45 / 7.62 | 6½ |
| Mizzen yard (the old lateen-style yard) | 84 ft | 25.60 | 15½ |
| Crossjack yard | 62 ft | 18.90 | 13 |
| Mizzen topsail yard | 47 ft | 14.33 | 9¼ |
| Mizzen topgallant yard | 31 ft 6 in | 9.60 | 6⅛ |
| Mizzen royal yard | 23 ft | 7.01 | 4⅞ |
| Spritsail yard | 62 ft | 18.90 | 13 |
| Spritsail topsail yard | 40 ft 6 in | 12.34 | 8¼ |
| Lower studding-sail boom / yard | 53 ft 9 in / 31 ft | 16.38 / 9.45 | 10¾ / 6¼ |
| Main topmast studding-sail boom / yard | 48 ft 6 in / 27 ft 3 in | 14.78 / 8.31 | 9¾ / 5½ |
| Main topgallant studding-sail boom / yard | 35 ft / 20 ft | 10.67 / 6.10 | 7 / 4 |
| Fore topmast studding-sail boom / yard | 42 ft 6 in / 24 ft 6 in | 12.95 / 7.47 | 8½ / 5 |
| Fore topgallant studding-sail boom / yard | 31 ft / 17 ft 9 in | 9.45 / 5.41 | 6¼ / 3½ |
| Ensign staff | 40 ft | 12.19 | 6½ |
| Jack staff | 18 ft | 5.49 | 4½ |

Fractions in the scans are small; a few diameters may be off by a quarter inch. Neither table has a driver boom, a gaff or royal masts (the royals set on the topgallants' poles, as on the Victory).

Steel's rules, 1797, pp. 81–84 [steel-1797]:
- the main mast is half the sum of the lower deck's length and the extreme breadth; his example: a 74 of 176 ft and 48 ft 8 in gives 112 ft 4 in (the table's 111 ft is the 1,800-ton ship);
- fore mast eight-ninths of the main; a 74's mizzen six-sevenths, stepped in the hold; main topmast three-fifths of the main mast; fore topmast eight-ninths and mizzen topmast three-quarters of the main topmast; topgallant masts half their topmasts;
- a 74's bowsprit three-fifths of the main mast (66 ft 7 in; the table 67 ft 6 in);
- main yard eight-ninths of the main mast, corrected in the book's errata to seven-eighths for ships of 100 to 74 guns; the fore yard seven-eighths of the main yard; the main topsail yard five-sevenths of the main yard; topgallant yards of a 74 two-thirds of their topsail yards; royal yards half the topsail yards;
- **the driver boom as long as the main topsail yard; gaffs five-eighths of their booms.**

Confidence: high for the tables as printed; medium as the 1805 rig (ruling R4).

### B15. Heights of the rig (reconstruction)

Method: as `../../victory-rig.md` §1.3. Each lower mast stands on its heel (B13); its head is 5 inches a yard of the mast's length for the main and fore, 4 for the mizzen; topmasts' heads 4 inches a yard (main, fore) and 3½ (mizzen); the main and fore topmasts have a block of 1½ diameters below the trestle-trees; topgallants rise from the topmasts' crosstrees, 0.903 of their length to the stop (the Victory's ratio), with a pole of two-thirds of that above, and a truck of 0.3 m. Lower yards slung 1.5 m under the tops, topsail yards hoisted 0.3 m under the crosstrees, topgallant yards 0.6 m under the stop, royal yards about 1 m under the truck. Masts from the 1794 table.

| Above the LWL (m) | Main | Fore | Mizzen |
|---|---|---|---|
| Heel | −4.3 | −4.0 | −3.45 |
| Lower yard, slung | 23.3 | 20.4 | 20.8 (crossjack) |
| Top (trestle-trees) | 24.9 | 21.9 | 22.3 |
| Lower cap | 29.6 | 26.1 | 25.5 |
| Topsail yard, hoisted | 41.7 | 36.7 | 35.5 |
| Topmast crosstrees | 42.0 | 37.0 | 35.8 |
| Topmast cap | 44.2 | 39.0 | 37.2 |
| Topgallant yard, hoisted | 50.5 | 44.5 | 41.9 |
| Topgallant stop | 51.1 | 45.1 | 42.5 |
| Royal yard, hoisted | 56.3 | 49.7 | 46.2 |
| Truck | 57.4 | 50.8 | 47.3 |

The main truck is 0.95 of the Victory's (60.2 m). The mizzen top comes out 0.4 m above the fore top; the rigged model shows them level within half a metre, so draw them level. The rigged model's tops stand 1 to 2 m lower than this reconstruction, but its photograph is not a measured elevation and a design model's spars need not be the Navy's.
Confidence: low-medium.

### B16. French-built ships and French lines

- **Spartiate** (Toulon, 1797) and **Belleisle** (Rochefort, 1794, launched as the Marat and renamed Formidable in May 1795) (corrected by the check) were Sané's Téméraire class [wp-spartiate, wp-belleisle], the same design as the French 74 of part 1. Their hulls were French; how far British refits changed their sterns, heads and upper works was not found. Draw them on the French 74 in British paint (the part-1 hull, `french.ts`).
- **Achille** (Gravesend, 1798) was built in Britain to the lines of the Pompée, a Sané 74 taken in 1793 [wp-achille, wp-pompee-class]: 182 ft 2 in × 49 ft against the Sané 74's 183 ft 4 in × 48 ft 9 in. Her hull's form is the French 74's. Her upper works were built in a British yard; whether they followed the French model (stern, head, channels) was not found. The French 74's hull with British paint is the closest faithful option; British stern and head would be a licence either way.
- **Leviathan** and **Minotaur** (Courageux class, French lines of 1753) and **Ajax** (French lines of 1747, lengthened 11 ft): French hulls of an earlier generation, not Sané's, built and fitted in British yards. Draw them on the British 74, at their own lengths, as a licence.
- **Swiftsure** (French) and **Berwick** (French): Slade's Elizabeth class, the smallest British 74s at the battle, in French hands since 1801 and 1795. How they looked in French service was not found (part 1, A1). Draw them on the British 74 at about 0.96 of its length (0.959 and 0.957) (corrected by the check), in French paint; Slade's section and the open balcony suit them best (R3, R6).

### B17. Paint met in passing (not researched here)

- Chalon's painting of the Bellerophon in Plymouth Sound in 1815 [rmg-bhc3227] shows her black with two broad yellow-ochre bands along the port tiers, ten years after the battle.
- The Mars's two models [rmg-slr0577, rmg-slr0571] and the Bellona model [rmg-slr0338] are varnished or yellow above a black wale, with friezes in colour: the finish of models and of the 1760s–90s, not evidence for 1805.

## Not found

- **Each ship's stern in 1805:** which had open galleries and which closed. Stand-in: the Mars type closed (her model); an open balcony in front of the upper tier as a licence for the older ships (Defence, Bellerophon, Defiance, Thunderer, Orion, and the two in French hands), as Slade's 74 was built (the Bellona model) and as the 1794 print shows.
- **The topsides of the Arrogant, Elizabeth, Culloden and Canada classes.** Stand-in: Slade's Bellona section (B8a) for all the older ships. Found by the check on their own draughts: they fall in like the Bellona's, 0.77 to 0.80 at the top of the side, so the stand-in is now documented (corrected by the check).
- **Quarterdeck, forecastle and poop ports in 1805** for any one ship. Stand-in: 6 or 7, 2 and 3 a side. Found in part by the check: Winfield's 1805 armaments, through threedecks, give the Mars 14 pieces on the quarterdeck, 4 on the forecastle and none on the poop, and six poop carronades to the Conqueror, Achille, Revenge, Colossus and Swiftsure; so 7, 2 and 3 a side, the poop ports on those five only (corrected by the check).
- **The upper-deck port count of the 28-gun ships** (14 a side expected). Stand-in: 14.
- **Gangways in 1805:** whether the waist had been narrowed by wider gangways. Stand-in: the 1789 plan's narrow gangways, with the boats over the waist.
- **A documented load draught for the Mars.** Stand-in: the draught's own load line, 6.45 m, with a trim of about 0.6 m by the stern.
- **Spanker boom and gaff lengths for a 74 in 1805**, and the **flying jib-boom.** Stand-in: Steel's rules (boom 70 ft, gaff 44 ft); the flying jib-boom as `victory-rig.md` §2, scaled by 0.9. Steel's 1797 rule for a "flying jib-boom", five-sevenths of the bowsprit (48 ft 2 in for the 74), is close to his table's jib-boom (50 ft 4 in) and seems to name that spar, not a third one (corrected by the check).
- **Mast rake** in degrees for a 74. Stand-in: `victory-rig.md` §1.5.
- **The Mars's figurehead in 1805** and its paint. Stand-in: the model's full-length Mars, about 4 m.
- **Lanterns:** the 1794 print shows three on the taffrail, the model none. How many a private ship and a flagship carried was not found.
- **Draughts of the other classes** (Slade's 168-ft 74, the Courageux, the Henslow ships of 1800–05) were not measured. Stand-in: the Mars's shares for all. The check measured their midship sections at the top of the side (the Arrogant, Elizabeth, Thunderer, Canada, Courageux, Ajax and Revenge draughts; table in `british-74.check.md`); their plans, ports and sterns were not measured (corrected by the check).
- **Lavery's and Winfield's books** were not seen; their figures come through Wikipedia. Steel's *Elements and Practice of Naval Architecture* (1805) and his *Shipwright's Vade-Mecum* (1805), which has a plate of a 74's draught, were found on archive.org and in the Science Museum Group's catalogue but not read.

## Sources

- **wp-ships**: English Wikipedia, the ships' pages, raw text read 19 November 2026; dimensions cite Winfield (2007, 2008) and Lavery vol. 1:
  - <https://en.wikipedia.org/wiki/HMS_Defence_(1763)>
  - <https://en.wikipedia.org/wiki/HMS_Bellerophon_(1786)> (Winfield 1714–1792 p. 51)
  - <https://en.wikipedia.org/wiki/HMS_Defiance_(1783)> (**wp-defiance**: quotes the master's report of 1796 from *The United Service Magazine*, 1844, p. 98)
  - <https://en.wikipedia.org/wiki/HMS_Orion_(1787)> (Lavery p. 181)
  - <https://en.wikipedia.org/wiki/HMS_Thunderer_(1783)>
  - <https://en.wikipedia.org/wiki/HMS_Leviathan_(1790)> (Lavery p. 180)
  - <https://en.wikipedia.org/wiki/HMS_Minotaur_(1793)> (Lavery p. 180)
  - <https://en.wikipedia.org/wiki/HMS_Swiftsure_(1804)> (**wp-swiftsure1804**)
  - <https://en.wikipedia.org/wiki/HMS_Mars_(1794)> (**wp-mars**; Lavery p. 184; Winfield 2004 p. 39)
  - <https://en.wikipedia.org/wiki/HMS_Conqueror_(1801)> (**wp-conqueror**)
  - <https://en.wikipedia.org/wiki/HMS_Colossus_(1803)> (**wp-colossus**; Lavery pp. 184–185)
  - <https://en.wikipedia.org/wiki/HMS_Revenge_(1805)> (**wp-revenge**; Lavery p. 184)
  - <https://en.wikipedia.org/wiki/HMS_Achille_(1798)> (**wp-achille**; Lavery p. 185)
  - <https://en.wikipedia.org/wiki/HMS_Ajax_(1798)>
  - <https://en.wikipedia.org/wiki/HMS_Spartiate_(1798)> (**wp-spartiate**)
  - <https://en.wikipedia.org/wiki/HMS_Belleisle_(1795)> (**wp-belleisle**)
  - <https://en.wikipedia.org/wiki/HMS_Swiftsure_(1787)> (the French Swiftsure; Lavery p. 179)
  - <https://en.wikipedia.org/wiki/HMS_Berwick_(1775)> (the French Berwick; Winfield 2008 p. 48)
- **wp-classes**: English Wikipedia, class pages:
  - <https://en.wikipedia.org/wiki/Mars-class_ship_of_the_line> (**wp-mars-class**; Winfield pp. 36–37)
  - <https://en.wikipedia.org/wiki/Ajax-class_ship_of_the_line> (**wp-ajax-class**; Winfield p. 39)
  - <https://en.wikipedia.org/wiki/Pomp%C3%A9e-class_ship_of_the_line> (**wp-pompee-class**; Winfield p. 66)
  - <https://en.wikipedia.org/wiki/Courageux-class_ship_of_the_line> (**wp-courageux-class**; Winfield p. 68)
  - <https://en.wikipedia.org/wiki/Swiftsure-class_ship_of_the_line> (**wp-swiftsure-class**; Winfield p. 76; armament with poop carronades)
  - <https://en.wikipedia.org/wiki/Bellona-class_ship_of_the_line> (**wp-bellona-class**)
  - <https://en.wikipedia.org/wiki/Arrogant-class_ship_of_the_line>, <https://en.wikipedia.org/wiki/Elizabeth-class_ship_of_the_line>, <https://en.wikipedia.org/wiki/Culloden-class_ship_of_the_line>, <https://en.wikipedia.org/wiki/Canada-class_ship_of_the_line>
- **wp-bom**: English Wikipedia, "Builder's Old Measurement": the tonnage rule uses the greatest breadth. <https://en.wikipedia.org/wiki/Builder%27s_Old_Measurement>
- **rmg-zaz1101**: Royal Museums Greenwich, ZAZ1101, Mars (1794) and Centaur (1797), proposed draught, 6 March 1788, John Henslow, 1:48, sheet 575 × 1768 mm. <https://www.rmg.co.uk/collections/objects/rmgc-object-80892>
- **rmg-zaz1102**: RMG, ZAZ1102, Mars and Centaur, body plan, sheer lines and half-breadth for building, 27 September 1788, 1:48, sheet 615 × 1827 mm. <https://www.rmg.co.uk/collections/objects/rmgc-object-80893> (image used: <https://collections.rmg.co.uk/media/510/960/j2993.jpg>)
- **rmg-zaz1103**: RMG, ZAZ1103, Mars and Centaur, inboard profile ("Profile Draught of the Inboard Works of the Mars 74 Guns building in His Majesty's Yard at Deptford"), 27 January 1789, 1:48, sheet 438 × 1365 mm. <https://www.rmg.co.uk/collections/objects/rmgc-object-80894> (image <https://collections.rmg.co.uk/media/510/963/j2995.jpg>)
- **rmg-zaz1106**: RMG, ZAZ1106, Mars, upper deck, about January 1789, 1:48, sheet 368 × 1269 mm. <https://www.rmg.co.uk/collections/objects/rmgc-object-80897> (image <https://collections.rmg.co.uk/media/510/972/j2996.jpg>)
- **rmg-zaz1107**: RMG, ZAZ1107, Mars, quarterdeck and forecastle, about January 1789, 1:48, sheet 369 × 1305 mm. <https://www.rmg.co.uk/collections/objects/rmgc-object-80898> (image <https://collections.rmg.co.uk/media/510/975/j2998.jpg>)
- **rmg-zaz1108**: RMG, ZAZ1108, Mars, ballast as stowed during her Middling Repair at Plymouth, September 1802 to April 1803. <https://rmg.co.uk/collections/objects/rmgc-object-80899>
- **rmg-slr0577**: RMG, SLR0577, Mars (1794), block model "decked and equipped, pierced for gunports", with upper works and rigging, before 1794, 1:48. Photographs: broadside, bow and stern three-quarters, bow detail. <https://www.rmg.co.uk/collections/objects/rmgc-object-66538> (images <https://collections.rmg.co.uk/media/576/319/l2454_001.jpg>, <https://collections.rmg.co.uk/media/576/322/l2454_002.jpg>, <https://collections.rmg.co.uk/media/576/325/l2454_003.jpg>, <https://collections.rmg.co.uk/media/576/328/l2454_004.jpg>)
- **rmg-slr0571**: RMG, SLR0571, Mars (1794), contemporary solid block model, 1794, 1:48. <https://www.rmg.co.uk/collections/objects/rmgc-object-66532> (images <https://collections.rmg.co.uk/media/529/31/f8861_001.jpg>, <https://collections.rmg.co.uk/media/529/37/f8861_003.jpg>)
- **rmg-zaz1357**: RMG, ZAZ1357, Dragon, Superb and Bellona (all 1760), Slade's Bellona class, body plan, sheer lines and half-breadth, about February 1758, 1:48, sheet 538 × 1660 mm. <https://www.rmg.co.uk/collections/objects/rmgc-object-81148> (image <https://collections.rmg.co.uk/media/504/802/j3099.jpg>)
- **rmg-slr0338**: RMG, SLR0338, Bellona (1760), full hull model on its launching slip, made in 1759 by Thomas Burkett and William Thompson (corrected by the check), 1:38.4; the entry describes the closed black wale, lids red inside, three channels above the two gun decks, the poop's skylight and three stern lanterns. <https://www.rmg.co.uk/collections/objects/rmgc-object-66299> (photographs used: stern <https://collections.rmg.co.uk/media/314/961/c1099.jpg>, port quarter <https://collections.rmg.co.uk/media/500/752/d7827.jpg>, broadside from the quarter <https://collections.rmg.co.uk/media/341/32/c1100.jpg>)
- **rmg-slr0310**: RMG, SLR0310, a 74 of about 1760 (the Hercules or the Thunderer of 1760), Navy Board model, 1:48; its note on the raised channels. <https://www.rmg.co.uk/collections/objects/rmgc-object-66271>
- **rmg-pad7475**: RMG, PAD7475, "The Stern & Quarter of a seventy four Gun Ship", aquatint, Robert Laurie & James Whittle, 1794, plate 5 of a set. <https://www.rmg.co.uk/collections/objects/rmgc-object-111626> (image <https://collections.rmg.co.uk/media/322/793/pu7475.jpg>)
- **rmg-zaz6873**: RMG, ZAZ6873, stern board decoration for an unnamed third rate or large two-decker, undated; its note on the enclosing of sterns in the 1790s. <https://www.rmg.co.uk/collections/objects/rmgc-object-86664>
- **rmg-bhc3227**: RMG, BHC3227, John James Chalon, *Scene in Plymouth Sound in August 1815: The 'Bellerophon' with Napoleon Aboard*, 1816. <https://www.rmg.co.uk/collections/objects/rmgc-object-14700>
- **steel-1794**: David Steel, *The Elements and Practice of Rigging and Seamanship* (London, 1794), vol. 1, p. 49, table of masts and yards in the Royal Navy, scan kept by the Maritime Park Association. <https://web.archive.org/web/20151222192448/http://www.maritime.org/doc/steel/large/pg049.htm> (ECCO scan of the volume: <https://archive.org/details/bim_eighteenth-century_the-elements-and-practic_steel-david_1794_1>)
- **steel-1797**: [David Steel], *The Art of Making Masts, Yards, Gaffs, Booms, Blocks, and Oars, as Practised in the Royal Navy* (London, 1797), pp. 81–84 (proportions), p. 90 (table of masts and yards in the Royal Navy), errata. <https://archive.org/details/isbn_9781171459446> (table leaves: <https://archive.org/download/isbn_9781171459446/page/n107_w1600.jpg>, <https://archive.org/download/isbn_9781171459446/page/n108_w1600.jpg>)
- **smg-msl0031** (found, not read): Science Museum Group, MSL/0031, sheer, half-breadth and body plans of a seventy-four, Steel, 1805, *The Shipwright's Vade-Mecum*, plate 1. <https://collection.sciencemuseumgroup.org.uk/documents/aa110067673/ship-plan-depicting-sheer-draught-half-breadth-and-body-plans-of-a-seventy-four-gun-ship>
- **threedecks** (added by the check): threedecks.org, ship and class pages giving Winfield's figures (dimensions, tonnage, armament by date), read 19 November 2026; for example the Mars <https://threedecks.org/index.php?display_type=show_ship&id=5283>, the Defiance <https://threedecks.org/index.php?display_type=show_ship&id=3848>, the Swiftsure of 1804 <https://threedecks.org/index.php?display_type=show_ship&id=7043>; the full list is in `british-74.check.md`.
- **rmg-zaz1142** (added by the check): RMG, ZAZ1142, the Arrogant class's lines, January 1759, used later for the Defence (1763) and the Bellerophon (1786) among others, 1:48. <https://www.rmg.co.uk/collections/objects/rmgc-object-80933>
- **rmg-zaz1078** (added by the check): RMG, ZAZ1078, the Elizabeth class's lines, about March 1766, with alterations for the Berwick, Defiance and Swiftsure (1787), 1:48. <https://www.rmg.co.uk/collections/objects/rmgc-object-80869>
- **rmg-zaz0969** (added by the check): RMG, ZAZ0969, lines for the Thunderer (1783) and six sisters, April 1770, 1:48. <https://www.rmg.co.uk/collections/objects/rmgc-object-80760>
- **rmg-zaz0702** (added by the check): RMG, ZAZ0702, lines for the Majestic, Orion and Captain, from the Canada's draught, August 1781, 1:48. <https://www.rmg.co.uk/collections/objects/rmgc-object-80493>
- **rmg-zaz0982** (added by the check): RMG, ZAZ0982, lines for the Colossus (1787), Leviathan, Carnatic and Minotaur, on the captured Courageux's lines, February 1782, 1:48. <https://www.rmg.co.uk/collections/objects/rmgc-object-80773>
- **rmg-zaz0688** (added by the check): RMG, ZAZ0688, lines with a scroll head for the Ajax and Kent (1798), September 1795, 1:48. <https://www.rmg.co.uk/collections/objects/rmgc-object-80479>
- **rmg-zaz1231** (added by the check): RMG, ZAZ1231, lines with a scroll head for the Revenge (1805), 26 November 1796, Henslow and Rule, 1:48. <https://www.rmg.co.uk/collections/objects/rmgc-object-81022>
- **rmg-zaz0701** (added by the check; catalogue only): RMG, ZAZ0701, lines with a pencil scroll head for the Conqueror (1801), 7 May 1795, Henslow. <https://www.rmg.co.uk/collections/objects/rmgc-object-80492>
- **steel-1794-text** (added by the check): the OCR text of the archive.org scan of Steel 1794, vol. 1, pp. 1–2 (the masts' places, the bowsprit's "nearly thirty-six degrees"). <https://archive.org/details/bim_eighteenth-century_the-elements-and-practic_steel-david_1794_1>
- **steel-1797-text** (added by the check): the OCR text of the archive.org scan of Steel 1797, pp. 81–85 and the errata. <https://archive.org/details/isbn_9781171459446>

## Rulings

- **R1. The type: the Mars, not the median Courageux nor Slade's commonest 168-ft design.** The Courageux class sits on the fleet's median size but is a copy of a French hull. Slade's family is the commonest single design (three British ships and two in French hands) but is the smallest and the oldest, and its 1805 fittings were not found. The Mars is British, in the middle of the range (2% from the median), shares the common proportion, and is the only 74 of the battle with a full set of plans and a rigged model. The size differences, 4 to 5% at most, can be carried by a length factor.
- **R2. Load waterline: the draught's heavy green line.** It is the highest waterline, drawn heavier than the others and level along the keel, 6.4 to 6.5 m above the keel's bottom in both the sheer and the body plan; the Defiance's service draught of 1796 (mean 6.53 m) agrees.
- **R3. Stern: closed for the type; the open upper gallery a licence for the older ships.** The Mars's own model shows a closed stern. Slade's 74 was built with an open balcony before the upper tier (the Bellona model, 1759), and a print of 1794 still shows one on a 74 (corrected by the check). The museum dates the enclosing of sterns from the 1790s, and the Victory's was closed in 1803. The Mars was designed in 1788 and repaired in 1802–03, so closed is likelier for her; for the ships built before 1790 either is possible, and nothing found says which. The balcony would also mark them apart from the French 74's closed stern. Which way each went is for the owner.
- **R4. Spars: Steel's 1794 table, the 1797 table as a variant.** Both are Steel's tables of the Royal Navy, for a 74 of the Mars's size, and give the same masts, bowsprit and jib-boom. They differ in four yards: the 1797 table makes the main yard 99 ft (8/9 of the main mast), the main topsail yard 72 ft, the fore topsail yard 63 ft, and the royal yards 28 and 25 ft. Steel's own errata of 1797 correct the main-yard rule to seven-eighths of the main mast for ships of 100 to 74 guns, which gives the 1794 table's 97 ft; and the 1794 royals are the rule's half of the topsail yards. So the 1794 table follows Steel's rules and the 1797 one does not. The differences are 2 to 3% except for the royals. Use 1794; the 1797 royals are the alternative if the royals look too big.
- **R5. Rig heights: reconstructed, not measured.** No elevation of a 74's rig was measured. The heights in B15 follow Steel's rules on the measured heels, the method used for the Victory, so the two ships are drawn on the same footing.
- **R6. Two sections, if the drawing can carry them.** The Mars's section (B8) suits the six newer British designs and the three ships of French lines drawn on the British hull. Slade's section (B8a), falling in about 1.65 m a side by the waist rail against the Mars's 1.1 m, suits the Defence, Bellerophon and Defiance and the two in French hands, and is the closest documented form for the Thunderer and Orion. If the drawing carries only one British section, the Mars's is the type's, and the older ships' greater tumblehome is the licence. The class draughts confirm the split: at the top of the side the Slade classes measure 0.76 to 0.78, the Thunderer's 0.80 and the Orion's 0.79, against the Mars's 0.86 and the Revenge's 0.90. The Leviathan, Minotaur and Ajax measure 0.82, midway; the Mars's section stays their stand-in, a licence of about 0.3 m a side at the rail (corrected by the check).
- **R7. The after perpendicular and the scale of the 1788 draught (added by the check).** Two readings. (a) The note's: the sheet-size scale, 14.60 px/m, with the AP at x 369 and the stem's rabbet at x 1152, 783 px for 176 ft. (b) The check's: the draught's own scale bar, 22.0 px for each 5 ft, 14.44 px/m, so 176 ft is 774 px; at the gun deck's height x 369 is the sternpost's after face, and the post's rabbet runs at x 379.5, 772.5 px from x 1152. Reading (b) makes every height 1.1% greater (the waist rail +5.09 m, the load waterline 6.48 m above the keel's bottom) and puts the features 0.1 to 0.7 m nearer the AP, most at the stern (the mizzen at 8.0 m instead of 8.6 m, the fore mast at 47.5 m instead of 47.7 m). Chosen: keep the note's figures. The differences are about 1% of the length, inside the stated errors, and the masts stand within 0.6 m of Steel's rule either way. If the drawing is ever matched to the draught itself, use (b).
- **R8. The Ajax's upper tier: 30 or 28 guns (added by the check).** Her ship and class pages give 30 × 24-pdr, citing Winfield p. 39; threedecks, also from Winfield, gives 28 × 24-pdr at her launch and in 1804. Her draught (ZAZ0688) shows 15 or more upper ports a side, but the count is uncertain at web resolution. Chosen: 15 ports a side, as the note has it. The ports show, not the guns, and a tier can have more ports than guns, as the French 74's lower tier had (`../ship-forms.md` R2).
