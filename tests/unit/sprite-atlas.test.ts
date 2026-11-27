import assert from "node:assert/strict";
import path from "node:path";
import { describe, test } from "node:test";
import { build } from "esbuild";

/**
 * Scene 3's atlas of ships' drawings (`src/scenes/03-fleets/sprites/atlas.ts`)
 * on a recording stand-in for WebGL: its priming (the storage written once
 * with nothing, strip by strip) and its uploads never cross (review of 20
 * November 2026, finding 1.13): an upload into a cell the priming has not
 * yet passed is refused and writes nothing, and once a drawing is up no
 * later write of nothing covers it. `npm run test:unit`.
 */

const ROOT = path.resolve(import.meta.dirname, "..", "..");

interface Cell {
  id: number;
  size: number;
  layer: number;
  x: number;
  y: number;
}
interface Atlas {
  prime(budgetMs: number): boolean;
  readonly primedAll: boolean;
  written(cell: Cell): boolean;
  take(size: number): Cell | null;
  give(cell: Cell): void;
  upload(cell: Cell, pixels: ArrayBuffer, w: number, h: number): number;
  restore(): void;
  readonly ok: boolean;
  readonly used: number[];
  capacity(size: number): number;
  room(size: number): boolean;
  readonly texture: { sourceTexture: unknown };
}
interface Bundle {
  ATLAS: number;
  CELLS: readonly { px: number; w: number; h: number }[];
  OVER: number;
  WAIT: number;
  SpriteAtlas: new (renderer: unknown, layers: number) => Atlas;
  layerPlan(layers: number): number[];
}

const bundled = await build({
  stdin: {
    contents: `export { ATLAS, CELLS, OVER, WAIT, SpriteAtlas, layerPlan } from "./src/scenes/03-fleets/sprites/atlas";`,
    resolveDir: ROOT,
    loader: "ts",
  },
  bundle: true,
  write: false,
  format: "esm",
  platform: "node",
  target: "es2022",
  alias: { "@": path.join(ROOT, "src") },
  logLevel: "error",
});
const S = (await import(
  `data:text/javascript;base64,${Buffer.from(bundled.outputFiles[0].text).toString("base64")}`
)) as Bundle;

interface Write {
  x: number;
  y: number;
  layer: number;
  w: number;
  h: number;
  nothing: boolean;
}

/** A renderer whose context records every write into the array texture. */
function stand(refuseStorage = false): {
  renderer: unknown;
  writes: Write[];
  made: object[];
  /** How the pixels' reading was set: through three's state, and behind its back. */
  unpack: { state: [number, number | boolean][]; raw: number };
} {
  const made: object[] = [];
  const unpack: { state: [number, number | boolean][]; raw: number } = {
    state: [],
    raw: 0,
  };
  // The GL's error flag: read once, then clear.
  let error = 0;
  const writes: Write[] = [];
  const gl = {
    NO_ERROR: 0,
    getError: () => {
      const e = error;
      error = 0;
      return e;
    },
    createTexture: () => {
      const t = { n: made.length };
      made.push(t);
      return t;
    },
    deleteTexture: () => {},
    // (The storage is asked for with `texImage3D` and no pixels since
    // session 59: `sprites/atlas.ts`, the note at the top.)
    texImage3D: () => {
      // OUT_OF_MEMORY
      if (refuseStorage) error = 0x0505;
    },
    texParameteri: () => {},
    UNPACK_FLIP_Y_WEBGL: 0x9240,
    UNPACK_PREMULTIPLY_ALPHA_WEBGL: 0x9241,
    UNPACK_ALIGNMENT: 0x0cf5,
    pixelStorei: () => {
      unpack.raw++;
    },
    texSubImage3D: (
      _target: number,
      _level: number,
      x: number,
      y: number,
      layer: number,
      w: number,
      h: number,
      _depth: number,
      _format: number,
      _type: number,
      data: Uint8Array,
    ) => {
      writes.push({ x, y, layer, w, h, nothing: data.every((v) => v === 0) });
    },
  };
  const renderer = {
    getContext: () => gl,
    state: {
      bindTexture: () => {},
      pixelStorei: (name: number, value: number | boolean) => {
        unpack.state.push([name, value]);
      },
    },
  };
  return { renderer, writes, made, unpack };
}

const ink = (w: number, h: number): ArrayBuffer =>
  new Uint8Array(w * h * 4).fill(200).buffer;

const covers = (a: Write, b: Write): boolean =>
  a.layer === b.layer &&
  a.x < b.x + b.w &&
  b.x < a.x + a.w &&
  a.y < b.y + b.h &&
  b.y < a.y + a.h;

describe("scene 3: the atlas sets how pixels are read through three's state (review 1.4)", () => {
  test("priming and an upload: never behind three's back, and the three values each time", () => {
    const { renderer, writes, unpack } = stand();
    const atlas = new S.SpriteAtlas(renderer, 1);
    while (!atlas.prime(1000));
    const cell = atlas.take(0);
    assert.ok(cell);
    const before = unpack.state.length;
    assert.ok(atlas.upload(cell, ink(40, 30), 40, 30) >= 0);
    assert.equal(writes.at(-1)?.nothing, false);
    assert.equal(unpack.raw, 0, "no raw gl.pixelStorei");
    // Not flipped, not multiplied, rows aligned to four bytes.
    assert.deepEqual(unpack.state.slice(before), [
      [0x9240, false],
      [0x9241, false],
      [0x0cf5, 4],
    ]);
    assert.deepEqual(unpack.state.slice(0, 3), [
      [0x9240, false],
      [0x9241, false],
      [0x0cf5, 4],
    ]);
  });
});

describe("scene 3: the atlas's priming and its uploads never cross", () => {
  test("an upload into a cell not yet primed is refused and writes nothing", () => {
    const { renderer, writes } = stand();
    const atlas = new S.SpriteAtlas(renderer, 6);
    const cell = atlas.take(3);
    assert.ok(cell);
    assert.equal(atlas.written(cell), false);
    assert.equal(atlas.upload(cell, ink(100, 80), 100, 80), S.WAIT);
    assert.equal(writes.length, 0);
    // A drawing over its cell is refused as such, primed or not.
    const c = S.CELLS[3];
    assert.equal(atlas.upload(cell, ink(c.w + 1, 8), c.w + 1, 8), S.OVER);
  });

  test("primed in pieces, with uploads between: no drawing is ever wiped", () => {
    const { renderer, writes } = stand();
    const layers = 6;
    const atlas = new S.SpriteAtlas(renderer, layers);
    // A cell of each of three sizes (each in its size's own layers), the largest first.
    const cells = [3, 1, 0].map((size) => {
      const cell = atlas.take(size);
      assert.ok(cell);
      return cell;
    });
    const up = new Set<number>();
    let waits = 0;
    let rounds = 0;
    // One strip a round: the clock here steps a millisecond a reading, so
    // a budget of a millisecond and a half is one strip. Then every
    // drawing tries to go up.
    const clock = performance.now;
    let tick = 0;
    performance.now = () => tick++;
    try {
      while (!atlas.primedAll || up.size < cells.length) {
        assert.ok(rounds++ < 500, "the priming does not end");
        const before = writes.length;
        const all = atlas.primedAll;
        atlas.prime(1.5);
        assert.equal(writes.length - before, all ? 0 : 1);
        for (const cell of cells) {
          if (up.has(cell.id)) continue;
          const c = S.CELLS[cell.size];
          const at = writes.length;
          const ms = atlas.upload(cell, ink(c.w, c.h), c.w, c.h);
          if (ms === S.WAIT) {
            waits++;
            assert.equal(atlas.written(cell), false);
            assert.equal(writes.length, at, "a refused upload wrote");
          } else {
            assert.ok(ms >= 0);
            assert.equal(atlas.written(cell), true);
            up.add(cell.id);
          }
        }
      }
    } finally {
      performance.now = clock;
    }
    assert.ok(waits > 0, "no upload ever had to wait");
    const strips = writes.filter((w) => w.nothing);
    const drawings = writes.filter((w) => !w.nothing);
    assert.equal(drawings.length, cells.length);
    // Every strip once, the whole storage.
    assert.equal(strips.length, (S.ATLAS / 128) * layers);
    assert.equal(
      new Set(strips.map((w) => `${w.layer}:${w.y}`)).size,
      strips.length,
    );
    // After a drawing's write, no write of nothing covers it.
    for (const d of drawings) {
      const at = writes.indexOf(d);
      const wiped = writes
        .slice(at + 1)
        .filter((w) => w.nothing && covers(w, d));
      assert.equal(wiped.length, 0, "a drawing was wiped by the priming");
      // And before it, every row of it had been written with nothing.
      const under = writes
        .slice(0, at)
        .filter((w) => w.nothing && covers(w, d));
      const rows = new Set<number>();
      for (const w of under)
        for (
          let y = Math.max(w.y, d.y);
          y < Math.min(w.y + w.h, d.y + d.h);
          y++
        )
          rows.add(y);
      assert.equal(rows.size, d.h, "a drawing went up over unprimed rows");
    }
  });

  test("the storage refused: nothing written, nothing to wait for (review 1.1)", () => {
    const { renderer, writes } = stand(true);
    const atlas = new S.SpriteAtlas(renderer, 6);
    assert.equal(atlas.ok, false);
    assert.equal(atlas.texture.sourceTexture, null);
    // Its priming is over at once, so a page's loop on it ends.
    assert.equal(atlas.prime(4), true);
    assert.equal(atlas.primedAll, true);
    const cell = atlas.take(0);
    assert.ok(cell);
    assert.equal(atlas.upload(cell, ink(40, 30), 40, 30), S.WAIT);
    assert.equal(writes.length, 0);
  });

  test("a lost context restored: a new texture, every cell free, primed anew (review 1.1)", () => {
    const { renderer, writes, made } = stand();
    const atlas = new S.SpriteAtlas(renderer, 4);
    assert.equal(atlas.ok, true);
    assert.equal(atlas.texture.sourceTexture, made[0]);
    while (!atlas.prime(1000));
    const a = atlas.take(2);
    const b = atlas.take(2);
    assert.ok(a && b);
    assert.ok(atlas.upload(a, ink(50, 40), 50, 40) >= 0);
    assert.deepEqual(atlas.used, [0, 0, 2, 0]);
    const before = writes.length;

    atlas.restore();
    assert.equal(made.length, 2);
    assert.equal(atlas.ok, true);
    assert.equal(atlas.texture.sourceTexture, made[1]);
    assert.deepEqual(atlas.used, [0, 0, 0, 0]);
    assert.equal(atlas.primedAll, false);
    // The first cell of a size is the layer's first again, not yet written.
    const c = atlas.take(2);
    assert.ok(c);
    assert.deepEqual([c.layer, c.x, c.y], [a.layer, a.x, a.y]);
    assert.equal(atlas.upload(c, ink(50, 40), 50, 40), S.WAIT);
    assert.equal(writes.length, before);
    while (!atlas.prime(1000));
    assert.equal(writes.length - before, (S.ATLAS / 128) * 4);
    assert.ok(atlas.upload(c, ink(50, 40), 50, 40) >= 0);
  });
});

describe("scene 3: the atlas's layers belong to their sizes (review 1.2)", () => {
  test("the plan: one layer a size, the rest to the largest two in turn", () => {
    assert.deepEqual(S.layerPlan(6), [0, 1, 2, 2, 3, 3]);
    assert.deepEqual(S.layerPlan(4), [0, 1, 2, 3]);
    assert.deepEqual(S.layerPlan(5), [0, 1, 2, 3, 3]);
    assert.deepEqual(S.layerPlan(8), [0, 1, 2, 2, 2, 3, 3, 3]);
    // Fewer layers than sizes: the smallest sizes first.
    assert.deepEqual(S.layerPlan(1), [0]);
  });

  test("six layers hold 408, 96, 48 and 12 drawings, whatever was taken first", () => {
    const sizes = [0, 1, 2, 3];
    const a = new S.SpriteAtlas(stand().renderer, 6);
    assert.deepEqual(
      sizes.map((s) => a.capacity(s)),
      [408, 96, 48, 12],
    );
    // The smallest size takes all it has; no other size loses a cell by it.
    const small: Cell[] = [];
    for (let c = a.take(0); c; c = a.take(0)) small.push(c);
    assert.equal(small.length, 408);
    assert.equal(a.room(0), false);
    assert.deepEqual(
      sizes.map((s) => a.capacity(s)),
      [408, 96, 48, 12],
    );
    const large: Cell[] = [];
    for (let c = a.take(3); c; c = a.take(3)) large.push(c);
    assert.equal(large.length, 12);
    // The same cells in the same order when the sizes come the other way round.
    const b = new S.SpriteAtlas(stand().renderer, 6);
    const largeB: Cell[] = [];
    for (let c = b.take(3); c; c = b.take(3)) largeB.push(c);
    const smallB: Cell[] = [];
    for (let c = b.take(0); c; c = b.take(0)) smallB.push(c);
    const at = (c: Cell) => [c.size, c.layer, c.x, c.y];
    assert.deepEqual(largeB.map(at), large.map(at));
    assert.deepEqual(smallB.map(at), small.map(at));
    // A size's cells: its first layer's top left first, no two alike, none over the edge.
    assert.deepEqual(at(large[0]), [3, 4, 0, 0]);
    assert.deepEqual(at(large[6]), [3, 5, 0, 0]);
    const all = [...small, ...large];
    assert.equal(new Set(all.map((c) => at(c).join())).size, all.length);
    for (const c of all) {
      assert.ok(c.x + S.CELLS[c.size].w <= S.ATLAS);
      assert.ok(c.y + S.CELLS[c.size].h <= S.ATLAS);
    }
    // A cell given back is the next one taken.
    a.give(large[5]);
    assert.deepEqual(at(a.take(3) as Cell), at(large[5]));
  });
});
