import {
  BufferAttribute,
  BufferGeometry,
  type Camera,
  DataTexture,
  DoubleSide,
  ExternalTexture,
  GLSL3,
  LinearFilter,
  LinearMipmapLinearFilter,
  Mesh,
  NormalBlending,
  RGBAFormat,
  ShaderMaterial,
  type Texture,
  UnsignedByteType,
  Vector3,
  type WebGLRenderer,
} from "three";
import { RAD, type V3 } from "@/scenes/03-fleets/look/math";
import { PAINT_GLSL, type Painting } from "../paint";
import { SWELL, systemGlsl } from "../sea/swell";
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

/**
 * A board's idle life (a far ship's): her roll and pitch as the eye sees
 * them, a turn of the board in its own plane about her middle on the
 * waterline (a roll is seen whole from ahead or astern and not at all from
 * abeam), and her heave on the swell at her place; on the painting's
 * clock, as the near ships' (`stage.ts`: roll at 0.5 rad/s, pitch at 0.43,
 * heave six tenths of the swell's height there).
 */
const VERT = /* glsl */ `
in vec3 aAnchor;
in vec3 aLife;
uniform float uTime;
out vec2 vUv;
out float vDist;
out vec3 vFrom;
${systemGlsl("boardSwell", SWELL)}
void main() {
  vUv = uv;
  vec3 o = position - aAnchor;
  float a = aLife.y * sin(uTime * 0.5 + aLife.x) +
    aLife.z * sin(uTime * 0.43 + aLife.x * 1.7);
  vec3 n = normalize(aAnchor - cameraPosition);
  vec3 p = aAnchor + o * cos(a) + cross(n, o) * sin(a);
  float h;
  vec2 grad;
  float crest;
  boardSwell(aAnchor.xz, uTime, h, grad, crest);
  p.y += 0.6 * h * step(1e-6, abs(aLife.y) + abs(aLife.z));
  vec4 w = modelMatrix * vec4(p, 1.0);
  vFrom = w.xyz - cameraPosition;
  vDist = length(vFrom);
  gl_Position = projectionMatrix * viewMatrix * w;
}
`;

/** A far ship's pitch, radians (as the stage's near ships'). */
const PITCH = 0.006;

const FRAG = /* glsl */ `
${PAINT_GLSL}
uniform sampler2D uMap;
in vec2 vUv;
in float vDist;
in vec3 vFrom;
out vec4 outColour;
void main() {
  vec4 t = texture(uMap, vUv);
  if (t.a < 0.004) discard;
  // The drawing is premultiplied sRGB; the air is laid in linear light.
  vec3 c = toLinear(t.rgb / t.a);
  // A far ship seen toward the sun stands dark against the bright haze
  // there (A1's ruling on the Royal Sovereign's group; the owner's fix 3 of
  // session 88: lit by the rule alone they were mid-grey shapes on it). A
  // painter's against-the-light: her side toward the eye is in shade and
  // the eye is set by the haze's glare, so her tones fall to a deep, cool
  // dark, her canvas a step above her hull. A little wider than the
  // sky's own measure of "toward the sun" (NoonSky.ts), so a whole group
  // falls together and none stands lit at its edge, and only far off, where the haze
  // stands behind her. The air between lifts a dark toward the haze's own
  // tone, which is what made them mid-grey: against the light it is laid
  // at under half its weight, so the shape keeps its dark and still sits
  // a step lighter than a ship as near would.
  vec2 way = vFrom.xz / max(length(vFrom.xz), 1e-5);
  float against = smoothstep(0.3, 0.95, dot(way, normalize(uSun.xz)))
    * smoothstep(500.0, 1400.0, vDist) * step(1.5, uDepth);
  float lum = dot(c, vec3(0.2126, 0.7152, 0.0722));
  vec3 dark = mix(c, lum * vec3(0.82, 0.92, 1.08), 0.6) * 0.24;
  float air = (1.0 - exp(-vDist * uAir)) * step(1.5, uDepth);
  c = mix(mix(c, dark, against), uHazeCol, air * (1.0 - 0.55 * against));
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

/** A set of drawings laid out on one texture (`DrawnBoards.lay`, `begin`). */
interface Laid {
  W: number;
  H: number;
  mip: boolean;
  /** Each drawing as laid: the worker's reply (its own pixels), its place on the texture, her middle and the board's basis. */
  items: { r: DrawnReply; x: number; y: number; at: V3; basis: number[] }[];
  position: Float32Array;
  uv: Float32Array;
  anchor: Float32Array;
  life: Float32Array;
  index: Uint16Array;
  /** Each drawing's slot by its place in the list given. */
  slots: Int32Array;
}

/** A set of drawings as shown, for the checks (DrawnBoards.opaqueBoxes). */
interface Kept {
  items: Laid["items"];
  boxes: ([number, number, number, number] | null)[] | null;
}

/** A set being sent to the GPU a slice at a time (`DrawnBoards.begin`, `advance`). */
interface Upload {
  laid: Laid;
  /** Its texture, made by the first `advance`, and its levels. */
  texture: WebGLTexture | null;
  levels: number;
  /** Where it is: 0 its texture to make, 1 its first level to clear, 2 the others, 3 the drawings to send, 4 the smaller copies to make, 5 to show. */
  step: number;
  /** The drawing being sent and its next row. */
  next: number;
  row: number;
}

/** The most bytes of a drawing sent to the GPU in one call (`advance`). */
const SLICE_BYTES = 1 << 19;

export class DrawnBoards {
  readonly object: Mesh;
  /** Bytes of the texture on the GPU, with its smaller copies if it has them. */
  bytes = 0;
  /** The texture's size, px. */
  width = 0;
  height = 0;
  private readonly geometry = new BufferGeometry();
  private readonly material: ShaderMaterial;
  private texture: Texture | null = null;
  /** The texture shown when it is the boards' own (`advance`): deleted with it. */
  private glTexture: WebGLTexture | null = null;
  private gl: WebGL2RenderingContext | null = null;
  /** The framebuffer a new texture's levels are cleared through (`clearLevels`). */
  private fb: WebGLFramebuffer | null = null;
  /** A set being sent to the GPU (`begin`); the set before it is shown till it is whole. */
  private upload: Upload | null = null;
  /** What the checks need of the set shown (opaqueBoxes), kept as laid; nothing is worked out until they ask. */
  private kept: Kept | null = null;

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
    // A position from the first, empty till a set is shown: three.js makes
    // a program for a geometry with one, and the stage compiles its
    // programs before its first frame (`ExpectsStage.compilePrograms`).
    this.geometry.setAttribute(
      "position",
      new BufferAttribute(new Float32Array(0), 3),
    );
  }

  /**
   * Lays a set of drawings, each made for `eye`, at once: packed on one
   * texture in rows, a quad each. `mip`: the texture keeps smaller copies
   * (drawings made larger than they are shown). The lab's way (A2's sample
   * stage); the scene's stage sends a set a slice a frame (`begin`).
   */
  lay(list: readonly BoardDrawing[], eye: V3, mip = false): void {
    this.cancel();
    const laid = this.layout(list, eye, mip);
    const { W, H } = laid;
    const data = new Uint8Array(W * H * 4);
    for (const { r, x, y } of laid.items) {
      if (!r.pixels) continue;
      const src = new Uint8Array(r.pixels);
      for (let j = 0; j < r.h; j++)
        data.set(
          src.subarray(j * r.w * 4, (j + 1) * r.w * 4),
          ((y + j) * W + x) * 4,
        );
    }
    const tex = new DataTexture(data, W, H, RGBAFormat, UnsignedByteType);
    tex.magFilter = LinearFilter;
    tex.minFilter = mip ? LinearMipmapLinearFilter : LinearFilter;
    tex.generateMipmaps = mip;
    tex.needsUpdate = true;
    this.show(laid, tex, null);
  }

  /**
   * Begins a set of drawings, each made for `eye`, laid out as `lay` lays
   * them; `advance` sends it to the GPU a slice a frame and shows it whole
   * in place of the set before it (session 101: a set for beat 2's and 3's
   * long lens is some 15 million pixels, and sent at once in one frame it
   * held the main thread 32 to 68 ms, its packing 13 to 29 more).
   */
  begin(list: readonly BoardDrawing[], eye: V3, mip = false): void {
    this.cancel();
    const laid = this.layout(list, eye, mip);
    this.upload = {
      laid,
      texture: null,
      levels: mip ? Math.floor(Math.log2(Math.max(laid.W, laid.H))) + 1 : 1,
      step: 0,
      next: 0,
      row: 0,
    };
  }

  /** Whether a set begun is still being sent (`begin`). */
  get pending(): boolean {
    return this.upload !== null;
  }

  /**
   * The set begun taken one step on toward the GPU; true once it is shown,
   * or when none is begun. Each heavy step of the GPU's has a frame of its
   * own (session 101: on the long lens a frame is some 10 ms of the GPU, and
   * a set's clears or its smaller copies, some 60 MB each, laid on one made
   * it late): its texture made; its first level cleared; the other levels
   * cleared; the drawings sent, `bytes` a frame (counted in bytes, not in
   * the main thread's time: a slice is copied for the GPU's process in a
   * tenth of a millisecond, and some 16 MB sent in a frame filled what it
   * takes in, so that a slice then waited for it 7 to 36 ms); its smaller
   * copies made; then it is shown.
   * The texture is the boards' own (three.js's `ExternalTexture` over it):
   * the same size, levels, filters and pixels as `lay`'s, each drawing sent
   * from its own pixels to its place, with nothing packed on the main
   * thread; its smaller copies are made once it is whole.
   */
  advance(renderer: WebGLRenderer, bytes: number): boolean {
    const up = this.upload;
    if (!up) return true;
    const gl = renderer.getContext() as WebGL2RenderingContext;
    this.gl = gl;
    const state = renderer.state;
    const { laid } = up;
    const t = up.texture;
    if (!t) {
      const made = gl.createTexture();
      up.texture = made;
      state.bindTexture(gl.TEXTURE_2D, made);
      // Its levels defined one by one and not by texStorage2D: a texture so
      // made was copied whole into another the first time it was cleared
      // through a framebuffer (on the owner's GPU, through ANGLE on
      // Direct3D 11, a texture to be drawn into is made as one, and one
      // made for its levels alone is made again: some 80 MB more for a set
      // of the long lens); defined level by level, it is made at that
      // first clear, as one to be drawn into.
      for (let level = 0; level < up.levels; level++)
        gl.texImage2D(
          gl.TEXTURE_2D,
          level,
          gl.RGBA8,
          Math.max(1, laid.W >> level),
          Math.max(1, laid.H >> level),
          0,
          gl.RGBA,
          gl.UNSIGNED_BYTE,
          null,
        );
      // As three.js sets a DataTexture's: clamped at its edges, linear.
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(
        gl.TEXTURE_2D,
        gl.TEXTURE_MIN_FILTER,
        laid.mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR,
      );
      up.step = 1;
      return false;
    }
    if (up.step === 1) {
      this.clearLevels(renderer, t, 0, 1);
      up.step = up.levels > 1 ? 2 : 3;
      return false;
    }
    if (up.step === 2) {
      this.clearLevels(renderer, t, 1, up.levels);
      up.step = 3;
      return false;
    }
    if (up.step === 3) {
      state.bindTexture(gl.TEXTURE_2D, t);
      // As three.js sends a DataTexture's pixels: as they are, rows packed.
      state.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      state.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      state.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
      state.pixelStorei(gl.UNPACK_ROW_LENGTH, 0);
      state.pixelStorei(gl.UNPACK_SKIP_PIXELS, 0);
      state.pixelStorei(gl.UNPACK_SKIP_ROWS, 0);
      let sent = 0;
      while (up.next < laid.items.length) {
        const { r, x, y } = laid.items[up.next];
        if (!r.pixels || r.w <= 0 || r.h <= 0) {
          up.next++;
          up.row = 0;
          continue;
        }
        const rows = Math.min(
          r.h - up.row,
          Math.max(1, Math.floor(SLICE_BYTES / (r.w * 4))),
        );
        gl.texSubImage2D(
          gl.TEXTURE_2D,
          0,
          x,
          y + up.row,
          r.w,
          rows,
          gl.RGBA,
          gl.UNSIGNED_BYTE,
          new Uint8Array(r.pixels, up.row * r.w * 4, rows * r.w * 4),
        );
        up.row += rows;
        if (up.row >= r.h) {
          up.next++;
          up.row = 0;
        }
        sent += rows * r.w * 4;
        if (sent >= bytes) return false;
      }
      up.step = laid.mip ? 4 : 5;
      return false;
    }
    if (up.step === 4) {
      state.bindTexture(gl.TEXTURE_2D, t);
      gl.generateMipmap(gl.TEXTURE_2D);
      up.step = 5;
      return false;
    }
    this.upload = null;
    this.show(laid, new ExternalTexture(t), t);
    return true;
  }

  /**
   * Each level of a texture just made cleared on the GPU, to the zeros it
   * holds: a WebGL texture reads as zeros until it is written, and a level
   * first written in part was zeroed whole in the GPU's process before that
   * first slice (session 101: a flush of 28 ms there for a set of the long
   * lens, a late frame); cleared here, it is written whole by the GPU.
   */
  private clearLevels(
    renderer: WebGLRenderer,
    texture: WebGLTexture,
    from: number,
    to: number,
  ): void {
    const gl = renderer.getContext() as WebGL2RenderingContext;
    const state = renderer.state;
    const target = renderer.getRenderTarget();
    if (!this.fb) this.fb = gl.createFramebuffer();
    state.bindFramebuffer(gl.FRAMEBUFFER, this.fb);
    state.buffers.color.setMask(true);
    state.buffers.color.setClear(0, 0, 0, 0, false);
    state.disable(gl.SCISSOR_TEST);
    for (let level = from; level < to; level++) {
      gl.framebufferTexture2D(
        gl.FRAMEBUFFER,
        gl.COLOR_ATTACHMENT0,
        gl.TEXTURE_2D,
        texture,
        level,
      );
      gl.clear(gl.COLOR_BUFFER_BIT);
    }
    gl.framebufferTexture2D(
      gl.FRAMEBUFFER,
      gl.COLOR_ATTACHMENT0,
      gl.TEXTURE_2D,
      null,
      0,
    );
    // Three's own framebuffer and viewport back (its state knows ours).
    renderer.setRenderTarget(target);
  }

  /** A set begun and not yet shown let go. */
  private cancel(): void {
    if (this.upload?.texture) this.gl?.deleteTexture(this.upload.texture);
    this.upload = null;
  }

  /** A set's layout: packed on one texture in rows, a quad each. */
  private layout(list: readonly BoardDrawing[], eye: V3, mip: boolean): Laid {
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
    const n = sorted.length;
    const position = new Float32Array(n * 12);
    const uv = new Float32Array(n * 8);
    const anchor = new Float32Array(n * 12);
    const life = new Float32Array(n * 12);
    const index = new Uint16Array(n * 6);
    const items: Laid["items"] = [];
    sorted.forEach((d, i) => {
      const r = d.reply;
      const p = places[i];
      // Her idle life as this eye sees it: a roll about her length shows
      // as a turn in the board's plane by the cosine of her length's angle
      // to the eye's line, a pitch by its sine.
      const l = r.life;
      const toShip = [d.at[0] - eye[0], d.at[2] - eye[2]];
      const tl = Math.hypot(toShip[0], toShip[1]) || 1;
      const h = (l?.heading ?? 0) * RAD;
      const along = (Math.sin(h) * toShip[0] - Math.cos(h) * toShip[1]) / tl;
      const across = (Math.cos(h) * toShip[0] + Math.sin(h) * toShip[1]) / tl;
      for (let k = 0; k < 4; k++) {
        anchor.set(d.at, i * 12 + k * 3);
        life.set(
          l ? [l.phase, l.roll * along, PITCH * across] : [0, 0, 0],
          i * 12 + k * 3,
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
      items.push({ r, x: p.x, y: p.y, at: d.at, basis: [rx, rz, ux, uy, uz] });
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
    return {
      W,
      H,
      mip,
      items,
      position,
      uv,
      anchor,
      life,
      index,
      slots: Int32Array.from(list, (d) => sorted.indexOf(d)),
    };
  }

  /** A set shown: its quads and its texture in place of the last. */
  private show(laid: Laid, texture: Texture, own: WebGLTexture | null): void {
    this.kept = { items: laid.items, boxes: null };
    // For `shift`: the laid corners and anchors, and each drawing's slot by
    // its place in the list given.
    this.laid = laid.position.slice();
    this.laidAnchor = laid.anchor.slice();
    this.slots = laid.slots;
    this.geometry.setAttribute(
      "position",
      new BufferAttribute(laid.position, 3),
    );
    this.geometry.setAttribute("uv", new BufferAttribute(laid.uv, 2));
    this.geometry.setAttribute("aAnchor", new BufferAttribute(laid.anchor, 3));
    this.geometry.setAttribute("aLife", new BufferAttribute(laid.life, 3));
    this.geometry.setIndex(new BufferAttribute(laid.index, 1));

    this.texture?.dispose();
    if (this.glTexture) this.gl?.deleteTexture(this.glTexture);
    this.texture = texture;
    this.glTexture = own;
    this.material.uniforms.uMap.value = texture;
    this.width = laid.W;
    this.height = laid.H;
    this.bytes = Math.round(laid.W * laid.H * 4 * (laid.mip ? 4 / 3 : 1));
    this.object.visible = laid.items.length > 0;
  }

  private laid: Float32Array | null = null;
  private laidAnchor: Float32Array | null = null;
  private slots: Int32Array | null = null;

  /**
   * Moves each laid drawing on the water from the place it was laid at (the
   * scene's stage, A3: the far ships keep their way between two drawings
   * made for them): `offsets` holds an x and a z, world m, for each drawing
   * in the order of the list given to `lay`. Nothing is allocated.
   */
  shift(offsets: Float32Array): void {
    const laid = this.laid;
    const anchors = this.laidAnchor;
    const slots = this.slots;
    if (!laid || !anchors || !slots) return;
    const position = this.geometry.getAttribute("position") as BufferAttribute;
    const anchor = this.geometry.getAttribute("aAnchor") as BufferAttribute;
    const p = position.array as Float32Array;
    const a = anchor.array as Float32Array;
    for (let i = 0; i < slots.length; i++) {
      const s = slots[i];
      const dx = offsets[i * 2];
      const dz = offsets[i * 2 + 1];
      for (let k = 0; k < 4; k++) {
        const o = s * 12 + k * 3;
        p[o] = laid[o] + dx;
        p[o + 2] = laid[o + 2] + dz;
        a[o] = anchors[o] + dx;
        a[o + 2] = anchors[o + 2] + dz;
      }
    }
    position.needsUpdate = true;
    anchor.needsUpdate = true;
  }

  /**
   * For the checks (`expects-steps.mjs`): each drawing's opaque part as the
   * camera lays it now, CSS px (left, top, right, bottom), in the order of
   * the list given to `lay` (null where nothing of it is drawn). Its pixels'
   * box is found once a set, when first asked; the site never asks.
   */
  opaqueBoxes(
    camera: Camera,
    width: number,
    height: number,
  ): ([number, number, number, number] | null)[] {
    const kept = this.kept;
    const slots = this.slots;
    const laid = this.laid;
    if (!kept || !slots || !laid) return [];
    if (!kept.boxes)
      kept.boxes = kept.items.map(({ r }) => {
        if (!r.pixels) return null;
        const px = new Uint8Array(r.pixels);
        let l = r.w;
        let t = r.h;
        let rt = -1;
        let b = -1;
        for (let j = 0; j < r.h; j++)
          for (let i = 0; i < r.w; i++)
            if (px[(j * r.w + i) * 4 + 3] > 24) {
              if (i < l) l = i;
              if (i > rt) rt = i;
              if (j < t) t = j;
              if (j > b) b = j;
            }
        return rt < 0 ? null : [l, t, rt + 1, b + 1];
      });
    const position = this.geometry.getAttribute("position") as BufferAttribute;
    const now = position.array as Float32Array;
    const v = new Vector3();
    return Array.from(slots, (s) => {
      const box = kept.boxes?.[s];
      const item = kept.items[s];
      if (!box || !item) return null;
      const { r, at, basis } = item;
      const [rx, rz, ux, uy, uz] = basis;
      // Her shift on the water since she was laid.
      const dx = now[s * 12] - laid[s * 12];
      const dz = now[s * 12 + 2] - laid[s * 12 + 2];
      let l = Number.POSITIVE_INFINITY;
      let t = Number.POSITIVE_INFINITY;
      let rt = Number.NEGATIVE_INFINITY;
      let b = Number.NEGATIVE_INFINITY;
      for (const [px, py] of [
        [box[0], box[1]],
        [box[2], box[1]],
        [box[2], box[3]],
        [box[0], box[3]],
      ]) {
        const a = (px - r.ox) / r.k;
        const c = (r.oy - py) / r.k;
        v.set(
          at[0] + dx + rx * a + ux * c,
          at[1] + uy * c,
          at[2] + dz + rz * a + uz * c,
        );
        v.project(camera);
        const sx = (v.x * 0.5 + 0.5) * width;
        const sy = (0.5 - v.y * 0.5) * height;
        l = Math.min(l, sx);
        rt = Math.max(rt, sx);
        t = Math.min(t, sy);
        b = Math.max(b, sy);
      }
      return [l, t, rt, b];
    });
  }

  dispose(): void {
    this.cancel();
    this.geometry.dispose();
    this.material.dispose();
    this.texture?.dispose();
    if (this.glTexture) this.gl?.deleteTexture(this.glTexture);
    this.glTexture = null;
    if (this.fb) this.gl?.deleteFramebuffer(this.fb);
    this.fb = null;
  }
}
