import {
  DoubleSide,
  GLSL3,
  Mesh,
  type Object3D,
  type PerspectiveCamera,
  PlaneGeometry,
  ShaderMaterial,
} from "three";
import { PAINT_GLSL, type Painting } from "../paint";

/**
 * The sea at noon: a stand-in until the sea's own layer lands (A2 part 1):
 * a flat plane in the sea's colour, toward the haze far off.
 */
export class NoonSea {
  readonly object: Object3D;
  private readonly mesh: Mesh;

  constructor(painting: Painting) {
    const g = new PlaneGeometry(60000, 60000, 1, 1);
    g.rotateX(-Math.PI / 2);
    const m = new ShaderMaterial({
      glslVersion: GLSL3,
      uniforms: painting.uniforms,
      vertexShader: /* glsl */ `
        out vec3 vWorld;
        void main() {
          vec4 w = modelMatrix * vec4(position, 1.0);
          vWorld = w.xyz;
          gl_Position = projectionMatrix * viewMatrix * w;
        }`,
      fragmentShader: /* glsl */ `
        ${PAINT_GLSL}
        in vec3 vWorld;
        out vec4 outColour;
        void main() {
          float dist = distance(vWorld, cameraPosition);
          vec3 c = toLinear(vec3(0.16, 0.36, 0.5));
          c = mix(c, uHazeCol, 1.0 - exp(-dist / 9000.0));
          outColour = vec4(toSrgb(c), 1.0);
        }`,
      side: DoubleSide,
    });
    this.mesh = new Mesh(g, m);
    this.mesh.frustumCulled = false;
    this.object = this.mesh;
  }

  /** Once a frame, before the render: the idle clock's seconds and the camera. */
  update(_time: number, camera: PerspectiveCamera): void {
    this.mesh.position.set(camera.position.x, 0, camera.position.z);
  }

  /** The sea's height at a world point, m (for a ship's heave). */
  heightAt(_x: number, _z: number, _time: number): number {
    return 0;
  }

  /** Bytes it holds on the GPU. */
  get bytes(): number {
    return 0;
  }

  dispose(): void {
    this.mesh.geometry.dispose();
    (this.mesh.material as ShaderMaterial).dispose();
  }
}
