import type { ShipNotes } from "./lib/ships.ts";

/**
 * The cards' one-line notes, by ship id: the lines the research's data
 * cannot give by itself. Each is one sentence in our own words, from the
 * ship's entry in docs/research/trafalgar-order-of-battle.md (its variants
 * and notes) and the note's sections on the columns and the line; no
 * source keys or pages (the data names the sources beside each line).
 * Which ships need which line is fixed by the owner's rules, and
 * `npm run data:ships` refuses a missing or a stray one:
 * - place: the doubt about her place, on the ships of the British columns'
 *   tails (the weather column from its fourth ship, the lee column from its
 *   eighth) and on every ship of the line whose place the research holds
 *   below high confidence;
 * - guns: only on the ships of the line whose guns the sources give
 *   differently (the card shows her guns by rate);
 * - casualties: on every ship whose killed and wounded are not known;
 * - afterwards: where her later career is not known and she was not lost.
 * The frigates and small craft have no cards in the first version, so no
 * place or guns lines.
 */

const BRITISH_SMALL_CRAFT =
  "No figure found: Collingwood's returns of killed and wounded list only the ships of the line.";
/** Collingwood's returns of killed and wounded, as the research cites them. */
const RETURNS = {
  casualties: ["navchron14 pp. 436-438", "nicolas7 pp. 222-224"],
} as const;
const ALLIED_SMALL_CRAFT =
  "None reported, in her own report or in any other source read.";

export const SHIP_NOTES: Readonly<Record<string, ShipNotes>> = {
  // Nelson's column (the weather column).
  victory: {
    guns: "Rated at 100 guns in the lists of 1805; James counts 102 actually mounted, two of them 68-pounder carronades, and the popular 104 is a later count.",
  },
  conqueror: {
    place:
      "Fourth in Collingwood's list and the Britannia's; the Leviathan drew level after noon and went into action ahead of her, and James's order of bearing down has her sixth.",
  },
  leviathan: {
    place:
      "Fifth in Collingwood's list and the Britannia's; from about 11.30 a.m. she crowded sail, passed the Conqueror and went into action fourth, as James's order of bearing down has her.",
  },
  britannia: {
    place:
      "Sixth by her own officer's table, which Corbett accepts; fourth in several plans, fifth in James's order of bearing down, and eleventh in Collingwood's list in the Gazette.",
  },
  ajax: {
    place:
      "Seventh in the Britannia's list and sixth in Collingwood's, which puts the Britannia near the rear; James's order of bearing down has her ninth.",
  },
  orion: {
    place:
      "Eighth in the Britannia's list and seventh in Collingwood's, both with her after the Ajax and before the Agamemnon; James's order of bearing down puts her tenth.",
  },
  agamemnon: {
    place:
      "Ninth in the Britannia's list and eighth in Collingwood's, both after the Orion; the plan Corbett thinks most authentic shows her passing the Britannia, and others put her seventh or tenth.",
  },
  minotaur: {
    place:
      "Tenth in the Britannia's list and ninth in Collingwood's, which puts the Britannia astern of her; both lists, and the Spartiate's log, have her just ahead of the Spartiate.",
  },
  spartiate: {
    place:
      "The last ship in the wake by the Britannia's list and by James; Collingwood's list in the Gazette puts the Britannia after her, though the Britannia was certainly ahead of her.",
  },
  africa: {
    place:
      "Twelfth is a count, not a station; she never sailed in the column's wake and stands last, as in Collingwood's list, while James's order of bearing down has her seventh.",
  },

  // Collingwood's column (the lee column).
  belleisle: {
    guns: "Rated a 74, she mounted 90 guns by James's count, with a full tier of 24-pounders on her main deck; Corbett's undated list gives 96 pieces.",
  },
  mars: {
    place:
      "Her own log, the Belleisle's journal and James put her third; Collingwood's list in the Gazette has her second, the list in the Britannia's journal fourth.",
  },
  tonnant: {
    guns: "Rated an 80, she mounted 90 guns by James's count, with lighter 18-pounders on her main deck because of her age; an undated British list gives 84.",
  },
  dreadnought: {
    place:
      "Eighth by James and Corbett, last in Collingwood's list in the Gazette, and eleventh, thirteenth or fourteenth in others; a slow sailer, she trailed well astern of the Achille.",
  },
  polyphemus: {
    place:
      "Ninth by James, which fits her own log, with the Dreadnought hailing her soon after noon; Collingwood's list in the Gazette has her eighth, other lists up to fourteenth.",
  },
  revenge: {
    place:
      "Tenth by James, eighth to eleventh in other lists; yet sailing well on a line of bearing, she was in action ten minutes after the Royal Sovereign by her journal.",
  },
  "swiftsure-gb": {
    place:
      "Eleventh by James and Newbolt, tenth in Collingwood's list in the Gazette, and left open by Desbrière; her own log gives no detail of how she attacked.",
  },
  defiance: {
    place:
      "Twelfth by James, though by the ships' own clocks the Thunderer, placed after her, opened fire first; other lists range from ninth to fifteenth.",
  },
  thunderer: {
    place:
      "Thirteenth by James, yet by the ships' own clocks she opened fire before the Polyphemus, Dreadnought and Defiance, which would put her about ninth to eleventh.",
  },
  defence: {
    place:
      "Fourteenth by James, which fits her late, slow approach from the north, opening fire over two hours after the Royal Sovereign; Collingwood's list in the Gazette has her eleventh.",
  },
  prince: {
    place:
      "Last into action by her log and most accounts, nearly three hours after the Royal Sovereign; Nelson's order of sailing had her leading the column, Collingwood's list in the Gazette fourteenth.",
  },

  // The allied line about noon, from its van.
  neptuno: {
    guns: "Rated an 80; her British captors and the French line of battle counted 84 guns, and Desbrière 86 with her obusiers.",
  },
  scipion: {
    guns: "Rated a 74; Troude's list sets one figure, 86, against her, the Intrépide and the three-decker Rayo together, while James says many French 74s taken from the combined fleet mounted 82 or 84.",
    sources: { guns: ["troude3 p. 374", "james3 p. 460", "james4 p. 9"] },
  },
  intrepide: {
    sources: {
      casualties: [
        "desbriere-annexes p. 206 (Infernet)",
        "desbriere-annexes p. 207",
        "james3 p. 432",
      ],
    },
    casualties:
      "No reliable figures were found: Infernet reported about half his crew killed or wounded, James nearly two hundred; a roll of 1806 lists 242 dead, later losses included.",
  },
  formidable: {
    guns: "Rated an 80; Troude gives 94 and James 86 for her, though the guns James accounts for at her capture on 4 November, with those lost since Trafalgar, come to 80.",
    sources: { guns: ["troude3 p. 374", "james3 p. 460", "james4 p. 9"] },
    place:
      "Infernet in the Intrépide, next ahead, and the Scipion's journal make her fourth; James and Troude, following Villeneuve's chief of staff far astern, put the Rayo fourth and her fifth.",
  },
  rayo: {
    place:
      "Counted fifth, after the Formidable, because she lay out of the line beside her; James and Troude make her fourth, Villeneuve's chief of staff third, Desbrière's text astern and to leeward.",
    guns: "Ferrer, Fraser and Desbrière count 100 pieces; a Spanish account of 1867 gives 94, probably her long guns alone, and Villeneuve called her a 90 in September 1805.",
  },
  "duguay-trouin": {
    place:
      "Sixth with the Rayo counted in the van, fifth in Desbrière's text, which leaves the Rayo out; she and the Mont-Blanc probably lay nearly abreast.",
  },
  "mont-blanc": {
    sources: { place: ["desbriere-annexes-magendie-sketch"] },
    place:
      "Seventh with the Rayo counted in the van, sixth in Desbrière's text, which leaves the Rayo out; a sketch from the flagship draws her ahead of the Duguay-Trouin.",
  },
  "san-francisco-de-asis": {
    place:
      "Eighth in the lists, though they are not independent; Desbrière reads her own report as putting the Rayo astern of her, which would make her seventh.",
  },
  "san-agustin": {
    guns: "The French line of battle, Collingwood's list, James and Ferrer rate her a 74, a Spanish account of 1851 an 80; modern compilations count 84 to 86 pieces with obusiers.",
  },
  "santisima-trinidad": {
    guns: "The Spanish rated her 136; four small obusiers on the poop made 140, Collingwood's figure, while James and the French line of battle give a round 130.",
  },
  bucentaure: {
    guns: "Rated an 80; Troude gives 94, while James, like modern references, gives the French 80s 86: eighty long guns and six brass carronades on the poop.",
    sources: {
      guns: [
        "troude3 p. 374",
        "james3 p. 460",
        "threedecks:Le Bucentaure (1803)",
      ],
    },
    casualties:
      "No clean battle figures were found: her captain reported nearly 450 killed and wounded, James over 400, and Desbrière's table counts among her dead 65 men lost later in the Indomptable.",
  },
  "neptune-fr": {
    guns: "A regular French 80; Collingwood's list calls her an 84, probably counting her obusiers, and Troude gives 94 in all.",
    sources: { guns: ["troude3 p. 374"] },
  },
  redoutable: {
    place:
      "Her own captain and the flagship's both say she closed up under the Bucentaure's stern; James and Troude, following Villeneuve's chief of staff, make her fifteenth, behind the San Leandro.",
  },
  "san-leandro": {
    place:
      "She lay to leeward near the Neptune while the Redoutable closed up under the flagship's stern; James and Troude, following Villeneuve's chief of staff, make her fourteenth, ahead of the Redoutable.",
    guns: "The French line of battle, Collingwood's list, James and Ferrer rate her a 64, a Spanish account of 1851 a 74; modern compilations count 75 pieces with carronades and obusiers.",
  },
  "san-justo": {
    sources: {
      place: [
        "desbriere p. 209",
        "desbriere-plate-170",
        "desbriere-annexes-magendie-sketch",
      ],
    },
    place:
      "Sixteenth in the lists, but her place is disputed: next to the Santa Ana by her own report, abreast the Bucentaure by Desbrière's text and a sketch from the flagship.",
    guns: "The French line of battle, Collingwood's list, James and Ferrer rate her a 74, a Spanish account of 1851 a 76; modern compilations count 86 or 87 pieces with carronades and obusiers.",
  },
  indomptable: {
    guns: "Rated an 80 in the French line of battle, by James and by Ferrer; Collingwood's list of the allied ships calls her an 84, and Troude gives 94.",
    sources: {
      guns: [
        "navchron14 p. 434",
        "nicolas7 p. 220",
        "troude3 p. 374",
        "ferrer p. 126",
      ],
      casualties: ["desbriere p. 222"],
    },
    casualties:
      "Her papers were lost when she was wrecked, and no period figure for her battle losses has been found; Desbrière's table gives only her officers, 29 killed or drowned.",
  },
  "santa-ana": {
    guns: "The British and French rate her a 112; Ferrer, a letter of Villeneuve's and Desbrière's Spanish table count 120 guns, Gravina 118 while she was fitting out, Lauriston 110.",
  },
  fougueux: {
    casualties:
      "No reliable split of her losses has been found; her second captain reckoned that about three quarters of the men at their stations were killed or wounded, with 682 aboard when she sailed.",
  },
  monarca: {
    guns: "Rated a 74 in every list; James thought it probable that most Spanish ships carried at least four carronades beyond their rating, and modern compilations count 80 or 86 pieces with obusiers.",
    sources: { guns: ["james3 p. 460", "troude3 p. 374"] },
  },
  pluton: {
    casualties:
      "Her captain, Cosmao, reported 280 killed and wounded together, and no split of the total has been found; Desbrière's narrative gives about 200.",
  },
  algesiras: {
    casualties:
      "Two officers aboard disagree: her commander counted about 160 killed and 180 wounded, Magon's aide a hundred-odd killed and 160 wounded; her total lies between about 220 and 340.",
  },
  bahama: {
    place:
      "Her own report puts her next astern of Magon's Algésiras; Ferrer makes her twenty-second, ahead of the Algésiras, but for this squadron his list only repeats the order set on 6 October.",
  },
  aigle: {
    casualties:
      "No split of her losses has been found; Lieutenant Classen, who took charge after her capture, put two thirds of her crew out of action, and James about 270 killed and wounded.",
  },
  "swiftsure-fr": {
    casualties:
      "Her captain, Villemadrin, gave 260 to 300 killed and wounded together, close to Fraser's 255; apart from a few officers, no split between killed and wounded has been found.",
  },
  argonaute: {
    place:
      "Her own officers put her next astern of the French Swiftsure; Troude and Ferrer make her twenty-eighth, behind the Montañés and Argonauta, two Spanish ships reported to leeward of the line.",
    casualties:
      "Her captain's report and her officers' later account give only totals, 190 and 185 killed and wounded; no period split has been found.",
    afterwards:
      "Two accounts conflict: modern registers have her exchanged with Spain for the Vencedor in December 1806, James among Rosily's ships seized by the Spaniards at Cádiz in June 1808.",
  },
  montanes: {
    place:
      "Her journal says she reached the gap astern of the Algésiras, but French and British evidence puts her to leeward near the Argonauta; Ferrer's twenty-fourth only repeats the order set on 6 October.",
    guns: "Collingwood's list, James and Ferrer make her a 74; modern counts give her 76 pieces, ten of them obusiers, which may explain later Spanish ratings of 80 and 84.",
  },
  argonauta: {
    guns: "Rated an 80 by Ferrer, Collingwood's list and James; the French line of battle of 6 October calls her an 84, as does Troude's list of the line.",
    sources: { guns: ["desbriere-annexes p. 124", "troude3 p. 374"] },
    place:
      "The French frigate Hermione and Escaño's plan both put her well to leeward of the line; Ferrer's twenty-sixth, astern of the Algésiras, only repeats the order set on 6 October.",
  },
  "san-ildefonso": {
    guns: "Rated a 74; James gives the captured ship 78 guns, sixteen of them carronades, while modern compilations count 80 or 84 pieces with her obusiers.",
    sources: { guns: ["james3 p. 460"] },
    place:
      "Her place is doubtful: the Argonaute's and the Achille's officers put her between their ships, but James and Troude, following Villeneuve's chief of staff, who was unsure of the rear, make her thirty-first.",
  },
  "achille-fr": {
    place:
      "A survivor, Quiot, called her fourth from the rear, next ahead of the Príncipe de Asturias; James and Troude, who put the Príncipe last, make her thirty-second, Desbrière's table thirty-first.",
    casualties:
      "Her survivors gave only estimates: two ensigns about 480 killed, wounded and drowned, and Quiot nearly 400 out of action before she was abandoned.",
  },
  "principe-de-asturias": {
    place:
      "Her own staff diary names the Berwick and San Juan Nepomuceno astern of her, and the Defiance's log counts her third from the rear; James and Desbrière's table make her last.",
    guns: "The British and French rate her a 112; with her obusiers, Ferrer and Desbrière's Spanish table count 118, Desbrière's own text 100 guns and 10 obusiers, and a modern list 120.",
  },
  berwick: {
    sources: { place: ["desbriere-esp p. 380"] },
    place:
      "Gravina's staff diary puts her astern of his flagship, with the San Juan Nepomuceno last; James and Troude, following Villeneuve's chief of staff, who was unsure of the rear, make her twenty-ninth.",
    casualties:
      "No French return for her has been found; James gives 51 dead counted on her decks by the British boarding officer and, by her surviving officers' account, nearly 200 wounded.",
  },

  // The British frigates and small craft.
  euryalus: { casualties: BRITISH_SMALL_CRAFT, sources: RETURNS },
  phoebe: { casualties: BRITISH_SMALL_CRAFT, sources: RETURNS },
  sirius: { casualties: BRITISH_SMALL_CRAFT, sources: RETURNS },
  naiad: { casualties: BRITISH_SMALL_CRAFT, sources: RETURNS },
  pickle: {
    casualties:
      "None of her small crew was hurt, by Marshall's account; Collingwood's returns of killed and wounded list only the ships of the line.",
    sources: { casualties: [...RETURNS.casualties, "nrs2 pp. 317-319"] },
  },
  entreprenante: { casualties: BRITISH_SMALL_CRAFT, sources: RETURNS },

  // The French frigates and brigs.
  cornelie: { casualties: ALLIED_SMALL_CRAFT },
  furet: { casualties: ALLIED_SMALL_CRAFT },
  hortense: { casualties: ALLIED_SMALL_CRAFT },
  rhin: { casualties: ALLIED_SMALL_CRAFT },
  hermione: { casualties: ALLIED_SMALL_CRAFT },
  argus: { casualties: ALLIED_SMALL_CRAFT },
  themis: { casualties: ALLIED_SMALL_CRAFT },
};
