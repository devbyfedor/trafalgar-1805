import type { Group } from "three";
import type { LookType } from "@/scenes/03-fleets/look/types";
import { type Steps, whole } from "../../slices";
import { LAST_MINUTE, victoryAt } from "../chrono";
import { bearingDir } from "../space";
import { broadsideLayers, broadsideMasses, PASS_EYE } from "./broadside";
import { clearNear, withMassesSteps } from "./kit";
import { buildSmokePlanSteps, type SmokePlan } from "./smokePlan";
import { type SplashEvent, splashPlanSteps } from "./splashPlan";
import type { FireAccess, FireContext, FireShip, ShipLayer } from "./types";
import {
  underFireDust,
  underFireLayers,
  underFireStrikesSteps,
} from "./underFire";

/**
 * The scene's fire put together (session 98): the schedule's own smoke and
 * splashes (`smokePlan.ts`, `splashPlan.ts`) with the half hour under fire
 * (`underFire.ts`: more shot on the water, the dust of the splinters) and
 * the first broadside (`broadside.ts`: her guns' smoke, the heap in the
 * gap, what rolls out of it) added; and the layers laid on the ships
 * themselves (her parted ropes, the splinters over her bulwarks, the
 * Bucentaure's stern breaking). The scene's stage and the lab's build the
 * same.
 */

/** How far from the eye's places and from what it looks at the old smoke clears away at 12.55, m. */
const PASS_CLEAR = 150;

let SMOKE: SmokePlan | undefined;
let SPLASHES: readonly SplashEvent[] | undefined;

/** The smoke's plan: the schedule's, the dust of the splinters, the first broadside. */
export function fireSmoke(): SmokePlan {
  return whole(fireSmokeSteps());
}

/** `fireSmoke` in steps (`../../slices.ts`). */
export function* fireSmokeSteps(): Steps<SmokePlan> {
  if (SMOKE) return SMOKE;
  // What hangs about the gap at 12.55 clears away as the pass begins: the
  // eye of beat 7 stands within sixty metres of it (`kit.ts`,
  // `clearNear`); the first broadside's own smoke is laid after.
  const own = yield* buildSmokePlanSteps();
  yield "smoke: the plan's own";
  const dust = underFireDust();
  yield "smoke: the dust of the splinters";
  const before = yield* withMassesSteps(own, dust, 9805);
  yield "smoke: the dust laid";
  clearNear(
    before,
    LAST_MINUTE,
    [
      ...PASS_EYE.keys.map((k) => [k.east, -k.north] as const),
      ...PASS_EYE.keys.map((k) => [k.at[0], -k.at[1]] as const),
    ],
    PASS_CLEAR,
  );
  yield "smoke: cleared about the gap";
  const broadside = broadsideMasses();
  yield "smoke: the broadside's masses";
  SMOKE = yield* withMassesSteps(before, broadside, 9806);
  return SMOKE;
}

/** From this minute (12.20) to 12.55 the eye stands on her starboard quarter. */
const QUARTER_FROM = 40;
/** The eye of the half hour under fire in her own frame, m ahead and to starboard (`camera.ts`: 124° from her bow, 82 m off), and the nearest a splash stands to it. */
const QUARTER_EYE = [
  82 * Math.cos((124 * Math.PI) / 180),
  82 * Math.sin((124 * Math.PI) / 180),
] as const;
const QUARTER_CLEAR = 40;

/** A splash's place in her own frame: m ahead of her middle and to starboard. */
function fromHer(s: SplashEvent): readonly [number, number] {
  const heading = victoryAt(s.from).heading;
  const ahead = bearingDir(heading);
  const stbd = bearingDir(heading + 90);
  return [s.x * ahead[0] + s.z * ahead[2], s.x * stbd[0] + s.z * stbd[2]];
}

/**
 * The splashes clear of the eye of the half hour under fire (session 98).
 * The schedule's own leave out those on her starboard quarter, 20 m and
 * more abaft her middle and off her side, within 150 m of her: the water
 * `underFire.ts` keeps clear for its own strikes (`quarter`). And none of
 * either stands within `QUARTER_CLEAR` of the eye's place: a column of six
 * or eight metres a dozen metres from the eye was a white post across the
 * frame (38 of the schedule's splashes fell within 45 m of it).
 */
function clearOfEye(
  events: readonly SplashEvent[],
  quarter: boolean,
): readonly SplashEvent[] {
  return events.filter((s) => {
    if (s.minute < QUARTER_FROM || s.minute > LAST_MINUTE) return true;
    const [along, across] = fromHer(s);
    if (
      Math.hypot(along - QUARTER_EYE[0], across - QUARTER_EYE[1]) <
      QUARTER_CLEAR
    )
      return false;
    return (
      !quarter || along > -20 || across < 20 || Math.hypot(along, across) > 150
    );
  });
}

/** The splashes' plan: the schedule's and the shot of the half hour under fire. */
export function fireSplashes(): readonly SplashEvent[] {
  return whole(fireSplashesSteps());
}

/** `fireSplashes` in steps (`../../slices.ts`). */
export function* fireSplashesSteps(): Steps<readonly SplashEvent[]> {
  if (SPLASHES) return SPLASHES;
  const own = yield* splashPlanSteps();
  yield "splashes: the plan's own";
  const clear = clearOfEye(own, true);
  yield "splashes: clear of the eye";
  const all = yield* underFireStrikesSteps(clear);
  yield "splashes: the strikes under fire";
  SPLASHES = clearOfEye(all, false);
  return SPLASHES;
}

/** The ships a stage has built as geometry, for the layers laid on them. */
export function fireShips(
  victory: { object: Group; type: LookType },
  near: Iterable<{ id: string; object: Group; type: LookType }>,
): Map<string, FireShip> {
  const ships = new Map<string, FireShip>();
  ships.set("victory", { id: "victory", ...victory });
  for (const n of near) ships.set(n.id, n);
  return ships;
}

/**
 * The layers laid in the ships' own spaces, each already added to its
 * ship's group (so it stands, moves and is hidden with her). Built once
 * the ships stand in the world (the rays that find a shot's place on a
 * hull are cast then).
 */
export function fireShipLayers(
  context: FireContext,
  ships: ReadonlyMap<string, FireShip>,
): ShipLayer[] {
  return whole(fireShipLayersSteps(context, ships));
}

/** `fireShipLayers` in steps (`../../slices.ts`). */
export function* fireShipLayersSteps(
  context: FireContext,
  ships: ReadonlyMap<string, FireShip>,
): Steps<ShipLayer[]> {
  const access: FireAccess = { ...context, ships };
  const under = yield* underFireLayers(access);
  const broadside = yield* broadsideLayers(access);
  yield "fire: the broadside's layers";
  const layers = [...under, ...broadside];
  for (const layer of layers) ships.get(layer.on)?.object.add(layer.object);
  return layers;
}
