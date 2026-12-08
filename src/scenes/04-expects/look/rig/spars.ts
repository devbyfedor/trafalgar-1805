import {
  add,
  lerp3,
  mul,
  norm,
  RAD,
  type V3,
} from "@/scenes/03-fleets/look/math";
import type { Steps } from "../../slices";
import { type Colour, Kind, type MeshBuilder, mixColour } from "../builders";
import { PieceCode, TOPMAST_PIECE, TOPSAIL_PIECE } from "../damage";
import { type MastPlace, mastOf, type Rig, v3 } from "./layout";
import { squarePlace, topmastBreak, topsailFold } from "./sails";

/**
 * The spars, as round painted solids: the lower masts in Nelson's yellow
 * with their hoops, the tops, caps, trestle trees and crosstrees, the
 * topmasts, the topgallant and royal masts in one pole, the trucks; the
 * yards, black and tapered by Steel's quarters; the bowsprit with its
 * jib-boom, flying jib-boom, dolphin striker and spritsail yard (its sail
 * furled); the gaff and the spanker boom, eased to leeward; the main mast's
 * studding-sail booms stowed along their yards.
 */

/** Steel's taper of a yard, by quarters from the slings to the arm. */
const TAPER: readonly (readonly [number, number])[] = [
  [0, 1],
  [0.25, 30 / 31],
  [0.5, 7 / 8],
  [0.75, 7 / 10],
  [1, 3 / 7],
];

export function yardSpar(
  solid: MeshBuilder,
  centre: V3,
  s: V3,
  half: number,
  d: number,
  colour: Colour,
  sides = 8,
): void {
  for (const side of [1, -1]) {
    for (let k = 0; k < 4; k++) {
      const [t0, f0] = TAPER[k];
      const [t1, f1] = TAPER[k + 1];
      solid.tube(
        add(centre, mul(s, side * half * t0)),
        add(centre, mul(s, side * half * t1)),
        (d / 2) * f0,
        (d / 2) * f1,
        colour,
        sides,
        k === 3,
      );
    }
  }
}

/** The spanker's gaff and boom as eased to leeward (scene 3's angles). */
export function spankerPlace(r: Rig) {
  const sp = r.spec.rig.spanker;
  const miz = mastOf(r, "mizzen");
  if (!miz) return null;
  const ease = (sp.easeDeg || 20) * RAD * r.lee;
  const back = miz.spec.diameters.lower / 2 + 0.12;
  const t = miz.lay.lowerAt(sp.gaffThroatY);
  const throat: V3 = [t[0] - back, t[1], 0];
  const ga = sp.gaffAngleDeg * RAD;
  const gaffDir = norm([
    -Math.cos(ga) * Math.cos(ease),
    Math.sin(ga),
    Math.cos(ga) * Math.sin(ease),
  ]);
  const peak = add(throat, mul(gaffDir, sp.gaffLength));
  const h = miz.lay.lowerAt(sp.boomY);
  const boomHeel: V3 = [h[0] - back, h[1], 0];
  const boomDir = norm([
    -Math.cos(ease),
    sp.boomRise / sp.boomLength,
    Math.sin(ease),
  ]);
  const boomEnd = add(boomHeel, mul(boomDir, sp.boomLength));
  return { throat, peak, gaffDir, boomHeel, boomEnd, boomDir };
}

/** The top's outline at its own height: a square after part, a round fore rim. */
export function topOutline(m: MastPlace): V3[] {
  const xa = m.lay.top.aft[0];
  const xf = m.lay.top.fore[0];
  const y = m.spec.topY;
  const B = m.topBreadth / 2;
  const xm = xa + (xf - xa) * 0.42;
  const pts: V3[] = [[xa, y, -B]];
  for (let i = 0; i <= 14; i++) {
    const a = -Math.PI / 2 + (Math.PI * i) / 14;
    pts.push([xm + Math.cos(a) * (xf - xm), y, Math.sin(a) * B]);
  }
  pts.push([xa, y, B]);
  return pts;
}

function slab(
  solid: MeshBuilder,
  outline: readonly V3[],
  thick: number,
  colour: Colour,
): void {
  const low = outline.map((p): V3 => [p[0], p[1] - thick, p[2]]);
  solid.face(outline, colour, { normal: [0, 1, 0] });
  solid.face([...low].reverse(), colour, { normal: [0, -1, 0] });
  let cx = 0;
  let cz = 0;
  for (const p of outline) {
    cx += p[0] / outline.length;
    cz += p[2] / outline.length;
  }
  for (let i = 0; i < outline.length; i++) {
    const a = outline[i];
    const b = outline[(i + 1) % outline.length];
    const out = norm([(a[0] + b[0]) / 2 - cx, 0, (a[2] + b[2]) / 2 - cz]);
    solid.face([a, b, low[(i + 1) % outline.length], low[i]], colour, {
      normal: out,
    });
  }
}

function mast(r: Rig, m: MastPlace): void {
  const { solid, lines } = r.parts;
  const { spec, lay } = m;
  const paint = r.paint;
  const dL = spec.diameters.lower;
  const dT = spec.diameters.topmast;
  const dG = spec.diameters.topgallant;
  // The lower mast, from below the weather deck to the top, and its hoops.
  solid.tube(
    v3(lay.lowerAt(spec.deckY)),
    v3(lay.lowerAt(spec.topY)),
    dL / 2,
    (dL * 0.86) / 2,
    paint.lowerMast,
    14,
  );
  const rail = r.hull.rail(spec.x);
  for (let y = rail + 1.6; y < spec.topY - 1; y += 1.9) {
    const t = (y - spec.deckY) / (spec.topY - spec.deckY);
    const rad = (dL * (1 - 0.14 * t)) / 2 + 0.018;
    solid.tube(
      v3(lay.lowerAt(y - 0.07)),
      v3(lay.lowerAt(y + 0.07)),
      rad,
      rad,
      // The British hoops are the mast's own yellow (Nelson's order): a
      // shade under it, so they read as hoops and not as black bands.
      mixColour(paint.hoops, paint.sparDark, 0.14),
      14,
    );
  }
  // The masthead, black above the top, and its cap.
  solid.tube(
    v3(lay.lowerAt(spec.topY)),
    v3(lay.lowerAt(spec.lowerHeadY)),
    (dL * 0.8) / 2,
    (dL * 0.74) / 2,
    paint.sparDark,
    8,
    true,
  );
  // The topmast: its heel on the trestle trees, its head black.
  const brk = r.parts.damage && m.id === "mizzen" ? topmastBreak(m) : null;
  if (brk) {
    // Her damage: the mizzen topmast in two, shot through two thirds up
    // at 12.42 (`damage.ts`): the lower part stands, the upper falls with
    // all above it (`index.ts` gives it to its piece).
    const heel = spec.topY - 0.6;
    const t = (brk.y - heel) / (spec.crosstreesY - heel);
    const rb = (dT / 2) * (1 - 0.24 * t);
    // Whole until the shot (she is drawn as before to the bit), then the
    // stub and the part shot off.
    solid.tag = { piece: PieceCode.WHOLE + TOPMAST_PIECE };
    solid.tube(
      v3(lay.topmastAt(heel)),
      v3(lay.topmastAt(spec.crosstreesY)),
      dT / 2,
      (dT * 0.76) / 2,
      paint.spar,
      10,
      true,
    );
    solid.tag = { piece: PieceCode.STUB + TOPMAST_PIECE };
    solid.tube(
      v3(lay.topmastAt(heel)),
      v3(lay.topmastAt(brk.y)),
      dT / 2,
      rb,
      paint.spar,
      10,
      true,
    );
    solid.tag = { piece: PieceCode.AFTER + TOPMAST_PIECE };
    solid.tube(
      v3(lay.topmastAt(brk.y + 0.04)),
      v3(lay.topmastAt(spec.crosstreesY)),
      rb,
      (dT * 0.76) / 2,
      paint.spar,
      10,
      true,
    );
    solid.tag = null;
  } else
    solid.tube(
      v3(lay.topmastAt(spec.topY - 0.6)),
      v3(lay.topmastAt(spec.crosstreesY)),
      dT / 2,
      (dT * 0.76) / 2,
      paint.spar,
      10,
      true,
    );
  solid.tube(
    v3(lay.topmastAt(spec.crosstreesY)),
    v3(lay.topmastAt(spec.topmastHeadY)),
    (dT * 0.76) / 2,
    (dT * 0.68) / 2,
    paint.sparDark,
    8,
    true,
  );
  // The topgallant and royal masts in one pole, and the truck.
  const truck = v3(lay.topgallantAt(spec.truckY));
  solid.tube(
    v3(lay.topgallantAt(spec.crosstreesY - 0.5)),
    truck,
    dG / 2,
    (dG * 0.5) / 2,
    paint.spar,
    8,
    true,
  );
  solid.tube(
    truck,
    add(truck, [0, 0.11, 0]),
    dG * 0.62,
    dG * 0.5,
    paint.sparDark,
    8,
    true,
  );
  // The caps: the lower one joins the masthead and the topmast, the upper
  // one the topmast's head and the topgallant mast.
  const cap = (a: V3, b: V3, wide: number, deep: number) => {
    const c = lerp3(a, b, 0.5);
    const hx = Math.abs(b[0] - a[0]) / 2 + wide;
    solid.box(c, [hx, 0, 0], [0, deep, 0], [0, 0, wide], paint.sparDark);
  };
  cap(
    v3(lay.lowerAt(spec.lowerHeadY)),
    v3(lay.topmastAt(spec.lowerHeadY)),
    dL * 0.5,
    0.24,
  );
  cap(
    v3(lay.topmastAt(spec.topmastHeadY)),
    v3(lay.topgallantAt(spec.topmastHeadY)),
    dT * 0.5,
    0.15,
  );
  // The top: its platform on the trestle trees and crosstrees, its rail abaft.
  const outline = topOutline(m);
  slab(solid, outline, 0.16, paint.sparDark);
  const B = m.topBreadth / 2;
  const xa = lay.top.aft[0];
  const xf = lay.top.fore[0];
  const cx = lay.lowerAt(spec.topY)[0];
  for (const side of [1, -1]) {
    solid.box(
      [(xa + xf) / 2 - 0.1, spec.topY - 0.36, side * dL * 0.52],
      [(xf - xa) * 0.46, 0, 0],
      [0, 0.2, 0],
      [0, 0, 0.11],
      paint.sparDark,
    );
  }
  for (const dx of [-0.42, 0.62]) {
    solid.box(
      [cx + dx * dL * 1.5, spec.topY - 0.26, 0],
      [0.1, 0, 0],
      [0, 0.1, 0],
      [0, 0, B * 0.94],
      paint.sparDark,
    );
  }
  const railY = spec.topY + 1.05;
  lines.seg(
    [xa + 0.08, railY, -B * 0.9],
    [xa + 0.08, railY, B * 0.9],
    0.1,
    paint.sparDark,
  );
  for (const z of [-0.9, -0.3, 0.3, 0.9])
    lines.seg(
      [xa + 0.08, spec.topY, z * B],
      [xa + 0.08, railY, z * B],
      0.07,
      paint.sparDark,
    );
  // The crosstrees at the topmast's head: two trestle trees, three crosstrees.
  const ct = lay.topmastAt(spec.crosstreesY);
  const ctB = B * 0.55;
  const ctL = spec.topWidth * 0.2;
  for (const side of [1, -1])
    solid.box(
      [ct[0] + 0.05, spec.crosstreesY - 0.08, side * dT * 0.5],
      [ctL, 0, 0],
      [0, 0.09, 0],
      [0, 0, 0.05],
      paint.sparDark,
    );
  for (const dx of [-0.75, 0, 0.8])
    solid.box(
      [ct[0] + 0.05 + dx * ctL, spec.crosstreesY + 0.03, 0],
      [0.05, 0, 0],
      [0, 0.05, 0],
      [0, 0, ctB * (dx > 0.5 ? 0.82 : 1)],
      paint.sparDark,
    );
  // The yards, and a sail not set furled on its yard (the allied courses
  // lying to; none of the Victory's at noon).
  m.yards.forEach((y, i) => {
    // Her damage: the mizzen topsail's yard comes down onto the cap at
    // 12.42 (`sails.ts`, `topsailFold`).
    const place =
      brk && y.spec.id === "mizzenTopsail" ? squarePlace(r, m, i) : null;
    if (place)
      solid.tag = {
        piece: TOPSAIL_PIECE,
        fold: topsailFold(m, y, place).spar,
      };
    yardSpar(solid, y.centre, y.s, y.half, y.spec.diameter, paint.sparDark);
    solid.tag = null;
    if (y.spec.sail && !y.state.set)
      furledRoll(r, y.centre, y.s, y.half * 0.92, y.spec.diameter);
  });
}

/** A furled sail: a pale, lumpy roll along the top of its yard, with gaskets. */
function furledRoll(r: Rig, centre: V3, s: V3, half: number, d: number): void {
  const steps = 14;
  let prev: V3 | null = null;
  let prevR = 0;
  for (let i = 0; i <= steps; i++) {
    const t = -0.86 + (1.72 * i) / steps;
    const rad =
      d * (0.52 + 0.14 * Math.cos(i * 2.3)) * (1 - 0.45 * Math.abs(t));
    const p = add(add(centre, mul(s, half * t)), [0, d * 0.45 + rad * 0.7, 0]);
    if (prev)
      r.parts.cloth.tube(prev, p, prevR, rad, r.paint.canvas, 8, false, {
        kind: Kind.Cloth,
      });
    if (i > 0 && i < steps && i % 3 === 2)
      r.parts.lines.seg(
        add(p, [0, rad, 0]),
        add(p, [0, -rad - d * 0.5, 0]),
        0.05,
        r.paint.running,
        0.8,
      );
    prev = p;
    prevR = rad;
  }
}

function bowsprit(r: Rig): void {
  const { solid } = r.parts;
  const paint = r.paint;
  const spec = r.spec.rig.bowsprit;
  const lay = r.layout;
  const heel = v3(lay.bowsprit.heel);
  const cap = v3(lay.bowsprit.cap);
  const d = spec.diameter;
  solid.tube(heel, cap, d / 2, (d * 0.66) / 2, paint.spar, 12, true);
  if (spec.jibBoom.length > 0.2) {
    solid.tube(
      v3(lay.jibBoom.start),
      v3(lay.jibBoom.end),
      (d * 0.5) / 2,
      (d * 0.3) / 2,
      paint.spar,
      8,
      true,
    );
    // The bowsprit's cap, black.
    const up: V3 = [-lay.bowsprit.dir[1], lay.bowsprit.dir[0], 0];
    solid.box(
      add(cap, mul(up, d * 0.28)),
      mul(v3(lay.bowsprit.dir), 0.14),
      mul(up, d * 0.75),
      [0, 0, d * 0.42],
      paint.sparDark,
    );
  }
  const fj = lay.flyingJibBoom;
  if (fj)
    solid.tube(
      v3(fj.start, 0.26),
      v3(fj.end, 0.12),
      (d * 0.32) / 2,
      (d * 0.2) / 2,
      paint.spar,
      8,
      true,
    );
  if (spec.dolphinStriker > 0.2)
    solid.tube(
      v3(lay.dolphinStriker.top),
      v3(lay.dolphinStriker.bottom),
      0.11,
      0.085,
      paint.sparDark,
      6,
      true,
    );
  const sy = spec.spritsailYard;
  if (sy) {
    const c: V3 = [
      heel[0] + lay.bowsprit.dir[0] * sy.along,
      heel[1] + lay.bowsprit.dir[1] * sy.along - d * 0.42 - sy.diameter / 2,
      0,
    ];
    yardSpar(solid, c, [0, 0, 1], sy.length / 2, sy.diameter, paint.sparDark);
    furledRoll(r, c, [0, 0, 1], sy.length / 2, sy.diameter);
  }
}

function gaffAndBoom(r: Rig): void {
  const sp = spankerPlace(r);
  if (!sp) return;
  const { solid } = r.parts;
  solid.tube(sp.throat, sp.peak, 0.16, 0.1, r.paint.sparDark, 8, true);
  solid.tube(sp.boomHeel, sp.boomEnd, 0.18, 0.13, r.paint.sparDark, 8, true);
}

/** The main mast's studding-sail booms, stowed along their yards. */
function stowedBooms(r: Rig): void {
  const set = new Set(r.state.moment.studding.map((s) => `${s.mast}${s.side}`));
  for (const m of r.masts) {
    if (m.id === "mizzen") continue;
    for (const y of m.yards) {
      if (y.spec.id !== "course" && y.spec.id !== "topsail") continue;
      for (const side of [1, -1] as const) {
        if (set.has(`${m.id}${side}`)) continue;
        const d = y.spec.diameter;
        const off = add(mul(y.n, d * 0.45), [0, d * 0.5, 0]);
        r.parts.solid.tube(
          add(add(y.centre, mul(y.s, side * y.half * 0.2)), off),
          add(add(y.centre, mul(y.s, side * y.half * 0.99)), off),
          d * 0.24,
          d * 0.19,
          r.paint.spar,
          6,
          true,
        );
      }
    }
  }
}

/** In steps (`../../slices.ts`). */
export function* buildSpars(r: Rig): Steps {
  for (const m of r.masts) {
    mast(r, m);
    yield "spars: a mast";
  }
  bowsprit(r);
  gaffAndBoom(r);
  stowedBooms(r);
  yield "spars: the bowsprit, the gaff, the booms";
}
