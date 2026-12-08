import {
  add,
  cross,
  dot,
  lerp3,
  mul,
  norm,
  RAD,
  sub,
  type V3,
} from "@/scenes/03-fleets/look/math";
import type { FlagShow } from "@/scenes/03-fleets/look/types";
import { type Steps, whole } from "../../slices";
import {
  type AtlasBuilder,
  type AtlasPlace,
  Kind,
  type MeshBuilder,
} from "../builders";
import { colourOf } from "../drawn/flags";
import type { FarFlag, FarFlagDesign } from "../farMoments";
import { type Hoist, SIGNAL_FLAG, type SignalFlag } from "../victory";
import { type MastPlace, mastOf, type Rig, v3 } from "./layout";
import { headsailStay } from "./sails";
import { spankerPlace } from "./spars";

/**
 * The flags, as waving cloths with their designs drawn once on the atlas:
 * the vice-admiral's flag at the fore topgallant masthead, the White
 * Ensign at the gaff's peak, the Union Jacks on the fore topgallant stay
 * and the fore topmast stay, and the signal hoists, each flag under the
 * last on its halyard from the truck down. The air is light: they wave and
 * droop, never standing out stiff. A flag in free air streams with the
 * wind; one that hangs beside a set sail (the flag at the fore, the hoist
 * at the main, with the royals set and the wind nearly aft) is blown along
 * the sail's after face to leeward, since it cannot pass through the sail.
 */

const WHITE = "#ECE6D8";
const RED = "#B3261E";
const BLUE = "#1F2F5C";
const YELLOW = "#DDB13C";
const BLACK = "#262422";

type Ctx = CanvasRenderingContext2D;

function rect(
  c: Ctx,
  fill: string,
  x: number,
  y: number,
  w: number,
  h: number,
) {
  c.fillStyle = fill;
  c.fillRect(x, y, w, h);
}

function poly(
  c: Ctx,
  fill: string,
  pts: readonly (readonly [number, number])[],
) {
  c.fillStyle = fill;
  c.beginPath();
  pts.forEach(([x, y], i) => {
    if (i === 0) c.moveTo(x, y);
    else c.lineTo(x, y);
  });
  c.closePath();
  c.fill();
}

/** The Union of 1801 in a box: the crosses of St Andrew, St Patrick (counterchanged) and St George. */
function union(c: Ctx, x: number, y: number, w: number, h: number): void {
  c.save();
  c.beginPath();
  c.rect(x, y, w, h);
  c.clip();
  rect(c, BLUE, x, y, w, h);
  const cx = x + w / 2;
  const cy = y + h / 2;
  const corners: [number, number][] = [
    [x, y],
    [x + w, y],
    [x + w, y + h],
    [x, y + h],
  ];
  c.strokeStyle = WHITE;
  c.lineWidth = h * 0.2;
  for (const [px, py] of corners) {
    c.beginPath();
    c.moveTo(cx, cy);
    c.lineTo(px + (px - cx) * 0.2, py + (py - cy) * 0.2);
    c.stroke();
  }
  // St Patrick's saltire: each arm to one side of its diagonal, as a pinwheel.
  const wr = h / 15;
  for (const [px, py] of corners) {
    const dx = px - cx;
    const dy = py - cy;
    const l = Math.hypot(dx, dy);
    const ox = (dy / l) * wr;
    const oy = (-dx / l) * wr;
    const ex = px + dx * 0.2;
    const ey = py + dy * 0.2;
    poly(c, RED, [
      [cx, cy],
      [ex, ey],
      [ex + ox, ey + oy],
      [cx + ox, cy + oy],
    ]);
  }
  rect(c, WHITE, x, cy - h / 6, w, h / 3);
  rect(c, WHITE, cx - h / 6, y, h / 3, h);
  rect(c, RED, x, cy - h / 10, w, h / 5);
  rect(c, RED, cx - h / 10, y, h / 5, h);
  c.restore();
}

function drawDesign(d: FlagShow["design"], c: Ctx, w: number, h: number): void {
  const cw = h * 0.2;
  switch (d) {
    case "vice-admiral-white":
      rect(c, WHITE, 0, 0, w, h);
      rect(c, RED, 0, h / 2 - cw / 2, w, cw);
      rect(c, RED, w / 2 - cw / 2, 0, cw, h);
      break;
    case "admiral-blue":
      rect(c, BLUE, 0, 0, w, h);
      break;
    case "french-ensign":
      rect(c, BLUE, 0, 0, w / 3, h);
      rect(c, WHITE, w / 3, 0, w / 3, h);
      rect(c, RED, (2 * w) / 3, 0, w / 3 + 1, h);
      break;
    case "white-ensign":
      rect(c, WHITE, 0, 0, w, h);
      rect(c, RED, 0, h / 2 - cw / 2, w, cw);
      rect(c, RED, w / 2 - cw / 2, 0, cw, h);
      union(c, 0, 0, w / 2 - cw / 2, h / 2 - cw / 2);
      break;
    case "union-flag":
      union(c, 0, 0, w, h);
      break;
  }
}

/** The numeral flags of 1804 and Popham's telegraph flag (history-notes, "What the hoists looked like"). */
function drawSignal(f: SignalFlag, c: Ctx, w: number, h: number): void {
  const third = h / 3;
  switch (f) {
    case "1":
      rect(c, WHITE, 0, 0, w, h);
      rect(c, BLUE, 0, h * 0.4, w, h * 0.2);
      rect(c, BLUE, w / 2 - h * 0.1, 0, h * 0.2, h);
      break;
    case "2":
      rect(c, BLUE, 0, 0, w, h);
      rect(c, WHITE, w / 3, h / 3, w / 3, h / 3);
      break;
    case "3":
      rect(c, BLUE, 0, 0, w, h);
      c.strokeStyle = YELLOW;
      c.lineWidth = h * 0.19;
      c.beginPath();
      c.moveTo(-w * 0.1, -h * 0.1);
      c.lineTo(w * 1.1, h * 1.1);
      c.moveTo(w * 1.1, -h * 0.1);
      c.lineTo(-w * 0.1, h * 1.1);
      c.stroke();
      break;
    case "4":
      rect(c, WHITE, 0, 0, w, h);
      rect(c, RED, 0, 0, w / 2, h / 2);
      rect(c, RED, w / 2, h / 2, w / 2, h / 2);
      break;
    case "5":
      rect(c, YELLOW, 0, 0, w, h);
      rect(c, RED, 0, third, w, third);
      break;
    case "6":
      rect(c, BLUE, 0, 0, w, third);
      rect(c, WHITE, 0, third, w, third);
      rect(c, RED, 0, 2 * third, w, third + 1);
      break;
    case "7":
      rect(c, BLUE, 0, 0, w, h);
      rect(c, WHITE, w / 3, 0, w / 3, h);
      break;
    case "8":
    case "white":
      rect(c, WHITE, 0, 0, w, h);
      break;
    case "9":
      rect(c, YELLOW, 0, 0, w / 2, h);
      rect(c, BLUE, w / 2, 0, w / 2, h);
      break;
    case "0":
      rect(c, BLUE, 0, 0, w, h);
      poly(c, WHITE, [
        [0, 0],
        [w, 0],
        [0, h],
      ]);
      break;
    case "substitute":
      rect(c, YELLOW, 0, 0, w, h);
      rect(c, BLACK, 0, 0, w, h / 5);
      rect(c, BLACK, 0, (4 * h) / 5, w, h / 5);
      break;
    case "preparative":
      for (let k = 0; k < 5; k++)
        rect(c, k % 2 === 0 ? BLUE : WHITE, 0, (k * h) / 5, w, h / 5 + 1);
      break;
    case "telegraph":
      rect(c, WHITE, 0, 0, w, h);
      poly(c, RED, [
        [0, 0],
        [w, 0],
        [0, h],
      ]);
      break;
  }
}

/**
 * Pendants (A2 part 2a): long tapering streamers on a clear ground (the
 * atlas's clear texels are cut). A ship's distinguishing pendants in a
 * hoist are plain, yellow or red (No. 269: the Téméraire's yellow over
 * yellow, the Victory's yellow over red, from Nelson's pendant board;
 * history-notes, "The signals"); a French ship's commission pendant at
 * her main truck is one fifth blue, one fifth white and three fifths red
 * (history-notes, "The French fleet's look", after Willaumez 1831).
 */
function drawPendant(f: SignalFlag, c: Ctx, w: number, h: number): void {
  const taper: [number, number][] = [
    [0, 0],
    [w, h * 0.42],
    [w, h * 0.58],
    [0, h],
  ];
  c.save();
  c.beginPath();
  taper.forEach(([x, y], i) => {
    if (i === 0) c.moveTo(x, y);
    else c.lineTo(x, y);
  });
  c.closePath();
  c.clip();
  if (f === "pendant-french") {
    rect(c, BLUE, 0, 0, w / 5, h);
    rect(c, WHITE, w / 5, 0, w / 5, h);
    rect(c, RED, (2 * w) / 5, 0, (3 * w) / 5 + 1, h);
  } else rect(c, f === "pendant-red" ? RED : YELLOW, 0, 0, w, h);
  c.restore();
}

const PENDANTS: readonly SignalFlag[] = [
  "pendant-yellow",
  "pendant-red",
  "pendant-french",
];

/** A pendant's size, m: a signal pendant, and the French commission pendant (about a metre at the hoist; twice her beam long by the rule, less in the scene, its fly lost in its folds). */
const PENDANT = { hoist: 1.1, fly: 6 } as const;
const COMMISSION = { hoist: 1, fly: 15 } as const;

const SIGNALS: readonly SignalFlag[] = [
  "0",
  "1",
  "2",
  "3",
  "4",
  "5",
  "6",
  "7",
  "8",
  "9",
  "substitute",
  "preparative",
  "telegraph",
  "white",
];

/** The after face of a set sail that a flag is blown against. */
interface Wall {
  /** A point of the face's plane, and its normal, pointing aft. */
  p: V3;
  n: V3;
  /** Along the face, to leeward. */
  along: V3;
}

interface Fly {
  /** The hoist's upper corner, and the way its hoist runs down. */
  top: V3;
  down: V3;
  hoist: number;
  fly: number;
  /** The way it streams, level. */
  dir: V3;
  /** How much of its fly it reaches (the rest is in its folds). */
  reach: number;
  /** How far its fly end hangs, in hoists. */
  droop: number;
  seed: number;
  /** The sail it is blown against, if it hangs beside one. */
  wall?: Wall | null;
}

/**
 * Lays one flag: a fine grid, folded as it lies, waving by its vertices.
 * Beside a set sail (`wall`) it streams as far as the sail's after face
 * and lies along it to leeward from there, its folds standing off the
 * canvas: it never passes through the sail. Into the ship's own mapped
 * part, or `into` (a flag of its own: scene 4's signals by the minute).
 */
function cloth(
  r: Rig,
  place: AtlasPlace,
  f: Fly,
  into: MeshBuilder = r.parts.mapped,
): void {
  const nu = 30;
  const nv = 10;
  const side = norm(cross(f.dir, [0, 1, 0]));
  const amp = 0.14 * f.fly;
  const wall = f.wall ?? null;
  const closing = wall ? Math.max(0.25, -dot(f.dir, wall.n)) : 1;
  /** Where the cloth is at (u, v), and how it folds and waves there. */
  const lie = (u: number, v: number) => {
    const h = add(f.top, mul(f.down, v * f.hoist));
    const d = u * f.fly * f.reach;
    const wave = Math.sin(2 * Math.PI * 1.15 * u + f.seed + v * 0.9);
    let base = add(h, mul(f.dir, d));
    let out = side;
    let fold = amp * u ** 1.05 * wave;
    let sway = amp * 0.7 * u ** 1.3;
    if (wall) {
      const gap = Math.max(0, dot(sub(h, wall.p), wall.n));
      const run = gap / closing;
      // Pressed on the sail from where it meets it, over a short turn.
      const k = Math.min(1, Math.max(0, (d - run) / 0.5 + 0.5));
      if (d > run)
        base = add(add(h, mul(f.dir, run)), mul(wall.along, d - run));
      out = norm(lerp3(side, wall.n, k));
      const pressed = amp * 0.3 * u * (1.15 + wave);
      fold = fold * (1 - k) + pressed * k;
      sway *= 1 - 0.7 * k;
    }
    return { base, out, fold, sway };
  };
  into.grid(
    nu,
    nv,
    (i, j) => {
      const u = i / nu;
      const v = j / nv;
      // Slack in a light air: deep, slow folds that twist down the hoist,
      // the fly drooping, its lower corner hanging lowest.
      const at = lie(u, v);
      const droop = f.droop * f.hoist * u ** 1.7 * (0.85 + 0.3 * v);
      return add(add(at.base, mul(at.out, at.fold)), [0, -droop, 0]);
    },
    "#ffffff",
    {
      kind: Kind.Flag,
      rate: 1.5 + (f.seed % 1) * 0.5,
      uvAt: (i, j) => place(0.01 + (0.98 * i) / nu, 0.01 + (0.98 * j) / nv),
      motionAt: (i, j) => {
        const u = i / nu;
        const v = j / nv;
        const at = lie(u, v);
        return {
          wave: add(mul(at.out, at.sway), [0, 0.05 * f.hoist * u * u, 0]),
          phase: f.seed * 1.7 - 2 * Math.PI * 1.25 * u + v * 0.8,
        };
      },
    },
  );
}

/** The after face of the highest set sail of a mast, for a flag hanging beside it. */
function wallOf(r: Rig, m: MastPlace): Wall | null {
  const y = [...m.yards].reverse().find((x) => x.spec.sail && x.state.set);
  if (!y) return null;
  const aft = mul(y.n, -1);
  return {
    p: add(y.centre, mul(aft, y.spec.diameter / 2 + 0.34)),
    n: aft,
    along: mul(y.s, r.lee),
  };
}

/** A level direction, `deg` to leeward of the bow. */
function toLee(r: Rig, deg: number): V3 {
  return [Math.cos(deg * RAD), 0, r.lee * Math.sin(deg * RAD)];
}

/** The far ships' designs scene 3 has none for (`farMoments.ts`), on the geometry too. */
type AnyDesign = FlagShow["design"] | FarFlagDesign;

const FAR_DESIGNS: readonly string[] = [
  "spanish-ensign",
  "spanish-command",
  "spanish-pendant",
  "french-pendant",
];

const isFarDesign = (d: AnyDesign): d is FarFlagDesign =>
  FAR_DESIGNS.includes(d);

/**
 * A far design painted cell by cell from its colours (`drawn/flags.ts`,
 * `colourOf`: the arms of Castile and León, the stripes), two texels a
 * cell; a pendant tapers to its fly on a clear ground.
 */
function drawFarDesign(
  d: FarFlagDesign,
  c: Ctx,
  w: number,
  h: number,
  aspect: number,
): void {
  c.save();
  if (d.endsWith("pendant")) {
    c.beginPath();
    c.moveTo(0, 0);
    c.lineTo(w, h * 0.42);
    c.lineTo(w, h * 0.58);
    c.lineTo(0, h);
    c.closePath();
    c.clip();
  }
  const cell = 2;
  for (let y = 0; y < h; y += cell)
    for (let x = 0; x < w; x += cell) {
      c.fillStyle = colourOf(d, (x + cell / 2) / w, (y + cell / 2) / h, aspect);
      c.fillRect(x, y, cell, cell);
    }
  c.restore();
}

/** In steps (`../../slices.ts`): a flag a step. */
export function* buildFlags(r: Rig): Steps {
  const { atlas, lines } = r.parts;
  const paint = r.paint;
  const designs = new Map<string, AtlasPlace>();
  const designOf = (d: AnyDesign, hoist: number, fly: number) => {
    const far = isFarDesign(d);
    const key = far ? `${d}:${(fly / hoist).toFixed(2)}` : d;
    let p = designs.get(key);
    if (!p) {
      if (far) {
        const long = d.endsWith("pendant");
        const h = long ? 40 : 224;
        const w = long ? 384 : Math.round((h * fly) / hoist);
        p = atlas.patch(w, h, (c, pw, ph) =>
          drawFarDesign(d, c, pw, ph, fly / hoist),
        );
      } else {
        const h = d === "white-ensign" ? 320 : 224;
        const w = Math.round((h * fly) / hoist);
        p = atlas.patch(w, h, (c, pw, ph) => drawDesign(d, c, pw, ph));
      }
      designs.set(key, p);
    }
    return p;
  };
  // The signal flags this ship hoists (a later state is a new build; scene
  // 4 lays its hoists by the minute apart from her: `signals.ts`).
  const signals = yield* signalPatchesSteps(
    atlas,
    r.state.hoists.flatMap((h) => h.flags),
  );
  const halyard = (a: V3, b: V3) => lines.seg(a, b, 0.04, paint.running, 0.7);
  // Beside a set sail a flag streams as far as the sail's after face and
  // lies along it; in free air it streams with the wind.
  const beside = toLee(r, 30);
  let stayFlags = 0;
  let seed = 0.37;
  const colours: readonly (FlagShow | FarFlag)[] = [
    ...r.state.moment.flags,
    ...(r.state.extra ?? []),
  ];
  for (const f of colours) {
    yield "flags: a flag";
    seed += 1.93;
    const place = designOf(f.design, f.hoist, f.fly);
    // A pendant twice her beam long hangs in long folds in the light air.
    const streamer = f.fly / f.hoist > 8;
    // The allied colours in the light air: "waving", never standing out
    // stiff, the Bucentaure's large ensign hanging slack at the break and
    // Villeneuve's flag small and limp (history-notes, "The other ships",
    // O12, O20, O21, S19; 4a.15): less of the fly reached, more of it hung.
    const slack =
      f.design === "french-ensign" || f.design.startsWith("spanish");
    if (f.at.kind === "masthead") {
      const m = mastOf(r, f.at.mast);
      if (!m) continue;
      const truck = v3(m.lay.topgallantAt(m.spec.truckY - 0.2));
      const royal = m.yards.some((y) => y.spec.id === "royal" && y.state.set);
      // Its halyard, led aft and to leeward down to the deck.
      const x = m.spec.x - 22;
      const deck: V3 = [x, r.hull.rail(x) + 0.2, r.lee * r.hull.hb(x, 9) * 0.9];
      const top = lerp3(truck, deck, 0.004);
      const down = norm([deck[0] - top[0], deck[1] - top[1], deck[2] - top[2]]);
      cloth(r, place, {
        top: add(top, mul(down, 0.15)),
        down,
        hoist: f.hoist,
        fly: f.fly,
        dir: royal ? beside : r.wind,
        reach: streamer ? 0.5 : slack ? 0.62 : royal ? 0.78 : 0.85,
        droop: streamer ? 2.6 : slack ? 0.8 : royal ? 0.34 : 0.42,
        seed,
        wall: royal ? wallOf(r, m) : null,
      });
      halyard(truck, deck);
    } else if (f.at.kind === "gaffPeak") {
      const sp = spankerPlace(r);
      if (!sp) continue;
      const top = add(sp.peak, [0, -0.1, r.lee * 0.12]);
      cloth(r, place, {
        top,
        down: [0, -1, 0],
        hoist: f.hoist,
        fly: f.fly,
        dir: toLee(r, 24),
        reach: slack ? 0.62 : 0.84,
        droop: slack ? 0.8 : 0.45,
        seed,
      });
      const x = r.hull.taffrailX + 0.5;
      halyard(sp.peak, [x, r.hull.taffrailY + 0.3, r.lee * 1.2]);
    } else {
      // The first jack on the fore topgallant stay, the next on the fore
      // topmast stay above its staysail's head.
      const which = stayFlags++;
      const stay = headsailStay(
        r,
        which === 0 ? "flyingJib" : "foreTopmastStaysail",
      );
      if (!stay) continue;
      const sail = r.spec.rig.headsails.find(
        (h) => h.id === (which === 0 ? "flyingJib" : "foreTopmastStaysail"),
      );
      const set = sail
        ? (r.state.moment.headsails[sail.id] ?? sail.set)
        : false;
      const free = sail && set ? 1 - sail.luffFraction - 0.07 : 1;
      const along = Math.min(f.at.along, Math.max(0.08, free - 0.02));
      const top = add(lerp3(stay[0], stay[1], along), [0, -0.05, 0]);
      cloth(r, place, {
        top,
        down: [0, -1, 0],
        hoist: f.hoist,
        fly: f.fly,
        dir: toLee(r, 20),
        reach: 0.84,
        droop: 0.4,
        seed,
      });
    }
  }
  // The signal hoists: each flag under the last on its halyard.
  for (const h of r.state.hoists) {
    const laid = layHoist(r, h, signals, seed, () => r.parts.mapped);
    if (!laid) continue;
    seed = laid.seed;
    halyard(laid.truck, laid.deck);
  }
}

/**
 * The signal flags' designs on an atlas, each drawn once (the numerals,
 * the substitute, the preparative, the telegraph and white flags, then the
 * pendants), for the flags named in `flags`.
 */
export function signalPatches(
  atlas: AtlasBuilder,
  flags: readonly SignalFlag[],
): Map<SignalFlag, AtlasPlace> {
  return whole(signalPatchesSteps(atlas, flags));
}

/** `signalPatches` in steps (`../../slices.ts`): a design a step. */
export function* signalPatchesSteps(
  atlas: AtlasBuilder,
  flags: readonly SignalFlag[],
): Steps<Map<SignalFlag, AtlasPlace>> {
  const signals = new Map<SignalFlag, AtlasPlace>();
  const hoisted = new Set(flags);
  for (const s of SIGNALS)
    if (hoisted.has(s)) {
      signals.set(
        s,
        atlas.patch(168, 112, (c, pw, ph) => drawSignal(s, c, pw, ph)),
      );
      yield "flags: a signal's design";
    }
  // The pendants only where a hoist flies one.
  for (const s of PENDANTS)
    if (hoisted.has(s)) {
      signals.set(
        s,
        atlas.patch(384, 40, (c, pw, ph) => drawPendant(s, c, pw, ph)),
      );
      yield "flags: a pendant's design";
    }
  return signals;
}

/** A flag of a hoist as `layHoist` laid it at the masthead. */
export interface LaidFlag {
  /** Its place in the hoist (0 the uppermost). */
  k: number;
  /** Its hoist's upper corner on the halyard, ship space. */
  top: V3;
  /** That corner's distance down the halyard from the truck, and the flag's hoist, m. */
  at: number;
  hoist: number;
}

/**
 * One signal hoist laid at its topgallant masthead, each flag under the
 * last on its halyard, each flag's cloth into the builder `into(k)` gives
 * it (the ship's own mapped part in `buildFlags`; a builder a flag in scene
 * 4's signals by the minute, `signals.ts`). Its halyard runs from the truck
 * aft and to leeward down to the rail. `seed` is the flags' last seed; the
 * one after this hoist's flags comes back with the rest. Null where the
 * ship has no such mast. `forward`: another signal halyard of the mast,
 * from the same truck to the rail that many metres further forward (scene
 * 4's signals change on two: one hoist comes down its halyard as the next
 * goes up the other, `signals.ts`).
 */
export function layHoist(
  r: Rig,
  h: Hoist,
  signals: ReadonlyMap<SignalFlag, AtlasPlace>,
  seedIn: number,
  into: (k: number) => MeshBuilder,
  forward = 0,
): { truck: V3; deck: V3; down: V3; flags: LaidFlag[]; seed: number } | null {
  const m = mastOf(r, h.mast);
  if (!m) return null;
  let seed = seedIn;
  const truck = v3(m.lay.topgallantAt(m.spec.truckY - 0.1), r.lee * 0.1);
  const x = m.spec.x - (h.mast === "mizzen" ? 6 : 19.4) + forward;
  const deck: V3 = [
    Math.max(r.hull.taffrailX + 0.6, x),
    r.hull.rail(Math.max(0.5, x)) + 0.3,
    r.lee * Math.max(1.5, r.hull.hb(Math.max(0.5, x), 9) * 0.9),
  ];
  const down = norm([
    deck[0] - truck[0],
    deck[1] - truck[1],
    deck[2] - truck[2],
  ]);
  // Beside a set sail a flag streams as far as the sail's after face and
  // lies along it; in free air it streams with the wind.
  const beside = toLee(r, 30);
  // In free air above the highest set sail, or beside it.
  const highest = m.yards
    .filter((y) => y.spec.sail && y.state.set)
    .reduce((a, y) => Math.max(a, y.spec.y), 0);
  const flags: LaidFlag[] = [];
  let at = 0.45;
  h.flags.forEach((flag, k) => {
    const place = signals.get(flag);
    if (!place) return;
    seed += 2.41;
    const size =
      flag === "pendant-french"
        ? COMMISSION
        : PENDANTS.includes(flag)
          ? PENDANT
          : SIGNAL_FLAG;
    const top = add(truck, mul(down, at));
    const lowEdge = top[1] - size.hoist * 1.5;
    const free = lowEdge > highest + 0.4;
    // A long pendant in a light air: it hangs in long folds, most of its
    // fly lost to them, its tail low.
    const long = size.fly > 10;
    cloth(
      r,
      place,
      {
        top,
        down,
        hoist: size.hoist,
        fly: size.fly,
        dir: free ? toLee(r, 18) : beside,
        reach: long ? 0.5 : free ? 0.84 : 0.78,
        droop: long ? 2.6 : free ? 0.4 : 0.32,
        seed: seed + k,
        wall: free ? null : wallOf(r, m),
      },
      into(k),
    );
    flags.push({ k, top, at, hoist: size.hoist });
    at += size.hoist + 0.32;
  });
  return { truck, deck, down, flags, seed };
}
