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

  // The allied line, from the van.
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
};
