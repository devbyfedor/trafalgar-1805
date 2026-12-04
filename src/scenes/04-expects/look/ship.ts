import {
  CanvasTexture,
  Group,
  LinearFilter,
  LinearMipmapLinearFilter,
  Mesh,
  NoColorSpace,
  type ShaderMaterial,
} from "three";
import type { LookType } from "@/scenes/03-fleets/look/types";
import { type BuildOptions, makeParts } from "./builders";
import { buildHull } from "./hull";
import type { Painting } from "./paint";
import { buildRig } from "./rig";
import { type ShipState, VICTORY_TYPE, type VictoryState } from "./victory";

/**
 * A ship as the painting's geometry: her hull and her rig built once into
 * four meshes (paint, cloth, what is drawn on her atlas, lines), so she is
 * four draw calls from any side.
 */
export interface BuiltShip {
  object: Group;
  stats: {
    /** Triangles of her surfaces and of her lines. */
    triangles: number;
    lineSegments: number;
    vertices: number;
    /** Bytes on the GPU: her buffers, and her atlas with its mip levels. */
    geometryBytes: number;
    atlasBytes: number;
    /** The main thread's time to build her, ms. */
    buildMs: number;
  };
  /**
   * Shows her damage as it stands at a fleet minute (minutes after 11.40,
   * with its fraction), if she was built with it (`ShipState.damage`,
   * `damage.ts`): a pure function of the minute, with no rebuild and
   * nothing allocated, so a scroll can call it every frame.
   */
  setMinute?(minute: number): void;
  dispose(): void;
}

/** The layer of what casts a shadow: her surfaces, not her lines (`stage.ts` renders it from the sun). */
export const SHADOW_LAYER = 1;

export function buildVictory(
  painting: Painting,
  state: VictoryState,
  anisotropy = 8,
): BuiltShip {
  return buildShip(painting, VICTORY_TYPE, state, anisotropy);
}

/**
 * Any ship of scene 3's types as the painting's geometry, in her state
 * (A2 part 2a: the near ships, the Victory among them). Her middle on the
 * waterline is at `-waterlineLength / 2` along x from the group's origin,
 * as the Victory's is: the caller sets it (`stage.ts`). `options`: her own
 * name and figure, the side her open ports are on, the detail
 * (`near.ts`, `nearBuildOptions`); none: the Victory's.
 */
export function buildShip(
  painting: Painting,
  type: LookType,
  state: ShipState,
  anisotropy = 8,
  options: BuildOptions = {},
): BuiltShip {
  const t0 = performance.now();
  // A near ship's state carries her build (`near.ts`); `options` win.
  const carried = (state as { build?: BuildOptions }).build;
  const parts = makeParts({ ...carried, ...options });
  buildHull(parts, type, state);
  buildRig(parts, type, state);

  const object = new Group();
  const disposers: (() => void)[] = [];
  const surface = painting.surface();
  disposers.push(() => surface.dispose());
  for (const b of [parts.solid, parts.cloth]) {
    if (b.triangles === 0) continue;
    const g = b.build();
    const mesh = new Mesh(g, surface);
    mesh.layers.enable(SHADOW_LAYER);
    object.add(mesh);
    disposers.push(() => g.dispose());
  }
  if (parts.mapped.triangles > 0 && parts.atlas.image) {
    const tex = new CanvasTexture(parts.atlas.image);
    tex.colorSpace = NoColorSpace;
    tex.generateMipmaps = true;
    tex.minFilter = LinearMipmapLinearFilter;
    tex.magFilter = LinearFilter;
    tex.anisotropy = anisotropy;
    const mat: ShaderMaterial = painting.surface(tex);
    const g = parts.mapped.build();
    const mesh = new Mesh(g, mat);
    mesh.layers.enable(SHADOW_LAYER);
    object.add(mesh);
    disposers.push(() => {
      g.dispose();
      mat.dispose();
      tex.dispose();
    });
  }
  if (parts.lines.segments > 0) {
    const g = parts.lines.build();
    const mat = painting.lines();
    const mesh = new Mesh(g, mat);
    mesh.frustumCulled = false;
    mesh.renderOrder = 10;
    object.add(mesh);
    disposers.push(() => {
      g.dispose();
      mat.dispose();
    });
  }
  return {
    object,
    stats: {
      triangles:
        parts.solid.triangles +
        parts.cloth.triangles +
        parts.mapped.triangles +
        parts.lines.triangles,
      lineSegments: parts.lines.segments,
      vertices:
        parts.solid.vertices + parts.cloth.vertices + parts.mapped.vertices,
      geometryBytes:
        parts.solid.bytes +
        parts.cloth.bytes +
        parts.mapped.bytes +
        parts.lines.bytes,
      atlasBytes: parts.mapped.triangles > 0 ? parts.atlas.bytes : 0,
      buildMs: performance.now() - t0,
    },
    dispose() {
      for (const d of disposers) d();
    },
  };
}
