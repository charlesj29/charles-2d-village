// The animals of the woods, all together: the shy deer, the hedgehog and the squirrels. They keep to
// themselves (their own dice, worked out from the island), and the rest of the island only minds where they stand.
import type { IslandConfig } from '../config';
import { tilesUnder, type Spot } from '../systems/bodies';
import {
  DEER_HABITS,
  deerPlaces,
  deerTime,
  HEDGEHOG_HABITS,
  hedgehogPlaces,
  hedgehogTime,
  type ForestHour,
} from '../systems/forestVisitors';
import {
  createVisitor,
  updateVisitor,
  visitInView,
  type ShyVisitor,
  type VisitorPlaces,
} from '../systems/shyVisitor';
import { createSquirrels, updateSquirrels, type Squirrels } from '../systems/squirrels';
import { forestDepth } from '../systems/woodland';
import type { World } from '../world/world';

export interface ForestLife {
  readonly world: World;
  readonly deer: ShyVisitor;
  readonly deerPlaces: VisitorPlaces;
  readonly hedgehog: ShyVisitor;
  readonly hedgehogPlaces: VisitorPlaces;
  readonly squirrels: Squirrels;
}

/** How things are in the woods just now. */
export interface ForestScene extends ForestHour {
  readonly day: number;
  /** The clock (0..1). */
  readonly time: number;
  /** You (map px), or null while indoors. */
  readonly player: (Spot & { readonly moving: boolean }) | null;
  /** Villagers, the children and the puppy out of doors. */
  readonly people: readonly Spot[];
  /** Rabbits, hens, the cat. */
  readonly animals: readonly Spot[];
  /** What stands in the way for now: the snowman, the stall (asked only when a way is planned). */
  readonly things: () => readonly Spot[];
}

/** `keepOff`: the ground the island's days need (none of them stops there). */
export function createForestLife(
  world: World,
  keepOff: ReadonlySet<number>,
  config: IslandConfig,
): ForestLife {
  const tile = config.map.tileSizePx;
  const depth = forestDepth(world, config.woodland);
  return {
    world,
    deer: createVisitor(),
    deerPlaces: deerPlaces(world, depth, keepOff, config.deer, tile),
    hedgehog: createVisitor(),
    hedgehogPlaces: hedgehogPlaces(world, depth, keepOff, config.hedgehog, tile),
    squirrels: createSquirrels(world, depth, keepOff, config.squirrels, tile),
  };
}

/** One fixed step for all of them, once everybody else has moved. */
export function stepForestLife(
  life: ForestLife,
  scene: ForestScene,
  stepSeconds: number,
  config: IslandConfig,
): void {
  const { world } = life;
  const tile = config.map.tileSizePx;
  const { day, time, player, people, animals, things } = scene;
  const taken = (): ReadonlySet<number> =>
    tilesUnder([...animals, ...things(), ...forestBodies(life, tile)], world, tile);
  const visit = { world, day, time, player, others: people, taken };
  updateVisitor(
    life.deer,
    { ...visit, places: life.deerPlaces, isTime: deerTime(scene, config.deer) },
    DEER_HABITS,
    stepSeconds,
    config.deer,
    tile,
  );
  updateVisitor(
    life.hedgehog,
    { ...visit, places: life.hedgehogPlaces, isTime: hedgehogTime(scene, config.hedgehog) },
    HEDGEHOG_HABITS,
    stepSeconds,
    config.hedgehog,
    tile,
  );
  const passersBy = [life.deer.visit, life.hedgehog.visit].filter((visit) => visit !== null);
  updateSquirrels(
    life.squirrels,
    { world, hour: scene, player, people, animals: [...animals, ...passersBy] },
    stepSeconds,
    config.squirrels,
    tile,
  );
}

/** Where those of them stand who are out and about on the ground: nobody walks through them. */
export function forestBodies(life: ForestLife, tileSizePx: number): Spot[] {
  const visits = [life.deer.visit, life.hedgehog.visit].flatMap((visit) =>
    visit && visitInView(visit, tileSizePx) ? [visit] : [],
  );
  return [...visits, ...life.squirrels.all.filter((squirrel) => squirrel.mode === 'ground')];
}
