/**
 * The cards' prose: what a ship's card says that no rule can make from the
 * ships' data module (`card.ts` makes her name, her line of nation, rate
 * and guns, and her place). Edit the strings here; the cards read nothing
 * else.
 *
 * The owner's rules (28 November 2026; docs/decisions.md, "Scene 3, stage
 * B: B2 part 3, the card"):
 *
 * - Only what the ships' data module (`../ships.data.ts`) and the research
 *   behind it have, in our own words, in plain English without modern turns
 *   of phrase. What the data do not have is said to be not known; nothing is
 *   made up.
 * - A card is at most 120 words in all (`card.ts`, CARD_WORDS).
 * - `captain`: her commander, his rank in English ("Captain", "Brigadier",
 *   "Lieutenant ..., acting captain"), a few words more where he fell.
 * - `flag`: whose flagship she is, where she is one.
 * - `battle`: at most two sentences, with her killed and wounded in the
 *   module's figures; where the module has no figures, that they are not
 *   known.
 * - `storm`: one sentence. Null only for the Achille of the combined fleet,
 *   which did not live to the storm.
 * - `after`: one sentence on what became of her. Null where she had no later
 *   career, lost in the battle or the storm: the storm's sentence is her end.
 * - `doubt`: one sentence, and only where the module records a doubt of the
 *   sources (her place, her guns).
 *
 * No hours by the clock with "a.m." or "p.m." and no abbreviations with full
 * stops: a full stop here ends a sentence (the test counts them). Checked
 * against the data module by tests/unit/ship-cards.test.ts; listed for
 * reading in docs/research/scene-03/card-texts.md (`npm run data:cards`).
 */
export interface CardProse {
  captain: string;
  flag: string | null;
  battle: string;
  storm: string | null;
  after: string | null;
  doubt: string | null;
}

export const CARD_PROSE: Readonly<Record<string, CardProse>> = {
  // Nelson's weather column.
  victory: {
    captain: "Captain Thomas Masterman Hardy",
    flag: "Flagship of Vice-Admiral Lord Nelson, commander-in-chief",
    battle:
      "She led the weather column into the allied centre, raked the Bucentaure and fell aboard the Redoutable, from whose mizzen top Nelson was shot. She had 57 killed and 102 wounded.",
    storm:
      "Towed through the gale, she anchored at Gibraltar on 28 October with Nelson's body on board.",
    after:
      "She carried Nelson's body home in December, was never broken up, and is preserved at Portsmouth.",
    doubt:
      "Rated at 100 guns; James counts 102 mounted, and the popular 104 is a later count.",
  },
  temeraire: {
    captain: "Captain Eliab Harvey",
    flag: null,
    battle:
      "Close astern of the Victory, she was heavily raked; then the Redoutable fell aboard her on one side and the Fougueux on the other, and her men took both. She had 47 killed and 76 wounded.",
    storm:
      "Her rudder head shot away, she rode out the gale and was towed into Gibraltar Bay by the Defiance on 2 November.",
    after:
      "She saw no other fleet action; a prison hulk from 1813, she was sold for breaking up in 1838.",
    doubt: null,
  },
  "neptune-gb": {
    captain: "Captain Thomas Francis Fremantle",
    flag: null,
    battle:
      "Third through the allied line, she raked the Bucentaure's stern, bringing down her main and mizzen masts, then fought the Santísima Trinidad until the four-decker was totally dismasted. She had 10 killed and 34 wounded.",
    storm:
      "She towed the Royal Sovereign until 23 October, when Villeneuve and his staff came on board, and later the Victory.",
    after:
      "She was at the capture of Martinique in 1809 and was broken up at Plymouth in 1818.",
    doubt: null,
  },
  conqueror: {
    captain: "Captain Israel Pellew",
    flag: null,
    battle:
      "She raked the Bucentaure and shot away her foremast, and the French flagship struck to her; she then fired on the Santísima Trinidad. She had 3 killed and 9 wounded.",
    storm:
      "She towed the Bucentaure until the prize was given up, then the Africa, and came to in Gibraltar Bay on 3 November.",
    after:
      "She was guardship at St Helena during Napoleon's captivity and broken up at Chatham in 1821-22.",
    doubt:
      "Fourth in Collingwood's list; the Leviathan went into action ahead of her, and James puts her sixth.",
  },
  leviathan: {
    captain: "Captain Henry William Bayntun",
    flag: null,
    battle:
      "Just astern of the British Neptune, she raked the Bucentaure and the Santísima Trinidad; later she ran aboard the San Agustín and carried her by boarding. She had 4 killed and 22 wounded.",
    storm:
      "She took nearly all the people off the sinking Monarca, and burnt the San Agustín on 29 October.",
    after:
      "A convict ship at Portsmouth from 1816, she was sold and broken up in 1848.",
    doubt:
      "Fifth in Collingwood's list; she crowded sail, passed the Conqueror and went into action fourth.",
  },
  britannia: {
    captain: "Captain Charles Bullen",
    flag: "Flagship of Rear-Admiral the Earl of Northesk, third in command",
    battle:
      "She edged slowly through the allied line, fighting on both sides at fairly long range; Corbett calls her part obscure. She had 10 killed and 42 wounded.",
    storm:
      "She towed the prize Berwick for two days and on 24 October set the Intrépide on fire.",
    after:
      "Laid up from 1806 and three times renamed, she was broken up in 1825.",
    doubt:
      "Sixth by her own officer's table, which Corbett accepts; others put her fourth, fifth or eleventh.",
  },
  ajax: {
    captain: "Lieutenant John Pilfold, acting captain",
    flag: null,
    battle:
      "She broke through the allied line firing from both sides, and her approach helped to persuade the Intrépide to strike; that evening she took her in tow. She had 2 killed and 9 wounded.",
    storm:
      "She took 209 prisoners off the Santísima Trinidad on 24 October and scuttled the Argonauta on the 29th.",
    after:
      "She was burnt by accident off Tenedos in February 1807, with great loss of life.",
    doubt:
      "Seventh in the Britannia's list and sixth in Collingwood's; James puts her ninth.",
  },
  orion: {
    captain: "Captain Edward Codrington",
    flag: null,
    battle:
      "Her broadside into the French Swiftsure's stern brought down that ship's mainmast; later the Intrépide, dismasted under her guns, struck to her. She had 1 killed and 23 wounded.",
    storm:
      "She towed the prize Bahama, then cut her adrift, and took off prisoners until she had some 450 aboard.",
    after:
      "She served at Copenhagen in 1807 and was broken up at Plymouth in 1814.",
    doubt:
      "Eighth in the Britannia's list and seventh in Collingwood's; James puts her tenth.",
  },
  agamemnon: {
    captain: "Captain Sir Edward Berry",
    flag: null,
    battle:
      "She fought the Santísima Trinidad beside the British Neptune and the Conqueror, then ships of the allied van; a shot below her quarter left her leaking. She had 2 killed and 8 wounded.",
    storm:
      "Pumping out her leak, she towed the dismasted Colossus through the gale; the Colossus anchored at Gibraltar on 28 October.",
    after:
      "She was wrecked in Maldonado Bay, at the mouth of the River Plate, in June 1809.",
    doubt:
      "Ninth in the Britannia's list and eighth in Collingwood's; others put her seventh or tenth.",
  },
  minotaur: {
    captain: "Captain Charles John Moore Mansfield",
    flag: null,
    battle:
      "With the Spartiate she hauled up across the path of Dumanoir's ships, exchanging broadsides as they passed, and took the last, the Spanish Neptuno. She had 3 killed and 22 wounded.",
    storm:
      "On 23 October a French frigate retook her prize, the Neptuno, with the 75 men she had put aboard.",
    after:
      "She was wrecked off the Texel in December 1810, and most of her crew were lost.",
    doubt:
      "Tenth in the Britannia's list and ninth in Collingwood's; both put her just ahead of the Spartiate.",
  },
  spartiate: {
    captain: "Captain Sir Francis Laforey",
    flag: null,
    battle:
      "With the Minotaur she held her wind across the track of Dumanoir's squadron, then fought the sternmost ship, the Spanish Neptuno, until she struck to them. She had 3 killed and 20 wounded.",
    storm:
      "She towed the dismasted Tonnant until the cable broke in the gale on the night of 23 October.",
    after: "A sheer hulk at Plymouth from 1842, she was broken up in 1857.",
    doubt:
      "Last in the wake by the Britannia's list and by James, though Collingwood's list puts the Britannia after her.",
  },
  africa: {
    captain: "Captain Henry Digby",
    flag: null,
    battle:
      "Running south along the allied van, she exchanged broadsides with ship after ship, then fought the Intrépide alone for some forty minutes until the Orion came up. She had 18 killed and 44 wounded.",
    storm:
      "Dismasted in the gale, she was towed by the Conqueror and came to in Gibraltar Bay on 3 November.",
    after:
      "She served in the Baltic and at Halifax, and was broken up at Portsmouth in 1814.",
    doubt:
      "Twelfth is a count, not a station: she never sailed in the column's wake, and James puts her seventh.",
  },

  // Collingwood's lee column.
  "royal-sovereign": {
    captain: "Captain Edward Rotheram",
    flag: "Flagship of Vice-Admiral Collingwood, second in command",
    battle:
      "First British ship into action, she raked the Santa Ana and fought her alongside, for a time alone, until the Spanish three-decker struck in the early afternoon. She had 47 killed and 94 wounded.",
    storm:
      "She lost her foremast in the gale, rode it out at anchor off Chipiona and reached Gibraltar on 2 November.",
    after:
      "Renamed Captain in 1825, she was a harbour ship at Plymouth until broken up there in 1841.",
    doubt: null,
  },
  belleisle: {
    captain: "Captain William Hargood",
    flag: null,
    battle:
      "Fired into by ship after ship, she lost all three masts and her bowsprit but never struck, and a Union jack was held up on a pike. She had 33 killed and 93 wounded.",
    storm:
      "Towed by the frigate Naiad, she lost the tow and drifted towards the shore, but anchored off Gibraltar on 24 October.",
    after:
      "Jury-rigged, she sailed for England with the Victory in November, and left the Navy in 1814.",
    doubt:
      "Rated a 74, she mounted 90 guns by James's count; Corbett's list gives 96.",
  },
  mars: {
    captain: "Captain George Duff, killed in the battle",
    flag: null,
    battle:
      "Headed off from the line by the Pluton, she lay with her stern open to the enemy and her rigging cut; later Villeneuve was brought aboard her from the Bucentaure. She had 29 killed and 69 wounded.",
    storm:
      "She towed the Royal Sovereign until the tow parted in the gale, and reached Gibraltar on 2 November.",
    after: "She was paid off in 1813 and broken up in 1823.",
    doubt:
      "Her own log and James put her third; Collingwood's list has her second, the Britannia's fourth.",
  },
  tonnant: {
    captain: "Captain Charles Tyler",
    flag: null,
    battle:
      "She cut through astern of the Monarca, then ran aboard the Algésiras, Rear-Admiral Magon's flagship, beat off the French boarders and took her. She had 26 killed and 50 wounded.",
    storm:
      "Her prize, the Algésiras, was taken back by the French crew, and she anchored at Gibraltar on 28 October.",
    after: "She served on until 1818 and was broken up at Plymouth in 1821.",
    doubt:
      "Rated an 80, she mounted 90 guns by James's count, and 84 in other lists.",
  },
  bellerophon: {
    captain: "Captain John Cooke, killed in the battle",
    flag: null,
    battle:
      "She fell aboard the French Aigle, whose musketry and grenades swept her upper decks and killed her captain and master; when the Aigle dropped away, the Monarca struck to her. She had 27 killed and 123 wounded.",
    storm:
      "She rode out the gale under her own sail and anchored in Gibraltar Bay on 28 October.",
    after:
      "Napoleon surrendered aboard her in July 1815; she ended as the convict hulk Captivity.",
    doubt: null,
  },
  colossus: {
    captain: "Captain James Nicoll Morris",
    flag: null,
    battle:
      "Blinded by smoke, she ran alongside the French Argonaute and silenced her, then fought the French Swiftsure and the Spanish Bahama together until both struck. She had 40 killed and 160 wounded, the heaviest loss in the British fleet.",
    storm:
      "Towed through the gale by the Agamemnon, her people at the pumps, she anchored at Gibraltar on 28 October.",
    after: "She was broken up in 1826 or 1827.",
    doubt: null,
  },
  "achille-gb": {
    captain: "Captain Richard King",
    flag: null,
    battle:
      "She fought the Montañés until the Spanish ship sheered off, silenced the Argonauta, and took the French Berwick after more than an hour at close quarters. She had 13 killed and 59 wounded.",
    storm:
      "She towed the prize Monarca until the hawser parted, and rode out the gale under sail.",
    after:
      "She served until 1865, when she was sold at Sheerness for breaking up.",
    doubt: null,
  },
  dreadnought: {
    captain: "Captain John Conn",
    flag: null,
    battle:
      "Coming late into action, she ran on board the San Juan Nepomuceno, which struck to her, then exchanged broadsides with Gravina's Príncipe de Asturias, which got away. She had 7 killed and 26 wounded.",
    storm:
      "Nearly intact, she stayed with the fleet, and towed the captured French Swiftsure until the hawser parted.",
    after:
      "She was a hospital ship at Greenwich from 1831 to 1857, and then broken up.",
    doubt:
      "Eighth by James and Corbett, last in Collingwood's list; a slow sailer, she trailed well astern of the British Achille.",
  },
  polyphemus: {
    captain: "Captain Robert Redmill",
    flag: null,
    battle:
      "She put herself between the dismasted Belleisle and the French Neptune, then joined the British Swiftsure against the French Achille, and that evening took the Spanish Argonauta in tow. She had 2 killed and 4 wounded.",
    storm:
      "She towed the Victory for a time, and later brought the captured French Swiftsure into Gibraltar on 2 November.",
    after:
      "Paid off in 1812, she was a powder hulk at Chatham until broken up.",
    doubt:
      "Ninth by James, which fits her own log; Collingwood's list has her eighth, others up to fourteenth.",
  },
  revenge: {
    captain: "Captain Robert Moorsom",
    flag: null,
    battle:
      "Breaking the line near its rear, she was raked by Gravina's Príncipe de Asturias and hemmed in by three two-deckers until the Dreadnought and the Thunderer came up. She had 28 killed and 51 wounded.",
    storm:
      "With her lower masts badly hit she stayed with the fleet, and anchored at Gibraltar on 28 October.",
    after: "She served into the 1840s and was broken up in 1849 or 1851.",
    doubt:
      "Tenth by James, yet by her journal she was in action ten minutes after the Royal Sovereign.",
  },
  "swiftsure-gb": {
    captain: "Captain William Gordon Rutherford",
    flag: null,
    battle:
      "Late into the fight, she passed under the Belleisle's stern with the two crews cheering each other, and silenced the French Achille after about forty minutes. She had 9 killed and 8 wounded.",
    storm:
      "The Redoutable, in her tow, sank on the night of 22 October, and she saved some 170 men.",
    after:
      "She became a receiving hulk at Portsmouth, served as a target, and was disposed of in 1845.",
    doubt:
      "Eleventh by James and Newbolt, tenth in Collingwood's list, and left open by Desbrière.",
  },
  defiance: {
    captain: "Captain Philip Charles Durham",
    flag: null,
    battle:
      "She lashed herself to the French Aigle, but musketry drove her boarders back; casting off, she battered the Aigle until the French ship called for quarter. She had 17 killed and 53 wounded.",
    storm:
      "She could not tow the Aigle in the gale, and lost the prize to the French; later she towed the Téméraire to Gibraltar.",
    after:
      "A prison ship at Chatham from 1813, she was broken up in 1816 or 1817.",
    doubt:
      "Twelfth by James, though the Thunderer, placed after her, opened fire first.",
  },
  thunderer: {
    captain: "Lieutenant John Stockham, acting captain",
    flag: null,
    battle:
      "She went to help the hard-pressed Revenge, raked the Príncipe de Asturias and briefly fought the French Neptune until the two bore away; that evening she took charge of the Santa Ana. She had 4 killed and 12 wounded.",
    storm:
      "She lost the Santa Ana to the allied sortie, but brought the San Juan Nepomuceno into Gibraltar on 28 October.",
    after: "She was broken up at Chatham in 1814.",
    doubt:
      "Thirteenth by James, yet by the ships' clocks she opened fire before the Polyphemus, the Dreadnought and the Defiance.",
  },
  defence: {
    captain: "Captain George Johnstone Hope",
    flag: null,
    battle:
      "She engaged a French two-decker, then the already battered San Ildefonso, which struck to her after about an hour, dismasted and leaking. She had 7 killed and 29 wounded.",
    storm:
      "She brought the San Ildefonso, one of the four Trafalgar prizes that survived, into Gibraltar on 2 November.",
    after:
      "She was wrecked on the Jutland coast in December 1811, and almost all her crew were lost.",
    doubt:
      "Fourteenth by James, which fits her late, slow approach; Collingwood's list has her eleventh.",
  },
  prince: {
    captain: "Captain Richard Grindall",
    flag: null,
    battle:
      "She fired on the French Achille as fire broke out in her top, then held her fire and sent her boats for survivors. She alone of the British line had no man killed or wounded.",
    storm:
      "She towed the Santísima Trinidad through the gales, and on 24 October took off the prisoners and scuttled her.",
    after:
      "A receiving hulk at Portsmouth after the war, she was broken up in 1837.",
    doubt:
      "Last into action by most accounts, though Nelson's order of sailing had her leading the column.",
  },

  // The allied line, from the van.
  neptuno: {
    captain: "Brigadier Cayetano Valdés",
    flag: null,
    battle:
      "Leading the idle van, she was cut off by the Minotaur and the Spartiate as the van came round; with Valdés below wounded she struck, the last Spanish ship to surrender. She had 42 killed and 47 wounded.",
    storm:
      "Retaken on 23 October, she went ashore that night near the castle of Santa Catalina and broke up, with about twenty drowned.",
    after: null,
    doubt:
      "Rated an 80; her captors and the French line of battle counted 84 guns, and Desbrière 86.",
  },
  scipion: {
    captain: "Captain Charles Berrenger",
    flag: null,
    battle:
      "She fired at long range on the three-deckers leading Nelson's column, came round with a boat towing ahead, and got away to the south with Dumanoir. She had 17 killed and 22 wounded.",
    storm:
      "With Dumanoir she rode out the gale at sea, far from Cádiz, and rounded Cape St Vincent on 29 October.",
    after:
      "Taken off Cape Ortegal on 4 November, she stayed on the British Navy list until 1819.",
    doubt:
      "Rated a 74, though James says many French 74s of the combined fleet mounted 82 or 84.",
  },
  intrepide: {
    captain: "Captain Louis-Antoine-Cyprien Infernet",
    flag: null,
    battle:
      "She came south from the van, fought the Africa and the Orion at close range, and struck, dismasted and surrounded, the last French ship to surrender. Her losses are not known; Infernet reported about half his crew killed or wounded.",
    storm:
      "Towed by the Ajax, she was emptied of prisoners on 24 October, set on fire by men from the Britannia, and blew up that evening.",
    after: null,
    doubt: null,
  },
  formidable: {
    captain: "Captain Jean-Marie Letellier",
    flag: "Flagship of Rear-Admiral Dumanoir, commanding the van",
    battle:
      "She led Dumanoir's four ships south to windward of the battle, exchanging fire with the British, until he judged the centre lost and drew off. She had 22 killed and 45 wounded.",
    storm:
      "Leaking from shot below the waterline, she weathered the gale at sea.",
    after:
      "Taken off Cape Ortegal on 4 November, she never sailed again and was broken up in 1816.",
    doubt:
      "Fourth by Infernet and the Scipion's journal; James and Troude put her fifth, behind the Rayo.",
  },
  rayo: {
    captain: "Brigadier Enrique MacDonell",
    flag: null,
    battle:
      "A poor sailer with few trained men, she lay idle in the van through most of the action, and ended the day with Gravina's ships off Cádiz. She had 4 killed and 14 wounded.",
    storm:
      "Dismasted in the sortie of 23 October, she struck to the Donegal next day and drove ashore near Sanlúcar, where the wreck was burnt.",
    after: null,
    doubt:
      "Counted fifth because she lay out of the line beside the Formidable; James and Troude make her fourth.",
  },
  "duguay-trouin": {
    captain: "Captain Claude Touffet",
    flag: null,
    battle:
      "One of only four ships that came round with Dumanoir, she fired on scattered British ships in passing and drew off with him. She had 12 killed and 24 wounded.",
    storm:
      "She rode out the gale at sea with Dumanoir, by one account the least damaged of his four ships.",
    after:
      "Taken off Cape Ortegal on 4 November, she went to sea again as the British Implacable, and was scuttled in 1949.",
    doubt:
      "Sixth with the Rayo counted, fifth in Desbrière's text, which leaves the Rayo out.",
  },
  "mont-blanc": {
    captain: "Captain Guillaume-Jean-Noël Lavillesgris",
    flag: null,
    battle:
      "Running foul of the Intrépide as the van came round, she broke her jib-boom, then followed Dumanoir past the centre, exchanging fire, and drew off with him. She had 20 killed and 20 wounded.",
    storm: "She rode out the gale at sea with Dumanoir.",
    after:
      "Taken off Cape Ortegal on 4 November, she became a powder hulk in 1811 and was sold in 1819.",
    doubt:
      "Seventh with the Rayo counted, sixth without; a sketch from the flagship puts her ahead of the Duguay-Trouin.",
  },
  "san-francisco-de-asis": {
    captain: "Captain Luis de Flores",
    flag: null,
    battle:
      "Far up in the van, she was not attacked; when the van turned back she exchanged fire briefly with the Britannia, then bore away to join Gravina. She had 5 killed and 12 wounded.",
    storm:
      "Sailing with the sortie on 23 October, she was driven ashore that night near the castle of Santa Catalina and broke up.",
    after: null,
    doubt:
      "Eighth in the lists; Desbrière reads her own report as putting the Rayo astern of her, which would make her seventh.",
  },
  "san-agustin": {
    captain: "Brigadier Felipe Jado Cajigal",
    flag: null,
    battle:
      "She bore away to support the Santísima Trinidad; then the Leviathan raked her, ran aboard her and carried her by boarding, at the third attempt by her captain's report. She had 184 killed and 201 wounded.",
    storm:
      "Dismasted and leaking, she was emptied of her people, then burnt by the Leviathan on 29 October and blew up.",
    after: null,
    doubt:
      "Rated a 74 in most lists and an 80 in a Spanish account of 1851; modern counts give 84 to 86.",
  },
  heros: {
    captain: "Captain Jean-Baptiste-Joseph-Rémi Poulain, killed in the battle",
    flag: null,
    battle:
      "Raked when a British three-decker cut the line close astern of her, she lost her captain; she came round late, fought several British ships at range, then followed Gravina towards Cádiz. She had 12 killed and 24 wounded.",
    storm:
      "Her cables parted in the gale, but she clawed off the Rota shore and came into Cádiz on 23 October.",
    after:
      "Vice-Admiral Rosily's flagship at Cádiz, she struck to the Spanish with his squadron in June 1808 and served Spain as the Héroe.",
    doubt: null,
  },
  "santisima-trinidad": {
    captain: "Brigadier Francisco Javier de Uriarte",
    flag: "Flagship of Rear-Admiral Baltasar Hidalgo de Cisneros",
    battle:
      "She closed up on the Bucentaure and forced the Victory to pass astern of the French flagship; raked from both quarters and dismasted, she struck about four o'clock. She had 206 killed and 116 wounded.",
    storm:
      "Sinking in tow of the Prince, she was scuttled on 24 October and went down that night with wounded still aboard.",
    after: null,
    doubt:
      "The Spanish rated her at 136 guns; Collingwood counts 140, James and the French a round 130.",
  },
  bucentaure: {
    captain: "Captain Jean-Jacques Magendie",
    flag: "Flagship of Vice-Admiral Villeneuve, commander-in-chief of the combined fleet",
    battle:
      "Raked by the Victory and then by the British Neptune, the Leviathan and the Conqueror, she was dismasted and struck, and Villeneuve was taken to the Mars. Her losses are not known; her captain reported nearly 450 killed and wounded.",
    storm:
      "Retaken by her own people on 22 October, she ran for Cádiz, went on the rocks at the entrance and sank next day.",
    after: null,
    doubt:
      "Rated an 80; Troude gives 94, James 86 with six carronades on the poop.",
  },
  "neptune-fr": {
    captain: "Captain Esprit-Tranquille Maistral",
    flag: null,
    battle:
      "She fired on the Royal Sovereign, the Victory and the Téméraire, then bore away to help Gravina's flagship, and rallied on him, little damaged. She had 15 killed and 39 wounded.",
    storm:
      "On 23 October her boats rescued men from the wrecked Bucentaure, and that evening she anchored in Cádiz roads.",
    after:
      "She stayed at Cádiz, surrendered to the Spanish with Rosily's squadron in June 1808, and served Spain as the Neptuno.",
    doubt:
      "A regular French 80; Collingwood's list calls her an 84 and Troude gives 94.",
  },
  redoutable: {
    captain: "Captain Jean-Jacques-Étienne Lucas",
    flag: null,
    battle:
      "The Victory ran aboard her, and a shot from her mizzen top mortally wounded Nelson; then the Téméraire came alongside, one broadside cut down some 200 of her men, and she struck. She had 300 killed and 222 wounded.",
    storm:
      "In tow of the British Swiftsure, she sank by the stern on the evening of 22 October with many wounded still aboard.",
    after: null,
    doubt:
      "Her captain and the flagship's put her close under the Bucentaure's stern; James and Troude make her fifteenth, behind the San Leandro.",
  },
  "san-leandro": {
    captain: "Captain José de Quevedo",
    flag: null,
    battle:
      "From her place to leeward she fired on the Royal Sovereign and the Victory, then, badly cut up, bore away to join Gravina. She had 8 killed and 22 wounded.",
    storm:
      "Lying at anchor off Cádiz on 22 October, she lost her main and mizzen masts in a squall.",
    after:
      "She was present at the taking of Rosily's French squadron in June 1808; accounts of her end differ.",
    doubt:
      "She lay to leeward near the French Neptune; James and Troude make her fourteenth, ahead of the Redoutable.",
  },
  "san-justo": {
    captain: "Captain Miguel Gastón",
    flag: null,
    battle:
      "Left to leeward by the confused wear, she fired only at intervals, on the Royal Sovereign, the Téméraire and the Belleisle, then went to help Gravina's flagship. She had none killed and 7 wounded.",
    storm:
      "Spanish accounts have her in the sortie of 23 October; she ended in Cádiz dismasted.",
    after:
      "She helped take Rosily's French squadron in June 1808 and was broken up at Cartagena in 1828.",
    doubt:
      "Sixteenth in the lists; her own report puts her next to the Santa Ana, others abreast the Bucentaure.",
  },
  indomptable: {
    captain: "Captain Jean-Joseph Hubert",
    flag: null,
    battle:
      "Well placed to rake the Royal Sovereign, she fired slowly, by Magendie's account, then exchanged broadsides with the Belleisle and made for Cádiz almost undamaged. Her losses are not known; her papers were lost in the wreck.",
    storm:
      "With perhaps 1,100 people aboard, many from the Bucentaure, she was driven ashore near Rota on the night of 25 October and broke up; about 150 to 180 were saved.",
    after: null,
    doubt:
      "Rated an 80 by the French, James and Ferrer; Collingwood's list calls her an 84, Troude 94.",
  },
  "santa-ana": {
    captain: "Captain José Gardoqui",
    flag: "Flagship of Vice-Admiral Álava, Spanish second in command",
    battle:
      "The Royal Sovereign raked her and lay alongside, yards almost touching, and the two flagships fought nearly alone until, all her masts gone, she struck. She had 104 killed and 137 wounded.",
    storm:
      "Cast loose by the Thunderer on 23 October, she was retaken and towed into Cádiz.",
    after:
      "Repaired at La Carraca, she sank at her moorings at Havana in 1816.",
    doubt:
      "Rated a 112 by the British and French; other counts run from 110 to 120 guns.",
  },
  fougueux: {
    captain: "Captain Louis-Alexis Baudoin, mortally wounded in the battle",
    flag: null,
    battle:
      "She opened the battle with a broadside at the Royal Sovereign, fought the Belleisle and the Mars, and drifted against the Téméraire, whose men carried her by boarding. Her losses are not known; her second captain reckoned three quarters of her men at their stations killed or wounded.",
    storm:
      "Adrift on 22 October, she drove onto the rocks south of Cádiz and broke up; most aboard died, about 30 of the Téméraire's prize crew among them.",
    after: null,
    doubt: null,
  },
  monarca: {
    captain: "Captain Teodoro de Argumosa",
    flag: null,
    battle:
      "She opened fire on the Royal Sovereign, hauled down her colours to the Tonnant but hoisted them again, and struck for good to the Bellerophon. She had 101 killed and 154 wounded.",
    storm:
      "On 24 October the Leviathan took off most of her people, and that night she drove ashore north-west of Sanlúcar and went to pieces.",
    after: null,
    doubt:
      "Rated a 74 in every list; modern counts with obusiers give 80 or 86 pieces.",
  },
  pluton: {
    captain: "Captain Julien-Marie Cosmao-Kerjulien",
    flag: null,
    battle:
      "Pressing into the gap astern of the Fougueux, she fought the Mars at close range, by James's account killing her captain, and later joined Gravina's rally, making water fast. She had 60 killed and 132 wounded.",
    storm:
      "On 23 October, still leaking badly, she led the sortie from Cádiz that won back the Santa Ana and the Neptuno.",
    after:
      "She was seized by the Spaniards at Cádiz with Rosily's squadron on 14 June 1808.",
    doubt: null,
  },
  algesiras: {
    captain: "Commander Laurent Le Tourneur",
    flag: "Flagship of Rear-Admiral Magon",
    battle:
      "She fell foul of the Tonnant and fought locked to her; her boarders were shot down, Magon was killed, all her masts went, and the Tonnant's men took possession. She had 77 killed and 142 wounded.",
    storm:
      "Her officers took her back from the prize crew without bloodshed on 22 October, and she reached Cádiz road on the 24th.",
    after:
      "With Rosily's squadron she was seized by the Spaniards at Cádiz on 14 June 1808.",
    doubt: null,
  },
  bahama: {
    captain: "Brigadier Dionisio Alcalá Galiano, killed in the battle",
    flag: null,
    battle:
      "Raked by the Bellerophon and fought by the Colossus, she lost her main and mizzen masts, and her officers in council struck her colours. She had 75 killed and 66 wounded.",
    storm:
      "Cast off by the Orion, she was saved from the shore by her own crew, and later brought into Gibraltar.",
    after: "She became a prison hulk in the Medway and was broken up in 1816.",
    doubt:
      "Next astern of the Algésiras by her own report; Ferrer puts her ahead, repeating an older order.",
  },
  aigle: {
    captain: "Captain Pierre-Paul Gourrège, mortally wounded in the battle",
    flag: null,
    battle:
      "The Bellerophon fell aboard her and they fought yard-arm to yard-arm for an hour; later the Defiance's boarders hauled down her colours but were driven back, and the Defiance pounded her until she asked for quarter. Her losses are not known; James puts them at about 270 killed and wounded.",
    storm:
      "Left to the French on 22 October, she rode out the gale at anchor, then hit a shoal on the way into Cádiz and was run aground.",
    after: null,
    doubt: null,
  },
  montanes: {
    captain: "Captain Francisco Alcedo, killed in the battle",
    flag: null,
    battle:
      "Raked at pistol range by a British three-decker and fought by the British Achille, she drew off, and later joined Gravina. She had 20 killed and 29 wounded.",
    storm:
      "She entered Cádiz Bay on 22 October and, by Spanish accounts, lost her foremast in the sortie next day.",
    after:
      "Driven ashore on the French-held shore of Cádiz Bay in March 1810, she was burnt by French fire.",
    doubt:
      "Counted twenty-fifth, abreast the Bahama and the Aigle; the French lists make her twenty-seventh.",
  },
  "swiftsure-fr": {
    captain: "Captain Charles-Eusèbe Lhospitalier-Villemadrin",
    flag: null,
    battle:
      "Raked by the Colossus, she fought her for an hour and a half until, her masts gone and five feet of water in the hold, she struck. Her losses are not known; her captain put them at 260 to 300.",
    storm:
      "One of the four prizes the British kept, she was towed to Gibraltar, her pumps never stopping.",
    after:
      "Renamed Irresistible in the Royal Navy, she served as a prison hulk at Chatham.",
    doubt:
      "Directly astern of the Aigle by her captain; the lists put her twenty-fifth to twenty-seventh.",
  },
  argonaute: {
    captain: "Captain Jacques Épron",
    flag: null,
    battle:
      "The Colossus fell aboard her and they fought at the muzzle for half an hour; raked by others, she then fell away and rejoined Gravina. She had 55 killed and 132 wounded.",
    storm:
      "She nearly drove ashore when her cables parted in the gale, and reached Cádiz road on 30 October.",
    after:
      "Her fate is not known for certain: exchanged with Spain in 1806, or seized by the Spaniards in 1808.",
    doubt:
      "Next astern of the French Swiftsure by her officers; the lists put her twenty-sixth to twenty-eighth.",
  },
  argonauta: {
    captain: "Captain Antonio de Pareja",
    flag: null,
    battle:
      "Thought the finest ship in the Spanish fleet, she fought the British Achille for about an hour until, her quarterdeck guns dismounted and her captain wounded, she struck; the Belleisle's boat took possession. She had 100 killed and 203 wounded.",
    storm:
      "Lost from her tow in the gale and later anchored, she was scuttled there by the Ajax on Collingwood's order.",
    after: null,
    doubt:
      "The frigate Hermione and Escaño's plan put her well to leeward; Ferrer only repeats an older order.",
  },
  "san-ildefonso": {
    captain: "Brigadier José de Vargas y Varáez",
    flag: null,
    battle:
      "Fought by two British ships and then two more, she struck to a fifth, the Defence, at half past four, dismasted and leaking beyond her pumps. She had 36 killed and 129 wounded.",
    storm:
      "She rode out the gale at anchor beside the Defence, which towed her to Gibraltar on 2 November.",
    after:
      "As the British Ildefonso she was a harbour hulk at Portsmouth until broken up in 1816.",
    doubt:
      "The Argonaute's and the French Achille's officers put her between them; James and Troude make her thirty-first.",
  },
  "achille-fr": {
    captain: "Captain Louis-Gabriel Deniéport, killed in the battle",
    flag: null,
    battle:
      "She fought ship after ship, among them the Belleisle, the British Achille and the Polyphemus, until a fire in her foretop spread and could not be checked, and she blew up that evening, her colours never struck by her officers' account. Her losses are not known; two of her ensigns reckoned about 480 killed, wounded and drowned.",
    storm: null,
    after: null,
    doubt:
      "A survivor, Quiot, called her fourth from the rear; James and Troude make her thirty-second, Desbrière thirty-first.",
  },
  "principe-de-asturias": {
    captain: "Brigadier Rafael de Hore",
    flag: "Flagship of Vice-Admiral Gravina, Spanish commander-in-chief",
    battle:
      "Fought in turn by five British ships, with Gravina wounded, she was relieved by the French Neptune and the San Justo, and rallied the survivors. She had 54 killed and 109 wounded.",
    storm:
      "At anchor in Cádiz, she lost her main and mizzen masts in the gale on 22 October.",
    after:
      "Sent to Havana in 1810 to keep her from the French, she sank there in 1814.",
    doubt:
      "Her staff diary puts two ships astern of her; James and Desbrière make her last.",
  },
  berwick: {
    captain: "Captain Jean-Gilles Filhol-Camas, killed in the battle",
    flag: null,
    battle:
      "She ranged up beside the British Achille and the two fought alone for about an hour, until, her captain killed and her masts tottering, she struck. Her losses are not known; the British counted 51 dead on her decks, and her officers spoke of nearly 200 wounded.",
    storm:
      "On 27 October some of the prisoners cut her cables off Sanlúcar, and she broke in two on the shoals of the Guadalquivir; about 200 died.",
    after: null,
    doubt:
      "Gravina's staff diary puts her astern of his flagship; James and Troude make her twenty-ninth.",
  },
  "san-juan-nepomuceno": {
    captain:
      "Brigadier Cosme Damián de Churruca, mortally wounded in the battle",
    flag: null,
    battle:
      "At the very rear, she was attacked in turn by ships of Collingwood's column until the Dreadnought came alongside; with Churruca dead, her masts falling and half her crew down, she struck. She had 103 killed and 151 wounded.",
    storm:
      "Less hurt in the hull than most prizes, she was towed through the gale by the Thunderer and reached Gibraltar on 28 October.",
    after:
      "She served as a receiving hulk at Gibraltar until broken up or sold in 1815 or 1816.",
    doubt: null,
  },
};
