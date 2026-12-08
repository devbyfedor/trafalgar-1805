import { Vector4 } from "three";
import { expectsClock } from "./beats";
import { chartView, ExpectsCamera } from "./camera";
import { victoryAt } from "./look/chrono";
import { nearSwaps, nearSwapsSteps } from "./nearSwap";
import type { SliceLog, Steps } from "./slices";
import { ExpectsStage, type StageView } from "./stage";

/**
 * Scene 4's director (A3 part 1): its stage (`stage.ts`) and its camera
 * (`camera.ts`) by the scroll. A frame at a screen of the scroll: the fleet
 * minute by the clock (`beats.ts`), her head then, the camera's view about
 * her, the stage set and drawn at the ticker's time. It loads as a chunk of
 * its own (the component imports it when the reader nears scene 3's end)
 * and makes its stage a piece at a time (`ExpectsStage.prepare`).
 */
export class ExpectsDirector {
  readonly stage: ExpectsStage;
  readonly camera: ExpectsCamera;
  private readonly view: StageView = {
    eye: [0, 0, 0],
    look: 0,
    pitch: 0,
    vfov: 40,
    horizon: 0.5,
  };
  /** The screen and the minute last drawn. */
  screens = 0;
  minute = 0;
  /** The aspect the near ships' changes were found for. */
  private swapsFor = Number.NaN;
  private readonly abort = new AbortController();
  private readonly scissor = new Vector4();

  constructor(canvas: HTMLCanvasElement) {
    this.stage = new ExpectsStage(canvas);
    this.camera = new ExpectsCamera(chartView());
    // For the checks (scripts/dev/expects-swap.mjs): the stage's probe of a
    // near ship's change, reached without the scene's hooks.
    if (typeof window !== "undefined") window.__expectsStage = this.stage;
  }

  /**
   * Makes the stage, in slices (`slices.ts`); resolves when it can draw
   * (rejects if disposed first). `log` takes the slices' record.
   */
  prepare(log?: SliceLog): Promise<void> {
    return this.stage.prepare(this.abort.signal, log, () => this.swaps());
  }

  /** The near ships' changes for the frame's aspect, found in steps as the stage is made (`layNearSwaps` finds them again if the aspect changes). */
  private *swaps(): Steps {
    const aspect = this.stage.aspect;
    const swaps = yield* nearSwapsSteps(this.stage.spans, this.camera, aspect);
    this.swapsFor = aspect;
    this.stage.setSwaps(swaps);
  }

  get ready(): boolean {
    return this.stage.ready;
  }

  resize(width: number, height: number, dpr: number): void {
    this.stage.resize(width, height, dpr);
  }

  /** The view at a screen (for the checks: the camera's path without drawing). */
  viewAt(screens: number): StageView {
    const minute = expectsClock(screens);
    return this.camera.viewAt(
      screens,
      victoryAt(minute).heading,
      { eye: [0, 0, 0], look: 0, pitch: 0, vfov: 40, horizon: 0.5 },
      this.stage.aspect,
    );
  }

  /**
   * The near ships' changes from a drawing to geometry, for the frame's
   * aspect (`nearSwap.ts`): found when the stage is first drawn and again
   * when the window's aspect changes, never per frame.
   */
  private layNearSwaps(): void {
    const aspect = this.stage.aspect;
    if (aspect === this.swapsFor) return;
    this.swapsFor = aspect;
    this.stage.setSwaps(nearSwaps(this.stage.spans, this.camera, aspect));
  }

  /** Scene 4's frame at a screen of its scroll, at the idle clock's `time`. */
  draw(screens: number, time: number): void {
    if (!this.stage.ready) return;
    this.layNearSwaps();
    this.screens = screens;
    const minute = expectsClock(screens);
    this.minute = minute;
    this.stage.setMinute(minute);
    this.stage.setScreen(screens);
    this.camera.viewAt(
      screens,
      victoryAt(minute).heading,
      this.view,
      this.stage.aspect,
    );
    this.stage.setView(this.view);
    this.stage.render(time);
  }

  /**
   * The frame drawn unseen once the stage is made: the sun's maps made, the
   * far ships' drawings asked for, everything a frame touches touched once
   * before the reader comes. Its picture is not wanted (the canvas is clear
   * until the join), so the canvas's own pass is cut to one pixel: the
   * maps and the whole frame's painting together were more than the GPU
   * had left of a frame of scene 3's (session 103: a frame of 33 ms as the
   * stage became ready, in one run of three to six).
   */
  warm(time: number): void {
    const renderer = this.stage.renderer;
    const scissor = renderer.getScissor(this.scissor);
    const test = renderer.getScissorTest();
    renderer.setScissor(0, 0, 1, 1);
    renderer.setScissorTest(true);
    try {
      this.draw(0, time);
    } finally {
      renderer.setScissor(scissor);
      renderer.setScissorTest(test);
    }
  }

  dispose(): void {
    this.abort.abort();
    if (typeof window !== "undefined" && window.__expectsStage === this.stage)
      delete window.__expectsStage;
    this.stage.dispose();
  }
}

declare global {
  interface Window {
    /** Scene 4's stage, for the checks of the near ships' change (scripts/dev/expects-swap.mjs). */
    __expectsStage?: ExpectsStage;
  }
}
