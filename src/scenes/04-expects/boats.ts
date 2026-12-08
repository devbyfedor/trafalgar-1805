import { Group, Mesh } from "three";
import { makeParts } from "./look/builders";
import { buildSeaBoats } from "./look/hull/boats";
import { makeKit } from "./look/hull/kit";
import type { Painting } from "./look/paint";
import { SHADOW_LAYER } from "./look/ship";
import {
  BOATS_TOWED,
  type SeaBoats,
  VICTORY_TYPE,
  type VictoryState,
} from "./look/victory";

/**
 * The Victory's two sea boats by the minute (A3 part 2): in the quarter
 * davits by the poop until about 12.05, then lowered and towed astern on
 * their painters (Beatty; history-notes, "The Victory at noon", her boats).
 * Her own build leaves them out (`seaBoats: "apart"`); each way of carrying
 * them is built once, as her hull builds them, and the minute shows one.
 * In her ship space; nothing allocated when the minute is set.
 */
export class VictoryBoats {
  readonly object = new Group();
  private readonly davits: Group;
  private readonly towed: Group;
  private readonly disposers: (() => void)[] = [];

  constructor(painting: Painting, state: VictoryState) {
    this.davits = this.make(painting, state, "davits");
    this.towed = this.make(painting, state, "towed");
    this.object.add(this.davits, this.towed);
  }

  private make(painting: Painting, state: VictoryState, way: SeaBoats): Group {
    const parts = makeParts();
    buildSeaBoats(makeKit(parts, VICTORY_TYPE, { ...state, seaBoats: way }));
    const group = new Group();
    group.visible = false;
    if (parts.solid.triangles > 0) {
      const g = parts.solid.build();
      const mat = painting.surface(null, false);
      const mesh = new Mesh(g, mat);
      mesh.layers.enable(SHADOW_LAYER);
      group.add(mesh);
      this.disposers.push(() => {
        g.dispose();
        mat.dispose();
      });
    }
    if (parts.lines.segments > 0) {
      const g = parts.lines.build();
      const mat = painting.lines(false);
      const mesh = new Mesh(g, mat);
      mesh.frustumCulled = false;
      mesh.renderOrder = 10;
      group.add(mesh);
      this.disposers.push(() => {
        g.dispose();
        mat.dispose();
      });
    }
    return group;
  }

  /** Her boats at a fleet minute (after 11.40). */
  setMinute(minute: number): void {
    const towed = minute >= BOATS_TOWED;
    this.davits.visible = !towed;
    this.towed.visible = towed;
  }

  dispose(): void {
    for (const d of this.disposers) d();
  }
}
