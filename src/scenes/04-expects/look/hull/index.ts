import { HullModel } from "@/scenes/03-fleets/look/form";
import type { LookType } from "@/scenes/03-fleets/look/types";
import type { ShipParts } from "../builders";
import type { VictoryState } from "../victory";

/**
 * The hull as painted geometry: a stand-in until the hull's own builder
 * lands (A2 part 1): the two sides over scene 3's hull form, in the black
 * of her paint.
 */
export function buildHull(
  parts: ShipParts,
  type: LookType,
  _state: VictoryState,
): void {
  const h = new HullModel(type.spec, type.form);
  const nu = 96;
  const nv = 24;
  for (const side of [1, -1] as const) {
    parts.solid.grid(
      nu,
      nv,
      (i, j) => {
        const y = -1 + ((h.top + 1) * j) / nv;
        const xs = h.sternX(Math.max(0, y));
        const xe = h.bowX(Math.max(0, y));
        const x = xs + ((xe - xs) * i) / nu;
        const top = Math.min(y, h.rail(x));
        return h.point(x, top, side);
      },
      type.paint.hull,
    );
  }
}
