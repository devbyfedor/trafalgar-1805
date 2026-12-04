import {
  BufferAttribute,
  BufferGeometry,
  DataTexture,
  DoubleSide,
  GLSL3,
  LinearFilter,
  LinearMipmapLinearFilter,
  Mesh,
  NormalBlending,
  RGBAFormat,
  ShaderMaterial,
  UnsignedByteType,
} from "three";
import { RAD, type V3 } from "@/scenes/03-fleets/look/math";
import { PAINT_GLSL, type Painting } from "../paint";
import { bearingOf } from "../space";
import type { DrawnMoment, DrawnReply, DrawnRequest } from "./protocol";

/**
 * Ships as drawings on boards (scene 4's second way of painting, and the
 * far ships of the mix): each drawing from the worker stands at its ship's
 * place, square to the line from the eye it was drawn for, at its own
 * scale. All of a set's drawings share one texture and one draw call.
 *
 * A drawing is one view: when the eye's bearing, its height or its distance
 * changes, the ship must be drawn again (`requestFor` gives the request for
 * an eye), which is the way's cost with a moving camera.
 */

const VERT = /* glsl */ `
out vec2 vUv;
out float vDist;
void main() {
  vUv = uv;
  vec4 w = modelMatrix * vec4(position, 1.0);
  vDist = distance(w.xyz, cameraPosition);
  gl_Position = projectionMatrix * viewMatrix * w;
}
`;

const FRAG = /* glsl */ `
${PAINT_GLSL}
uniform sampler2D uMap;
in vec2 vUv;
in float vDist;
out vec4 outColour;
void main() {
  vec4 t = texture(uMap, vUv);
  if (t.a < 0.004) discard;
  // The drawing is premultiplied sRGB; the air is laid in linear light.
  vec3 c = aerial(toLinear(t.rgb / t.a), vDist);
  outColour = vec4(toSrgb(c) * t.a, t.a);
}
`;

/** The request for a ship at `at` (her middle on the waterline, world), heading `heading`, seen from `eye`. */
export function requestFor(
  ship: string,
  moment: DrawnMoment,
  at: V3,
  heading: number,
  eye: V3,
  pxPerM: number,
  light: Painting["light"],
): Omit<DrawnRequest, "job"> {
  const flat = Math.hypot(eye[0] - at[0], eye[2] - at[2]);
  return {
    ship,
    moment,
    heading,
    bearing: (bearingOf(at, eye) - heading + 360) % 360,
    depression: Math.atan2(eye[1] - at[1], flat) / RAD,
    pxPerM,
    light,
  };
}

export interface BoardDrawing {
  reply: DrawnReply;
  /** Her middle on the waterline, world space. */
  at: V3;
}

export class DrawnBoards {
  readonly object: Mesh;
  /** Bytes of the texture on the GPU, with its smaller copies if it has them. */
  bytes = 0;
  /** The texture's size, px. */
  width = 0;
  height = 0;
  private readonly geometry = new BufferGeometry();
  private readonly material: ShaderMaterial;
  private texture: DataTexture | null = null;

  constructor(painting: Painting) {
    this.material = new ShaderMaterial({
      glslVersion: GLSL3,
      uniforms: { ...painting.uniforms, uMap: { value: null } },
      vertexShader: VERT,
      fragmentShader: FRAG,
      transparent: true,
      premultipliedAlpha: true,
      blending: NormalBlending,
      depthWrite: false,
      side: DoubleSide,
    });
    this.object = new Mesh(this.geometry, this.material);
    this.object.frustumCulled = false;
    this.object.visible = false;
    this.object.renderOrder = 5;
  }

  /**
   * Lays a set of drawings, each made for `eye`: packed on one texture in
   * rows, a quad each. `mip`: the texture keeps smaller copies (drawings
   * made larger than they are shown).
   */
  lay(list: readonly BoardDrawing[], eye: V3, mip = false): void {
    const GAP = 2;
    const sorted = [...list].sort((a, b) => b.reply.h - a.reply.h);
    const area = sorted.reduce((s, d) => s + d.reply.w * d.reply.h, 0);
    const widest = Math.max(1, ...sorted.map((d) => d.reply.w));
    const W = Math.max(widest, Math.ceil(Math.sqrt(area) * 1.15)) + GAP;
    const places: { x: number; y: number }[] = [];
    let x = 0;
    let y = 0;
    let row = 0;
    for (const d of sorted) {
      if (x > 0 && x + d.reply.w > W) {
        x = 0;
        y += row + GAP;
        row = 0;
      }
      places.push({ x, y });
      x += d.reply.w + GAP;
      row = Math.max(row, d.reply.h);
    }
    const H = Math.max(1, y + row);
    const data = new Uint8Array(W * H * 4);
    const n = sorted.length;
    const position = new Float32Array(n * 12);
    const uv = new Float32Array(n * 8);
    const index = new Uint16Array(n * 6);
    sorted.forEach((d, i) => {
      const r = d.reply;
      const p = places[i];
      if (r.pixels) {
        const src = new Uint8Array(r.pixels);
        for (let j = 0; j < r.h; j++)
          data.set(
            src.subarray(j * r.w * 4, (j + 1) * r.w * 4),
            ((p.y + j) * W + p.x) * 4,
          );
      }
      // Square to the line from the eye: the drawing's own right and up.
      let dx = d.at[0] - eye[0];
      let dy = d.at[1] - eye[1];
      let dz = d.at[2] - eye[2];
      const len = Math.hypot(dx, dy, dz) || 1;
      dx /= len;
      dy /= len;
      dz /= len;
      // right = d × up(world), up = right × d.
      let rx = -dz;
      let rz = dx;
      const rl = Math.hypot(rx, rz) || 1;
      rx /= rl;
      rz /= rl;
      const ux = -rz * dy;
      const uy = rz * dx - rx * dz;
      const uz = rx * dy;
      const corner = (px: number, py: number, k: number) => {
        const a = (px - r.ox) / r.k;
        const b = (r.oy - py) / r.k;
        position[i * 12 + k * 3] = d.at[0] + rx * a + ux * b;
        position[i * 12 + k * 3 + 1] = d.at[1] + uy * b;
        position[i * 12 + k * 3 + 2] = d.at[2] + rz * a + uz * b;
        uv[i * 8 + k * 2] = (p.x + px) / W;
        uv[i * 8 + k * 2 + 1] = (p.y + py) / H;
      };
      corner(0, 0, 0);
      corner(r.w, 0, 1);
      corner(r.w, r.h, 2);
      corner(0, r.h, 3);
    });
    // Drawn far to near from the eye, as a painter lays them: the boards
    // write no depth, so a nearer ship's drawing must come after a farther
    // one's where they overlap (a ship alongside another, the line seen
    // along its length). The packing's order (by height) is not the depth's.
    const order = sorted
      .map((d, i) => ({
        i,
        far: Math.hypot(d.at[0] - eye[0], d.at[1] - eye[1], d.at[2] - eye[2]),
      }))
      .sort((a, b) => b.far - a.far);
    order.forEach(({ i }, k) => {
      index.set(
        [i * 4, i * 4 + 2, i * 4 + 1, i * 4, i * 4 + 3, i * 4 + 2],
        k * 6,
      );
    });
    this.geometry.setAttribute("position", new BufferAttribute(position, 3));
    this.geometry.setAttribute("uv", new BufferAttribute(uv, 2));
    this.geometry.setIndex(new BufferAttribute(index, 1));

    this.texture?.dispose();
    const tex = new DataTexture(data, W, H, RGBAFormat, UnsignedByteType);
    tex.magFilter = LinearFilter;
    tex.minFilter = mip ? LinearMipmapLinearFilter : LinearFilter;
    tex.generateMipmaps = mip;
    tex.needsUpdate = true;
    this.texture = tex;
    this.material.uniforms.uMap.value = tex;
    this.width = W;
    this.height = H;
    this.bytes = Math.round(W * H * 4 * (mip ? 4 / 3 : 1));
    this.object.visible = n > 0;
  }

  dispose(): void {
    this.geometry.dispose();
    this.material.dispose();
    this.texture?.dispose();
  }
}
