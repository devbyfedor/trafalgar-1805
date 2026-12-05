import type { ComponentType } from "react";
import { Scene01Dawn } from "./01-dawn/Scene01Dawn";
import { Scene02Road } from "./02-road/Scene02Road";
import { Scene03 } from "./03-fleets/Scene03";
import { Scene04Expects } from "./04-expects/Scene04Expects";

/**
 * Scenes in story order. The Experience renders them one after another; each
 * scene owns its pin, timeline and idle loops. Scene 1 hands over to scene 2
 * through overlapping pins, scene 2 to scene 3 through the tail of its
 * pin, and scene 3 to scene 4 through the last screens of that tail
 * (scenes/handoff.ts). The closing card (ToBeContinued) follows the last
 * scene.
 */
export interface SceneDefinition {
  id: string;
  /** Roman numeral of the chapter. */
  chapter: string;
  title: string;
  Component: ComponentType;
}

export const scenes: readonly SceneDefinition[] = [
  { id: "dawn", chapter: "I", title: "Dawn", Component: Scene01Dawn },
  {
    id: "road",
    chapter: "II",
    title: "The road to Trafalgar",
    Component: Scene02Road,
  },
  {
    id: "fleets",
    chapter: "III",
    title: "The fleets and the plan",
    Component: Scene03,
  },
  {
    id: "expects",
    chapter: "IV",
    title: "England expects",
    Component: Scene04Expects,
  },
];
