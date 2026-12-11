// Where the little fir tree stands on the plaza (up all winter, lit after dark, and dressed for the
// winter lantern night): a grass tile near the well, off the paths, on no one's place for the
// evening (the gathering, the dance floor, the watching seat, the poles) nor any of the others the
// caller passes (everyone's places by day), preferably tucked beside something solid, out of
// everyone's way. Pure.
import { toIndex, type TilePoint } from '@/shared/engine/grid';
import type { RoutinePlaces } from './routine';
import { TileId } from '../world/tiles';
import type { World } from '../world/world';

/** The tree stands this many tiles from the well (nearest first). */
const TREE_REACH = { min: 2, max: 5 } as const;

export function festivalTreeSpot(
  world: World,
  places: RoutinePlaces,
  /** Other places to keep off (the kid's snowman, everyone's errand spots): a tile all round. */
  keepClear: readonly TilePoint[] = [],
): TilePoint | null {
  const well = places.well?.tile;
  if (!well) return null;
  const taken = new Set<number>();
  const take = (t: TilePoint): void => {
    // (and a tile all round it: nobody brushes the tree)
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) taken.add(toIndex(world, t.x + dx, t.y + dy));
    }
  };
  places.gather.forEach((s) => take(s.tile));
  places.festival.floor.forEach((e) => take(e.goal));
  if (places.festival.watch) take(places.festival.watch.goal);
  places.festival.poles.flat().forEach((t) => taken.add(toIndex(world, t.x, t.y)));
  keepClear.forEach(take);
  const inside = (x: number, y: number): boolean =>
    x >= 0 && y >= 0 && x < world.width && y < world.height;
  const blockedAt = (x: number, y: number): boolean =>
    !inside(x, y) || world.blocked[toIndex(world, x, y)] !== 0;
  let best: { tile: TilePoint; score: number } | null = null;
  for (let y = well.y - TREE_REACH.max; y <= well.y + TREE_REACH.max; y++) {
    for (let x = well.x - TREE_REACH.max; x <= well.x + TREE_REACH.max; x++) {
      const distance = Math.max(Math.abs(x - well.x), Math.abs(y - well.y));
      if (distance < TREE_REACH.min || !inside(x, y) || blockedAt(x, y)) continue;
      const i = toIndex(world, x, y);
      if (world.terrain[i] !== TileId.Grass || taken.has(i)) continue;
      // Not on the way along a path (a path tile beside it is fine, one each side is not).
      const path = (dx: number, dy: number): boolean =>
        inside(x + dx, y + dy) && world.terrain[toIndex(world, x + dx, y + dy)] === TileId.Path;
      if ((path(-1, 0) && path(1, 0)) || (path(0, -1) && path(0, 1))) continue;
      let tucked = 0;
      for (const [dx, dy] of [
        [1, 0],
        [-1, 0],
        [0, -1],
        [0, 1],
      ] as const) {
        if (blockedAt(x + dx, y + dy)) tucked++;
      }
      const score = distance - tucked * 0.75;
      if (!best || score < best.score) best = { tile: { x, y }, score };
    }
  }
  return best?.tile ?? null;
}
