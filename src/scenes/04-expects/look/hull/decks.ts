import type { V3 } from "@/scenes/03-fleets/look/math";
import type { Steps } from "../../slices";
import { mixColour } from "../builders";
import { along, type Kit, lerp, SIDES, type Side } from "./kit";
import { type Level, levels } from "./sides";

/**
 * The Victory from above: her decks with their planking drawn, the breaks
 * of the raised decks, the gangways along the waist, the skid beams the
 * boats lie on, a few flat-shaded fittings, and the hammocks in their
 * nettings under white cloths along every rail.
 */
/** In steps (`../../slices.ts`). */
export function* buildDecks(k: Kit): Steps {
  const lv = levels(k);
  for (const L of lv) {
    deck(k, L);
    yield "decks: a deck";
  }
  breaks(k, lv);
  yield "decks: the breaks";
  waist(k);
  yield "decks: the waist";
  fittings(k);
  yield "decks: the fittings";
  for (const side of SIDES)
    for (const L of lv) {
      hammocks(k, L, side);
      yield "decks: hammocks";
    }
}

/** The deck's level in a stretch, clear of the steps at its ends. */
const deckOf =
  (k: Kit, L: Level) =>
  (x: number): number =>
    k.base(x) + L.step - k.type.form.bulwark;

/** Where a stretch's deck begins aft: the first at the taffrail's inner face. */
function aftEnd(k: Kit, L: Level): number {
  return L.stern ? k.h.sternX(deckOf(k, L)(L.a)) + 0.35 : L.a;
}

function deck(k: Kit, L: Level): void {
  const { parts } = k;
  const P = k.type.paint;
  const y = deckOf(k, L);
  const xs = along(aftEnd(k, L), L.b, 0.9);
  const half = (x: number): number => k.inner(x, y(x) + 0.2);
  // The waist is the upper deck's well, in the gangways' shade.
  const colour = L.id === "waist" ? mixColour(P.deck, "#2d2c2b", 0.4) : P.deck;
  parts.solid.grid(
    xs.length - 1,
    4,
    (i, j) => {
      const s = (j - 2) / 2;
      // A little round of the beam.
      return [xs[i], y(xs[i]) + 0.14 * (1 - s * s), s * half(xs[i])];
    },
    colour,
  );
  // The planking, drawn.
  const widest = Math.max(...xs.map(half));
  for (let z = 0.17; z < widest; z += 0.34)
    for (const s of [-1, 1]) {
      let run: V3[] = [];
      const flush = (): void => {
        if (run.length > 1) parts.lines.path(run, 0.03, "#000000", 0.22);
        run = [];
      };
      for (const x of xs) {
        const w = half(x);
        if (z > w - 0.08) {
          flush();
          continue;
        }
        const q = z / w;
        run.push([x, y(x) + 0.14 * (1 - q * q) + 0.02, s * z]);
      }
      flush();
    }
}

function breaks(k: Kit, lv: readonly Level[]): void {
  const { parts } = k;
  const P = k.type.paint;
  for (let n = 0; n + 1 < lv.length; n++) {
    const a = lv[n];
    const b = lv[n + 1];
    const x = a.b;
    const ya = deckOf(k, a)(x);
    const yb = deckOf(k, b)(x);
    if (Math.abs(ya - yb) < 0.2) continue;
    const lo = Math.min(ya, yb);
    const hi = Math.max(ya, yb) + 0.14;
    const w = k.inner(x, hi);
    parts.solid.face(
      [
        [x, lo, -w],
        [x, lo, w],
        [x, hi, w],
        [x, hi, -w],
      ],
      P.inboard,
      { normal: [ya > yb ? 1 : -1, 0, 0] },
    );
    // The rail across the break (the poop's, in the quarterdeck's close-up:
    // its breast rail on the overhang, `deck/furniture.ts`).
    if (k.state.deck && a.id === "poop") continue;
    const post = "#2a2826";
    parts.lines.seg([x, hi + 0.95, -w], [x, hi + 0.95, w], 0.08, post);
    parts.lines.seg([x, hi + 0.5, -w], [x, hi + 0.5, w], 0.05, post, 0.8);
    for (const z of along(-w, w, 1.6))
      parts.lines.seg([x, hi, z], [x, hi + 0.95, z], 0.07, post);
  }
}

/** The gangways along the waist and the skid beams across it. */
function waist(k: Kit): void {
  const { spec, parts } = k;
  const P = k.type.paint;
  const lv = levels(k);
  const W = lv.find((L) => L.id === "waist");
  const Q = lv.find((L) => L.id === "quarterdeck");
  const F = lv.find((L) => L.id === "forecastle");
  // A ship whose quarterdeck meets her forecastle (scene 3's Rayo) has no
  // open waist and no gangways.
  if (!W || !Q || !F || W.b - W.a < 0.5) return;
  const ya = deckOf(k, Q)(W.a);
  const yb = deckOf(k, F)(W.b);
  const y = (x: number): number => lerp(ya, yb, (x - W.a) / (W.b - W.a));
  const xs = along(W.a, W.b, 1);
  for (const side of SIDES) {
    const zo = (x: number): number => side * k.inner(x, y(x));
    const zi = (x: number): number => side * (k.inner(x, y(x)) - 1.55);
    parts.solid.grid(
      xs.length - 1,
      1,
      (i, j) => [xs[i], y(xs[i]), j === 0 ? zo(xs[i]) : zi(xs[i])],
      P.deck,
    );
    parts.solid.grid(
      xs.length - 1,
      1,
      (i, j) => [xs[i], y(xs[i]) - j * 0.3, zi(xs[i])],
      P.inboard,
    );
    for (const d of [0.4, 0.8, 1.2])
      parts.lines.path(
        xs.map((x): V3 => [x, y(x) + 0.02, zo(x) - side * d]),
        0.03,
        "#000000",
        0.22,
      );
  }
  // The skid beams the boats lie on.
  const boats = spec.details.boats;
  if (!boats) return;
  for (const x of along(boats.startX + 0.6, boats.endX - 0.6, 1.9)) {
    const yy = k.h.rail(x) - 0.14;
    parts.solid.box(
      [x, yy, 0],
      [0.13, 0, 0],
      [0, 0.12, 0],
      [0, 0, k.inner(x, yy)],
      "#3a342e",
    );
  }
}

/** A few fittings in flat shapes: gratings, a skylight, the belfry, the galley's funnel. */
function fittings(k: Kit): void {
  const { parts } = k;
  const lv = levels(k);
  const grating = "#6f5c45";
  const flatBox = (
    L: Level | undefined,
    x0: number,
    x1: number,
    hw: number,
    tall: number,
    colour: string,
  ): void => {
    if (!L || x0 < L.a || x1 > L.b) return;
    const y = deckOf(k, L)((x0 + x1) / 2) + 0.14;
    parts.solid.box(
      [(x0 + x1) / 2, y + tall / 2, 0],
      [(x1 - x0) / 2, 0, 0],
      [0, tall / 2, 0],
      [0, 0, hw],
      colour,
    );
    if (colour !== grating) return;
    for (const x of along(x0 + 0.2, x1 - 0.2, 0.4))
      parts.lines.seg(
        [x, y + tall + 0.01, -hw],
        [x, y + tall + 0.01, hw],
        0.04,
        "#000000",
        0.4,
      );
  };
  const Q = lv.find((L) => L.id === "quarterdeck");
  const F = lv.find((L) => L.id === "forecastle");
  const Pp = lv.find((L) => L.id === "poop");
  // The quarterdeck's close-up: the skylight planked over, the walk clear.
  if (!k.state.deck) {
    flatBox(Q, 20.6, 23.4, 1.3, 0.16, grating);
    flatBox(Q, 15.2, 17.4, 1.0, 0.16, grating);
  }
  flatBox(Pp, 4.6, 6.4, 0.9, 0.5, "#8a7658");
  flatBox(F, 44.4, 46.8, 1.2, 0.16, grating);
  // The flag lockers against the taffrail.
  if (Pp) {
    const a0 = aftEnd(k, Pp) + 0.12;
    flatBox(Pp, a0, a0 + 0.7, 2.4, 0.7, "#8a7658");
  }
  // The bitts abaft each mast that stands on an open deck.
  const post = "#2a2826";
  for (const mast of k.spec.rig.masts) {
    const x = mast.x - 1.05;
    const L = lv.find((l) => l.id !== "waist" && x - 0.3 > l.a && mast.x < l.b);
    if (!L) continue;
    const y = deckOf(k, L)(x) + 0.14;
    for (const z of [-0.62, 0.62])
      parts.solid.box(
        [x, y + 0.55, z],
        [0.1, 0, 0],
        [0, 0.55, 0],
        [0, 0, 0.1],
        post,
      );
    parts.solid.box(
      [x, y + 0.78, 0],
      [0.08, 0, 0],
      [0, 0.09, 0],
      [0, 0, 0.85],
      post,
    );
  }
  // The belfry at the forecastle's break, and the galley's funnel.
  if (F) {
    const x = F.a + 0.5;
    const y = deckOf(k, F)(x) + 0.14;
    for (const z of [-0.55, 0.55])
      parts.solid.box(
        [x, y + 0.9, z],
        [0.09, 0, 0],
        [0, 0.9, 0],
        [0, 0, 0.09],
        "#2a2826",
      );
    parts.solid.box(
      [x, y + 1.9, 0],
      [0.3, 0, 0],
      [0, 0.12, 0],
      [0, 0, 0.75],
      k.type.paint.band,
    );
    parts.solid.tube(
      [x + 3.4, y, 0],
      [x + 3.4, y + 1.5, 0],
      0.22,
      0.2,
      "#2a2826",
      8,
      true,
    );
  }
}

/** Hammocks stowed in the nettings along a stretch's rail, under their white cloths. */
function hammocks(k: Kit, L: Level, side: Side): void {
  const { h, spec, parts } = k;
  if (!spec.details.hammockNettings) return;
  const top = (x: number): number => k.base(x) + L.step;
  const a = L.stern ? h.sternX(top(L.a)) + 1.3 : L.a + 0.35;
  const b = L.id === "forecastle" ? L.b - 0.8 : L.b - 0.35;
  if (b - a < 1) return;
  const xs = along(a, b, 0.55);
  const rng = k.rng(`hammocks${L.id}${side}`);
  const bumps = xs.map(() => (rng() - 0.5) * 0.07);
  const tall = 0.72;
  const colour = k.type.paint.hammocks;
  // The roll's section: up its outer face, over its crown, down inboard.
  const section: readonly (readonly [number, number])[] = [
    [0, 0.05],
    [tall * 0.86, 0.02],
    [tall, 0.2],
    [tall * 0.9, 0.42],
    [0, 0.5],
  ];
  const at = (i: number, j: number): V3 => {
    const x = xs[i];
    const y = top(x);
    const [dy, dz] = section[j];
    return [
      x,
      y + dy + (j > 0 && j < 4 ? bumps[i] : 0),
      side * (k.hb(x, y) - dz),
    ];
  };
  parts.solid.grid(xs.length - 1, section.length - 1, at, colour);
  for (const i of [0, xs.length - 1])
    parts.solid.face(
      section.map((_, j) => at(i, j)),
      colour,
      { normal: [i === 0 ? -1 : 1, 0, 0] },
    );
  // The cranes that hold the netting, and its rail.
  const crane = "#4b4741";
  const outer = (x: number, dy: number): V3 => [
    x,
    top(x) + dy,
    side * (k.hb(x, top(x)) - 0.01),
  ];
  for (let x = a + 0.5; x < b; x += 1.9)
    parts.lines.seg(outer(x, -0.05), outer(x, tall * 0.9), 0.05, crane, 0.9);
  parts.lines.path(
    xs.map((x) => outer(x, 0.02)),
    0.05,
    crane,
    0.7,
  );
}
