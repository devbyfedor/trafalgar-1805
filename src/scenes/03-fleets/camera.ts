import { aim, type Lla } from "@/components/chart/camera/aim";
import type { CameraKey } from "@/components/chart/camera/rig";
import {
  latOfWorldY,
  lonOfWorldX,
  worldX,
  worldY,
} from "@/components/chart/geo/mercator";
import { ROAD_FLIGHT } from "../02-road/camera";
import { FLEETS_LENGTH } from "../handoff";
import { FLEETS_BEATS, fleetsClock, REVIEW } from "./beats";
import { CLOSE_UPS, type CloseUp } from "./closeups";
import type { Movements } from "./movements";

/**
 * Scene 3's camera (docs/decisions.md, "Scene 3, A4 part 1", "The camera"):
 * keys placed by the scroll's screen, joined by the chart's rig as scene
 * 2's are (two equal keys hold the camera still). Every key but the first
 * two stands by the ships themselves, where their paths have them at the
 * hour the clock reads at that screen (`movements.ts`, `beats.ts`): so many
 * km from a ship on a bearing from her, so high, looking along a heading.
 *
 * - The join: scene 2's last frame, held.
 * - Dawn: down from the chart toward the Victory, onto her quarter, low,
 *   looking ENE as scene 1 does: the sun to the right of the middle, the
 *   enemy under it.
 * - The two columns, the hero view: from astern of the British, looking
 *   east, the sun beyond the allied line.
 * - The wear: up and across, to look down at a slant on the allied fleet
 *   from the west, so the line's bend into a crescent reads; from there the
 *   ships are the chart's glyphs.
 * - The plan: higher and round to the south-west, so neither the British
 *   columns nor the crescent is seen along itself (the chart's glyphs, of
 *   which the smaller yields, thin a line seen end on); a slow push while
 *   the clock stands.
 * - The review: down to the lee column's tail, low along its southern,
 *   sunlit side, round ahead of the Royal Sovereign to the Victory's
 *   starboard bow, where the weather column is seen from ahead, bows on
 *   (her close-up: the flight rests there and `closeups.ts` lays the glide
 *   in to her head over it); across to the combined fleet's rear, north
 *   along its windward side to the centre, over the line ahead of the
 *   Santísima Trinidad to her starboard bow, her lit side (her close-up),
 *   and back over it.
 * - The approach: back and up between the two British leaders as they come
 *   on, to end astern of them, looking east at the line they are to break.
 *
 * The flight keeps 100 m and more from every ship's hull, sails and
 * rigging (her box: tests/unit/fleets-camera.test.ts); a close-up's glide,
 * laid over it (`closeups.ts`), 45 m and more, in open water off her bow.
 */

/** Real kilometres a degree here (36.15° N), as the lab's morning has them. */
const KM_LAT = 110.95;
const KM_LON = 111.32 * Math.cos((36.15 * Math.PI) / 180);

/** A view by the ships: the eye `dist` km from the middle of `by` on the bearing `from`, `up` world km high, looking along `look` (degrees from north), `pitch` degrees up. */
interface Shot {
  /** The scroll's screen. */
  s: number;
  by: readonly string[];
  from: number;
  dist: number;
  up: number;
  look: number;
  pitch: number;
  /** How far along its sight the target stands, km (the rig eases eye and target apart). */
  reach?: number;
  /**
   * A close-up's rest (`closeups.ts`): `from` is the eye's bearing from her
   * head, not from north; the eye stands `pitch` degrees above her
   * waterline as seen from her (so `up` is not read); and it looks at her
   * anchor, her waterline amidships.
   */
  bow?: boolean;
}

const HEADS = ["victory", "royal-sovereign"] as const;
const { dawn, columns, wear, plan, approach } = FLEETS_BEATS;

/** The flight's two keys of rest about a close-up: one pose, held. */
const restFor = (c: CloseUp): Shot[] =>
  c.rest.map((s) => ({
    s,
    by: [c.ship],
    from: c.bearing,
    dist: c.far,
    up: 0,
    look: 0,
    pitch: c.depression,
    bow: true,
  }));

const SHOTS: readonly Shot[] = [
  // Dawn: down toward the Victory from scene 2's last frame.
  {
    s: 1.45,
    by: ["victory"],
    from: 262,
    dist: 9.5,
    up: 3.3,
    look: 78,
    pitch: -17,
    reach: 14,
  },
  {
    s: 2.2,
    by: ["victory"],
    from: 252,
    dist: 4.4,
    up: 1.25,
    look: 74,
    pitch: -13,
    reach: 8,
  },
  {
    s: 2.75,
    by: ["victory"],
    from: 249,
    dist: 1.9,
    up: 0.4,
    look: 72,
    pitch: -8,
    reach: 5,
  },
  // Low on her quarter, as scene 1 stands by her.
  {
    s: dawn[1],
    by: ["victory"],
    from: 251,
    dist: 0.45,
    up: 0.075,
    look: 76,
    pitch: -3.6,
  },
  // The hero view: astern of the British as they draw out, looking east.
  {
    s: 4,
    by: ["victory"],
    from: 250,
    dist: 0.55,
    up: 0.14,
    look: 80,
    pitch: -5,
  },
  {
    s: 4.8,
    by: ["victory"],
    from: 232,
    dist: 1.15,
    up: 0.22,
    look: 78,
    pitch: -5,
  },
  // Up, toward the combined fleet as it wears.
  {
    s: columns[1],
    by: HEADS,
    from: 248,
    dist: 3.6,
    up: 1,
    look: 82,
    pitch: -11,
    reach: 8,
  },
  {
    s: 6.3,
    by: ["bucentaure"],
    from: 266,
    dist: 6.5,
    up: 2.8,
    look: 86,
    pitch: -22,
    reach: 8,
  },
  {
    s: 7.2,
    by: ["bucentaure"],
    from: 262,
    dist: 7,
    up: 3.2,
    look: 82,
    pitch: -23,
    reach: 9,
  },
  // The plan: both columns and the crescent, from above and astern.
  {
    s: wear[1],
    by: ["victory", "royal-sovereign", "bucentaure", "santa-ana"],
    from: 200,
    dist: 11.5,
    up: 6,
    look: 12,
    pitch: -30,
    reach: 13,
  },
  {
    s: plan[1],
    by: ["victory", "royal-sovereign", "bucentaure", "santa-ana"],
    from: 200,
    dist: 10.8,
    up: 5.6,
    look: 12,
    pitch: -29.5,
    reach: 12,
  },
  // The review: down to the lee column's tail, on its southern side.
  {
    s: REVIEW.british[0],
    by: ["defence"],
    from: 195,
    dist: 0.62,
    up: 0.085,
    look: 33,
    pitch: -4,
  },
  {
    s: 10.75,
    by: ["thunderer"],
    from: 175,
    dist: 0.62,
    up: 0.08,
    look: 17,
    pitch: -4,
  },
  {
    s: 11.15,
    by: ["bellerophon"],
    from: 170,
    dist: 0.56,
    up: 0.08,
    look: 10,
    pitch: -4,
  },
  // Round ahead of the Royal Sovereign, toward the Victory.
  {
    s: 11.5,
    by: ["belleisle"],
    from: 108,
    dist: 0.62,
    up: 0.09,
    look: 316,
    pitch: -4,
  },
  // The Victory's close-up (`closeups.ts`): the flight rests off her
  // starboard bow, her lit side, the weather column astern of her; the
  // glide in to her head is laid over this rest by the scroll.
  ...restFor(CLOSE_UPS[0]),
  // Across to the combined fleet's rear.
  {
    s: 13.7,
    by: ["victory", "principe-de-asturias"],
    from: 250,
    dist: 0.5,
    up: 0.28,
    look: 96,
    pitch: -6,
  },
  {
    s: 14.0,
    by: ["principe-de-asturias"],
    from: 250,
    dist: 0.8,
    up: 0.09,
    look: 52,
    pitch: -4,
  },
  // North along its windward side.
  {
    s: 14.25,
    by: ["san-juan-nepomuceno"],
    from: 270,
    dist: 0.62,
    up: 0.08,
    look: 68,
    pitch: -4,
  },
  {
    s: 14.5,
    by: ["santa-ana"],
    from: 265,
    dist: 0.72,
    up: 0.08,
    look: 62,
    pitch: -4,
  },
  // The Santísima Trinidad's close-up. At 11.00 the sun is all but astern
  // of her and her lit side is her starboard, the lee one, away from the
  // British: the flight comes up her windward side, low as along the rest
  // of the line, passes ahead of her through the open water between her
  // jib-boom and the Rayo, the next ahead to windward (a hundred metres
  // and more from each: tests/unit/fleets-camera.test.ts), and comes to
  // rest off her starboard bow; then back the same way, and to the British.
  {
    s: 14.75,
    by: ["santisima-trinidad"],
    from: 269.6,
    dist: 0.424,
    up: 0.085,
    look: 78,
    pitch: -5,
  },
  {
    s: 14.98,
    by: ["santisima-trinidad"],
    from: 318.6,
    dist: 0.193,
    up: 0.07,
    look: 140,
    pitch: -9,
    reach: 0.4,
  },
  ...restFor(CLOSE_UPS[1]),
  {
    s: 16.47,
    by: ["santisima-trinidad"],
    from: 318.6,
    dist: 0.193,
    up: 0.07,
    look: 150,
    pitch: -9,
    reach: 0.4,
  },
  {
    s: 16.7,
    by: ["santisima-trinidad"],
    from: 262,
    dist: 0.5,
    up: 0.12,
    look: 252,
    pitch: -5,
  },
  // The approach: back between the two leaders as they come on.
  {
    s: 17.2,
    by: HEADS,
    from: 72,
    dist: 1.2,
    up: 0.2,
    look: 72,
    pitch: -4.5,
  },
  {
    s: approach[1],
    by: HEADS,
    from: 248,
    dist: 2.4,
    up: 0.45,
    look: 68,
    pitch: -7,
    reach: 5,
  },
];

/** The flight's keys by the scroll (`p` is the screen over FLEETS_LENGTH). */
export function fleetsFlight(moves: Movements): CameraKey[] {
  const last = ROAD_FLIGHT[ROAD_FLIGHT.length - 1];
  const keys: CameraKey[] = [
    { p: 0, eye: last.eye, target: last.target },
    {
      p: FLEETS_BEATS.join[1] / FLEETS_LENGTH,
      eye: last.eye,
      target: last.target,
    },
  ];
  const places = moves.places();
  const index = new Map(moves.ids.map((id, i) => [id, i]));
  for (const shot of SHOTS) {
    moves.at(fleetsClock(shot.s), places);
    let lon = 0;
    let lat = 0;
    let heading = 0;
    for (const id of shot.by) {
      const i = index.get(id);
      if (i === undefined) throw new Error(`scene 3's camera: no ship ${id}`);
      lon += places.lon[i] / shot.by.length;
      lat += places.lat[i] / shot.by.length;
      heading = places.heading[i];
    }
    if (shot.bow) {
      // By the chart's own measure (world km: the drawings' layer reckons
      // her bearing and the eye's depression in it), so the eye stands on
      // the very bearing and depression her drawings are made for.
      const a = ((heading + shot.from) * Math.PI) / 180;
      const d = shot.dist / Math.cos((lat * Math.PI) / 180);
      const eye: Lla = [
        lonOfWorldX(worldX(lon) + Math.sin(a) * d),
        latOfWorldY(worldY(lat) + Math.cos(a) * d),
        d * Math.tan((shot.pitch * Math.PI) / 180),
      ];
      keys.push({ p: shot.s / FLEETS_LENGTH, eye, target: [lon, lat, 0] });
      continue;
    }
    const a = (shot.from * Math.PI) / 180;
    const eye: Lla = [
      lon + (Math.sin(a) * shot.dist) / KM_LON,
      lat + (Math.cos(a) * shot.dist) / KM_LAT,
      shot.up,
    ];
    const target = aim(eye, shot.look, shot.pitch, shot.reach ?? 3);
    keys.push({ p: shot.s / FLEETS_LENGTH, eye, target });
  }
  return keys;
}
