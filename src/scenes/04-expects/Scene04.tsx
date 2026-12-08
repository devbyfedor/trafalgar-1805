"use client";

import { ExpectsStills } from "./layers/ExpectsStills";
import { Scene04Expects } from "./Scene04Expects";

/**
 * Scene 4 in the page: the scene itself (over the last screens of scene 2's
 * pin's tail, then its own; the painting, or its own stills where it can't
 * run) and, after it, its stills stacked with their captions, shown with
 * reduced motion only (layers/ExpectsStills.tsx), as scene 3's follow its
 * stage (03-fleets/Scene03.tsx).
 */
export function Scene04() {
  return (
    <>
      <Scene04Expects />
      <ExpectsStills variant="stacked" />
    </>
  );
}
