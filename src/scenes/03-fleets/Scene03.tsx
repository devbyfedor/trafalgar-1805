"use client";

import { FleetsStills } from "./layers/FleetsStills";
import { Scene03Fleets } from "./Scene03Fleets";

/**
 * Scene 3 in the page: the scene itself (over the tail of scene 2's pin,
 * drawn on scene 2's chart, or over its own stills where the chart can't
 * run) and, after it, its stills stacked with their captions, shown with
 * reduced motion only (layers/FleetsStills.tsx), as scene 2's follow its
 * stage (02-road/Scene02Road.tsx).
 */
export function Scene03() {
  return (
    <>
      <Scene03Fleets />
      <FleetsStills variant="stacked" />
    </>
  );
}
