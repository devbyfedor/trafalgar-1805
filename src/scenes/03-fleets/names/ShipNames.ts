import { MeshBasicMaterial, type Object3D, Vector3 } from "three";
import type { BatchedText, Text } from "troika-three-text";
import type { ChartLayer, FrameInfo } from "@/components/chart";
import type { GlyphDrawn } from "@/components/chart/glyphs/Glyphs";
import { FONT_FILES, fontUrl } from "@/components/chart/lettering/fonts";
import {
  ChartGround,
  contrast,
  luminance,
  type Rgb,
} from "@/components/chart/lettering/ground";
import type { HeadLabelState } from "@/components/chart/lettering/HeadLabels";
import {
  type ScreenText,
  YIELD_PX,
} from "@/components/chart/lettering/Lettering";
import {
  chartText,
  chartTextBatch,
  configureFonts,
} from "@/components/chart/lettering/material";
import type { CoastField } from "@/components/chart/terrain/coast";
import { FLEETS_CAPTIONS, SHIP_NAMES } from "../beats";
import { CLOSE_UPS, closeShare } from "../closeups";

/**
 * The names of the ships of the line in the review's beat (docs/scene-03-
 * brief.md, "The names"; docs/decisions.md, "Scene 3, stage B: B2 part 1,
 * the ships' names" and "B2 part 2, the ships' names standing"): each of the
 * 60 lettered by her as the camera passes along the British columns and
 * along the allied line, spelt as the ships' data module spells her
 * (`names/roll.ts`).
 *
 * **Standing, each over her own mastheads**, facing the eye as her drawing
 * does, in the chart's italic (the fleets' labels') and the chart's dark
 * ink: as ships were lettered on the engravings of the time. The owner's
 * choice of 28 November 2026 (his answer 1 to session 69): his rule that
 * the chart's lettering is never turned to the viewer stands for the
 * chart's own lettering; for the ships' names in the review's low pass he
 * lifted it. Lying on the sea, a name by the nearest ships had no ground it
 * read on at 4.5:1 in the review's light, and lying as the chart's lettering
 * runs it was a smear (part 1's frames and figures); over the mastheads
 * stands the pale band of far sea under the horizon and the sky, on which
 * the dark ink reads at 5:1 and more.
 *
 * It keeps scene 2's rules for a label as far as they have a meaning here:
 * - **room:** a name gives way, by a smooth share, to every other vessel's
 *   box, to the scene's card and chapter marker, to the chart's names, to
 *   the frame's edge, and to a nearer ship's name (the nearest ship is
 *   named first); it stands at one place only, over her mastheads;
 * - **contrast by the ground behind it:** the sea or the land the eye sees
 *   behind the name (the chart's own colour there, `lettering/ground.ts`),
 *   or the sky; it shows only where the dark ink holds the labels' own
 *   reading (4.6 to 5.0:1) against it;
 * - **no flicker:** every change is made over the names' own clock
 *   (MOVE_S in, MOVE_OUT_S out), a name comes in only as the name it gives
 *   way to has gone, and comes in again only once its place has had room
 *   for STEADY_S;
 * - **in motion** (session 70): a name keeps clear of where things will be
 *   LEAD_S ahead by their motion against it, so it is under half before
 *   anything reaches it; it comes in only where its place stays clear
 *   ENTER_S ahead, by the motion as it is and as it turns; it gives way
 *   while it streaks across the frame (READ_SPEED); and it goes out where
 *   it stands, with its ship, never cut off at once. At rest nothing is
 *   swept or waited for.
 * - **No name twice in a frame.** A close-up's own ship has no name over
 *   her while her caption names her; and through a close-up's glide every
 *   name gives way (the lens is on one ship). A ship named in a pass's
 *   caption, in its running prose, keeps her name (the owner's answer 3:
 *   the name over her helps to find her by the caption).
 *
 * A name depends on the frame's camera and the ships' places alone, never
 * on which drawings the painters have ready, so a frame at rest at a point
 * of the scroll has the same names however it was come to. Nothing is
 * allocated in a frame.
 */

/** A ship of the line to be named: her index among the scene's ships, her id and her name as the data module has it. */
export interface NamedShip {
  index: number;
  id: string;
  name: string;
}

/**
 * A ship is named while her main truck stands this many ems tall on
 * screen or more (an em is 13 CSS px at 1280×720: about 20 px): a name over
 * a ship smaller than its own letters names nothing. Decisively, across a
 * narrow band (part 1's ran from 1.3 to 1.8 ems): in a frame at rest a
 * ship of the far column stood between, and her name with her, a faint
 * ghost of itself by its neighbour's (session 70's frames). In motion it
 * comes in and goes by the names' own clock all the same.
 */
const NAMED_FROM_EM: readonly [number, number] = [1.5, 1.6];
/** A ship's foot this far outside the frame, CSS px, and her name is gone (in from the frame's edge). */
const OUT_PX = 40;
/**
 * A vessel's box as the names keep clear of it: by the height it is given,
 * 0.6 of it either side of her foot, the whole of it above and BOX_BELOW of
 * it below (the label engine's own shares, `HeadLabels.ts`, SHIP_*). A
 * drawing broadside on is about a truck and a half long from her jib-boom
 * to her spanker boom, so the box is given her truck and a quarter: three
 * quarters of her truck either side of her foot, and under a fifth of it
 * below her waterline, where her wash is drawn. Above, the box reaches
 * HULL_TOP of her truck, a tenth over her main truck (a pennant or a
 * signal there): a whole quarter over it, as the engine's share would
 * have it, stood a ship's box well into the clear sky over her mastheads,
 * where the names of the ships beyond her stand along the horizon (the
 * frames of 28 November 2026, session 70). A far ship's glyph, where it is
 * larger, is boxed by its own height.
 */
const HULL_TALL = 1.25;
const HULL_TOP = 1.1;
const BOX_BELOW = 0.15;
/** A close-up's own ship's name is gone this many screens before her caption comes in, and back as many after it has gone. */
const OWN_LEAD: readonly [number, number] = [0.15, 0.02];
/** A name's foot stands this far over her main truck, ems. */
const OVER_EM = 0.35;
/**
 * And at least this far over the horizon, ems, where that lifts it no more
 * than LIFT_MOST_EM: from a ship's height the mastheads of every ship stand
 * at the horizon or just under it, with the far column's ships along it, so
 * a name set a little over the horizon stands on the clear sky, over its
 * own ship and on no other. Seen from higher up the horizon is far above
 * the ships, and a name stays by her mastheads, on the sea.
 */
const SKY_EM = 0.45;
const LIFT_MOST_EM = 2.5;
/**
 * A name's coming in takes this long, seconds, from nothing to whole; its
 * going, half as long: what makes it go is most often a ship's masts coming
 * across its place, and it goes as they pass in front of it.
 */
const MOVE_S = 0.2;
const MOVE_OUT_S = 0.1;
const STEP_MAX_S = 0.1;
/** The labels' own reading of an ink on its ground (`HeadLabels.ts`, READ_CONTRAST). */
const READ_CONTRAST: readonly [number, number] = [4.6, 5.0];
/** The frame's edge a name keeps clear of, CSS px (`HeadLabels.ts`, EDGE_PX). */
const EDGE_PX = 10;
/** A name's room passes from none to whole across this band of the product of its shares (`HeadLabels.ts`, ROOM_FROM and ROOM_TO). */
const ROOM_FROM = 0.3;
const ROOM_TO = 0.7;
/**
 * A name that has gone comes in again only once it has had room for this
 * long, seconds (the label engine's STEADY_S): a ship's masts passing
 * across a name's place take it out once, not out and in and out.
 */
const STEADY_S = 0.3;
/**
 * In motion a name keeps clear of where each thing will be this far ahead,
 * seconds, by how it moved on screen against the name in the last frame
 * (the thing's box swept that far along their motion against each other):
 * a name at its whole strength takes half of MOVE_OUT_S to fall to half,
 * so it is under half before a ship's box or another name reaches it, with
 * two frames to spare, however fast the eye passes. At rest nothing moves
 * and nothing is swept, so a frame at rest is what it was.
 */
const LEAD_S = 0.08;
/**
 * A name that is out comes in only where its place will still be clear
 * this far ahead, seconds, by the same reckoning (the things about it swept
 * that far, its own box against the frame's edge, and the beat's and the
 * close-ups' own times at the screen the scroll will have reached): a name
 * that would be gone again within half a second does not come in for a
 * glimpse.
 */
const ENTER_S = 0.4;
/**
 * A name streaking across the frame cannot be read: it gives way as it
 * moves on screen from READ_SPEED[0] to READ_SPEED[1] frame's heights a
 * second (at 1280×720, from about 1150 to 2300 CSS px a second, some 30° to 60° of the eye a second on a laptop: the eye follows text to about 30°). Where the
 * camera swings past a near ship her name would otherwise cross the whole
 * frame in a third of a second, in and out (the review's passes at 300
 * px/s, session 70).
 */
const READ_SPEED: readonly [number, number] = [1.6, 3.2];
/**
 * How each thing's motion on screen is turning, eased by this share a frame
 * (its change read over a few frames, not one frame's jitter). A name that
 * comes in reckons with it as well: where the camera begins to swing past
 * the ships, the line reckoning of ENTER_S let names come in at a walk that
 * went out at a run a fifth of a second later, or under a ship's box that
 * swung across them (the flashes of the review's passes, session 70). Its
 * place is then reckoned clear only both where the motion as it is and
 * where the motion as it turns would take things.
 */
const TURN_EASE = 0.3;
/** No sweep longer than this, CSS px; and a move of more than CUT of the frame's width in one frame is a cut (a jump of the scroll), not a motion. */
const LEAD_MOST_PX = 200;
const CUT = 0.25;

/** Why a name has less than it was asked for, in the last frame (the checks' reasons; `snapshot`). */
const WHY = [
  "",
  "the frame's edge",
  "its ground",
  "a ship",
  "the scene's text",
  "a nearer ship's name",
  "a farther ship's name going out",
  "its place clear too briefly",
  "the names soon to go (the beat's end, a close-up, her caption)",
  "too swift across the frame to be read",
] as const;

const smooth = (a: number, b: number, x: number): number => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** A ship as the layer reads her each frame (the director's own, moved by the clock). */
interface Placed {
  id: string;
  x: number;
  y: number;
}

export interface ShipNamesOptions {
  /** The chart's coast on the CPU (scene 2's own: the ground behind a name). */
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
}

export class ShipNames implements ChartLayer {
  readonly batch: BatchedText;
  /** The scroll's screen (set each frame before the chart draws). */
  screens = 0;
  /** Measurement only: the layer leaves the frame and does no work (its own cost on alternate frames: `__fleets.bench`, `fleets-bench.mjs AB=names`). */
  off = false;
  /**
   * The ship whose card is open (her index among the scene's ships; -1:
   * none): she has no name over her while her card names her, as a
   * close-up's own ship has none while her caption does (no name twice in a
   * frame). It goes and comes back by the names' own clock.
   */
  carded = -1;
  private readonly line: readonly NamedShip[];
  private readonly ships: readonly Placed[];
  private readonly trucks: Float32Array;
  private readonly glyphs: GlyphDrawn;
  private readonly marks: Int32Array;
  private readonly keepClear: readonly ScreenText[];
  private readonly ground: ChartGround;
  private readonly coast: CoastField;
  private readonly texts: Text[] = [];
  /** Each name's typeset ink about its foot's middle, ems (x0, y0, x1, y1). */
  private readonly ink: Float32Array;
  private sized = false;
  /** Per named ship: how much the layer asked for, what it is to show, and what it shows (by the names' clock). */
  readonly asked: Float32Array;
  private readonly claim: Float32Array;
  private readonly want: Float32Array;
  private readonly shown: Float32Array;
  /** Per named ship: her name's box on screen this frame, CSS px (x0, y0, x1, y1), and her distance. */
  private readonly box: Float64Array;
  private readonly far: Float64Array;
  /** The named ships, nearest first, this frame. */
  private readonly order: Int32Array;
  /** Every vessel's box this frame, CSS px (x0, y0, x1, y1; NaN behind the eye). */
  private readonly hulls: Float64Array;
  /** Every vessel's foot on screen in the last frame (NaN: none), and its move on screen since the frame before, CSS px (NaN: new to the frame, or a cut). */
  private readonly hullWas: Float64Array;
  private readonly hullMove: Float64Array;
  /** How each vessel's move is turning, a frame on a frame (eased by TURN_EASE; NaN: not known). */
  private readonly hullTurn: Float64Array;
  /** The same for each name's anchor. */
  private readonly nameWas: Float64Array;
  private readonly nameMove: Float64Array;
  private readonly nameTurn: Float64Array;
  /** A sweep's shift, CSS px (`sweep`). */
  private sweepX = 0;
  private sweepY = 0;
  /** The same as the motion turns (`sweep`). */
  private sweepX2 = 0;
  private sweepY2 = 0;
  /** Per named ship: how long her name, gone, has had room to come in, seconds. */
  private readonly clear: Float64Array;
  /** Per named ship: what would be asked for her at the screen the scroll will have reached ENTER_S ahead (the beat's and the close-ups' times). */
  private readonly soon: Float32Array;
  /** The scroll's screen in the last frame. */
  private lastScreens = Number.NaN;
  /** Per named ship: her main truck's height on screen in the last frame, CSS px (NaN: none). */
  private readonly truckWas: Float64Array;
  /** Per named ship, the checks' reasons: what she was asked for, by its parts (the beat and the close-ups' glides, her size, her caption, her foot in the frame, the haze), and her truck's height in ems. */
  private readonly parts: Float32Array;
  /** Per named ship: why her name has less than it was asked for (an index into WHY), and the vessel or the name that takes its room (-1 none). */
  private readonly why: Int8Array;
  private readonly whyOf: Int16Array;
  /** The smallest share of a name's room this frame, its reason and whose (`room`'s bookkeeping). */
  private least = 1;
  private leastWhy = 0;
  private leastOf = -1;
  /** Per named ship: the close-up whose caption names her (an index into CLOSE_UPS; -1 none). */
  private readonly ownClose: Int32Array;
  private readonly inkColour = new Vector3();
  private inkHex = -1;
  private readonly rgb: Rgb = [0, 0, 0];
  private readonly v = new Vector3();
  private clock = 0;
  private lastTime = Number.NaN;
  private fixedStep: number | null = null;
  private hidden = false;

  constructor(line: readonly NamedShip[], options: ShipNamesOptions) {
    this.line = line;
    this.ships = options.ships;
    this.trucks = options.trucks;
    this.glyphs = options.glyphs;
    this.marks = options.marks;
    this.keepClear = options.keepClear;
    this.coast = options.coast;
    this.ground = new ChartGround(options.coast);
    const n = line.length;
    this.ink = new Float32Array(4 * n);
    this.asked = new Float32Array(n);
    this.claim = new Float32Array(n);
    this.want = new Float32Array(n);
    this.shown = new Float32Array(n);
    this.box = new Float64Array(4 * n).fill(Number.NaN);
    this.far = new Float64Array(n);
    this.order = Int32Array.from(line, (_, k) => k);
    this.hulls = new Float64Array(4 * options.ships.length).fill(Number.NaN);
    this.hullWas = new Float64Array(2 * options.ships.length).fill(Number.NaN);
    this.hullMove = new Float64Array(2 * options.ships.length).fill(Number.NaN);
    this.nameWas = new Float64Array(2 * n).fill(Number.NaN);
    this.nameMove = new Float64Array(2 * n).fill(Number.NaN);
    this.nameTurn = new Float64Array(2 * n).fill(Number.NaN);
    this.hullTurn = new Float64Array(2 * options.ships.length).fill(Number.NaN);
    this.clear = new Float64Array(n);
    this.soon = new Float32Array(n);
    this.truckWas = new Float64Array(n).fill(Number.NaN);
    this.parts = new Float32Array(6 * n);
    this.why = new Int8Array(n);
    this.whyOf = new Int16Array(n).fill(-1);
    this.ownClose = Int32Array.from(line, (ship) =>
      CLOSE_UPS.findIndex((c) => c.ship === ship.id),
    );
    configureFonts();
    // The chart's lettering, standing: not draped on the sea, so the plain
    // text material, always over the chart (the names give way to what they
    // would cover).
    this.batch = chartTextBatch(
      "ship-names",
      new MeshBasicMaterial({
        transparent: true,
        depthWrite: false,
        depthTest: false,
        toneMapped: false,
      }),
      31,
    );
    this.batch.visible = false;
    const font = fontUrl(FONT_FILES.note);
    const syncs: Promise<void>[] = [];
    for (const ship of line) {
      const text = chartText(ship.name, font, 1, 128);
      text.anchorX = "center";
      text.anchorY = "bottom";
      text.scale.setScalar(0);
      text.fillOpacity = 0;
      this.batch.add(text);
      this.texts.push(text);
      syncs.push(new Promise((resolve) => text.sync(() => resolve())));
    }
    void Promise.all(syncs).then(() => {
      this.texts.forEach((text, k) => {
        const info = text.textRenderInfo as {
          visibleBounds?: [number, number, number, number];
          blockBounds: [number, number, number, number];
        } | null;
        const b = info?.visibleBounds ?? info?.blockBounds;
        if (b) this.ink.set(b, 4 * k);
      });
      this.sized = true;
    });
  }

  /** The objects to add to the scene. */
  get objects(): Object3D[] {
    return [this.batch];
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

  /** The checks: the names' clock held to a step a frame (null: the frame's own time; Infinity: every change at once). */
  setClock(step: number | null): void {
    this.fixedStep = step;
  }

  /** The contrast check: the names out of the frame (true) or back, placed all the same. */
  setHidden(hidden: boolean): void {
    this.hidden = hidden;
  }

  update(frame: FrameInfo): void {
    if (this.off || !this.sized) {
      this.hide();
      return;
    }
    let step = this.fixedStep;
    if (step === null)
      step = Number.isFinite(this.lastTime)
        ? Math.min(STEP_MAX_S, Math.max(0, frame.time - this.lastTime))
        : 0;
    this.lastTime = frame.time;
    const settle = step === Number.POSITIVE_INFINITY;
    if (!settle) this.clock += step;
    const rateIn = settle ? 1 : step / MOVE_S;
    const rateOut = settle ? 1 : step / MOVE_OUT_S;
    const s = this.screens;
    const window = ShipNames.shown(s);
    const n = this.line.length;
    if (window <= 0.001) {
      // Out of the beat, or in a close-up's glide: once every name has gone,
      // nothing to do (and nothing remembered of the motion).
      let showing = false;
      for (let k = 0; k < n; k++) if (this.shown[k] > 0.001) showing = true;
      if (!showing) {
        this.asked.fill(0);
        this.claim.fill(0);
        this.want.fill(0);
        this.clear.fill(0);
        this.why.fill(0);
        this.whyOf.fill(-1);
        this.box.fill(Number.NaN);
        this.hullWas.fill(Number.NaN);
        this.nameWas.fill(Number.NaN);
        this.batch.visible = false;
        return;
      }
    }
    const eye = frame.eye;
    const camera = frame.camera;
    const cssPerRadian = frame.pxPerRadian / frame.dpr;
    const W = frame.width / frame.dpr;
    const H = frame.height / frame.dpr;
    // (The label engine's em on screen: `HeadLabels.ts`, EM_VH and its bounds.)
    const emPx = Math.min(19, Math.max(12, 0.018 * H));
    // How many of this frame's moves ahead each thing is swept (none at
    // rest, when every change is made at once, or in a frame of no time).
    const ahead = settle || !(step > 0) ? 0 : LEAD_S / step;
    const enter = settle || !(step > 0) ? 0 : ENTER_S / step;
    // The screen the scroll will have reached ENTER_S ahead (none after a
    // jump of the scroll).
    const sMove = s - this.lastScreens;
    this.lastScreens = s;
    const sSoon = Math.abs(sMove) < 0.5 ? s + sMove * enter : s;
    const windowSoon = ShipNames.shown(sSoon);
    const cut = CUT * W;
    // The ink: the chart's dark ink, as on the land's paper.
    const ink = frame.light.ink;
    const hex =
      (Math.round(ink.x * 255) << 16) |
      (Math.round(ink.y * 255) << 8) |
      Math.round(ink.z * 255);
    if (hex !== this.inkHex) {
      this.inkHex = hex;
      for (let k = 0; k < n; k++) this.texts[k].color = hex;
    }
    this.inkColour.copy(ink);
    this.inkColour.toArray(this.rgb);
    const inkL = luminance(this.rgb);
    // Every vessel's box on screen: her own drawing by her truck's height
    // on screen, or her glyph where that is the larger; and where it is
    // going.
    const hulls = this.hulls;
    const hullWas = this.hullWas;
    const hullMove = this.hullMove;
    const hullTurn = this.hullTurn;
    for (let i = 0; i < this.ships.length; i++) {
      const sh = this.ships[i];
      const v = this.v
        .set(sh.x, sh.y, 0)
        .applyMatrix4(camera.matrixWorldInverse);
      if (v.z > -camera.near) {
        hulls[4 * i] = Number.NaN;
        hullWas[2 * i] = Number.NaN;
        hullMove[2 * i] = Number.NaN;
        hullTurn[2 * i] = Number.NaN;
        continue;
      }
      const dist = v.length();
      v.applyMatrix4(camera.projectionMatrix);
      const px = (v.x * 0.5 + 0.5) * W;
      const py = (0.5 - v.y * 0.5) * H;
      const truck = (this.trucks[i] * cssPerRadian) / dist;
      let tall = HULL_TALL * truck;
      let top = HULL_TOP * truck;
      const m = this.marks[i];
      if (m >= 0 && this.glyphs.alpha[m] >= 0.05) {
        const glyph = this.glyphs.height[m] / frame.dpr;
        tall = Math.max(tall, glyph);
        top = Math.max(top, glyph);
      }
      hulls[4 * i] = px - 0.6 * tall;
      hulls[4 * i + 1] = py - top;
      hulls[4 * i + 2] = px + 0.6 * tall;
      hulls[4 * i + 3] = py + BOX_BELOW * tall;
      this.moved(hullWas, hullMove, hullTurn, 2 * i, px, py, cut);
    }
    // Each name: how much is asked for, and where it stands.
    for (let k = 0; k < n; k++) {
      const ship = this.line[k];
      const sh = this.ships[ship.index];
      const dx = sh.x - eye.x;
      const dy = sh.y - eye.y;
      const dist = Math.sqrt(dx * dx + dy * dy + eye.z * eye.z);
      this.far[k] = dist;
      const truckPx = (this.trucks[ship.index] * cssPerRadian) / dist;
      const sized = smooth(NAMED_FROM_EM[0], NAMED_FROM_EM[1], truckPx / emPx);
      let presence = window * sized;
      const parts = this.parts;
      parts[6 * k] = window;
      parts[6 * k + 1] = sized;
      parts[6 * k + 2] = 1;
      parts[6 * k + 3] = 0;
      parts[6 * k + 5] = truckPx / emPx;
      // (And as she will be ENTER_S ahead, growing or shrinking as she does.)
      const grows = truckPx - this.truckWas[k];
      this.truckWas[k] = truckPx;
      const truckSoon =
        Math.abs(grows) < 0.25 * truckPx ? truckPx + grows * enter : truckPx;
      let soon =
        windowSoon *
        smooth(NAMED_FROM_EM[0], NAMED_FROM_EM[1], truckSoon / emPx);
      // A close-up's own ship: no name while her caption names her.
      const own = this.ownClose[k];
      if (own >= 0) {
        parts[6 * k + 2] = 1 - this.captioned(own, s);
        presence *= parts[6 * k + 2];
        soon *= 1 - this.captioned(own, sSoon);
      }
      // The ship whose card is open: her card names her.
      if (ship.index === this.carded) {
        parts[6 * k + 2] = 0;
        presence = 0;
        soon = 0;
      }
      // Her foot in the frame (a ship not seen is not named).
      const hx = hulls[4 * ship.index];
      let seen = 0;
      if ((presence > 0.001 || soon > 0.001) && !Number.isNaN(hx)) {
        const fx = 0.5 * (hx + hulls[4 * ship.index + 2]);
        const fy = hulls[4 * ship.index + 3];
        const out = Math.max(-fx, fx - W, -fy, fy - H);
        seen = 1 - smooth(0, OUT_PX, out);
        parts[6 * k + 3] = seen;
      }
      // The haze, as it takes the chart's lettering.
      const hz = dist / frame.hazeVisibility;
      parts[6 * k + 4] = Math.exp(-hz * hz);
      seen *= parts[6 * k + 4];
      presence *= seen;
      this.asked[k] = presence;
      this.soon[k] = soon * seen;
      const b = 4 * k;
      // A name is placed while it is asked for or still shows (going out, it
      // goes with its ship, to nothing); not with her behind the eye.
      if (
        Number.isNaN(hx) ||
        (presence <= 0.001 && this.soon[k] <= 0.001 && this.shown[k] <= 0.001)
      ) {
        // (Her ship gone behind the eye while her name still shows: it
        // keeps its last place and goes out from there.)
        if (!Number.isNaN(hx) || this.shown[k] <= 0.001)
          this.box[b] = Number.NaN;
        this.nameWas[2 * k] = Number.NaN;
        this.nameMove[2 * k] = Number.NaN;
        this.nameTurn[2 * k] = Number.NaN;
        continue;
      }
      // Its foot's middle over her main truck, and its ink's box on screen:
      // facing the eye at her distance, an em shows as the engine's em.
      const emKm = (emPx * dist) / cssPerRadian;
      const base = this.trucks[ship.index] + OVER_EM * emKm;
      const z =
        base +
        Math.min(
          LIFT_MOST_EM * emKm,
          Math.max(0, eye.z + SKY_EM * emKm - base),
        );
      const v = this.v
        .set(sh.x, sh.y, z)
        .applyMatrix4(camera.matrixWorldInverse);
      // (Its em on screen: a km facing the eye shows by its depth along the
      // eye's sight, a little more off the frame's middle than by its distance.)
      const e = (emPx * dist) / Math.max(1e-9, -v.z);
      v.applyMatrix4(camera.projectionMatrix);
      const ax = (v.x * 0.5 + 0.5) * W;
      const ay = (0.5 - v.y * 0.5) * H;
      this.box[b] = ax + this.ink[b] * e;
      this.box[b + 1] = ay - this.ink[b + 3] * e;
      this.box[b + 2] = ax + this.ink[b + 2] * e;
      this.box[b + 3] = ay - this.ink[b + 1] * e;
      this.moved(
        this.nameWas,
        this.nameMove,
        this.nameTurn,
        2 * k,
        ax,
        ay,
        cut,
      );
      const text = this.texts[k];
      text.position.set(sh.x, sh.y, z);
      text.quaternion.copy(camera.quaternion);
      text.scale.setScalar(emKm);
    }
    // The nearest ship first (an insertion sort: the order changes little
    // from frame to frame).
    const order = this.order;
    for (let i = 1; i < n; i++) {
      const k = order[i];
      let j = i - 1;
      while (j >= 0 && this.far[order[j]] > this.far[k]) {
        order[j + 1] = order[j];
        j--;
      }
      order[j + 1] = k;
    }
    const nameMove = this.nameMove;
    const nameTurn = this.nameTurn;
    let any = false;
    for (let at = 0; at < n; at++) {
      const k = order[at];
      const b = 4 * k;
      let want = this.asked[k];
      this.least = 1;
      this.leastWhy = 0;
      this.leastOf = -1;
      if (want > 0.001 && !Number.isNaN(this.box[b])) {
        const x0 = this.box[b];
        const y0 = this.box[b + 1];
        const x1 = this.box[b + 2];
        const y1 = this.box[b + 3];
        // How this name moved in the last frame; and how far ahead it
        // reckons: LEAD_S while it shows, ENTER_S to come in.
        const mx = nameMove[2 * k];
        const my = nameMove[2 * k + 1];
        const tx = Number.isFinite(nameTurn[2 * k]) ? nameTurn[2 * k] : 0;
        const ty = Number.isFinite(nameTurn[2 * k + 1])
          ? nameTurn[2 * k + 1]
          : 0;
        const entering = this.shown[k] <= 0.001;
        const look = entering ? enter : ahead;
        if (entering && this.soon[k] < want)
          want = this.share(this.soon[k] / want, 8, -1) * want;
        // (Too swift to be read; coming in, as swift as its motion as it
        // turns will make it ENTER_S ahead, too.)
        if (step > 0 && !settle && Number.isFinite(mx + my)) {
          let swift = Math.sqrt(mx * mx + my * my);
          if (entering) {
            const fx = mx + tx * look;
            const fy = my + ty * look;
            swift = Math.max(swift, Math.sqrt(fx * fx + fy * fy));
          }
          want *= this.share(
            1 - smooth(READ_SPEED[0] * H, READ_SPEED[1] * H, swift / step),
            9,
            -1,
          );
        }
        // Its room, the product of every share below; decisively (the
        // labels' own band): a name has its place or hasn't, but for a
        // narrow band between, so none stands as a faint copy by another.
        // The frame's edge.
        const out = Math.max(
          EDGE_PX - x0,
          x1 - (W - EDGE_PX),
          EDGE_PX - y0,
          y1 - (H - EDGE_PX),
        );
        let room = this.share(1 - smooth(0, 6, out), 1, -1);
        // (Coming in: where its own motion will have taken it, as it is
        // and as it turns.)
        if (entering && look > 0 && Number.isFinite(mx + my)) {
          this.sweep(0, 0, 0, 0, -mx, -my, -tx, -ty, look);
          for (let w = 0; w < 2; w++) {
            const lx = w === 0 ? this.sweepX : this.sweepX2;
            const ly = w === 0 ? this.sweepY : this.sweepY2;
            const later = Math.max(
              EDGE_PX - (x0 + lx),
              x1 + lx - (W - EDGE_PX),
              EDGE_PX - (y0 + ly),
              y1 + ly - (H - EDGE_PX),
            );
            room *= this.share(1 - smooth(0, 6, later), 1, -1);
          }
        }
        // What stands behind it: the sky, or the chart's colour where the
        // eye's sight through its foot (the darker end) meets the sea.
        if (room > ROOM_FROM)
          room *= this.share(this.reads(frame, x0, x1, y1, W, H, inkL), 2, -1);
        // Every other vessel, where she is and where she is going against
        // the name.
        const self = this.line[k].index;
        for (let i = 0; room > ROOM_FROM && i < this.ships.length; i++) {
          if (i === self || Number.isNaN(hulls[4 * i])) continue;
          this.sweep(
            hullMove[2 * i],
            hullMove[2 * i + 1],
            hullTurn[2 * i],
            hullTurn[2 * i + 1],
            mx,
            my,
            tx,
            ty,
            look,
          );
          room *= this.share(
            this.yields(
              x0,
              y0,
              x1,
              y1,
              hulls,
              4 * i,
              this.sweepX,
              this.sweepY,
              this.sweepX2,
              this.sweepY2,
              1,
            ),
            3,
            i,
          );
        }
        // The chart's names, the scene's card and chapter marker.
        for (const screen of this.keepClear)
          for (let j = 0; room > ROOM_FROM && j < screen.count; j++) {
            const weight = screen.weights[j];
            if (weight <= 0.001) continue;
            const q = screen.quads[j];
            if (Number.isNaN(q[0])) continue;
            this.sweep(0, 0, 0, 0, mx, my, tx, ty, look);
            room *= this.share(
              this.yieldsQuad(
                x0,
                y0,
                x1,
                y1,
                q,
                this.sweepX,
                this.sweepY,
                this.sweepX2,
                this.sweepY2,
                weight,
              ),
              4,
              -1,
            );
          }
        // A nearer ship's name, wholly, wherever it claims its place (the
        // nearest ship is named first).
        for (let o = 0; room > ROOM_FROM && o < at; o++) {
          const j = order[o];
          // (Coming in, it gives way as well to a nearer ship's name that
          // is about to claim its place: her ship growing to be named.)
          if (
            Number.isNaN(this.box[4 * j]) ||
            (this.claim[j] <= 0.001 && !(entering && this.soon[j] > 0.001))
          )
            continue;
          this.sweep(
            nameMove[2 * j],
            nameMove[2 * j + 1],
            nameTurn[2 * j],
            nameTurn[2 * j + 1],
            mx,
            my,
            tx,
            ty,
            look,
          );
          room *= this.share(
            this.yields(
              x0,
              y0,
              x1,
              y1,
              this.box,
              4 * j,
              this.sweepX,
              this.sweepY,
              this.sweepX2,
              this.sweepY2,
              1,
            ),
            5,
            j,
          );
        }
        // Its claim: what it is to show once nothing of a farther ship's
        // name stands in its place any more.
        want *= smooth(ROOM_FROM, ROOM_TO, room);
        this.claim[k] = want;
        // A farther ship's name, wholly, while any of it still shows: that
        // one goes out (it gives way to this one's claim), and this one
        // comes in only once it has gone, so no two names ever stand over
        // each other, by halves or faintly.
        for (let o = at + 1; want > 0.001 && o < n; o++) {
          const j = order[o];
          if (Number.isNaN(this.box[4 * j]) || this.shown[j] <= 0.001) continue;
          this.sweep(
            nameMove[2 * j],
            nameMove[2 * j + 1],
            nameTurn[2 * j],
            nameTurn[2 * j + 1],
            mx,
            my,
            tx,
            ty,
            look,
          );
          want *= this.share(
            this.yields(
              x0,
              y0,
              x1,
              y1,
              this.box,
              4 * j,
              this.sweepX,
              this.sweepY,
              this.sweepX2,
              this.sweepY2,
              1,
            ),
            6,
            j,
          );
        }
        // A name that has gone comes in again only once its place has had
        // room for STEADY_S (at rest, at once).
        if (this.shown[k] <= 0.001) {
          if (want > 0.001) {
            this.clear[k] += settle ? STEADY_S : step;
            if (this.clear[k] < STEADY_S - 1e-9) {
              want = 0;
              this.leastWhy = 7;
              this.leastOf = -1;
            }
          } else this.clear[k] = 0;
        } else this.clear[k] = 0;
      } else {
        this.claim[k] = 0;
        this.clear[k] = 0;
        want = 0;
      }
      this.want[k] = want;
      this.why[k] = want < this.asked[k] - 0.001 ? this.leastWhy : 0;
      this.whyOf[k] = this.why[k] ? this.leastOf : -1;
      const was = this.shown[k];
      const now =
        want > was
          ? Math.min(want, was + rateIn)
          : Math.max(want, was - rateOut);
      this.shown[k] = now;
      const text = this.texts[k];
      if (now <= 0.001 || Number.isNaN(this.box[b])) {
        text.scale.setScalar(0);
        text.fillOpacity = 0;
        this.shown[k] = 0;
      } else {
        text.fillOpacity = now;
        any = true;
      }
    }
    this.batch.visible = any && !this.hidden;
  }

  /**
   * A point's move on screen since the last frame (from `was` at `o`, then
   * set to it), into `move` at `o`: NaN for a point new to the frame, or
   * after a cut; and how that move is turning, a frame on a frame, eased by
   * TURN_EASE, into `turn` at `o` (NaN while not known).
   */
  private moved(
    was: Float64Array,
    move: Float64Array,
    turn: Float64Array,
    o: number,
    x: number,
    y: number,
    cut: number,
  ): void {
    const dx = x - was[o];
    const dy = y - was[o + 1];
    was[o] = x;
    was[o + 1] = y;
    const ok = Math.abs(dx) < cut && Math.abs(dy) < cut;
    const px = move[o];
    const py = move[o + 1];
    move[o] = ok ? dx : Number.NaN;
    move[o + 1] = ok ? dy : Number.NaN;
    if (!ok || !Number.isFinite(px + py)) {
      turn[o] = Number.NaN;
      turn[o + 1] = Number.NaN;
      return;
    }
    const tx = dx - px;
    const ty = dy - py;
    turn[o] = Number.isFinite(turn[o])
      ? turn[o] + (tx - turn[o]) * TURN_EASE
      : tx;
    turn[o + 1] = Number.isFinite(turn[o + 1])
      ? turn[o + 1] + (ty - turn[o + 1]) * TURN_EASE
      : ty;
  }

  /**
   * How far a thing that moved (ox, oy) in the last frame, its move turning
   * by (otx, oty) a frame, will have gone against a name that moved (mx, my)
   * turning by (mtx, mty), `ahead` frames on: into sweepX and sweepY by the
   * motion as it is, into sweepX2 and sweepY2 by the motion as it turns.
   * Nothing where either move is unknown (a turn unknown counts as none);
   * each at most LEAD_MOST_PX.
   */
  private sweep(
    ox: number,
    oy: number,
    otx: number,
    oty: number,
    mx: number,
    my: number,
    mtx: number,
    mty: number,
    ahead: number,
  ): void {
    const vx = ox - mx;
    const vy = oy - my;
    if (!Number.isFinite(vx + vy) || !(ahead > 0)) {
      this.sweepX = 0;
      this.sweepY = 0;
      this.sweepX2 = 0;
      this.sweepY2 = 0;
      return;
    }
    const tx =
      (Number.isFinite(otx) ? otx : 0) - (Number.isFinite(mtx) ? mtx : 0);
    const ty =
      (Number.isFinite(oty) ? oty : 0) - (Number.isFinite(mty) ? mty : 0);
    const half = 0.5 * ahead * ahead;
    this.capped(vx * ahead, vy * ahead, false);
    this.capped(vx * ahead + tx * half, vy * ahead + ty * half, true);
  }

  /** A sweep's shift, at most LEAD_MOST_PX long, into sweepX/Y (or sweepX2/Y2). */
  private capped(lx: number, ly: number, second: boolean): void {
    const l = Math.sqrt(lx * lx + ly * ly);
    const k = l > LEAD_MOST_PX ? LEAD_MOST_PX / l : 1;
    if (second) {
      this.sweepX2 = lx * k;
      this.sweepY2 = ly * k;
    } else {
      this.sweepX = lx * k;
      this.sweepY = ly * k;
    }
  }

  /** How far a close-up's caption names her own ship at a screen (her name gives way from OWN_LEAD[0] before it to OWN_LEAD[1] after). */
  private captioned(own: number, screens: number): number {
    const cap = FLEETS_CAPTIONS[CLOSE_UPS[own].id];
    return (
      smooth(cap[0] - OWN_LEAD[0], cap[0] - OWN_LEAD[1], screens) *
      (1 - smooth(cap[3] + OWN_LEAD[1], cap[3] + OWN_LEAD[0], screens))
    );
  }

  /** A share of a name's room, kept as its least so far (with its reason) for the checks. */
  private share(value: number, why: number, of: number): number {
    if (value < this.least) {
      this.least = value;
      this.leastWhy = why;
      this.leastOf = of;
    }
    return value;
  }

  /**
   * How far a box keeps its room against another box of an array (x0, y0,
   * x1, y1 at `o`) that holds `weight`: against it where it is and swept on
   * by (sx, sy), where it will be against the box.
   */
  private yields(
    x0: number,
    y0: number,
    x1: number,
    y1: number,
    boxes: Float64Array,
    o: number,
    sx: number,
    sy: number,
    sx2: number,
    sy2: number,
    weight: number,
  ): number {
    return this.clearOf(
      x0,
      y0,
      x1,
      y1,
      boxes[o] + Math.min(0, sx, sx2),
      boxes[o + 1] + Math.min(0, sy, sy2),
      boxes[o + 2] + Math.max(0, sx, sx2),
      boxes[o + 3] + Math.max(0, sy, sy2),
      weight,
    );
  }

  /** The same against lettering's outline (four corners), by its box. */
  private yieldsQuad(
    x0: number,
    y0: number,
    x1: number,
    y1: number,
    q: Float64Array,
    sx: number,
    sy: number,
    sx2: number,
    sy2: number,
    weight: number,
  ): number {
    const qx0 = Math.min(q[0], q[2], q[4], q[6]);
    const qx1 = Math.max(q[0], q[2], q[4], q[6]);
    const qy0 = Math.min(q[1], q[3], q[5], q[7]);
    const qy1 = Math.max(q[1], q[3], q[5], q[7]);
    return this.clearOf(
      x0,
      y0,
      x1,
      y1,
      qx0 + Math.min(0, sx, sx2),
      qy0 + Math.min(0, sy, sy2),
      qx1 + Math.max(0, sx, sx2),
      qy1 + Math.max(0, sy, sy2),
      weight,
    );
  }

  /** How far one box keeps its room against another that holds `weight` (the yield's band, `Lettering.ts`, YIELD_PX). */
  private clearOf(
    x0: number,
    y0: number,
    x1: number,
    y1: number,
    ox0: number,
    oy0: number,
    ox1: number,
    oy1: number,
    weight: number,
  ): number {
    const gx = Math.max(ox0 - x1, x0 - ox1, 0);
    const gy = Math.max(oy0 - y1, y0 - oy1, 0);
    const apart = Math.sqrt(gx * gx + gy * gy);
    return 1 - weight * (1 - smooth(YIELD_PX[0], YIELD_PX[1], apart));
  }

  /**
   * How well the dark ink reads on what stands behind a name's foot (its
   * darker end), at its two ends and its middle: the sea or the land where
   * the eye's sight meets it, by the chart's own colour there; the sky
   * where it meets neither (lighter than the far sea under it all morning).
   */
  private reads(
    frame: FrameInfo,
    x0: number,
    x1: number,
    y: number,
    W: number,
    H: number,
    inkL: number,
  ): number {
    const eye = frame.eye;
    let least = 1;
    for (let i = 0; i < 3; i++) {
      const sx = x0 + (i / 2) * (x1 - x0);
      const v = this.v
        .set((sx / W) * 2 - 1, 1 - (y / H) * 2, 0.5)
        .unproject(frame.camera);
      const dz = v.z - eye.z;
      if (!(dz < -1e-9)) continue;
      const t = -eye.z / dz;
      const gx = eye.x + t * (v.x - eye.x);
      const gy = eye.y + t * (v.y - eye.y);
      if (this.coast.distance(gx, gy) < 0)
        this.ground.land(gx, gy, frame, this.rgb);
      else this.ground.sea(gx, gy, frame, 0, this.rgb);
      least = Math.min(
        least,
        smooth(
          READ_CONTRAST[0],
          READ_CONTRAST[1],
          contrast(inkL, luminance(this.rgb)),
        ),
      );
    }
    return least;
  }

  /** Out of the frame (scene 2's frames, the join): the layer is not updated then. */
  hide(): void {
    this.batch.visible = false;
  }

  /** Development and the checks: every name as lettered in the last frame, and every vessel's box (CSS px). */
  snapshot(): {
    names: HeadLabelState[];
    /** Per named ship: how much the layer asked for (her ship in the frame and large enough to be named), and why her name shows less (empty: it does not). */
    asked: {
      id: string;
      asked: number;
      why: string;
      /** What she was asked for, by its parts: the beat, her size, her caption, her foot in the frame, the haze; and her truck in ems. */
      parts: number[];
    }[];
    hulls: number[][];
  } {
    const names: HeadLabelState[] = [];
    const ink: [number, number, number] = [
      (this.inkHex >> 16) & 255,
      (this.inkHex >> 8) & 255,
      this.inkHex & 255,
    ];
    for (let k = 0; k < this.line.length; k++) {
      const b = 4 * k;
      if (this.shown[k] <= 0.01 || Number.isNaN(this.box[b])) continue;
      const x0 = this.box[b];
      const y0 = this.box[b + 1];
      const x1 = this.box[b + 2];
      const y1 = this.box[b + 3];
      names.push({
        id: this.line[k].id,
        text: this.line[k].name,
        opacity: Math.round(this.shown[k] * 1000) / 1000,
        emPx:
          Math.round(((x1 - x0) / (this.ink[b + 2] - this.ink[b])) * 10) / 10,
        // (Its line's left and right ends, then its letters' heads.)
        quad: [x0, y1, x1, y1, x1, y0, x0, y0].map(
          (v) => Math.round(v * 10) / 10,
        ),
        inkPale: ink,
        inkDark: ink,
        slot: 0,
        share: 0,
        w: Math.round(this.want[k] * 1000) / 1000,
      });
    }
    const hulls: number[][] = [];
    for (let i = 0; i < this.ships.length; i++)
      hulls.push(
        Number.isNaN(this.hulls[4 * i])
          ? []
          : Array.from(this.hulls.subarray(4 * i, 4 * i + 4)),
      );
    return {
      names,
      asked: this.line.map((ship, k) => {
        const of = this.whyOf[k];
        const whose =
          of < 0
            ? ""
            : this.why[k] === 3
              ? ` (${this.ships[of].id})`
              : ` (${this.line[of].id})`;
        return {
          id: ship.id,
          asked: this.asked[k],
          parts: Array.from(
            this.parts.subarray(6 * k, 6 * k + 6),
            (v) => Math.round(v * 1000) / 1000,
          ),
          why: `${WHY[this.why[k]]}${whose}`,
        };
      }),
      hulls,
    };
  }

  dispose(): void {
    for (const text of this.texts) text.dispose();
    const material = this.batch.material;
    for (const m of Array.isArray(material) ? material : [material])
      m.dispose();
    this.batch.dispose();
  }
}
