import { Group, type Object3D, type PerspectiveCamera } from "three";
import type { FireContext, FireLayer } from "./types";

/**
 * The round shot striking the swell about the Victory: the splashes of `schedule.ts`'s shots at her, as they stand at a fleet minute.
 *
 * A stub of the lead's (A2 part 2b), for the seam with the stage: the
 * helper's piece replaces its body and keeps its shape (`types.ts`).
 */
export class NoonSplashes implements FireLayer {
  readonly object: Object3D = new Group();
  readonly bytes = 0;
  figures = "";

  constructor(readonly context: FireContext) {}

  set(_minute: number): void {}

  update(_time: number, _camera: PerspectiveCamera): void {}

  dispose(): void {}
}
