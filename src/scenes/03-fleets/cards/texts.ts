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
