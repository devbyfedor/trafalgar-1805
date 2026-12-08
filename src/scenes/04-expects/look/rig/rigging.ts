import type { MastId } from "@/components/ship/types";
import { add, lerp3, mul, type V3 } from "@/scenes/03-fleets/look/math";
import type { Steps } from "../../slices";
import { channelLevel } from "../hull/kit";
import { type MastPlace, mastOf, type Rig, v3 } from "./layout";
import { headsailStay, squarePlace } from "./sails";
import { spankerPlace } from "./spars";

/**
 * The ropes, as lines of their true widths (scene 1's strokes): the
 * standing rigging (shrouds with their ratlines and sheer poles, futtock
 * shrouds, topmast and topgallant shrouds, backstays, stays and preventer
 * stays, the bowsprit's gear) and the running rigging that reads at the
 * frames' distances (lifts, braces, sheets and tacks, clew lines, the
 * spanker's gear).
 */

const STAY = 0.16;
const SHROUD = 0.13;
const LIGHT = 0.085;
const RATLINE = 0.045;
const RUNNING = 0.06;

/** The top's half-breadth at x (its fore rim is round). */
function topHalf(m: MastPlace, x: number): number {
  const xa = m.lay.top.aft[0];
  const xf = m.lay.top.fore[0];
  const B = m.topBreadth / 2;
  const xm = xa + (xf - xa) * 0.42;
  if (x <= xm) return B;
  const t = Math.min(1, (x - xm) / (xf - xm));
  return B * Math.sqrt(Math.max(0, 1 - t * t));
}

function shrouds(r: Rig, m: MastPlace): void {
  const { lines } = r.parts;
  const h = r.hull;
  const spec = m.spec;
  const rope = r.paint.rope;
  const ch = r.spec.details.channels.find((c) => c.mast === m.id);
  if (!ch) return;
  const n = spec.shroudsPerSide;
  const nb = spec.backstaysPerSide;
  const dL = spec.diameters.lower;
  const dT = spec.diameters.topmast;
  const hounds = m.lay.lowerAt(spec.topY - 0.5);
  const xa = m.lay.top.aft[0];
  const xf = m.lay.top.fore[0];
  const step = 0.42;
  for (const side of [1, -1] as const) {
    const feet: V3[] = [];
    for (let i = 0; i < n + nb; i++) {
      const x =
        ch.startX +
        0.4 +
        ((ch.endX - ch.startX - 0.8) * i) / Math.max(1, n + nb - 1);
      const y = channelLevel(r.spec, ch.y, x);
      feet.push([x, y + 0.36, side * (h.hb(x, y) + 0.8)]);
    }
    const lowers = feet.slice(nb);
    const backs = feet.slice(0, nb);
    const head: V3 = [hounds[0] - 0.3 * dL, hounds[1], side * (dL / 2 + 0.1)];
    // The lower shrouds, their sheer pole and their ratlines.
    for (const f of lowers) lines.seg(f, head, SHROUD, rope);
    // The upper deadeyes, a dab on each shroud and backstay above its
    // lanyards (the lower ones are the channel's, on the hull).
    for (const f of feet) {
      const up = lerp3(f, head, 1.25 / (head[1] - f[1]));
      const on = lerp3(f, head, 1.5 / (head[1] - f[1]));
      lines.seg(up, on, 0.27, rope);
    }
    const at = (f: V3, y: number): V3 =>
      lerp3(f, head, (y - f[1]) / (head[1] - f[1]));
    // The sheer pole lies along the channel, 1.75 m above the feet.
    const poleY = Math.max(...lowers.map((f) => f[1])) + 1.75;
    lines.path(
      lowers.map((f) => at(f, f[1] + 1.75)),
      0.08,
      rope,
    );
    // A ship built light, far off, has half her ratlines (a tone at her
    // size), and none on the topmast shrouds.
    const light = r.parts.build.detail === "light";
    for (
      let y = poleY + step;
      y < hounds[1] - 1.1;
      y += light ? step * 2 : step
    )
      lines.path(
        lowers.map((f) => at(f, y)),
        RATLINE,
        r.paint.running,
        light ? 0.8 : 0.7,
      );
    // The futtock shrouds, from the top's rim in to the lower shrouds.
    const tops: V3[] = [];
    const nt = spec.topmastShroudsPerSide;
    for (let i = 0; i < nt; i++) {
      const x = xa + (0.2 + (0.5 * i) / Math.max(1, nt - 1)) * (xf - xa);
      tops.push([x, spec.topY, side * topHalf(m, x) * 0.97]);
    }
    for (const t of tops)
      lines.seg(
        t,
        [
          m.lay.lowerAt(spec.topY - 2.3)[0] - 0.2 * dL,
          spec.topY - 2.3,
          side * (dL * 0.5 + 0.2),
        ],
        LIGHT,
        rope,
      );
    // The topmast shrouds from the top's rim, with their ratlines.
    const tmHead = m.lay.topmastAt(spec.crosstreesY - 0.35);
    const th: V3 = [tmHead[0] - 0.1, tmHead[1], side * (dT * 0.5 + 0.05)];
    for (const t of tops) lines.seg(t, th, LIGHT + 0.015, rope);
    for (let y = spec.topY + 1.2; !light && y < th[1] - 1.4; y += step)
      lines.path(
        tops.map((t) => lerp3(t, th, (y - t[1]) / (th[1] - t[1]))),
        RATLINE,
        r.paint.running,
        0.7,
      );
    // The topgallant shrouds from the crosstrees' ends.
    const ct = m.lay.topmastAt(spec.crosstreesY);
    const ctB = (m.topBreadth / 2) * 0.55;
    const ctL = spec.topWidth * 0.2;
    const tgHead = m.lay.topgallantAt(spec.topgallantHeadY);
    const offs = [0, -0.75, 0.8];
    for (let i = 0; i < spec.topgallantShroudsPerSide; i++) {
      const dx = offs[i % 3];
      lines.seg(
        [
          ct[0] + 0.05 + dx * ctL,
          spec.crosstreesY + 0.05,
          side * ctB * (dx > 0.5 ? 0.82 : 1),
        ],
        v3(tgHead, side * 0.1),
        LIGHT * 0.8,
        rope,
        0.9,
      );
    }
    // The backstays, from the channel's after end: the royal, the
    // topgallant, then the topmast's.
    backs.forEach((f, i) => {
      const to =
        i === 0
          ? m.lay.topgallantAt(spec.truckY - 0.6)
          : i === 1
            ? m.lay.topgallantAt(spec.topgallantHeadY)
            : m.lay.topmastAt(spec.crosstreesY + 0.4);
      lines.seg(
        f,
        [to[0] - 0.05, to[1], side * 0.14],
        i < 2 ? LIGHT : SHROUD,
        rope,
        i === 0 ? 0.9 : 1,
      );
    });
  }
}

function stays(r: Rig): void {
  const { lines } = r.parts;
  const rope = r.paint.rope;
  const h = r.hull;
  const lay = r.layout;
  const fore = mastOf(r, "fore");
  const main = mastOf(r, "main");
  const miz = mastOf(r, "mizzen");
  const bs = lay.bowsprit;
  const len = r.spec.rig.bowsprit.length;
  const along = (t: number): V3 => [
    bs.heel[0] + bs.dir[0] * len * t,
    bs.heel[1] + bs.dir[1] * len * t + 0.3,
    0,
  ];
  const stay = (a: V3, b: V3, w: number, alpha = 1) =>
    lines.seg(a, b, w, rope, alpha);
  if (fore) {
    const s = fore.spec;
    stay(v3(fore.lay.lowerAt(s.topY - 0.6)), along(0.42), STAY);
    stay(v3(fore.lay.lowerAt(s.topY - 0.1)), along(0.6), SHROUD);
    for (const id of ["foreTopmastStaysail", "jib", "flyingJib"] as const) {
      const st = headsailStay(r, id);
      if (st) stay(st[0], st[1], id === "flyingJib" ? LIGHT : SHROUD);
    }
    if (lay.flyingJibBoom)
      stay(
        v3(fore.lay.topgallantAt(s.truckY - 0.5)),
        v3(lay.flyingJibBoom.end),
        LIGHT * 0.8,
        0.9,
      );
    stay(
      v3(fore.lay.topgallantAt(s.topgallantHeadY - 0.5)),
      v3(lay.jibBoom.end),
      LIGHT,
    );
  }
  if (main && fore) {
    const s = main.spec;
    const fy = h.rail(fore.spec.x) + 0.6;
    const fx = fore.lay.lowerAt(fy)[0];
    stay(v3(main.lay.lowerAt(s.topY - 0.6), 0.3), [fx + 2.4, fy, 0.5], STAY);
    stay(
      v3(main.lay.lowerAt(s.topY - 0.1), -0.3),
      [fx + 3.4, fy, -0.5],
      SHROUD,
    );
    stay(
      v3(main.lay.topmastAt(s.crosstreesY - 0.2)),
      v3(fore.lay.lowerAt(fore.spec.topY - 0.4), 0),
      SHROUD,
    );
    stay(
      v3(main.lay.topgallantAt(s.topgallantHeadY - 0.2)),
      v3(fore.lay.topmastAt(fore.spec.crosstreesY)),
      LIGHT,
    );
    stay(
      v3(main.lay.topgallantAt(s.truckY - 0.5)),
      v3(fore.lay.topgallantAt(fore.spec.topgallantHeadY)),
      LIGHT * 0.8,
      0.9,
    );
  }
  if (miz && main) {
    const s = miz.spec;
    stay(
      v3(miz.lay.lowerAt(s.topY - 0.6)),
      v3(main.lay.lowerAt(h.rail(main.spec.x) + 2.4), 0),
      SHROUD,
    );
    stay(
      v3(miz.lay.topmastAt(s.crosstreesY - 0.2)),
      v3(main.lay.lowerAt(main.spec.topY - 0.4)),
      LIGHT + 0.015,
    );
    stay(
      v3(miz.lay.topgallantAt(s.topgallantHeadY - 0.2)),
      v3(main.lay.topmastAt(main.spec.crosstreesY)),
      LIGHT * 0.8,
    );
  }
}

function bowspritGear(r: Rig): void {
  const { lines } = r.parts;
  const rope = r.paint.rope;
  const lay = r.layout;
  const spec = r.spec.rig.bowsprit;
  const heel = v3(lay.bowsprit.heel);
  const cap = v3(lay.bowsprit.cap);
  const yCut = Math.min(3, r.spec.hull.rail.y * 0.7);
  const cut: V3 = [r.hull.stemX(yCut) + 0.6, yCut, 0];
  // Bobstays to the cutwater; the bowsprit's shrouds to the bows.
  for (const t of [0.5, 0.72, 0.92])
    lines.seg(cut, lerp3(heel, cap, t), SHROUD, rope);
  const bowX = r.hull.bowX(6) - 3.2;
  for (const side of [1, -1])
    lines.seg(
      lerp3(heel, cap, 0.9),
      [bowX, 6.2, side * (r.hull.hb(bowX, 6.2) + 0.1)],
      LIGHT,
      rope,
    );
  // The martingale: from the booms' ends down to the dolphin striker and
  // back to the bows.
  const ds = v3(lay.dolphinStriker.bottom);
  if (spec.dolphinStriker > 0.2) {
    lines.seg(ds, v3(lay.jibBoom.end), LIGHT, rope);
    if (lay.flyingJibBoom)
      lines.seg(ds, v3(lay.flyingJibBoom.end), LIGHT * 0.8, rope, 0.9);
    for (const side of [1, -1])
      lines.seg(
        ds,
        [bowX + 1, 5.2, side * (r.hull.hb(bowX + 1, 5.2) + 0.05)],
        LIGHT * 0.8,
        rope,
        0.9,
      );
  }
  // The spritsail yard: its lifts to the cap, its braces to the fore top,
  // and the jib-boom's guys through its arms.
  const sy = spec.spritsailYard;
  const fore = mastOf(r, "fore");
  if (sy) {
    const c: V3 = [
      heel[0] + lay.bowsprit.dir[0] * sy.along,
      heel[1] +
        lay.bowsprit.dir[1] * sy.along -
        spec.diameter * 0.42 -
        sy.diameter / 2,
      0,
    ];
    for (const side of [1, -1]) {
      const arm: V3 = [c[0], c[1], side * (sy.length / 2) * 0.97];
      lines.seg(arm, cap, RUNNING, r.paint.running, 0.75);
      lines.seg(arm, v3(lay.jibBoom.end), LIGHT * 0.8, rope, 0.9);
      if (fore)
        lines.seg(
          arm,
          [
            fore.lay.lowerAt(fore.spec.topY - 1.5)[0] + 0.6,
            fore.spec.topY - 1.5,
            side * 0.5,
          ],
          RUNNING,
          r.paint.running,
          0.6,
        );
    }
  }
}

function running(r: Rig): void {
  const { lines } = r.parts;
  const col = r.paint.running;
  const h = r.hull;
  const main = mastOf(r, "main");
  const miz = mastOf(r, "mizzen");
  const run = (a: V3, b: V3, alpha = 0.75, w = RUNNING) =>
    lines.seg(a, b, w, col, alpha);
  /** A point on the stay that leads forward from a mast's part, `d` m before it. */
  const before = (id: MastId, y: number, d: number, z: number): V3 => {
    const m = mastOf(r, id);
    const x = m ? m.lay.lowerAt(Math.min(y, m.spec.topY))[0] : 0;
    return [x + d, y, z];
  };
  for (const m of r.masts) {
    m.yards.forEach((y, i) => {
      const id = y.spec.id;
      const lower = id === "course" || id === "crossjack";
      const top = id === "topsail" || id === "mizzenTopsail";
      const royal = id === "royal";
      const place = squarePlace(r, m, i);
      for (const s of [-1, 1]) {
        const arm = add(y.centre, mul(y.s, s * y.half * 0.97));
        // Lifts, from the masthead to the yardarm.
        const lift = lower
          ? m.lay.lowerAt(m.spec.lowerHeadY - 0.3)
          : top
            ? m.lay.topmastAt(m.spec.topmastHeadY - 0.3)
            : royal
              ? m.lay.topgallantAt(m.spec.truckY - 0.4)
              : m.lay.topgallantAt(
                  Math.min(
                    m.spec.truckY - 1,
                    y.spec.y + (m.id === "mizzen" ? 3 : 2.6),
                  ),
                );
        run(arm, v3(lift, s * 0.12), 0.7);
        // Braces: the fore mast's lead aft to the main stays, the main
        // mast's aft to the mizzen (the main yard's to the quarter), the
        // mizzen's forward to the main mast.
        let to: V3 | null = null;
        if (m.id === "fore" && main) {
          to = lower
            ? before("main", main.spec.topY - 2.6, 3.4, s * 0.5)
            : top
              ? before("main", main.spec.topY - 2.0, 2.6, s * 0.4)
              : royal
                ? [
                    main.lay.topgallantAt(main.spec.topgallantHeadY)[0] + 1.6,
                    main.spec.topgallantHeadY - 0.9,
                    s * 0.3,
                  ]
                : [
                    main.lay.topmastAt(main.spec.crosstreesY)[0] + 2.4,
                    main.spec.crosstreesY - 2.1,
                    s * 0.3,
                  ];
        } else if (m.id === "main") {
          if (lower) {
            const x = (miz?.spec.x ?? 8) - 3;
            to = [x, h.rail(x) + 0.3, s * h.hb(x, h.rail(x))];
          } else if (miz) {
            const yy = top
              ? miz.spec.topY - 1.2
              : royal
                ? miz.spec.topgallantHeadY + 0.4
                : miz.spec.crosstreesY - 0.9;
            const ax = top
              ? miz.lay.lowerAt(yy)
              : royal
                ? miz.lay.topgallantAt(yy)
                : miz.lay.topmastAt(yy);
            to = [ax[0] + 0.2, yy, s * 0.35];
          }
        } else if (m.id === "mizzen" && main) {
          const yy = lower
            ? main.spec.topY - 6
            : top
              ? main.spec.topY - 1.6
              : main.spec.crosstreesY - 1.2;
          const ax =
            top || lower ? main.lay.lowerAt(yy) : main.lay.topmastAt(yy);
          to = [ax[0] - 0.4, yy, s * 0.45];
        }
        if (to) run(arm, to, 0.7);
        if (!place) continue;
        // Clew lines on the fore face, from the clew up to the yard's quarter.
        const clew = place.sheet.at(s < 0 ? 0 : 1, 1);
        const quarter = add(
          add(y.centre, mul(y.s, s * y.half * 0.42)),
          mul(y.n, y.spec.diameter / 2 + 0.12),
        );
        run(add(clew, mul(y.n, 0.1)), quarter, 0.5, 0.05);
        if (lower) {
          // A course's sheet aft and its tack forward, to the side.
          const ax = clew[0] - 13;
          run(clew, [ax, h.rail(ax) + 0.1, s * h.hb(ax, h.rail(ax))], 0.75);
          const fx = Math.min(clew[0] + 7, h.bowX(8) - 1.5);
          run(clew, [fx, h.rail(fx) + 0.2, s * (h.hb(fx, 8) + 0.3)], 0.7);
        }
      }
    });
  }
  // The spanker's gear: the peak's vangs to the quarters, the boom's sheet
  // and topping lifts.
  const sp = spankerPlace(r);
  if (sp && miz) {
    const tx = h.taffrailX + 0.8;
    for (const s of [1, -1])
      run(sp.peak, [tx + 1.5, h.taffrailY + 0.2, s * 3.2], 0.7);
    run(lerp3(sp.boomHeel, sp.boomEnd, 0.86), [tx, h.taffrailY + 0.2, 0], 0.75);
    for (const s of [1, -1])
      run(
        lerp3(sp.boomHeel, sp.boomEnd, 0.95),
        v3(miz.lay.lowerAt(miz.spec.topY - 0.8), s * 0.4),
        0.6,
      );
    run(sp.peak, v3(miz.lay.lowerAt(miz.spec.lowerHeadY - 0.4)), 0.7);
    run(
      lerp3(sp.throat, sp.peak, 0.5),
      v3(miz.lay.lowerAt(miz.spec.lowerHeadY - 0.8)),
      0.7,
    );
  }
}

/** In steps (`../../slices.ts`). */
export function* buildRigging(r: Rig): Steps {
  for (const m of r.masts) {
    shrouds(r, m);
    yield "rigging: a mast's shrouds";
  }
  stays(r);
  yield "rigging: the stays";
  bowspritGear(r);
  yield "rigging: the bowsprit's gear";
  running(r);
  yield "rigging: the running rigging";
}
