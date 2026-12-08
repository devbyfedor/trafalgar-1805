import {
  CanvasTexture,
  Group,
  LinearFilter,
  LinearMipmapLinearFilter,
  type Material,
  Mesh,
  NoColorSpace,
  type ShaderMaterial,
} from "three";
import type { LookType } from "@/scenes/03-fleets/look/types";
import { type Steps, whole } from "../slices";
import { type BuildOptions, makeParts } from "./builders";
import { DamageRecord, damageAt, layHoles } from "./damage";
import { buildHullSteps } from "./hull";
import type { Painting } from "./paint";
import { buildRigSteps } from "./rig";
import { type ShipState, VICTORY_TYPE, type VictoryState } from "./victory";

/**
 * A ship as the painting's geometry: her hull and her rig built once into
 * four meshes (paint, cloth, what is drawn on her atlas, lines), so she is
 * four draw calls from any side.
 */
export interface BuiltShip {
  object: Group;
  /**
   * Her cloth's mesh (her sails), if she has one: drawn on where the bank
   * at the scene's end has covered the rest of her (session 99,
   * `stage.ts`, `covered`: her sails' shot holes leave faint traces through
   * the bank's depth, so leaving them out would change the frame).
   */
  cloth: Mesh | null;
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

/** `buildVictory` in steps (`../slices.ts`). */
export function buildVictorySteps(
  painting: Painting,
  state: VictoryState,
  anisotropy = 8,
): Steps<BuiltShip> {
  return buildShipSteps(painting, VICTORY_TYPE, state, anisotropy);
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
  return whole(buildShipSteps(painting, type, state, anisotropy, options));
}

/**
 * `buildShip` in steps (`../slices.ts`; session 103): the same build in
 * the same order, left wherever a step ends, so the site makes a ship a
 * slice at a time while scene 3 is on screen. `stats.buildMs` is then the
 * time from the first step to the last, the waits between them in it.
 */
export function* buildShipSteps(
  painting: Painting,
  type: LookType,
  state: ShipState,
  anisotropy = 8,
  options: BuildOptions = {},
): Steps<BuiltShip> {
  const t0 = performance.now();
  // A near ship's state carries her build (`near.ts`); `options` win.
  const carried = (state as { build?: BuildOptions }).build;
  const parts = makeParts({ ...carried, ...options });
  // Her damage (the Victory's, `damage.ts`): every builder carries the
  // damage's stream, and the rig tags what moves as it builds it.
  const damage = state.damage ? new DamageRecord() : null;
  if (damage) {
    parts.damage = damage;
    parts.solid.withDamage();
    parts.cloth.withDamage();
    parts.mapped.withDamage();
    parts.lines.withDamage();
  }
  yield* buildHullSteps(parts, type, state);
  yield* buildRigSteps(parts, type, state);

  const object = new Group();
  const disposers: (() => void)[] = [];
  const surface = painting.surface(null, !!damage);
  disposers.push(() => surface.dispose());
  const damaged: Mesh[] = [];
  let cloth: Mesh | null = null;
  for (const b of [parts.solid, parts.cloth]) {
    if (b.triangles === 0) continue;
    const g = yield* b.buildSteps();
    const mesh = new Mesh(g, surface);
    mesh.layers.enable(SHADOW_LAYER);
    object.add(mesh);
    damaged.push(mesh);
    if (b === parts.cloth) cloth = mesh;
    disposers.push(() => g.dispose());
  }
  if (parts.mapped.triangles > 0 && parts.atlas.image) {
    const tex = new CanvasTexture(parts.atlas.image);
    tex.colorSpace = NoColorSpace;
    tex.generateMipmaps = true;
    tex.minFilter = LinearMipmapLinearFilter;
    tex.magFilter = LinearFilter;
    tex.anisotropy = anisotropy;
    const mat: ShaderMaterial = painting.surface(tex, !!damage);
    const g = yield* parts.mapped.buildSteps();
    const mesh = new Mesh(g, mat);
    mesh.layers.enable(SHADOW_LAYER);
    object.add(mesh);
    damaged.push(mesh);
    disposers.push(() => {
      g.dispose();
      mat.dispose();
      tex.dispose();
    });
  }
  if (parts.lines.segments > 0) {
    const g = yield* parts.lines.buildSteps();
    const mat = painting.lines(!!damage);
    const mesh = new Mesh(g, mat);
    mesh.frustumCulled = false;
    mesh.renderOrder = 10;
    object.add(mesh);
    disposers.push(() => {
      g.dispose();
      mat.dispose();
    });
  }
  let setMinute: ((minute: number) => void) | undefined;
  if (damage) {
    const u = painting.damage;
    layHoles(u, damage);
    yield "ship: holes";
    // The sun's map draws every ship with one material (`stage.ts`): her
    // own meshes turn its damage on while it draws them, and off after.
    const on = (material: Material, value: number) => {
      const m = material as ShaderMaterial;
      const flag = m.uniforms?.uDamageOn;
      if (!flag) return;
      flag.value = value;
      m.uniformsNeedUpdate = true;
    };
    for (const mesh of damaged) {
      mesh.onBeforeRender = (_r, _s, _c, _g, material) => on(material, 1);
      mesh.onAfterRender = (_r, _s, _c, _g, material) => on(material, 0);
    }
    setMinute = (minute) => damageAt(u, damage, minute);
    // Whole until a minute is set.
    damageAt(u, damage, 0);
  }
  return {
    object,
    cloth,
    setMinute,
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
