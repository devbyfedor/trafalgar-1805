import { RAD } from "@/scenes/03-fleets/look/math";

/**
 * The sea's movement at noon, 21 October 1805 (docs/history-notes.md,
 * "Smoke, fire and the sea at noon"): a long, heavy swell from about WSW
 * (240° true: it runs toward about 060°), the sea smooth between the
 * swells, light airs dying. Its height and period were never recorded: the
 * project's licence, scene 1's and scene 3's family, long and slow. Here: a
 * swell of about a metre from trough to crest over 126 to 189 m, 9 to 11 s
 * (the lengths and periods of deep water agree: L = 1.56 T²).
 *
 * Three systems, each a few sines, the first of each its chief:
 * - the swell: it moves the surface itself (and the ships on it);
 * - the undulation: the swell's lesser, shorter backs between its crests,
 *   drawn only (centimetres high);
 * - the ruffle: the light air's wavelets on the near water, drawn only.
 *
 * One list serves the processor (`swellHeight`) and the shaders
 * (`systemGlsl`), so the ship rides the very water that is drawn.
 */
export interface Wave {
  /** The true bearing it runs toward, degrees. */
  toward: number;
  /** Crest to crest, m. */
  length: number;
  /** Seconds a crest takes to follow the one before. */
  period: number;
  /** Half its height, m. */
  amp: number;
  /** Radians. */
  phase: number;
}

export const SWELL: readonly Wave[] = [
  { toward: 60, length: 156, period: 10, amp: 0.36, phase: 0.6 },
  { toward: 53, length: 126, period: 9, amp: 0.12, phase: 2.1 },
  { toward: 69, length: 189, period: 11, amp: 0.11, phase: 4.4 },
];

export const UNDULATION: readonly Wave[] = [
  { toward: 63, length: 58, period: 6.1, amp: 0.05, phase: 1.3 },
  { toward: 55, length: 41, period: 5.1, amp: 0.03, phase: 3.9 },
  { toward: 72, length: 33, period: 4.6, amp: 0.022, phase: 5.2 },
];

export const RUFFLE: readonly Wave[] = [
  { toward: 102, length: 15, period: 3.1, amp: 0.012, phase: 0.2 },
  { toward: 111, length: 10.5, period: 2.6, amp: 0.008, phase: 2.7 },
  { toward: 94, length: 7.3, period: 2.2, amp: 0.006, phase: 4.9 },
];

interface Packed {
  kx: number;
  kz: number;
  omega: number;
  phase: number;
  amp: number;
}

/** A wave as the numbers its sine takes: the phase is kx·x + kz·z − omega·t + phase. */
function pack(w: Wave): Packed {
  const k = (2 * Math.PI) / w.length;
  const b = w.toward * RAD;
  return {
    kx: k * Math.sin(b),
    kz: -k * Math.cos(b),
    omega: (2 * Math.PI) / w.period,
    phase: w.phase,
    amp: w.amp,
  };
}

const PACKED_SWELL = SWELL.map(pack);

/** The swell's height at a world point (x east, z south) at a time, m. */
export function swellHeight(x: number, z: number, time: number): number {
  let h = 0;
  for (const w of PACKED_SWELL) {
    h += w.amp * Math.sin(w.kx * x + w.kz * z - w.omega * time + w.phase);
  }
  return h;
}

export interface SystemMean {
  /** The direction its chief wave runs, a unit vector on (x, z). */
  dx: number;
  dz: number;
  /** Its amplitudes' sum, m, and its steepest slope (the sum of amp × k). */
  amp: number;
  slope: number;
  /** Its chief wave's number, rad/m. */
  k: number;
}

/** What a system's drawing needs to know of it as a whole. */
export function systemMean(waves: readonly Wave[]): SystemMean {
  let amp = 0;
  let slope = 0;
  for (const w of waves) {
    amp += w.amp;
    slope += (w.amp * 2 * Math.PI) / w.length;
  }
  const chief = pack(waves[0]);
  const k = Math.hypot(chief.kx, chief.kz);
  return { dx: chief.kx / k, dz: chief.kz / k, amp, slope, k };
}

/** A number as GLSL writes a float. */
export const glslFloat = (n: number): string => {
  const s = n.toFixed(7);
  return n < 0 ? `(${s})` : s;
};

/**
 * A system as a GLSL function `void name(vec2 p, float t, out float h, out
 * vec2 grad, out float crest)`: at a world point, its height, its slope on
 * (x, z), and its crests' phase: a crest lies where `crest` is a quarter
 * turn past a whole one (π/2 + 2πn). The crests' phase is the chief wave's,
 * drawn aside by the lesser waves as they truly draw a crest aside (to the
 * first order: by their slope against the chief's), a little less than in
 * full, so a crest is always one long line that bends and never a ring.
 */
export function systemGlsl(name: string, waves: readonly Wave[]): string {
  const f = glslFloat;
  const packed = waves.map(pack);
  const chiefSlope = packed[0].amp * Math.hypot(packed[0].kx, packed[0].kz);
  const lines = packed.map((p, i) => {
    const pull =
      i === 0
        ? 0
        : 0.7 * Math.min(0.45, (p.amp * Math.hypot(p.kx, p.kz)) / chiefSlope);
    const crest =
      i === 0 ? "  crest = th;" : `  crest -= ${f(pull)} * cos(th);`;
    return `  th = p.x * ${f(p.kx)} + p.y * ${f(p.kz)} - t * ${f(p.omega)} + ${f(p.phase)};
  h += ${f(p.amp)} * sin(th);
  grad += ${f(p.amp)} * cos(th) * vec2(${f(p.kx)}, ${f(p.kz)});
${crest}`;
  });
  return `void ${name}(vec2 p, float t, out float h, out vec2 grad, out float crest) {
  float th;
  h = 0.0;
  grad = vec2(0.0);
${lines.join("\n")}
}`;
}
