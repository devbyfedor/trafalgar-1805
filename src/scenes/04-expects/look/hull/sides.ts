import { offsetLine, sheerY } from "@/components/ship/geometry/sheer";
import type { GunDeckSpec, SheerLine } from "@/components/ship/types";
import type { V3 } from "@/scenes/03-fleets/look/math";
import type { Steps } from "../../slices";
import { type Colour, mixColour } from "../builders";
import {
  along,
  CHANNEL_OUT,
  disc,
  type Kit,
  lerp,
  SIDES,
  type Side,
} from "./kit";

/**
 * The Victory's sides: the black side over scene 3's form with scene 1's
 * bands, copper, lids and ports laid on it where the elevation has them;
 * the raised decks' bulwarks; the planking's strakes and the mouldings as
 * lines; the channels with their deadeyes and chains; the entry port and
 * the side steps.
 */

type Line = (x: number) => number;

export function portCentres(deck: GunDeckSpec): number[] {
  if (deck.xs) return [...deck.xs];
  const n = deck.portsPerSide;
  if (n === 1) return [(deck.firstX + deck.lastX) / 2];
  return Array.from(
    { length: n },
    (_, i) => deck.firstX + ((deck.lastX - deck.firstX) * i) / (n - 1),
  );
}

/** A stretch of the ship with one height of bulwark over the sheer rail. */
export interface Level {
  id: "poop" | "quarterdeck" | "waist" | "forecastle";
  /** From (the first: the stern, which rakes) and to, m. */
  a: number;
  b: number;
  /** The bulwark's rise over the sheer rail, m. */
  step: number;
  /** The first level ends aft on the stern's own line. */
  stern: boolean;
}

export function levels(k: Kit): Level[] {
  const { hull } = k.spec;
  const out: Level[] = [];
  let a = k.h.taffrailX;
  if (hull.poop) {
    out.push({
      id: "poop",
      a,
      b: hull.poop.startX,
      step: hull.poop.rail,
      stern: true,
    });
    a = hull.poop.startX;
  }
  out.push({
    id: "quarterdeck",
    a,
    b: hull.quarterdeck.startX,
    step: hull.quarterdeck.rail,
    stern: out.length === 0,
  });
  out.push({
    id: "waist",
    a: hull.quarterdeck.startX,
    b: hull.forecastle.endX,
    step: 0,
    stern: false,
  });
  out.push({
    id: "forecastle",
    a: hull.forecastle.endX,
    b: k.h.beakX,
    step: hull.forecastle.rail,
    stern: false,
  });
  return out;
}

/** In steps (`../../slices.ts`). */
export function* buildSides(k: Kit): Steps {
  for (const side of SIDES) {
    yield* skin(k, side);
    yield "sides: the skin";
    bulwarks(k, side);
    yield "sides: the bulwarks";
    yield* ports(k, side);
    yield "sides: the ports";
    // The strakes' lines are a texture of the side close to; a ship built
    // light, far off, goes without them.
    if (!k.light) {
      yield* planking(k, side);
      yield "sides: the planking";
    }
    mouldings(k, side);
    yield "sides: the mouldings";
    channels(k, side);
    yield "sides: the channels";
    entry(k, side);
    yield "sides: the entry";
  }
}

// ---- The side's surface -------------------------------------------------------

function* skin(k: Kit, side: Side): Steps {
  const { h, spec, parts } = k;
  const { hull } = spec;
  const P = k.type.paint;
  const flat =
    (y: number): Line =>
    () =>
      y;
  const on =
    (line: SheerLine): Line =>
    (x) =>
      sheerY(line, hull.sheer, x);
  // The rows of the surface lie on the edges of what is painted on it, so
  // every band's edge is a crisp line that follows the sheer.
  const lines: Line[] = [flat(-1)];
  const colours: Colour[] = [];
  const push = (to: Line, colour: Colour, least: number): void => {
    const from = lines[lines.length - 1];
    const rows = Math.max(least, Math.ceil((to(27) - from(27)) / 0.3));
    for (let r = 1; r <= rows; r++) {
      const t = r / rows;
      lines.push(r === rows ? to : (x) => lerp(from(x), to(x), t));
      colours.push(colour);
    }
  };
  push(flat(-0.12), P.copper, 2);
  // Verdigris where the copper meets the sea.
  push(flat(0.08), mixColour(P.copper, spec.paint.copperShade, 0.7), 1);
  push(flat(hull.copperAbove), P.copper, 1);
  // The paint's kinds (scene 3's, `03-fleets/look/paints.ts`): a band
  // along each tier of ports (the British "a la Nelson", Badcock's "double
  // yellow sides"); one broad streak over the upper tier, along the lower
  // deck's sheer and cut off at the rail ("a broad single red or yellow
  // streak"); or all black.
  const noBands = P.bands === "none";
  const broad = noBands ? null : (P.broadBand ?? null);
  if (broad) {
    const low = spec.gunDecks[0];
    const rise = low
      ? { riseAft: low.sill.riseAft, riseFwd: low.sill.riseFwd }
      : { riseAft: 1.5, riseFwd: 1.7 };
    const below: Line = (x) =>
      Math.min(sheerY({ y: broad.y0, ...rise }, hull.sheer, x), k.base(x));
    const top: Line = (x) =>
      Math.min(sheerY({ y: broad.y1, ...rise }, hull.sheer, x), k.base(x));
    push(below, P.hull, 2);
    const cut = (x: number) => top(x) >= k.base(x) - 0.01;
    if (cut(27)) push(top, P.band, 3);
    else {
      push((x) => Math.max(below(x), top(x) - 0.08), P.band, 3);
      // The strake above stands proud: a thin shadow under it.
      push(top, mixColour(P.band, "#000000", 0.18), 1);
    }
  } else if (!noBands) {
    const banded = spec.gunDecks
      .filter((d) => d.band)
      .sort((a, b) => a.sill.y - b.sill.y);
    for (const deck of banded) {
      const band = deck.band;
      if (!band) continue;
      const taper = band.taper ?? 0;
      const lower: SheerLine = {
        y: deck.sill.y - band.below,
        riseAft: deck.sill.riseAft + taper,
        riseFwd: deck.sill.riseFwd + taper,
      };
      const upper = offsetLine(deck.sill, deck.port.height + band.above);
      push(on(lower), spec.paint.wale, 2);
      // The white ribbons edging each band (the Trinidad as Badcock saw
      // her: scene 3's `bandEdge`), a line of paint at its foot and head.
      const edge = P.bandEdge;
      if (edge) {
        push(on(offsetLine(lower, 0.1)), edge, 1);
        push(on(offsetLine(upper, -0.2)), P.band, 2);
        push(on(offsetLine(upper, -0.08)), edge, 1);
      } else push(on(offsetLine(upper, -0.08)), P.band, 2);
      // The strake above stands proud: a thin shadow under it.
      push(on(upper), mixColour(P.band, "#000000", 0.18), 1);
    }
  }
  const last = lines[lines.length - 1];
  if (k.base(27) - last(27) > 0.02) push(k.base, P.hull, 4);
  const R = colours.length;

  // From the stern to the beakhead bulkhead.
  const nu = k.light ? 66 : 132;
  const xEnd = h.beakX;
  yield "sides: the skin's lines";
  yield* parts.solid.gridSteps(
    nu,
    R,
    (i, j) => {
      const u = i / nu;
      const t = lerp(u, 0.5 - 0.5 * Math.cos(Math.PI * u), 0.55);
      const line = lines[j];
      let x = 27;
      let y = line(x);
      for (let n = 0; n < 4; n++) {
        const xs = h.sternX(y);
        x = xs + (xEnd - xs) * t;
        y = line(x);
      }
      return k.pt(x, y, side);
    },
    (_i, j) => colours[j],
    { perCell: true },
  );
  // The bow under the head: on to the stem, up to the head's platform.
  const nb = 16;
  const yb = h.beakBottom;
  yield* parts.solid.gridSteps(
    nb,
    R,
    (i, j) => {
      const t = 1 - (1 - i / nb) ** 2;
      const line = lines[j];
      let x = xEnd;
      let y = Math.min(line(x), yb);
      for (let n = 0; n < 4; n++) {
        x = xEnd + (h.stemX(y) - xEnd) * t;
        y = Math.min(line(x), yb);
      }
      return k.pt(x, y, side);
    },
    (_i, j) => colours[j],
    { perCell: true },
  );
}

// ---- The bulwarks ---------------------------------------------------------------

function bulwarks(k: Kit, side: Side): void {
  const { h, parts } = k;
  const P = k.type.paint;
  const lv = levels(k);
  for (let n = 0; n < lv.length; n++) {
    const L = lv[n];
    const top = (x: number): number => k.base(x) + L.step;
    const cols = Math.max(2, Math.ceil((L.b - L.a) / 0.7));
    // Where this stretch is at height y: its after end rakes with the stern.
    const xAt = (t: number, yOf: (x: number) => number, inset = 0): number => {
      if (!L.stern) return lerp(L.a, L.b, t);
      let x = lerp(L.a, L.b, t);
      for (let m = 0; m < 3; m++) x = lerp(h.sternX(yOf(x)) + inset, L.b, t);
      return x;
    };
    // The outer face over the sheer rail.
    if (L.step > 0)
      parts.solid.grid(
        cols,
        2,
        (i, j) => {
          const v = j / 2;
          const yOf = (x: number) => lerp(k.base(x), top(x), v);
          const x = xAt(i / cols, yOf);
          return k.pt(x, yOf(x), side);
        },
        P.hull,
      );
    // The rail's cap.
    parts.solid.grid(
      cols,
      1,
      (i, j) => {
        const x = xAt(i / cols, top);
        const y = top(x);
        return [x, y, side * (j === 0 ? k.hb(x, y) : k.inner(x, y))];
      },
      P.hull,
    );
    // The inner face, in the inboard colour, down to the deck.
    parts.solid.grid(
      cols,
      2,
      (i, j) => {
        const v = j / 2;
        const yOf = (x: number) =>
          lerp(top(x) - k.type.form.bulwark, top(x), v);
        const x = xAt(i / cols, yOf, 0.35);
        const y = yOf(x);
        return [x, y, side * k.inner(x, y)];
      },
      P.inboard,
    );
    // The drift at its end: the wall's own end where the next is lower or higher.
    const next = lv[n + 1];
    if (next && next.step !== L.step) {
      const x = L.b;
      const lo = k.base(x) + Math.min(L.step, next.step);
      const hi = k.base(x) + Math.max(L.step, next.step);
      parts.solid.face(
        [
          [x, lo, side * k.hb(x, lo)],
          [x, hi, side * k.hb(x, hi)],
          [x, hi, side * k.inner(x, hi)],
          [x, lo, side * k.inner(x, lo)],
        ],
        P.hull,
        { normal: [next.step < L.step ? 1 : -1, 0, 0] },
      );
    }
  }
}

// ---- Ports and lids -------------------------------------------------------------

const PORT_DARK = "#120f0e";
const GUN = "#1b1918";

/**
 * A closed lid's colour by the paint (scene 3's rules, `03-fleets/look/
 * hull.ts`): red where the type's red lids are (the Spanish tiers a source
 * shows so); in a band of the "chequer" style the lid keeps the hull's dark
 * (the British and Badcock's "double" sides), in a "plain" band (a broad
 * streak, red bands) the band's own colour; off any band, the dark lid.
 */
function lidColour(k: Kit, deck: GunDeckSpec, cx: number, mid: number): Colour {
  const P = k.type.paint;
  if (P.redLids?.includes(deck.id)) return P.lidRed ?? "#93533c";
  if (P.bandStyle !== "plain" || P.bands === "none") return P.portLid;
  const broad = P.broadBand;
  if (broad) {
    const low = k.spec.gunDecks[0];
    const rise = low
      ? { riseAft: low.sill.riseAft, riseFwd: low.sill.riseFwd }
      : { riseAft: 1.5, riseFwd: 1.7 };
    const sheer = k.spec.hull.sheer;
    const y0 = sheerY({ y: broad.y0, ...rise }, sheer, cx);
    const y1 = sheerY({ y: broad.y1, ...rise }, sheer, cx);
    return mid > y0 && mid < y1 ? P.band : P.portLid;
  }
  return deck.band ? P.band : P.portLid;
}

/**
 * A port's lid hauled up for action: hinged along the port's head, swung
 * up and out a little above the level (115° from hanging shut), its outer
 * face painted as the side about it, its inner face the port's red lining
 * (scene 1's `portLining`: the linings of open ports and the inner faces
 * of lids).
 */
function raisedLid(
  k: Kit,
  side: Side,
  at: (u: number, v: number, out: number) => V3,
  ph: number,
  outer: Colour,
): void {
  const { parts } = k;
  const swing = (115 * Math.PI) / 180;
  const h0 = at(-1, 1, 0.06);
  const h1 = at(1, 1, 0.06);
  const mid = at(0, 1, 0.06);
  const n = k.nrm(mid[0], mid[1], side);
  // Closed, the lid hangs down the side from its hinge; opened, its free
  // edge is swung up and out.
  const free = (h: V3): V3 => [
    h[0] + n[0] * ph * Math.sin(swing),
    h[1] - ph * Math.cos(swing) + n[1] * ph * Math.sin(swing),
    h[2] + n[2] * ph * Math.sin(swing),
  ];
  const f0 = free(h0);
  const f1 = free(h1);
  // Its two faces, a lid's thickness apart: the outer face, square to the
  // side when shut, turned up with the swing.
  const up: V3 = [
    n[0] * Math.cos(swing),
    Math.sin(swing) + n[1] * Math.cos(swing),
    n[2] * Math.cos(swing),
  ];
  const t = 0.05;
  const lift = (p: V3): V3 => [
    p[0] + up[0] * t,
    p[1] + up[1] * t,
    p[2] + up[2] * t,
  ];
  parts.solid.face([lift(h0), lift(h1), lift(f1), lift(f0)], outer, {
    normal: up,
  });
  parts.solid.face([h0, f0, f1, h1], k.spec.paint.portLining, {
    normal: [-up[0], -up[1], -up[2]],
  });
}

function* ports(k: Kit, side: Side): Steps {
  const { spec, parts } = k;
  const sheer = spec.hull.sheer;
  const lining = mixColour(spec.paint.portLining, PORT_DARK, 0.15);
  const hi = "#5d5650";
  // Her lids open on the side toward the enemy once she fires (the
  // moment's `portsOpen`, on the side the build names, or both).
  const allOpen =
    k.state.moment.portsOpen &&
    (k.build.openSide === undefined || k.build.openSide === side);
  for (const deck of spec.gunDecks) {
    yield "sides: a deck's ports";
    const open = new Set(deck.openPorts ?? []);
    const w = deck.port.width;
    const ph = deck.port.height;
    portCentres(deck).forEach((cx, i) => {
      const sill = sheerY(deck.sill, sheer, cx);
      const slope =
        sheerY(deck.sill, sheer, cx + 0.5) - sheerY(deck.sill, sheer, cx - 0.5);
      // (u, v): -1..1 across the port, 0..1 up it; `out` proud of the side.
      const at = (u: number, v: number, out: number): V3 =>
        k.pt(cx + (u * w) / 2, sill + v * ph + (slope * u * w) / 2, side, out);
      // A piece of the port, following the side's own round.
      const piece = (
        u0: number,
        u1: number,
        v0: number,
        v1: number,
        out: number,
        colour: Colour,
      ): void => {
        const rows = Math.max(1, Math.ceil(((v1 - v0) * ph) / 0.24));
        parts.solid.grid(
          1,
          rows,
          (a, b) => at(a === 0 ? u0 : u1, lerp(v0, v1, b / rows), out),
          colour,
        );
      };
      if (open.has(i) || allOpen) {
        piece(-1, 1, 0, 1, 0.04, PORT_DARK);
        // The red lining: a frame inside the opening.
        const q = 0.16;
        piece(-1, 1, 0, q, 0.055, lining);
        piece(-1, 1, 1 - q, 1, 0.055, lining);
        piece(-1, -1 + 2 * q, q, 1 - q, 0.055, lining);
        piece(1 - 2 * q, 1, q, 1 - q, 0.055, lining);
        // A lidded port opened for action: its lid hauled up and out on its
        // hinges over the port, its red inner face under it.
        const lidded = !open.has(i);
        if (lidded)
          raisedLid(k, side, at, ph, lidColour(k, deck, cx, sill + ph / 2));
        // The gun, run out a little (in action, its muzzle well out of the
        // port), its muzzle's face painted red.
        const yc = sill + ph * 0.42;
        const r = Math.min(w, ph) * 0.19;
        const zs = k.hb(cx, yc);
        // The quarterdeck's close-up builds its guns forward of the break
        // inboard (`deck/furniture.ts`): here only the muzzle's stub.
        const built =
          !!k.state.deck &&
          deck.id === "quarterdeck" &&
          cx > (spec.hull.poop?.startX ?? 0);
        const onDeck =
          !built && (deck.id === "quarterdeck" || deck.id === "forecastle");
        const out = allOpen ? 0.85 : 0.42;
        const breech: V3 = [
          cx,
          yc,
          side * (zs - (onDeck ? 2.3 : built ? 0.3 : 0.5)),
        ];
        const muzzle: V3 = [cx, yc, side * (zs + out)];
        parts.solid.tube(breech, muzzle, r * 1.3, r * 1.08, GUN, 10, true);
        disc(
          parts.solid,
          [cx, yc, side * (zs + out + 0.01)],
          [0, 0, side],
          r,
          spec.paint.portLining,
        );
        if (onDeck) {
          // Its carriage on the deck.
          const deckY = k.deckY(cx);
          parts.solid.box(
            [cx, (deckY + yc - r) / 2, side * (zs - 1.45)],
            [0.4, 0, 0],
            [0, (yc - r - deckY) / 2, 0],
            [0, 0, 0.75],
            "#6b4532",
          );
        }
        return;
      }
      piece(-1, 1, 0, 1, 0.06, lidColour(k, deck, cx, sill + ph / 2));
      // The lid's highlight along its top, and its two hinge straps.
      const ex = 0.1 / w;
      const ey = 0.05 / ph;
      parts.lines.seg(
        at(-1 + ex, 1 - ey, 0.1),
        at(1 - ex, 1 - ey, 0.1),
        0.045,
        hi,
      );
      for (const s of [-1, 1])
        parts.lines.path(
          [1 - 0.14 / ph, 0.72, 0.45].map((v) => at(s * 0.6, v, 0.1)),
          0.045,
          hi,
        );
    });
    if (deck.bowPort) {
      // Two side-hinged half lids, closed.
      const cx = deck.bowPort.x;
      const sill = sheerY(deck.sill, sheer, cx) + 0.05;
      const bw = w * 0.8;
      const bh = ph * 0.8;
      const at = (u: number, v: number, out: number): V3 =>
        k.pt(cx + (u * bw) / 2, sill + v * bh, side, out);
      parts.solid.grid(
        2,
        3,
        (a, b) => at(a - 1, b / 3, 0.06),
        k.type.paint.portLid,
      );
      parts.lines.path(
        [0.06, 0.5, 0.94].map((v) => at(0, v, 0.1)),
        0.045,
        hi,
      );
    }
  }
}

// ---- Drawn lines: the strakes and the mouldings ----------------------------------

function* planking(k: Kit, side: Side): Steps {
  const { h, spec, parts } = k;
  const rail = spec.hull.rail;
  const rng = k.rng(`planking${side}`);
  for (let i = 0; ; i++) {
    yield "sides: a strake";
    const y0 = 0.52 + i * 0.59 + rng() * 0.12;
    if (y0 > rail.y + 1.2) break;
    const line: SheerLine = {
      y: y0,
      riseAft: rail.riseAft * 1.8,
      riseFwd: rail.riseFwd * 1.8,
    };
    const a = h.sternX(y0 + 1) + 0.3 + rng() * 3;
    const b = h.bowX(Math.min(y0 + 1, h.beakBottom - 0.2)) - 0.3 - rng() * 3;
    let run: V3[] = [];
    const flush = (): void => {
      if (run.length > 1) parts.lines.path(run, 0.035, "#000000", 0.4);
      run = [];
    };
    for (const x of along(a, b, 1.1)) {
      const y = sheerY(line, spec.hull.sheer, x);
      const inside =
        y < h.rail(x) - 0.12 && x > h.sternX(y) + 0.1 && x < h.bowX(y) - 0.1;
      if (!inside) {
        flush();
        continue;
      }
      run.push(k.pt(x, y, side, 0.022));
    }
    flush();
  }
}

function mouldings(k: Kit, side: Side): void {
  const { h, parts } = k;
  const lv = levels(k);
  const colour = "#4a4744";
  for (const d of [0.32, 0.95]) {
    for (let n = 0; n < lv.length; n++) {
      const L = lv[n];
      const top = (x: number): number => k.base(x) + L.step;
      const a = L.stern ? h.sternX(top(L.a) - d) + 0.05 : L.a;
      parts.lines.path(
        along(a, L.b, 0.8).map((x) => k.pt(x, top(x) - d, side, 0.03)),
        0.06,
        colour,
        0.8,
      );
      const next = lv[n + 1];
      if (next && next.step !== L.step)
        parts.lines.seg(
          k.pt(L.b, top(L.b) - d, side, 0.03),
          k.pt(L.b, k.base(L.b) + next.step - d, side, 0.03),
          0.06,
          colour,
          0.8,
        );
    }
  }
}

// ---- Channels, deadeyes and chains ------------------------------------------------

/** Where a mast's shrouds and backstays come down, as scene 3's rig has them. */
export function shroudFeet(k: Kit, mast: string, side: Side): V3[] {
  const { spec } = k;
  const ch = spec.details.channels.find((c) => c.mast === mast);
  const m = spec.rig.masts.find((q) => q.id === mast);
  if (!ch || !m) return [];
  const n = m.shroudsPerSide + (m.backstaysPerSide ?? 3);
  const feet: V3[] = [];
  for (let i = 0; i < n; i++) {
    const x =
      ch.startX + 0.4 + ((ch.endX - ch.startX - 0.8) * i) / Math.max(1, n - 1);
    const y = k.channelY(ch.y, x);
    feet.push([x, y + 0.36, side * (k.hb(x, y) + 0.8)]);
  }
  return feet;
}

function channels(k: Kit, side: Side): void {
  const { spec, parts } = k;
  const P = k.type.paint;
  const thick = 0.26;
  const iron = "#1f1d1b";
  for (const ch of spec.details.channels) {
    const xs = along(ch.startX, ch.endX, 0.7);
    const y = (x: number): number => k.channelY(ch.y, x);
    const p = (x: number, dy: number, out: number): V3 =>
      k.pt(x, y(x) + dy, side, out);
    const n = xs.length - 1;
    // The board: its top, its outer edge, its underside, its two ends.
    parts.solid.grid(n, 1, (i, j) => p(xs[i], 0, j * CHANNEL_OUT), P.hull);
    parts.solid.grid(n, 1, (i, j) => p(xs[i], -j * thick, CHANNEL_OUT), P.hull);
    parts.solid.grid(n, 1, (i, j) => p(xs[i], -thick, j * CHANNEL_OUT), P.hull);
    for (const x of [ch.startX, ch.endX])
      parts.solid.face(
        [
          p(x, 0, 0),
          p(x, 0, CHANNEL_OUT),
          p(x, -thick, CHANNEL_OUT),
          p(x, -thick, 0),
        ],
        P.hull,
        { normal: [x === ch.startX ? -1 : 1, 0, 0] },
      );
    // The light along its top edge.
    parts.lines.path(
      xs.map((x) => p(x, 0.02, CHANNEL_OUT + 0.01)),
      0.05,
      "#5e5953",
    );
    for (const foot of shroudFeet(k, ch.mast, side)) {
      const x = foot[0];
      // The deadeye, its strop down to the board, its chain to the side.
      parts.solid.tube(
        [x, foot[1], foot[2] - side * 0.07],
        [x, foot[1], foot[2] + side * 0.07],
        0.19,
        0.19,
        iron,
        8,
        true,
      );
      parts.lines.seg(foot, [x, foot[1] - 0.36, foot[2]], 0.09, iron);
      parts.lines.seg(
        p(x, -thick, CHANNEL_OUT - 0.04),
        p(x - 0.22, -thick - 1.75, 0.05),
        0.09,
        iron,
      );
    }
  }
}

// ---- The entry port and the side steps ---------------------------------------------

function entry(k: Kit, side: Side): void {
  const { h, spec, parts } = k;
  const steps = spec.details.sideSteps;
  if (!steps) return;
  const P = k.type.paint;
  const sheer = spec.hull.sheer;
  const x = steps.x;
  const top = h.rail(x) - 0.25;
  const middle = spec.gunDecks.find((d) => d.id === "middle");
  const upper = spec.gunDecks.find((d) => d.id === "upper");
  // The entry port: a door on the middle deck, between two of its ports.
  let door: [number, number] | null = null;
  if (middle) {
    const y0 = sheerY(middle.sill, sheer, x) - 0.38;
    const y1 = y0 + 1.72;
    door = [y0, y1];
    const hw = 0.44;
    const at = (dx: number, y: number, out: number): V3 =>
      k.pt(x + dx, y, side, out);
    const n = k.nrm(x, (y0 + y1) / 2, side);
    // A piece of it, following the side's own round.
    const piece = (
      d0: number,
      d1: number,
      out: number,
      colour: Colour,
    ): void => {
      const rows = Math.ceil((y1 - y0) / 0.22);
      parts.solid.grid(
        1,
        rows,
        (i, j) => at(i === 0 ? d0 : d1, lerp(y0, y1, j / rows), out),
        colour,
      );
    };
    piece(-hw, hw, 0.04, PORT_DARK);
    const trim = P.sternTrim;
    piece(-hw - 0.13, -hw, 0.07, trim);
    piece(hw, hw + 0.13, 0.07, trim);
    // Its canopy: a low carved arch.
    const arch: V3[] = [at(-hw - 0.2, y1, 0.08)];
    for (let i = 0; i <= 8; i++) {
      const a = Math.PI * (1 - i / 8);
      arch.push(
        at(Math.cos(a) * (hw + 0.2), y1 + 0.12 + Math.sin(a) * 0.3, 0.08),
      );
    }
    arch.push(at(hw + 0.2, y1, 0.08));
    parts.solid.face(arch, trim, { normal: n });
    for (const s of [-1, 1])
      parts.lines.path(
        along(y0, y1, 0.25).map((y) => at(s * hw, y, 0.1)),
        0.04,
        "#000000",
        0.5,
      );
  }
  // The steps up the side, and their two ropes.
  let gun: [number, number] | null = null;
  if (upper) {
    const near = portCentres(upper).find((c) => Math.abs(c - x) < 0.9);
    if (near !== undefined) {
      const s = sheerY(upper.sill, sheer, near);
      gun = [s - 0.12, s + upper.port.height + 0.12];
    }
  }
  const within = (y: number, r: [number, number] | null): boolean =>
    r !== null && y > r[0] - 0.12 && y < r[1] + 0.45;
  for (let y = 0.45; y < top; y += 0.42) {
    if (within(y, door) || within(y, gun)) continue;
    const c = k.pt(x, y + 0.055, side, 0.07);
    parts.solid.box(c, [0.42, 0, 0], [0, 0.055, 0], [0, 0, 0.07], "#3f3c39");
  }
  for (const s of [-1, 1])
    parts.lines.path(
      along(1.2, top, 0.6).map((y) => k.pt(x + s * 0.62, y, side, 0.05)),
      0.05,
      "#3f3c39",
      0.9,
    );
}
