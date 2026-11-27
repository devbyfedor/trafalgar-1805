/**
 * How much room lettering on screen leaves other lettering: the distance of
 * two quads (quadsApart), and the clearance the fleets' labels read from it
 * (clearOf, `HeadLabels.ts`), with a cheap exact test first.
 *
 * The test (docs/decisions.md, "Scene 3, stage B: B1 part 3"). A label's
 * place keeps clear of every quad it is given, and most lie far off it: the
 * clearance is then 1 exactly (smooth saturates at the yield's far edge,
 * YIELD_PX[1]), and the polygon's distance need not be computed. Two boxes
 * that far apart are not enough to say so: quadsApart reads the gap across
 * each quad's own sides only, never along x or y, so two quads tilted to
 * the axes (two squares turned 45°) whose boxes stand 10 px apart read
 * 7.07. The test reads instead the other quad's box against each side of
 * the label's own quad (quadSides), as quadsApart reads the other quad's
 * corners there: the box holds the corners, so its shadow on a side holds
 * theirs, and rounding is monotone (x <= x' gives fl(x·n) <= fl(x'·n) for
 * n >= 0, and sums and differences keep their order), so the gap it finds
 * is never more than quadsApart's own gap across that side as computed,
 * and quadsApart is the widest such gap. Where it finds the far edge
 * cleared, quadsApart is at least that too, and the clearance is the same
 * to the bit. Anything not finite goes to the full test.
 *
 * No allocation. No dependency, so the unit test (tests/unit/
 * label-clearance.test.ts) holds the old full test and the new one against
 * each other on inputs recorded in scene 2 and in scene 3's plan.
 */

/**
 * How far apart two convex quadrilaterals are (corners x, y in order), by
 * the separating axes of their edges: the widest gap between their
 * shadows on any edge's normal, negative where they overlap (then the
 * least overlap). No allocation.
 */
export function quadsApart(a: Float64Array, b: Float64Array): number {
  let best = Number.NEGATIVE_INFINITY;
  for (let side = 0; side < 2; side++) {
    const q = side === 0 ? a : b;
    for (let e = 0; e < 4; e++) {
      const ex = q[((e + 1) % 4) * 2] - q[e * 2];
      const ey = q[((e + 1) % 4) * 2 + 1] - q[e * 2 + 1];
      const len = Math.sqrt(ex * ex + ey * ey);
      if (len < 1e-9) continue;
      const nx = -ey / len;
      const ny = ex / len;
      let amin = Number.POSITIVE_INFINITY;
      let amax = Number.NEGATIVE_INFINITY;
      let bmin = Number.POSITIVE_INFINITY;
      let bmax = Number.NEGATIVE_INFINITY;
      for (let i = 0; i < 4; i++) {
        const pa = a[i * 2] * nx + a[i * 2 + 1] * ny;
        const pb = b[i * 2] * nx + b[i * 2 + 1] * ny;
        if (pa < amin) amin = pa;
        if (pa > amax) amax = pa;
        if (pb < bmin) bmin = pb;
        if (pb > bmax) bmax = pb;
      }
      const gap = Math.max(bmin - amax, amin - bmax);
      if (gap > best) best = gap;
    }
  }
  return best;
}

/** The floats of a quad's sides (quadSides). */
export const SIDES = 16;

/**
 * A quad's four sides as quadsApart reads them, into `out` (SIDES floats,
 * four a side): the side's normal (nx, ny) and the quad's own shadow on it
 * (lo, hi), each computed as quadsApart computes it, to the bit. A side
 * quadsApart passes over (shorter than 1e-9), or one not finite, is NaN:
 * the test reads nothing across it.
 */
export function quadSides(q: Float64Array, out: Float64Array): void {
  for (let e = 0; e < 4; e++) {
    const k = e * 4;
    out[k] = Number.NaN;
    const ex = q[((e + 1) % 4) * 2] - q[e * 2];
    const ey = q[((e + 1) % 4) * 2 + 1] - q[e * 2 + 1];
    const len = Math.sqrt(ex * ex + ey * ey);
    if (len < 1e-9) continue;
    const nx = -ey / len;
    const ny = ex / len;
    let lo = Number.POSITIVE_INFINITY;
    let hi = Number.NEGATIVE_INFINITY;
    for (let i = 0; i < 4; i++) {
      const p = q[i * 2] * nx + q[i * 2 + 1] * ny;
      if (p < lo) lo = p;
      if (p > hi) hi = p;
    }
    if (!Number.isFinite(nx) || !Number.isFinite(ny)) continue;
    if (!Number.isFinite(lo) || !Number.isFinite(hi)) continue;
    out[k] = nx;
    out[k + 1] = ny;
    out[k + 2] = lo;
    out[k + 3] = hi;
  }
}

/**
 * Whether quadsApart(q, other) is surely at least `m`, read from the other
 * quad's box against q's sides (quadSides of q): true only where it is, as
 * computed (the header); false where it is not, or not surely so, or a
 * corner is not finite.
 */
export function apartAtLeast(
  sides: Float64Array,
  other: Float64Array,
  m: number,
): boolean {
  const x0 = Math.min(other[0], other[2], other[4], other[6]);
  const x1 = Math.max(other[0], other[2], other[4], other[6]);
  const y0 = Math.min(other[1], other[3], other[5], other[7]);
  const y1 = Math.max(other[1], other[3], other[5], other[7]);
  // (NaN, or a corner at infinity: the full test.)
  if (!(x1 - x0 + (y1 - y0) < Number.POSITIVE_INFINITY)) return false;
  for (let k = 0; k < SIDES; k += 4) {
    const nx = sides[k];
    if (Number.isNaN(nx)) continue;
    const ny = sides[k + 1];
    // The box's shadow on the side: its nearest and farthest corners.
    const lo = (nx > 0 ? x0 : x1) * nx + (ny > 0 ? y0 : y1) * ny;
    const hi = (nx > 0 ? x1 : x0) * nx + (ny > 0 ? y1 : y0) * ny;
    if (lo - sides[k + 3] >= m || sides[k + 2] - hi >= m) return true;
  }
  return false;
}

/**
 * How much room a quad `q` leaves another that holds as firmly as `weight`
 * (0..1): 1 apart by the yield's far edge, 1 - weight touching (`yieldPx`,
 * Lettering's YIELD_PX). `sides` are q's (quadSides). Where the box test
 * finds them that far apart it stands for quadsApart, which would give the
 * same to the bit.
 */
export function clearOf(
  q: Float64Array,
  sides: Float64Array,
  other: Float64Array,
  weight: number,
  yieldPx: readonly [number, number],
): number {
  let r = 1;
  if (!Number.isNaN(other[0])) {
    const apart = apartAtLeast(sides, other, yieldPx[1])
      ? yieldPx[1]
      : quadsApart(q, other);
    r = 1 - weight * (1 - smooth(yieldPx[0], yieldPx[1], apart));
  }
  if (tap !== null) tap(q, other, weight, r);
  return r;
}

/** Development and the checks: what reads every clearance while set (`__road.clearance`, scripts/dev/clear-record.mjs). */
let tap:
  | ((q: Float64Array, other: Float64Array, weight: number, r: number) => void)
  | null = null;

/** Development and the checks: sets what reads every clearance (null: nothing). */
export function tapClearance(fn: typeof tap): void {
  tap = fn;
}

function smooth(e0: number, e1: number, x: number): number {
  const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
}
