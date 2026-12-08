/**
 * The handoffs between scenes: from scene 1 to scene 2, and (below) from
 * scene 2 to scene 3.
 *
 * From scene 1 to scene 2 (docs/decisions.md, "Scene 2, Stage
 * B", "The transition from scene 1"). Scene 1's pin runs on for
 * HANDOFF_LENGTH viewport heights after its own choreography ends, and
 * scene 2's pin starts where scene 1's does, so both stages are pinned
 * together, scene 1 on top. Over that stretch scene 2 fades scene 1's
 * painted layers to reveal the chart underneath, and moves scene 1's own
 * Victory onto her glyph. Scene 1's timeline never touches the wrappers
 * listed here, so each has one owner.
 */

import type { RoadStage } from "./02-road/stage";

/** Viewport heights both pins share. */
export const HANDOFF_LENGTH = 2.5;

/**
 * The handoff from scene 2 to scene 3 (docs/decisions.md, "Scene 3, A4 part
 * 1", "The join"). Scene 2's pin runs on for FLEETS_LENGTH viewport heights
 * after its own story ends, its last frame's chart and text held in place;
 * scene 3's stage sticks over it through that stretch, and scene 3's
 * director draws the same chart on from scene 2's last frame through scene
 * 2's own stage. One scrubbed scroll serves both: scene 2's pin turns it
 * into its p up to the story's end and into scene 3's screens after it
 * (`roadHandoff.screens`), so the two never run at once and the frame at
 * the join is the same from either side.
 */

/** Scene 3's own scroll, viewport heights (scenes/03-fleets/beats.ts has its beats). */
export const FLEETS_STORY = 18;

/**
 * Scene 4's join (docs/decisions.md, "Scene 4, stage A: A3 part 1", "The
 * join"): screens of scene 2's pin past scene 3's story, through which the
 * chart stands held at scene 3's last frame (scene 3's director draws it
 * so, `director.ts`, `draw`) and scene 4's stage, stuck over it, takes
 * over: first nothing of its own (the frame is scene 3's last, to the
 * pixel), then its chapter marker, then its painting coming in over the
 * chart from the chart's own view ("the chart comes alive"). By the
 * stretch's end the painting covers the chart wholly, and the pin lets the
 * chart go under it.
 */
export const EXPECTS_JOIN = 1.6;

/**
 * Scene 2's pin's tail, viewport heights: scene 3's screens, then scene
 * 4's join. (The name is scene 2's, which reads it for its tail.)
 */
export const FLEETS_LENGTH = FLEETS_STORY + EXPECTS_JOIN;

/**
 * The join: scene 3's first screens, through which the frame is scene 2's
 * last, drawn (and left standing) by scene 2's own loop exactly as it
 * draws and leaves it at its end; scene 3's director draws only past them.
 */
export const FLEETS_JOIN = 0.6;

/** Scene 3's elements that scene 4 takes over during its join. */
export const FLEETS_HANDOFF = {
  section: "[data-scene=fleets]",
  /** Its chapter marker's box (with its scrim); scene 4 fades it as scene 3 fades scene 2's. */
  chapter: "[data-el=chapter-box]",
} as const;

/** Scene 2's elements that scene 3 takes over during the handoff. */
export const ROAD_HANDOFF = {
  section: "[data-scene=road]",
  /** Its chapter marker; scene 3 fades the box it stands in, which scene 2's timeline never touches. */
  chapter: "[data-el=chapter]",
  /** Its card (the date line and the captions); scene 3 swaps its own in over it, which scene 2's timeline never touches as a whole. */
  card: "[data-el=card]",
} as const;

/** What scene 3 gives scene 2's frame loop to call. */
export interface FleetsTakeover {
  /** Draws scene 3's frame at `screens` of its scroll (past the join, FLEETS_JOIN), at gsap.ticker's time. */
  draw(screens: number, time: number): void;
  /** Called each frame scene 2 draws of its own, with its p: scene 3 makes ready as the reader nears its end. */
  near(p: number): void;
}

/** The live handoff: written by scene 2's pin and loop, read by scene 3. */
export const roadHandoff: {
  /** Screens of scroll past scene 2's story, as scrubbed (0 within it). */
  screens: number;
  /** Scene 2's p as it draws it (1 past its story). */
  p: number;
  /** Scene 2's stage once it runs (null before, and where the chart can't run). */
  stage: RoadStage | null;
  /** Called when the stage comes or goes. */
  onStage: ((stage: RoadStage | null) => void) | null;
  takeover: FleetsTakeover | null;
  /** True while a check of scene 3's draws its own frames: scene 2's loop stands by. */
  held: boolean;
  /**
   * Screens scene 2's pin runs on past its own story for scene 3:
   * FLEETS_LENGTH while scene 3 can run (on the chart, or as its stills
   * where the chart can't: `stills`), 0 once it can't (scene 3 failed to
   * start). Then the closing card follows scene 2's last frame as it did
   * before scene 3 (stage A's review, 2.1). Written by scene 2.
   */
  tail: number;
  /** Set by scene 2 while its pin runs: ends the pin with scene 2's own story (`tail` 0), for scene 3 to call when it can't start. */
  endTail: (() => void) | null;
  /**
   * Scene 2 has gone to its stills (WebGL unavailable, or its context lost
   * for good): scene 3 shows as its own stills under its own text through
   * the pin's tail, which scene 2 keeps for it (03-fleets/layers/
   * FleetsStills.tsx). Written by scene 2; never set while the chart runs.
   */
  stills: boolean;
  /** Called when scene 2 goes to its stills (set by scene 3, which may not have mounted yet: it reads `stills` too). */
  onStills: (() => void) | null;
} = {
  screens: 0,
  p: 0,
  stage: null,
  onStage: null,
  takeover: null,
  held: false,
  tail: FLEETS_LENGTH,
  endTail: null,
  stills: false,
  onStills: null,
};

/** Scene 1's elements that scene 2 takes over during the handoff. */
export const DAWN_HANDOFF = {
  /** The pinned stage; its background fades with the art. */
  section: "[data-scene=dawn]",
  /** Painted layers that fade to reveal the chart (Victory stays). */
  layers: [
    "[data-el=sky]",
    "[data-el=sun]",
    "[data-el=enemy]",
    "[data-el=haze-back]",
    "[data-el=sea-back]",
    "[data-el=sea-front]",
    "[data-el=haze-front]",
    "[data-el=glitter]",
  ],
  /** Scene 1's text, which gives way to scene 2's. */
  text: ["[data-el=chapter]", "[data-el=card]", "[data-el=scrim]"],
  /** Victory's box: moved and scaled onto her glyph, clipped at her waterline. */
  victory: "[data-el=hull-box]",
} as const;
