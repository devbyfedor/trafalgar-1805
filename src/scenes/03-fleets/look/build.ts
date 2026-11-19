import { deriveSpec } from "@/components/ship/specs/derive";
import { VICTORY_1805 } from "@/components/ship/specs/victory-1805";
import type {
  GunDeckSpec,
  MastId,
  Nation,
  ShipSpec,
} from "@/components/ship/types";
import { type MastPlace, type MastTable, mastsFrom } from "./rigs";

/**
 * A ship's spec from her researched figures, in the shape the French 74's
 * was written (`french.ts`): scene 1's family details (canvas, rigging,
 * headsails, the paint's defaults) from the Victory by `deriveSpec`, then
 * her own hull, decks, ports, wales, galleries, head, channels and rig.
 * Metres; x from the aft perpendicular, y above the load waterline.
 */

export interface DeckFigures {
  id: GunDeckSpec["id"];
  /** Ports a side. */
  ports: number;
  /** The sill above the waterline at the sheer's low point. */
  sill: number;
  /** Port width and height. */
  port: readonly [number, number];
  /** The first (aftmost) and last port centres. */
  first: number;
  last: number;
  xs?: readonly number[];
  /** The painted band: below the sill, above the port's top, and its taper toward the ends. */
  band?: readonly [number, number, number];
  /** Ports without lids, from aft (0-based), or "all". */
  open?: "all" | readonly number[];
  /** The sill's rises at the ends, if not the hull's sheer. */
  rise?: { riseAft: number; riseFwd: number };
}

export interface HullFigures {
  id: string;
  name: string;
  nation: Nation;
  guns: number;
  decks: 2 | 3 | 4;
  seed: number;
  /** Gun deck and waterline lengths, draught. */
  length: number;
  waterline: number;
  draught: number;
  sternOverhang: number;
  stemOverhang: number;
  sternpostRakeDeg?: number;
  /** The wales' and sills' sheer: its low point and the rises at the ends. */
  sheer: { lowX: number; riseAft: number; riseFwd: number };
  /** The top of the side in the waist. */
  rail: { y: number; riseAft: number; riseFwd: number };
  forecastle: { endX: number; rail: number };
  quarterdeck: { startX: number; rail: number };
  poop?: { startX: number; rail: number };
  copperAbove?: number;
  tiers: readonly DeckFigures[];
  /** The wales: bottom edge above the waterline at the low point, thickness. */
  wales: readonly (readonly [number, number])[];
  /** The quarter galleries; none on a small craft. */
  gallery?: {
    startX: number;
    endX: number;
    bottom: number;
    top: number;
    tiers: number;
    lights: number;
  };
  head: {
    length: number;
    figureBase: number;
    figureTop: number;
    rails: number;
  };
  /** The beakhead bulkhead: where it stands and its foot; null for a round bow. */
  beakhead: { x: number; bottom: number } | null;
  hawse: readonly (readonly [number, number])[];
  /** Each mast's channel: its height, from and to; the masts she has. */
  channels: Partial<Record<MastId, readonly [number, number, number]>>;
  cathead: { x: number; y: number };
  boats?: { startX: number; endX: number; rise: number };
  sternTiers: number;
  lanterns: number;
  hammockNettings?: boolean;
}

export interface RigFigures {
  tables: Partial<Record<MastId, MastTable>>;
  places: Partial<Record<MastId, MastPlace>>;
  bowsprit: {
    heelX: number;
    heelY: number;
    steeveDeg: number;
    length: number;
    diameter: number;
    jibBoom: readonly [number, number];
    flyingJibBoom?: readonly [number, number];
  };
  /** A ship's spanker on the mizzen; a small craft's gaff sails are her type's `gaffs`. */
  spanker?: {
    gaffThroatY: number;
    gaffLength: number;
    boomY: number;
    boomLength: number;
  };
}

function deckSpec(d: DeckFigures, sheer: HullFigures["sheer"]): GunDeckSpec {
  const rise = d.rise ?? { riseAft: sheer.riseAft, riseFwd: sheer.riseFwd };
  return {
    id: d.id,
    portsPerSide: d.ports,
    sill: { y: d.sill, ...rise },
    port: { width: d.port[0], height: d.port[1] },
    firstX: d.first,
    lastX: d.last,
    xs: d.xs,
    band: d.band
      ? { below: d.band[0], above: d.band[1], taper: d.band[2] }
      : undefined,
    openPorts:
      d.open === "all"
        ? Array.from({ length: d.ports }, (_, i) => i)
        : d.open
          ? [...d.open]
          : undefined,
  };
}

export function buildSpec(h: HullFigures, r: RigFigures): ShipSpec {
  const base = deriveSpec(VICTORY_1805, {
    id: h.id,
    name: h.name,
    nation: h.nation,
    guns: h.guns,
    decks: h.decks === 4 ? 3 : h.decks,
    scale: h.length / VICTORY_1805.hull.gunDeckLength,
    sailSet: "full",
    seed: h.seed,
  });
  const sheer = h.sheer;
  const spec: ShipSpec = {
    ...base,
    decks: h.decks,
    hull: {
      ...base.hull,
      gunDeckLength: h.length,
      waterlineLength: h.waterline,
      draught: h.draught,
      sternpostRakeDeg: h.sternpostRakeDeg ?? base.hull.sternpostRakeDeg,
      sternOverhang: h.sternOverhang,
      stemOverhang: h.stemOverhang,
      sheer: { lowX: sheer.lowX, aftX: 2, fwdX: h.length - 1.6 },
      rail: h.rail,
      forecastle: h.forecastle,
      quarterdeck: h.quarterdeck,
      poop: h.poop,
      copperAbove: h.copperAbove ?? 0.35,
    },
    gunDecks: h.tiers.map((d) => deckSpec(d, sheer)),
    wales: h.wales.map(([y, t]) => ({
      line: { y, riseAft: sheer.riseAft, riseFwd: sheer.riseFwd },
      thickness: t,
    })),
    details: {
      ...base.details,
      quarterGallery: h.gallery
        ? {
            startX: h.gallery.startX,
            endX: h.gallery.endX,
            bottom: h.gallery.bottom,
            top: h.gallery.top,
            tiers: h.gallery.tiers,
            windowsPerTier: h.gallery.lights,
          }
        : undefined,
      head: {
        length: h.head.length,
        figureheadBase: h.head.figureBase,
        figureheadTop: h.head.figureTop,
        rails: h.head.rails,
      },
      entryPort: undefined,
      beakhead: h.beakhead ?? undefined,
      hawse: h.hawse.map(([x, y]) => ({ x, y })),
      channels: (["fore", "main", "mizzen"] as const).flatMap((m) => {
        const c = h.channels[m];
        return c ? [{ mast: m, y: c[0], startX: c[1], endX: c[2] }] : [];
      }),
      cathead: h.cathead,
      sternTiers: h.sternTiers,
      lanterns: h.lanterns,
      boats: h.boats,
      hammockNettings: h.hammockNettings ?? true,
    },
    flags: [],
  };
  const b = r.bowsprit;
  return {
    ...spec,
    rig: {
      ...spec.rig,
      masts: mastsFrom(spec, r.tables, r.places),
      bowsprit: {
        ...spec.rig.bowsprit,
        heelX: b.heelX,
        heelY: b.heelY,
        steeveDeg: b.steeveDeg,
        length: b.length,
        diameter: b.diameter,
        jibBoom: { length: b.jibBoom[0], overlap: b.jibBoom[1] },
        flyingJibBoom: b.flyingJibBoom
          ? { length: b.flyingJibBoom[0], overlap: b.flyingJibBoom[1] }
          : undefined,
        spritsailYard:
          spec.rig.bowsprit.spritsailYard && r.tables.fore?.yards.topsail
            ? {
                ...spec.rig.bowsprit.spritsailYard,
                along: b.length * 0.65,
                length: r.tables.fore.yards.topsail,
              }
            : undefined,
      },
      spanker: r.spanker
        ? { ...spec.rig.spanker, ...r.spanker }
        : { ...spec.rig.spanker, set: false },
    },
  };
}
