import type { V3 } from "@/scenes/03-fleets/look/math";
import type { Colour } from "../builders";
import type { Kit } from "../hull/kit";
import { builtSink, limb } from "./figure";
import {
  BITTS_SHOT,
  type DeckPlan,
  type DeckState,
  HAMMOCKS_SPILT,
} from "./plan";

/**
 * The splinters of the larboard fore-brace bitts at 12.47 (A2 part 3): the
 * shot comes aft through the bitts and on between Nelson and Hardy, and
 * what it tears from the oak flies aft with it, low over the walk. Each
 * splinter's place is a pure function of the deck's minute: where a thrown
 * thing is `t` seconds after the shot (its own speed, the fall), tumbling,
 * and from where it meets the planks, lying there. Before the shot, none.
 *
 * Fire shown by what it breaks: wood alone, no blood.
 */

const FRESH: Colour = "#d2b283";
const FRESH_DARK: Colour = "#b08e60";
const PAINTED: Colour = "#5d4630";

const G = 9.81;

export function buildSplinters(k: Kit, plan: DeckPlan, deck: DeckState): void {
  const t = (deck.minute - BITTS_SHOT) * 60;
  if (t < 0) return;
  const { solid } = k.parts;
  const rnd = k.rng("deck-splinters");
  const bx = plan.bitts.x;
  const bz = -plan.bitts.z;
  const by = plan.y(bx, bz);
  // The shot's way: aft and a hand toward the middle line, between the two men.
  const aim = Math.atan2(plan.walk.z - bz, plan.walk.fore - 2.0 - bx);
  for (let i = 0; i < 84; i++) {
    const long = 0.07 + rnd() * rnd() * rnd() * 0.75;
    const wide = 0.007 + rnd() * rnd() * 0.03;
    const thick = 0.005 + rnd() * 0.011;
    // Thrown in a cone about the shot's way; the small ones fly the farthest.
    const spread = (rnd() - 0.5) * (rnd() < 0.2 ? 1.9 : 0.8);
    const speed = 3.5 + rnd() * 10.5;
    // (The long pieces are thrown low and are down within half a second: a
    // long one level in the air, end on to the eye, reads as a staff stood up.)
    const vy = (long > 0.22 ? 0.12 : 1) * (0.5 + rnd() * rnd() * 3.8);
    const dir = aim + spread;
    const o: V3 = [
      bx - 0.1 + (rnd() - 0.5) * 0.3,
      by + 0.2 + rnd() * 0.6,
      bz + (rnd() - 0.5) * 0.9,
    ];
    const vx = Math.cos(dir) * speed;
    const vz = Math.sin(dir) * speed;
    // When it meets the planks.
    const floor = (x: number, z: number): number => plan.y(x, z) + thick;
    const h0 = o[1] - by;
    const land = (vy + Math.sqrt(vy * vy + 2 * G * h0)) / G;
    const flying = t < land;
    const tt = flying ? t : land + Math.min(0.5, t - land) * 0.3;
    const drag = flying ? 1 : 0.55;
    let x = o[0] + vx * Math.min(tt, land) + vx * drag * Math.max(0, tt - land);
    let z = o[2] + vz * Math.min(tt, land) + vz * drag * Math.max(0, tt - land);
    // The bulwarks and the poop's break stop it.
    const half = plan.half(x) - 0.25;
    z = Math.max(-half, Math.min(half, z));
    x = Math.max(plan.overhangX + 0.4, x);
    const y = flying ? o[1] + vy * t - 0.5 * G * t * t : floor(x, z);
    // Tumbling end over end while it flies; flat on the deck once down.
    // (Every splinter draws the same numbers at every minute: its flight is one flight.)
    const r = [rnd(), rnd(), rnd(), rnd(), rnd()];
    const yaw = r[0] * Math.PI * 2 + (flying ? t * (r[1] - 0.5) * 9 : 0);
    // (A long one turns slowly and near level: on its end in the air it would read as a staff stood on the deck.)
    const pitch = !flying
      ? 0
      : long > 0.22
        ? (r[2] - 0.5) * 0.7 + Math.sin(t * (r[3] - 0.5) * 22) * 0.25
        : (r[2] - 0.5) * Math.PI + t * (r[3] - 0.5) * 22;
    const roll = flying ? r[4] * Math.PI : 0;
    const cy = Math.cos(yaw);
    const sy = Math.sin(yaw);
    const cp = Math.cos(pitch);
    const sp = Math.sin(pitch);
    const cr = Math.cos(roll);
    const sr = Math.sin(roll);
    const ax: V3 = [cy * cp, sp, sy * cp];
    const side: V3 = [-sy, 0, cy];
    const up: V3 = [-cy * sp, cp, -sy * sp];
    const ay: V3 = [
      side[0] * cr + up[0] * sr,
      side[1] * cr + up[1] * sr,
      side[2] * cr + up[2] * sr,
    ];
    const az: V3 = [
      up[0] * cr - side[0] * sr,
      up[1] * cr - side[1] * sr,
      up[2] * cr - side[2] * sr,
    ];
    const tone = rnd();
    solid.box(
      [x, Math.max(y, floor(x, z)), z],
      [(ax[0] * long) / 2, (ax[1] * long) / 2, (ax[2] * long) / 2],
      [ay[0] * wide, ay[1] * wide, ay[2] * wide],
      [az[0] * thick, az[1] * thick, az[2] * thick],
      tone < 0.55 ? FRESH : tone < 0.82 ? FRESH_DARK : PAINTED,
    );
  }
}

const HAMMOCK: Colour = "#c8bea7";
const LASHING: Colour = "#8f8168";

/**
 * Hammocks knocked out of the larboard nettings by a shot, lying under
 * them between two guns: each a lashed roll, a man's length, its seven
 * turns of lashing. The fire shown by what it breaks; when it happened is
 * not in the sources (a licence: from 12.40).
 */
export function buildSpiltHammocks(
  k: Kit,
  plan: DeckPlan,
  deck: DeckState,
): void {
  if (deck.minute < HAMMOCKS_SPILT) return;
  const { solid, lines } = k.parts;
  const s = builtSink(solid, lines);
  const xs = plan.guns.xs;
  // Between the two forward guns in the frame.
  const x0 = xs.length > 2 ? (xs[1] + xs[2]) / 2 : plan.walk.fore - 1;
  const r = 0.135;
  const roll = (a: V3, b: V3): void => {
    limb(s, a, b, r, r, HAMMOCK, 8, true);
    limb(s, b, a, r, r, HAMMOCK, 8, true);
    for (let i = 0; i < 7; i++) {
      const t = 0.07 + (0.86 * i) / 6;
      const c: V3 = [
        a[0] + (b[0] - a[0]) * t,
        a[1] + (b[1] - a[1]) * t,
        a[2] + (b[2] - a[2]) * t,
      ];
      const d: V3 = [
        (b[0] - a[0]) * 0.012,
        (b[1] - a[1]) * 0.012,
        (b[2] - a[2]) * 0.012,
      ];
      limb(
        s,
        [c[0] - d[0], c[1] - d[1], c[2] - d[2]],
        [c[0] + d[0], c[1] + d[1], c[2] + d[2]],
        r + 0.006,
        r + 0.006,
        LASHING,
        8,
      );
    }
  };
  const h = (x: number): number => plan.half(x);
  const lie = (x: number, inb: number, yaw: number, up = 0): void => {
    const z = -(h(x) - inb);
    const dx = Math.cos(yaw) * 0.82;
    const dz = Math.sin(yaw) * 0.82;
    roll(
      [x - dx, plan.y(x - dx, z - dz) + r + up, z - dz],
      [x + dx, plan.y(x + dx, z + dz) + r + up, z + dz],
    );
  };
  lie(x0 - 0.6, 0.62, 0.12);
  lie(x0 + 0.3, 1.2, -0.42);
  lie(x0 - 0.15, 0.8, 0.6, 2 * r - 0.03);
  // One on its end, fallen against the bulwark.
  const xe = x0 - 1.55;
  const ze = -(h(xe) - 0.95);
  roll(
    [xe, plan.y(xe, ze) + 0.1, ze + 0.3],
    [xe + 0.25, plan.y(xe, ze) + 0.92, ze - 0.82],
  );
}
