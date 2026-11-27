import type { BufferAttribute } from "three";

/**
 * A buffer attribute's update range, kept from frame to frame: three's
 * `addUpdateRange` makes a new object a call, and scene 3's layers set
 * their ranges every frame (stage A's review, 4.1; the drawings' layer
 * keeps its own the same way, review 1.9 of 20 November).
 */
export interface KeptRange {
  start: number;
  count: number;
}

/** `n` kept ranges, one an attribute. */
export function keptRanges(n: number): KeptRange[] {
  return Array.from({ length: n }, () => ({ start: 0, count: 0 }));
}

/** The attribute's first `count` values sent this frame, through its kept range (no allocation). */
export function sendRange(
  attr: BufferAttribute,
  range: KeptRange,
  count: number,
): void {
  range.start = 0;
  range.count = count;
  attr.updateRanges.length = 0;
  attr.updateRanges.push(range);
  attr.needsUpdate = true;
}
