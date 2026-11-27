import assert from "node:assert/strict";
import { describe, test } from "node:test";
import {
  JOB_LIMIT_MS,
  MAX_RESTARTS,
  type MakePainter,
  type PaintAsk,
  PainterPool,
} from "../../src/scenes/03-fleets/sprites/pool.ts";
import type {
  PaintReply,
  PaintRequest,
} from "../../src/scenes/03-fleets/sprites/protocol.ts";

/**
 * Scene 3's painters' pool (`src/scenes/03-fleets/sprites/pool.ts`) on
 * stand-ins for the workers and a clock of its own (review of 20 November
 * 2026, finding 1.8): a painter that fails or does not answer is stopped
 * and made again, a few times; the drawing it held is drawn by another or
 * by the new one; a drawing that fails twice is answered as failed and not
 * drawn round and round; with every painter lost the pool says so.
 * `npm run test:unit`.
 */

interface Fake {
  index: number;
  posts: PaintRequest[];
  stopped: boolean;
  reply: (r: PaintReply) => void;
  error: () => void;
}

function stand(count: number, breakAfter = Number.POSITIVE_INFINITY) {
  const fakes: Fake[] = [];
  let time = 0;
  let madeCount = 0;
  const make: MakePainter = (index, reply, error) => {
    if (++madeCount > breakAfter) throw new Error("no worker to be had");
    const fake: Fake = { index, posts: [], stopped: false, reply, error };
    fakes.push(fake);
    return {
      post: (r) => fake.posts.push(r),
      stop: () => {
        fake.stopped = true;
      },
    };
  };
  const pool = new PainterPool(count, make, () => time);
  return {
    pool,
    fakes,
    advance: (ms: number) => {
      time += ms;
    },
    /** The painter now in place `index` (the last made there). */
    at: (index: number) => fakes.filter((f) => f.index === index).at(-1),
  };
}

const ask = (ship: string): PaintAsk => ({
  ship,
  state: "dawn",
  heading: 0,
  bearing: 0,
  depression: 3,
  truckPx: 96,
  colour: 1,
});

const drawn = (job: number): PaintReply => ({
  job,
  ok: true,
  pixels: new ArrayBuffer(4),
  w: 1,
  h: 1,
  ox: 0,
  oy: 0,
  k: 1,
  ms: 10,
});

describe("scene 3: a painter that fails is made again (review 1.8)", () => {
  test("a drawing is given, answered and waits for the page", () => {
    const s = stand(2);
    assert.equal(s.pool.available, true);
    s.pool.ask(1, ask("victory"), 0, 1);
    s.pool.pump();
    assert.equal(s.fakes[0].posts.length, 1);
    assert.equal(s.pool.inFlight, 1);
    s.fakes[0].reply(drawn(s.fakes[0].posts[0].job));
    assert.equal(s.pool.inFlight, 0);
    assert.deepEqual(
      s.pool.done.map((d) => [d.key, d.reply.ok]),
      [[1, true]],
    );
    assert.equal(s.pool.stats.drawn, 1);
    assert.equal(s.pool.stats.failed, 0);
  });

  test("a painter's error: it is stopped and made again, its drawing drawn after all", () => {
    const s = stand(1);
    s.pool.ask(7, ask("victory"), 0, 1);
    s.pool.pump();
    const first = s.fakes[0];
    assert.equal(first.posts.length, 1);
    first.error();
    assert.equal(first.stopped, true);
    assert.equal(s.fakes.length, 2, "a new painter in its place");
    assert.equal(s.pool.stats.restarts, 1);
    assert.equal(s.pool.available, true);
    // The drawing went back in the queue and was given to the new painter.
    const second = s.fakes[1];
    assert.equal(second.posts.length, 1);
    assert.equal(second.posts[0].ship, "victory");
    assert.equal(s.pool.touch(7, 0, 2), true, "still being drawn");
    second.reply(drawn(second.posts[0].job));
    assert.deepEqual(
      s.pool.done.map((d) => [d.key, d.reply.ok]),
      [[7, true]],
    );
    // What the old painter says after it was stopped is not heard.
    first.reply(drawn(first.posts[0].job));
    assert.equal(s.pool.done.length, 1);
    assert.equal(s.pool.stats.drawn, 1);
  });

  test("a painter that does not answer runs out of time; another draws its key meanwhile", () => {
    const s = stand(2);
    s.pool.ask(1, ask("victory"), 0, 1);
    s.pool.ask(2, ask("temeraire"), 1, 1);
    s.pool.pump();
    const [a, b] = s.fakes;
    assert.equal(a.posts[0].ship, "victory");
    assert.equal(b.posts[0].ship, "temeraire");
    b.reply(drawn(b.posts[0].job));
    s.advance(JOB_LIMIT_MS - 1);
    s.pool.pump();
    assert.equal(s.pool.stats.timeouts, 0, "not yet");
    assert.equal(a.stopped, false);
    s.advance(2);
    s.pool.pump();
    assert.equal(s.pool.stats.timeouts, 1);
    assert.equal(a.stopped, true);
    // The key was not left with the dead painter: one of the two has it.
    const posts = s.fakes.flatMap((f) => (f.stopped ? [] : f.posts));
    const again = posts.filter((r) => r.ship === "victory");
    assert.equal(again.length, 1, "asked of a living painter, once");
    const holder = s.fakes.find(
      (f) => !f.stopped && f.posts.includes(again[0]),
    );
    holder?.reply(drawn(again[0].job));
    assert.deepEqual(s.pool.done.map((d) => d.key).sort(), [1, 2]);
  });

  test("a drawing that fails twice is answered as failed, and not asked of a painter again", () => {
    const s = stand(1);
    s.pool.ask(9, ask("victory"), 0, 1);
    s.pool.pump();
    s.at(0)?.error();
    assert.equal(s.at(0)?.posts.length, 1, "given once more");
    s.at(0)?.error();
    assert.equal(s.pool.inFlight, 0);
    assert.equal(s.pool.queued, 0);
    assert.deepEqual(
      s.pool.done.map((d) => [d.key, d.reply.ok]),
      [[9, false]],
    );
    // The page has not heard of it yet: it may not ask again.
    assert.equal(s.pool.touch(9, 0, 3), true);
    assert.equal(
      s.at(0)?.posts.length,
      0,
      "the newest painter was not given it",
    );
  });

  test("a painter is made again only so many times; with none left the pool is not available", () => {
    const s = stand(1);
    for (let k = 0; k <= MAX_RESTARTS; k++) {
      assert.equal(s.pool.available, true);
      s.at(0)?.error();
    }
    assert.equal(s.fakes.length, MAX_RESTARTS + 1);
    assert.equal(s.pool.stats.restarts, MAX_RESTARTS);
    assert.equal(s.pool.available, false);
    // What is asked now is not handed to anyone, and nothing throws.
    s.pool.ask(3, ask("victory"), 0, 1);
    s.pool.pump();
    assert.equal(s.pool.inFlight, 0);
    assert.equal(s.pool.queued, 1);
  });

  test("a worker that cannot be made leaves the others to draw", () => {
    const s = stand(2, 1);
    assert.equal(s.fakes.length, 1);
    assert.equal(s.pool.available, true);
    s.pool.ask(1, ask("victory"), 0, 1);
    s.pool.pump();
    assert.equal(s.fakes[0].posts.length, 1);
  });

  test("what the plan stops asking for is dropped from the queue, and the page told (review 1.7)", () => {
    const s = stand(1);
    s.pool.ask(1, ask("victory"), 0, 1);
    s.pool.pump();
    // Two more wait behind the one being drawn; one is asked for again later.
    s.pool.ask(2, ask("temeraire"), 1, 1);
    s.pool.ask(3, ask("neptune-gb"), 2, 1);
    assert.equal(s.pool.touch(3, 2, 15), true);
    const dropped: number[] = [];
    s.pool.prune(20, 20, (key) => dropped.push(key));
    assert.equal(dropped.length, 0, "none is old enough yet");
    s.pool.prune(22, 20, (key) => dropped.push(key));
    assert.equal(dropped.join(), "2", "the one not asked for since frame 1");
    assert.equal(s.pool.queued, 1);
    assert.equal(s.pool.has(1), true, "the one being drawn is not dropped");
    // Without a listener it still drops.
    s.pool.prune(60, 20);
    assert.equal(s.pool.queued, 0);
  });

  test("cancel forgets what is in flight: its answer is dropped, and a failure does not ask again", () => {
    const s = stand(1);
    s.pool.ask(4, ask("victory"), 0, 1);
    s.pool.pump();
    s.pool.cancel();
    s.at(0)?.error();
    assert.equal(s.pool.queued, 0);
    assert.equal(s.pool.done.length, 0);
    assert.equal(s.at(0)?.posts.length, 0);
  });
});
