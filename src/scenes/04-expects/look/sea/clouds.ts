import { createRng, type Rng } from "@/lib/random";
import { RAD } from "@/scenes/03-fleets/look/math";

/**
 * The broken cloud of a misty, sunny noon (docs/history-notes.md, "Smoke,
 * fire and the sea at noon"), as scene 1 draws its clouds
 * (`01-dawn/layers/clouds.ts`): flat shapes with crisp edges, a nearly flat
 * base and a top of rounded heads. At noon they are fair-weather cumulus:
 * lit from above, their bases in shade. Each is three flat tones laid one
 * on another: the lit body, a half tone under the heads on the side away
 * from the sun (depth 2 only), and the shaded base.
 *
 * They are geometry, built once: upright shapes standing in the world at a
 * common height, far off, each facing the middle of the scene, so they are
 * low and small toward the horizon by perspective and they do not turn
 * with the camera.
 */

/** Which tone a vertex is painted in. */
export const CloudTone = { Lit: 0, Half: 1, Shade: 2 } as const;

export interface CloudField {
  /** World metres, about the scene's middle: three a vertex. */
  positions: Float32Array;
  /** Two a vertex: the tone, and how far the cloud stands toward the sun (−1 opposite it, 1 under it). */
  tones: Float32Array;
  index: Uint16Array;
}

interface Head {
  x: number;
  y: number;
  r: number;
}

/** A circle's upper arc at x, or −∞ outside it. */
function arc(h: Head, x: number, scaleY = 1): number {
  const d = x - h.x;
  if (Math.abs(d) >= h.r) return Number.NEGATIVE_INFINITY;
  return h.y + Math.sqrt(h.r * h.r - d * d) * scaleY;
}

interface Shape {
  xs: number[];
  base: number[];
  top: number[];
  half: number[];
  shade: number[];
}

/**
 * One cloud in its own plane: x across (0 to `width`), y up from its base,
 * metres. `sunSide` says where the sun stands along x (−1 to 1), `toSun`
 * how far the cloud stands toward the sun in the sky (−1 to 1): a cloud
 * under the sun shows more of its shaded side.
 */
function shape(
  rng: Rng,
  width: number,
  height: number,
  sunSide: number,
  toSun: number,
  columns: number,
): Shape {
  const heads: Head[] = [];
  const count = 4 + Math.floor(rng() * 4);
  const peak = 0.34 + rng() * 0.32;
  for (let i = 0; i < count; i++) {
    const t = 0.1 + (0.8 * (i + 0.15 + rng() * 0.7)) / count;
    const env =
      t < peak
        ? Math.sin((Math.PI / 2) * (t / peak))
        : Math.sin((Math.PI / 2) * ((1 - t) / (1 - peak)));
    const r = width * (0.09 + rng() * 0.09);
    const crown = height * env ** 0.8 * (0.62 + rng() * 0.38);
    heads.push({ x: t * width, y: Math.max(r * 0.15, crown - r), r });
  }
  // Small heads at both ends, so the shape closes round.
  for (const t of [0.045, 0.955]) {
    const r = width * (0.04 + rng() * 0.02);
    heads.push({ x: t * width, y: r * 0.35, r });
  }
  const wobble = rng() * 6.28;
  const xs: number[] = [];
  const base: number[] = [];
  const top: number[] = [];
  const half: number[] = [];
  const shade: number[] = [];
  // The shaded side grows as the cloud stands toward the sun.
  const shadeDepth = 0.2 + 0.24 * Math.max(0, toSun);
  const halfDepth = 0.5 + 0.2 * Math.max(0, toSun);
  for (let j = 0; j <= columns; j++) {
    const t = j / columns;
    const x = t * width;
    // The body under the heads: a low dome from end to end.
    const dome = Math.sqrt(Math.max(0, 1 - (2 * t - 1) ** 2));
    let yTop = height * 0.3 * dome;
    let yHalf = height * 0.3 * halfDepth * dome;
    let yShade = height * 0.3 * shadeDepth * 1.1 * dome;
    for (const h of heads) {
      yTop = Math.max(yTop, arc(h, x));
      // The tones' edges are billows too: the heads' own arcs, lower,
      // smaller and drawn to the side away from the sun.
      const away = -sunSide * h.r;
      yHalf = Math.max(
        yHalf,
        arc({ x: h.x + away * 0.3, y: h.y * halfDepth, r: h.r * 0.92 }, x, 0.8),
      );
      yShade = Math.max(
        yShade,
        arc(
          { x: h.x + away * 0.45, y: h.y * shadeDepth * 0.6, r: h.r * 0.8 },
          x,
          0.5,
        ),
      );
    }
    const yBase = Math.min(
      yTop,
      height * 0.012 * Math.sin(t * 9 + wobble) * dome,
    );
    yHalf = Math.max(yBase, Math.min(yHalf, yTop - height * 0.07));
    yShade = Math.max(yBase, Math.min(yShade, yHalf - height * 0.04));
    xs.push(x);
    base.push(yBase);
    top.push(Math.max(yTop, yBase));
    half.push(yHalf);
    shade.push(yShade);
  }
  return { xs, base, top, half, shade };
}

export interface CloudsOptions {
  seed: number;
  count: number;
  /** The sun's azimuth, degrees from north. */
  sunAzimuth: number;
}

/** The whole field as one mesh's buffers. */
export function buildClouds(o: CloudsOptions): CloudField {
  const rng = createRng(o.seed);
  const positions: number[] = [];
  const tones: number[] = [];
  const index: number[] = [];
  const sun = o.sunAzimuth * RAD;
  for (let i = 0; i < o.count; i++) {
    const az = ((i + 0.15 + rng() * 0.7) / o.count) * 2 * Math.PI;
    // Most stand far off, low over the horizon; a few nearer and higher.
    const near = rng() < 0.22;
    const dist = near ? 6500 + rng() * 3000 : 10000 + rng() ** 0.7 * 19000;
    const alt = 950 + rng() * 420;
    const width = (near ? 1500 : 1900) + rng() * 2300;
    const height = width * (0.26 + rng() * 0.2);
    // Looking along the bearing: ahead and to the right.
    const fx = Math.sin(az);
    const fz = -Math.cos(az);
    const rx = Math.cos(az);
    const rz = Math.sin(az);
    const sunSide = rx * Math.sin(sun) + rz * -Math.cos(sun);
    const toSun = fx * Math.sin(sun) + fz * -Math.cos(sun);
    const columns = Math.round(36 + (width / dist) * 180);
    const s = shape(rng, width, height, sunSide, toSun, columns);
    const layers: [readonly number[], number][] = [
      [s.top, CloudTone.Lit],
      [s.half, CloudTone.Half],
      [s.shade, CloudTone.Shade],
    ];
    for (const [edge, tone] of layers) {
      const first = positions.length / 3;
      for (let j = 0; j <= columns; j++) {
        const x = s.xs[j] - width / 2;
        for (const y of [s.base[j], edge[j]]) {
          positions.push(fx * dist + rx * x, alt + y, fz * dist + rz * x);
          tones.push(tone, toSun);
        }
      }
      for (let j = 0; j < columns; j++) {
        const a = first + j * 2;
        index.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
      }
    }
  }
  return {
    positions: new Float32Array(positions),
    tones: new Float32Array(tones),
    index: new Uint16Array(index),
  };
}
