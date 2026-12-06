import {
  BROADSIDE_BOW,
  BROADSIDE_GLIDE,
  BROADSIDE_LEE,
  broadsideAt,
} from "./broadside";
import type { StageSample } from "./types";
import { UNDER_FIRE_DENSE, UNDER_FIRE_LIGHT } from "./underFire";

/** The lab's samples of session 97 by their ids (`?sample=`): beat 4 under fire, and the first broadside from three eyes. */
export const SAMPLES: Readonly<Record<string, StageSample>> = {
  [UNDER_FIRE_LIGHT.id]: UNDER_FIRE_LIGHT,
  [UNDER_FIRE_DENSE.id]: UNDER_FIRE_DENSE,
  [BROADSIDE_LEE.id]: BROADSIDE_LEE,
  [BROADSIDE_BOW.id]: BROADSIDE_BOW,
  [BROADSIDE_GLIDE.id]: BROADSIDE_GLIDE,
};

/** The sample an address names: one of the listed, or the broadside from an eye tried (`?sample=b7-spot&spot=`). */
export function sampleOf(
  id: string | null,
  spot: string | null,
): StageSample | undefined {
  if (id === "b7-spot" && spot) return broadsideAt(spot);
  return id ? SAMPLES[id] : undefined;
}

export type { StageSample } from "./types";
