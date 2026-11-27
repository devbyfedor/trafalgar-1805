import {
  type BufferGeometry,
  Mesh,
  type Object3D,
  type PerspectiveCamera,
  Vector3,
} from "three";
import type { ChartLayer, FrameInfo } from "@/components/chart";
import type { GlyphDrawn } from "@/components/chart/glyphs/Glyphs";
import {
  type HeadLabelState,
  HeadLabels,
} from "@/components/chart/lettering/HeadLabels";
import type { ScreenText } from "@/components/chart/lettering/Lettering";
import {
  type LineStyle,
  PatternMaterial,
  type Polyline,
  ribbonGeometry,
} from "@/components/chart/lines/ribbon";
import type { CoastField } from "@/components/chart/terrain/coast";
import type { TerrainField } from "@/components/chart/terrain/field";
import { PLAN_INK } from "../beats";
import type { PlanAdmiral, PlanGeometry, PlanStroke } from "./geometry";

/**
 * Nelson's plan in ink over the chart (docs/scene-03-brief.md, "The plan in
 * ink"; docs/decisions.md, "Scene 3, stage B, B1 part 1"; the owner's
 * decisions of 27 November 2026): a line along the allied crescent and two
 * arrows from the heads of the British columns, drawn by the scroll like a
 * pen while the clock stands at 10.30, lettered with the two admirals'
 * names, and gone as the review begins.
 *
 * - **The ink** is the ink of scene 2's tracks on the sea (the chart's pale
 *   ink, `lines/ribbon.ts`, the same material): a thin pen line with no
 *   wash, no shadow, no glow, and no colour of a side. Each stroke has its
 *   own head, so each is drawn in its turn; an arrow's head is two short
 *   strokes drawn after its shaft, never a filled shape. The arrows' shafts
 *   are drawn solid or dashed (`variant`: the owner chooses by eye; the
 *   crescent's line and the arrows' heads are solid in both).
 * - **The lettering** is the admirals' names alone, each by its arrow, in
 *   the chart's lettering under the rules of scene 2's fleet labels
 *   (`lettering/HeadLabels.ts`, an instance of its own, each label judged):
 *   a place with room, the ink read against the chart under it, tall enough
 *   to be read, a least time at a place, hysteresis, a crossfade for any
 *   move. No lettering names a ship.
 * - **What keeps clear of what.** The strokes are laid by the ships
 *   (`geometry.ts`), so none lies on a ship. The names keep clear of every
 *   ship drawn, of the chart's names, of the scene's card and chapter
 *   marker and of the ink itself. The fleets' own labels (scene 2's) are
 *   given the ink's strokes and the names to keep clear of (`screen`,
 *   `names.screen`) from before the pen starts, so a label takes a place off
 *   the ink once and does not move as the ink is drawn.
 *
 * Nothing is allocated in a frame.
 */

export type InkVariant = "solid" | "dashed";

/** The pen, CSS px: scene 2's tracks' (`lines/Track.ts`, the line being sailed). */
const PEN_PX = 1.5;
/** The dashed shafts: the pattern's period and a dash's length on screen, CSS px (`ribbon.ts`: between one and two periods). */
const DASH_PERIOD_PX = 9;
const DASH_PX = 5.5;
/** Half the width a stroke holds against the lettering, CSS px (as a fleet label's own line). */
const HOLD_HALF_PX = 3.5;
/** A stroke is given to the lettering in pieces of about this many of its points. */
const HOLD_POINTS = 4;

const SOLID: LineStyle = {
  pattern: "solid",
  width: PEN_PX,
  period: 1,
  dash: 0,
  wash: [0, 0],
};
const DASHED: LineStyle = {
  pattern: "dashed",
  width: PEN_PX,
  period: DASH_PERIOD_PX,
  dash: DASH_PX,
  wash: [0, 0],
};

const NAMES: Record<PlanAdmiral, string> = {
  collingwood: "Collingwood",
  nelson: "Nelson",
};
/** Each name's sides about its arrow, in order: outside the pair of arrows first. */
const NAME_SLOTS = {
  collingwood: ["below", "above"],
  nelson: ["above", "below"],
} as const;

/**
 * The names' height on the chart, of their own (`HeadSpec.rise`). The plan
 * is seen at a slant of some twenty degrees at Nelson's arrow: lettering
 * lying there shows 0.37 of its height, under the 0.4 to 0.5 at which a
 * judged label has a place, and the labels' rule sent both names to the
 * nearest sea that shows taller, under Collingwood's arrow, Nelson's name
 * with them. Lettered taller on the chart by this much, each name shows by
 * its own arrow about as tall as the fleets' labels do nearer the eye
 * (0.50 of its height at Nelson's arrow, 0.54 at Collingwood's).
 */
const NAME_RISE = 1.35;

const NO_COUNTS = new Float64Array(0);
const NO_TRAIL = new Float64Array(0);

const smooth = (a: number, b: number, x: number): number => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const linear = (a: number, b: number, x: number): number =>
  Math.min(1, Math.max(0, (x - a) / (b - a)));

/** A stroke as the layer draws it: its line in the material, when the pen draws it, and its pieces for the lettering. */
interface Drawn {
  stroke: PlanStroke;
  line: number;
  /** The screens between which the pen draws it, and whether it eases in and out. */
  from: number;
  to: number;
  eased: boolean;
  /** The first of its pieces among the screen's quads, and the points each begins at. */
  first: number;
  cuts: number[];
}

export interface PlanInkOptions {
  variant: InkVariant;
  /** The chart's coast on the CPU and the ships drawn (scene 2's own, for the names' places). */
  coast: CoastField;
  glyphs: readonly GlyphDrawn[];
  /** Lettering the names keep clear of: the chart's names, the scene's card. */
  keepClear: readonly ScreenText[];
}

export class PlanInk implements ChartLayer {
  readonly mesh: Mesh<BufferGeometry, PatternMaterial>;
  /** The admirals' names. */
  readonly names: HeadLabels;
  /** The strokes on screen this frame, a quad a piece, and how firmly each holds: what the fleets' labels keep clear of. */
  readonly screen: ScreenText;
  readonly variant: InkVariant;
  /** The scroll's screen (set each frame before the chart draws). */
  screens = 0;
  /** How firmly the strokes hold their places against the fleets' labels, drawn or not yet (0..1): the stretch the labels show in. */
  hold = 0;
  /** Development and the checks: without the ink (the names stay). */
  hidden = false;
  private readonly drawn: Drawn[] = [];
  private readonly arrows: PlanGeometry["arrows"];
  private readonly quads: Float64Array[] = [];
  private readonly weights: Float64Array;
  private readonly v = new Vector3();
  private readonly a = new Float64Array(2);
  private readonly b = new Float64Array(2);

  constructor(
    field: TerrainField,
    plan: PlanGeometry,
    options: PlanInkOptions,
  ) {
    this.variant = options.variant;
    this.arrows = plan.arrows;
    const add = (
      stroke: PlanStroke,
      from: number,
      to: number,
      eased: boolean,
    ) => {
      const n = stroke.points.length / 2;
      const cuts: number[] = [];
      for (let i = 0; i < n - 1; i += HOLD_POINTS) cuts.push(i);
      cuts.push(n - 1);
      this.drawn.push({
        stroke,
        line: this.drawn.length,
        from,
        to,
        eased,
        first: this.quads.length,
        cuts,
      });
      for (let i = 0; i + 1 < cuts.length; i++)
        this.quads.push(new Float64Array(8).fill(Number.NaN));
    };
    add(plan.line, PLAN_INK.line[0], PLAN_INK.line[1], true);
    for (const arrow of plan.arrows) {
      const [from, to] = PLAN_INK[arrow.id];
      add(arrow.shaft, from, to, true);
      // Its head: one stroke, then the other.
      const half = PLAN_INK.head / 2;
      add(arrow.barbs[0], to, to + half, false);
      add(arrow.barbs[1], to + half, to + PLAN_INK.head, false);
    }
    this.weights = new Float64Array(this.quads.length);
    this.screen = { quads: this.quads, weights: this.weights, count: 0 };

    const material = new PatternMaterial(field, this.drawn.length, 0, {
      lift: false,
    });
    const lines: Polyline[] = this.drawn.map((d) => {
      const p = d.stroke.points;
      const n = p.length;
      return {
        points: p,
        // (Room for the pen and its soft edge.)
        width: PEN_PX + 0.6,
        tag: d.line,
        piece: [-1e9, 1e9, -1, -1],
        // Each end squared to its own stroke, as if the stroke ran on: with
        // no point beyond an end the ribbon takes the end's direction from
        // the end itself, and a stroke's first piece lay askew of it.
        before: [2 * p[0] - p[2], 2 * p[1] - p[3]],
        after: [2 * p[n - 2] - p[n - 4], 2 * p[n - 1] - p[n - 3]],
      };
    });
    const shafts = new Set(plan.arrows.map((arrow) => arrow.shaft));
    for (const d of this.drawn) {
      material.setStyle(
        d.line,
        options.variant === "dashed" && shafts.has(d.stroke) ? DASHED : SOLID,
      );
      material.setState(d.line, -1, 0);
    }
    this.mesh = new Mesh(ribbonGeometry(lines), material);
    this.mesh.name = "plan-ink";
    this.mesh.frustumCulled = false;
    // (With scene 2's tracks.)
    this.mesh.renderOrder = 21;
    this.mesh.visible = false;

    this.names = new HeadLabels(
      field,
      plan.arrows.map((arrow) => ({
        id: arrow.id,
        name: NAMES[arrow.id],
        counts: [],
        slots: NAME_SLOTS[arrow.id],
        judged: true,
        rise: NAME_RISE,
      })),
    );
    this.names.batch.name = "plan-names";
    this.names.setCoast(options.coast);
    this.names.setGlyphs(options.glyphs);
    this.names.setKeepClear([...options.keepClear, this.screen]);
  }

  /** The objects to add to the scene: the ink and the lettering. */
  get objects(): Object3D[] {
    return [this.mesh, ...this.names.objects];
  }

  /** How much of the ink shows at a screen of the scroll (it goes out as the review begins). */
  static shown(screens: number): number {
    return 1 - smooth(PLAN_INK.out[0], PLAN_INK.out[1], screens);
  }

  update(frame: FrameInfo): void {
    const s = this.screens;
    const material = this.mesh.material;
    const shown = PlanInk.shown(s);
    const any = !this.hidden && shown > 0.001 && s > PLAN_INK.line[0];
    this.mesh.visible = any;
    if (any) {
      material.update(frame);
      for (let k = 0; k < this.drawn.length; k++) {
        const d = this.drawn[k];
        const t = d.eased ? smooth(d.from, d.to, s) : linear(d.from, d.to, s);
        // (Nothing of a stroke the pen has not come to: a head at 0 leaves a dot.)
        material.setState(d.line, t > 0 ? t * d.stroke.length : -1, shown);
        material.setInk(d.line, frame.light.inkPale, 1);
      }
    }
    // The strokes on screen, for the lettering: whole from before the pen
    // starts (a label takes a place off the ink once), as long as they hold.
    const hold = Math.max(this.hold, any ? 1 : 0);
    let n = 0;
    if (hold > 0.001) {
      const camera = frame.camera;
      const w = frame.width / frame.dpr;
      const h = frame.height / frame.dpr;
      for (let k = 0; k < this.drawn.length; k++) {
        const d = this.drawn[k];
        const p = d.stroke.points;
        for (let i = 0; i + 1 < d.cuts.length; i++) {
          const q = this.quads[d.first + i];
          const i0 = d.cuts[i] * 2;
          const i1 = d.cuts[i + 1] * 2;
          if (
            !this.see(camera, p[i0], p[i0 + 1], w, h, this.a) ||
            !this.see(camera, p[i1], p[i1 + 1], w, h, this.b)
          ) {
            q[0] = Number.NaN;
            continue;
          }
          const dx = this.b[0] - this.a[0];
          const dy = this.b[1] - this.a[1];
          const l = Math.sqrt(dx * dx + dy * dy) || 1;
          const nx = (-dy / l) * HOLD_HALF_PX;
          const ny = (dx / l) * HOLD_HALF_PX;
          q[0] = this.a[0] + nx;
          q[1] = this.a[1] + ny;
          q[2] = this.b[0] + nx;
          q[3] = this.b[1] + ny;
          q[4] = this.b[0] - nx;
          q[5] = this.b[1] - ny;
          q[6] = this.a[0] - nx;
          q[7] = this.a[1] - ny;
        }
      }
      n = this.quads.length;
    }
    this.weights.fill(hold > 0.001 ? hold : 0);
    this.screen.count = n;
    // The names, each after its arrow, out with the ink.
    for (const arrow of this.arrows) {
      const [from, to] = PLAN_INK.names[arrow.id];
      this.names.set(
        arrow.id,
        arrow.at[0],
        arrow.at[1],
        NO_TRAIL,
        0,
        smooth(from, to, s) * shown,
        NO_COUNTS,
      );
    }
    this.names.update(frame);
  }

  /** Out of the frame (scene 2's frames, the join): the layer is not updated then. */
  hide(): void {
    this.mesh.visible = false;
    this.names.batch.visible = false;
    this.weights.fill(0);
    this.screen.count = 0;
  }

  /**
   * Development and the checks: each stroke as drawn in the last frame, its
   * points on screen up to the pen (CSS px, x and y pairs) and how much of
   * it shows; and the names' states.
   */
  snapshot(frame: FrameInfo): {
    variant: InkVariant;
    penPx: number;
    strokes: { id: string; shown: number; drawn: number; px: number[] }[];
    names: HeadLabelState[];
  } {
    const camera = frame.camera;
    const w = frame.width / frame.dpr;
    const h = frame.height / frame.dpr;
    const shown = this.mesh.visible ? PlanInk.shown(this.screens) : 0;
    const ids = ["line"];
    for (const arrow of this.arrows)
      ids.push(arrow.id, `${arrow.id}-head`, `${arrow.id}-head`);
    return {
      variant: this.variant,
      penPx: PEN_PX,
      strokes: this.drawn.map((d, k) => {
        const t = d.eased
          ? smooth(d.from, d.to, this.screens)
          : linear(d.from, d.to, this.screens);
        const head = t * d.stroke.length;
        const p = d.stroke.points;
        const px: number[] = [];
        let along = 0;
        for (let i = 0; i < p.length && t > 0; i += 2) {
          let x = p[i];
          let y = p[i + 1];
          if (i > 0) {
            const step = Math.hypot(x - p[i - 2], y - p[i - 1]);
            if (along + step > head) {
              const f = step > 0 ? (head - along) / step : 0;
              x = p[i - 2] + (x - p[i - 2]) * f;
              y = p[i - 1] + (y - p[i - 1]) * f;
              if (this.see(camera, x, y, w, h, this.a))
                px.push(this.a[0], this.a[1]);
              break;
            }
            along += step;
          }
          if (this.see(camera, x, y, w, h, this.a))
            px.push(this.a[0], this.a[1]);
        }
        return { id: ids[k], shown, drawn: t, px };
      }),
      names: this.names.snapshot(),
    };
  }

  dispose(): void {
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
    this.names.dispose();
  }

  /** A point on the sea on screen (CSS px) into `out`; false behind the eye. */
  private see(
    camera: PerspectiveCamera,
    x: number,
    y: number,
    w: number,
    h: number,
    out: Float64Array,
  ): boolean {
    const v = this.v.set(x, y, 0).applyMatrix4(camera.matrixWorldInverse);
    if (v.z > -camera.near) return false;
    v.applyMatrix4(camera.projectionMatrix);
    out[0] = (v.x * 0.5 + 0.5) * w;
    out[1] = (0.5 - v.y * 0.5) * h;
    return true;
  }
}
