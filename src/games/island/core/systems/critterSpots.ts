// Where the small visitors sit: the owl's tree (the one nearest the village well) and the
// frogs' spots along the lake shore (land beside lake water, spread out, away from the dock), the
// crabs' on the beach (sand beside the sea, spread out), and the dragonflies' over the lake's
// margins (shallows beside the shore, spread out, away from the dock). Pure.
import { toIndex, type TilePoint } from '@/shared/engine/grid';
import { hashCoords } from '@/shared/engine/random';
import { TileId } from '../world/tiles';
import type { World, WorldObject } from '../world/world';

/** The owl comes out once it is this dark (0..1, the lamps' evening light; also when it hoots). */
export const OWL_FROM_DARK = 0.6;
/** Frogs come out once the ground is this wet (and croak then). */
export const FROGS_FROM_WET = 0.15;
/** The owl's tree must be this near the well (tiles). */
const OWL_TREE_REACH = 14;
/** At most this many frogs, at least this far apart (tiles). */
const FROGS = 4;
const FROG_GAP = 4;
const FROG_SEED = 0xf20f;
/** The shore by the dock is busy (the fisher, the boat's crates, the keeper, the cat): frogs keep this far off (tiles). */
const DOCK_GAP = 2;

/** The tree nearest the village well (null without one, or without a tree near it). */
export function owlTree(world: World): WorldObject | null {
  const well = world.objects.find((o) => o.kind === 'well');
  if (!well) return null;
  let best: { tree: WorldObject; distance: number } | null = null;
  for (const o of world.objects) {
    if (!o.kind.startsWith('tree_')) continue;
    const distance = Math.hypot(o.x - well.x, o.y - well.y);
    if (distance > OWL_TREE_REACH) continue;
    if (!best || distance < best.distance) best = { tree: o, distance };
  }
  return best?.tree ?? null;
}

const isLake = (id: number | undefined): boolean =>
  id === TileId.LakeShallow || id === TileId.LakeWater;

/** Shore spots for the frogs (each with the lake tile it faces, for its splash). */
export function frogSpots(world: World): { tile: TilePoint; water: TilePoint }[] {
  const at = (x: number, y: number): number | undefined =>
    x >= 0 && y >= 0 && x < world.width && y < world.height
      ? world.terrain[toIndex(world, x, y)]
      : undefined;
  const dock: TilePoint[] = [];
  for (let y = 0; y < world.height; y++) {
    for (let x = 0; x < world.width; x++) if (at(x, y) === TileId.Dock) dock.push({ x, y });
  }
  const byDock = (x: number, y: number): boolean =>
    dock.some((d) => Math.max(Math.abs(d.x - x), Math.abs(d.y - y)) <= DOCK_GAP);
  const shore: { tile: TilePoint; water: TilePoint; rank: number }[] = [];
  for (let y = 0; y < world.height; y++) {
    for (let x = 0; x < world.width; x++) {
      const id = at(x, y);
      if (id !== TileId.Grass && id !== TileId.Sand) continue;
      if (world.blocked[toIndex(world, x, y)] !== 0 || byDock(x, y)) continue;
      const water = (
        [
          [0, 1],
          [0, -1],
          [1, 0],
          [-1, 0],
        ] as const
      ).find(([dx, dy]) => isLake(at(x + dx, y + dy)));
      if (!water) continue;
      shore.push({
        tile: { x, y },
        water: { x: x + water[0], y: y + water[1] },
        rank: hashCoords(x, y, FROG_SEED),
      });
    }
  }
  shore.sort((a, b) => a.rank - b.rank);
  const chosen: { tile: TilePoint; water: TilePoint }[] = [];
  for (const spot of shore) {
    if (chosen.length >= FROGS) break;
    const roomy = chosen.every(
      (c) =>
        Math.max(Math.abs(c.tile.x - spot.tile.x), Math.abs(c.tile.y - spot.tile.y)) >= FROG_GAP,
    );
    if (roomy) chosen.push({ tile: spot.tile, water: spot.water });
  }
  return chosen;
}

/** At most this many crabs, at least this far apart (tiles). */
const CRABS = 3;
const CRAB_GAP = 8;
const CRAB_SEED = 0xc2ab;

const isSea = (id: number | undefined): boolean =>
  id === TileId.ShallowSea || id === TileId.DeepSea;

/** Beach spots for the crabs: open sand beside the sea, and which way the shore runs there. */
export function crabSpots(world: World): { tile: TilePoint; along: 'x' | 'y' }[] {
  const at = (x: number, y: number): number | undefined =>
    x >= 0 && y >= 0 && x < world.width && y < world.height
      ? world.terrain[toIndex(world, x, y)]
      : undefined;
  const beach: { tile: TilePoint; along: 'x' | 'y'; rank: number }[] = [];
  for (let y = 0; y < world.height; y++) {
    for (let x = 0; x < world.width; x++) {
      if (at(x, y) !== TileId.Sand || world.blocked[toIndex(world, x, y)] !== 0) continue;
      const seaAboveOrBelow = isSea(at(x, y - 1)) || isSea(at(x, y + 1));
      const seaBeside = isSea(at(x - 1, y)) || isSea(at(x + 1, y));
      if (!seaAboveOrBelow && !seaBeside) continue;
      // A crab scuttles sideways along the water's edge.
      beach.push({
        tile: { x, y },
        along: seaAboveOrBelow ? 'x' : 'y',
        rank: hashCoords(x, y, CRAB_SEED),
      });
    }
  }
  beach.sort((a, b) => a.rank - b.rank);
  const chosen: { tile: TilePoint; along: 'x' | 'y' }[] = [];
  for (const spot of beach) {
    if (chosen.length >= CRABS) break;
    const roomy = chosen.every(
      (c) =>
        Math.max(Math.abs(c.tile.x - spot.tile.x), Math.abs(c.tile.y - spot.tile.y)) >= CRAB_GAP,
    );
    if (roomy) chosen.push({ tile: spot.tile, along: spot.along });
  }
  return chosen;
}

const DRAGONFLY_SEED = 0xd2a9;

/** Where the dragonflies hover: lake shallows with the shore beside them, spread out. */
export function dragonflySpots(world: World, count: number, minSpacingTiles: number): TilePoint[] {
  const at = (x: number, y: number): number | undefined =>
    x >= 0 && y >= 0 && x < world.width && y < world.height
      ? world.terrain[toIndex(world, x, y)]
      : undefined;
  const margins: { tile: TilePoint; rank: number }[] = [];
  for (let y = 0; y < world.height; y++) {
    for (let x = 0; x < world.width; x++) {
      if (at(x, y) !== TileId.LakeShallow) continue;
      let shore = false;
      let dock = false;
      for (let dy = -DOCK_GAP; dy <= DOCK_GAP; dy++) {
        for (let dx = -DOCK_GAP; dx <= DOCK_GAP; dx++) {
          const id = at(x + dx, y + dy);
          if (id === TileId.Dock) dock = true;
          const next = Math.abs(dx) + Math.abs(dy) === 1;
          if (next && id !== undefined && !isLake(id)) shore = true;
        }
      }
      if (shore && !dock) margins.push({ tile: { x, y }, rank: hashCoords(x, y, DRAGONFLY_SEED) });
    }
  }
  margins.sort((a, b) => a.rank - b.rank);
  const chosen: TilePoint[] = [];
  for (const { tile } of margins) {
    if (chosen.length >= count) break;
    const roomy = chosen.every(
      (c) => Math.max(Math.abs(c.x - tile.x), Math.abs(c.y - tile.y)) >= minSpacingTiles,
    );
    if (roomy) chosen.push(tile);
  }
  return chosen;
}
