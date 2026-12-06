import {
  BufferAttribute,
  BufferGeometry,
  DoubleSide,
  DynamicDrawUsage,
  LinearSRGBColorSpace,
  Mesh,
  MeshBasicMaterial,
  type PerspectiveCamera,
  Vector3,
} from "three";
import type { V3 } from "@/scenes/03-fleets/look/math";
import type { Painting } from "../paint";
import type { ShipLayer } from "./types";

/**
 * Rigging shot through, hanging and swinging (beat 4 under fire: session
 * 97's samples, in the scene since session 98; history-notes, "Her damage,
 * in order": her running rigging cut to pieces as she came on). A rope parted by a shot hangs from the end
 * that still holds, a yardarm or a top, with its block at its free end: it
 * drops from where it was stretched, swings wide, and its swing dies away
 * to the ship's own slow roll.
 *
 * Its place at a fleet minute is a function of the minute (the drop and
 * the dying swing, by the seconds since its shot); only the last small
 * sway reads the idle clock, as every idle motion does. Before its shot a
 * rope is not drawn: until then it is one of her standing lines.
 *
 * Flat ribbons turned to the eye in a rope's dark tone, never thinner than
 * her shrouds read (some two device pixels), in her own space: one draw
 * call, a few hundred points moved on the main thread.
 */

/** A parted rope: its holding end (ship space), its length, where it was stretched toward (a level unit, x and z), its shot's minute. */
export interface LooseRope {
  minute: number;
  at: V3;
  length: number;
  toward: readonly [number, number];
  seed: number;
}

/** Links a rope is drawn with, and its block. */
const LINKS = 9;
const QUADS = LINKS + 1;
/** A rope's least breadth on the frame, device px, and its own, m. */
const MIN_PX = 2;
const BREADTH = 0.09;

const EYE = new Vector3();

export class LooseRopes implements ShipLayer {
  readonly object: Mesh;
  readonly bytes: number;
  readonly on = "victory";
  private readonly geometry = new BufferGeometry();
  private readonly material: MeshBasicMaterial;
  private readonly positions: Float32Array;
  private readonly attribute: BufferAttribute;
  private readonly ropes: LooseRope[];
  private readonly points = new Float32Array((LINKS + 1) * 3);
  private minute = 0;
  private seen = 0;

  constructor(
    ropes: readonly LooseRope[],
    private readonly painting: Painting,
  ) {
    this.ropes = [...ropes].sort((a, b) => a.minute - b.minute);
    const quads = this.ropes.length * QUADS;
    this.positions = new Float32Array(quads * 12);
    this.attribute = new BufferAttribute(this.positions, 3);
    this.attribute.setUsage(DynamicDrawUsage);
    this.geometry.setAttribute("position", this.attribute);
    const index = new Uint16Array(quads * 6);
    for (let q = 0; q < quads; q++)
      index.set(
        [q * 4, q * 4 + 1, q * 4 + 2, q * 4 + 1, q * 4 + 3, q * 4 + 2],
        q * 6,
      );
    this.geometry.setIndex(new BufferAttribute(index, 1));
    this.geometry.setDrawRange(0, 0);
    this.material = new MeshBasicMaterial({ side: DoubleSide });
    // The painting writes sRGB itself (`paint.ts`): the rope's tone as written.
    this.material.color.setRGB(0.15, 0.12, 0.1, LinearSRGBColorSpace);
    this.object = new Mesh(this.geometry, this.material);
    this.object.frustumCulled = false;
    this.object.renderOrder = 3;
    this.bytes = this.positions.byteLength + index.byteLength;
  }

  set(minute: number): void {
    this.minute = minute;
  }

  update(time: number, camera: PerspectiveCamera): void {
    const out = this.positions;
    const pts = this.points;
    // The eye in her own space, and a metre's size on the frame a metre off.
    this.object.updateWorldMatrix(true, false);
    EYE.copy(camera.position);
    this.object.worldToLocal(EYE);
    const perMetre =
      (2 * Math.tan((camera.fov * Math.PI) / 360)) /
      Math.max(1, this.painting.uniforms.uViewport.value.y);
    let n = 0;
    let seen = 0;
    for (const r of this.ropes) {
      const age = (this.minute - r.minute) * 60;
      if (age < 0) break;
      seen++;
      // It drops from where it was stretched (some 70° off the plumb line),
      // swings as a pendulum of its length, and the swing dies away; then
      // the ship's roll alone moves it.
      const omega = Math.sqrt(9.8 / Math.max(2, r.length * 0.7));
      const swing =
        1.2 * Math.exp(-0.22 * age) * Math.cos(omega * age) +
        0.05 * Math.sin(time * 0.5 + r.seed * 6.283);
      const side = 0.04 * Math.sin(time * 0.37 + r.seed * 11.0);
      let x = r.at[0];
      let y = r.at[1];
      let z = r.at[2];
      pts[0] = x;
      pts[1] = y;
      pts[2] = z;
      const step = r.length / LINKS;
      for (let k = 0; k < LINKS; k++) {
        // Its free end lags the holding end: a curve, not a rod.
        const lag = 0.55 + 0.45 * ((k + 1) / LINKS);
        const a = swing * lag;
        x += (Math.sin(a) * r.toward[0] - side * r.toward[1]) * step;
        y = Math.max(0.3, y - Math.cos(a) * step);
        z += (Math.sin(a) * r.toward[1] + side * r.toward[0]) * step;
        pts[(k + 1) * 3] = x;
        pts[(k + 1) * 3 + 1] = y;
        pts[(k + 1) * 3 + 2] = z;
      }
      for (let k = 0; k < QUADS; k++) {
        // The last quad is its block: a short thick piece at its free end.
        const block = k === LINKS;
        const i = block ? LINKS - 1 : k;
        const ax = pts[i * 3];
        const ay = pts[i * 3 + 1];
        const az = pts[i * 3 + 2];
        let bx = pts[i * 3 + 3];
        let by = pts[i * 3 + 4];
        let bz = pts[i * 3 + 5];
        let px = ax;
        let py = ay;
        let pz = az;
        const dx = bx - ax;
        const dy = by - ay;
        const dz = bz - az;
        const dl = Math.hypot(dx, dy, dz) || 1;
        if (block) {
          px = bx;
          py = by;
          pz = bz;
          bx += (dx / dl) * 0.42;
          by += (dy / dl) * 0.42;
          bz += (dz / dl) * 0.42;
        }
        // Across the rope, square to the eye's line.
        const ex = EYE.x - px;
        const ey = EYE.y - py;
        const ez = EYE.z - pz;
        const far = Math.hypot(ex, ey, ez) || 1;
        let sx = dy * ez - dz * ey;
        let sy = dz * ex - dx * ez;
        let sz = dx * ey - dy * ex;
        const sl = Math.hypot(sx, sy, sz) || 1;
        const half =
          0.5 * Math.max(BREADTH, MIN_PX * perMetre * far) * (block ? 2.6 : 1);
        sx = (sx / sl) * half;
        sy = (sy / sl) * half;
        sz = (sz / sl) * half;
        out[n++] = px - sx;
        out[n++] = py - sy;
        out[n++] = pz - sz;
        out[n++] = px + sx;
        out[n++] = py + sy;
        out[n++] = pz + sz;
        out[n++] = bx - sx;
        out[n++] = by - sy;
        out[n++] = bz - sz;
        out[n++] = bx + sx;
        out[n++] = by + sy;
        out[n++] = bz + sz;
      }
    }
    this.seen = seen;
    this.geometry.setDrawRange(0, seen * QUADS * 6);
    if (n > 0) {
      this.attribute.clearUpdateRanges();
      this.attribute.addUpdateRange(0, n);
      this.attribute.needsUpdate = true;
    }
    this.object.visible = n > 0;
  }

  get figures(): string {
    return `loose ropes: ${this.seen} of ${this.ropes.length}, 1 draw`;
  }

  dispose(): void {
    this.geometry.dispose();
    this.material.dispose();
  }
}
