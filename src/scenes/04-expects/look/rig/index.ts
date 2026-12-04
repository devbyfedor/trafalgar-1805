import { buildRig as buildLayout } from "@/components/ship/geometry/rig";
import type { LookType } from "@/scenes/03-fleets/look/types";
import { Kind, type ShipParts } from "../builders";
import type { VictoryState } from "../victory";

/**
 * The rig as painted geometry: a stand-in until the rig's own builder
 * lands (A2 part 1): the three masts as round spars and a plain square of
 * canvas on each.
 */
export function buildRig(
  parts: ShipParts,
  type: LookType,
  _state: VictoryState,
): void {
  const lay = buildLayout(type.spec);
  for (const m of type.spec.rig.masts) {
    const l = lay.masts.get(m.id);
    if (!l) continue;
    const a = l.lowerAt(m.deckY);
    const b = l.topgallantAt(m.truckY);
    parts.solid.tube(
      [a[0], a[1], 0],
      [b[0], b[1], 0],
      m.diameters.lower / 2,
      m.diameters.topgallant / 2,
      type.paint.lowerMast,
    );
    const yard = m.yards[1] ?? m.yards[0];
    if (!yard) continue;
    const half = yard.length / 2;
    const x = l.topmastAt(yard.y)[0] + 0.4;
    parts.cloth.grid(
      8,
      8,
      (i, j) => {
        const u = i / 8 - 0.5;
        const v = j / 8;
        const belly = 1.2 * (1 - (2 * u) ** 2) * Math.sin(Math.PI * v);
        return [x + belly, yard.y - 12 * v, u * 2 * half];
      },
      type.paint.canvas,
      { kind: Kind.Cloth },
    );
  }
}
