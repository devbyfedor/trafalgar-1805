import { clamp, dot, type V3 } from "./math";

/**
 * The light on the ships, in linear light, as Boulogne's craft are lit
 * (`components/ship/craft/light.ts`), but from a real sun vector: a part's
 * colour is its pigment × (the sun on it, the sky over it, the sea under
 * it) × exposure, then a soft shoulder. Then the print: a hand-coloured
 * engraving is watercolour over paper, so nothing is lighter than the
 * paper itself; every colour is laid on the chart's paper (multiplied by
 * it), which also keeps the ships in the chart's warm key.
 *
 * Two moments for A2 (docs/history-notes.md, "Weather and light through
 * the morning", the sun table): the dawn of the scene's first hour, the
 * sun held 4.1° up at 102.5° (scene 2's last frame), and the forenoon of
 * the review, about 11.00, 41.1° up at 160.3°. Against the sun is not a
 * third light: it is the dawn seen toward the sun.
 */

export type RGB = [number, number, number];

const toLin = (c: number): number =>
  c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
const toSrgb = (c: number): number =>
  c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055;

const cache = new Map<string, RGB>();

/** A hex colour in linear light. */
export function lin(hex: string): RGB {
  const hit = cache.get(hex);
  if (hit) return hit;
  const n = Number.parseInt(hex.slice(1), 16);
  const v: RGB = [
    toLin(((n >> 16) & 255) / 255),
    toLin(((n >> 8) & 255) / 255),
    toLin((n & 255) / 255),
  ];
  cache.set(hex, v);
  return v;
}

/** Linear light to a CSS colour, with an optional alpha. */
export function css(c: RGB, alpha = 1): string {
  const f = (v: number) => Math.round(clamp(toSrgb(clamp(v))) * 255);
  return alpha >= 1
    ? `rgb(${f(c[0])},${f(c[1])},${f(c[2])})`
    : `rgba(${f(c[0])},${f(c[1])},${f(c[2])},${alpha.toFixed(3)})`;
}

export const mixRgb = (a: RGB, b: RGB, t: number): RGB => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
];
export const mulRgb = (a: RGB, b: RGB): RGB => [
  a[0] * b[0],
  a[1] * b[1],
  a[2] * b[2],
];
export const scaleRgb = (a: RGB, k: number): RGB => [
  a[0] * k,
  a[1] * k,
  a[2] * k,
];
export const lumOf = (c: RGB): number =>
  0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];

export type LightId = "dawn" | "forenoon";

export interface Light {
  id: LightId;
  /** The sun: azimuth (degrees from north, clockwise) and altitude. */
  sunAzimuth: number;
  sunElevation: number;
  /** Colours of the sun, the sky (from above) and the sea (from below). */
  sun: string;
  sky: string;
  sea: string;
  /**
   * Strengths of the sun, the sky, the sea and an even fill. The fill is the
   * print's, not the weather's: a hand-coloured plate keeps its shade light
   * (the paper under a thin wash) and models the form with the graver.
   */
  strength: { sun: number; sky: number; sea: number; fill: number };
  exposure: number;
  /** The chart's paper (the print's ground) and its inks. */
  paper: string;
  ink: string;
  hatch: string;
  /** How far the print's colour is held toward the paper in the light. */
  wash: number;
  /** The hour's warmth on canvas that faces the sun: a colour and its share. */
  glow: { colour: string; share: number };
}

/**
 * The chart's dawn state (`components/chart/light/states.ts`, "dawn"):
 * paper `#e3d6bb`, inks `#2a221c` and `#5b4a38`, the sun `#ffe2b8` and the
 * shade `#8d96a6`; the sun's colour here a little warmer, as it is 4° up.
 */
export const DAWN: Light = {
  id: "dawn",
  sunAzimuth: 102.5,
  sunElevation: 4.1,
  sun: "#ffe8cc",
  sky: "#c9d1e0",
  sea: "#7d8c94",
  strength: { sun: 1.3, sky: 0.95, sea: 0.25, fill: 0.62 },
  exposure: 0.6,
  paper: "#e3d6bb",
  ink: "#2a221c",
  hatch: "#5b4a38",
  wash: 0.6,
  // Scene 1's warm light on the canvas at dawn (`warmLight`).
  glow: { colour: "#f4c27c", share: 0.3 },
};

/**
 * About 11.00: the sun 41° up, broken cloud and a hazy horizon (the
 * history's "Sky"): a white, slightly warm sun and a pale sky. The chart's
 * campaign paper and inks.
 */
export const FORENOON: Light = {
  id: "forenoon",
  sunAzimuth: 160.3,
  sunElevation: 41.1,
  sun: "#fff6ea",
  sky: "#d0d8e4",
  sea: "#7f8f97",
  strength: { sun: 1.3, sky: 0.95, sea: 0.25, fill: 0.6 },
  exposure: 0.58,
  paper: "#e6dbc3",
  ink: "#2a221c",
  hatch: "#5b4a38",
  wash: 0.55,
  glow: { colour: "#f6e2b8", share: 0.08 },
};

export const LIGHTS: Record<LightId, Light> = {
  dawn: DAWN,
  forenoon: FORENOON,
};

/** The light's working values, computed once per drawing. */
export interface Lit {
  light: Light;
  /** Toward the sun, in ship space. */
  sunDir: V3;
  sun: RGB;
  sky: RGB;
  sea: RGB;
  paper: RGB;
  /** The inks, as CSS colours. */
  ink: string;
  hatch: string;
}

export function litFor(light: Light, sunDir: V3): Lit {
  return {
    light,
    sunDir,
    sun: lin(light.sun),
    sky: lin(light.sky),
    sea: lin(light.sea),
    paper: lin(light.paper),
    ink: light.ink,
    hatch: light.hatch,
  };
}

/**
 * The light falling on a surface whose normal `n` (unit, ship space) faces
 * the eye, before its pigment: direct sun, the sky's dome, the sea's
 * bounce. `sunShare` scales the direct sun (a cast shadow, a backlit cloth).
 */
export function irradiance(L: Lit, n: V3, sunShare = 1): RGB {
  const s = L.light.strength;
  const direct = Math.max(0, dot(n, L.sunDir)) * s.sun * sunShare;
  const up = n[1];
  const sky = (0.55 + 0.45 * up) * s.sky;
  const sea = Math.max(0, -up * 0.8 + 0.2) * s.sea;
  return [
    L.sun[0] * direct + L.sky[0] * sky + L.sea[0] * sea + s.fill,
    L.sun[1] * direct + L.sky[1] * sky + L.sea[1] * sea + s.fill,
    L.sun[2] * direct + L.sky[2] * sky + L.sea[2] * sea + s.fill,
  ];
}

const shoulder = (v: number): number =>
  v <= 0.8 ? v : 0.8 + 0.2 * Math.tanh((v - 0.8) / 0.2);

/**
 * A pigment under a light, as printed: watercolour on the chart's paper.
 * The paper's warmth shows through a thin, light wash and hardly at all
 * through a dense dark one (`wash` is its share in the lightest tones).
 */
export function printed(L: Lit, pigment: RGB, light: RGB): RGB {
  const e = L.light.exposure;
  const raw: RGB = [
    shoulder(pigment[0] * light[0] * e),
    shoulder(pigment[1] * light[1] * e),
    shoulder(pigment[2] * light[2] * e),
  ];
  const t = L.light.wash * Math.sqrt(clamp(lumOf(raw) / 0.6));
  return [
    raw[0] * (1 - t * (1 - L.paper[0])),
    raw[1] * (1 - t * (1 - L.paper[1])),
    raw[2] * (1 - t * (1 - L.paper[2])),
  ];
}

/**
 * The print's fill withdrawn from a face turned away from the sun, by how
 * far it turns, so the shaded side of a hull or a sail reads in shade
 * against the light (the history's dark allied line at dawn, the British
 * after faces).
 */
function shaded(L: Lit, n: V3, base: RGB): RGB {
  const facing = dot(n, L.sunDir);
  if (facing >= 0) return base;
  const less = L.light.strength.fill * 0.5 * Math.min(1, -facing * 2.2);
  return [base[0] - less, base[1] - less, base[2] - less];
}

/** A pigment on a surface facing `n`, printed. */
export function tone(L: Lit, pigment: string, n: V3, sunShare = 1): RGB {
  return printed(L, lin(pigment), shaded(L, n, irradiance(L, n, sunShare)));
}

/**
 * Canvas seen from the side away from the sun glows with the light coming
 * through it (`through` the share transmitted); seen from the sun's side it
 * is lit as any surface. `n` faces the eye.
 */
export function canvasTone(
  L: Lit,
  pigment: string,
  n: V3,
  through = 0.32,
): RGB {
  const facing = dot(n, L.sunDir);
  const base = shaded(L, n, irradiance(L, n));
  if (facing < 0) {
    // The sun coming through the cloth, warm.
    const t = -facing * L.light.strength.sun * through;
    base[0] += L.sun[0] * t;
    base[1] += L.sun[1] * t * 0.9;
    base[2] += L.sun[2] * t * 0.72;
  }
  const out = printed(L, lin(pigment), base);
  if (facing <= 0) return out;
  // The hour's warmth on the sunlit canvas.
  const w = lin(L.light.glow.colour);
  const m = Math.max(w[0], w[1], w[2]);
  const k = L.light.glow.share * facing ** 0.7;
  return [
    out[0] * (1 - k + (k * w[0]) / m),
    out[1] * (1 - k + (k * w[1]) / m),
    out[2] * (1 - k + (k * w[2]) / m),
  ];
}
