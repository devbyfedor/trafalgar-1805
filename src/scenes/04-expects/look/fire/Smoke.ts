import { Group, type Object3D, type PerspectiveCamera } from "three";
import type { FireContext, FireLayer } from "./types";

/**
 * The powder smoke of the scene's hour, painted: every gun's and every broadside's of `schedule.ts`, as it stands at a fleet minute.
 *
 * A stub of the lead's (A2 part 2b), for the seam with the stage: the
 * helper's piece replaces its body and keeps its shape (`types.ts`).
 */
export class NoonSmoke implements FireLayer {
  readonly object: Object3D = new Group();
  readonly bytes = 0;
  figures = "";

  constructor(readonly context: FireContext) {}

  set(_minute: number): void {}

  update(_time: number, _camera: PerspectiveCamera): void {}

  dispose(): void {}
}
