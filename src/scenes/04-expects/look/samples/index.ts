import { BROADSIDE_AHEAD, BROADSIDE_ASTERN, BROADSIDE_BOW } from "./broadside";
import type { StageSample } from "./types";
import { UNDER_FIRE_DENSE, UNDER_FIRE_LIGHT } from "./underFire";

/** The lab's samples of session 97 by their ids (`?sample=`): beat 4 under fire, and the first broadside from three eyes. */
export const SAMPLES: Readonly<Record<string, StageSample>> = {
  [UNDER_FIRE_LIGHT.id]: UNDER_FIRE_LIGHT,
  [UNDER_FIRE_DENSE.id]: UNDER_FIRE_DENSE,
  [BROADSIDE_AHEAD.id]: BROADSIDE_AHEAD,
  [BROADSIDE_ASTERN.id]: BROADSIDE_ASTERN,
  [BROADSIDE_BOW.id]: BROADSIDE_BOW,
};

export type { StageSample } from "./types";
