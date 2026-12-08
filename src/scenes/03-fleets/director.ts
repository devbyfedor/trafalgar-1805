import { type Object3D, Vector3 } from "three";
import type { ChartLayer, FrameInfo } from "@/components/chart";
import { CameraRig } from "@/components/chart/camera/rig";
import { worldX, worldY } from "@/components/chart/geo/mercator";
import type { ScreenText } from "@/components/chart/lettering/Lettering";
import { type InterludeView, roadHeads } from "../02-road/director";
import { BRITISH, COMBINED } from "../02-road/fleets";
import type { RoadStage } from "../02-road/stage";
import { FLEETS_STORY, type FleetsTakeover } from "../handoff";
import { COLOUR, FLEETS_BEATS, fleetsClock, PLAN_INK } from "./beats";
import { fleetsFlight } from "./camera";
import {
  CARD_FOV,
  type CardStand,
  cardScale,
  cardStand,
  cardView,
  flySeconds,
} from "./cards/view";
import { CLOSE_UPS, type CloseUp, closeShare, closeView } from "./closeups";
import { FarLine } from "./far/FarLine";
import { morningLight, sunAt } from "./light";
import { shipLook } from "./look/catalog";
import {
  type FleetPlaces,
  MORNING,
  Movements,
  morningState,
} from "./movements";
import { namedShips } from "./names/roll";
import { ShipNames } from "./names/ShipNames";
import { planGeometry } from "./plan/geometry";
import { PlanInk } from "./plan/PlanInk";
import { EngravedSea } from "./sea/EngravedSea";
import { MorningSignals } from "./signals/MorningSignals";
import { lookRegistry, STAGE, STATES } from "./sprites/keys";
import { ShipSprites, type SpriteShip } from "./sprites/ShipSprites";

/**
 * Scene 3's director (docs/scene-03-brief.md; docs/decisions.md, "Scene 3,
 * A4 part 1"). It has no chart of its own: it draws on scene 2's, through
 * scene 2's stage, from scene 2's last frame (scenes/handoff.ts). A frame
 * of scene 3 is scene 2's state at its end (p 1), drawn by scene 2's own
 * director, with this scene's on top of it:
 *
 * - the camera, off scene 2's flight along this scene's (`camera.ts`), as
 *   an interlude's camera leaves a held point of the flight;
 * - the fleets on their paths by the story's clock (`movements.ts`,
 *   `beats.ts`): scene 2's own glyphs moved, the drawings and the water at
 *   the hulls with them;
 * - the ships' drawings and the engraved sea, two layers put into the
 *   chart between scene 2's glyph layout and its glyphs;
 * - every fleet's gate held open, so the fleets are ships all the way, and
 *   the combined fleet's last lanterns put out as the day comes;
 * - (A4 part 2; docs/decisions.md, "Scene 3, A4 part 2") the colour coming
 *   in by groups on the way down (`beats.ts`, COLOUR); the light of the
 *   morning by the clock (`light.ts`); the combined fleet's far ships as
 *   dark silhouettes against the dawn (`far/FarLine.ts`); the morning's
 *   signals at the flagships' trucks (`signals/MorningSignals.ts`); and
 *   scene 2's own labels of the fleets, set by this scene in the plan's
 *   view.
 *
 * Through the join (the scroll's first screens, `FLEETS_BEATS.join`) none
 * of this is on: the frame is scene 2's last, made by the very call scene
 * 2 makes for it.
 *
 * The atlas of the drawings (96 MB of video memory) is asked for only as
 * the reader nears scene 2's end (`near`), each step of the making in an
 * idle slice of its own, the storage itself asked for at the head of a
 * frame (`atHead`) and written a strip a frame in the frame's idle time,
 * so scene 2's last frames are left alone; a reader who lands in scene 3
 * gets it made in the scene's own frames.
 *
 * The drawings are asked for ahead by the scroll (`plan`): every few
 * frames, for points of the scroll up to PLAN_AHEAD screens on in the way
 * the reader is going, with the ships where the clock will have them there
 * and in the sails of that hour.
 */

const LATITUDE = 36.15;
/** A point among the fleets (the sea's strokes are reckoned from it): 6°21′ W, 36°08′ N. */
const SEA_ORIGIN: readonly [number, number] = [-6.35, 36.13];
/**
 * Scene 2's p from which scene 3 makes ready: its last three screens and
 * a half (the making takes about two seconds and a half, most of it the
 * atlas's writing: a reader at 800 px a second is three seconds off).
 */
export const APPROACH_P = 0.885;
/**
 * The plan ahead: the points of the scroll asked for and their spacing,
 * screens (1.4 screens in all: about a second and a quarter of a reader's
 * 800 px a second at 1280x720). The first PLAN_FULL points are asked for
 * whole (both bearings about each ship's, both sizes about hers); the rest
 * lean, one drawing a ship (`ShipSprites.prefetchAt`): twelve points whole
 * asked for more than the atlas holds at a size (96 and 48 cells), and the
 * drawings pushed each other out before they were shown (in a pass at 800
 * px a second all 873 drawn were given up again, and 31 % of the large
 * ships' frames showed glyphs). With over PLAN_BUSY drawings waiting only
 * the whole points are asked for.
 */
const PLAN_POINTS = 8;
const PLAN_FULL = 2;
const PLAN_STEP = 0.175;
const PLAN_BUSY = 90;
/**
 * The priority of the nearest points' one main drawing a ship (less is
 * sooner): after a ship's first drawing that shows nothing (-1e5) and a
 * close-up's glide's (-5e4), before the frame's own second and third
 * (minus her size, some -40 to -600; `ShipSprites`).
 */
const PLAN_FIRST = -3e4;
/** The stretch of scroll after the join over which the gates open, screens. */
const GATES_OPEN = 0.5;
/**
 * The hours between which the far line's silhouettes go out (`far/
 * FarLine.ts`): the combined fleet wears from 8.15, and from then its sails
 * are lit from the British side; by then the camera is up over it, and its
 * ships are the chart's glyphs.
 */
const FAR_UNTIL: readonly [number, number] = [7.9, 8.4];
/**
 * The fleets' labels (scene 2's own: "Nelson, 27 sail", "Villeneuve, 33
 * sail") in scene 3's far views: the heads' ids and the strengths lettered;
 * the eye's heights between which they come in, world km (the wear is seen
 * from 2.8 to 3.2 km, the plan from about 5; the low views have none); and
 * the screens between which they come in and go out, the plan's own (the
 * camera all but at rest there and the clock standing, so a label keeps its
 */
const HEAD_IDS = ["fleet-british", "fleet-combined"] as const;
const HEAD_COUNTS = ["27 sail", "33 sail"] as const;
const LABELS_KM: readonly [number, number] = [1.7, 2.5];
const LABELS_IN: readonly [number, number] = [7.75, 8.05];
const LABELS_OUT: readonly [number, number] = [9.3, 9.6];
/**
 * The bearings the eye looks along (degrees from north, either way)
 * between which the labels go out: the chart's lettering runs east, so an
 * eye looking east sees it run up the screen. The plan is seen along 048°
 * (the labels lie along the British columns' course there); the wear along
 * 082° to 086° (no labels: `backlog.md`).
 */
const LABELS_LOOK: readonly [number, number] = [56, 70];
/** The combined fleet's label stands by a point this far south of its rearmost ship of the line, world km (`before`: the plan in ink). */
const REAR_LABEL_KM = 1.25;
/** Real metres a world km at the fleets' latitude. */
const M_PER_KM = 1000 * Math.cos((LATITUDE * Math.PI) / 180);
/**
 * The close-ups' large drawing (`sprites/large.ts`) is asked for this many
 * screens before the glide in begins, from either side (two seconds and a
 * quarter of a reader's 800 px a second at 1280x720; the painter takes
 * about a second for it and the upload some frames), and let go beyond.
 * Between the two close-ups, which lie nearer each other than twice this,
 * it is the one the reader is going toward. And the close-up's ship keeps
 * her own-bearing drawing (`ShipSprites.focus`) from this many screens
 * before the glide to as many after it.
 */
const LARGE_LEAD = 2.5;
const FOCUS_LEAD = 0.5;
/** And one drawing of every ship its closest frame shows is asked for from this many screens before the glide (a second and a quarter of a reader's 800 px a second). */
const CLOSE_LEAD = 1.4;
/** Their place among the painters' work, as a point of the plan (1000 a point, the frame's own at 0 and below). */
const CLOSE_RANK = -50;
/**
 * And the flight's own views on its way to a close-up's rest and from it,
 * at these screens before the glide begins and after it ends (the way the
 * reader is coming from, then the way he will leave by): one drawing of
 * every ship each shows, with the closest frame's (session 60). Round the
 * Santísima Trinidad's bow the eye's bearing from each ship about her turns
 * a quarter in a fifth of a second at 800 px a second, and her neighbours
 * (the Héros, the San Agustín, the San Leandro, the San Francisco de Asís)
 * stood as their glyphs for up to 0.37 s, waiting for drawings nobody had
 * asked for before they were in the frame.
 */
const WAY_STEPS: readonly number[] = [0.05, 0.12, 0.19, 0.26, 0.33, 0.4, 0.47];

interface WayView {
  eye: Vector3;
  target: Vector3;
  fov: number;
}
/** (No allocation a frame.) */
const NO_WAY: readonly WayView[] = [];
/** The plan runs every frame within this many screens of a close-up's glide (its reach ahead is twice that for the points asked whole). */
const GLIDE_NEAR = 0.4;
const NO_HANDOVER = (): number => 0;
/**
 * The fly-to (stage B, B2 part 4; docs/scene-03-brief.md, "The fly-to";
 * docs/decisions.md, "Scene 3, stage B: B2 part 4"): a click on a ship of
 * the line glides the camera from the scroll's view to her card's view
 * (`cards/view.ts`) and, as her card closes, back.
 *
 * - The glide's time, seconds, by how far she is (`cards/view.ts`,
 *   `flySeconds`: 0.9 s to a ship near, up to 1.4 to the farthest, by how
 *   many times nearer the eye comes to her). The way back is the way in run
 *   backward and lasts as long, to the bit; after a flight on to another
 *   ship, or a glide cut short, the way back to the scroll's view lasts by
 *   its own ends (`glideSeconds`). Eased at both ends (no speed and no
 *   change of speed there).
 * - About her, not through her (the fleet pass lab's fly-to, measured in A3
 *   part 1): the eye's distance from her over the ground goes by its
 *   logarithm, its bearing from her the shorter way round, its height by its
 *   logarithm; the lens by its logarithm; the aim straight between the two
 *   views, turned to her ahead of the eye (FLY_AIM) so she stays in the
 *   frame.
 * - Over a ship in its way, not through her rigging: only where the eye's
 *   way passes within FLY_NEAR world km of another vessel over the ground
 *   (some 90 m: the scroll's own flight passes a ship no nearer than a
 *   hundred), the eye is lifted in one arc, nothing at either end and level
 *   through the middle (`flyArc`), so that it passes right over her FLY_OVER
 *   world km up (some 110 m: fifty over her trucks), less the farther off
 *   she lies, at most FLY_LIFT. Reckoned once as a glide begins, from
 *   FLY_SAMPLES points of the way between FLY_ENDS of it and the rest (the
 *   two ends are the scroll's view and the card's, each clear of every hull
 *   by its own rule). Most glides have none. (The first rule lifted the eye
 *   over any vessel within 160 m of its way, to 160 m and by a narrow arc:
 *   a glide from the lee column to the Victory rose 217 m and came down
 *   again within the second, the ships dots under it.)
 * - PAN_W: the card's room in the frame (how far the frame's middle stands
 *   to the right of her) follows what the scene asks as a critically damped
 *   spring of this rate, a second (it is there within half a second, with
 *   no speed at either end), so a change of it while she is flown to, once
 *   her drawing's box is known, is a glide and never a step.
 */
const FLY_AIM = 1.7;
const FLY_NEAR = 0.11;
const FLY_OVER = 0.14;
const FLY_LIFT = 0.2;
const FLY_SAMPLES = 64;
const FLY_ENDS = 0.12;
const PAN_W = 14;
/** The scroll's own view is asked of the painters every so many frames while a card is open, so the way back finds its drawings. */
const STORY_EVERY = 3;
/** A ship of the line under the pointer (`shipAt`): her box's least half width and height, CSS px; how much of her must show. */
const HIT_HALF = 9;
const HIT_TALL = 20;
const HIT_SHOWN = 0.25;
/** The fly-to's phases: none (the scroll's view), the glide in, at her card's view, the glide back. */
const FLY_NONE = 0;
const FLY_IN = 1;
const FLY_OPEN = 2;
const FLY_BACK = 3;
/** The arc of a glide's lift by how far the glide has come (its eased share): up over the first three tenths, level, down over the last three. */
const flyArc = (k: number): number =>
  smooth(0, 0.3, k) * (1 - smooth(0.7, 1, k));
/**
 * A glide's time, seconds, from the eye at A to the eye at B about a ship at
 * (`x`, `y`) on the sea (world km; `cards/view.ts`, `flySeconds`).
 */
const glideSeconds = (a: Vector3, b: Vector3, x: number, y: number): number =>
  flySeconds(
    Math.hypot(a.x - x, a.y - y, a.z),
    Math.hypot(b.x - x, b.y - y, b.z),
  );
/** Zero speed and zero change of speed at both ends. */
const glide = (t: number): number => {
  const x = Math.min(1, Math.max(0, t));
  return x * x * x * (x * (x * 6 - 15) + 10);
};
const NO_TRAIL = new Float64Array(0);

const smooth = (a: number, b: number, x: number): number => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** How far the ships' colour has come in at a screen of the scroll (`beats.ts`, COLOUR). */
const colourStage = (screens: number): number =>
  screens < COLOUR.hulls
    ? STAGE.ink
    : screens < COLOUR.flags
      ? STAGE.noFlags
      : STAGE.full;

/**
 * A layer of scene 3's in scene 2's chart: updated only while scene 3
 * draws. A lost context's return reaches the layer whether or not scene 3
 * draws (the chart calls it on the layers it holds, these gates; stage A's
 * review, 3.1: without it the drawings' layer went on reading its atlas
 * from the dead context and the large ships vanished until a reload).
 */
class Gated implements ChartLayer {
  on = false;
  constructor(private readonly inner: ChartLayer) {}
  update(frame: FrameInfo): void {
    if (this.on) this.inner.update(frame);
  }
  restore(): void {
    this.inner.restore?.();
  }
  dispose(): void {
    this.inner.dispose();
  }
}

/** Set from the page's address by measurements, held there to what a page can bear (Scene03Fleets.tsx; stage A's review, 3.4). */
export interface FleetsOptions {
  /** The painters (2; 1 to 4 from the address). */
  workers?: number;
  /** The atlas's layers (7; 1 to 8 from the address). */
  layers?: number;
  /** The uploads' slice of a frame, ms (3; 0.5 to 8 from the address). */
  uploadMs?: number;
  /** Without the engraved sea (a measurement). */
  noSea?: boolean;
  /** Without the plan ahead (a measurement: what it is worth). */
  noPlan?: boolean;
  /** A measurement: scene 2's p from which the layers are made (over 1: never before the join, so scene 2's frames are its own alone). */
  approach?: number;
  /** A check: parts of scene 3's own left out, by bits (1 the ships' places, 2 the layers, 4 the labels' hiding, 8 the camera). */
  skip?: number;
}

/** How far the making of the layers has come. */
type Made = "none" | "making" | "made";

export class FleetsDirector implements FleetsTakeover {
  readonly moves = new Movements();
  readonly rig: CameraRig;
  /** The drawings' layer and the sea, once made. */
  sprites: ShipSprites | null = null;
  sea: EngravedSea | null = null;
  /** The enemy on the horizon against the light, once made. */
  far: FarLine | null = null;
  /** The morning's signals at the flagships' trucks, once made. */
  signals: MorningSignals | null = null;
  /** The plan in ink (stage B, B1; `plan/PlanInk.ts`), once made. */
  ink: PlanInk | null = null;
  /** The ships' names in the review (stage B, B2; `names/ShipNames.ts`), once made. */
  names: ShipNames | null = null;
  /**
   * The scene's own text on screen (its card, its chapter marker: CSS px,
   * set by the scene as it is laid out, `setText`), which the plan's
   * lettering keeps clear of.
   */
  readonly text: ScreenText = {
    quads: [
      new Float64Array(8).fill(Number.NaN),
      new Float64Array(8).fill(Number.NaN),
      new Float64Array(8).fill(Number.NaN),
    ],
    weights: new Float64Array(3),
    count: 3,
  };
  /** The ships in the drawings' order (scene 2's dawn order). */
  readonly ships: SpriteShip[] = [];
  /** Each ship's mark among scene 2's fleet glyphs. */
  readonly marks: Int32Array;
  /** This frame: the scroll's screen, the clock, whether scene 3's own is on (past the join). */
  screens = 0;
  clock: number = MORNING.from;
  active = false;
  /** How long the atlas's writing took in idle slices, ms (0 if the layer wrote it in its frames). */
  primeMs = 0;
  /** The making's steps as they went, each the main thread's ms in its own task and the page's clock at its end (checks). */
  readonly makeSteps: [string, number, number][] = [];
  /** After each frame drawn (the checks' recorder). */
  onFrame: (() => void) | null = null;

  private made: Made = "none";
  private primed = false;
  private disposed = false;
  private spritesGate: Gated | null = null;
  private seaGate: Gated | null = null;
  private farGate: Gated | null = null;
  private signalsGate: Gated | null = null;
  private inkGate: Gated | null = null;
  private namesGate: Gated | null = null;
  /** The fleets' labels have been given the plan's ink and names to keep clear of. */
  private inkClear = false;
  private veil: Float32Array | null = null;
  private readonly places: FleetPlaces;
  private readonly aheadPlaces: FleetPlaces;
  private readonly aheadX: Float64Array;
  private readonly aheadY: Float64Array;
  private readonly aheadState: Int32Array;
  /** Each ship's own minute for a change of sails, 0 to 1 (the same every load). */
  private readonly spread: number[];
  private readonly view: InterludeView = {
    eye: new Vector3(),
    target: new Vector3(),
    fov: 40,
    marks: 1,
  };
  private readonly aheadEye = new Vector3();
  private readonly aheadTarget = new Vector3();
  private placedClock = Number.NaN;
  private placedStage = -1;
  /** Each fleet's ships of the line (the ships' indices), and its label's strengths' shares (the one lettered). */
  private readonly lineShips: [number[], number[]] = [[], []];
  private readonly headCounts: Float64Array[] = [];
  /** Scene 3's own is set on scene 2's layers (the gates, the lanterns, the labels). */
  private labelsOut = false;
  private lastScreens = 0;
  private dir = 1;
  private frameNo = 0;
  /**
   * The close-ups (`closeups.ts`): each ship's index, her anchor and head
   * while the clock stands at 11.00 (world km, degrees), the hour's and the
   * colour's code she shows then, and the closest frame's eye, target and
   * lens, for which her large drawing is made.
   */
  readonly closes: {
    spec: CloseUp;
    index: number;
    x: number;
    y: number;
    heading: number;
    state: number;
    eye: Vector3;
    target: Vector3;
    fov: number;
    /** The eye where the flight rests about the close-up. */
    restEye: Vector3;
    /** Every ship while the clock stands there (world km, degrees) and the code she shows. */
    xs: Float64Array;
    ys: Float64Array;
    headings: Float64Array;
    states: Int32Array;
    /** The flight's views on its way to her rest and from it (WAY_STEPS). */
    before: WayView[];
    after: WayView[];
  }[] = [];
  private focused = -1;
  /**
   * A ship's card (stage B, B2 part 3; `cards/view.ts`): the ship whose card
   * is open (her index; -1: none), the quarter of hers the eye stands off
   * (her lit one at the hour the card opened) and how far the frame's middle
   * stands to the right of her, CSS px (her card's room). While one is open
   * the camera stands in the card's view of her, wherever the scroll is.
   */
  private readonly carded = {
    index: -1,
    /** Where the eye stands: its bearing from her head and how far down it looks, degrees, and the rule it was taken by (`cards/view.ts`, `cardStand`). */
    quarter: 45,
    depression: 6,
    rule: 0,
    /** Her card's room as the scene asks it, CSS px, and as this frame has it (it follows by PAN_W), with its speed, px a second. */
    panPx: 0,
    pan: 0,
    panV: 0,
  };
  /**
   * The fly-to (B2 part 4): its phase; the view its glide began in (the
   * glide in) or leaves (the glide back: the same way, run backward to the
   * scroll's view as it is that frame); the frame's time it began at (NaN:
   * the next frame's); its arc's height, world km; its time, seconds
   * (`glideSeconds`; NaN: reckoned as it begins); whether the glide in began in the
   * scroll's own view (`home`: then the way back keeps its time); how far it
   * has come, 0 to 1; the last frame's time (the pan's own clock).
   */
  private readonly fly = {
    phase: FLY_NONE,
    eye: new Vector3(),
    target: new Vector3(),
    fov: 40,
    t0: Number.NaN,
    lift: 0,
    seconds: Number.NaN,
    home: false,
    share: 0,
    last: Number.NaN,
  };
  /** The card's view of its ship and the scroll's own view, this frame (world km; the lens of the scroll's). */
  private readonly cardEye = new Vector3();
  private readonly cardTarget = new Vector3();
  private readonly storyEye = new Vector3();
  private readonly storyTarget = new Vector3();
  private storyFov = 40;
  /** A check's clock for the fly-to: seconds a frame (null: the frame's own time). */
  flyStep: number | null = null;
  private flyTime = 0;
  /** Called as a glide back ends: the camera is the scroll's again (the scene lets the scroll go). */
  onCardGone: (() => void) | null = null;

  constructor(
    private readonly stage: RoadStage,
    private readonly options: FleetsOptions = {},
  ) {
    const moves = this.moves;
    this.approach = options.approach ?? APPROACH_P;
    this.rig = new CameraRig(fleetsFlight(moves));
    const n = moves.ids.length;
    this.places = moves.places();
    this.aheadPlaces = moves.places();
    this.aheadX = new Float64Array(n);
    this.aheadY = new Float64Array(n);
    this.aheadState = new Int32Array(n);
    const order = [...BRITISH, ...COMBINED];
    this.marks = Int32Array.from(moves.ships, (ship) => order.indexOf(ship));
    this.spread = moves.ids.map((_, i) => {
      const x = Math.sin((i + 1) * 12.9898) * 43758.5453;
      return x - Math.floor(x);
    });
    moves.ships.forEach((ship, i) => {
      if (ship.group !== "frigates")
        this.lineShips[ship.side === "british" ? 0 : 1].push(i);
    });
    const heads = roadHeads();
    HEAD_IDS.forEach((id, f) => {
      const counts = heads.find((spec) => spec.id === id)?.counts ?? [];
      const at = counts.indexOf(HEAD_COUNTS[f]);
      if (at < 0)
        throw new Error(`scene 3: the label ${id} has no "${HEAD_COUNTS[f]}"`);
      const shares = new Float64Array(counts.length);
      shares[at] = 1;
      this.headCounts.push(shares);
    });
    moves.at(MORNING.from, this.places);
    moves.ids.forEach((id, i) => {
      this.ships.push({
        id,
        x: worldX(this.places.lon[i]),
        y: worldY(this.places.lat[i]),
        heading: this.places.heading[i],
        // The Thémis, a 12-pounder frigate 0.9 of the French type's length.
        scale: id === "themis" ? 0.9 : 1,
      });
    });
    for (const spec of CLOSE_UPS) {
      const index = moves.ids.indexOf(spec.ship);
      if (index < 0) throw new Error(`scene 3: no ship ${spec.ship}`);
      const middle = (spec.span[1] + spec.span[2]) / 2;
      const clock = fleetsClock(middle);
      moves.at(clock, this.aheadPlaces);
      const close = {
        spec,
        index,
        x: worldX(this.aheadPlaces.lon[index]),
        y: worldY(this.aheadPlaces.lat[index]),
        heading: this.aheadPlaces.heading[index],
        state:
          STATES.indexOf(morningState(clock, this.spread[index])) +
          4 * STAGE.full,
        eye: new Vector3(),
        target: new Vector3(),
        fov: 40,
        restEye: new Vector3(),
        xs: Float64Array.from(this.aheadPlaces.lon, worldX),
        ys: Float64Array.from(this.aheadPlaces.lat, worldY),
        headings: Float64Array.from(this.aheadPlaces.heading),
        states: Int32Array.from(
          this.spread,
          (share) =>
            STATES.indexOf(morningState(clock, share)) + 4 * STAGE.full,
        ),
        before: [] as WayView[],
        after: [] as WayView[],
      };
      this.closes.push(close);
      close.fov = this.viewAt(middle, close.eye, close.target);
      for (const off of WAY_STEPS)
        for (const [list, at] of [
          [close.before, spec.span[0] - off],
          [close.after, spec.span[3] + off],
        ] as const) {
          const way: WayView = {
            eye: new Vector3(),
            target: new Vector3(),
            fov: 40,
          };
          way.fov = this.viewAt(at, way.eye, way.target);
          list.push(way);
        }
      // (The flight's own pose there, without the glide in.)
      this.rig.evaluate(middle / FLEETS_STORY, close.restEye, this.aheadTarget);
    }
  }

  /**
   * The camera at a screen of the scroll: the flight's, and through a
   * close-up the glide in to her head laid over it (`closeups.ts`). Writes
   * the eye and the target, world km; returns the lens, degrees.
   */
  viewAt(screens: number, eye: Vector3, target: Vector3): number {
    let fov = this.rig.evaluate(screens / FLEETS_STORY, eye, target);
    for (let k = 0; k < this.closes.length; k++) {
      const c = this.closes[k];
      const e = closeShare(c.spec, screens);
      if (e > 0)
        fov = closeView(
          c.spec,
          e,
          c.x,
          c.y,
          c.heading,
          M_PER_KM,
          fov,
          eye,
          target,
        );
    }
    return fov;
  }

  /**
   * The close-ups' large drawing and their ships' own-bearing drawings, by
   * the scroll: the large drawing of the close-up the reader is in or going
   * toward is asked for LARGE_LEAD screens ahead, kept while he is within
   * that of it, and let go beyond (the drawings' layer lets go of one that
   * has not been wanted for a second and a half).
   */
  private closeUps(sprites: ShipSprites, carded = false, large = true): void {
    const s = this.screens;
    let pick = -1;
    let focus = -1;
    for (let k = 0; k < this.closes.length; k++) {
      const [from, , , to] = this.closes[k].spec.span;
      if (s >= from - FOCUS_LEAD && s <= to + FOCUS_LEAD) focus = k;
      if (s < from - LARGE_LEAD || s > to + LARGE_LEAD) continue;
      if (s >= from && s <= to) {
        pick = k;
        break;
      }
      // Ahead of the reader rather than behind him; else the nearer.
      const ahead = this.dir > 0 ? from > s : to < s;
      if (pick < 0 || ahead) pick = k;
    }
    if (pick >= 0) {
      const c = this.closes[pick];
      // Her atlas drawings at the pose the flight rests in, too: she has
      // her drawing whenever the camera comes there.
      sprites.prefetchShipAt(
        c.index,
        c.restEye,
        40,
        c.x,
        c.y,
        c.heading,
        c.state,
      );
      // (While a card is open, `carded`: the large drawing only where the
      // card's own view asks for none, and nothing of what follows: the
      // scroll stands, and the card's ship holds the layer's one hold.)
      if (large)
        sprites.wantLarge(
          c.index,
          c.eye,
          c.target,
          c.fov,
          c.x,
          c.y,
          c.heading,
          c.state,
        );
      // And, nearer the glide, one drawing of every ship the closest frame
      // shows, as it shows her (of the third size at the largest): its
      // long lens draws ships two and three kilometres off large enough
      // for a drawing within a second, faster than the painters can follow
      // every size on the way, and the drawings' layer shows a ship with
      // nothing of her view ready the nearest drawing of hers it has
      // (`ShipSprites.nearOf`). Every frame: a drawing asked for less often
      // is given up between the askings.
      const [from, , , to] = c.spec.span;
      if (!carded && s >= from - CLOSE_LEAD && s <= to + CLOSE_LEAD) {
        sprites.prefetchAt(
          c.eye,
          c.target,
          c.fov,
          // (Before the frame's own drawings, not after them as the plan's
          // are: asked for as the plan's they waited behind every frame's
          // for the whole of the allied line's pass and were not drawn.)
          CLOSE_RANK,
          c.xs,
          c.ys,
          c.headings,
          c.states,
          true,
          2,
        );
        // And the flight's way to her rest, or from it, as the reader goes
        // (every other frame: a drawing the plan asked for is kept four).
        const way =
          (this.frameNo & 1) === 1
            ? NO_WAY
            : this.dir > 0
              ? s < from
                ? c.before
                : c.after
              : s > to
                ? c.after
                : c.before;
        for (let k = 0; k < way.length; k++)
          sprites.prefetchAt(
            way[k].eye,
            way[k].target,
            way[k].fov,
            CLOSE_RANK,
            c.xs,
            c.ys,
            c.headings,
            c.states,
            true,
            2,
          );
      }
    }
    if (carded) return;
    const ship = focus >= 0 ? this.closes[focus].index : -1;
    if (ship !== this.focused) {
      if (ship >= 0) sprites.focus(ship);
      else sprites.unfocus();
      this.focused = ship;
    }
  }

  /**
   * Flies to a ship's card's view (stage B, B2 parts 3 and 4): from the next
   * frame the camera glides from the view it has (the scroll's, or another
   * ship's card's) to the fly-to's last view of her (`cards/view.ts`), off
   * her lit quarter by the sun of this hour, the frame's middle `panPx` CSS
   * px to the right of her (negative: to the left), where her card is to
   * stand; her name over her mastheads gives way (her card names her).
   * Called again for the ship whose card is open, it sets her card's room
   * alone, which the camera follows without a step. False for no ship of the
   * scene's, and while the scene does not draw its own frames.
   */
  openCard(index: number, panPx: number): boolean {
    if (index < 0 || index >= this.ships.length || !this.active) return false;
    const c = this.carded;
    const f = this.fly;
    if (c.index === index && f.phase !== FLY_BACK) {
      c.panPx = panPx;
      return true;
    }
    // A new glide, from the view as the last frame had it (the scroll's own
    // where no card was open: then the way back is this way run backward).
    f.eye.copy(this.view.eye);
    f.target.copy(this.view.target);
    f.fov = this.view.fov;
    f.home = c.index < 0;
    if (f.home) this.storyEye.copy(this.view.eye);
    f.phase = FLY_IN;
    f.t0 = Number.NaN;
    f.seconds = Number.NaN;
    f.share = 0;
    if (c.index < 0) f.last = Number.NaN;
    const stand = this.standFor(index, panPx);
    c.quarter = stand.bearing;
    c.depression = stand.depression;
    c.rule = stand.rule;
    c.index = index;
    c.panPx = panPx;
    c.pan = panPx;
    c.panV = 0;
    if (this.names) this.names.carded = index;
    return true;
  }

  /**
   * Where the card's eye stands for a ship (`cards/view.ts`, `cardStand`):
   * off a quarter of her lit side, by the sun of this hour, where its view
   * is clear of her neighbours as the clock has them; else from her lit side
   * nearer her broadside, or higher, where her hull is not covered; else
   * from her shaded side.
   */
  private standFor(index: number, panPx: number): CardStand {
    const sh = this.ships[index];
    const truck = (lookRegistry().byShip.get(sh.id)?.truck ?? 55) * sh.scale;
    const frame = this.stage.chart.peekFrame();
    const pan = panPx / cardScale(truck, frame.height / frame.dpr);
    const n = this.ships.length;
    for (let i = 0; i < n; i++) {
      this.aheadX[i] = this.ships[i].x;
      this.aheadY[i] = this.ships[i].y;
      this.standHeadings[i] = this.ships[i].heading;
    }
    // (Within a frame of 16:9 at the widest, about her and her card: a
    // wider screen sees the same side of her, with more of the fleets to
    // either hand.)
    return cardStand(
      truck,
      M_PER_KM,
      pan,
      Math.min(16 / 9, frame.width / frame.height),
      index,
      this.aheadX,
      this.aheadY,
      this.standHeadings,
      sunAt(this.clock)[1],
      this.stand,
    );
  }
  private readonly stand: CardStand = { bearing: 45, depression: 6, rule: 0 };
  private readonly standHeadings = new Float64Array(this.moves.ids.length);

  /**
   * Closes the card's view: from the next frame the camera glides back to
   * the scroll's view, the way it came (`onCardGone` as it gets there); her
   * name over her mastheads may come back. `atOnce`: without the glide (the
   * scene no longer draws its own frames, or goes).
   */
  closeCard(atOnce = false): void {
    const c = this.carded;
    const f = this.fly;
    if (c.index < 0) return;
    if (this.names) this.names.carded = -1;
    if (atOnce || !this.active) {
      this.endCard();
      return;
    }
    if (f.phase === FLY_BACK) return;
    // The way in run backward keeps its time, from her card's view at rest;
    // else (a flight on, a glide cut short) the way back's time is by its
    // own ends: the view it leaves and the scroll's (as the last frame had
    // it; the scroll stands while a card is open). Known now, so the page's
    // own come back in step with it (`Scene03Fleets.tsx`, GROUND_BACK).
    if (f.phase !== FLY_OPEN || Number.isNaN(f.seconds)) f.home = false;
    if (!f.home) {
      const sh = this.ships[c.index];
      f.seconds = glideSeconds(this.storyEye, this.view.eye, sh.x, sh.y);
    }
    f.eye.copy(this.view.eye);
    f.target.copy(this.view.target);
    f.fov = this.view.fov;
    f.phase = FLY_BACK;
    f.t0 = Number.NaN;
    f.share = 0;
  }

  /** The glide back is done (or cut short): the camera is the scroll's again, and the drawings' asking by the scroll. */
  private endCard(): void {
    const had = this.carded.index >= 0;
    this.carded.index = -1;
    this.fly.phase = FLY_NONE;
    this.fly.share = 0;
    if (this.names) this.names.carded = -1;
    // (The close-ups' hold on a ship is set again by the scroll: `closeUps`.)
    this.sprites?.unfocus();
    if (this.sprites) this.sprites.gliding = false;
    this.focused = -1;
    if (had) this.onCardGone?.();
  }

  /** The frame's view as last set: the eye and the aim (world km) and the lens (checks). */
  get frameView(): InterludeView {
    return this.view;
  }

  /** The ship whose card is open or being closed (her index), or -1. */
  get cardShip(): number {
    return this.carded.index;
  }

  /** The eye's bearing from her head in the card's view, degrees; how far down it looks; and the rule it stands by (checks; `cardStand`). */
  get cardQuarter(): number {
    return this.carded.quarter;
  }
  get cardDepression(): number {
    return this.carded.depression;
  }
  get cardRule(): number {
    return this.carded.rule;
  }

  /** The fly-to's phase: 0 none, 1 the glide in, 2 at her card's view, 3 the glide back; and how far a glide has come, 0 to 1. */
  get cardPhase(): number {
    return this.fly.phase;
  }
  get cardShare(): number {
    return this.fly.share;
  }

  /** The time of the glide on its way or last flown, seconds (`cards/view.ts`, `flySeconds`; NaN while a glide in waits for its first frame; the way back's is known as soon as it is asked for). */
  get cardSeconds(): number {
    return this.fly.seconds;
  }

  /** Has the camera come to rest in the card's view, her card's room as asked? */
  get cardAt(): boolean {
    return this.fly.phase === FLY_OPEN && this.carded.pan === this.carded.panPx;
  }

  /**
   * The card's ship as the last frame drew her, CSS px from the canvas's
   * top left: her drawing's box (left, top, right, bottom, into `out`), once
   * the camera rests in the card's view and she shows the one drawing made
   * for it (not her glyph, nor a drawing of another bearing shown while that
   * one is made). False until then, and where no card is open.
   */
  cardBox(out: number[]): boolean {
    const i = this.carded.index;
    const sprites = this.sprites;
    if (i < 0 || !sprites || !this.active || !this.cardAt) return false;
    const key = sprites.fineKeyAt(i, this.cardEye, CARD_FOV);
    if (sprites.shownKey(i) !== key || !sprites.isReady(key)) return false;
    if (!sprites.boxOf(i, out)) return false;
    const dpr = this.stage.chart.peekFrame().dpr;
    for (let k = 0; k < 4; k++) out[k] /= dpr;
    return true;
  }

  /**
   * Where the card's ship's drawing will stand once the camera rests in her
   * card's view with her card's room `panPx`: its box, CSS px from the
   * canvas's top left (into `out`), by the drawing made for that view, as
   * soon as the painters have it (before the camera is there: the scene sets
   * her card's room by it while she is flown to). False until that drawing
   * is ready.
   */
  cardBoxAhead(panPx: number, out: number[]): boolean {
    const c = this.carded;
    const sprites = this.sprites;
    if (c.index < 0 || !sprites || !this.active) return false;
    const sh = this.ships[c.index];
    const truck = (lookRegistry().byShip.get(sh.id)?.truck ?? 55) * sh.scale;
    const frame = this.stage.chart.peekFrame();
    const w = frame.width / frame.dpr;
    const h = frame.height / frame.dpr;
    cardView(
      sh.x,
      sh.y,
      sh.heading,
      truck,
      M_PER_KM,
      c.quarter,
      panPx / cardScale(truck, h),
      this.aheadEye,
      this.aheadTarget,
      c.depression,
    );
    const key = sprites.fineKeyAt(c.index, this.aheadEye, CARD_FOV);
    if (!sprites.isReady(key) || !sprites.extentOf(key, out)) return false;
    // Her anchor in that frame and the px a metre of her there, as the
    // drawings' layer reckons them: by her depth along the view's axis (the
    // camera has no roll).
    const e = this.aheadEye;
    const t = this.aheadTarget;
    let fx = t.x - e.x;
    let fy = t.y - e.y;
    let fz = t.z - e.z;
    const length = Math.hypot(fx, fy, fz);
    fx /= length;
    fy /= length;
    fz /= length;
    const flat = Math.hypot(fx, fy);
    const ex = fy / flat;
    const ey = -fx / flat;
    const rx = sh.x - e.x;
    const ry = sh.y - e.y;
    const rz = -e.z;
    const depth = rx * fx + ry * fy + rz * fz;
    if (!(depth > 1e-6)) return false;
    const pxPerRadian = h / (2 * Math.tan((CARD_FOV * Math.PI) / 360));
    const across = rx * ex + ry * ey;
    const up = rx * (ey * fz) + ry * (-ex * fz) + rz * (ex * fy - ey * fx);
    const ax = w / 2 + (pxPerRadian * across) / depth;
    const ay = h / 2 - (pxPerRadian * up) / depth;
    const s = pxPerRadian / (depth * M_PER_KM);
    out[0] = ax + out[0] * s;
    out[1] = ay + out[1] * s;
    out[2] = ax + out[2] * s;
    out[3] = ay + out[3] * s;
    return true;
  }

  /**
   * The ship of the line under a point of the frame (CSS px from the
   * canvas's top left), her index, or -1. Only a ship that shows (her glyph
   * or her drawing at HIT_SHOWN and more); never a frigate or a small craft.
   *
   * - A ship whose own box holds the point: her drawing's box where she
   *   shows it at rest, else a box about her place by her size and the side
   *   she shows. Where several do, the nearest the eye: she is drawn over
   *   the others.
   * - Else a ship far off, too small to be hit: the point within HIT_HALF
   *   by HIT_TALL of her (her own box grown to that). Where several are (a
   *   line seen along itself, its ships a few px apart on the horizon), the
   *   one whose middle is nearest the point, so each of them can be clicked
   *   however they crowd. (By the nearest the eye alone, as at first, the
   *   eight ships the review's camera never comes near could not be clicked
   *   from anywhere: the allied van's six and the weather column's last two
   *   always lay within a nearer ship's grown box.)
   */
  shipAt(x: number, y: number): number {
    const sprites = this.sprites;
    if (!sprites || !this.active) return -1;
    const frame = this.stage.chart.peekFrame();
    const camera = frame.camera;
    const { fleets } = this.stage.handoff;
    const w = frame.width / frame.dpr;
    const h = frame.height / frame.dpr;
    const pxPerRadian = frame.pxPerRadian / frame.dpr;
    const reg = lookRegistry();
    const v = this.hitPoint;
    const box = this.hitBox;
    let best = -1;
    let nearest = Number.POSITIVE_INFINITY;
    let far = -1;
    let least = Number.POSITIVE_INFINITY;
    for (let f = 0; f < 2; f++) {
      const line = this.lineShips[f];
      for (let k = 0; k < line.length; k++) {
        const i = line[k];
        const sh = this.ships[i];
        const m = this.marks[i];
        const laid = m >= 0 ? fleets.drawn.alpha[m] : 0;
        const shown = Math.max(
          laid * sprites.glyphAlpha[i],
          sprites.drawnAlpha[i] * sprites.hazeAlpha[i],
        );
        if (!(shown >= HIT_SHOWN)) continue;
        v.set(sh.x, sh.y, 0).applyMatrix4(camera.matrixWorldInverse);
        const depth = -v.z;
        if (!(depth > 0.001)) continue;
        v.applyMatrix4(camera.projectionMatrix);
        const sx = ((v.x + 1) / 2) * w;
        const sy = ((1 - v.y) / 2) * h;
        if (sprites.boxOf(i, box)) {
          for (let b = 0; b < 4; b++) box[b] /= frame.dpr;
        } else {
          const tall =
            ((reg.byShip.get(sh.id)?.truck ?? 55) * sh.scale * pxPerRadian) /
            (depth * M_PER_KM);
          // Broadside on she is some one and a half of her truck's height
          // long with her jib-boom and her boom; end on, her yards' width.
          const bearing =
            Math.atan2(frame.eye.x - sh.x, frame.eye.y - sh.y) -
            (sh.heading * Math.PI) / 180;
          const half = tall * (0.3 + 0.48 * Math.abs(Math.sin(bearing)));
          box[0] = sx - half;
          box[2] = sx + half;
          box[1] = sy - 1.04 * tall;
          box[3] = sy + 0.06 * tall;
        }
        if (x >= box[0] && x <= box[2] && y >= box[1] && y <= box[3]) {
          if (depth < nearest) {
            nearest = depth;
            best = i;
          }
          continue;
        }
        // Too small to be hit: her box grown about its middle.
        const cx = (box[0] + box[2]) / 2;
        const cy = (box[1] + box[3]) / 2;
        const halfW = Math.max(HIT_HALF, (box[2] - box[0]) / 2);
        const halfH = Math.max(HIT_TALL / 2, (box[3] - box[1]) / 2);
        if (Math.abs(x - cx) > halfW || Math.abs(y - cy) > halfH) continue;
        const off = Math.hypot(x - cx, y - cy);
        if (off < least) {
          least = off;
          far = i;
        }
      }
    }
    return best >= 0 ? best : far;
  }
  private readonly hitPoint = new Vector3();
  private readonly hitBox = [0, 0, 0, 0];

  /**
   * The eye, the aim and the lens `u` of the way (0 to 1) from the view A to
   * the view B about the ship at (`x`, `y`), into the frame's own view (the
   * fly-to's way: see the notes over FLY_AIM). `lift`: the arc's height,
   * world km.
   */
  private flyView(
    aEye: Vector3,
    aTarget: Vector3,
    aFov: number,
    bEye: Vector3,
    bTarget: Vector3,
    bFov: number,
    u: number,
    x: number,
    y: number,
    lift: number,
  ): void {
    const k = glide(u);
    const d0 = Math.max(1e-4, Math.hypot(aEye.x - x, aEye.y - y));
    const d1 = Math.max(1e-4, Math.hypot(bEye.x - x, bEye.y - y));
    const a0 = Math.atan2(aEye.x - x, aEye.y - y);
    let da = Math.atan2(bEye.x - x, bEye.y - y) - a0;
    if (da > Math.PI) da -= 2 * Math.PI;
    if (da < -Math.PI) da += 2 * Math.PI;
    const d = d0 * Math.exp(k * Math.log(d1 / d0));
    const a = a0 + da * k;
    const z0 = Math.max(1e-4, aEye.z);
    const z1 = Math.max(1e-4, bEye.z);
    this.view.eye.set(
      x + Math.sin(a) * d,
      y + Math.cos(a) * d,
      z0 * Math.exp(k * Math.log(z1 / z0)) + lift * flyArc(k),
    );
    // The aim turns to her ahead of the eye, so she stays in the frame.
    this.view.target.lerpVectors(aTarget, bTarget, glide(u * FLY_AIM));
    this.view.fov = aFov * Math.exp(k * Math.log(bFov / aFov));
  }

  /**
   * The arc's height for the way from the view A to the view B about ship
   * `own` (world km): what lifts the eye over every other vessel its way
   * passes within FLY_NEAR of over the ground (see the notes over FLY_AIM);
   * 0 for a way that passes none.
   */
  private flyLift(aEye: Vector3, bEye: Vector3, own: number): number {
    const sh = this.ships[own];
    const d0 = Math.max(1e-4, Math.hypot(aEye.x - sh.x, aEye.y - sh.y));
    const d1 = Math.max(1e-4, Math.hypot(bEye.x - sh.x, bEye.y - sh.y));
    const a0 = Math.atan2(aEye.x - sh.x, aEye.y - sh.y);
    let da = Math.atan2(bEye.x - sh.x, bEye.y - sh.y) - a0;
    if (da > Math.PI) da -= 2 * Math.PI;
    if (da < -Math.PI) da += 2 * Math.PI;
    const z0 = Math.max(1e-4, aEye.z);
    const z1 = Math.max(1e-4, bEye.z);
    let lift = 0;
    for (let n = 1; n < FLY_SAMPLES; n++) {
      const k = n / FLY_SAMPLES;
      if (k < FLY_ENDS || k > 1 - FLY_ENDS) continue;
      const d = d0 * Math.exp(k * Math.log(d1 / d0));
      const a = a0 + da * k;
      const ex = sh.x + Math.sin(a) * d;
      const ey = sh.y + Math.cos(a) * d;
      const z = z0 * Math.exp(k * Math.log(z1 / z0));
      let near = Number.POSITIVE_INFINITY;
      for (let j = 0; j < this.ships.length; j++) {
        if (j === own) continue;
        const other = this.ships[j];
        near = Math.min(near, Math.hypot(other.x - ex, other.y - ey));
      }
      if (near >= FLY_NEAR) continue;
      const over = FLY_OVER * smooth(0, 0.6, (FLY_NEAR - near) / FLY_NEAR);
      lift = Math.max(lift, (over - z) / flyArc(k));
    }
    return Math.min(FLY_LIFT, Math.max(0, lift));
  }

  /**
   * A frame with a card open or closing (B2 part 4): the camera on its glide
   * to the card's view of its ship, at rest in it, or on its glide back to
   * the scroll's view (which `draw` has just written into the frame's view);
   * her drawings for the card's view asked first of all, and the scroll's
   * own view's kept asked for, so the way back finds them.
   */
  private cardFrame(time: number): void {
    const c = this.carded;
    const f = this.fly;
    const sh = this.ships[c.index];
    const truck = (lookRegistry().byShip.get(sh.id)?.truck ?? 55) * sh.scale;
    const frame = this.stage.chart.peekFrame();
    // The scroll's own view, as this frame would have had it.
    this.storyEye.copy(this.view.eye);
    this.storyTarget.copy(this.view.target);
    this.storyFov = this.view.fov;
    // The fly-to's clock: the frame's, or a check's own step a frame.
    let now = time;
    if (this.flyStep !== null) {
      this.flyTime += this.flyStep;
      now = this.flyTime;
    }
    const dt = Number.isNaN(f.last)
      ? 0
      : Math.min(0.1, Math.max(0, now - f.last));
    f.last = now;
    // Her card's room follows what the scene asks, without a step.
    for (let left = dt; left > 1e-6; left -= 1 / 120) {
      const h = Math.min(left, 1 / 120);
      c.panV += (PAN_W * PAN_W * (c.panPx - c.pan) - 2 * PAN_W * c.panV) * h;
      c.pan += c.panV * h;
    }
    if (Math.abs(c.panPx - c.pan) < 0.05 && Math.abs(c.panV) < 1) {
      c.pan = c.panPx;
      c.panV = 0;
    }
    cardView(
      sh.x,
      sh.y,
      sh.heading,
      truck,
      M_PER_KM,
      c.quarter,
      c.pan / cardScale(truck, frame.height / frame.dpr),
      this.cardEye,
      this.cardTarget,
      c.depression,
    );
    const sprites = this.made === "made" ? this.sprites : null;
    if (f.phase === FLY_IN || f.phase === FLY_BACK) {
      const back = f.phase === FLY_BACK;
      if (Number.isNaN(f.t0)) {
        f.t0 = now;
        f.lift = back
          ? this.flyLift(this.storyEye, f.eye, c.index)
          : this.flyLift(f.eye, this.cardEye, c.index);
        // The way in's time by how far she is (the way back's is set as it
        // is asked for: `closeCard`).
        if (!back) f.seconds = glideSeconds(f.eye, this.cardEye, sh.x, sh.y);
        else if (Number.isNaN(f.seconds))
          f.seconds = glideSeconds(this.storyEye, f.eye, sh.x, sh.y);
      }
      const t = Math.min(1, Math.max(0, (now - f.t0) / f.seconds));
      f.share = t;
      if (back) {
        if (t >= 1) {
          // The scroll's view again, to the bit, and its own asking.
          this.view.eye.copy(this.storyEye);
          this.view.target.copy(this.storyTarget);
          this.view.fov = this.storyFov;
          this.endCard();
          return;
        }
        // The way it came, run backward: from the scroll's view as it is
        // now to the view the glide back began in.
        this.flyView(
          this.storyEye,
          this.storyTarget,
          this.storyFov,
          f.eye,
          f.target,
          f.fov,
          1 - t,
          sh.x,
          sh.y,
          f.lift,
        );
      } else {
        this.flyView(
          f.eye,
          f.target,
          f.fov,
          this.cardEye,
          this.cardTarget,
          CARD_FOV,
          t,
          sh.x,
          sh.y,
          f.lift,
        );
        if (t >= 1) f.phase = FLY_OPEN;
      }
    }
    if (f.phase === FLY_OPEN) {
      this.view.eye.copy(this.cardEye);
      this.view.target.copy(this.cardTarget);
      this.view.fov = CARD_FOV;
      f.share = 1;
    }
    if (!sprites) return;
    const back = f.phase === FLY_BACK;
    // In a glide every drawing stands at her own size (`ShipSprites.gliding`).
    sprites.gliding = f.phase === FLY_IN || back;
    // The large drawing (`sprites/large.ts`) is one ship's at a time. Where
    // the card's view shows her larger than the atlas draws her (a screen
    // over 1920 × 1080 device px) it is hers while her card is open, and a
    // close-up's is made again on the way back; where it does not, a
    // close-up's is kept through the card (the owner's laptop: a card opened
    // within a close-up changes nothing of the close-up's own frames).
    const large =
      !back &&
      sprites.largeWanted(c.index, this.cardEye, this.cardTarget, CARD_FOV);
    if (!back) {
      // Her own drawing at the card's view before every other, and held
      // whatever else is asked.
      sprites.prefetchShip(c.index, this.cardEye, CARD_FOV);
      if (large)
        sprites.wantLarge(c.index, this.cardEye, this.cardTarget, CARD_FOV);
    }
    this.closeUps(sprites, true, !large);
    // The scroll's own view, for the way back: what it shows, asked for as
    // the plan's nearest point is.
    if (this.frameNo % STORY_EVERY === 0)
      sprites.prefetch(this.storyEye, this.storyTarget, this.storyFov, 1);
  }

  /**
   * What the making has for the head of a frame, before the frame's
   * drawing, one a frame: there the GPU's side has done the last frame and
   * has nothing waiting, so a call that waits for it (`SpriteAtlas.ask`,
   * the GL's answer) does not wait long. Both frame loops run it (`near`,
   * `draw`).
   */
  private readonly heads: { work: () => void; done: () => void }[] = [];
  private head(): void {
    const next = this.heads.shift();
    if (!next) return;
    next.work();
    next.done();
  }
  private atHead(work: () => void): Promise<void> {
    return new Promise((done) => {
      this.heads.push({ work, done });
    });
  }

  /** Scene 2 draws its own frame at p: scene 3's layers stand by, and are made as the reader nears. */
  near(p: number): void {
    this.head();
    if (this.active) this.setActive(false);
    if (this.labelsOut) this.handBack();
    if (p >= this.approach && this.made === "none") void this.make(true);
  }

  /**
   * Scene 3's frame at a screen of its scroll. Past its story, through
   * scene 4's join (handoff.ts, EXPECTS_JOIN), the frame is its last,
   * held: the chart stands there until scene 4's painting covers it.
   */
  draw(at: number, time: number): void {
    if (this.disposed) return;
    const screens = Math.min(at, FLEETS_STORY);
    this.head();
    this.frameNo++;
    this.screens = screens;
    this.clock = fleetsClock(screens);
    // A reader who landed here: the layers made in these frames.
    if (this.made === "none") void this.make(false);
    const own = screens > FLEETS_BEATS.join[1];
    const skip = this.options.skip ?? 0;
    this.setActive(own && this.made === "made" && !(skip & 2));
    if (Math.abs(screens - this.lastScreens) > 1e-6)
      this.dir = screens > this.lastScreens ? 1 : -1;
    this.lastScreens = screens;
    if (own) {
      this.view.fov = this.viewAt(screens, this.view.eye, this.view.target);
      if (this.carded.index >= 0) this.cardFrame(time);
      // (On the glide back the scroll's own asking is on again: the scroll
      // stands, so the plan asks for the points about it.)
      if (this.carded.index < 0 || this.fly.phase === FLY_BACK) {
        // (Every frame about a close-up's glide: there the plan asks, beside
        // the glide's end, for what the scroll's own next points show, and a
        // drawing asked for every third frame is given up between askings.)
        if (!this.options.noPlan && (this.frameNo % 3 === 0 || this.byGlide()))
          this.plan();
        if (this.carded.index < 0 && this.sprites && this.made === "made")
          this.closeUps(this.sprites);
      }
    } else if (this.carded.index >= 0) this.closeCard(true);
    this.stage.draw(
      1,
      time,
      own && !(skip & 8) ? this.view : undefined,
      this.before,
    );
    this.onFrame?.();
  }

  /** Scene 3's own, set over scene 2's state at its end, before the frame is drawn. */
  private readonly before = (): void => {
    const s = this.screens;
    const join = FLEETS_BEATS.join[1];
    const { fleets, layout, lanterns, heads } = this.stage.handoff;
    const own = s > join;
    // Through the join the frame is scene 2's own, by its own tables.
    layout.gateFloor = own ? smooth(join, join + GATES_OPEN, s) : 0;
    lanterns.dim = own ? 1 - smooth(join, FLEETS_BEATS.dawn[1] - 0.6, s) : 1;
    // The fleets' labels have given way to the ships in scene 2's last
    // frame, by the layout's gates. While scene 3 draws they are its own:
    // they go with the fleets and show by the view alone (below), never by
    // the gates, which scene 3 holds open.
    if (own !== this.labelsOut && !((this.options.skip ?? 0) & 4)) {
      this.labelsOut = own;
      heads.setHandover(own ? NO_HANDOVER : this.roadHandover);
    }
    if (!own) return;
    // Scene 3's views are not in scene 2's baked tables: each frame is laid
    // out from itself, the tables of scene 2's last frame given up evenly
    // over the join's first stretch (in one frame, every ship's size
    // stepped).
    const release = smooth(join, join + GATES_OPEN, s);
    layout.release = release;
    if (release >= 1) layout.setProgress(Number.NaN);
    const clock = this.clock;
    const places = this.places;
    // The colour by groups on the way down: the sea's wash by the scroll,
    // the ships' paint and then their flags each from its screen, crossed
    // by the drawings' layer as a change of the hour is.
    const stage = colourStage(s);
    if (clock !== this.placedClock || stage !== this.placedStage) {
      this.placedClock = clock;
      this.placedStage = stage;
      this.moves.at(clock, places);
      const sprites = this.sprites;
      const sea = this.sea;
      for (let i = 0; i < this.ships.length; i++) {
        const sh = this.ships[i];
        sh.x = worldX(places.lon[i]);
        sh.y = worldY(places.lat[i]);
        sh.heading = places.heading[i];
        if (sprites) {
          sprites.place(i, sh.x, sh.y, sh.heading);
          sprites.setShipState(i, morningState(clock, this.spread[i]), stage);
        }
        sea?.place(i, sh.x, sh.y, sh.heading);
      }
    }
    // Scene 2's director has just set every ship at her dawn place: on to
    // where the clock has her (at 6.00 the same place, to the bit).
    if (clock > MORNING.from && !((this.options.skip ?? 0) & 1))
      for (let i = 0; i < this.ships.length; i++) {
        const sh = this.ships[i];
        // (The glyphs' headings are in radians.)
        if (this.marks[i] >= 0)
          fleets.place(this.marks[i], sh.x, sh.y, (sh.heading * Math.PI) / 180);
      }
    // The fleets' labels in the far views (the rise over the wear, the
    // plan): each by the middle of its ships of the line where the clock
    // has them, as far as the eye is high over them; placed, kept clear of
    // the ships and judged by the chart under them by scene 2's own rules
    // (lettering/HeadLabels.ts).
    if (!((this.options.skip ?? 0) & 4)) {
      // (The chart's lettering runs east: seen by an eye that looks east
      // it would run up the screen, so it shows only as far as the eye
      // looks north of that.)
      const { eye, target } = this.view;
      const looks = Math.abs(
        (Math.atan2(target.x - eye.x, target.y - eye.y) * 180) / Math.PI,
      );
      const far =
        smooth(LABELS_IN[0], LABELS_IN[1], s) *
        (1 - smooth(LABELS_OUT[0], LABELS_OUT[1], s)) *
        smooth(LABELS_KM[0], LABELS_KM[1], eye.z) *
        (1 - smooth(LABELS_LOOK[0], LABELS_LOOK[1], looks));
      // The plan in ink: its strokes and its names hold their places
      // against the fleets' labels for as long as the labels show, so a
      // label stands off the ink from before the pen starts; and the
      // British fleet's label ("Nelson, 27 sail") gives way before Nelson's
      // name comes in at his arrow (no name twice in a frame: the owner's
      // rule of 27 November 2026).
      const ink = this.ink;
      if (ink) {
        ink.hold = far;
        if (!this.inkClear) {
          this.inkClear = true;
          heads.setKeepClear([
            this.stage.handoff.names,
            ink.screen,
            ink.field,
            ink.names.screen,
          ]);
        }
      }
      // (It does not come back as the ink goes out: the labels themselves
      // go out with the plan's view, LABELS_OUT.)
      const given = ink ? smooth(PLAN_INK.fleet[0], PLAN_INK.fleet[1], s) : 0;
      for (let f = 0; f < 2; f++) {
        const line = this.lineShips[f];
        let x = 0;
        let y = 0;
        for (let k = 0; k < line.length; k++) {
          x += this.ships[line[k]].x;
          y += this.ships[line[k]].y;
        }
        x /= line.length;
        y /= line.length;
        // The combined fleet's label by its rear, the ship of its line
        // nearest the eye in the plan's view (the southernmost), not by its
        // middle (stage B, B1): about its middle every place near enough
        // now lies on the plan's ink, in its field or on a ship, and at
        // 2560×1440 and 3440×1440 the label had no place at all; under the
        // rear lies open sea, as under the British fleet, whose label
        // stands so. A little astern of her, past her wake (some 0.7 km
        // long as the plan's view draws it), which a label by her foot lay
        // across.
        if (f === 1) {
          y = Number.POSITIVE_INFINITY;
          for (let k = 0; k < line.length; k++) {
            const sh = this.ships[line[k]];
            if (sh.y < y) {
              x = sh.x;
              y = sh.y;
            }
          }
          y -= REAR_LABEL_KM;
        }
        heads.set(
          HEAD_IDS[f],
          x,
          y,
          NO_TRAIL,
          0,
          f === 0 ? far * (1 - given) : far,
          this.headCounts[f],
        );
      }
    }
    if (this.ink) {
      this.ink.screens = s;
      // Out over the first third of a glide to a card, back over the last
      // half of the glide back (with no card: its own strength, to the bit).
      const { phase, share } = this.fly;
      this.ink.dim =
        phase === FLY_NONE
          ? 1
          : phase === FLY_IN
            ? 1 - glide(share / 0.35)
            : phase === FLY_BACK
              ? glide((share - 0.5) / 0.5)
              : 0;
    }
    if (this.names) this.names.screens = s;
    // The light of the morning by the clock: the dawn's held to 6.50 as the
    // join has the sun, then the computed sun, the sky and the sea through
    // the morning's to the forenoon's (`light.ts`).
    morningLight(this.stage.chart, clock);
    // The enemy on the horizon against the light, until the fleet wears.
    if (this.far)
      this.far.strength = 1 - smooth(FAR_UNTIL[0], FAR_UNTIL[1], clock);
    // The signals by the scroll; their flags stream as the drawings' do
    // (the wind to 100° at dawn, to 70° with the forenoon's sails).
    if (this.signals) {
      this.signals.screens = s;
      this.signals.windTo = 100 - 30 * smooth(6.92, 7.42, clock);
    }
    // The swell's phase is the scroll, in screens.
    if (this.sea) {
      this.sea.phase = s;
      this.sea.colour = smooth(COLOUR.sea[0], COLOUR.sea[1], s);
    }
  };

  /**
   * The plan of the drawings: what the scroll's next stretch will show,
   * asked for now, nearest first, in the way the reader is going, and one
   * point behind.
   */
  private plan(): void {
    const sprites = this.sprites;
    if (!sprites || this.made !== "made") return;
    const busy = sprites.stats.queued > PLAN_BUSY;
    for (let k = 1; k <= PLAN_POINTS + 1; k++) {
      const back = k > PLAN_POINTS;
      if (busy && k > PLAN_FULL) break;
      const s = this.screens + (back ? -this.dir : this.dir * k) * PLAN_STEP;
      if (s <= FLEETS_BEATS.join[1] || s > FLEETS_STORY) continue;
      const clock = fleetsClock(s);
      const places = this.aheadPlaces;
      this.moves.at(clock, places);
      // (The hour and the colour's stage there, one code: `setShipState`.)
      const stage = 4 * colourStage(s);
      for (let i = 0; i < this.ships.length; i++) {
        this.aheadX[i] = worldX(places.lon[i]);
        this.aheadY[i] = worldY(places.lat[i]);
        this.aheadState[i] =
          STATES.indexOf(morningState(clock, this.spread[i])) + stage;
      }
      // A point within a close-up's glide is asked for as the glide's end
      // in the way the reader is going (the closest frame going in, the
      // rest going out): through the glide every ship in the view changes
      // her size sevenfold, and a drawing asked for at each size on the way
      // (2,001 in the review's pass at 300 px a second, the workers behind
      // through most of it) is wanted for a few frames only.
      let at = s;
      for (let c = 0; c < this.closes.length; c++) {
        const [in0, in1, out0, out1] = this.closes[c].spec.span;
        if (s > in0 && s < in1) at = this.dir > 0 ? in1 : in0;
        else if (s > out0 && s < out1) at = this.dir > 0 ? out1 : out0;
      }
      const fov = this.viewAt(at, this.aheadEye, this.aheadTarget);
      sprites.prefetchAt(
        this.aheadEye,
        this.aheadTarget,
        fov,
        k,
        this.aheadX,
        this.aheadY,
        places.heading,
        this.aheadState,
        k > PLAN_FULL,
      );
      // And the nearest points' one main drawing of each ship, before the
      // frame's own second and third (session 60): at 800 px a second the
      // eye rounds the Santísima Trinidad's bow in a fifth of a second and
      // a ship comes into the frame by its near edge already large on the
      // way back, so only a drawing asked for before she is in the frame
      // shows in time, and the frame's own asking of four drawings a ship
      // kept the plan's behind it.
      if (k <= PLAN_FULL)
        sprites.prefetchAt(
          this.aheadEye,
          this.aheadTarget,
          fov,
          k,
          this.aheadX,
          this.aheadY,
          places.heading,
          this.aheadState,
          true,
          3,
          true,
          PLAN_FIRST + 1000 * k,
        );
      // And, for a point within a glide, one drawing of every ship the
      // scroll's own view there shows (of the third size at the largest),
      // before the frame's own second and third of each ship: the glide's
      // end has a narrow lens, and the ships seen only while the lens is
      // still wide (the Santísima Trinidad's neighbours as the eye comes
      // round her bow into the glide) were asked for by nobody until they
      // were on screen; with the drawings' layer's nearest drawing
      // (`ShipSprites.nearOf`) one of theirs is enough to show.
      if (at !== s && k <= PLAN_FULL + 1) {
        const own = this.viewAt(s, this.aheadEye, this.aheadTarget);
        sprites.prefetchAt(
          this.aheadEye,
          this.aheadTarget,
          own,
          k,
          this.aheadX,
          this.aheadY,
          places.heading,
          this.aheadState,
          true,
          2,
          true,
        );
      }
    }
  }

  /** Is the scroll within a close-up's glide, or within GLIDE_NEAR screens of one? */
  private byGlide(): boolean {
    const s = this.screens;
    for (let c = 0; c < this.closes.length; c++) {
      const [in0, in1, out0, out1] = this.closes[c].spec.span;
      if (
        (s > in0 - GLIDE_NEAR && s < in1 + GLIDE_NEAR) ||
        (s > out0 - GLIDE_NEAR && s < out1 + GLIDE_NEAR)
      )
        return true;
    }
    return false;
  }

  /** Scene 3's layers on (its own frames) or standing by (scene 2's frames, and the join). */
  private setActive(on: boolean): void {
    if (on === this.active) return;
    this.active = on;
    // (A card stands only over the scene's own frames.)
    if (!on && this.carded.index >= 0) this.endCard();
    const { fleets } = this.stage.handoff;
    if (this.spritesGate) this.spritesGate.on = on;
    if (this.seaGate) this.seaGate.on = on;
    if (this.farGate) this.farGate.on = on;
    if (!on && this.far) this.far.mesh.visible = false;
    if (this.signalsGate) this.signalsGate.on = on;
    if (!on && this.signals) this.signals.mesh.visible = false;
    if (this.inkGate) this.inkGate.on = on;
    if (!on) this.ink?.hide();
    if (this.namesGate) this.namesGate.on = on;
    if (!on) this.names?.hide();
    if (this.sprites) {
      this.sprites.mesh.visible = on;
      fleets.veil = on ? this.veil : null;
    }
    if (!on) {
      if (this.sea) {
        this.sea.surface.visible = false;
        this.sea.hulls.visible = false;
      }
      this.placedClock = Number.NaN;
      this.placedStage = -1;
      // The close-ups' large drawing let go with the scene: the layer lets
      // it go only in its own frames, which stop here, and a reader who left
      // by a jump from near a close-up kept its tens of megabytes on the
      // GPU until he came back (stage A's review, 3.6). It is asked for
      // again within LARGE_LEAD of a close-up.
      this.sprites?.releaseLarge();
    }
  }

  /** Scene 2's own again: what scene 3 set on its layers is taken back. */
  private handBack(): void {
    const { layout, lanterns, heads } = this.stage.handoff;
    layout.gateFloor = 0;
    layout.release = 0;
    lanterns.dim = 1;
    heads.setHandover(this.roadHandover);
    this.labelsOut = false;
    if (this.inkClear) {
      // (As scene 2's stage sets it: the chart's names alone.)
      heads.setKeepClear([this.stage.handoff.names]);
      this.inkClear = false;
    }
  }

  /**
   * The scene's own text on screen, as the scene lays it out: its card (0),
   * its chapter marker (1) and the index of the ships' leaf while it is
   * open (2; B3 part 1), each box in CSS px from the canvas's top left. The
   * plan's lettering and the ships' names keep clear of them; an empty box
   * (x1 <= x0) gives a slot no weight.
   */
  setText(
    which: 0 | 1 | 2,
    x0: number,
    y0: number,
    x1: number,
    y1: number,
  ): void {
    const q = this.text.quads[which];
    q[0] = x0;
    q[1] = y0;
    q[2] = x1;
    q[3] = y0;
    q[4] = x1;
    q[5] = y1;
    q[6] = x0;
    q[7] = y1;
    this.text.weights[which] = x1 > x0 && y1 > y0 ? 1 : 0;
  }

  /**
   * Scene 2's own rule for the fleets' labels, as its stage sets it
   * (02-road/stage.ts, `heads.setHandover`): each gives way to its ships of
   * the line as the layout's gate lets them in. Given back to the labels
   * whenever scene 2 draws.
   */
  private readonly roadHandover = (id: string): number => {
    const { layout } = this.stage.handoff;
    return id === HEAD_IDS[0]
      ? layout.gateShown(0)
      : id === HEAD_IDS[1]
        ? layout.gateShown(1)
        : 0;
  };

  /**
   * Makes the drawings' layer and the sea and puts them into scene 2's
   * chart. `idle`: each step in an idle slice of its own, and the atlas
   * written in idle slices (the reader is still in scene 2); otherwise a
   * step a frame, and the layer writes the atlas in its own frames.
   */
  private async make(idle: boolean): Promise<void> {
    if (this.made !== "none") return;
    this.made = "making";
    const pause = () =>
      new Promise<void>((resolve) => {
        if (idle && "requestIdleCallback" in window)
          window.requestIdleCallback(() => resolve(), { timeout: 400 });
        else requestAnimationFrame(() => resolve());
      });
    // An idle slice just after a frame's drawing, so that what is sent to
    // the GPU's side there has the whole of the frame's interval before
    // the next frame's drawing comes.
    const afterFrame = () =>
      new Promise<void>((resolve) =>
        requestAnimationFrame(() => {
          if (idle && "requestIdleCallback" in window)
            window.requestIdleCallback(() => resolve(), { timeout: 100 });
          else resolve();
        }),
      );
    const { chart } = this.stage;
    const { fleets, layout } = this.stage.handoff;
    await pause();
    if (this.disposed) return;
    let t0 = performance.now();
    const step = (name: string) => {
      const now = performance.now();
      this.makeSteps.push([name, now - t0, now]);
      t0 = now;
    };
    // Two painters, fewer where the machine has few cores: they share
    // them with the page's main thread and the GPU's own (stage A's
    // review, 3.3; four and three raised the chart's GPU time on the
    // owner's laptop, session 60).
    const cores = navigator.hardwareConcurrency || 4;
    const sprites = new ShipSprites(chart.renderer, {
      state: "dawn",
      latitude: LATITUDE,
      workers: this.options.workers ?? Math.min(2, Math.max(1, cores - 2)),
      layers: this.options.layers ?? 7,
      uploadMs: this.options.uploadMs ?? 3,
      deferStorage: idle,
    });
    step("the drawings' layer and its painters");
    if (idle) {
      // The atlas's storage asked for at the head of a frame of scene 2's,
      // not here: the GL's answer waits for the GPU's side, which in an
      // idle slice is still busy with the frame just drawn (5 to 21 ms of
      // the main thread, in scene 2's last stretch).
      await this.atHead(() => {
        t0 = performance.now();
        sprites.atlas.ask();
        step("the atlas's storage asked for, at a frame's head");
      });
    }
    await pause();
    t0 = performance.now();
    if (this.disposed) {
      sprites.dispose();
      return;
    }
    sprites.setShips(this.ships);
    sprites.linkGlyphs(
      fleets,
      this.marks,
      this.moves.ships.map((ship) => ship.rig.sail),
    );
    // The veil is the drawings' layer's while scene 3 draws; scene 2's
    // frames have none, as before.
    this.veil = fleets.veil;
    fleets.veil = null;
    sprites.mesh.visible = false;
    const spritesGate = new Gated(sprites);
    chart.addAfter(layout, spritesGate, sprites.mesh);
    chart.addGpuBytes(sprites.atlas.bytes);
    // (The close-ups' large drawing comes and goes: the chart's count with it.)
    sprites.onLargeBytes = (bytes) => chart.addGpuBytes(bytes);
    // The far line, after the drawings' layer (it takes the veil that layer
    // has just written) and before the glyphs'.
    const reg = lookRegistry();
    const mPerKm = 1000 * Math.cos((LATITUDE * Math.PI) / 180);
    const trucks = Float32Array.from(
      this.ships,
      (sh) => (reg.byShip.get(sh.id)?.truck ?? 50) * sh.scale,
    );
    const far = new FarLine(
      this.ships,
      Uint8Array.from(this.moves.ships, (ship) =>
        ship.side === "british" ? 0 : 1,
      ),
      this.marks,
      trucks,
      fleets,
      mPerKm,
    );
    const farGate = new Gated(far);
    chart.addAfter(spritesGate, farGate, far.mesh);
    // The morning's signals at the flagships' trucks, after both (they read
    // this frame's drawings and the veil).
    const signals = new MorningSignals(
      this.ships,
      this.marks,
      trucks,
      Float32Array.from(this.ships, (sh) => {
        const spec = shipLook(sh.id)?.type.spec;
        const main = spec?.rig.masts.find((m) => m.id === "main");
        return spec && main
          ? (main.x - spec.hull.waterlineLength / 2) * sh.scale
          : 0;
      }),
      Float32Array.from(
        this.moves.ships,
        (ship) => fleets.atlas.extents.get(ship.rig.sail)?.top ?? 0.8,
      ),
      sprites,
      fleets,
      mPerKm,
    );
    const signalsGate = new Gated(signals);
    chart.addAfter(farGate, signalsGate, signals.mesh);
    step("the ships and their looks");
    // The plan in ink, after them and before scene 2's labels of the
    // fleets, which keep clear of its strokes and its names as this frame
    // has them (stage B, B1).
    // (Its arrows' heads laid out for the eye in the middle of the plan's beat.)
    const [planFrom, planTo] = FLEETS_BEATS.plan;
    this.viewAt((planFrom + planTo) / 2, this.aheadEye, this.aheadTarget);
    const planEye = this.aheadEye.toArray();
    const ink = new PlanInk(chart.field, planGeometry(this.moves, planEye), {
      coast: this.stage.handoff.coast,
      glyphs: [fleets.drawn],
      keepClear: [this.stage.handoff.names, this.text],
    });
    const inkGate = new Gated(ink);
    chart.addAfter(signalsGate, inkGate, ...ink.objects);
    step("the plan in ink");
    // The ships' names, after the drawings' layer and the plan's ink (they
    // read where the clock has the ships, and the glyphs as laid).
    await pause();
    if (this.disposed) return;
    t0 = performance.now();
    const names = new ShipNames(namedShips(this.moves.ids), {
      coast: this.stage.handoff.coast,
      keepClear: [this.stage.handoff.names, this.text],
      ships: this.ships,
      trucks: Float32Array.from(trucks, (m) => m / mPerKm),
      glyphs: fleets.drawn,
      marks: this.marks,
    });
    names.carded = this.carded.index;
    const namesGate = new Gated(names);
    chart.addAfter(inkGate, namesGate, ...names.objects);
    step("the ships' names");
    await pause();
    if (this.disposed) return;
    t0 = performance.now();
    let sea: EngravedSea | null = null;
    let seaGate: Gated | null = null;
    if (!this.options.noSea) {
      sea = new EngravedSea(chart.field, {
        origin: [worldX(SEA_ORIGIN[0]), worldY(SEA_ORIGIN[1])],
        latitude: LATITUDE,
      });
      sea.setShips(
        this.ships.map((sh, i) => {
          const look = shipLook(sh.id);
          return {
            x: sh.x,
            y: sh.y,
            heading: sh.heading,
            length: (look?.type.spec.hull.waterlineLength ?? 52) * sh.scale,
            beam: (look?.type.form.beam ?? 14) * sh.scale,
            // The British made two and a half to three knots all morning;
            // the allied line lay almost still (history notes, "Speeds
            // through the morning").
            way: this.moves.ships[i].side === "british" ? 1 : 0,
          };
        }),
        sprites,
      );
      seaGate = new Gated(sea);
      // After the drawings' layer: the water at a hull shows as far as her
      // drawing does this frame.
      chart.addAfter(spritesGate, seaGate, sea.surface, sea.hulls);
    }
    step("the sea");
    await pause();
    if (this.disposed) return;
    t0 = performance.now();
    // The new layers' programs made now, off the frame and with the layers
    // hidden, as the chart's own were while it was hidden: drawn before
    // its program was ready, the sea's was made in one task of 1.15 s in a
    // frame of scene 2's.
    // Each object's program asked for just after a frame's drawing: the
    // GPU's side reads a shader in its own main thread, and one asked for
    // wherever the last one's wait happened to end held a frame of scene
    // 2's up once (31 ms, in the second program's asking; session 59).
    const fresh: Object3D[] = sea
      ? [sprites.mesh, far.mesh, signals.mesh, ink.mesh, sea.surface, sea.hulls]
      : [sprites.mesh, far.mesh, signals.mesh, ink.mesh];
    // (The names' plain text program is a new one too.)
    fresh.push(...names.objects);
    for (let k = 0; k < fresh.length; k++) {
      if (k > 0) await afterFrame();
      if (this.disposed) return;
      await chart.warmObjects([fresh[k]]);
    }
    step("the programs, waited for");
    if (this.disposed) return;
    await pause();
    if (this.disposed) return;
    t0 = performance.now();
    sprites.warmLarge();
    step("the large drawing's first write");
    this.sprites = sprites;
    this.sea = sea;
    this.far = far;
    this.signals = signals;
    this.ink = ink;
    this.inkGate = inkGate;
    this.names = names;
    this.namesGate = namesGate;
    this.spritesGate = spritesGate;
    this.seaGate = seaGate;
    this.farGate = farGate;
    this.signalsGate = signalsGate;
    this.placedClock = Number.NaN;
    this.made = "made";
    if (idle) {
      // The atlas's storage written once, a strip (a megabyte) a frame, in
      // the frame's idle time: 96 strips, a second and a half. Written
      // faster (as many strips as fit 4 ms of an idle slice, the whole in a
      // quarter of a second), the uploads held up scene 2's frames on the
      // GPU's side: 14 frames late by 33 to 150 ms, with no long task.
      const t0 = performance.now();
      // (A budget under a strip's own time: one strip a call. The first
      // strip's and the longest later one's main thread's ms are kept for
      // the checks.)
      let strips = 0;
      let longest = 0;
      let longestAt = 0;
      for (;;) {
        const s0 = performance.now();
        const done = sprites.atlas.prime(0.02);
        const s1 = performance.now();
        if (strips === 0)
          this.makeSteps.push(["the atlas's first strip", s1 - s0, s1]);
        else if (s1 - s0 > longest) {
          longest = s1 - s0;
          longestAt = s1;
        }
        strips++;
        if (done) break;
        await afterFrame();
        if (this.disposed) return;
        // The reader has come into scene 3: the layer goes on in its frames.
        if (this.active) break;
      }
      this.makeSteps.push([
        "the atlas's longest strip after it",
        longest,
        longestAt,
      ]);
      this.primeMs = performance.now() - t0;
    }
    this.primed = true;
  }

  /** Scene 2's p from which the layers are made (a measurement may hold the making back and let it go: `FleetsOptions.approach`). */
  approach: number;

  /** Are the layers made (and, made ahead, the atlas written)? */
  get ready(): boolean {
    return this.made === "made" && this.primed;
  }

  /** Makes the layers now if they are not (the checks' jump into the scene). */
  ensure(): void {
    if (this.made === "none") void this.make(false);
  }

  /** The camera at a screen of the scroll (checks): eye and target in world km. */
  cameraAt(screens: number, eye: Vector3, target: Vector3): number {
    return this.viewAt(screens, eye, target);
  }

  /**
   * Lets go of scene 2's stage. `alive`: the stage lives on (scene 3 alone
   * went), so its layers are taken out of the chart and disposed here;
   * otherwise the chart disposes them with its own.
   */
  dispose(alive: boolean): void {
    if (this.disposed) return;
    this.setActive(false);
    if (alive) this.handBack();
    this.disposed = true;
    // (A making that waits for a frame's head goes on, to find the scene
    // gone and let go of what it made; its work there is not done.)
    for (const waiting of this.heads.splice(0)) waiting.done();
    if (!alive) return;
    const { chart } = this.stage;
    if (this.seaGate && this.sea) {
      chart.remove(this.seaGate, this.sea.surface, this.sea.hulls);
      this.sea.dispose();
    }
    if (this.signalsGate && this.signals) {
      chart.remove(this.signalsGate, this.signals.mesh);
      this.signals.dispose();
    }
    if (this.namesGate && this.names) {
      chart.remove(this.namesGate, ...this.names.objects);
      this.names.dispose();
    }
    if (this.inkGate && this.ink) {
      chart.remove(this.inkGate, ...this.ink.objects);
      this.ink.dispose();
    }
    if (this.farGate && this.far) {
      chart.remove(this.farGate, this.far.mesh);
      this.far.dispose();
    }
    if (this.spritesGate && this.sprites) {
      chart.remove(this.spritesGate, this.sprites.mesh);
      chart.addGpuBytes(-this.sprites.atlas.bytes);
      this.sprites.dispose();
    }
  }
}
