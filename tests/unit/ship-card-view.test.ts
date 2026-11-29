import assert from "node:assert/strict";
import { describe, test } from "node:test";
import {
  CARD_DEPRESSION,
  CARD_FOV,
  CARD_SHARE,
  type CardStand,
  CLEAR,
  cardScale,
  cardStand,
  cardView,
  EYE_CLEAR_M,
  FLY_FAR,
  FLY_NEAR,
  FLY_S,
  FLY_S_FAR,
  flySeconds,
  hullCovered,
  quartersBySun,
  viewClearance,
} from "../../src/scenes/03-fleets/cards/view.ts";

/**
 * The view in which a ship's card opens (stage B, B2 part 3;
 * `src/scenes/03-fleets/cards/view.ts`): the fly-to's last frame of the
 * brief, three-quarter, on her lit side, her main truck about 40 % of the
 * frame's height. `npm run test:unit`.
 */

const RAD = Math.PI / 180;
const M_PER_KM = 1000 * Math.cos(36.15 * RAD);

/** A ship at the chart's origin's side, her truck 62 m, and the card's view of her. */
function view(heading: number, quarter: number, pan = 0) {
  const eye = { x: 0, y: 0, z: 0 };
  const target = { x: 0, y: 0, z: 0 };
  cardView(10, 20, heading, 62, M_PER_KM, quarter, pan, eye, target);
  return { eye, target };
}

/** A point of the world on a frame `h` px tall through the card's lens: its px right of the middle and below it. */
function project(
  eye: { x: number; y: number; z: number },
  target: { x: number; y: number; z: number },
  p: [number, number, number],
  h: number,
): [number, number] {
  const f = [target.x - eye.x, target.y - eye.y, target.z - eye.z];
  const fl = Math.hypot(...f);
  const fn = f.map((v) => v / fl);
  const flat = Math.hypot(fn[0], fn[1]);
  const r = [fn[1] / flat, -fn[0] / flat, 0];
  const u = [
    r[1] * fn[2] - r[2] * fn[1],
    r[2] * fn[0] - r[0] * fn[2],
    r[0] * fn[1] - r[1] * fn[0],
  ];
  const d = [p[0] - eye.x, p[1] - eye.y, p[2] - eye.z];
  const dot = (a: number[], b: number[]) =>
    a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const k = h / (2 * Math.tan((CARD_FOV * RAD) / 2)) / dot(d, fn);
  return [dot(d, r) * k, -dot(d, u) * k];
}

describe("the card's view of a ship", () => {
  test("on her lit side, the quarter nearer the sun first", () => {
    // The combined fleet at 11.00: heading north, the sun at 160°, on her
    // starboard quarter.
    assert.deepEqual(quartersBySun(0, 160), [135, 45, 225, 315]);
    // The British at 11.00: heading about east, the sun on her starboard bow.
    assert.deepEqual(quartersBySun(80, 160), [45, 135, 315, 225]);
    // The sun to port.
    assert.deepEqual(quartersBySun(200, 160), [315, 225, 45, 135]);
    // Abeam: off her bow rather than off her stern.
    assert.equal(quartersBySun(70, 160)[0], 45);
    for (const heading of [0, 33, 90, 181, 270, 359])
      for (const sun of [100, 160, 173]) {
        const q = quartersBySun(heading, sun);
        assert.deepEqual(
          [...q].sort((a, b) => a - b),
          [45, 135, 225, 315],
        );
        // The first two on the sun's side of her.
        const rel = (((sun - heading) % 360) + 360) % 360;
        assert.equal(q[0] < 180, rel < 180);
        assert.equal(q[1] < 180, rel < 180);
      }
  });

  test("the eye off her quarter, six degrees up, as far as sets her truck at 40 % of the frame", () => {
    for (const heading of [0, 58, 200])
      for (const quarter of [45, 135, 225, 315]) {
        const { eye, target } = view(heading, quarter);
        const dx = (eye.x - 10) * M_PER_KM;
        const dy = (eye.y - 20) * M_PER_KM;
        const dz = eye.z * M_PER_KM;
        const bearing =
          (((Math.atan2(dx, dy) / RAD - heading) % 360) + 360) % 360;
        assert.ok(Math.abs(bearing - quarter) < 1e-6, `bearing ${bearing}`);
        const depression = Math.atan2(dz, Math.hypot(dx, dy)) / RAD;
        assert.ok(Math.abs(depression - CARD_DEPRESSION) < 1e-6);
        // Over the flight's hundred metres from any hull.
        assert.ok(Math.hypot(dx, dy, dz) > 200);
        // Her waterline amidships and her main truck on a frame 720 px tall.
        const foot = project(eye, target, [10, 20, 0], 720);
        const truck = project(eye, target, [10, 20, 62 / M_PER_KM], 720);
        const share = (foot[1] - truck[1]) / 720;
        assert.ok(Math.abs(share - CARD_SHARE) < 0.01, `share ${share}`);
        // In the frame's middle across, and within it up and down.
        assert.ok(Math.abs(foot[0]) < 1e-6);
        assert.ok(truck[1] > -360 && foot[1] < 360);
      }
  });

  test("the camera's turn sets her to the side by the px asked, her size all but the same", () => {
    const h = 720;
    for (const px of [-260, 190, 300]) {
      const pan = px / cardScale(62, h);
      const { eye, target } = view(58, 45, pan);
      // The eye has not moved: her bearing and the depression are her drawing's.
      const still = view(58, 45, 0);
      assert.deepEqual(eye, still.eye);
      const foot = project(eye, target, [10, 20, 0], h);
      const truck = project(eye, target, [10, 20, 62 / M_PER_KM], h);
      // The frame's middle that far to her right: she stands that far left.
      assert.ok(Math.abs(foot[0] + px) < 0.03 * Math.abs(px), `${foot[0]}`);
      const share = (foot[1] - truck[1]) / h;
      assert.ok(share > CARD_SHARE - 0.01 && share < CARD_SHARE + 0.03);
    }
  });

  test("a view is clear only where no neighbour stands large in the frame or by the eye", () => {
    const { eye, target } = view(0, 135);
    const at = (east: number, north: number): [number, number] => [
      10 + east / M_PER_KM,
      20 + north / M_PER_KM,
    ];
    const clear = (others: [number, number][]) => {
      const xs = [10, ...others.map((o) => o[0])];
      const ys = [20, ...others.map((o) => o[1])];
      return viewClearance(eye, target, 16 / 9, M_PER_KM, 0, xs, ys);
    };
    // Alone.
    assert.equal(clear([]), Number.POSITIVE_INFINITY);
    // A ship far beyond her, in the frame: clear.
    assert.ok(clear([at(-900, 900)]) >= CLEAR);
    // A ship between the eye and her: not clear.
    assert.ok(clear([at(70, -70)]) < 1);
    // A ship beside her at her own distance from the eye, in the frame: not clear.
    assert.ok(clear([at(120, 120)]) < CLEAR);
    // A ship by the eye, though behind it: not clear at all.
    const ex = (eye.x - 10) * M_PER_KM;
    const ey = (eye.y - 20) * M_PER_KM;
    assert.equal(
      clear([at(ex + 0.6 * EYE_CLEAR_M, ey - 0.6 * EYE_CLEAR_M)]),
      0,
    );
    // A ship well out of the frame to the side: clear.
    assert.equal(clear([at(-900, -900)]), Number.POSITIVE_INFINITY);
  });
});

describe("where the card's eye stands (the owner's answer 3 of 28 November 2026)", () => {
  // A ship at the chart's origin's side heading north, the sun at 160°: lit
  // to starboard, her quarter nearer the sun 135°. Others by metres east and
  // north of her, each heading north.
  const at = (east: number, north: number): [number, number] => [
    10 + east / M_PER_KM,
    20 + north / M_PER_KM,
  ];
  const fleet = (others: [number, number][]) => ({
    xs: [10, ...others.map((o) => o[0])],
    ys: [20, ...others.map((o) => o[1])],
    headings: [0, ...others.map(() => 0)],
  });
  const stand = (others: [number, number][]): CardStand => {
    const { xs, ys, headings } = fleet(others);
    return cardStand(62, M_PER_KM, 0, 16 / 9, 0, xs, ys, headings, 160, {
      bearing: 0,
      depression: 0,
      rule: 3,
    });
  };
  /** Is her hull covered as the stand's eye sees her among the others? */
  const covered = (s: CardStand, others: [number, number][]) => {
    const { xs, ys, headings } = fleet(others);
    const eye = { x: 0, y: 0, z: 0 };
    const target = { x: 0, y: 0, z: 0 };
    cardView(10, 20, 0, 62, M_PER_KM, s.bearing, 0, eye, target, s.depression);
    return hullCovered(eye, target, M_PER_KM, 0, xs, ys, headings);
  };

  test("alone, or with a clear lit quarter: the three-quarter view, six degrees up", () => {
    assert.deepEqual(stand([]), { bearing: 135, depression: 6, rule: 0 });
    // A ship far beyond her leaves the quarter clear.
    assert.deepEqual(stand([at(-900, 900)]), {
      bearing: 135,
      depression: CARD_DEPRESSION,
      rule: 0,
    });
    // One by the eye off that quarter (and out of the other quarter's
    // frame): the other lit quarter.
    assert.deepEqual(stand([at(200, -200)]), {
      bearing: 45,
      depression: 6,
      rule: 0,
    });
  });

  test("a neighbour in the frame that does not cover her hull: still from her lit side", () => {
    // Abreast of her to starboard, some 150 m off, a little ahead and a
    // little astern: in the frame of either lit quarter and nearer the eye
    // than CLEAR allows, so no quarter is clear; but to the side of her.
    const others = [at(150, 130), at(150, -130)];
    const s = stand(others);
    assert.equal(s.rule, 1);
    assert.ok(s.bearing > 0 && s.bearing < 180, `lit side, not ${s.bearing}°`);
    assert.equal(covered(s, others), false);
    // A multiple of three degrees: her own-bearing drawings land on it.
    assert.equal(s.bearing % 3, 0);
    assert.ok(s.depression === 6 || s.depression === 10);
  });

  test("her hull is covered by a nearer vessel across it, not by one beyond her or to the side", () => {
    const eye = { x: 0, y: 0, z: 0 };
    const target = { x: 0, y: 0, z: 0 };
    cardView(10, 20, 0, 62, M_PER_KM, 135, 0, eye, target);
    const is = (others: [number, number][]) => {
      const { xs, ys, headings } = fleet(others);
      return hullCovered(eye, target, M_PER_KM, 0, xs, ys, headings);
    };
    assert.equal(is([]), false);
    // Between the eye and her.
    assert.equal(is([at(70, -70)]), true);
    // Beyond her, right behind her.
    assert.equal(is([at(-120, 120)]), false);
    // Nearer the eye than she is, well to the side.
    assert.equal(is([at(150, 100)]), false);
  });

  test("no view from her lit side with her hull uncovered: her shaded side", () => {
    // A wall of ships close along her starboard side, from ahead to astern.
    const others: [number, number][] = [];
    for (let north = -260; north <= 260; north += 65)
      others.push(at(95, north));
    const s = stand(others);
    assert.ok(s.rule >= 2, `rule ${s.rule}`);
    assert.ok(s.bearing > 180, `her shaded side, not ${s.bearing}°`);
  });
});

describe("the fly-to's time (the owner's answer 3 of 29 November 2026)", () => {
  test("0.9 s to a ship near, 1.4 to the farthest, never outside them", () => {
    assert.equal(FLY_S, 0.9);
    assert.equal(FLY_S_FAR, 1.4);
    // As near as her card's own view: no way at all; a ship in a
    // close-up; the nearest ship a pass lets one click, three times her
    // card's distance.
    assert.equal(flySeconds(200, 200), 0.9);
    assert.equal(flySeconds(110, 200), 0.9);
    assert.equal(FLY_NEAR, 3);
    assert.equal(flySeconds(600, 200), 0.9);
    assert.ok(flySeconds(700, 200) > 0.9);
    // The lee column's pass to the Victory, 3.3 km to her card's 0.2.
    assert.ok(Math.abs(flySeconds(3300, 3300 / FLY_FAR) - 1.4) < 1e-12);
    // From high over both fleets: 1.4 too.
    assert.ok(Math.abs(flySeconds(20000, 200) - 1.4) < 1e-12);
    for (let d = 10; d < 40000; d *= 1.07) {
      const s = flySeconds(d, 200);
      assert.ok(s >= 0.9 - 1e-12 && s <= 1.4 + 1e-12, `${s} s for ${d} m`);
    }
  });

  test("by how many times nearer, either way, and smoothly", () => {
    // The same ratio, the same time, whatever the unit and the way.
    assert.ok(Math.abs(flySeconds(1.6, 0.2) - flySeconds(1600, 200)) < 1e-12);
    assert.ok(Math.abs(flySeconds(1600, 200) - flySeconds(200, 1600)) < 1e-12);
    // Longer for a farther ship, by no step.
    let last = flySeconds(200, 200);
    let most = 0;
    for (let d = 201; d <= 4000; d += 1) {
      const s = flySeconds(d, 200);
      assert.ok(s >= last, `${s} after ${last} at ${d} m`);
      most = Math.max(most, s - last);
      last = s;
    }
    assert.ok(most < 1e-3, `a step of ${most} s for a metre`);
    // Between the ends, well within them: a ship 1.6 km off.
    const mid = flySeconds(1600, 200);
    assert.ok(mid > 1.1 && mid < 1.3, `${mid} s`);
  });
});
