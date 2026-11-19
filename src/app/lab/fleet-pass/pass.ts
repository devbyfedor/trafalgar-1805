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
 * allied line between its main body and Gravina's squadron. The ships
 * stand 40 to 120 CSS px tall as it passes them. Not the scene's camera
 * (A4 makes that): a flight to test and measure the drawings by.
 */

/** Scene 2's last frame (scenes/02-road/camera.ts, `LAST_EYE`, held from 0.978). */
const LAST_EYE: Lla = [-6.6, 36.1, 6.5];

export const PASS_FLIGHT: readonly CameraKey[] = [
  { p: 0, eye: LAST_EYE, target: aim(LAST_EYE, 77.5, -13, 30) },
  // Down toward Collingwood's body from the south-west.
  { p: 0.08, eye: [-6.5, 36.03, 1.6], target: [-6.45, 36.08, 0] },
  // Low off its south-east corner, looking north-west along it.
  { p: 0.16, eye: [-6.425, 36.045, 0.12], target: [-6.465, 36.09, 0] },
  { p: 0.28, eye: [-6.426, 36.085, 0.1], target: [-6.47, 36.125, 0] },
  // Along Nelson's body.
  { p: 0.4, eye: [-6.432, 36.122, 0.1], target: [-6.48, 36.16, 0] },
  // Past its van, rising and turning east.
  { p: 0.48, eye: [-6.43, 36.16, 0.35], target: [-6.4, 36.2, 0] },
  { p: 0.56, eye: [-6.36, 36.22, 1.4], target: [-6.25, 36.21, 0] },
  // Low north-west of the allied van, looking down the line.
  { p: 0.64, eye: [-6.255, 36.245, 0.12], target: [-6.225, 36.2, 0] },
  { p: 0.76, eye: [-6.247, 36.19, 0.1], target: [-6.232, 36.145, 0] },
  // Between the main body and Gravina's squadron.
  { p: 0.88, eye: [-6.25, 36.14, 0.1], target: [-6.24, 36.095, 0] },
  { p: 1, eye: [-6.255, 36.095, 0.3], target: [-6.25, 36.05, 0] },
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
