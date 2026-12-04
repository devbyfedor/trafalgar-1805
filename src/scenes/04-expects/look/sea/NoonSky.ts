import {
  BufferAttribute,
  BufferGeometry,
  GLSL3,
  Mesh,
  type Object3D,
  type PerspectiveCamera,
  ShaderMaterial,
} from "three";
import { PAINT_GLSL, type Painting } from "../paint";

/**
 * The sky at noon: a stand-in until the sky's own layer lands (A2 part 1):
 * the haze's colour at the horizon rising to a pale blue, drawn behind
 * everything.
 */
export class NoonSky {
  readonly object: Object3D;
  private readonly mesh: Mesh;

  constructor(painting: Painting) {
    const g = new BufferGeometry();
    g.setAttribute(
      "position",
      new BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3),
    );
    const m = new ShaderMaterial({
      glslVersion: GLSL3,
      uniforms: painting.uniforms,
      vertexShader: /* glsl */ `
        out vec3 vDir;
        void main() {
          vec4 far = inverse(projectionMatrix) * vec4(position.xy, 1.0, 1.0);
          vDir = mat3(inverse(viewMatrix)) * (far.xyz / far.w);
          gl_Position = vec4(position.xy, 1.0, 1.0);
        }`,
      fragmentShader: /* glsl */ `
        ${PAINT_GLSL}
        in vec3 vDir;
        out vec4 outColour;
        void main() {
          vec3 d = normalize(vDir);
          float up = clamp(d.y, 0.0, 1.0);
          vec3 zenith = toLinear(vec3(0.36, 0.55, 0.78));
          vec3 c = mix(uHazeCol, zenith, pow(up, 0.55));
          outColour = vec4(toSrgb(c), 1.0);
        }`,
      depthTest: false,
      depthWrite: false,
    });
    this.mesh = new Mesh(g, m);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = -10;
    this.object = this.mesh;
  }

  /** Once a frame, before the render. */
  update(_time: number, _camera: PerspectiveCamera): void {}

  get bytes(): number {
    return 0;
  }

  dispose(): void {
    this.mesh.geometry.dispose();
    (this.mesh.material as ShaderMaterial).dispose();
  }
}
