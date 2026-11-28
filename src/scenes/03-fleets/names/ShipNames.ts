import type { Object3D } from "three";
import type { ChartLayer, FrameInfo } from "@/components/chart";
import type { GlyphDrawn } from "@/components/chart/glyphs/Glyphs";
import {
  type HeadLabelState,
  HeadLabels,
} from "@/components/chart/lettering/HeadLabels";
import type { ScreenText } from "@/components/chart/lettering/Lettering";
import type { CoastField } from "@/components/chart/terrain/coast";
import type { TerrainField } from "@/components/chart/terrain/field";
import { FLEETS_CAPTIONS, SHIP_NAMES } from "../beats";
import { CLOSE_UPS, closeShare } from "../closeups";

/**
 * The names of the ships of the line on the chart in the review's beat
 * (docs/scene-03-brief.md, "The names"; docs/decisions.md, "Scene 3, stage
 * B: B2 part 1, the ships' names"; the owner's four decisions of 28
 * November 2026): each of the 60 lettered by her as the camera passes along
 * the British columns and along the allied line, spelt as the ships' data
 * module spells her (`names/roll.ts`).
 *
 * - **The lettering** is the chart's, the italic of the fleets' labels, in
 *   the chart's ink, lying on the sea as all the chart's lettering does; it
 *   never stands up to face the eye. It is placed and shown by scene 2's
 *   label engine (`lettering/HeadLabels.ts`, an instance of its own, each
 *   name judged): a place with room, the ink read against the chart's
 *   colour under it, tall enough to be read, a least time at a place,
 *   hysteresis, a crossfade for any move.
 * - **By her own ship.** A name's places are reckoned from a point on the
 *   sea a little toward the eye from her waterline, just clear of her
 *   drawing: under her on screen, where the water is open in a low view.
 *   It keeps clear of every vessel drawn (each by a box about her drawing,
 *   `HULL_*`), of the names before it, of the chart's own names, and of the
 *   scene's card (the date line and every caption) and chapter marker.
 * - **Drawn out by the view's slant.** The review is seen from a ship's
 *   height: the sea meets the eye at six or seven degrees by the nearest
 *   ships and at two or three by the farther column, and lettering lying
 *   on it shows a tenth of its height or less. As "Nelson" in the plan was
 *   lettered taller on the chart by a fifth, a name here is lettered taller
 *   by what the slant at its place takes (`HeadLabels.setLie`, by the
 *   frame), so it shows `SHOW` of its height wherever it stands, up to
 *   `RISE_MOST` times; past that it shows less, and where it would show
 *   under half it has no place (the engine's rule).
 * - **How its line runs** (`NamesLie`). `chart`: east, as every name on the
 *   chart runs, whatever way the eye looks (the owner's decision 2, as
 *   written). `square`: square to the eye's bearing from it, still flat on
 *   the sea, as lettering painted on a road faces who comes along it (a
 *   variant for the owner's eye: the page's `?names=square`). In a view
 *   this low a letter lying on the sea is upright on screen only while its
 *   head points straight away from the eye; turned ten degrees off that it
 *   leans by more than fifty, and the eye passes each ship in under a
 *   second (decisions.md has the figures).
 * - **No name twice in a frame.** A close-up's own ship has no name on the
 *   chart while her caption names her; and through a close-up's glide every
 *   name gives way (the lens is on one ship).
 *
 * A name depends on the frame's camera and the ships' places alone, never
 * on which drawings the painters have ready, so a frame at a point of the
 * scroll has the same names however it was come to. Nothing is allocated
 * in a frame.
 */

/** How a name's line runs on the chart: east as all the chart's lettering, or square to the eye's bearing from it. */
export type NamesLie = "chart" | "square";

/** A ship of the line to be named: her index among the scene's ships, her id and her name as the data module has it. */
export interface NamedShip {
  index: number;
  id: string;
  name: string;
}

/**
 * The names' layer as the director and the checks hold it: the scene's own
 * (`ShipNames`, lying on the chart) or the sample that stands
 * (`StandingNames.ts`).
 */
export interface NamesLayer extends ChartLayer {
  /** How the names lie: "chart", "square", or "upright" (the sample). */
  readonly lie: string;
  screens: number;
  off: boolean;
  readonly objects: Object3D[];
  hide(): void;
  /** The checks: the names' clock held to a step a frame (null: the frame's own time; Infinity: every change at once). */
  setClock(step: number | null): void;
  /** The contrast check: the names out of the frame (true) or back, placed all the same. */
  setHidden(hidden: boolean): void;
  snapshot(frame: FrameInfo): {
    names: HeadLabelState[];
    asked: { id: string; asked: number }[];
    hulls: number[][];
  };
  /** Development: each name's places tried in the last frame. */
  explain(): ReturnType<HeadLabels["explain"]>;
}

/** How much of its own height a name shows, lying on the sea, where the stretch can give it (the fleets' labels in the plan show about half). */
const SHOW = 0.75;
/** The most a name is drawn out on the chart. */
const RISE_MOST = 28;
/**
 * A ship is named while her main truck stands this many ems tall on
 * screen or more, coming in across the band (an em is 13 CSS px at
 * 1280×720: about 28 to 36 px): a name beside a ship smaller than its own
 * letters names nothing.
 */
export const NAMED_FROM_EM: readonly [number, number] = [1.3, 1.8];
/** A ship's foot this far outside the frame, CSS px, and her name is gone (in from the frame's edge). */
export const OUT_PX = 40;
/**
 * A vessel's box as the names keep clear of it. The label engine boxes a
 * ship by the height it is given: 0.6 of it either side of her foot, the
 * whole of it above and 0.15 of it below (`HeadLabels.ts`, SHIP_*). A
 * drawing broadside on is about a truck and a half long from her jib-boom
 * to her spanker boom, so the engine is given her truck and a quarter: her
 * box is then three quarters of her truck either side of her foot, and
 * under a fifth of it below her waterline, where her wash is drawn.
 */
export const HULL_TALL = 1.25;
/** The engine's own shares of that height (`HeadLabels.ts`, SHIP_BELOW) and the far edge of its yield (`Lettering.ts`, YIELD_PX), CSS px. */
export const BOX_BELOW = 0.15;
const YIELD_FAR_PX = 10;
/** A name's nearest edge stands this far under her box's foot on screen, CSS px (past the yield's far edge, so the place nearest her has its whole room). */
const UNDER_PX = YIELD_FAR_PX + 2;
/** A close-up's own ship's name is gone this many screens before her caption comes in, and back as many after it has gone. */
export const OWN_LEAD: readonly [number, number] = [0.15, 0.02];

const NO_COUNTS = new Float64Array(0);
const NO_TRAIL = new Float64Array(0);
const BELOW = ["below"] as const;

const smooth = (a: number, b: number, x: number): number => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** A ship as the layer reads her each frame (the director's own, moved by the clock). */
interface Placed {
  x: number;
  y: number;
}

export interface ShipNamesOptions {
  /** The chart's coast on the CPU (scene 2's own: the ground under a name). */
  coast: CoastField;
  /** Lettering the names keep clear of: the chart's names, the scene's card and chapter marker. */
  keepClear: readonly ScreenText[];
  /** Every vessel of the scene, where the clock has her (world km). */
  ships: readonly Placed[];
  /** Each vessel's main truck over her waterline, world km. */
  trucks: Float32Array;
  /** Scene 2's glyphs as laid this frame, and each vessel's mark among them (-1: none): a far ship shows as her glyph, larger than her own size. */
  glyphs: GlyphDrawn;
  marks: Int32Array;
  lie: NamesLie;
}

export class ShipNames implements NamesLayer {
  /** The names, placed by scene 2's label engine. */
  readonly names: HeadLabels;
  /** The scroll's screen (set each frame before the chart draws). */
  screens = 0;
  /** Measurement only: the layer leaves the frame and does no work (its own cost on alternate frames: `__fleets.bench`, `fleets-bench.mjs AB=names`). */
  off = false;
  readonly lie: NamesLie;
  private readonly line: readonly NamedShip[];
  private readonly ships: readonly Placed[];
  private readonly trucks: Float32Array;
  private readonly glyphs: GlyphDrawn;
  private readonly marks: Int32Array;
  /** Every vessel as the names keep clear of her this frame (the label engine's ships: `HeadLabels.setGlyphs`). */
  private readonly hulls: GlyphDrawn;
  /** Per named ship: the close-up whose caption names her (an index into CLOSE_UPS; -1 none). */
  private readonly ownClose: Int32Array;
  /** Per named ship: how much of her name the layer asked for this frame (the checks). */
  readonly asked: Float32Array;

  constructor(
    field: TerrainField,
    line: readonly NamedShip[],
    options: ShipNamesOptions,
  ) {
    this.line = line;
    this.ships = options.ships;
    this.trucks = options.trucks;
    this.glyphs = options.glyphs;
    this.marks = options.marks;
    this.lie = options.lie;
    const n = options.ships.length;
    this.hulls = {
      x: new Float32Array(n),
      y: new Float32Array(n),
      heading: new Float32Array(n),
      height: new Float32Array(n),
      nominal: new Float32Array(n),
      alpha: new Float32Array(n),
      wakeShare: new Float32Array(n),
      narrow: new Float32Array(n),
    };
    this.ownClose = Int32Array.from(line, (ship) =>
      CLOSE_UPS.findIndex((c) => c.ship === ship.id),
    );
    this.asked = new Float32Array(line.length);
    this.names = new HeadLabels(
      field,
      line.map((ship) => ({
        id: ship.id,
        name: ship.name,
        counts: [],
        slots: BELOW,
        judged: true,
        low: true,
      })),
      // (The sea of the review's low views is too light for the pale ink.)
      { seaInk: "dark", firm: true },
    );
    this.names.batch.name = "ship-names";
    this.names.setCoast(options.coast);
    this.names.setGlyphs([this.hulls]);
    this.names.setKeepClear(options.keepClear);
  }

  /** The objects to add to the scene. */
  get objects(): Object3D[] {
    return this.names.objects;
  }

  /** How far the names show at a screen of the scroll: in the review's beat, and not through a close-up's glide. */
  static shown(screens: number): number {
    let shown =
      smooth(SHIP_NAMES.in[0], SHIP_NAMES.in[1], screens) *
      (1 - smooth(SHIP_NAMES.out[0], SHIP_NAMES.out[1], screens));
    for (let k = 0; k < CLOSE_UPS.length; k++)
      shown *= 1 - closeShare(CLOSE_UPS[k], screens);
    return shown;
  }

  update(frame: FrameInfo): void {
    if (this.off) {
      this.hide();
      return;
    }
    const s = this.screens;
    const shown = ShipNames.shown(s);
    const names = this.names;
    if (shown <= 0.001) {
      // (Each name unseen: the engine forgets its place and draws none.)
      for (let k = 0; k < this.line.length; k++) {
        this.asked[k] = 0;
        names.set(this.line[k].id, 0, 0, NO_TRAIL, 0, 0, NO_COUNTS);
      }
      names.update(frame);
      return;
    }
    const eye = frame.eye;
    const camera = frame.camera;
    const cssPerRadian = frame.pxPerRadian / frame.dpr;
    const W = frame.width / frame.dpr;
    const H = frame.height / frame.dpr;
    // (The engine's em on screen: `HeadLabels.ts`, EM_VH and its bounds.)
    const emPx = Math.min(19, Math.max(12, 0.018 * H));
    const me = camera.matrixWorldInverse.elements;
    const pe = camera.projectionMatrix.elements;
    // Every vessel as the names keep clear of her: her own drawing by her
    // truck's height on screen, or her glyph where that is the larger.
    const hulls = this.hulls;
    const dpr = frame.dpr;
    for (let i = 0; i < this.ships.length; i++) {
      const sh = this.ships[i];
      const dx = sh.x - eye.x;
      const dy = sh.y - eye.y;
      const dist = Math.sqrt(dx * dx + dy * dy + eye.z * eye.z);
      let tall = (HULL_TALL * this.trucks[i] * cssPerRadian * dpr) / dist;
      const m = this.marks[i];
      if (m >= 0 && this.glyphs.alpha[m] >= 0.05)
        tall = Math.max(tall, this.glyphs.height[m]);
      hulls.x[i] = sh.x;
      hulls.y[i] = sh.y;
      hulls.height[i] = tall;
      hulls.alpha[i] = 1;
    }
    for (let k = 0; k < this.line.length; k++) {
      const ship = this.line[k];
      const sh = this.ships[ship.index];
      const dx = sh.x - eye.x;
      const dy = sh.y - eye.y;
      const flat = Math.sqrt(dx * dx + dy * dy);
      const dist = Math.sqrt(flat * flat + eye.z * eye.z);
      const truckPx = (this.trucks[ship.index] * cssPerRadian) / dist;
      let presence =
        shown * smooth(NAMED_FROM_EM[0], NAMED_FROM_EM[1], truckPx / emPx);
      // A close-up's own ship: no name while her caption names her.
      const own = this.ownClose[k];
      if (own >= 0 && presence > 0) {
        const cap = FLEETS_CAPTIONS[CLOSE_UPS[own].id];
        presence *=
          1 -
          smooth(cap[0] - OWN_LEAD[0], cap[0] - OWN_LEAD[1], s) *
            (1 - smooth(cap[3] + OWN_LEAD[1], cap[3] + OWN_LEAD[0], s));
      }
      // Her foot in the frame (a ship not seen is not named).
      if (presence > 0.001 && flat > 1e-6) {
        const vx = me[0] * sh.x + me[4] * sh.y + me[12];
        const vy = me[1] * sh.x + me[5] * sh.y + me[13];
        const vz = me[2] * sh.x + me[6] * sh.y + me[14];
        if (vz > -camera.near) presence = 0;
        else {
          // (A perspective camera's projection: x and y over -z.)
          const px = (((pe[0] * vx + pe[8] * vz) / -vz) * 0.5 + 0.5) * W;
          const py = (0.5 - ((pe[5] * vy + pe[9] * vz) / -vz) * 0.5) * H;
          const out = Math.max(-px, px - W, -py, py - H);
          presence *= 1 - smooth(0, OUT_PX, out);
        }
      } else presence = 0;
      this.asked[k] = presence;
      if (presence <= 0.001) {
        names.set(ship.id, sh.x, sh.y, NO_TRAIL, 0, 0, NO_COUNTS);
        continue;
      }
      // Her name's point on the sea: toward the eye from her waterline by
      // what shows on screen as her box's foot and the yield under it. The
      // sea at `flat` km from under the eye is seen `depression` below the
      // horizon; a little nearer, that much lower on screen.
      const under = BOX_BELOW * HULL_TALL * truckPx + UNDER_PX;
      const depression = Math.atan2(eye.z, flat) + under / cssPerRadian;
      if (!(depression < 1.2)) {
        // (All but under the eye: no name there.)
        names.set(ship.id, sh.x, sh.y, NO_TRAIL, 0, 0, NO_COUNTS);
        this.asked[k] = 0;
        continue;
      }
      const near = eye.z / Math.tan(depression);
      // Away from the eye along the sea (unit), and to the eye's right.
      const ax = dx / flat;
      const ay = dy / flat;
      const hx = eye.x + ax * near;
      const hy = eye.y + ay * near;
      // How its line runs: east, or to the eye's right; and how much of a
      // letter's height the slant leaves there, lying so (the height shown
      // across its line, of the height facing the eye).
      const turn = this.lie === "square" ? Math.atan2(-ax, ay) : 0;
      const sin = Math.sin(depression);
      // (Its line's share along the eye's right, and away from the eye.)
      const along = this.lie === "square" ? 1 : ay;
      const away = this.lie === "square" ? 0 : ax;
      const left = sin / Math.sqrt(along * along + sin * sin * away * away);
      const rise = Math.min(RISE_MOST, Math.max(1, SHOW / left));
      names.setLie(ship.id, turn, rise);
      names.set(ship.id, hx, hy, NO_TRAIL, 0, presence, NO_COUNTS);
    }
    names.update(frame);
  }

  setClock(step: number | null): void {
    this.names.setClock(step);
  }

  setHidden(hidden: boolean): void {
    this.names.setHidden(hidden);
  }

  explain(): ReturnType<HeadLabels["explain"]> {
    return this.names.explain();
  }

  /** Out of the frame (scene 2's frames, the join): the layer is not updated then. */
  hide(): void {
    this.names.batch.visible = false;
    this.names.screen.weights.fill(0);
    this.names.screen.count = 0;
  }

  /** Development and the checks: every name as lettered in the last frame, and every vessel's box as the names keep clear of it (CSS px: x0, y0, x1, y1). */
  snapshot(frame: FrameInfo): {
    names: HeadLabelState[];
    asked: { id: string; asked: number }[];
    hulls: number[][];
  } {
    const camera = frame.camera;
    const me = camera.matrixWorldInverse.elements;
    const pe = camera.projectionMatrix.elements;
    const W = frame.width / frame.dpr;
    const H = frame.height / frame.dpr;
    const hulls: number[][] = [];
    for (let i = 0; i < this.ships.length; i++) {
      const sh = this.ships[i];
      const vx = me[0] * sh.x + me[4] * sh.y + me[12];
      const vy = me[1] * sh.x + me[5] * sh.y + me[13];
      const vz = me[2] * sh.x + me[6] * sh.y + me[14];
      if (vz > -camera.near) {
        hulls.push([]);
        continue;
      }
      const px = (((pe[0] * vx + pe[8] * vz) / -vz) * 0.5 + 0.5) * W;
      const py = (0.5 - ((pe[5] * vy + pe[9] * vz) / -vz) * 0.5) * H;
      const tall = this.hulls.height[i] / frame.dpr;
      hulls.push([
        px - 0.6 * tall,
        py - tall,
        px + 0.6 * tall,
        py + BOX_BELOW * tall,
      ]);
    }
    return {
      names: this.names.snapshot(),
      asked: this.line.map((ship, k) => ({
        id: ship.id,
        asked: this.asked[k],
      })),
      hulls,
    };
  }

  dispose(): void {
    this.names.dispose();
  }
}
