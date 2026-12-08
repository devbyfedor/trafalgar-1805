import type { V3 } from "@/scenes/03-fleets/look/math";
import type { Kit } from "../hull/kit";
import { levels } from "../hull/sides";

/**
 * The Victory's quarterdeck for the close-up (A2 part 3; docs/history-
 * notes.md, "Scene 4: England expects", "The quarterdeck"): where
 * everything stands, in ship space (x from the aft perpendicular toward
 * the bow, y up from the water, z to starboard), for the deck's furniture
 * (`furniture.ts`) and its people (`people.ts`).
 *
 * The places are the research's: a clear walk amidships, about 21 ft,
 * from the wheel's stanchion aft to the cabin ladderway's coaming forward,
 * the skylight gone and planked over; the wheel, a double wheel on one
 * barrel, under the poop's forward edge, a binnacle just forward of it to
 * starboard; the poop's breast rail above, a ladder to the poop against
 * each side at the break; the fore-brace bitts on the quarterdeck by the
 * walk; twelve short 12-pounders, four a side at the open ports forward of
 * the break; the hammocks in the nettings (the hull's own). Turner's
 * drawing made aboard in December 1805 gives the places alone: nothing is
 * drawn from it.
 */

/** How the people are drawn: built as lit geometry, drawn as flat painted shapes, or none. */
export type PeopleWay = "built" | "flat" | "none";

/** The quarterdeck as a ship's state asks for it (`ShipState.deck`): the close-up's frames alone. */
export interface DeckState {
  people: PeopleWay;
  /** The eye, ship space: the flat figures stand turned to it. */
  eye: V3;
  /** The fleet minute the deck is built for (minutes after 11.40). */
  minute: number;
  /** Toward the sun, ship space (unit): the flat figures' two tones are laid by it. */
  sun: V3;
}

/** The wheel is hit, minutes after 11.40: 12.42 (four spokes carried away; it still steers). */
export const WHEEL_HIT = 62;
/** The marines leave their ranks on the poop and stand dispersed about the ship: 12.44. */
export const MARINES_DISPERSED = 64;
/** Hammocks knocked from the larboard nettings lie on the deck from here (untimed in the sources: a licence). */
export const HAMMOCKS_SPILT = 60;
/**
 * The shot through the fore-brace bitts that passes between Nelson and
 * Hardy: 12.47 (two and a half seconds past it, so the frame held at
 * 12.47.03 has the splinters in the air, half a second on).
 */
export const BITTS_SHOT = 67 + 2.5 / 60;

export interface DeckPlan {
  /** The quarterdeck's surface at (x, z), with the round of its beam, m. */
  y: (x: number, z?: number) => number;
  /** The poop's surface at (x, z). */
  poopY: (x: number, z?: number) => number;
  /** The bulwark's inner face at the deck, from the middle line. */
  half: (x: number) => number;
  /** The top of the quarterdeck's rail (the hammocks stand 0.72 m over it). */
  railY: (x: number) => number;
  /** The poop's break, and how far its forward edge overhangs the quarterdeck. */
  breakX: number;
  overhangX: number;
  /** The quarterdeck's forward end (the waist begins). */
  foreX: number;
  /** The double wheel: its two wheels' places along the barrel, the barrel's height over the deck, the rim's radius and the handles' reach. */
  wheel: {
    xs: readonly [number, number];
    up: number;
    rim: number;
    reach: number;
  };
  /** The stanchion that carries the barrel's forward end and rises to the poop's beam: the walk's after bound. */
  stanchionX: number;
  /** The binnacle, forward of the wheel, to starboard. */
  binnacle: { x: number; z: number };
  /** The clear walk amidships: its ends, and the line Nelson and Hardy walk astride of. */
  walk: { aft: number; fore: number; z: number };
  /** The cabin ladderway's coaming, on the middle line. */
  ladderway: { a: number; b: number; half: number };
  /** The fore-brace bitts, a pair of posts and a cross-piece on each side; the larboard one is struck at 12.47. */
  bitts: { x: number; z: number };
  /** The 12-pounders at the open ports: their places along, and the trunnions' height over the deck. */
  guns: { xs: readonly number[]; up: number };
  /** The ladders to the poop, one against each side at the break: its foot's x. */
  ladderFootX: number;
}

/** The plan of her quarterdeck from her hull's own levels. */
export function deckPlan(k: Kit): DeckPlan {
  const lv = levels(k);
  const Q = lv.find((L) => L.id === "quarterdeck");
  const P = lv.find((L) => L.id === "poop");
  if (!Q || !P) throw new Error("the quarterdeck's plan needs a poop");
  const bulwark = k.type.form.bulwark;
  const flat = (x: number): number => k.base(x) + Q.step - bulwark;
  const half = (x: number): number => k.inner(x, flat(x) + 0.2);
  const round = (z: number, h: number): number => {
    const q = Math.min(1, Math.abs(z) / h);
    return 0.14 * (1 - q * q);
  };
  const poopFlat = (x: number): number => k.base(x) + P.step - bulwark;
  const breakX = Q.a;
  const ports = k.spec.gunDecks.find((d) => d.id === "quarterdeck");
  const open = new Set(ports?.openPorts ?? []);
  const stanchionX = breakX + 1.55;
  const aft = stanchionX + 0.35;
  return {
    y: (x, z = 0) => flat(x) + round(z, half(x)),
    poopY: (x, z = 0) => poopFlat(x) + round(z, k.inner(x, poopFlat(x) + 0.2)),
    half,
    railY: (x) => k.base(x) + Q.step,
    breakX,
    overhangX: breakX + 1.15,
    foreX: Q.b,
    wheel: {
      xs: [breakX + 0.55, breakX + 1.2],
      up: 1.02,
      rim: 0.6,
      reach: 0.8,
    },
    stanchionX,
    binnacle: { x: breakX + 2.7, z: 0.95 },
    walk: { aft, fore: aft + 6.4, z: -0.95 },
    ladderway: { a: aft + 6.4, b: aft + 8.3, half: 0.8 },
    bitts: { x: 23.15, z: 1.2 },
    guns: {
      xs: (ports?.xs ?? []).filter((x, i) => open.has(i) && x > breakX),
      up: 0.72,
    },
    ladderFootX: breakX + 1.5,
  };
}
