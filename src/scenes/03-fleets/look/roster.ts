import type { PaintKind, RedLids } from "./paints";
import type { LookType } from "./types";

/**
 * Which drawing and which paint each ship of the line wears (A2 part 2),
 * by the ids of `ships.data.ts`. The drawing is a catalogue id
 * (`catalog.ts`); the paint a kind of `paints.ts` laid over her nation's
 * pigments (a ship built by one nation and taken by another wears her
 * captors' paint on her builders' hull). `why` says what it rests on:
 * the evidence where a ship has her own, otherwise the licence
 * (docs/decisions.md, "Scene 3, stage A, A2 part 2").
 *
 * The French paint is the owner's answer of 19 November 2026: Badcock's
 * three kinds (double yellow sides; a broad single red or yellow streak;
 * all black) spread over the eighteen French ships in the shares he gives.
 * He gives no numbers ("some ... some ... others"), so a third each: six
 * double, six broad (three red, three yellow), six black. The Bucentaure
 * keeps the 1803 watercolour's two bands, the Redoutable Crépin's black
 * side; the rest go round the three kinds along the line, so that no two
 * French neighbours match. The Spanish mix is the history's (the 1781
 * order's almazarrón, ochre bands, all black), with the Santa Ana all
 * black (Badcock), the San Justo black (one modern text), the Príncipe de
 * Asturias with red bands (one modern text), the Trinidad by Badcock.
 */

export type Nation = "british" | "french" | "spanish";

export interface ShipLook {
  /** A catalogue id. */
  drawing: string;
  /** Her paint's kind; none: her drawing's own paint. */
  paint?: PaintKind;
  /** Whose pigments the kind is laid in, if not her drawing's own nation's. */
  nation?: Nation;
  /** A flag officer's flag, flown from first light (the British; history-notes). */
  flag?: "nelson" | "collingwood" | "northesk";
  /**
   * Her closed lids red on these tiers, where a source shows them so (the
   * owner's answer of 19 November 2026; docs/history-notes.md, "How the
   * Spanish ships looked", "Port lids").
   */
  redLids?: RedLids;
  /**
   * Her own figurehead, if not her drawing's (the Victory's crowned royal
   * arms held by two cupids: docs/research/victory-hull.md, the figurehead
   * of 1801–03; the other British three-deckers keep the type's figure).
   */
  figure?: LookType["figure"];
  why: string;
}

const CHEQUER =
  "the British chequer, as every British ship (history-notes: most of the fleet painted a la Nelson; a licence for the ships without evidence)";
const BADCOCK = "Badcock's kinds spread over the French ships, a licence";
const SPANISH_MIX = "the Spanish mix, a licence ship by ship";

export const ROSTER: Record<string, ShipLook> = {
  // ---- Nelson's column ----
  victory: {
    drawing: "british-three-decker",
    flag: "nelson",
    figure: { kind: "arms" },
    why: "her own survey (scene 1); her figurehead by her research",
  },
  temeraire: { drawing: "british-three-decker", why: CHEQUER },
  "neptune-gb": {
    drawing: "british-three-decker",
    why: "Badcock: painted like the Victory (medium)",
  },
  conqueror: { drawing: "british-74", why: CHEQUER },
  leviathan: { drawing: "british-74", why: CHEQUER },
  britannia: {
    drawing: "british-three-decker",
    flag: "northesk",
    why: CHEQUER,
  },
  ajax: { drawing: "british-74", why: CHEQUER },
  orion: { drawing: "british-74", why: CHEQUER },
  agamemnon: { drawing: "british-64", why: CHEQUER },
  minotaur: { drawing: "british-74", why: CHEQUER },
  spartiate: {
    drawing: "french-74",
    paint: "double",
    nation: "british",
    why: "a Sané 74 taken at the Nile, in the British chequer",
  },
  africa: { drawing: "british-64", why: CHEQUER },
  // ---- Collingwood's column ----
  "royal-sovereign": {
    drawing: "british-three-decker",
    flag: "collingwood",
    why: CHEQUER,
  },
  belleisle: {
    drawing: "french-74",
    paint: "double",
    nation: "british",
    why: "a French 74 taken in 1795, in the British chequer (her hoops differed until the 19th: Beatty)",
  },
  mars: {
    drawing: "british-74",
    why: "Duff: painted a la Nelson in the week before (high)",
  },
  tonnant: {
    drawing: "french-80",
    paint: "double",
    nation: "british",
    why: "Sané's first 80, taken at the Nile, in the British chequer",
  },
  bellerophon: { drawing: "british-74", why: CHEQUER },
  colossus: { drawing: "british-74", why: CHEQUER },
  "achille-gb": { drawing: "british-74", why: CHEQUER },
  dreadnought: { drawing: "british-three-decker", why: CHEQUER },
  polyphemus: { drawing: "british-64", why: CHEQUER },
  revenge: {
    drawing: "british-74",
    why: "a chequer-player by Clowes's reading of Nautical Economy (low-medium)",
  },
  "swiftsure-gb": { drawing: "british-74", why: CHEQUER },
  defiance: { drawing: "british-74", why: CHEQUER },
  thunderer: { drawing: "british-74", why: CHEQUER },
  defence: { drawing: "british-74", why: CHEQUER },
  prince: { drawing: "british-three-decker", why: CHEQUER },
  // ---- The allied line, van to rear ----
  neptuno: { drawing: "spanish-80", paint: "works-red", why: SPANISH_MIX },
  scipion: { drawing: "french-74", paint: "double", why: BADCOCK },
  intrepide: {
    drawing: "spanish-74",
    paint: "broad-red",
    nation: "french",
    why: `built in Spain as the Intrépido; ${BADCOCK}`,
  },
  formidable: { drawing: "french-80", paint: "black", why: BADCOCK },
  rayo: {
    drawing: "rayo",
    paint: "works-red",
    why: SPANISH_MIX,
  },
  "duguay-trouin": { drawing: "french-74", paint: "double", why: BADCOCK },
  "mont-blanc": { drawing: "french-74", paint: "broad-yellow", why: BADCOCK },
  "san-francisco-de-asis": {
    drawing: "spanish-74",
    paint: "black",
    why: SPANISH_MIX,
  },
  "san-agustin": { drawing: "spanish-74", paint: "double", why: SPANISH_MIX },
  heros: { drawing: "french-74", paint: "black", why: BADCOCK },
  "santisima-trinidad": {
    drawing: "four-decker",
    // The 1767 model: red lids on every port of the first two tiers.
    redLids: ["lower", "middle"],
    why: "Badcock's four red bands with white ribbons (medium-low), the owner's choice; the 1767 model's red lids on her first two tiers",
  },
  bucentaure: {
    drawing: "french-80",
    paint: "double",
    why: "the watercolour of 1803: two pale bands, dark lids (low)",
  },
  "neptune-fr": { drawing: "french-80", paint: "broad-red", why: BADCOCK },
  redoutable: {
    drawing: "french-74",
    paint: "black",
    why: "Crépin's oil of 1806: a black side, the stern and galleries ochre (low)",
  },
  "san-leandro": {
    drawing: "spanish-64",
    paint: "works-red",
    why: SPANISH_MIX,
  },
  "san-justo": {
    drawing: "spanish-74",
    paint: "black",
    why: "black by one modern text, perhaps after Badcock (low)",
  },
  indomptable: { drawing: "french-80", paint: "double", why: BADCOCK },
  "santa-ana": {
    drawing: "spanish-three-decker",
    paint: "black",
    // The San Fernando model: red lids on her two lidded tiers.
    redLids: ["lower", "middle"],
    why: "Badcock: all black (medium-low; two later models banded); her San Fernando model's red lids on the lower and middle tiers",
  },
  fougueux: { drawing: "french-74", paint: "broad-yellow", why: BADCOCK },
  monarca: { drawing: "spanish-74", paint: "works-red", why: SPANISH_MIX },
  pluton: { drawing: "french-74", paint: "black", why: BADCOCK },
  algesiras: { drawing: "french-74", paint: "double", why: BADCOCK },
  bahama: { drawing: "spanish-74", paint: "black", why: SPANISH_MIX },
  aigle: { drawing: "french-74", paint: "broad-red", why: BADCOCK },
  montanes: {
    drawing: "spanish-74",
    paint: "double",
    // Her own broadside of 1806: lids on the lower ports only, red.
    redLids: ["lower"],
    why: `${SPANISH_MIX}; her own plans of 1806 show the lower lids red`,
  },
  "swiftsure-fr": {
    drawing: "british-74",
    paint: "black",
    nation: "french",
    why: `built as a British 74 (taken in 1801); ${BADCOCK}`,
  },
  argonaute: { drawing: "french-74", paint: "double", why: BADCOCK },
  argonauta: { drawing: "spanish-80", paint: "works-red", why: SPANISH_MIX },
  "san-ildefonso": {
    drawing: "spanish-74",
    paint: "double",
    why: SPANISH_MIX,
  },
  "achille-fr": { drawing: "french-74", paint: "broad-yellow", why: BADCOCK },
  "principe-de-asturias": {
    drawing: "spanish-three-decker",
    paint: "red-bands",
    why: "red battery bands by one unsourced modern text (low)",
  },
  berwick: {
    drawing: "british-74",
    paint: "black",
    nation: "french",
    why: `built as a British 74 (taken in 1795); ${BADCOCK}`,
  },
  "san-juan-nepomuceno": {
    drawing: "spanish-74",
    paint: "double",
    why: SPANISH_MIX,
  },
};

/**
 * The frigates and small craft (A2 part 3): drawn by type, no cards. Their
 * paint is the scene's choice where no source gives it (docs/decisions.md,
 * "Scene 3, stage A, A2 part 3").
 */
const GB_FRIGATE =
  "the British frigate (forms/british-frigate.md): the Euryalus's half model's band and black lids, the fleet's scheme";
const FR_FRIGATE =
  "the French frigate (forms/french-frigate.md): as the French line, a licence";
Object.assign(ROSTER, {
  euryalus: { drawing: "british-frigate", why: GB_FRIGATE },
  naiad: { drawing: "british-frigate", why: GB_FRIGATE },
  phoebe: { drawing: "british-frigate", why: GB_FRIGATE },
  sirius: { drawing: "british-frigate", why: GB_FRIGATE },
  // The French frigates as the line: one ochre band, the lids dark (their
  // paint not found: forms/french-frigate.md item 14).
  cornelie: { drawing: "french-frigate", paint: "double", why: FR_FRIGATE },
  hermione: { drawing: "french-frigate", paint: "double", why: FR_FRIGATE },
  hortense: { drawing: "french-frigate", paint: "double", why: FR_FRIGATE },
  rhin: { drawing: "french-frigate", paint: "double", why: FR_FRIGATE },
  themis: {
    drawing: "french-frigate",
    paint: "double",
    why: `${FR_FRIGATE}; a 12-pounder frigate 0.90 of the type's length, drawn at her size by the scene (A3)`,
  },
  // The French brigs as the line: one ochre band (forms/french-brig.md item 14).
  argus: {
    drawing: "french-brig",
    why: "the French brig (forms/french-brig.md): the Curieux's lines; as the line, a licence",
  },
  furet: {
    drawing: "french-brig",
    why: "the French brig (forms/french-brig.md): her own class, the Curieux's lines; as the line, a licence",
  },
  pickle: {
    drawing: "british-schooner",
    why: "her own drawing (forms/british-small-craft.md A): the 1804 drawing's pale band at the ports",
  },
  entreprenante: {
    drawing: "british-cutter",
    why: "her own drawing (forms/british-small-craft.md B): all black, her model of 1805",
  },
} satisfies Record<string, ShipLook>);

/** The allied line from its van, as the research orders it about noon. */
export const ALLIED_LINE = [
  "neptuno",
  "scipion",
  "intrepide",
  "formidable",
  "rayo",
  "duguay-trouin",
  "mont-blanc",
  "san-francisco-de-asis",
  "san-agustin",
  "heros",
  "santisima-trinidad",
  "bucentaure",
  "neptune-fr",
  "redoutable",
  "san-leandro",
  "san-justo",
  "indomptable",
  "santa-ana",
  "fougueux",
  "monarca",
  "pluton",
  "algesiras",
  "bahama",
  "aigle",
  "montanes",
  "swiftsure-fr",
  "argonaute",
  "argonauta",
  "san-ildefonso",
  "achille-fr",
  "principe-de-asturias",
  "berwick",
  "san-juan-nepomuceno",
] as const;
