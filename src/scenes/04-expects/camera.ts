import { Vector3 } from "three";
import { CameraRig } from "@/components/chart/camera/rig";
import { worldX, worldY } from "@/components/chart/geo/mercator";
import { monotoneCurve } from "@/lib/curve";
import { fleetsFlight } from "@/scenes/03-fleets/camera";
import { Movements } from "@/scenes/03-fleets/movements";
import { FLEETS_STORY } from "../handoff";
import { EXPECTS_LENGTH, expectsClock, JOIN, PASS_SCREENS } from "./beats";
import { LAST_MINUTE, victoryAt, victoryPlaceAt } from "./look/chrono";
import { PASS_EYE } from "./look/fire/broadside";
import { FRAMES } from "./look/frames";
import { bearingDir, bearingOf } from "./look/space";
import type { StageView } from "./stage";

/**
 * Scene 4's camera (docs/decisions.md, "Scene 4, stage A: A3 part 1", "The
 * camera's path"): keys by the scroll's screen, each a place of the eye
 * about the Victory (its bearing from her bow, its distance from her
 * middle and its height), the way it looks (a bearing from her head and a
 * pitch), the frame's height as an angle and where its level lies; each
 * channel a monotone curve through the keys (two equal keys hold it), the
 * distance and the height in their logarithms. Because the keys are about
 * her, the camera keeps with her as she sails and turns (her bear-up at
 * 12.30, her last swing at 12.53).
 *
 * The first key is the chart's own last view (scene 3's, `chartView`),
 * laid in this scene's world: the painting comes in over the chart from
 * exactly where the chart's camera stands.
 *
 * Beat 7 (session 98) is laid another way: after the end frame's hold
 * (`PASS_SCREENS.from`) the eye's place and the place it looks at are
 * curves on the water of 12.55 (east and north of her middle then), not
 * about her: she sails on under the Bucentaure's stern while the eye
 * stands off her bow, then glides across her bows to leeward
 * (`look/fire/broadside.ts`, `PASS_EYE`). The first key of those curves
 * is the end frame itself, and both ways of laying it are at rest there,
 * so the camera goes from the one to the other without a step.
 */

/** The widest frame the keys are laid for (16:9); a wider window adds its width on the right. */
const WIDE_FROM = 16 / 9;
/** Screens over which that comes in after the join's painting is whole. */
const WIDE_IN = 1.2;

/** A key: the screen, and the eye about her. */
interface Key {
  s: number;
  /** The eye's bearing from her bow, degrees (+ to starboard; the way round is the way the numbers run). */
  b: number;
  /** Its distance from her middle, and its height over the sea, m. */
  d: number;
  h: number;
  /** The line of sight's bearing from her head, degrees, and its pitch. */
  look: number;
  pitch: number;
  vfov: number;
  /** Where the eye's level lies in the frame (0 the top). */
  hz: number;
}

/** A frame of A2's samples as a key (`look/frames.ts`), its eye low or high. */
function frameKey(
  s: number,
  id: keyof typeof FRAMES,
  eye: "low" | "high",
  o: Partial<Omit<Key, "s">> = {},
): Key {
  const f = FRAMES[id];
  return {
    s,
    b: f.bearing,
    d: f.distance,
    h: f.eye[eye],
    look: f.bearing + 180 + f.lookRight,
    pitch: 0,
    vfov: f.vfov,
    hz: f.horizon[eye],
    ...o,
  };
}

/** Real metres a world km of the chart at the fleets' latitude (scene 3's `M_PER_KM`). */
const M_PER_KM = 1000 * Math.cos((36.15 * Math.PI) / 180);

/**
 * Scene 3's last view, the chart's camera at the end of its flight
 * (`03-fleets/camera.ts`, its last key, which the rig holds at p 1), laid
 * in this scene's world (metres; the Victory's middle at 11.40 at the
 * origin; x east, y up, z south): the eye, the bearing it looks along, its
 * pitch and the lens. The chart's world is Mercator's, in world km, its
 * height in the same units: a world km here is M_PER_KM real metres every
 * way, so the view is the chart's to scale.
 */
export function chartView(): StageView {
  const moves = new Movements();
  const keys = fleetsFlight(moves);
  const rig = new CameraRig(keys);
  const eye = new Vector3();
  const target = new Vector3();
  const fov = rig.evaluate(FLEETS_STORY / FLEETS_STORY, eye, target);
  const places = moves.places();
  moves.at(11 + 40 / 60, places);
  const i = moves.ids.indexOf("victory");
  const vx = worldX(places.lon[i]);
  const vy = worldY(places.lat[i]);
  const at = (p: Vector3): [number, number, number] => [
    (p.x - vx) * M_PER_KM,
    p.z * M_PER_KM,
    -(p.y - vy) * M_PER_KM,
  ];
  const e = at(eye);
  const t = at(target);
  const level = Math.hypot(t[0] - e[0], t[2] - e[2]);
  return {
    eye: e,
    look: bearingOf(e, t),
    pitch: (Math.atan2(t[1] - e[1], level) * 180) / Math.PI,
    vfov: fov,
    horizon: 0.5,
  };
}

/** The chart's view as a key about her at 11.40. */
function chartKey(s: number, v: StageView): Key {
  const heading = victoryAt(0).heading;
  const b = bearingOf([0, 0, 0], v.eye) - heading;
  return {
    s,
    b: ((b % 360) + 360) % 360,
    d: Math.hypot(v.eye[0], v.eye[2]),
    h: v.eye[1],
    look: v.look - heading,
    pitch: v.pitch,
    vfov: v.vfov,
    hz: 0.5,
  };
}

/**
 * Beat 1's move in on her (session 99, the owner's order of 7 December
 * 2026): from `from`, the eye come down and her first hoists on their way
 * up, to `to`, the beat's last key before beat 2's way round her bow, the
 * eye comes in along its own line to her middle (her bearing, the line of
 * sight, the height and the lens held), her distance falling from `far` to
 * `near` m at an even pace in its logarithm: she grows half as large again
 * (`far` / `near`), by some seven hundredths a screen. Keys on that line at
 * `at`: the curve runs on it from the second to the last but one (a key
 * whose secants either side are equal is passed at their slope); after the
 * first it slows from the way down's pace onto it, and after the last but
 * one it comes to rest at the last, where beat 2's way begins. Her flags
 * stand whole under the frame's top at `near` (the hold's frame before,
 * 108 to 120 m).
 */
export const PUSH_IN = {
  from: 3.8,
  to: 9.55,
  far: 165,
  near: 110,
  at: [3.8, 4.3, 6.0, 7.7, 9.3, 9.55],
} as const;

/** Her distance on the move in at a screen, m. */
export function pushInDistance(s: number): number {
  const u = (s - PUSH_IN.from) / (PUSH_IN.to - PUSH_IN.from);
  return PUSH_IN.far * (PUSH_IN.near / PUSH_IN.far) ** u;
}

/**
 * The keys after the chart's (A3 part 1, rough): down to her quarter, low;
 * beat 1 there; beat 2 up and round to the right; beat 3 round her bow to
 * her larboard bow, the narrow frame toward the Royal Sovereign; beat 4
 * back round her bow to her starboard side; the end frame.
 */
function sceneKeys(): Key[] {
  const [, alive] = JOIN.alive;
  const quarterLow = (s: number, o: Partial<Omit<Key, "s">> = {}) =>
    frameKey(s, "quarter", "low", o);
  return [
    // Beat 1: on her starboard quarter, low and close, where her hoists
    // stand clear against the sky and read as flags (the owner's order of
    // 5 December 2026: close enough to see them); forward of A2's frame,
    // so the Téméraire, right astern of her, stays out of it. (Session 96:
    // the hold through the hoists 3.4 screens longer, the owner's answer 4;
    // the keys as they were, the middle one moved in proportion, the rest
    // of the scene moved by 3.4.) Session 99 (the owner's order of 7
    // December 2026): while the hoists go up the eye comes in on her slowly
    // and evenly, along its own line to her middle, so that by the beat's
    // end she is about half as large again as when the eye has come down
    // (`PUSH_IN`: her distance at an even pace in its logarithm, the keys
    // between on one line); the frame's end the one the hold had, her
    // flags whole under its top.
    quarterLow(3.0, { b: 142, d: 240, h: 6, look: 347, hz: 0.64 }),
    ...PUSH_IN.at.map((s) =>
      quarterLow(s, {
        b: 136,
        d: pushInDistance(s),
        h: 4.5,
        look: 330,
        vfov: 48,
        hz: 0.68,
      }),
    ),
    // Beat 2: forward along her starboard side and round her bow (ahead of
    // her, looking back at her: No. 269 at her main), to her larboard bow,
    // turned to the south-east for the first gun, her head sails at the
    // frame's right edge (the owner's answer 2 of 5 December 2026).
    { s: 10.35, b: 20, d: 185, h: 14, look: 200, pitch: 0, vfov: 46, hz: 0.6 },
    { s: 10.9, b: -66, d: 130, h: 16, look: 82, pitch: 0, vfov: 13, hz: 0.6 },
    { s: 11.6, b: -65, d: 131, h: 16, look: 83, pitch: 0, vfov: 13.5, hz: 0.6 },
    // Beat 3: the narrow frame toward the Royal Sovereign, her own bowsprit
    // and head sails across its right side.
    { s: 12.15, b: -56, d: 138, h: 20, look: 93, pitch: 0, vfov: 16, hz: 0.6 },
    // (Held until the last shot short has fallen by her head, 12.20.13.)
    {
      s: 13.02,
      b: -56,
      d: 138,
      h: 20,
      look: 93.5,
      pitch: 0,
      vfov: 16,
      hz: 0.6,
    },
    // Beat 4 (session 96, the owner's remark 1 of 6 December 2026: from
    // 12.20 to 12.50 the allied centre and its smoke at the frame's right,
    // as in the end frame, the Victory still the frame's main subject): the
    // eye round her bow to her starboard side as in A3 part 3, but the line
    // of sight turned left from the Royal Sovereign along the allied line
    // (so the centre comes in from the frame's left edge, the Redoutable
    // first: she, first of the four in the order of the near maps, takes
    // hers before the others show, `nearSwap.ts`), then the eye aft to her
    // starboard quarter, where she stands at the left, seen from her
    // quarter, and the line ahead of her at the right; there by the shot
    // alongside (12.21) and held through the half hour under fire, low and
    // close: 124° from her bow, 82 m from her middle, the eye 3 m up
    // (session 97's variant B, the owner's choice of 6 December 2026: the
    // shot on the water about her, the holes in her sails, her parted
    // ropes and the splinters over her bulwarks are seen from here); then
    // forward and out as the Téméraire comes up on her quarter (from
    // 12.43), the centre still at the right, into A2's end frame. The
    // Téméraire, close astern of her, stays out of the frame but for her
    // head rig by the left edge.
    { s: 13.3, b: 15, d: 170, h: 14, look: 30, pitch: 0, vfov: 36, hz: 0.62 },
    { s: 13.55, b: 80, d: 150, h: 8, look: 0, pitch: 0, vfov: 48, hz: 0.65 },
    quarterLow(13.78, { b: 124, d: 82, look: 317 }),
    quarterLow(17.52, { b: 124, d: 82, look: 317 }),
    { s: 18.2, b: 106, d: 168, h: 6, look: 312, pitch: 0, vfov: 50, hz: 0.66 },
    // Beat 6: A2's end frame, held a moment before the broadside.
    frameKey(18.95, "end", "low"),
    frameKey(PASS_SCREENS.from, "end", "low"),
  ].map((k, i) => (i === 0 ? { ...k, s: Math.max(k.s, alive + 1.2) } : k));
}

/** The camera's channels as curves over the scroll. */
export class ExpectsCamera {
  readonly keys: Key[];
  private readonly curves: ((s: number) => number)[];
  /** Beat 7: the eye's east and north on the water of 12.55, those of the place it looks at, its height (in its logarithm), the lens and the level. */
  private readonly pass: ((s: number) => number)[];
  private readonly place: [number, number] = [0, 0];
  private readonly place0: [number, number] = [0, 0];

  constructor(readonly chart: StageView) {
    const [, alive] = JOIN.alive;
    const first = chartKey(0, chart);
    const keys = [first, { ...first, s: alive }, ...sceneKeys()];
    // The bearings and the looks run on from the key before (the way round
    // is the shorter turn unless a key says otherwise by its numbers).
    for (let i = 1; i < keys.length; i++) {
      keys[i] = {
        ...keys[i],
        b: unwrap(keys[i - 1].b, keys[i].b),
        look: unwrap(keys[i - 1].look, keys[i].look),
      };
    }
    this.keys = keys;
    const channel = (f: (k: Key) => number) =>
      monotoneCurve(
        keys.map((k) => [k.s, f(k)] as const),
        ["rest", "rest"],
      );
    this.curves = [
      channel((k) => k.b),
      channel((k) => Math.log(k.d)),
      channel((k) => Math.log(k.h)),
      channel((k) => k.look),
      channel((k) => k.pitch),
      channel((k) => k.vfov),
      channel((k) => k.hz),
    ];

    // Beat 7. Its first key: the end frame, as the curves above have it at
    // the hold's end, laid on the water of 12.55 (her middle the origin
    // then); the place it looks at, as far along its line of sight as the
    // Bucentaure's stern stands.
    const from = PASS_SCREENS.from;
    const heading = victoryAt(LAST_MINUTE).heading;
    const [cb, cd, ch, cl, , cv, chz] = this.curves;
    const dir0 = bearingDir(heading + cb(from));
    const dist0 = Math.exp(cd(from));
    const eye0: [number, number] = [dir0[0] * dist0, -dir0[2] * dist0];
    const sight = bearingDir(heading + cl(from));
    const bow = PASS_EYE.keys[0];
    const reach =
      (bow.at[0] - eye0[0]) * sight[0] + (bow.at[1] - eye0[1]) * -sight[2];
    const at0: [number, number] = [
      eye0[0] + sight[0] * reach,
      eye0[1] - sight[2] * reach,
    ];
    const screens = [
      PASS_SCREENS.bow,
      PASS_SCREENS.fired,
      PASS_SCREENS.lee,
      EXPECTS_LENGTH,
    ];
    const curve = (
      start: number,
      f: (k: (typeof PASS_EYE.keys)[number]) => number,
      via: readonly (readonly [number, number])[] = [],
    ) =>
      monotoneCurve(
        [
          [from, start] as const,
          ...via,
          ...PASS_EYE.keys.map((k, i) => [screens[i], f(k)] as const),
        ],
        ["rest", "rest"],
      );
    // (On its way from the end frame to her bow the eye keeps to the east of
    // the Redoutable, which lies between them.)
    const mid = (from + PASS_SCREENS.bow) / 2;
    this.pass = [
      curve(eye0[0], (k) => k.east, [[mid, PASS_EYE.round[0]]]),
      curve(eye0[1], (k) => k.north, [[mid, PASS_EYE.round[1]]]),
      curve(at0[0], (k) => k.at[0]),
      curve(at0[1], (k) => k.at[1]),
      curve(ch(from), () => Math.log(PASS_EYE.height)),
      curve(cv(from), () => PASS_EYE.vfov),
      curve(chz(from), () => PASS_EYE.horizon),
    ];
    victoryPlaceAt(LAST_MINUTE, this.place0);
  }

  /** The view at a screen of the scroll, the Victory's head `heading` then; written into `out`. */
  viewAt(
    screens: number,
    heading: number,
    out: StageView,
    aspect = WIDE_FROM,
  ): StageView {
    const s = Math.min(EXPECTS_LENGTH, Math.max(0, screens));
    const [b, d, h, look, pitch, vfov, hz] = this.curves;
    const inPass = s > PASS_SCREENS.from;
    let sight: number;
    if (inPass) {
      // Beat 7: on the water of 12.55, laid in the world that rides with
      // her at the screen's minute (she has run on since).
      const [px, pn, ax, an, ph, pv, phz] = this.pass;
      victoryPlaceAt(expectsClock(s), this.place);
      const east = px(s);
      const north = pn(s);
      out.eye[0] = east - (this.place[0] - this.place0[0]);
      out.eye[1] = Math.exp(ph(s));
      out.eye[2] = -(north - (this.place[1] - this.place0[1]));
      out.pitch = 0;
      out.vfov = pv(s);
      out.horizon = phz(s);
      sight =
        (Math.atan2(ax(s) - east, an(s) - north) * 180) / Math.PI - heading;
    } else {
      const bearing = heading + b(s);
      const dir = bearingDir(bearing);
      const dist = Math.exp(d(s));
      out.eye[0] = dir[0] * dist;
      out.eye[1] = Math.exp(h(s));
      out.eye[2] = dir[2] * dist;
      out.pitch = pitch(s);
      out.vfov = vfov(s);
      out.horizon = hz(s);
      sight = look(s);
    }
    // A window wider than 16:9 keeps the frame's left edge where 16:9 has
    // it and adds its width on the right: under the text (the marker, the
    // card, at the left) stands what the keys were laid for at every size
    // (at 3440x1440 a centred frame took the Téméraire in under the text).
    // From the way down on: through the join the frame is the chart's own.
    let wide = 0;
    if (aspect > WIDE_FROM) {
      const t = Math.tan((out.vfov * Math.PI) / 360);
      const more =
        (Math.atan(t * aspect) - Math.atan(t * WIDE_FROM)) * (180 / Math.PI);
      const [, alive] = JOIN.alive;
      const k = Math.min(1, Math.max(0, (s - alive) / WIDE_IN));
      wide = more * k * k * (3 - 2 * k);
    }
    out.look = (((heading + sight + wide) % 360) + 360) % 360;
    return out;
  }
}

/** `b` as near `a` as a turn allows, but for a key whose number is meant (both written as given if they differ by under 180°). */
function unwrap(a: number, b: number): number {
  let x = b;
  while (x - a > 180) x -= 360;
  while (a - x > 180) x += 360;
  return x;
}
