import { offsetLine, sheerY } from "@/components/ship/geometry/sheer";
import type { GunDeckSpec, SheerLine } from "@/components/ship/types";
import type { V3 } from "@/scenes/03-fleets/look/math";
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

export function buildSides(k: Kit): void {
  for (const side of SIDES) {
    skin(k, side);
    bulwarks(k, side);
    ports(k, side);
    planking(k, side);
    mouldings(k, side);
    channels(k, side);
    entry(k, side);
  }
}

// ---- The side's surface -------------------------------------------------------

function skin(k: Kit, side: Side): void {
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
  const push = (to: Line, colour: Colour, rows: number): void => {
    const from = lines[lines.length - 1];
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
    push(on(offsetLine(upper, -0.08)), P.band, 2);
    // The strake above stands proud: a thin shadow under it.
    push(on(upper), mixColour(P.band, "#000000", 0.18), 1);
  }
  push(k.base, P.hull, 4);
  const R = colours.length;

  // From the stern to the beakhead bulkhead.
  const nu = 132;
  const xEnd = h.beakX;
  parts.solid.grid(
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
      return h.point(x, y, side);
    },
    (_i, j) => colours[j],
    { perCell: true },
  );
  // The bow under the head: on to the stem, up to the head's platform.
  const nb = 16;
  const yb = h.beakBottom;
  parts.solid.grid(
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
      return h.point(x, y, side);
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
          return h.point(x, yOf(x), side);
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
        return [x, y, side * (j === 0 ? h.hb(x, y) : k.inner(x, y))];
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
          [x, lo, side * h.hb(x, lo)],
          [x, hi, side * h.hb(x, hi)],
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

function ports(k: Kit, side: Side): void {
  const { h, spec, parts } = k;
  const sheer = spec.hull.sheer;
  const P = k.type.paint;
  const lining = mixColour(spec.paint.portLining, PORT_DARK, 0.15);
  for (const deck of spec.gunDecks) {
    const open = new Set(deck.openPorts ?? []);
    const w = deck.port.width;
    const ph = deck.port.height;
    portCentres(deck).forEach((cx, i) => {
      const sill = sheerY(deck.sill, sheer, cx);
      const slope =
        sheerY(deck.sill, sheer, cx + 0.5) - sheerY(deck.sill, sheer, cx - 0.5);
      // (u, v): -1..1 across the port, 0..1 up it; `out` proud of the side.
      const at = (u: number, v: number, out: number): V3 =>
        h.point(
          cx + (u * w) / 2,
          sill + v * ph + (slope * u * w) / 2,
          side,
          out,
        );
      const n = h.normal(cx, sill + ph / 2, side);
      if (open.has(i)) {
        parts.solid.face(
          [at(-1, 0, 0.03), at(1, 0, 0.03), at(1, 1, 0.03), at(-1, 1, 0.03)],
          PORT_DARK,
          { normal: n },
        );
        // The red lining: a frame inside the opening.
        const q = 0.16;
        const ring: [number, number][] = [
          [-1, 0],
          [1, 0],
          [1, 1],
          [-1, 1],
        ];
        const inner = (c: [number, number]): [number, number] => [
          c[0] * (1 - 2 * q),
          c[1] === 0 ? q : 1 - q,
        ];
        for (let e = 0; e < 4; e++) {
          const a = ring[e];
          const b = ring[(e + 1) % 4];
          const a2 = inner(a);
          const b2 = inner(b);
          parts.solid.face(
            [
              at(a[0], a[1], 0.045),
              at(b[0], b[1], 0.045),
              at(b2[0], b2[1], 0.045),
              at(a2[0], a2[1], 0.045),
            ],
            lining,
            { normal: n },
          );
        }
        // The gun, run out a little, its muzzle's face painted red.
        const yc = sill + ph * 0.42;
        const r = Math.min(w, ph) * 0.19;
        const zs = h.hb(cx, yc);
        const onDeck = deck.id === "quarterdeck" || deck.id === "forecastle";
        const breech: V3 = [cx, yc, side * (zs - (onDeck ? 2.3 : 0.5))];
        const muzzle: V3 = [cx, yc, side * (zs + 0.42)];
        parts.solid.tube(breech, muzzle, r * 1.25, r, GUN, 10, true);
        disc(
          parts.solid,
          [cx, yc, side * (zs + 0.43)],
          [0, 0, side],
          r * 0.72,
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
      parts.solid.face(
        [at(-1, 0, 0.05), at(1, 0, 0.05), at(1, 1, 0.05), at(-1, 1, 0.05)],
        P.portLid,
        { normal: n },
      );
      // The lid's highlight along its top, and its two hinge straps.
      const hi = "#5d5650";
      const ex = 0.1 / w;
      const ey = 0.05 / ph;
      parts.lines.seg(
        at(-1 + ex, 1 - ey, 0.07),
        at(1 - ex, 1 - ey, 0.07),
        0.045,
        hi,
      );
      for (const s of [-1, 1])
        parts.lines.seg(
          at(s * 0.6, 1 - 0.14 / ph, 0.07),
          at(s * 0.6, 0.45, 0.07),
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
        h.point(cx + (u * bw) / 2, sill + v * bh, side, out);
      parts.solid.face(
        [at(-1, 0, 0.05), at(1, 0, 0.05), at(1, 1, 0.05), at(-1, 1, 0.05)],
        P.portLid,
        { normal: h.normal(cx, sill + bh / 2, side) },
      );
      parts.lines.seg(at(0, 0.06, 0.07), at(0, 0.94, 0.07), 0.045, "#5d5650");
    }
  }
}

// ---- Drawn lines: the strakes and the mouldings ----------------------------------

function planking(k: Kit, side: Side): void {
  const { h, spec, parts } = k;
  const rail = spec.hull.rail;
  const rng = k.rng(`planking${side}`);
  for (let i = 0; ; i++) {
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
      run.push(h.point(x, y, side, 0.022));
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
        along(a, L.b, 0.8).map((x) => h.point(x, top(x) - d, side, 0.03)),
        0.06,
        colour,
        0.8,
      );
      const next = lv[n + 1];
      if (next && next.step !== L.step)
        parts.lines.seg(
          h.point(L.b, top(L.b) - d, side, 0.03),
          h.point(L.b, k.base(L.b) + next.step - d, side, 0.03),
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
  const { h, spec } = k;
  const ch = spec.details.channels.find((c) => c.mast === mast);
  const m = spec.rig.masts.find((q) => q.id === mast);
  if (!ch || !m) return [];
  const n = m.shroudsPerSide + (m.backstaysPerSide ?? 3);
  const feet: V3[] = [];
  for (let i = 0; i < n; i++) {
    const x =
      ch.startX + 0.4 + ((ch.endX - ch.startX - 0.8) * i) / Math.max(1, n - 1);
    const y = k.channelY(ch.y, x);
    feet.push([x, y + 0.36, side * (h.hb(x, y) + 0.8)]);
  }
  return feet;
}

function channels(k: Kit, side: Side): void {
  const { h, spec, parts } = k;
  const P = k.type.paint;
  const thick = 0.26;
  const iron = "#1f1d1b";
  for (const ch of spec.details.channels) {
    const xs = along(ch.startX, ch.endX, 0.7);
    const y = (x: number): number => k.channelY(ch.y, x);
    const p = (x: number, dy: number, out: number): V3 =>
      h.point(x, y(x) + dy, side, out);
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
      h.point(x + dx, y, side, out);
    const n = h.normal(x, (y0 + y1) / 2, side);
    parts.solid.face(
      [
        at(-hw, y0, 0.04),
        at(hw, y0, 0.04),
        at(hw, y1, 0.04),
        at(-hw, y1, 0.04),
      ],
      PORT_DARK,
      { normal: n },
    );
    const trim = P.sternTrim;
    for (const s of [-1, 1])
      parts.solid.face(
        [
          at(s * hw, y0, 0.07),
          at(s * (hw + 0.13), y0, 0.07),
          at(s * (hw + 0.13), y1, 0.07),
          at(s * hw, y1, 0.07),
        ],
        trim,
        { normal: n },
      );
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
    parts.lines.path(
      [
        at(-hw, y0, 0.09),
        at(-hw, y1, 0.09),
        at(hw, y1, 0.09),
        at(hw, y0, 0.09),
      ],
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
    const c = h.point(x, y + 0.055, side, 0.07);
    parts.solid.box(c, [0.42, 0, 0], [0, 0.055, 0], [0, 0, 0.07], "#3f3c39");
  }
  for (const s of [-1, 1])
    parts.lines.path(
      along(1.2, top, 0.6).map((y) => h.point(x + s * 0.62, y, side, 0.05)),
      0.05,
      "#3f3c39",
      0.9,
    );
}
