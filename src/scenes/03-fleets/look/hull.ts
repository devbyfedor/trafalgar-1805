import { offsetLine, sheerY } from "@/components/ship/geometry/sheer";
import type { GunDeckSpec } from "@/components/ship/types";
import { type Gfx, Layer } from "./gfx";
import { broken, hair, hatch, ink, trace, wash } from "./kit";
import { canvasTone, lumOf, tone } from "./light";
import { cross, dot, norm, type P2, type V3 } from "./math";

/**
 * The hull's parts: each side the eye sees, with scene 1's bands, ports,
 * wales and channels laid on it where scene 1 drew them; the stern with
 * its tiers of windows and lanterns; the head; and the decks seen from
 * above, with the boats in the waist and the hammocks in their nettings.
 */

type Q = readonly [number, number];
const SIDES = [1, -1] as const;
/** Canvas px a metre under which a band's lids are not drawn (about 70 CSS px tall at 1.5). */
const CHEQUER_K = 1.8;

function portCentres(deck: GunDeckSpec): number[] {
  if (deck.xs) return [...deck.xs];
  const n = deck.portsPerSide;
  if (n === 1) return [(deck.firstX + deck.lastX) / 2];
  return Array.from(
    { length: n },
    (_, i) => deck.firstX + ((deck.lastX - deck.firstX) * i) / (n - 1),
  );
}

/** Samples x from a to b (inclusive), about `step` apart. */
function along(a: number, b: number, step: number): number[] {
  const n = Math.max(1, Math.ceil(Math.abs(b - a) / step));
  return Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);
}

export function hullItems(g: Gfx): void {
  sternItems(g);
  for (const side of SIDES) sideItems(g, side);
  bowItems(g);
  deckItems(g);
}

// ---- The sides ------------------------------------------------------------

interface Span {
  y: number;
  a: number;
  b: number;
}

function sideItems(g: Gfx, side: 1 | -1): void {
  const h = g.hull;
  const spec = h.spec;
  const dy = 0.3;
  const rows: Span[] = [];
  for (let y = 0.02; y <= h.top + 0.01; y += dy) {
    const r = h.visible(y, side, g.c);
    // A stretch only slivers wide (the far side at the sternpost, seen
    // from the quarter) is not a side seen (A2 part 2's review, M3).
    if (!r || r[1] - r[0] < 0.2) break;
    rows.push({ y, a: r[0], b: r[1] });
  }
  if (rows.length < 3) return;
  if (Math.max(...rows.map((r) => r.b - r.a)) < 0.3) return;
  const spanAt = (y: number): [number, number] => {
    const i = Math.min(
      rows.length - 1,
      Math.max(0, Math.round((y - 0.02) / dy)),
    );
    return [rows[i].a, rows[i].b];
  };
  const trueStern = (x: number, y: number) => x <= h.sternX(y) + 0.02;
  const trueBow = (x: number, y: number) => x >= h.bowX(y) - 0.02;

  // The region seen, in the elevation's (x, y): up the forward edge, back
  // along the rail, down the after edge.
  const right: Q[] = [];
  const left: Q[] = [];
  let rightOpen = true;
  let leftOpen = true;
  for (const r of rows) {
    if (rightOpen && r.y <= h.rail(r.b)) right.push([r.b, r.y]);
    else rightOpen = false;
    if (leftOpen && r.y <= h.rail(r.a)) left.push([r.a, r.y]);
    else leftOpen = false;
  }
  const xr = right[right.length - 1][0];
  const xl = left[left.length - 1][0];
  // Closed along the rail, or at the last row seen where the rows stop
  // below it, so a side seen only low down is not drawn up to the rail.
  const yLast = rows[rows.length - 1].y;
  const top: Q[] = along(xr, xl, 0.2).map(
    (x): Q => [x, Math.min(h.rail(x), yLast)],
  );
  // The waterline, sampled: it bulges toward the eye amidships.
  const bottom: Q[] = along(left[0][0], right[0][0], 0.5).map((x): Q => [x, 0]);
  const rim: Q[] = [...right, ...top, ...[...left].reverse()];
  const region: Q[] = [...bottom, ...rim];
  const at = (x: number, y: number, out = 0): V3 => h.point(x, y, side, out);
  const poly = g.pts(region.map(([x, y]) => at(x, y)));
  const xm = (rows[0].a + rows[0].b) / 2;
  const near = g.P.near(at(xm, 5));
  const L = g.L;
  const paint = g.type.paint;
  const nMid = h.normal(xm, 5, side);
  const sunOn = dot(nMid, L.sunDir);
  const k = g.k;

  g.add(Layer.Outside, -1e5 + near, () => {
    const ctx = g.ctx;
    // The black side, a little darker toward the water (it turns under).
    const yTop = h.rail(xm);
    const lo = g.P.p(at(xm, 0.3));
    const hi = g.P.p(at(xm, yTop));
    const grad = ctx.createLinearGradient(lo[0], lo[1], hi[0], hi[1]);
    grad.addColorStop(
      0,
      g.fill("hull", tone(L, paint.hull, h.normal(xm, 0.5, side))),
    );
    grad.addColorStop(
      1,
      g.fill("hull", tone(L, paint.hull, h.normal(xm, yTop - 0.5, side))),
    );
    wash(ctx, poly, grad, 0.6);
    // Before its colour comes in, the black side is the engraver's: close
    // strokes along the sheer and a crossing set, as dark as the paint.
    // The engraver's strokes along the sheer stay under the colour too
    // (the ink is on top of the print); the crossing set and their full
    // weight only before the colour comes in.
    const bare = 1 - g.colour.hull;
    {
      const rng = g.rng(`eng${side}`);
      const sheerAngle =
        Math.atan2(hi[1] - lo[1], hi[0] - lo[0]) * (180 / Math.PI) + 90;
      hatch(
        ctx,
        poly,
        sheerAngle,
        Math.max(1.3, k * 0.22),
        g.pen(0.5),
        L.ink,
        0.22 + 0.63 * bare,
        rng,
      );
      if (bare > 0.01)
        hatch(
          ctx,
          poly,
          sheerAngle + 62,
          Math.max(1.6, k * 0.3),
          g.pen(0.4),
          L.ink,
          0.55 * bare,
          rng,
        );
    }
    ctx.save();
    trace(ctx, poly);
    ctx.clip();

    const ext = (a: number, b: number, y: number): [number, number] => [
      trueStern(a, y) ? a - 2 : a,
      trueBow(b, y) ? b + 2 : b,
    ];

    // Copper: a thin dull strip at the water.
    {
      const [a, b] = ext(...spanAt(0.2), 0.2);
      const xs = along(a, b, 0.6);
      const strip = g.pts([
        ...xs.map((x) => at(x, -0.05)),
        ...xs.reverse().map((x) => at(x, spec.hull.copperAbove)),
      ]);
      wash(ctx, strip, g.fill("hull", tone(L, paint.copper, nMid)), 0.4);
    }

    // Planking: long strakes along the sheer, cut in broken lines.
    const sheer = spec.hull.sheer;
    const wale = spec.hull.rail;
    if (k > 1.6) {
      const rng = g.rng(`plank${side}`);
      const shade = sunOn < 0.15;
      for (let y = 0.45; y < spec.hull.rail.y + 2; y += 0.62) {
        const line = {
          y,
          riseAft: wale.riseAft * 1.6,
          riseFwd: wale.riseFwd * 1.6,
        };
        const [a, b] = ext(...spanAt(y), y);
        const pts = g.pts(
          along(a, b, 0.8).map((x) => at(x, sheerY(line, sheer, x))),
        );
        broken(
          ctx,
          pts,
          L.ink,
          g.pen(0.42),
          shade ? 0.62 : 0.45,
          k * 4.5,
          k * 0.25,
          rng,
        );
      }
    }

    // The bands along the tiers of ports, and their lids (the chequer).
    const bandFill = (y: number, xMid: number) =>
      g.fill("hull", tone(L, paint.band, h.normal(xMid, y, side)));
    // The white ribbons edging the bands (the Trinidad), a line of paint.
    const edge = paint.bandEdge;
    const ribbon = (pts: P2[], y: number) => {
      if (!edge) return;
      ink(
        ctx,
        pts,
        g.fill("hull", tone(L, edge, h.normal(xm, y, side))),
        Math.max(g.pen(0.7), 0.13 * k),
        0.95,
      );
    };
    const noBands = paint.bands === "none";
    const broad = noBands ? null : paint.broadBand;
    if (broad) {
      // Along the lower deck's sheer; above the rail it is cut off by the side's clip.
      const lowDeck = spec.gunDecks[0];
      const rise = lowDeck
        ? { riseAft: lowDeck.sill.riseAft, riseFwd: lowDeck.sill.riseFwd }
        : { riseAft: 1.5, riseFwd: 1.7 };
      const yTopBand = Math.min(broad.y1, h.top + 1);
      const [a, b] = ext(
        ...spanAt(Math.min(broad.y0 + 0.4, yTopBand)),
        broad.y0,
      );
      const xs = along(a - 2, b + 2, 0.8);
      const lo = { y: broad.y0, ...rise };
      const up = { y: yTopBand, ...rise };
      const top = xs.map((x) =>
        at(x, Math.min(sheerY(up, sheer, x), h.rail(x) + 0.5)),
      );
      const bottom = [...xs].reverse().map((x) => at(x, sheerY(lo, sheer, x)));
      const pts = g.pts([...top, ...bottom]);
      wash(ctx, pts, bandFill((broad.y0 + yTopBand) / 2, xm), 0.5);
      ink(ctx, g.pts(bottom), L.ink, g.pen(0.45), 0.8);
      if (broad.y1 < h.top) ink(ctx, g.pts(top), L.ink, g.pen(0.5), 0.85);
    }
    for (const deck of spec.gunDecks) {
      if (!deck.band || broad || noBands) continue;
      const taper = deck.band.taper ?? 0;
      // Below about 70 px tall a chequered band is drawn as a narrower
      // streak, near the share of the side its ochre takes between the
      // lids, so the black stays dominant (A2 part 2's review, S2).
      const shrink =
        k < CHEQUER_K && paint.bandStyle === "chequer"
          ? 0.16 * (deck.band.below + deck.port.height + deck.band.above)
          : 0;
      const lower = {
        y: deck.sill.y - deck.band.below + shrink,
        riseAft: deck.sill.riseAft + taper,
        riseFwd: deck.sill.riseFwd + taper,
      };
      const upper = offsetLine(
        deck.sill,
        deck.port.height + deck.band.above - shrink,
      );
      const ym = (lower.y + upper.y) / 2;
      const [a, b] = ext(...spanAt(ym), ym);
      const xs = along(a, b, 0.7);
      const top = xs.map((x) => at(x, sheerY(upper, sheer, x)));
      const bottom = [...xs]
        .reverse()
        .map((x) => at(x, sheerY(lower, sheer, x)));
      const pts = g.pts([...top, ...bottom]);
      wash(ctx, pts, bandFill(ym, xm), 0.5);
      ribbon(g.pts(top), upper.y);
      ribbon(g.pts(bottom), lower.y);
      // The strake above stands proud: its shadow on the band.
      ink(ctx, g.pts(top), L.ink, g.pen(0.55), 0.85);
      ink(ctx, g.pts(bottom), L.ink, g.pen(0.4), 0.6);
      if (sunOn < 0.2 && k > 1.2)
        hatch(
          ctx,
          pts,
          -12,
          Math.max(1.6, k * 0.32),
          g.pen(0.35),
          L.hatch,
          0.5,
          g.rng(`bh${deck.id}${side}`),
        );
    }

    // On a dark ground (an all-black side, a tier below or above a broad
    // streak, the decks with no band), a closed lid and a sill are cut as a
    // print cuts them on black: a hairline of light along the top, the
    // lower edge darker, so each tier reads as a row of squares (A2 part
    // 2's review, M2).
    const lightEdge = g.fill(
      "hull",
      tone(L, "#cbc2b1", [0, 0.75, side * 0.66]),
    );
    const onDark = (y0: number, y1: number, banded: boolean) =>
      noBands || !banded || (broad ? y1 < broad.y0 || y0 > broad.y1 : false);

    // Ports: closed lids, or open with their red linings.
    for (const deck of spec.gunDecks) {
      const open = new Set(deck.openPorts ?? []);
      const darkTier = onDark(
        deck.sill.y,
        deck.sill.y + deck.port.height,
        !!deck.band,
      );
      portCentres(deck).forEach((cx, i) => {
        const sill = sheerY(deck.sill, sheer, cx);
        const w = deck.port.width;
        const ph = deck.port.height;
        const [a, b] = spanAt(sill + ph / 2);
        if (cx - w / 2 < a || cx + w / 2 > b) return;
        const slope =
          sheerY(deck.sill, sheer, cx + 0.5) -
          sheerY(deck.sill, sheer, cx - 0.5);
        const quad = g.pts([
          at(cx - w / 2, sill - (slope * w) / 2),
          at(cx + w / 2, sill + (slope * w) / 2),
          at(cx + w / 2, sill + ph + (slope * w) / 2),
          at(cx - w / 2, sill + ph - (slope * w) / 2),
        ]);
        const isOpen = open.has(i) || g.moment.portsOpen;
        if (isOpen) {
          wash(ctx, quad, g.fill("hull", tone(L, "#1a1412", nMid)), 0.3);
          if (k > 2.5)
            ink(
              ctx,
              quad,
              g.fill("hull", tone(L, spec.paint.portLining, nMid)),
              Math.max(0.6, w * k * 0.16),
              0.9,
              true,
            );
        } else if (
          (paint.bandStyle === "chequer" && (k >= CHEQUER_K || !deck.band)) ||
          !deck.band
        ) {
          // Below about 70 px tall the lids are left out and each band
          // reads as a pale streak, as an engraver draws a small ship
          // (A2 part 1's review, S9); the chequer comes in above it.
          wash(ctx, quad, g.fill("hull", tone(L, paint.portLid, nMid)), 0.3);
        }
        // A lid in a band of its own colour (a broad streak, red bands)
        // shows by its outline only, so that is drawn a little firmer.
        if (k > 2.2)
          ink(
            ctx,
            quad,
            L.ink,
            g.pen(0.35),
            paint.bandStyle === "plain" ? 0.85 : 0.6,
            true,
          );
        if (darkTier && k > 1.1) {
          // The light catches the lid's top edge (or an open port's sill);
          // its lower edge falls into shade.
          const yEdge = isOpen ? sill : sill + ph;
          hair(
            ctx,
            g.P.p(at(cx - w / 2, yEdge - (slope * w) / 2)),
            g.P.p(at(cx + w / 2, yEdge + (slope * w) / 2)),
            lightEdge,
            Math.max(g.pen(0.55), 0.09 * k),
            0.75,
          );
          if (!isOpen)
            hair(
              ctx,
              g.P.p(at(cx - w / 2, sill - (slope * w) / 2)),
              g.P.p(at(cx + w / 2, sill + (slope * w) / 2)),
              L.ink,
              Math.max(g.pen(0.6), 0.1 * k),
              0.95,
            );
        }
      });
    }

    // The wales on a dark ground: a hairline of light along each one's top
    // (the strake stands proud of the side), its lower edge in shade; below
    // about 70 px a faint grey streak along it, so the tiers still read.
    for (const wl of spec.wales) {
      const yTop = wl.line.y + wl.thickness;
      // Only where the side has lost its bands: all black, or outside a
      // broad streak (the banded sides keep the look part 1 fixed).
      if (!noBands && !broad) continue;
      if (broad && yTop > broad.y0 - 0.05 && wl.line.y < broad.y1) continue;
      const [a, b] = ext(...spanAt(Math.max(0.1, wl.line.y)), wl.line.y);
      const xs = along(a, b, 0.6);
      const topLine = offsetLine(wl.line, wl.thickness);
      const upper = g.pts(
        xs.map((x) => at(x, sheerY(topLine, sheer, x), 0.04)),
      );
      if (k >= CHEQUER_K) {
        ink(ctx, upper, lightEdge, Math.max(g.pen(0.55), 0.08 * k), 0.6);
        const lower = g.pts(xs.map((x) => at(x, sheerY(wl.line, sheer, x))));
        ink(ctx, lower, L.ink, g.pen(0.5), 0.75);
      } else {
        ink(ctx, upper, lightEdge, Math.max(0.8, 0.3 * k), 0.38);
      }
    }

    // Rail mouldings and the sheer rail.
    if (k > 1.4) {
      const [a, b] = spanAt(spec.hull.rail.y);
      for (const d of [0.32, 0.95]) {
        const pts = g.pts(along(a, b, 0.4).map((x) => at(x, h.rail(x) - d)));
        ink(ctx, pts, L.ink, g.pen(0.4), 0.55);
      }
    }

    // The side in the sun's shade: an even, open hatching.
    if (sunOn < 0.08 && k > 1.4) {
      hatch(
        ctx,
        poly,
        58,
        Math.max(1.8, k * 0.5),
        g.pen(0.32),
        L.ink,
        0.22,
        g.rng(`sh${side}`),
      );
    }
    ctx.restore();

    // Channels, chain plates and deadeyes, standing out from the side.
    for (const ch of spec.details.channels) {
      const [a, b] = spanAt(ch.y);
      const x0 = Math.max(ch.startX, a);
      const x1 = Math.min(ch.endX, b);
      if (x1 - x0 < 0.5) continue;
      const xs = along(x0, x1, 0.6);
      const out = 0.85;
      const topFace = g.pts([
        ...xs.map((x) => at(x, ch.y, 0)),
        ...[...xs].reverse().map((x) => at(x, ch.y, out)),
      ]);
      const edge = g.pts([
        ...xs.map((x) => at(x, ch.y, out)),
        ...[...xs].reverse().map((x) => at(x, ch.y - 0.28, out)),
      ]);
      const chainTone = g.fill("hull", tone(L, paint.hull, [0, 1, 0]));
      wash(ctx, topFace, chainTone, 0.3);
      wash(ctx, edge, g.fill("hull", tone(L, paint.hull, nMid)), 0.3);
      ink(ctx, edge, L.ink, g.pen(0.4), 0.8, true);
      if (k > 1.8) {
        const mast = spec.rig.masts.find((m) => m.id === ch.mast);
        const n = (mast?.shroudsPerSide ?? 8) + (mast?.backstaysPerSide ?? 3);
        for (let i = 0; i < n; i++) {
          const x =
            ch.startX +
            0.4 +
            ((ch.endX - ch.startX - 0.8) * i) / Math.max(1, n - 1);
          if (x < a || x > b) continue;
          const foot = g.P.p(at(x, ch.y + 0.36, out - 0.05));
          const low = g.P.p(at(x - 0.25, ch.y - 2.1, 0.05));
          hair(ctx, foot, low, L.ink, g.pen(0.5), 0.85);
          if (k > 3) {
            ctx.beginPath();
            ctx.arc(foot[0], foot[1], Math.max(0.6, 0.17 * k), 0, Math.PI * 2);
            ctx.fillStyle = L.ink;
            ctx.fill();
          }
        }
      }
    }

    // The quarter gallery on this side.
    gallery(g, side, spanAt);

    // Hammocks in their nettings along the rail.
    nettings(g, side, spanAt, false);

    // The contour, short of the water; and the water's own line.
    const contour = g.pts(rim.map(([x, y]) => at(x, y)));
    ink(ctx, contour, L.ink, g.pen(1.05), 0.95);
    const water = g.pts(along(rows[0].a, rows[0].b, 0.5).map((x) => at(x, 0)));
    broken(
      ctx,
      water,
      L.ink,
      g.pen(1.1),
      0.9,
      k * 3,
      k * 0.18,
      g.rng(`wl${side}`),
    );
  });
}

/** The quarter gallery: a box of windows on the quarter, standing out from the side. */
function gallery(
  g: Gfx,
  side: 1 | -1,
  spanAt: (y: number) => [number, number],
): void {
  const h = g.hull;
  const gs = h.spec.details.quarterGallery;
  if (!gs) return;
  const out = g.type.stern.galleryOut;
  const L = g.L;
  const paint = g.type.paint;
  const ctx = g.ctx;
  const [a] = spanAt((gs.bottom + gs.top) / 2);
  const x0 = Math.max(gs.startX, a - 3);
  const x1 = gs.endX;
  if (x1 - x0 < 1) return;
  const n = h.normal((x0 + x1) / 2, (gs.bottom + gs.top) / 2, side);
  if (dot(n, g.c) < 0.02) return;
  // Its outline: the body rounded at its forward end, a drop below, a
  // finishing above, in the elevation's (x, y).
  const yb = gs.bottom;
  const yt = gs.top;
  const H = yt - yb;
  const outline: Q[] = [
    [x0, yb + H * 0.06],
    [x1 - 0.8, yb + H * 0.06],
    [x1, yb + H * 0.22],
    [x1, yt - H * 0.18],
    [x1 - 0.6, yt],
    [x0, yt],
  ];
  const bulge = (x: number) => out * Math.min(1, Math.max(0.2, (x1 - x) / 1.2));
  const at = (x: number, y: number, extra = 0): V3 =>
    h.point(x, y, side, bulge(x) + extra);
  const body = g.pts(outline.map(([x, y]) => at(x, y)));
  wash(ctx, body, g.fill("hull", tone(L, paint.sternGround, n)), 0.4);
  // The drop under it and the finishing over it.
  const drop = g.pts([
    at(x0, yb + H * 0.06),
    at(x1 - 0.9, yb + H * 0.06),
    at((x0 + x1) / 2 - 0.4, yb - H * 0.18, -0.3),
  ]);
  wash(ctx, drop, g.fill("hull", tone(L, paint.sternTrim, n)), 0.3);
  ink(ctx, drop, L.ink, g.pen(0.45), 0.85, true);
  const finish = g.pts([
    at(x0, yt),
    at(x1 - 0.6, yt),
    at((x0 + x1) / 2 - 0.3, yt + H * 0.12, -0.35),
  ]);
  wash(
    ctx,
    finish,
    g.fill("hull", tone(L, paint.hull, [0, 0.7, side * 0.7])),
    0.3,
  );
  ink(ctx, finish, L.ink, g.pen(0.45), 0.85, true);
  // Tiers of lights, with carved rails between.
  const glass = g.fill("hull", tone(L, paint.glass, n));
  const trim = g.fill("hull", tone(L, paint.sternTrim, n));
  for (let t = 0; t < gs.tiers; t++) {
    const y0 = yb + H * (0.12 + (0.82 * t) / gs.tiers);
    const y1 = y0 + (H * 0.82) / gs.tiers;
    const wy0 = y0 + (y1 - y0) * 0.22;
    const wy1 = y0 + (y1 - y0) * 0.86;
    const band = g.pts([
      at(x0, y0),
      at(x1 - 0.2, y0),
      at(x1 - 0.2, wy0),
      at(x0, wy0),
    ]);
    wash(ctx, band, trim, 0.3);
    const lights = gs.windowsPerTier;
    for (let i = 0; i < lights; i++) {
      const xa = x0 + 0.3 + ((x1 - x0 - 0.6) * i) / lights;
      const xb = xa + ((x1 - x0 - 0.6) / lights) * 0.78;
      const win = g.pts([
        at(xa, wy0 + 0.08),
        at(xb, wy0 + 0.08),
        at(xb, wy1),
        at(xa, wy1),
      ]);
      wash(ctx, win, glass, 0.2);
      if (g.k > 2.5) ink(ctx, win, L.ink, g.pen(0.3), 0.7, true);
    }
  }
  ink(ctx, body, L.ink, g.pen(0.6), 0.9, true);
}

/** Hammocks stowed in the nettings on the rail: a pale, uneven band. */
function nettings(
  g: Gfx,
  side: 1 | -1,
  spanAt: ((y: number) => [number, number]) | null,
  far: boolean,
): void {
  const h = g.hull;
  if (!h.spec.details.hammockNettings) return;
  const L = g.L;
  const ctx = g.ctx;
  let x0 = h.taffrailX + 1.6;
  let x1 = h.beakX - 0.8;
  if (spanAt) {
    const [a, b] = spanAt(h.spec.hull.rail.y);
    x0 = Math.max(x0, a);
    x1 = Math.min(x1, b);
  }
  if (x1 - x0 < 1) return;
  const tall = 0.72;
  const inset = 0.2;
  const xs = along(x0, x1, 0.35);
  const rng = g.rng(`ham${side}${far}`);
  const bumps = xs.map(() => (rng() - 0.5) * 0.12);
  const z = (x: number) => h.hb(x, h.rail(x)) - inset;
  const p = (x: number, y: number, dz = 0): V3 => [x, y, side * (z(x) + dz)];
  const face = g.pts([
    ...xs.map((x) => p(x, h.rail(x))),
    ...[...xs]
      .reverse()
      .map((x, i) => p(x, h.rail(x) + tall + bumps[xs.length - 1 - i])),
  ]);
  const topFace = g.pts([
    ...xs.map((x, i) => p(x, h.rail(x) + tall + bumps[i])),
    ...[...xs]
      .reverse()
      .map((x, i) =>
        p(x, h.rail(x) + tall * 0.92 + bumps[xs.length - 1 - i], -0.62),
      ),
  ]);
  const nOut: V3 = [0, 0, side];
  const show = dot(nOut, g.c) > 0 !== far;
  const hammock = g.type.paint.hammocks;
  if (show || far)
    wash(
      ctx,
      face,
      g.fill("hull", canvasTone(L, hammock, far ? [0, 0, -side] : nOut, 0.1)),
      0.3,
    );
  wash(
    ctx,
    topFace,
    g.fill("hull", canvasTone(L, hammock, [0, 1, 0], 0.1)),
    0.3,
  );
  if (g.k > 1.2) {
    ink(
      ctx,
      g.pts(xs.map((x, i) => p(x, h.rail(x) + tall + bumps[i]))),
      L.ink,
      g.pen(0.45),
      0.7,
    );
    ink(ctx, g.pts(xs.map((x) => p(x, h.rail(x)))), L.ink, g.pen(0.4), 0.6);
  }
  if (g.k > 3.5) {
    // The cranes that hold the netting, every couple of metres.
    for (let x = x0 + 0.8; x < x1; x += 1.9)
      hair(
        ctx,
        g.P.p(p(x, h.rail(x))),
        g.P.p(p(x, h.rail(x) + tall)),
        L.hatch,
        g.pen(0.35),
        0.45,
      );
  }
}

// ---- The stern ------------------------------------------------------------

function sternItems(g: Gfx): void {
  const h = g.hull;
  const design = g.type.stern;
  const yLow = design.counter[0];
  const yTop = h.taffrailY;
  const nMid = h.sternNormal((yLow + yTop) / 2);
  const facing = dot(nMid, g.c);
  const L = g.L;
  const paint = g.type.paint;
  const sx = (y: number) => h.sternX(y);
  const half = (y: number) => h.hb(sx(y) + 0.02, y);
  const at = (y: number, s: number, aft = 0): V3 => [
    sx(y) - aft,
    y,
    s * half(y),
  ];

  // The rudder and the sternpost, below the counter.
  if (g.c[0] < 0.2) {
    const rudder = (): void => {
      const ctx = g.ctx;
      const w = 0.42;
      const pts = g.pts([
        [sx(0) - 0.15, 0, -w],
        [sx(0) - 0.15, 0, w],
        [sx(yLow + 0.4) - 0.2, yLow + 0.4, w],
        [sx(yLow + 0.4) - 0.2, yLow + 0.4, -w],
      ]);
      wash(ctx, pts, g.fill("hull", tone(L, paint.hull, [-1, 0, 0])), 0.3);
      ink(ctx, pts, L.ink, g.pen(0.5), 0.8, true);
    };
    g.add(Layer.Outside, -2e5, rudder);
  }

  // Lanterns on the taffrail stand up into the rig's space.
  if (design.lanterns > 0) {
    const n = design.lanterns;
    for (let i = 0; i < n; i++) {
      const s = n === 1 ? 0 : -1 + (2 * i) / (n - 1);
      const base: V3 = [sx(yTop) + 0.2, yTop, s * half(yTop) * 0.62];
      g.add(Layer.Rig, g.P.near(base), () =>
        lantern(g, base, i === (n - 1) / 2),
      );
    }
  }

  if (facing < 0.02) return;
  g.add(Layer.Outside, -1e6, () => {
    const ctx = g.ctx;
    const ys = along(yLow, yTop, 0.25);
    const face = g.pts([
      ...ys.map((y) => at(y, -1)),
      ...[...ys].reverse().map((y) => at(y, 1)),
    ]);
    const ground = (y: number) =>
      g.fill("hull", tone(L, paint.sternGround, h.sternNormal(y)));
    const lo = g.P.p(at(yLow, 0));
    const hi = g.P.p(at(yTop, 0));
    const grad = ctx.createLinearGradient(lo[0], lo[1], hi[0], hi[1]);
    grad.addColorStop(0, ground(yLow + 0.3));
    grad.addColorStop(1, ground(yTop - 1));
    wash(ctx, face, grad, 0.5);
    ctx.save();
    trace(ctx, face);
    ctx.clip();
    const trim = (y: number) =>
      g.fill("hull", tone(L, paint.sternTrim, h.sternNormal(y)));
    const band = (y0: number, y1: number, colour: string, inset = 0) => {
      const yy = along(y0, y1, 0.2);
      const pts = g.pts([
        ...yy.map((y) => at(y, -1 + inset)),
        ...[...yy].reverse().map((y) => at(y, 1 - inset)),
      ]);
      wash(ctx, pts, colour, 0.3);
      return pts;
    };
    // The counter's name: a band of carved letters.
    if (design.name && g.k > 1.5) {
      const yn = (design.counter[0] + design.counter[1]) / 2;
      band(yn - 0.18, yn + 0.18, trim(yn), 0.35);
    }
    for (const tier of design.tiers) {
      // The carved rail under the lights, the lights, the cornice over them.
      const railPts = band(tier.y0 - 0.38, tier.y0, trim(tier.y0));
      ink(ctx, railPts, L.ink, g.pen(0.35), 0.6, true);
      const glass = g.fill(
        "hull",
        tone(L, paint.glass, h.sternNormal(tier.y0)),
      );
      const n = tier.lights;
      for (let i = 0; i < n; i++) {
        const s0 = -0.86 + (1.72 * i) / n;
        const s1 = s0 + (1.72 / n) * 0.72;
        const win = g.pts([
          at(tier.y0 + 0.1, s0),
          at(tier.y0 + 0.1, s1),
          at(tier.y1, s1),
          at(tier.y1, s0),
        ]);
        wash(ctx, win, glass, 0.2);
        if (g.k > 2.6) ink(ctx, win, L.ink, g.pen(0.3), 0.7, true);
      }
      const cornice = band(tier.y1, tier.y1 + 0.22, trim(tier.y1));
      if (g.k > 2) ink(ctx, cornice, L.ink, g.pen(0.3), 0.5, true);
      if (tier.balcony) {
        const balc = g.pts([
          at(tier.y0 - 0.45, -0.9, 0.9),
          at(tier.y0 - 0.45, 0.9, 0.9),
          at(tier.y0 + 0.85, 0.9, 0.9),
          at(tier.y0 + 0.85, -0.9, 0.9),
        ]);
        ink(ctx, balc, trim(tier.y0), g.pen(0.9), 0.95, true);
        if (g.k > 2.4)
          for (let s = -0.85; s <= 0.85; s += 0.12)
            hair(
              ctx,
              g.P.p(at(tier.y0 - 0.45, s, 0.9)),
              g.P.p(at(tier.y0 + 0.85, s, 0.9)),
              trim(tier.y0),
              g.pen(0.45),
              0.9,
            );
      }
    }
    // The taffrail's carving.
    const taff = band(yTop - 0.75, yTop, trim(yTop - 0.4));
    ink(ctx, taff, L.ink, g.pen(0.35), 0.6, true);
    ctx.restore();
    const edge = g.pts([
      ...ys.map((y) => at(y, -1)),
      ...[...ys].reverse().map((y) => at(y, 1)),
    ]);
    ink(ctx, edge, L.ink, g.pen(1), 0.95, true);
  });
}

function lantern(g: Gfx, base: V3, big: boolean): void {
  const ctx = g.ctx;
  const L = g.L;
  const s = big ? 1.25 : 1;
  const r = 0.42 * s;
  const H = 1.25 * s;
  const foot = g.P.p(base);
  const top = g.P.p([base[0], base[1] + H, base[2]]);
  const w = r * g.k;
  const body: P2[] = [
    [foot[0] - w * 0.55, foot[1]],
    [foot[0] + w * 0.55, foot[1]],
    [top[0] + w, top[1] + (foot[1] - top[1]) * 0.25],
    [top[0], top[1]],
    [top[0] - w, top[1] + (foot[1] - top[1]) * 0.25],
  ];
  wash(ctx, body, g.fill("hull", canvasTone(L, "#d8c48f", g.c, 0.15)), 0.3);
  ink(ctx, body, L.ink, g.pen(0.45), 0.85, true);
  // Its post down to the rail.
  hair(
    ctx,
    foot,
    g.P.p([base[0], base[1] - 0.6, base[2]]),
    L.ink,
    g.pen(0.6),
    0.9,
  );
}

// ---- The bow and the head ---------------------------------------------------

/**
 * The figurehead as a carved mass on the knee, not a pin (A2 part 2's
 * review, M4): about a third to half as wide as it is tall, its foot on the
 * knee's front so no sea shows between, leaning out with the head; a head
 * and a line of shoulders; toned by the sun on its lit and shaded halves.
 * It is laid as a flat figure turned to the eye (a carving reads by its
 * outline at these sizes). A type may carry a group (the Trinidad's Holy
 * Trinity, white, in St Michael's size, a pale fan of wings behind) or a
 * lion (the Spanish ships' crowned lion, gilt, a heavier mane and head).
 */
function figure(
  g: Gfx,
  kneeFront: (y: number) => number,
  yBase: number,
  yTop: number,
): void {
  const ctx = g.ctx;
  const L = g.L;
  const spec = g.type.figure;
  const kind = spec?.kind ?? (spec?.group ? "group" : "figure");
  const H = Math.max(1.6, (yTop - yBase) * (spec?.scale ?? 1));
  // The axis leans out about 22° with the head.
  const axis = norm([0.4, 1, 0]);
  const foot: V3 = [kneeFront(yBase) - 0.15, yBase, 0];
  // Across: square to the axis and to the eye, so the figure shows its
  // breadth from any bearing.
  let across = cross(axis, g.c);
  const len = Math.hypot(across[0], across[1], across[2]);
  across = len < 1e-3 ? [0, 0, 1] : norm(across);
  const at = (t: number, w: number): V3 => [
    foot[0] + axis[0] * H * t + across[0] * w,
    foot[1] + axis[1] * H * t + across[1] * w,
    foot[2] + axis[2] * H * t + across[2] * w,
  ];
  const sunSide = Math.sign(dot(across, L.sunDir)) || 1;
  const lit = g.fill(
    "hull",
    tone(L, g.type.paint.figurehead, norm([0.5, 0.4, 0.2 * sunSide])),
  );
  const shade = g.fill(
    "hull",
    tone(L, g.type.paint.figurehead, norm([-0.3, 0.1, -0.9 * sunSide])),
  );
  const W = H * (kind === "group" ? 0.5 : kind === "lion" ? 0.42 : 0.34);
  // The wings: a pale fan behind the group's shoulders.
  if (kind === "group") {
    const fan: V3[] = [];
    for (let i = 0; i <= 12; i++) {
      const th = Math.PI * (0.05 + (0.9 * i) / 12);
      fan.push(at(0.62 + 0.42 * Math.sin(th), -Math.cos(th) * W * 0.95));
    }
    fan.push(at(0.6, 0));
    const wings = g.pts(fan);
    wash(ctx, wings, shade, 0.3);
    ink(ctx, wings, L.ink, g.pen(0.4), 0.6, true);
  }
  // The body: broad where it joins the knee, the drapery or the haunches,
  // narrowing to the shoulders.
  const half = (sgn: number): V3[] => [
    at(0, sgn * W * 0.5),
    at(0.3, sgn * W * 0.52),
    at(0.55, sgn * W * 0.45),
    at(0.72, sgn * W * 0.42),
    at(0.8, sgn * W * 0.24),
  ];
  const body = g.pts([...half(-1), at(0.82, 0), ...half(1).reverse()]);
  wash(ctx, body, lit, 0.3);
  // The far half in shade, by the sun's side.
  const shaded = g.pts([at(0, 0), ...half(-sunSide), at(0.82, 0)]);
  wash(ctx, shaded, shade, 0.2);
  ink(ctx, body, L.ink, g.pen(0.45), 0.85, true);
  // The head (a lion's broader, with its mane).
  const c = g.P.p(at(0.9, 0));
  const r = Math.max(0.6, (kind === "lion" ? 0.13 : 0.085) * H * g.k);
  ctx.beginPath();
  ctx.arc(c[0], c[1], r, 0, Math.PI * 2);
  ctx.fillStyle = lit;
  ctx.fill();
  ctx.lineWidth = g.pen(0.4);
  ctx.strokeStyle = L.ink;
  ctx.globalAlpha = 0.8;
  ctx.stroke();
  ctx.globalAlpha = 1;
  // The group's three heads, side by side over the shoulders.
  if (kind === "group") {
    for (const sgn of [-1, 1]) {
      const h = g.P.p(at(0.83, sgn * W * 0.3));
      ctx.beginPath();
      ctx.arc(h[0], h[1], r * 0.85, 0, Math.PI * 2);
      ctx.fillStyle = sgn === sunSide ? lit : shade;
      ctx.fill();
      ctx.globalAlpha = 0.7;
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
  }
}

function bowItems(g: Gfx): void {
  const h = g.hull;
  const spec = h.spec;
  const L = g.L;
  const paint = g.type.paint;
  const ahead = g.c[0] > 0.02;
  const layer = g.c[0] > -0.05 ? Layer.Outside : Layer.Inside;
  const base = g.c[0] > -0.05 ? 1e5 : -1e6;
  const head = spec.details.head;
  const yb = h.beakBottom;
  const stemTop = h.stemX(yb);

  // The beakhead bulkhead across the bow, over the head.
  if (ahead) {
    g.add(Layer.Outside, 1e5 - 10, () => {
      const ctx = g.ctx;
      const x = h.beakX;
      const yt = h.rail(x);
      const ys = along(yb, yt, 0.25);
      const at = (y: number, s: number): V3 => [x, y, s * h.hb(x, y)];
      const pts = g.pts([
        ...ys.map((y) => at(y, -1)),
        ...[...ys].reverse().map((y) => at(y, 1)),
      ]);
      wash(ctx, pts, g.fill("hull", tone(L, paint.beakhead, [1, 0, 0])), 0.4);
      // Two round-houses and the doors between them.
      if (g.k > 1.8) {
        for (const s of [-0.62, 0.62, -0.16, 0.16]) {
          const w = s === -0.16 || s === 0.16 ? 0.11 : 0.2;
          const door = g.pts([
            at(yb + 0.15, s - w),
            at(yb + 0.15, s + w),
            at(yb + 1.6, s + w),
            at(yb + 1.6, s - w),
          ]);
          wash(ctx, door, g.fill("hull", tone(L, paint.hull, [1, 0, 0])), 0.2);
        }
      }
      const trim = g.pts(along(-1, 1, 0.1).map((s) => at(yt - 0.3, s)));
      ink(
        ctx,
        trim,
        g.fill("hull", tone(L, paint.band, [1, 0, 0])),
        g.pen(1.2),
        0.9,
      );
      ink(ctx, pts, L.ink, g.pen(0.8), 0.95, true);
    });
  }

  // The knee of the head, the figurehead and the head rails.
  const kneeLen = head.length;
  const kneeFront = (y: number): number => {
    const t = Math.min(1, Math.max(0, (y - 1.2) / Math.max(1, yb - 1.2)));
    return h.stemX(y) + kneeLen * (0.25 + 0.75 * Math.sin((t * Math.PI) / 2));
  };
  const figX = kneeFront(yb) - 0.55;
  const figY =
    (head.figureheadBase + Math.min(head.figureheadTop, yb + 2.4)) / 2;
  const nearFig = g.P.near([figX, figY, 0]);
  g.add(layer, base + nearFig, () => {
    const ctx = g.ctx;
    const zs = g.c[2] >= 0 ? 0.28 : -0.28;
    const ys = along(1.2, yb - 0.2, 0.3);
    const knee = g.pts([
      ...ys.map((y): V3 => [h.stemX(y) - 0.3, y, zs]),
      ...[...ys].reverse().map((y): V3 => [kneeFront(y), y, zs]),
    ]);
    const kneeTone = g.fill("hull", tone(L, paint.hull, [0, 0, Math.sign(zs)]));
    wash(ctx, knee, kneeTone, 0.4);
    if (ahead) {
      const front = g.pts([
        ...ys.map((y): V3 => [kneeFront(y), y, -0.28]),
        ...[...ys].reverse().map((y): V3 => [kneeFront(y), y, 0.28]),
      ]);
      wash(ctx, front, g.fill("hull", tone(L, paint.hull, [1, 0, 0])), 0.3);
    }
    ink(ctx, knee, L.ink, g.pen(0.6), 0.9, true);
    // Head rails, curving from the bow to the figure's back.
    const railCol = g.fill(
      "hull",
      tone(L, paint.band, [0.4, 0.3, Math.sign(zs)]),
    );
    for (const s of [-1, 1] as const) {
      if (!ahead && s !== Math.sign(zs)) continue;
      for (let r = 0; r < head.rails; r++) {
        const y0 = yb + 0.9 - r * 0.75;
        const a: V3 = [stemTop - 1.2, y0, s * h.hb(stemTop - 1.2, y0) * 0.92];
        const b: V3 = [figX - 0.5, figY - 0.6 - r * 0.35, s * 0.35];
        const pts: V3[] = [];
        for (let t = 0; t <= 1; t += 0.1) {
          const sag = Math.sin(t * Math.PI) * 0.45;
          pts.push([
            a[0] + (b[0] - a[0]) * t,
            a[1] + (b[1] - a[1]) * t - sag,
            a[2] + (b[2] - a[2]) * t ** 0.7,
          ]);
        }
        ink(ctx, g.pts(pts), L.ink, g.pen(1.3), 0.95);
        ink(ctx, g.pts(pts), railCol, g.pen(0.75), 1);
      }
    }
    // The figure: a carved figure leaning out along the knee, toned by the
    // light (a group of three for a type that carried one).
    figure(
      g,
      kneeFront,
      head.figureheadBase,
      Math.min(head.figureheadTop, yb + 2.4),
    );
  });

  // Catheads, with the anchors catted under them.
  const cat = spec.details.cathead;
  for (const s of [-1, 1] as const) {
    const nearSide = Math.sign(g.c[2]) === s;
    if (!nearSide && g.c[0] < 0.35) continue;
    const root: V3 = [cat.x - 0.4, cat.y, s * (h.hb(cat.x, cat.y) - 0.1)];
    const tip: V3 = [cat.x + 0.7, cat.y + 0.35, s * (h.hb(cat.x, cat.y) + 1.5)];
    g.add(Layer.Outside, 1e5 + g.P.near(tip), () => {
      const ctx = g.ctx;
      ink(
        ctx,
        g.pts([root, tip]),
        L.ink,
        Math.max(g.pen(1.1), 0.42 * g.k + 0.8),
        0.95,
      );
      ink(
        ctx,
        g.pts([root, tip]),
        g.fill("hull", tone(L, paint.band, [0, 0.6, s * 0.8])),
        Math.max(g.pen(0.5), 0.42 * g.k - 0.4),
        1,
      );
      // The anchor's shank down the bow, its stock across.
      const crown: V3 = [
        cat.x - 1.6,
        cat.y - 4.2,
        s * (h.hb(cat.x - 1.6, cat.y - 4.2) + 0.25),
      ];
      const ring: V3 = [tip[0] - 0.2, tip[1] - 0.5, tip[2] - s * 0.1];
      ink(
        ctx,
        g.pts([ring, crown]),
        L.ink,
        Math.max(g.pen(0.8), 0.2 * g.k),
        0.95,
      );
      const stockA: V3 = [ring[0] - 0.4, ring[1] - 0.3, ring[2] - s * 1.2];
      const stockB: V3 = [ring[0] + 0.3, ring[1] - 0.2, ring[2] + s * 0.4];
      ink(
        ctx,
        g.pts([stockA, stockB]),
        L.ink,
        Math.max(g.pen(0.7), 0.16 * g.k),
        0.9,
      );
    });
  }
}

// ---- The decks, seen from above --------------------------------------------

function deckItems(g: Gfx): void {
  const h = g.hull;
  const spec = h.spec;
  const L = g.L;
  const paint = g.type.paint;
  const f = g.type.form;
  if (g.c[1] < 0.02) return;
  const farSide: 1 | -1 = g.c[2] >= 0 ? -1 : 1;
  const x0 = h.taffrailX + 0.6;
  const x1 = h.beakX - 0.15;
  const deckY = (x: number) => h.rail(x) - f.bulwark;
  const inner = (x: number) => Math.max(0.5, h.hb(x, h.rail(x)) - 0.35);

  g.add(Layer.Inside, 0, () => {
    const ctx = g.ctx;
    const up: V3 = [0, 1, 0];
    // The far bulwark's inner face, in the inboard colour.
    const xs = along(x0, x1, 0.4);
    const far = g.pts([
      ...xs.map((x): V3 => [x, deckY(x), farSide * inner(x)]),
      ...[...xs]
        .reverse()
        .map((x): V3 => [x, h.rail(x), farSide * (inner(x) - 0.05)]),
    ]);
    wash(
      ctx,
      far,
      g.fill("hull", tone(L, paint.inboard, [0, 0.2, -farSide])),
      0.4,
    );
    ink(ctx, far, L.ink, g.pen(0.45), 0.7, true);
    // The far hammocks.
    nettings(g, farSide, null, true);

    // The decks: each level between its breaks.
    const qd = spec.hull.quarterdeck.startX;
    const fc = spec.hull.forecastle.endX;
    const levels: [number, number][] = [];
    const poop = spec.hull.poop?.startX;
    if (poop !== undefined)
      levels.push([x0, poop - 0.05], [poop + 0.05, qd - 0.05]);
    else levels.push([x0, qd - 0.05]);
    levels.push([qd + 0.05, fc - 0.05], [fc + 0.05, x1]);
    const deckTone = g.fill("hull", tone(L, paint.deck, up));
    const waistTone = g.fill("hull", tone(L, paint.deck, up, 0.35));
    for (const [a, b] of levels) {
      // A flush deck over the waist (the Trinidad's) has no waist level.
      if (b - a < 0.3) continue;
      const ys = along(a, b, 0.4);
      const pts = g.pts([
        ...ys.map((x): V3 => [x, deckY(x), inner(x)]),
        ...[...ys].reverse().map((x): V3 => [x, deckY(x), -inner(x)]),
      ]);
      const waist = a > qd && b < fc;
      wash(ctx, pts, waist ? waistTone : deckTone, 0.4);
      if (g.k > 3.2 && !waist) {
        for (
          let z = -inner((a + b) / 2) + 0.6;
          z < inner((a + b) / 2);
          z += 0.7
        )
          ink(
            ctx,
            g.pts(
              ys.map(
                (x): V3 => [
                  x,
                  deckY(x) + 0.01,
                  Math.max(-inner(x), Math.min(inner(x), z)),
                ],
              ),
            ),
            L.hatch,
            g.pen(0.3),
            0.3,
          );
      }
    }
    // The breaks: the fronts of the raised decks.
    const breakFace = (x: number, facing: 1 | -1) => {
      const yTop = deckY(x + 0.1 * facing * -1);
      const yLow = deckY(x + 0.1 * facing);
      if (Math.abs(yTop - yLow) < 0.2) return;
      const hi = Math.max(yTop, yLow);
      const lo = Math.min(yTop, yLow);
      const w = inner(x);
      const pts = g.pts([
        [x, lo, -w],
        [x, lo, w],
        [x, hi, w],
        [x, hi, -w],
      ]);
      if (facing * g.c[0] <= 0) return;
      wash(
        ctx,
        pts,
        g.fill("hull", tone(L, paint.inboard, [facing, 0, 0])),
        0.3,
      );
      ink(ctx, pts, L.ink, g.pen(0.4), 0.7, true);
    };
    if (poop !== undefined) breakFace(poop, 1);
    breakFace(qd, 1);
    breakFace(fc, -1);

    // Guns along the raised decks.
    if (g.k > 2.6) {
      for (const deck of spec.gunDecks) {
        if (deck.id !== "quarterdeck" && deck.id !== "forecastle") continue;
        for (const x of portCentres(deck)) {
          for (const s of [-1, 1] as const) {
            const w = inner(x);
            const y = deckY(x) + 0.45;
            const gun = g.pts([
              [x - 0.22, y, s * (w - 0.1)],
              [x + 0.22, y, s * (w - 0.1)],
              [x + 0.2, y, s * (w - 1.9)],
              [x - 0.2, y, s * (w - 1.9)],
            ]);
            wash(ctx, gun, g.fill("hull", tone(L, "#2a2826", up)), 0.3);
          }
        }
      }
    }

    // The boats on the skids in the waist.
    const boats = spec.details.boats;
    if (boats) {
      const yb = h.rail((boats.startX + boats.endX) / 2) + boats.rise - 0.55;
      const lay = [
        {
          z: 0,
          l: boats.endX - boats.startX,
          w: 2.7,
          c: paint.boats[0] ?? "#d9d4c7",
        },
        {
          z: -2.4,
          l: (boats.endX - boats.startX) * 0.78,
          w: 2.0,
          c: paint.boats[1] ?? "#c9a253",
        },
        {
          z: 2.4,
          l: (boats.endX - boats.startX) * 0.72,
          w: 1.9,
          c: paint.boats[2] ?? "#2d2c2b",
        },
      ];
      const order = [...lay].sort((p, q) => q.z * farSide - p.z * farSide);
      for (const bt of order) {
        const cx = (boats.startX + boats.endX) / 2;
        const ring: V3[] = [];
        for (let i = 0; i < 24; i++) {
          const a = (i / 24) * Math.PI * 2;
          const sx = Math.cos(a);
          const sz = Math.sin(a) * (1 - 0.35 * Math.max(0, sx) ** 3);
          ring.push([cx + (sx * bt.l) / 2, yb, bt.z + (sz * bt.w) / 2]);
        }
        const outer = g.pts(ring);
        const keel = g.pts(
          ring.map(
            (p): V3 => [
              cx + (p[0] - cx) * 0.9,
              yb - 0.7,
              bt.z + (p[2] - bt.z) * 0.6,
            ],
          ),
        );
        wash(ctx, keel, g.fill("hull", tone(L, bt.c, [0, 0, -farSide])), 0.3);
        wash(ctx, outer, g.fill("hull", tone(L, "#7b6a52", up, 0.8)), 0.3);
        ink(
          ctx,
          outer,
          g.fill("hull", tone(L, bt.c, up)),
          Math.max(g.pen(0.8), 0.18 * g.k),
          1,
          true,
        );
        ink(ctx, outer, L.ink, g.pen(0.4), 0.85, true);
        if (g.k > 3)
          for (let t = -0.3; t <= 0.31; t += 0.15)
            ink(
              ctx,
              g.pts([
                [cx + t * bt.l, yb - 0.05, bt.z - bt.w * 0.42],
                [cx + t * bt.l, yb - 0.05, bt.z + bt.w * 0.42],
              ]),
              L.hatch,
              g.pen(0.4),
              0.6,
            );
      }
    }
  });
}

/** The hull's lit share on its sides (for the light's readout). */
export function sideLight(g: Gfx, side: 1 | -1): number {
  const n = g.hull.normal(28, 5, side);
  return lumOf(tone(g.L, "#808080", n));
}
