import type { Group } from "three";
import type { V3 } from "@/scenes/03-fleets/look/math";
import type { LookType } from "@/scenes/03-fleets/look/types";
import type { HoleRow } from "../damage";
import type { SmokePlan } from "../fire/smokePlan";
import type { SplashEvent } from "../fire/splashPlan";
import type { FireContext, FireLayer } from "../fire/types";

/**
 * The lab's samples of session 97 (docs/decisions.md, "Scene 4: the end
 * changed, the first broadside is beat 7"): beat 4 under fire and the first
 * broadside, shown in `/lab/expects/` for the owner's eye. Nothing here is
 * built into the scene: the scene's stage (`../../stage.ts`) knows none of
 * it, and the lab's stage (`../stage.ts`) takes a sample only when the
 * address names one (`?sample=`).
 */

/** Where the sample's eye stands at a fleet minute: level, as every frame's. */
export interface SampleView {
  eye: V3;
  /** The true bearing it looks along. */
  look: number;
  vfov: number;
  /** Where the horizon lies down the frame, 0 its top. */
  horizon: number;
}

/** A ship's middle on the water and her head, world space. */
export interface SamplePlace {
  x: number;
  z: number;
  heading: number;
}

/** A ship built as geometry, as a sample's layer finds her. */
export interface SampleShip {
  id: string;
  /** Her geometry's group: its own space is ship space (x from her aft perpendicular, y up, z to starboard). */
  object: Group;
  type: LookType;
  /** Where she stands as the stage is built. */
  place: SamplePlace;
}

export interface SampleAccess extends FireContext {
  /** The Victory ("victory") and the ships near her built as geometry, by roster id. */
  ships: ReadonlyMap<string, SampleShip>;
  /** The minute the stage is built at. */
  minute: number;
}

/** A sample's own layer: the fire's contract, laid in the world or in a ship's own space. */
export interface SampleLayer extends FireLayer {
  /** The ship whose space it is laid in (roster id, "victory"); none: the world. */
  readonly on?: string;
}

export interface StageSample {
  id: string;
  label: string;
  /** Shot holes laid after the plan's own while the Victory is built. */
  holes?: readonly HoleRow[];
  /** The smoke's plan with the sample's masses added. */
  smoke?(): SmokePlan;
  /** The splashes' plan with the sample's strikes added. */
  splashes?(): readonly SplashEvent[];
  layers?(access: SampleAccess): SampleLayer[];
  /** A ship's place at a fleet minute where the sample moves her ("victory", a roster id); null: where the chronology has her. */
  place?(id: string, minute: number): SamplePlace | null;
  /** The eye at a fleet minute; null: the frame's own. */
  view?(minute: number): SampleView | null;
}
