// Flower meadows: drifts of wildflowers and tall grass on the island's open lawns. They only dress the
// ground (you, the villagers and the animals walk right through), but keep off the paths, the
// doorsteps and gardens, and wherever something happens (`keepOff`). Worked out from the world as it
// is, the same every visit, so the map file knows nothing of them. Pure.
import { CARDINAL_DIRECTIONS, forEachNeighbor, isInBounds, toIndex } from '@/shared/engine/grid';
import { createFractalNoise2D } from '@/shared/engine/noise';
import { createRng } from '@/shared/engine/random';
import type { IslandConfig } from '../config';
import { OBJECT_REGISTRY } from '../world/objects';
import { TileId } from '../world/tiles';
import type { World } from '../world/world';

export type MeadowSettings = IslandConfig['meadows'];

export interface MeadowTile {
  readonly x: number;
  readonly y: number;
  /** 0 at the drift's edge, up to 1 deep inside it: how thickly it grows. */
  readonly lush: number;
  /** Which drift it belongs to (each has flowers of its own). */
  readonly drift: number;
}

const MEADOW_SEED_SALT = 0x3ead;
/** What lies flat on the ground: a meadow grows over it. */
const FLAT = new Set(['flower', 'grass']);

/** The ground a meadow could grow on: open grass, a little way from the houses and what people built. */
function openLawn(
  world: World,
  keepOff: ReadonlySet<number>,
  settings: MeadowSettings,
): Set<number> {
  const taken = new Uint8Array(world.terrain.length);
  const take = (x: number, y: number, width: number, height: number, round: number): void => {
    for (let ty = y - round; ty < y + height + round; ty++) {
      for (let tx = x - round; tx < x + width + round; tx++) {
        if (isInBounds(world, tx, ty)) taken[toIndex(world, tx, ty)] = 1;
      }
    }
  };
  for (const object of world.objects) {
    const { category, footprint } = OBJECT_REGISTRY[object.kind];
    if (FLAT.has(category)) continue;
    const round =
      category === 'building'
        ? settings.fromBuildings
        : category === 'structure'
          ? settings.fromStructures
          : 0;
    take(object.x, object.y, footprint.width, footprint.height, round);
  }
  // Only where you can walk to (not in the pasture or the chicken run).
  const lawn = new Set<number>();
  const start = toIndex(world, world.spawn.x, world.spawn.y);
  const seen = new Set([start]);
  for (const tile of seen) {
    const open = world.terrain[tile] === TileId.Grass && taken[tile] === 0;
    if (open && !keepOff.has(tile)) lawn.add(tile);
    forEachNeighbor(world, tile, CARDINAL_DIRECTIONS, (next) => {
      if (world.blocked[next] === 0) seen.add(next);
    });
  }
  return lawn;
}

/** Splits the tiles into drifts (touching along an edge), leaving out any smaller than `least`. */
function drifts(world: World, tiles: ReadonlySet<number>, least: number): number[][] {
  const left = new Set(tiles);
  const found: number[][] = [];
  for (const first of tiles) {
    if (!left.delete(first)) continue;
    const drift = [first];
    for (const tile of drift) {
      forEachNeighbor(world, tile, CARDINAL_DIRECTIONS, (next) => {
        if (left.delete(next)) drift.push(next);
      });
    }
    if (drift.length >= least) found.push(drift);
  }
  return found;
}

/** Every tile a meadow grows on. */
export function meadowTiles(
  world: World,
  keepOff: ReadonlySet<number>,
  settings: MeadowSettings,
): MeadowTile[] {
  const rng = createRng(world.generationSeed ^ MEADOW_SEED_SALT);
  const noise = createFractalNoise2D(rng.next, settings.noise);
  const grown = new Map<number, number>();
  for (const tile of openLawn(world, keepOff, settings)) {
    const over = noise(tile % world.width, Math.floor(tile / world.width)) - settings.threshold;
    if (over > 0) grown.set(tile, Math.min(1, over / settings.lushOver));
  }
  return drifts(world, new Set(grown.keys()), settings.leastTiles).flatMap((tiles, drift) =>
    tiles.map((tile) => ({
      x: tile % world.width,
      y: Math.floor(tile / world.width),
      lush: grown.get(tile) ?? 0,
      drift,
    })),
  );
}
