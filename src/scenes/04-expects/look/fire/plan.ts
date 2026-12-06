import type { Group } from "three";
import type { LookType } from "@/scenes/03-fleets/look/types";
import { LAST_MINUTE } from "../chrono";
import { broadsideLayers, broadsideMasses, PASS_EYE } from "./broadside";
import { clearNear, withMasses } from "./kit";
import { buildSmokePlan, type SmokePlan } from "./smokePlan";
import { type SplashEvent, splashPlan } from "./splashPlan";
import type { FireAccess, FireContext, FireShip, ShipLayer } from "./types";
import { underFireDust, underFireLayers, underFireStrikes } from "./underFire";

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
  if (SMOKE) return SMOKE;
  // What hangs about the gap at 12.55 clears away as the pass begins: the
  // eye of beat 7 stands within sixty metres of it (`kit.ts`,
  // `clearNear`); the first broadside's own smoke is laid after.
  const before = withMasses(buildSmokePlan(), underFireDust(), 9805);
  clearNear(
    before,
    LAST_MINUTE,
    [
      ...PASS_EYE.keys.map((k) => [k.east, -k.north] as const),
      ...PASS_EYE.keys.map((k) => [k.at[0], -k.at[1]] as const),
    ],
    PASS_CLEAR,
  );
  SMOKE = withMasses(before, broadsideMasses(), 9806);
  return SMOKE;
}

/** The splashes' plan: the schedule's and the shot of the half hour under fire. */
export function fireSplashes(): readonly SplashEvent[] {
  SPLASHES ??= underFireStrikes(splashPlan());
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
  const access: FireAccess = { ...context, ships };
  const layers = [...underFireLayers(access), ...broadsideLayers(access)];
  for (const layer of layers) ships.get(layer.on)?.object.add(layer.object);
  return layers;
}
