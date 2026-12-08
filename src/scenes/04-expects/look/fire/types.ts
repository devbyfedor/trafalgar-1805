import type { Group, Object3D, PerspectiveCamera } from "three";
import type { LookType } from "@/scenes/03-fleets/look/types";
import type { Painting } from "../paint";

/**
 * The fire of scene 4 (A2 part 2b): the layers the stage lays over the
 * ships and the sea, the smoke and the shot's splashes. The Victory's
 * damage is not a layer: it is her own geometry (`../damage.ts`,
 * `BuiltShip.setMinute`).
 *
 * The brief's rule (`<concept>`, "Idle life and the scroll"): everything
 * the story shows is a function of the scroll position. Here that position
 * is the fleet minute (minutes after 11.40, with its fraction): a layer
 * shows at a minute what the schedule (`schedule.ts`) and the chronology
 * (`../chrono.ts`) give for that minute and nothing else, so one minute is
 * always one frame and scrolling back plays the fire backwards. Only the
 * idle life (a slow billow, the swell under a ring of foam) reads the idle
 * clock, and with that clock held the frame is the same to the bit.
 */
export interface FireLayer {
  /** What the stage adds to its scene: world space (`../space.ts`), the Victory's middle at the origin. */
  readonly object: Object3D;
  /**
   * The fleet minute shown. A pure function: no state is carried from one
   * call to the next but the minute itself, and nothing is allocated (the
   * stage of A3 calls it every frame of a scroll).
   */
  set(minute: number): void;
  /** Once a frame, after `set`: the idle second and the frame's camera. Nothing is allocated. */
  update(time: number, camera: PerspectiveCamera): void;
  /** Bytes on the GPU (buffers and textures). */
  readonly bytes: number;
  /** A line for the lab's panel: what is drawn at this minute (how many puffs, splashes). */
  readonly figures: string;
  dispose(): void;
}

/** What the stage gives a layer when it builds it. */
export interface FireContext {
  /** The painting: the noon's light, its uniforms, the air (`../paint.ts`). */
  painting: Painting;
  /** The sea's surface at a world point and an idle second, m (0 where the stage has no sea). */
  heightAt(x: number, z: number, time: number): number;
}

/** A ship built as geometry, as a layer laid on her finds her. */
export interface FireShip {
  id: string;
  /** Her geometry's group: its own space is ship space (x from her aft perpendicular, y up, z to starboard). */
  object: Group;
  type: LookType;
}

/** What the stage gives the layers laid on its ships: the Victory ("victory") and the ships near her built as geometry, by roster id. */
export interface FireAccess extends FireContext {
  ships: ReadonlyMap<string, FireShip>;
}

/** A layer laid in a ship's own space (splinters, parted ropes, a stern's wreck). */
export interface ShipLayer extends FireLayer {
  /** The ship whose space it is laid in (roster id, "victory"). */
  readonly on: string;
}
