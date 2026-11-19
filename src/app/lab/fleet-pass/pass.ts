import type { FreeGroup, Glyphs, ShipMark } from "@/components/chart";
import { aim, type Lla } from "@/components/chart/camera/aim";
import type { CameraKey } from "@/components/chart/camera/rig";
import { worldX, worldY } from "@/components/chart/geo/mercator";
import { DAWN, type Ship } from "@/scenes/02-road/fleets";
import { LIT_SIDE } from "@/scenes/03-fleets/look/catalog";
import { lookRegistry } from "@/scenes/03-fleets/sprites/keys";
import type { SpriteShip } from "@/scenes/03-fleets/sprites/ShipSprites";

/**
 * The test flight of A3 part 1 (the owner's order of 19 November 2026, step
 * 4): the 73 vessels at their dawn places, as scene 2's last frame leaves
 * them (`DAWN`, scene 2's licences and all), and a camera flown as the
 * scene will fly it: down from scene 2's last frame, low and at a slant
 * along the British fleet's two bodies, up and across, low along the
 * allied main body and Gravina's squadron. At the dawn places the ships lie
 * loose, a kilometre and more apart, so the flight brings them through 40
 * to 120 CSS px one or two at a time, with ten to thirty-odd in the frame. Not the scene's camera
 * (A4 makes that): a flight to test and measure the drawings by.
 */

/** Scene 2's last frame (scenes/02-road/camera.ts, `LAST_EYE`, held from 0.978). */
const LAST_EYE: Lla = [-6.6, 36.1, 6.5];

export const PASS_FLIGHT: readonly CameraKey[] = [
  { p: 0, eye: LAST_EYE, target: aim(LAST_EYE, 77.5, -13, 30) },
  // Down toward Collingwood's body from the south-west.
  { p: 0.05, eye: [-6.5031, 36.0327, 1.8], target: [-6.4536, 36.069, 0] },
  // Low, 70 m up, north between the body's eastern and middle ships,
  // looking north-north-west across it; on into Nelson's.
  { p: 0.1, eye: [-6.4456, 36.0509, 0.07], target: [-6.4545, 36.0697, 0] },
  { p: 0.16, eye: [-6.4469, 36.0668, 0.07], target: [-6.4563, 36.0857, 0] },
  { p: 0.22, eye: [-6.4478, 36.0814, 0.07], target: [-6.4581, 36.0995, 0] },
  { p: 0.28, eye: [-6.4492, 36.0973, 0.07], target: [-6.4608, 36.1155, 0] },
  { p: 0.33, eye: [-6.4545, 36.1133, 0.07], target: [-6.4662, 36.13, 0] },
  { p: 0.38, eye: [-6.4572, 36.1278, 0.07], target: [-6.4689, 36.1445, 0] },
  { p: 0.43, eye: [-6.4581, 36.1423, 0.07], target: [-6.4707, 36.159, 0] },
  // Up and across to the allied van.
  { p: 0.48, eye: [-6.4402, 36.167, 0.5], target: [-6.3593, 36.1887, 0] },
  { p: 0.53, eye: [-6.2964, 36.225, 0.9], target: [-6.2291, 36.2105, 0] },
  // Low down the main body's western side, looking along it.
  { p: 0.58, eye: [-6.2259, 36.2322, 0.07], target: [-6.221, 36.2141, 0] },
  { p: 0.62, eye: [-6.2259, 36.2192, 0.07], target: [-6.2246, 36.2003, 0] },
  { p: 0.66, eye: [-6.2304, 36.2047, 0.07], target: [-6.2273, 36.1866, 0] },
  { p: 0.7, eye: [-6.234, 36.1902, 0.07], target: [-6.2327, 36.1713, 0] },
  { p: 0.74, eye: [-6.2376, 36.1771, 0.07], target: [-6.2381, 36.1583, 0] },
  // Across to Gravina's squadron and down its eastern side.
  { p: 0.78, eye: [-6.2475, 36.1641, 0.07], target: [-6.2569, 36.1481, 0] },
  { p: 0.82, eye: [-6.2547, 36.1525, 0.07], target: [-6.2623, 36.1351, 0] },
  { p: 0.86, eye: [-6.2574, 36.138, 0.07], target: [-6.2632, 36.1205, 0] },
  { p: 0.9, eye: [-6.2583, 36.1235, 0.07], target: [-6.2641, 36.106, 0] },
  { p: 0.95, eye: [-6.2592, 36.1089, 0.07], target: [-6.2659, 36.0915, 0] },
  { p: 1, eye: [-6.2578, 36.0944, 0.1], target: [-6.2677, 36.0785, 0] },
];

/** The flight's scroll, in screens. */
export const PASS_LENGTH = 12;

/** Scene 3's id of a scene 2 ship (the namesakes by side). */
export function idOf(ship: Ship): string {
  const base = ship.name
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z]+/g, "-")
    .replace(/^-|-$/g, "");
  const twin = base === "neptune" || base === "achille" || base === "swiftsure";
  return twin ? `${base}-${ship.side === "british" ? "gb" : "fr"}` : base;
}

export interface PassFleet {
  /** In DAWN's order. */
  ships: Ship[];
  ids: string[];
  marks: ShipMark[];
  sprites: SpriteShip[];
  types: string[];
}

export function passFleet(): PassFleet {
  const ships: Ship[] = [];
  const ids: string[] = [];
  const marks: ShipMark[] = [];
  const sprites: SpriteShip[] = [];
  const types: string[] = [];
  for (const [ship, b] of DAWN) {
    const id = idOf(ship);
    ships.push(ship);
    ids.push(id);
    types.push(ship.rig.sail);
    marks.push({
      type: ship.rig.sail,
      side: ship.side,
      lon: b.lon,
      lat: b.lat,
      heading: b.heading,
      underWay: true,
      size: ship.rig.size,
    });
    sprites.push({
      id,
      x: worldX(b.lon),
      y: worldY(b.lat),
      heading: b.heading,
      // The Thémis, a 12-pounder frigate 0.9 of the French type's length.
      scale: id === "themis" ? 0.9 : 1,
    });
  }
  return { ships, ids, marks, sprites, types };
}

/**
 * The glyph layout's groups as scene 2 has them at dawn (director.ts,
 * `freeGroups`): each body of each fleet, the frigates and small craft;
 * the lead first, then the larger ships, then in order. No gates: there are
 * no fleet labels in this lab, and low over the sea every gate is open.
 */
export function passGroups(fleet: PassFleet, glyphs: Glyphs): FreeGroup[] {
  const LEADS = new Set([
    "victory",
    "royal-sovereign",
    "bucentaure",
    "principe-de-asturias",
    "euryalus",
    "cornelie",
  ]);
  const by = new Map<string, number[]>();
  fleet.ships.forEach((s, i) => {
    const key = s.group === "frigates" ? `frigates-${s.side}` : s.group;
    const list = by.get(key) ?? [];
    list.push(i);
    by.set(key, list);
  });
  const groups: FreeGroup[] = [];
  for (const members of by.values()) {
    members.sort((a, b) => {
      const la = LEADS.has(fleet.ids[a]) ? 1 : 0;
      const lb = LEADS.has(fleet.ids[b]) ? 1 : 0;
      if (la !== lb) return lb - la;
      const sa = fleet.ships[a].rig.size ?? 1;
      const sb = fleet.ships[b].rig.size ?? 1;
      if (sa !== sb) return sb - sa;
      return a - b;
    });
    groups.push({ kind: "free", layer: glyphs, members });
  }
  return groups;
}

/**
 * The fly-to's view of a ship (the brief's `<concept>`): a close
 * three-quarter view on her lit side, her main truck about 40 % of the
 * frame's height, a few degrees down. World km; the target at her middle.
 */
export function flyView(
  ship: SpriteShip,
  side: "british" | "allied",
  latitude: number,
  fov: number,
  eye: { x: number; y: number; z: number },
  target: { x: number; y: number; z: number },
): void {
  const info = lookRegistry().byShip.get(ship.id);
  const truck = (info?.truck ?? 55) * ship.scale;
  const mPerKm = 1000 * Math.cos((latitude * Math.PI) / 180);
  const share = 0.4;
  const depression = 7;
  // Her truck `share` of the frame's height: distance by the lens.
  const dist = truck / (2 * share * Math.tan((fov * Math.PI) / 360)) / mPerKm;
  const az = ((ship.heading + LIT_SIDE[side].dawn) * Math.PI) / 180;
  const d = dist * Math.cos((depression * Math.PI) / 180);
  eye.x = ship.x + Math.sin(az) * d;
  eye.y = ship.y + Math.cos(az) * d;
  eye.z = dist * Math.sin((depression * Math.PI) / 180);
  target.x = ship.x;
  target.y = ship.y;
  target.z = (truck * 0.42) / mPerKm;
}
